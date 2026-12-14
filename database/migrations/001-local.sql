BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS leads (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL CHECK(kind IN ('customer','merchant','rider','business')),
 contact TEXT NOT NULL,
 details TEXT NOT NULL CHECK(json_valid(details)),
 source TEXT NOT NULL CHECK(source IN ('top','bottom','merchant','rider','business')),
 purpose TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 opted_out_at TEXT
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS one_signup ON leads(kind,contact) WHERE kind != 'business';
CREATE TABLE IF NOT EXISTS requests (
 token TEXT PRIMARY KEY,
 fingerprint TEXT NOT NULL,
 lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE
) STRICT;
CREATE TABLE IF NOT EXISTS outbox (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
 destination TEXT NOT NULL CHECK(destination IN ('confirmation','merchant','rider','business')),
 attempts INTEGER NOT NULL DEFAULT 0,
 state TEXT NOT NULL DEFAULT 'queued' CHECK(state IN ('queued','sending','sent','failed')),
 available_at INTEGER NOT NULL DEFAULT 0,
 UNIQUE(lead_id,destination)
) STRICT;
PRAGMA user_version = 1;
COMMIT;
