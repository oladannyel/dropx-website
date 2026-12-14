const fields = {
  customer: ["area", "email"],
  merchant: ["company", "category", "area", "name", "phone", "email"],
  rider: ["name", "phone", "area", "vehicle", "ownership"],
  business: ["company", "name", "email", "needs"],
};
/** @type {Record<string,string[]>} */
const options = {
  vehicle: ["Motorcycle", "Car", "Van"],
  ownership: ["Yes", "No"],
  category: ["Restaurant", "Grocery store", "Supermarket", "Other"],
};
/** @type {Record<string, number>} */
const limits = { email: 254, phone: 22, company: 100, needs: 250 };
/** @param {unknown} data */
export function validate(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const input = /** @type {Record<string,unknown>} */ (data);
  const { kind, source } = input;
  if (
    typeof kind !== "string" ||
    !Object.hasOwn(fields, kind) ||
    typeof source !== "string"
  )
    return null;
  if (
    kind === "customer"
      ? !["top", "bottom", "waitlist"].includes(source)
      : source !== kind
  )
    return null;
  const required = fields[/** @type {keyof typeof fields} */ (kind)];
  if (
    Object.keys(input).some(
      (key) => !["source", "kind", ...required].includes(key),
    )
  )
    return null;
  /** @type {Record<string,string>} */
  const details = {};
  for (const field of required) {
    const raw = input[field];
    if (typeof raw !== "string" || /\p{Cc}/u.test(raw)) return null;
    let value = raw.trim().normalize("NFC");
    if (!value || value.length > (limits[field] ?? 80)) return null;
    if (options[field] && !options[field].includes(value)) return null;
    if (
      field === "area" &&
      (!/\p{L}/u.test(value) || value.toLowerCase() === "other")
    )
      return null;
    if (field === "email") {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) return null;
      value = value.toLowerCase();
    }
    if (field === "phone") {
      value = value.replace(/[ ()-]/g, "");
      if (!/^\+?\d{7,15}$/.test(value)) return null;
      if (/^0\d{10}$/.test(value)) value = "+234" + value.slice(1);
      if (/^234\d{10}$/.test(value)) value = "+" + value;
    }
    details[field] = value;
  }
  return {
    kind,
    source,
    contact: kind === "rider" ? details.phone : details.email,
    details,
  };
}
