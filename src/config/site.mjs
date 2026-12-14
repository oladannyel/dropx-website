export const site = Object.freeze({
  date: "December 2026",
  contact: "hello@dropx.africa",
  business: "business@dropx.africa",
});
export function launchMode(mode = "prelaunch") {
  if (mode !== "prelaunch") throw new Error("Live ordering is unavailable");
  return mode;
}
