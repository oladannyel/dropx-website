import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
test("all local destinations and assets resolve", () => {
  assert.doesNotMatch(html, /\{\{\w+\}\}/);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (url.startsWith("#")) assert.ok(ids.includes(url.slice(1)), url);
    else if (!/^(https:|mailto:|tel:|data:)/.test(url))
      assert.ok(existsSync("dist/" + url), url);
  }
  assert.equal(html.match(/data-kind="customer"/g)?.length, 2);
  assert.doesNotMatch(
    html,
    /December 2026|data-endpoint=|prepaid delivery|Rider app|DropX wallet/,
  );
  assert.equal(
    html.match(/<img alt="(The Meat Embassy|FaaDaaKaa)" src="data:image\/webp/g)
      ?.length,
    2,
  );
});
