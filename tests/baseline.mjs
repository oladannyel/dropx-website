import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-gpu", "--run-all-compositor-stages-before-draw"],
});
mkdirSync("test-results", { recursive: true });
try {
  if (!process.env.PUBLIC_ORIGIN)
    assert.equal(
      readFileSync("dist/index.html", "utf8"),
      readFileSync("index.html", "utf8"),
    );
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.route("https://**/*", (r) => r.abort());
  const errors = /** @type {string[]} */ ([]);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL("dist/index.html").href);
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = "eager";
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, (i) => i.decode()));
  });
  for (const width of [320, 360, 390, 430, 768, 860, 861, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    const overflow = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          "nav, header, h1, h2, .join, button,input, .fleet, .base, .faq",
        ),
      )
        .filter(
          (e) =>
            !e.closest(".street") &&
            e.getBoundingClientRect().right > innerWidth + 1,
        )
        .map((e) => e.tagName),
    );
    assert.deepEqual(overflow, [], String(width));
    assert.equal(await page.locator("#menu").isVisible(), width <= 860);
    assert.equal(await page.locator("#links").isVisible(), width > 860);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    await page.screenshot({
      fullPage: true,
      path: "test-results/prelaunch-" + width + ".png",
    });
    console.log(width, "layout passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
