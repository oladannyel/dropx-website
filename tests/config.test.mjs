import test from "node:test";
import assert from "node:assert/strict";
import { site, launchMode } from "../src/config/site.mjs";
test("only prelaunch is enabled", () => {
  assert.equal(launchMode(), "prelaunch");
  assert.equal(launchMode("prelaunch"), "prelaunch");
  assert.throws(() => launchMode("live"));
  assert.throws(() => launchMode("typo"));
  assert.notEqual(String(site.contact), site.business);
});
