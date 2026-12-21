import { validateWriting } from '../../shared/writings.mjs';
import {commitWriting,verifyWritingPublication,makeSnapshot} from './writings-publication.js';

// Only invoked after the existing Access JWT and same-origin write guards.
export async function writingsApi(request, env, HttpError, github) {
    const db = env.WRITINGS_DB;
    if (!db || typeof db.prepare !== 'function') throw new HttpError(503, 'Private writings database is not configured');
    const url = new URL(request.url);
    const id = url.pathname.split('/')[3];
    const method = request.method;
    const action = url.pathname.split('/')[4];
    if (id && !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)) throw new HttpError(404, 'Writing not found');
    const get = async (id) => db.prepare('SELECT * FROM writings WHERE id = ?').bind(id).first();
    const view = row => {
        const { tags_json, pending_token, published_snapshot, ...rest } = row;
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
        const {results} = await db.prepare('SELECT id, slug, title, excerpt, category, tags_json, language, written_date, status, created_at, updated_at, published_at, published_revision, publication_commit, pending_action, revision FROM writings ORDER BY updated_at DESC, id LIMIT 50 OFFSET ?').bind((page - 1) * 50).all();
        return { writings: results.map(view), page };
    }
    if (method === 'GET' && id && action === 'publication') {
        const row=await get(id);
        if(!row)throw new HttpError(404,'Writing not found');
        return verifyWritingPublication(env,row,{...github,HttpError});
    }
    if(method==='POST' && id && ['publish','unpublish'].includes(action)){
        if(env.WRITINGS_PUBLISH_ENABLED!=='1')throw new HttpError(503,'Writing publication is not enabled');
        const rev=revision(await readBody());
        let row=await get(id);
        if(!row)throw new HttpError(404,'Writing not found');
        if(row.revision!==rev)throw new HttpError(409,'Writing changed; reload');
        if(row.pending_action && row.pending_action!==action)throw new HttpError(409,'Finish the pending action first');
        if(!row.pending_action){
            if(action==='unpublish'&&row.status!=='published')throw new HttpError(409,'Writing is not published');
            if(action==='publish'){
                try {makeSnapshot({...row,pending_at:new Date().toISOString()});}
                catch {throw new HttpError(400,'A valid nonempty writing is required');}
            }
            const token=crypto.randomUUID(),now=new Date().toISOString();
            const result=await db.prepare('UPDATE writings SET pending_action=?,pending_token=?,pending_at=? WHERE id=? AND revision=? AND pending_action IS NULL').bind(action,token,now,id,rev).run();
            if(result.meta.changes!==1)throw new HttpError(409,'Writing changed; reload');
            row=await get(id);
            if(!row||row.pending_token!==token)throw new HttpError(409,'Publication changed; reload');
        }
        const token=row.pending_token;
        async function assertPending(){
            const latest=await get(id);
            if(!latest||latest.pending_token!==token||latest.revision!==rev)throw new HttpError(409,'Publication changed; reload');
        }
        // On any failure the durable intent remains. Reopen and retry only the same action.
        const result=await commitWriting(env,row,action,{...github,HttpError,assertPending});
        const snapshot=result.snapshot;
        const updated=await db.prepare('UPDATE writings SET status=?,published_at=?,published_revision=?,publication_commit=?,publication_slug=?,published_snapshot=?,revision=revision+?,pending_action=NULL,pending_token=NULL,pending_at=NULL WHERE id=? AND revision=? AND pending_token=?').bind(snapshot?'published':'draft',snapshot?.publishedAt??null,snapshot?.revision??null,result.commit,row.slug,snapshot?JSON.stringify(snapshot):null,snapshot?0:1,id,rev,token).run();
        if(updated.meta.changes!==1)throw new HttpError(409,'Publication changed; reload');
        return {writing:view(await get(id)),publication:{status:'pending',commit:result.commit}};
    }
    if(action)throw new HttpError(404,'Not found');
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
        const result = await write(db.prepare("UPDATE writings SET slug=?, title=?, content=?, excerpt=?, category=?, tags_json=?, language=?, cover_image=?, written_date=?, updated_at=?, revision=revision+1 WHERE id=? AND revision=? AND pending_action IS NULL AND (status='draft' OR slug=?)").bind(...values(w), new Date().toISOString(), id, rev, w.slug));
        if (result.meta.changes !== 1) throw new HttpError(409, 'Writing changed or slug is published; reload');
        return { writing: view(await get(id)) };
    }
    if (method === 'DELETE' && id) {
        const rev = revision(await readBody());
        const row=await get(id);
        if(row?.publication_commit){
            const verified=await verifyWritingPublication(env,row,{...github,HttpError});
            if(verified.status!=='unpublished')throw new HttpError(409,'Confirm removal from the live site before deleting');
        }
        const result = await db.prepare("DELETE FROM writings WHERE id=? AND revision=? AND status='draft' AND pending_action IS NULL").bind(id, rev).run();
        if (result.meta.changes !== 1) throw new HttpError(409, 'Writing changed or is published; reload or unpublish first');
        return { deleted: id };
    }
    throw new HttpError(404, 'Not found');
}
