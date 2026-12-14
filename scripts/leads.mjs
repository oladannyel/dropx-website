import { existsSync } from "node:fs";
import { openStore, optOut, erase } from "../src/server/store.mjs";
const file = process.env.DATABASE_PATH || ".local/registrations.sqlite";
if (!existsSync(file)) throw Error("Run npm run preview first.");
const db = openStore(file);
const [command = "summary", argument] = process.argv.slice(2);
try {
  if (command === "demand") {
    console.table(
      db
        .prepare(
          "SELECT lower(trim(json_extract(details,'$.area'))) AS area, count(*) AS registrations, sum(source='top') AS hero, sum(source='bottom') AS footer, sum(source='waitlist') AS waitlist FROM leads WHERE kind='customer' AND opted_out_at IS NULL GROUP BY area ORDER BY registrations DESC, area",
        )
        .all(),
    );
  } else if (command === "summary") {
    console.table(
      db
        .prepare(
          "SELECT id,kind,source,created_at,opted_out_at FROM leads ORDER BY id DESC LIMIT 50",
        )
        .all(),
    );
    console.table(
      db
        .prepare(
          "SELECT destination,state,count(*) AS jobs FROM outbox GROUP BY destination,state",
        )
        .all(),
    );
  } else {
    const id = Number(argument);
    if (!Number.isSafeInteger(id) || id < 1)
      throw Error("A positive registration ID is required.");
    const row = db.prepare("SELECT * FROM leads WHERE id=?").get(id);
    if (!row) throw Error("No matching registration.");
    if (command === "show") console.log(JSON.stringify(row, null, 2));
    else if (command === "opt-out") optOut(db, id);
    else if (command === "erase") erase(db, id);
    else throw Error("Expected demand, summary, show, opt-out or erase.");
  }
} finally {
  db.close();
}
