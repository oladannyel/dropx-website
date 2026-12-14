export const site = Object.freeze({
  areas: [
    "Agege",
    "Ajah",
    "Apapa",
    "Gbagada",
    "Ikeja",
    "Ikorodu",
    "Ikoyi",
    "Ilupeju",
    "Isolo",
    "Lekki",
    "Magodo",
    "Maryland",
    "Mushin",
    "Ogudu",
    "Ojota",
    "Oshodi",
    "Surulere",
    "Victoria Island",
    "Yaba",
    "Other",
  ],
  contact: "hello@dropx.africa",
  business: "business@dropx.africa",
});
export function launchMode(mode = "prelaunch") {
  if (mode !== "prelaunch") throw new Error("Live ordering is unavailable");
  return mode;
}
