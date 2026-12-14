import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
/** @typedef {NonNullable<ReturnType<typeof import('./registration.mjs').validate>>} Registration */
/** @param {string} filename */
export function openStore(filename) {
  const db = new DatabaseSync(filename);
  db.exec(
    "PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA secure_delete=ON",
  );
  if (db.prepare("PRAGMA user_version").get()?.user_version === 0)
    db.exec(
      readFileSync(
        new URL("../../database/migrations/001-local.sql", import.meta.url),
        "utf8",
      ),
    );
  if (db.prepare("PRAGMA user_version").get()?.user_version === 1)
    db.exec(
      readFileSync(
        new URL("../../database/migrations/002-placement.sql", import.meta.url),
        "utf8",
      ),
    );
  if (db.prepare("PRAGMA user_version").get()?.user_version !== 2)
    throw Error("Unknown schema");
  return db;
}
/** @template T @param {DatabaseSync} db @param {()=>T} operation */
function transaction(db, operation) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
/** @param {DatabaseSync} db @param {Registration} lead @param {string} token */
export function register(db, lead, token) {
  return transaction(db, () => {
    const { kind, contact, source, details } = lead;
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(lead))
      .digest("hex");
    const previous = db
      .prepare("SELECT fingerprint FROM requests WHERE token=?")
      .get(token);
    if (previous) return previous.fingerprint === fingerprint;
    const purpose =
      kind === "customer" ? "launch-update-v1" : "reply-to-enquiry-v1";
    const result = db
      .prepare(
        `INSERT INTO leads(kind,contact,details,source,purpose)
 VALUES(?,?,?,?,?) ON CONFLICT(kind,contact) WHERE kind!='business' DO NOTHING`,
      )
      .run(kind, contact, JSON.stringify(details), source, purpose);
    if (!result.changes) return true;
    const id = result.lastInsertRowid;
    db.prepare("INSERT INTO requests VALUES(?,?,?)").run(
      token,
      fingerprint,
      id,
    );
    const enqueue = db.prepare(
      "INSERT INTO outbox(lead_id,destination) VALUES (?,?)",
    );
    if (kind !== "rider") enqueue.run(id, "confirmation");
    if (kind !== "customer") enqueue.run(id, kind);
    return true;
  });
}
/** @param {DatabaseSync} db @param {number} id */
export function optOut(db, id) {
  transaction(db, () => {
    db.prepare(
      "UPDATE leads SET opted_out_at=CURRENT_TIMESTAMP WHERE id=?",
    ).run(id);
    db.prepare("DELETE FROM outbox WHERE lead_id=? AND state!=?").run(
      id,
      "sent",
    );
  });
}
/** @param {DatabaseSync} db @param {number} id */
export function erase(db, id) {
  db.prepare("DELETE FROM leads WHERE id=?").run(id);
}
/** @param {DatabaseSync} db @param {(job:{id:number,leadId:number,destination:string})=>Promise<void>} deliver @param {number} [now] */
export async function dispatchOne(db, deliver, now = Date.now()) {
  const job = transaction(db, () => {
    const row = db
      .prepare(
        `SELECT id,lead_id,destination,attempts FROM outbox
 WHERE state IN ('queued','sending') AND available_at<=? ORDER BY id LIMIT 1`,
      )
      .get(now);
    if (!row) return null;
    db.prepare(
      "UPDATE outbox SET state='sending',available_at=?,attempts=attempts+1 WHERE id=?",
    ).run(now + 120000, row.id);
    return {
      id: Number(row.id),
      leadId: Number(row.lead_id),
      destination: String(row.destination),
      attempt: Number(row.attempts) + 1,
    };
  });
  if (!job) return "empty";
  let state = "sent";
  try {
    await deliver(job);
  } catch {
    state = job.attempt >= 4 ? "failed" : "queued";
  }
  db.prepare(
    "UPDATE outbox SET state=?,available_at=? WHERE id=? AND attempts=?",
  ).run(state, now + 60000 * 2 ** (job.attempt - 1), job.id, job.attempt);
  return state;
}
