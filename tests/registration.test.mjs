import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { chromium } from "playwright-core";
import {
  openStore,
  register,
  optOut,
  erase,
  dispatchOne,
} from "../src/server/store.mjs";
import { validate } from "../src/server/registration.mjs";
import { previewServer } from "../src/server/http.mjs";
const customer = {
  kind: "customer",
  source: "top",
  email: "Test@Example.com",
  area: " Yaba ",
};
const rider = {
  kind: "rider",
  source: "rider",
  phone: "08000000000",
  name: "Example",
  area: "Lagos",
  vehicle: "Car",
  ownership: "Yes",
};
const business = {
  kind: "business",
  source: "business",
  company: "Demo",
  email: customer.email,
  name: "Example",
  needs: "Test",
};
/** @param {import("node:test").TestContext} t */
async function setup(t, limit = 30) {
  const db = openStore(":memory:");
  const server = previewServer(db, limit);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    db.close();
  });
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const origin = "http://127.0.0.1:" + addr.port;
  const url = origin + "/api/register";
  /** @param {unknown} lead */
  const post = (lead, key = randomUUID(), sender = origin) =>
    fetch(url, {
      method: "POST",
      headers: {
        origin: sender,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(lead),
    });
  /** @param {string} table */
  const count = (table) =>
    db.prepare("SELECT count(*) AS n FROM " + table).get()?.n;
  return { db, origin, url, post, count };
}
test("durable storage, retries, opt-out, erasure and queue rollback", () => {
  const dir = mkdtempSync(join(tmpdir(), "dropx-"));
  const file = join(dir, "test.sqlite");
  const lead = validate(customer);
  assert.ok(lead);
  const first = openStore(file);
  const token = randomUUID();
  register(first, lead, token);
  first.close();
  const db = openStore(file);
  try {
    assert.equal(register(db, lead, token), true);
    assert.equal(
      db.prepare("SELECT contact FROM leads").get()?.contact,
      "test@example.com",
    );
    assert.equal(db.prepare("SELECT count(*) AS n FROM outbox").get()?.n, 1);
    optOut(db, 1);
    assert.ok(db.prepare("SELECT opted_out_at FROM leads").get()?.opted_out_at);
    assert.equal(db.prepare("SELECT * FROM outbox").get(), undefined);
    erase(db, 1);
    assert.equal(db.prepare("SELECT * FROM requests").get(), undefined);
    db.exec("DROP TABLE outbox");
    assert.throws(() => register(db, lead, token));
    assert.equal(db.prepare("SELECT * FROM leads").get(), undefined);
  } finally {
    db.close();
    unlinkSync(file);
    rmdirSync(dir);
  }
});
test("concurrent requests, repeat enquiries and normalized contacts", async (t) => {
  const { post, count } = await setup(t);
  const responses = await Promise.all([
    post(customer),
    post({ ...customer, source: "bottom", email: "test@example.com" }),
    post(customer),
  ]);
  for (const res of responses) {
    assert.equal(res.status, 202);
    assert.deepEqual(await res.json(), { accepted: true });
  }
  assert.equal(count("leads"), 1);
  assert.equal(count("outbox"), 1);
  await post(rider);
  await post({ ...rider, phone: "+234 800 000 0000" });
  assert.equal(count("leads"), 2);
  const key = randomUUID();
  await post(business, key);
  await post(business, key);
  assert.equal(
    (await post({ ...business, needs: "Changed" }, key)).status,
    409,
  );
  await post(business);
  assert.equal(count("leads"), 4);
  assert.equal(count("outbox"), 6);
});
test("invalid submissions, private records and database errors", async (t) => {
  const { db, post, count, url, origin } = await setup(t);
  for (const path of [
    "/leads",
    "/.local/registrations.sqlite",
    "/api/register/1",
  ])
    assert.equal((await fetch(origin + path)).status, 404);
  assert.equal((await fetch(url)).status, 405);
  assert.equal(
    (await post(customer, randomUUID(), "https://example.com")).status,
    403,
  );
  for (const data of [
    null,
    {},
    [],
    { ...customer, area: "  " },
    { ...customer, area: "Other" },
    { ...customer, website: "spam" },
    { ...customer, source: "rider" },
    { ...customer, email: "bad" },
    { ...customer, extra: true },
    { ...rider, vehicle: "Jet" },
    { ...rider, phone: "invalid" },
    { ...business, needs: "X".repeat(251) },
  ])
    assert.equal((await post(data)).status, 422);
  assert.equal(
    (await post({ ...customer, area: "x".repeat(9000) })).status,
    413,
  );
  assert.equal(count("leads"), 0);
  db.exec("DROP TABLE outbox");
  const failed = await post(customer);
  assert.equal(failed.status, 503);
  assert.deepEqual(await failed.json(), { accepted: false });
  assert.equal(count("leads"), 0);
});
test("rate limiting and bounded independent retries", async (t) => {
  const { db, post, count } = await setup(t, 1);
  await post(customer);
  assert.equal((await post(customer)).status, 429);
  const fail = async () => {
    throw Error("synthetic outage");
  };
  assert.equal(await dispatchOne(db, fail, 0), "queued");
  assert.equal(await dispatchOne(db, fail, 1), "empty");
  await dispatchOne(db, fail, 60000);
  await dispatchOne(db, fail, 180000);
  assert.equal(await dispatchOne(db, fail, 420000), "failed");
  assert.equal(await dispatchOne(db, fail, 900000), "empty");
  assert.equal(count("leads"), 1);
});
test("all five forms submit to real local storage through Chrome", async (t) => {
  const { db, origin, count } = await setup(t);
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  await page.route("https://**/*", (route) => route.abort());
  await page.goto(origin);
  assert.equal(await page.locator("[name=website]:visible").count(), 0);
  for (const form of await page.locator("form").all()) {
    const kind = await form.getAttribute("data-kind");
    if (kind !== "customer")
      await page
        .locator('[data-open="' + kind + '"]')
        .first()
        .click();
    for (const field of await form.locator("input:visible").all()) {
      const name = await field.getAttribute("name");
      await field.fill(
        name === "email"
          ? "demo@example.com"
          : name === "phone"
            ? "08000000000"
            : name === "area"
              ? "Yaba"
              : "Demo",
      );
    }
    for (const select of await form.locator("select").all())
      await select.selectOption({ index: 1 });
    await form.locator("button").click();
    await form.getByText(/Local test complete/).waitFor();
    if (kind !== "customer") await page.locator("dialog[open] .close").click();
  }
  await page.goto(origin + "/waitlist?utm_source=test");
  await page.fill("#waitlist-area", "Yaba");
  await page.fill("#waitlist-email", "demo@example.com");
  await page.click("form button");
  await page.getByText(/Local test complete/).waitFor();
  assert.equal(count("leads"), 4);
  assert.equal(count("outbox"), 6);
  assert.equal(
    await dispatchOne(db, async (job) =>
      assert.equal(job.destination, "confirmation"),
    ),
    "sent",
  );
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM outbox WHERE state='sent'").get()?.n,
    1,
  );
});

test("v1 upgrade retains signups, outbox, foreign keys and first placement", () => {
  const dir = mkdtempSync(join(tmpdir(), "dropx-upgrade-"));
  const file = join(dir, "old.sqlite");
  const old = new DatabaseSync(file);
  old.exec(readFileSync("database/migrations/001-local.sql", "utf8"));
  const entry = validate(customer);
  assert.ok(entry);
  register(old, entry, randomUUID());
  old.close();
  const db = openStore(file);
  try {
    const campaign = validate({ ...customer, source: "waitlist" });
    assert.ok(campaign);
    register(db, campaign, randomUUID());
    assert.equal(db.prepare("select source from leads").get()?.source, "top");
    assert.equal(db.prepare("select count(*) n from outbox").get()?.n, 1);
    assert.deepEqual(db.prepare("pragma foreign_key_check").all(), []);
    erase(db, 1);
    assert.equal(db.prepare("select count(*) n from requests").get()?.n, 0);
    register(db, campaign, randomUUID());
    assert.equal(
      db.prepare("select source from leads").get()?.source,
      "waitlist",
    );
  } finally {
    db.close();
    unlinkSync(file);
    rmdirSync(dir);
  }
});
