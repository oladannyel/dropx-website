import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { Buffer } from "node:buffer";
import { validate } from "./registration.mjs";
import { register } from "./store.mjs";

/** @param {import('node:sqlite').DatabaseSync} db @param {number} [limit] @param {Pick<ReturnType<typeof import("./deployment.mjs").settings>,"mode"|"origin">} [config] */
export function previewServer(db, limit = 30, config) {
  /** @param {string} file */
  function connect(file) {
    const local = readFileSync(file, "utf8")
      .replaceAll(
        '<form class="join"',
        '<form data-local="true" data-endpoint="/api/register" class="join"',
      )
      .replaceAll(
        /<p class="hint">Opens your email app\.[^<]*<\/p>/g,
        '<p class="hint">Local test only. Use sample details. No email will be sent.</p>',
      )
      .replaceAll(
        "Get an email when DropX reaches your area.",
        "Try the DropX waitlist.",
      )
      .replaceAll(
        "<fieldset disabled>",
        '<span hidden><input type="text" name="website" tabindex="-1" autocomplete="off"></span><fieldset disabled>',
      );
    const html = config
      ? local
          .replaceAll('data-local="true" ', "")
          .replaceAll(
            "Try the DropX waitlist.",
            "Get an email when DropX reaches your area.",
          )
          .replaceAll(
            "Local test only. Use sample details. No email will be sent.",
            config.mode === "staging"
              ? "Staging only. Use sample details."
              : "We’ll use your details to respond to your request.",
          )
      : local;
    return html;
  }
  const html = connect("dist/index.html");
  const campaign = connect("dist/waitlist.html");
  if (!campaign.includes('data-endpoint="/api/register"'))
    throw Error("Waitlist form missing");
  if (html.match(/data-endpoint=/g)?.length !== 5)
    throw Error("Registration forms missing");
  if (
    config?.mode === "production" &&
    !html.includes('rel="canonical" href="' + config.origin + '/"')
  )
    throw Error("Rebuild with the production origin");
  if (config?.mode === "staging" && !html.includes("noindex"))
    throw Error("Rebuild for staging");
  let start = Date.now(),
    attempts = 0;
  return createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    /** @param {number} code */
    function reply(code) {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ accepted: code === 202 }));
    }
    const host = config
      ? new URL(config.origin).host
      : "127.0.0.1:" + req.socket.localPort;
    if (config?.mode !== "production") res.setHeader("X-Robots-Tag", "noindex");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
    );
    if (req.headers.host !== host) return reply(403);
    const path = (req.url ?? "").split("?")[0];
    if (req.method === "GET" && path === "/healthz") {
      try {
        db.prepare("SELECT id FROM leads LIMIT 1").get();
        res.writeHead(200);
        res.end("ok");
      } catch {
        reply(503);
      }
      return;
    }
    if (
      req.method === "GET" &&
      ["/robots.txt", "/sitemap.xml"].includes(path)
    ) {
      res.writeHead(200, {
        "Content-Type": path.endsWith(".xml")
          ? "application/xml"
          : "text/plain",
      });
      res.end(readFileSync("dist" + path));
      return;
    }
    if (req.method === "GET" && path === "/waitlist/") {
      res.writeHead(308, { Location: "/waitlist" });
      res.end();
      return;
    }
    if (
      req.method === "GET" &&
      ["/waitlist", "/waitlist.html"].includes(path)
    ) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(campaign);
      return;
    }
    if (req.method === "GET" && ["/", "/index.html"].includes(path)) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    if (req.method === "GET" && /^\/images\/[a-z-]+\.(jpg|png)$/.test(path)) {
      try {
        const bytes = readFileSync("dist" + path);
        res.writeHead(200, {
          "Content-Type": path.endsWith(".png") ? "image/png" : "image/jpeg",
        });
        res.end(bytes);
      } catch {
        reply(404);
      }
      return;
    }
    if (req.method === "GET" && path !== "/api/register") {
      const found = ["/privacy.html", "/terms.html", "/contact.html"].includes(
        path,
      );
      res.writeHead(found ? 200 : 404, {
        "Content-Type": "text/html; charset=utf-8",
        ...(!found ? { "X-Robots-Tag": "noindex" } : {}),
      });
      res.end(readFileSync(found ? "dist" + path : "dist/404.html"));
      return;
    }
    if (path !== "/api/register") return reply(404);
    if (req.method !== "POST") return reply(405);
    if (req.headers.origin !== (config?.origin ?? "http://" + host))
      return reply(403);
    if (req.headers["content-type"]?.split(";")[0] !== "application/json")
      return reply(415);
    if (Date.now() - start >= 60000) {
      attempts = 0;
      start = Date.now();
    }
    if (++attempts > limit) {
      res.setHeader("Retry-After", "60");
      return reply(429);
    }
    const key = req.headers["idempotency-key"];
    if (typeof key !== "string" || !/^[a-f0-9-]{36}$/i.test(key))
      return reply(400);
    let input;
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 8192) return reply(413);
        chunks.push(chunk);
      }
      input = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      return reply(400);
    }
    if (input?.website) return reply(422);
    const lead = validate(input);
    if (!lead) return reply(422);
    try {
      return reply(register(db, lead, key) ? 202 : 409);
    } catch {
      return reply(503);
    }
  });
}
