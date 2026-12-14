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
const values = new Map(
  Object.entries({
    ...forms,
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
  .replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const value = values.get(key);
    if (!value) throw Error("Missing template value " + key);
    return value;
  });
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
writeFileSync("index.html", html);
cpSync("images", "dist/images", { recursive: true });
