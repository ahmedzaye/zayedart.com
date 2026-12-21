// Text-only rendering: never interpret archive or author content as HTML.
export function inlineParts(text) {
    const out = [];
    const pattern = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;
    let cursor = 0;
    for (const match of text.matchAll(pattern)) {
        if (match.index > cursor) out.push({type:'text',text:text.slice(cursor,match.index)});
        const raw = match[0], strong = raw.startsWith('**');
        out.push({type:strong?'strong':'em',text:raw.slice(strong?2:1,strong?-2:-1)});
        cursor = match.index + raw.length;
    }
    if (cursor < text.length) out.push({type:'text',text:text.slice(cursor)});
    return out;
}
export function blocks(text) {
    const result = [];
    let paragraph = [];
    const flush = () => { if (paragraph.length) { result.push({type:'p',text:paragraph.join('\n')}); paragraph=[]; } };
    for (const line of text.replace(/\r\n?/g,'\n').split('\n')) {
        if (!line.trim()) { flush(); continue; }
        if (/^#{1,3} /.test(line)) { flush(); result.push({type:'h3',text:line.replace(/^#{1,3} /,'')}); }
        else if (line.startsWith('> ')) { flush(); result.push({type:'blockquote',text:line.slice(2)}); }
        else paragraph.push(line);
    }
    flush();
    return result;
}
export function parseCorpus(text) {
    // Match the actual archive delimiters; retain body verbatim except the single
    // blank separator line on either side. Do not guess missing dates or text.
    const normalized = text.replace(/\r\n?/g,'\n');
    const pattern = /^<!-- بداية النص -->[ \t]*\n([\s\S]*?)^<!-- نهاية النص -->[ \t]*$/gm;
    const entries = [];
    let previousEnd = 0;
    for (const match of normalized.matchAll(pattern)) {
        const header = normalized.slice(previousEnd,match.index);
        const headings = [...header.matchAll(/^###\s+(\d+)\.\s+(.+)$/gm)];
        previousEnd = match.index + match[0].length;
        if (!headings.length) continue;
        const [,number,title] = headings.at(-1);
        const content = match[1].replace(/^\n/,'').replace(/\n\n$/,'');
        if (!content.trim()) continue;
        entries.push({number,title,content,slug:'archive-'+number,language:/\p{Script=Arabic}/u.test(content)?'ar':'en'});
    }
    return entries;
}
