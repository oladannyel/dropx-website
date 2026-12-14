import { isAbsolute } from "node:path";
import { site } from "../config/site.mjs";
import { dispatchOne } from "./store.mjs";
/** @param {Record<string,string|undefined>} env */
export function settings(env) {
  /** @param {string} name */
  function required(name) {
    const value = env[name]?.trim();
    if (!value) throw Error("Missing " + name);
    return value;
  }
  /** @param {string} name */
  function mailbox(name) {
    const value = required(name);
    if (!/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(value))
      throw Error("Invalid " + name);
    return value;
  }
  const mode = required("APP_ENV");
  if (!["staging", "production"].includes(mode)) throw Error("Invalid APP_ENV");
  const origin = required("PUBLIC_ORIGIN");
  if (
    !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/.test(origin) ||
    new URL(origin).origin !== origin
  )
    throw Error("Invalid PUBLIC_ORIGIN");
  const dbFile = required("DATABASE_PATH");
  if (!isAbsolute(dbFile)) throw Error("Use an absolute DATABASE_PATH");
  const port = Number(env.PORT ?? 8080);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("Invalid PORT");
  const sink = mode === "staging" ? mailbox("TEST_INBOX") : "";
  if (mode === "production" && env.TEST_INBOX)
    throw Error("Remove TEST_INBOX for production");
  return {
    mode,
    origin,
    dbFile,
    port,
    sink,
    key: required("RESEND_API_KEY"),
    from: mailbox("MAIL_FROM"),
    routes: {
      merchant: sink || mailbox("MERCHANT_INBOX"),
      business: sink || mailbox("BUSINESS_INBOX"),
      rider: sink || mailbox("RIDER_INBOX"),
    },
  };
}
/** @param {import('node:sqlite').DatabaseSync} db @param {ReturnType<typeof settings>} config @param {typeof fetch} [send] */
export function sendNext(db, config, send = fetch) {
  return dispatchOne(db, async (job) => {
    const lead = db
      .prepare(
        "SELECT kind,details FROM leads WHERE id=? AND opted_out_at IS NULL",
      )
      .get(job.leadId);
    if (!lead) throw Error("Unavailable lead");
    const fields = JSON.parse(String(lead.details));
    const confirm = job.destination === "confirmation";
    const recipient =
      config.sink ||
      (confirm
        ? fields.email
        : config.routes[
            /** @type {keyof typeof config.routes} */ (job.destination)
          ]);
    if (!recipient) throw Error("Missing recipient");
    const reply = lead.kind === "business" ? site.business : site.contact;
    const subject = confirm
      ? lead.kind === "customer"
        ? "You’re on the DropX waitlist"
        : "DropX received your enquiry"
      : "DropX " + job.destination + " enquiry #" + job.leadId;
    const text = confirm
      ? (lead.kind === "customer"
          ? "Thanks for joining DropX. We’ll email you when we launch in your area."
          : "Thanks for contacting DropX. Our team has received your details.") +
        "\n\nTo correct your details or stop updates, reply to this email."
      : "New " +
        job.destination +
        " registration #" +
        job.leadId +
        ". Review it on the server with npm run leads -- show " +
        job.leadId +
        ".";
    const response = await send("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: "Bearer " + config.key,
        "Content-Type": "application/json",
        "Idempotency-Key": "dropx-" + config.mode + "-" + job.id,
      },
      body: JSON.stringify({
        from: config.from,
        to: [recipient],
        reply_to: reply,
        subject,
        text,
      }),
    });
    if (!response.ok || !(await response.json()).id)
      throw Error("Delivery failed");
  });
}
