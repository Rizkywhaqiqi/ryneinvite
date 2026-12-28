CREATE TABLE IF NOT EXISTS drafts (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, title TEXT NOT NULL, tier TEXT NOT NULL,
 version TEXT NOT NULL, created INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS draft_owner ON drafts(owner,created);
CREATE TABLE IF NOT EXISTS orders (
 invoice TEXT PRIMARY KEY, draft TEXT UNIQUE NOT NULL REFERENCES drafts(id),
 amount INTEGER NOT NULL CHECK(amount>0), paid INTEGER, redirect TEXT
);
