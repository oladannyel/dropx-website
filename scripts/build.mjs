import { renderPages } from "./pages.mjs";
import { forms, campaignForm } from "./forms.mjs";
import { readFileSync, writeFileSync, cpSync, mkdirSync } from "node:fs";
import { site, launchMode } from "../src/config/site.mjs";
launchMode(process.env.LAUNCH_MODE);
/** @param {string} file */
const read = (file) => readFileSync("src/" + file, "utf8");
const sections =
  "head header hero staples food delivery fleet merchants riders faq footer end".split(
    " ",
  );
const preview = renderPages();
const release = renderPages(
  process.env.APP_ENV === "staging" ? undefined : process.env.PUBLIC_ORIGIN,
);
const values = new Map(
  Object.entries({
    ...forms,
    metadata: preview.metadata,
    business: site.business,
    contact: site.contact,
    mainPhone: site.mainPhone.display,
    mainPhoneNumber: site.mainPhone.number,
    ordersPhone: site.ordersPhone.display,
    ordersPhoneNumber: site.ordersPhone.number,
    css: read("site.css"),
    join: read("join.js"),
    motion: read("motion.js"),
  }),
);
const html = sections
  .map((name) => read("components/" + name + ".html"))
  .join("\n")
  .replace(/<img (?=[^>]*src="images\/(?!hero\.jpg))/g, '<img loading="lazy" ')
  .replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const value = values.get(key);
    if (!value) throw Error("Missing template value " + key);
    return value;
  });
mkdirSync("dist", { recursive: true });
writeFileSync(
  "dist/index.html",
  html.replace(preview.metadata, () => release.metadata),
);
for (const page of release.files) writeFileSync("dist/" + page.path, page.html);
for (const page of preview.files) writeFileSync(page.path, page.html);
writeFileSync("dist/robots.txt", release.robots);
writeFileSync("dist/sitemap.xml", release.sitemap);
writeFileSync("index.html", html);
cpSync("images", "dist/images", { recursive: true });

const logo = read("components/header.html")
  .split("<nav")[0]
  .replace("<header>", "")
  .replace("#main", "index.html");
const ring = read("components/hero.html").match(/<svg.*?<\/svg>/)?.[0];
const areas = forms.dialogs.split("<dialog")[0];
const campaignHead = read("components/head.html")
  .replace(
    /<title>.*?<\/title>/,
    "<title>Join the DropX waitlist | Lagos</title>",
  )
  .replace("DropX | Chop well. Pay less.", "Join the DropX waitlist in Lagos");
/** @param {typeof preview} pages */
function campaign(pages) {
  const url = pages.campaignURL;
  const data = new Map([
    ...values,
    ...Object.entries({
      metadata: pages.campaignMeta,
      logo,
      ring,
      areas,
      css: read("site.css") + read("waitlist.css"),
      signup: campaignForm,
      share: url
        ? '<a class="share" href="https://wa.me/?text=' +
          encodeURIComponent(
            "DropX is coming to Lagos. Join the waitlist: " + url,
          ) +
          '" target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a>'
        : "",
    }),
  ]);
  return (campaignHead + read("components/waitlist.html")).replace(
    /\{\{(\w+)\}\}/g,
    (_, key) => {
      const value = data.get(key);
      if (value === undefined) throw Error(key);
      return value;
    },
  );
}
writeFileSync("waitlist.html", campaign(preview));
writeFileSync("dist/waitlist.html", campaign(release));
