import { settings, sendNext } from "../src/server/deployment.mjs";
import { openStore } from "../src/server/store.mjs";
import { previewServer } from "../src/server/http.mjs";
import { setTimeout as delay } from "node:timers/promises";
import { once } from "node:events";
const config = settings(process.env);
const db = openStore(config.dbFile);
const server = previewServer(db, 600, config);
let stopping = false;
server.listen(config.port, "127.0.0.1");
await once(server, "listening");
console.log(
  "DropX " + config.mode + " listening on loopback port " + config.port,
);
const closed = once(server, "close");
function stop() {
  if (stopping) return;
  stopping = true;
  server.close();
}
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
while (!stopping) {
  const state = await sendNext(db, config);
  if (state === "failed")
    console.error("Delivery retries exhausted. Check the outbox.");
  await delay(state === "empty" ? 3000 : 1000);
}
await closed;
db.close();
