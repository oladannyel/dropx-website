import { renderPages } from "./pages.mjs";
import { forms } from "./forms.mjs";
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
