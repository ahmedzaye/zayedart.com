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
    if (!SLUG.test(slug)) throw new Error('Invalid slug (use lowercase letters, digits and dashes)');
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
