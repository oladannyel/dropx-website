import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
/** @param {string} root */
export function manifest(root) {
  const html = readFileSync(join(root, "index.html"), "utf8");
  assert.match(html, /Coming soon to Lagos/);
  assert.doesNotMatch(
    html,
    /data-endpoint=|127\.0\.0\.1|\.sqlite|December 2026/,
  );
  const wanted = new Set([
    "index.html",
    "waitlist.html",
    "privacy.html",
    "terms.html",
    "contact.html",
    "404.html",
    "robots.txt",
    "sitemap.xml",
    ...[...html.matchAll(/src="(images\/[a-z-]+\.(?:jpg|png))"/g)].map(
      (m) => m[1],
    ),
  ]);
  assert.ok(wanted.size > 1);
  const paths = readdirSync(root, { recursive: true, encoding: "utf8" })
    .map((s) => s.replaceAll("\\", "/"))
    .sort();
  assert.deepEqual(
    paths,
    [...wanted, "images"].sort(),
    "Build contains missing or unexpected files",
  );
  assert.ok(lstatSync(join(root, "images")).isDirectory());
  return paths
    .filter((p) => p !== "images")
    .map((path) => {
      const file = join(root, path);
      assert.ok(lstatSync(file).isFile());
      const bytes = readFileSync(file);
      assert.ok(bytes.length > 0);
      return {
        path,
        size: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
    });
}
