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
  mainPhone: { display: "0707 270 0000", number: "+2347072700000" },
  ordersPhone: { display: "0707 914 0000", number: "+2347079140000" },
});
export function launchMode(mode = "prelaunch") {
  if (mode !== "prelaunch") throw new Error("Live ordering is unavailable");
  return mode;
}
