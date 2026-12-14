import { site } from "../src/config/site.mjs";
const email = '<a href="mailto:' + site.contact + '">' + site.contact + "</a>";
const mainPhone = `<a href="tel:${site.mainPhone.number}">${site.mainPhone.display}</a>`;
const pages = [
  [
    "privacy.html",
    "Privacy notice",
    "<strong>Draft for review.</strong> The controller details and retention periods are pending approval.",
    "<h2>Who is responsible</h2>DropX is operated by <strong>[registered legal entity]</strong>, with its place of business at <strong>[full business address]</strong>. For privacy requests, contact " +
      email +
      ".",
    "<h2>What we collect and why</h2>When you join the waitlist, we collect your email and Lagos area to confirm your signup and send the launch updates you request. We rely on your consent for these updates. You can withdraw it at any time.",
    "If you contact us about selling, riding or business deliveries, we collect the contact and enquiry details shown on the form. These can include your name, phone, email, business name, area, vehicle details and delivery needs. We use them to respond and assess your enquiry. We rely on our legitimate interest in responding to requests and operating the pre-launch service.",
    "We record when and where a registration was submitted. We use registration counts to plan rollout and rate limits to protect the site. These activities support our legitimate interests in planning and protecting the service. We do not use automated decisions to determine your eligibility.",
    "Required form fields enable the signup or enquiry. Please leave out passwords, payment details, government ID and sensitive information. Use sample details on forms marked as local tests.",
    "<h2>Who receives your information</h2>Authorized DropX staff review enquiries. Our hosting provider stores submissions on our behalf. Resend processes email addresses and message content to deliver confirmations and staff alerts. Your browser connects to Google Fonts to load typefaces. If you choose to share the waitlist on WhatsApp, the link opens WhatsApp with the public page URL. Your form answers are excluded.",
    "Some providers may process data outside Nigeria. Before launch, we will identify the applicable transfer locations and safeguards and document the legal basis for any international transfer.",
    "<h2>How long we keep it</h2>Our proposed periods are up to 12 months from waitlist signup and up to 6 months after an enquiry closes. We may keep limited records longer where required by law or to resolve a dispute. Withdrawal stops future launch updates. We may keep the minimum information needed to respect your opt-out.",
    "<h2>Your choices and rights</h2>You can ask for access, correction, deletion, restriction or a copy of your data in a portable format where applicable. You can object to processing or withdraw consent by emailing " +
      email +
      " or replying to a launch confirmation. Withdrawal does not affect processing that already took place lawfully.",
    "You can also complain directly to the <a href='https://ndpc.gov.ng/'>Nigeria Data Protection Commission</a>.",
  ],
  [
    "terms.html",
    "Pre-launch website terms",
    `<strong>Draft for review.</strong> DropX is operated by [registered legal entity]. For questions, call ${mainPhone} or email ${email}.`,
    "<h2>What this site offers</h2>DropX is preparing to launch in Lagos. You can request launch updates or enquire about selling, riding or business deliveries. Ordering and payments are unavailable on this site. The waitlist does not reserve a product, price, delivery slot or launch date.",
    "<h2>Registrations and enquiries</h2>Use accurate contact details and only share information you have permission to provide. Please leave out passwords, card details and identity documents. This registration service is intended for adults. If you are under 18, please ask a parent or guardian to contact us. Submitting an enquiry does not create a partnership, employment or delivery agreement.",
    "<h2>Availability and use</h2>Illustrations show the planned service. Launch areas and features may change. Use the site lawfully and avoid interfering with the service or submitting spam. Any future ordering, partnership or rider service will have its own terms.",
    "<h2>Privacy and legal rights</h2>Our <a href='privacy.html'>privacy notice</a> explains how we handle your details and how to stop updates. Nigerian law applies. These terms preserve any rights and remedies that cannot be waived under applicable law.",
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
 <style>body{background:#dde8f3;color:#020b1c;font:1.125rem/1.65 system-ui;margin:0}main{max-width:36em;margin:auto;padding:8vh 6vw}a{color:inherit;overflow-wrap:anywhere}h1{font-size:clamp(2.5rem,7vw,4rem);letter-spacing:-.05em;line-height:1.05}.brand{font-weight:900;font-size:1.6rem;text-decoration:none}.home{display:inline-block;background:#ff6b00;font-weight:700;padding:.7em 1em;border-radius:10px;margin-top:1em;text-decoration:none}</style></head><body><main><a class="brand" href="${home}">DropX</a><h1>${title}</h1>${paragraphs.map((p) => (p.startsWith("<h2>") ? p.replace("</h2>", "</h2><p>") + "</p>" : "<p>" + p + "</p>")).join("")}<a class="home" href="${home}">Back to DropX</a></main></body></html>`,
    };
  });
  const office = site.office;
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "DropX",
    legalName: office.legalName,
    url: address + "/",
    telephone: site.mainPhone.number,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "orders",
      telephone: site.ordersPhone.number,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: [office.building, office.street, office.landmark].join(
        ", ",
      ),
      addressLocality: `${office.district}, ${office.city}`,
      addressRegion: office.city,
      postalCode: office.postalCode,
      addressCountry: "NG",
    },
  };
  const social = address
    ? `<meta property="og:url" content="${address}/"><meta property="og:image" content="${address}/images/hero.jpg"><meta property="og:image:alt" content="A DropX rider at a Lagos gate"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(organization)}</script>`
    : "";
  return {
    files,
    contactMeta: meta("contact.html"),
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
