import { manifest } from "../scripts/artifact.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  writeFileSync,
  mkdtempSync,
  cpSync,
  readFileSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { openStore, register } from "../src/server/store.mjs";
import { backup } from "node:sqlite";
test("release inventory, rejection and local recovery", async () => {
  const expected = manifest("dist");
  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    "test-results/manifest.json",
    JSON.stringify(
      { revision: process.env.GITHUB_SHA ?? "local", files: expected },
      null,
      2,
    ),
  );
  const dir = mkdtempSync(join(tmpdir(), "dropx-drill-"));
  const candidate = join(dir, "candidate");
  cpSync("dist", candidate, { recursive: true });
  const db = openStore(join(dir, "live.sqlite"));
  try {
    register(
      db,
      {
        kind: "customer",
        source: "top",
        details: { area: "Yaba", email: "test@example.com" },
        contact: "test@example.com",
      },
      "first",
    );
    const snapshot = join(dir, "snapshot.sqlite");
    await backup(db, snapshot);
    register(
      db,
      {
        kind: "customer",
        source: "bottom",
        details: { area: "Yaba", email: "test2@example.com" },
        contact: "test2@example.com",
      },
      "second",
    );
    const index = join(candidate, "index.html");
    writeFileSync(
      index,
      readFileSync(index, "utf8").replace("Chop well", "Broken"),
    );
    assert.notDeepEqual(manifest(candidate), expected);
    writeFileSync(join(candidate, ".env"), "synthetic");
    assert.throws(() => manifest(candidate));
    const restored = join(dir, "recovered");
    cpSync("dist", restored, { recursive: true });
    assert.deepEqual(manifest(restored), expected);
    assert.equal(db.prepare("select count(*) n from leads").get()?.n, 2);
    const copy = openStore(snapshot);
    try {
      assert.equal(
        copy.prepare("PRAGMA integrity_check").get()?.integrity_check,
        "ok",
      );
      assert.equal(copy.prepare("select count(*) n from leads").get()?.n, 1);
      assert.equal(copy.prepare("select count(*) n from outbox").get()?.n, 1);
    } finally {
      copy.close();
    }
  } finally {
    db.close();
  }
});
