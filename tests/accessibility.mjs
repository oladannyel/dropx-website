import { chromium } from "playwright-core";
import axe from "axe-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  await page.route("https://**/*", (r) => r.abort());
  await page.goto(pathToFileURL("dist/index.html").href);
  await page.addScriptTag({ content: axe.source });
  const results = [];
  /** @param {string} state */
  async function audit(state) {
    const violations = await page.evaluate(async () => {
      const report = await axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      });
      return report.violations.map(({ impact, id, nodes }) => ({
        impact,
        id,
        targets: nodes.map((n) => n.target),
      }));
    });
    return { state, violations };
  }
  results.push(await audit("desktop"));
  await page.setViewportSize({ width: 360, height: 800 });
  results.push(await audit("mobile"));
  await page.click("#menu");
  results.push(await audit("navigation"));
  await page.keyboard.press("Escape");
  await page.click(".hero form button");
  results.push(await audit("customer errors"));
  for (const kind of ["merchant", "business", "rider"]) {
    await page
      .locator('[data-open="' + kind + '"]')
      .first()
      .click();
    await page.click("dialog[open] form button");
    results.push(await audit(kind));
    await page.keyboard.press("Escape");
  }
  await page.goto(pathToFileURL("dist/waitlist.html").href);
  await page.addScriptTag({ content: axe.source });
  results.push(await audit("mobile waitlist"));
  await page.click("form button");
  results.push(await audit("waitlist errors"));
  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    "test-results/accessibility.json",
    JSON.stringify(results, null, 2),
  );
  for (const result of results)
    console.log(
      result.state,
      result.violations.map((v) => v.id),
    );
  assert.deepEqual(
    results.flatMap((r) =>
      r.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      ),
    ),
    [],
  );
} finally {
  await browser.close();
}
