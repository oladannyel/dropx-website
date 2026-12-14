import { renderPages } from "../scripts/pages.mjs";
import { chromium } from "playwright-core";
import { previewServer } from "../src/server/http.mjs";
import { openStore } from "../src/server/store.mjs";
import { once } from "node:events";
import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const release = renderPages("https://dropx.example");
assert.match(release.metadata, /og:image/);
assert.equal(release.campaignURL, "https://dropx.example/waitlist");
assert.match(
  release.campaignMeta,
  /og:url" content="https:\/\/dropx.example\/waitlist"/,
);
assert.match(release.metadata, /canonical/);
assert.equal(release.sitemap.match(/<loc>/g)?.length, 5);
assert.doesNotMatch(release.sitemap, /404/);
assert.match(renderPages().metadata, /noindex/);
assert.throws(() => renderPages("http://localhost"));
const db = openStore(":memory:");
const server = previewServer(db);
server.listen(0, "127.0.0.1");
await once(server, "listening");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const addr = server.address();
  assert.ok(addr && typeof addr === "object");
  const base = "http://127.0.0.1:" + addr.port;
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route("https://**/*", (r) => r.abort());
  await page.goto(base, { waitUntil: "networkidle" });
  const bytes = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .concat(performance.getEntriesByType("navigation"))
      .filter((e) => e.name.startsWith(location.origin))
      .reduce(
        (total, e) =>
          total + /** @type {PerformanceResourceTiming} */ (e).transferSize,
        0,
      ),
  );
  const html = readFileSync("dist/index.html", "utf8");
  const js = gzipSync(
    [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
      .map((m) => m[1])
      .join(""),
  ).byteLength;
  assert.ok(bytes > 100000 && bytes <= 750000, "Local first load: " + bytes);
  assert.ok(js > 0 && js <= 75000);
  assert.equal(await page.locator("img[loading=lazy]").count(), 20);
  assert.equal(await page.locator("img[fetchpriority=high]").count(), 1);
  mkdirSync("test-results", { recursive: true });
  const metrics = {
    localTransferBytes: bytes,
    gzipScriptBytes: js,
    externalFontsBlocked: true,
  };
  console.log(metrics);
  writeFileSync("test-results/budgets.json", JSON.stringify(metrics));
  for (const path of [
    "privacy.html",
    "terms.html",
    "contact.html",
    "missing/page",
  ]) {
    const res = await page.goto(base + "/" + path);
    assert.equal(res?.status(), path.includes("/") ? 404 : 200);
    assert.equal(await page.locator("h1").count(), 1);
    await page.click(".home");
    assert.equal(await page.locator(".hero").count(), 1);
  }
} finally {
  await browser.close();
  server.close();
  db.close();
}
