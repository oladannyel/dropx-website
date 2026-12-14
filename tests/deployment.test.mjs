import { test } from "node:test";
import assert from "node:assert/strict";
import { request } from "node:http";
import { once } from "node:events";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { openStore, register } from "../src/server/store.mjs";
import { settings, sendNext } from "../src/server/deployment.mjs";
import { previewServer } from "../src/server/http.mjs";
const env = {
  APP_ENV: "staging",
  PUBLIC_ORIGIN: "https://staging.example.com",
  DATABASE_PATH: resolve("demo.sqlite"),
  TEST_INBOX: "sink@example.com",
  MAIL_FROM: "notify@example.com",
  RESEND_API_KEY: "fixture",
};
const production = {
  ...env,
  APP_ENV: "production",
  TEST_INBOX: "",
  RIDER_INBOX: "rider@example.com",
  BUSINESS_INBOX: "business@example.com",
  MERCHANT_INBOX: "merchant@example.com",
};
test("reject unsafe or incomplete configurations", () => {
  for (const options of [
    { APP_ENV: "dev" },
    { PUBLIC_ORIGIN: "http://example.com" },
    { TEST_INBOX: "" },
    { DATABASE_PATH: "data" },
    { PORT: "65536" },
    { MAIL_FROM: "invalid" },
    { ...production, TEST_INBOX: env.TEST_INBOX },
    { ...production, RIDER_INBOX: "" },
  ])
    assert.throws(() => settings({ ...env, ...options }));
});
test("proxy contract and staging sink", async (t) => {
  const db = openStore(":memory:");
  const config = settings(env);
  assert.throws(() => previewServer(db, 30, settings(production)));
  const server = previewServer(db, 30, config);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    db.close();
  });
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const port = addr.port;
  /** @param {string} path @param {object} [payload] */
  function hit(path, payload) {
    return new Promise((resolve, reject) => {
      const req = request(
        {
          hostname: "127.0.0.1",
          port,
          path,
          method: payload ? "POST" : "GET",
          headers: {
            Host: new URL(config.origin).host,
            Origin: config.origin,
            "Content-Type": "application/json",
            "Idempotency-Key": randomUUID(),
          },
        },
        (res) => {
          let text = "";
          res.on("data", (chunk) => (text += chunk));
          res.on("end", () =>
            resolve({
              code: res.statusCode,
              text,
              robots: res.headers["x-robots-tag"],
            }),
          );
        },
      );
      req.on("error", reject);
      req.end(JSON.stringify(payload));
    });
  }
  const campaign = await hit("/waitlist");
  assert.equal(campaign.code, 200);
  assert.equal(campaign.text.match(/data-endpoint="/g)?.length, 1);
  assert.doesNotMatch(campaign.text, /wa\.me|Opens your email app/);
  const home = await hit("/?utm_source=demo");
  assert.equal(home.code, 200);
  assert.equal(home.robots, "noindex");
  assert.equal(home.text.match(/data-endpoint="/g)?.length, 5);
  assert.doesNotMatch(
    home.text,
    /data-local="true"|Opens your email app|fixture/,
  );
  for (const path of [
    "/healthz",
    "/sitemap.xml",
    "/robots.txt",
    "/privacy.html",
  ])
    assert.equal((await hit(path)).code, 200);
  assert.equal(
    (
      await hit("/api/register", {
        kind: "business",
        source: "business",
        email: "visitor@example.com",
        company: "Example",
        name: "Demo",
        needs: "Boxes",
      })
    ).code,
    202,
  );
  const recipients = /** @type {string[]} */ ([]);
  /** @type {typeof fetch} */
  const mock = async (url, opts) => {
    assert.equal(url, "https://api.resend.com/emails");
    recipients.push(JSON.parse(String(opts?.body)).to[0]);
    return Response.json({ id: "mock" });
  };
  assert.equal(await sendNext(db, config, mock), "sent");
  assert.equal(await sendNext(db, config, mock), "sent");
  assert.deepEqual(recipients, [env.TEST_INBOX, env.TEST_INBOX]);
});
test("confirmation, staff routing and retries", async () => {
  const db = openStore(":memory:");
  try {
    const config = settings(production);
    for (const kind of ["customer", "merchant", "business", "rider"])
      register(
        db,
        {
          kind,
          source: kind === "customer" ? "top" : kind,
          contact: "visitor@example.com",
          details: { email: "visitor@example.com" },
        },
        randomUUID(),
      );
    assert.equal(
      await sendNext(db, config, async () =>
        Response.json({}, { status: 503 }),
      ),
      "queued",
    );
    assert.equal(db.prepare("select count(*) n from leads").get()?.n, 4);
    db.exec("UPDATE outbox SET available_at=0");
    const sent = /** @type {string[]} */ ([]);
    for (let i = 0; i < 6; i++)
      assert.equal(
        await sendNext(db, config, async (url, options) => {
          const data = JSON.parse(String(options?.body));
          sent.push(data.to[0]);
          return Response.json({ id: "ok" });
        }),
        "sent",
      );
    assert.deepEqual(sent, [
      "visitor@example.com",
      "visitor@example.com",
      "merchant@example.com",
      "visitor@example.com",
      "business@example.com",
      "rider@example.com",
    ]);
  } finally {
    db.close();
  }
});
