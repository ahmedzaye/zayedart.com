import { isDate, SLUG } from './photography.mjs';

export const WRITING_LIMIT = 60000;
export function validateWriting(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Writing must be an object');
    function field(key, limit, required = false, preserve = false) {
        const raw = input[key] ?? '';
        if (typeof raw !== 'string' || raw.length > limit || (required && !raw.trim())) throw new Error('Invalid ' + key);
        if (raw.includes('\u0000')) throw new Error('Invalid ' + key);
        return preserve ? raw : raw.trim();
    }
    const title = field('title', 200, true);
    const slug = field('slug', 100, true);
    if (!SLUG.test(slug) || slug === 'index') throw new Error('Invalid slug (use lowercase letters, digits and dashes)');
    const content = field('content', WRITING_LIMIT, false, true);
    const excerpt = field('excerpt', 500);
    const category = field('category', 80);
    const language = input.language;
    if (!['ar', 'en'].includes(language)) throw new Error('Invalid language');
    const tags = input.tags ?? [];
    if (!Array.isArray(tags) || tags.length > 20 || tags.some(t => typeof t !== 'string' || !t.trim() || t.length > 60 || t.includes('\u0000'))) throw new Error('Invalid tags');
    const coverImage = input.coverImage ?? null;
    if (coverImage !== null && (typeof coverImage !== 'string' || !/^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:webp|png|jpg|jpeg)$/i.test(coverImage))) throw new Error('Invalid cover image');
    const writtenDate = input.writtenDate ?? null;
    if (writtenDate !== null && !isDate(writtenDate)) throw new Error('Invalid written date');
    return { title, slug, content, excerpt, category, tags: [...new Set(tags.map(t => t.trim()))], language, coverImage, writtenDate };
}

const PUBLIC_KEYS = ['id','revision','publishedAt','title','slug','content','excerpt','category','tags','language','coverImage','writtenDate'];
function exactKeys(value, keys) {
    return value !== null && typeof value === 'object' && !Array.isArray(value) &&
        Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));
}
export function validatePublicWritings(data) {
    if (!exactKeys(data,['version','writings']) || data.version !== 1 || !Array.isArray(data.writings)) throw new Error('Invalid public writings catalog');
    const ids = new Set(), slugs = new Set();
    return data.writings.map(item => {
        if (!exactKeys(item,PUBLIC_KEYS)) throw new Error('Unexpected public writing fields');
        if (typeof item.id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(item.id)) throw new Error('Invalid public writing ID');
        if (!Number.isSafeInteger(item.revision) || item.revision < 1) throw new Error('Invalid public revision');
        if (typeof item.publishedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(item.publishedAt) || !Number.isFinite(Date.parse(item.publishedAt)) || new Date(item.publishedAt).toISOString() !== item.publishedAt) throw new Error('Invalid publication date');
        const fields = validateWriting(item);
        if (!fields.content.trim()) throw new Error('Published writing must not be empty');
        if (ids.has(item.id) || slugs.has(fields.slug)) throw new Error('Duplicate public writing ID or slug');
        ids.add(item.id); slugs.add(fields.slug);
        return {id:item.id,revision:item.revision,publishedAt:item.publishedAt,...fields};
    });
}
