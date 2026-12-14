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
    ...site,
    css: read("site.css"),
    join: read("join.js").replace("hello@dropx.africa", site.contact),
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
cpSync("images", "dist/images", { recursive: true });
