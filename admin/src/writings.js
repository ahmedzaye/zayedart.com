import { validateWriting } from '../../shared/writings.mjs';

// Only invoked after the existing Access JWT and same-origin write guards.
export async function writingsApi(request, env, HttpError) {
    const db = env.WRITINGS_DB;
    if (!db || typeof db.prepare !== 'function') throw new HttpError(503, 'Private writings database is not configured');
    const url = new URL(request.url);
    const id = url.pathname.split('/')[3];
    const method = request.method;
    if (id && !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)) throw new HttpError(404, 'Writing not found');
    const get = async (id) => db.prepare('SELECT * FROM writings WHERE id = ?').bind(id).first();
    const view = row => {
        const { tags_json, ...rest } = row;
        return { ...rest, tags: JSON.parse(tags_json) };
    };
    async function readBody() {
        if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) throw new HttpError(415, 'Expected JSON');
        const max = 400000;
        if (Number(request.headers.get('Content-Length')) > max) throw new HttpError(413, 'Request too large');
        const reader = request.body?.getReader();
        if (!reader) throw new HttpError(400, 'Missing body');
        let bytes = 0; const chunks = [];
        while (true) {
            const {done, value} = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > max) { await reader.cancel(); throw new HttpError(413, 'Request too large'); }
            chunks.push(value);
        }
        const body = new Uint8Array(bytes); let offset = 0;
        for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
        try { return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(body)); }
        catch { throw new HttpError(400, 'Invalid JSON'); }
    }
    const validate = body => {
        try { return validateWriting(body); }
        catch (err) { throw new HttpError(400, err.message); }
    };
    const revision = body => {
        if (!Number.isSafeInteger(body?.revision) || body.revision < 1) throw new HttpError(400, 'Revision required');
        return body.revision;
    };
    const values = w => [w.slug, w.title, w.content, w.excerpt, w.category, JSON.stringify(w.tags), w.language, w.coverImage, w.writtenDate];
    async function write(stmt) {
        try { return await stmt.run(); }
        catch (err) {
            if (/UNIQUE constraint failed: writings\.slug/i.test(String(err.message))) throw new HttpError(409, 'Slug already exists');
            throw err;
        }
    }
    if (method === 'GET' && !id) {
        const page = Number(url.searchParams.get('page') || '1');
        if (!Number.isSafeInteger(page) || page < 1 || page > 10000) throw new HttpError(400, 'Invalid page');
        const {results} = await db.prepare('SELECT id, slug, title, excerpt, category, tags_json, language, written_date, status, created_at, updated_at, published_at, revision FROM writings ORDER BY updated_at DESC, id LIMIT 50 OFFSET ?').bind((page - 1) * 50).all();
        return { writings: results.map(view), page };
    }
    if (method === 'GET' && id) {
        const row = await get(id);
        if (!row) throw new HttpError(404, 'Writing not found');
        return { writing: view(row) };
    }
    if (method === 'POST' && !id) {
        const w = validate(await readBody());
        const newId = crypto.randomUUID(), now = new Date().toISOString();
        await write(db.prepare('INSERT INTO writings (id, slug, title, content, excerpt, category, tags_json, language, cover_image, written_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(newId, ...values(w), now, now));
        return { writing: view(await get(newId)) };
    }
    if (method === 'PATCH' && id) {
        const body = await readBody(), rev = revision(body), w = validate(body);
        // Do not allow a published slug to change without an explicit unpublish.
        const result = await write(db.prepare("UPDATE writings SET slug=?, title=?, content=?, excerpt=?, category=?, tags_json=?, language=?, cover_image=?, written_date=?, updated_at=?, revision=revision+1 WHERE id=? AND revision=? AND (status='draft' OR slug=?)").bind(...values(w), new Date().toISOString(), id, rev, w.slug));
        if (result.meta.changes !== 1) throw new HttpError(409, 'Writing changed or slug is published; reload');
        return { writing: view(await get(id)) };
    }
    if (method === 'DELETE' && id) {
        const rev = revision(await readBody());
        const result = await db.prepare("DELETE FROM writings WHERE id=? AND revision=? AND status='draft'").bind(id, rev).run();
        if (result.meta.changes !== 1) throw new HttpError(409, 'Writing changed or is published; reload or unpublish first');
        return { deleted: id };
    }
    throw new HttpError(404, 'Not found');
}
