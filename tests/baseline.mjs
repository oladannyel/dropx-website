import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-gpu", "--run-all-compositor-stages-before-draw"],
});
mkdirSync("test-results", { recursive: true });
try {
  for (const width of [320, 390, 768, 860, 861, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      reducedMotion: "reduce",
    });
    await page.route("https://**/*", (route) => route.abort());
    const errors = /** @type {string[]} */ ([]);
    page.on("pageerror", (error) => errors.push(error.message));
    const shots = [];
    for (const file of ["index.html", "dist/index.html"]) {
      await page.goto(pathToFileURL(resolve(file)).href);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          Array.from(document.images, (image) => image.decode()),
        );
      });
      assert.equal(
        await page.evaluate(() =>
          Array.from(document.images).every((i) => i.naturalWidth > 0),
        ),
        true,
      );
      shots.push(
        await page.screenshot({
          fullPage: true,
          path: "test-results/" + width + "-" + shots.length + ".png",
        }),
      );
    }
    assert.deepEqual(errors, []);
    assert.ok(shots[0].equals(shots[1]), "Visual regression at " + width);
    console.log(width, "px matched");
    await page.close();
  }
} finally {
  await browser.close();
}
