import { site } from "../src/config/site.mjs";
const email = '<a href="mailto:' + site.contact + '">' + site.contact + "</a>";
const pages = [
  [
    "privacy.html",
    "Privacy",
    "When you submit a registration, we store your contact details and the information you enter. We use an email service to send confirmations and notify our team. Email forms prepare a draft on your device. DropX receives your details when you send it. Forms marked “Local test only” save sample entries on the preview computer without sending email.",
    "We use your email and the details you provide to respond to your enquiry or send the launch updates you request. Please leave out payment details and identity documents.",
    "This site loads fonts from Google Fonts. Your browser contacts Google to download them.",
    "To stop updates or request a correction or deletion, email " + email + ".",
  ],
  [
    "terms.html",
    "Website terms",
    "DropX is preparing to launch in Lagos. You cannot order or pay on this site.",
    "The meals and services shown are previews. Registering interest does not guarantee availability, a delivery area or a partnership.",
    "Questions? Email " + email + ".",
  ],
  [
    "contact.html",
    "Contact DropX",
    "For launch updates, merchant enquiries or riding with DropX, email " +
      email +
      ".",
    'For business deliveries, email <a href="mailto:' +
      site.business +
      '">' +
      site.business +
      "</a>.",
  ],
  [
    "404.html",
    "Page not found",
    "This link may be out of date. Return home to explore DropX and register your interest.",
  ],
];
/** @param {string} [address] */
export function renderPages(address = "") {
  if (
    address &&
    (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(address) ||
      new URL(address).origin !== address)
  )
    throw Error(
      "PUBLIC_ORIGIN must be a lowercase HTTPS origin without a trailing slash",
    );
  const urls = ["", "waitlist", "privacy.html", "terms.html", "contact.html"];
  const hidden = '<meta name="robots" content="noindex,nofollow">';
  /** @param {string} path */
  const meta = (path) =>
    address && path !== "404.html"
      ? '<link rel="canonical" href="' + address + "/" + path + '">'
      : hidden;
  const files = pages.map(([path, title, ...paragraphs]) => {
    const home = path === "404.html" ? "/" : "index.html";
    return {
      path,
      html: `<!doctype html><html lang="en-NG"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | DropX</title>${meta(path)}
 <style>body{background:#dde8f3;color:#020b1c;font:1.125rem/1.65 system-ui;margin:0}main{max-width:36em;margin:auto;padding:8vh 6vw}a{color:inherit;overflow-wrap:anywhere}h1{font-size:clamp(2.5rem,7vw,4rem);letter-spacing:-.05em;line-height:1.05}.brand{font-weight:900;font-size:1.6rem;text-decoration:none}.home{display:inline-block;background:#ff6b00;font-weight:700;padding:.7em 1em;border-radius:10px;margin-top:1em;text-decoration:none}</style></head><body><main><a class="brand" href="${home}">DropX</a><h1>${title}</h1>${paragraphs.map((p) => "<p>" + p + "</p>").join("")}<a class="home" href="${home}">Back to DropX</a></main></body></html>`,
    };
  });
  const social = address
    ? `<meta property="og:url" content="${address}/"><meta property="og:image" content="${address}/images/hero.jpg"><meta property="og:image:alt" content="A DropX rider at a Lagos gate"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: "DropX", url: address + "/" })}</script>`
    : "";
  return {
    files,
    campaignURL: address ? address + "/waitlist" : "",
    campaignMeta:
      meta("waitlist") +
      social.replace(
        'property="og:url" content="' + address + "/",
        'property="og:url" content="' + address + "/waitlist",
      ),
    metadata: meta("") + social,
    robots: address
      ? "User-agent: *\nAllow: /\nSitemap: " + address + "/sitemap.xml\n"
      : "User-agent: *\nDisallow: /\n",
    sitemap:
      '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      (address
        ? urls
            .map((path) => "<url><loc>" + address + "/" + path + "</loc></url>")
            .join("")
        : "") +
      "</urlset>",
  };
}
