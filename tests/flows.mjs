import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(4000);
  const errors = /** @type {string[]} */ ([]);
  page.on("pageerror", (e) => errors.push(e.message));
  // Intercept the email handoff before the browser can open a mail client.
  const html = readFileSync("dist/index.html", "utf8").replace(
    "location.href =",
    "document.body.dataset.draft =",
  );
  assert.ok(html.includes("document.body.dataset.draft ="));
  await page.route("**/*", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/")
      return route.fulfill({ contentType: "text/html", body: html });
    if (/^\/images\/[a-z-]+\.(png|jpg)$/.test(path))
      return route.fulfill({ path: "dist" + path });
    return route.abort();
  });
  await page.goto("https://test.invalid/");
  const menu = page.locator("#menu");
  await menu.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").innerText(), "Staples");
  await page.keyboard.press("Escape");
  assert.ok(await menu.evaluate((e) => e === document.activeElement));
  for (const target of ["staples", "food", "how", "sell", "ride", "faq"]) {
    await menu.click();
    await page.locator('#links a[href="#' + target + '"]').click();
    await page.waitForURL("**/#" + target);
    assert.equal(await menu.getAttribute("aria-expanded"), "false");
    assert.ok(
      await page
        .locator("#" + target)
        .evaluate(
          (e) =>
            e.getBoundingClientRect().top >=
            document.getElementsByTagName("header")[0].offsetHeight - 1,
        ),
    );
  }
  await page.goBack();
  assert.ok(page.url().endsWith("#ride"));
  await page.locator("nav .btn").click();
  assert.equal(await page.locator(":focus").getAttribute("id"), "top-area");
  await page.fill("#top-area", "   ");
  await page.fill("#top-email", "bad");
  await page.locator(".hero form button").click();
  assert.equal(await page.locator(".hero [aria-invalid=true]").count(), 2);
  await page.fill("#top-area", "Other");
  assert.equal(await page.inputValue("#top-area"), "");
  await page.locator("details:last-child summary").click();
  for (const trigger of await page.locator("[data-open]").all()) {
    const kind = await trigger.getAttribute("data-open");
    await trigger.click();
    assert.equal(await page.locator("dialog[open]").getAttribute("id"), kind);
    await page.keyboard.press("Escape");
    assert.ok(await trigger.evaluate((e) => e === document.activeElement));
  }
  for (const form of await page.locator("form").all()) {
    const kind = await form.getAttribute("data-kind");
    if (kind !== "customer")
      await page
        .locator('[data-open="' + kind + '"]')
        .first()
        .click();
    for (const input of await form.locator("input").all()) {
      const name = await input.getAttribute("name");
      await input.fill(
        name === "email"
          ? "test@example.com"
          : name === "phone"
            ? "08000000000"
            : name === "area"
              ? "Yaba & Ikeja"
              : "Test",
      );
    }
    for (const select of await form.locator("select").all())
      await select.selectOption({ index: 1 });
    await form.locator("button").click();
    const draft = new URL(
      (await page.locator("body").getAttribute("data-draft")) || "",
    );
    assert.equal(
      draft.pathname,
      kind === "business" ? "business@dropx.africa" : "hello@dropx.africa",
    );
    assert.match(
      draft.searchParams.get("body") || "",
      kind === "business" ? /Delivery needs: Test/ : /Lagos area: Yaba & Ikeja/,
    );
    assert.match(
      await form.locator("[role=status]").innerText(),
      /Send the draft/,
    );
    await page.evaluate(() => delete document.body.dataset.draft);
    if (kind !== "customer") await page.locator("dialog[open] .close").click();
  }
  console.log(
    "Navigation, keyboard, dialogs, validation and all five drafts passed",
  );
  // Only the test document receives an endpoint. No application data leaves the browser.
  await page
    .locator(".hero form")
    .evaluate((e) => e.setAttribute("data-endpoint", "/fixture"));
  for (const outcome of [
    "offline",
    "500",
    "429",
    "unconfirmed",
    "saved",
    "duplicate",
  ]) {
    await page.fill("#top-email", "test@example.com");
    await page.fill("#top-area", "Yaba");
    const button = page.locator(".hero form button");
    const status = page.locator(".hero [role=status]");
    await page.route(
      "**/fixture",
      async (route) => {
        assert.equal(route.request().postDataJSON().kind, "customer");
        assert.ok(await button.isDisabled());
        if (outcome === "offline") return route.abort();
        await route.fulfill({
          status: Number(outcome) || 200,
          json: {
            accepted: outcome !== "unconfirmed",
            duplicate: outcome === "duplicate",
          },
        });
      },
      { times: 1 },
    );
    await button.click();
    await page.waitForSelector(".hero button:enabled:visible");
    const success = ["saved", "duplicate"].includes(outcome);
    assert.match(
      await status.innerText(),
      success
        ? /Thanks/
        : outcome === "429"
          ? /wait a moment/
          : /couldn’t save/,
    );
    if (success) {
      assert.equal(await status.getAttribute("data-state"), "saved");
      await page.locator("nav .btn").click();
      assert.ok(
        await page
          .locator(".hero .again")
          .evaluate((e) => e === document.activeElement),
      );
      await page.click(".hero .again");
      assert.equal(await page.locator(":focus").getAttribute("id"), "top-area");
    }
    assert.equal(await page.inputValue("#top-area"), success ? "" : "Yaba");
  }
  assert.deepEqual(errors, []);
  console.log("Submission fixtures passed");
} finally {
  await browser.close();
}
