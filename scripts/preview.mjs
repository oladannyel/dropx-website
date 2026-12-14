import { mkdirSync } from "node:fs";
import { openStore } from "../src/server/store.mjs";
import { previewServer } from "../src/server/http.mjs";
mkdirSync(".local", { recursive: true });
const db = openStore(".local/registrations.sqlite");
const server = previewServer(db);
server.listen(4173, "127.0.0.1", () =>
  console.log(
    "Local registration preview http://127.0.0.1:4173 — synthetic data only",
  ),
);
