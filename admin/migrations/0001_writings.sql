-- Private D1 database; do not store draft contents in the public repository.
CREATE TABLE IF NOT EXISTS writings (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 200),
    content TEXT NOT NULL CHECK(length(content) <= 60000),
    excerpt TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    tags_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(tags_json) AND json_type(tags_json) = 'array'),
    language TEXT NOT NULL CHECK(language IN ('ar','en')),
    cover_image TEXT,
    written_date TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    published_at TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
    published_revision INTEGER,
    publication_commit TEXT,
    revision INTEGER NOT NULL DEFAULT 1 CHECK(revision >= 1)
);
CREATE INDEX IF NOT EXISTS writings_updated_idx ON writings(updated_at DESC, id);
