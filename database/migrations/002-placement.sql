PRAGMA foreign_keys=OFF;
BEGIN IMMEDIATE;
CREATE TABLE leads_v2 (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 kind TEXT NOT NULL CHECK(kind IN ('customer','merchant','rider','business')),
 contact TEXT NOT NULL,
 details TEXT NOT NULL CHECK(json_valid(details)),
 source TEXT NOT NULL CHECK(source IN ('top','bottom','waitlist','merchant','rider','business')),
 purpose TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 opted_out_at TEXT
) STRICT;
INSERT INTO leads_v2 SELECT * FROM leads;
DROP TABLE leads;
ALTER TABLE leads_v2 RENAME TO leads;
CREATE UNIQUE INDEX IF NOT EXISTS one_signup ON leads(kind,contact) WHERE kind != 'business';
PRAGMA user_version=2;
COMMIT;
PRAGMA foreign_keys=ON;
