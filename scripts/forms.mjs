import { site } from "../src/config/site.mjs";
const titles = {
  customer: "Join the waitlist",
  merchant: "Become a partner",
  rider: "Register to ride",
  business: "Contact our team",
};
/** @param {keyof typeof titles} kind @param {string} id */
function form(kind, id) {
  const customer = kind === "customer";
  const address = kind === "business" ? site.business : site.contact;
  /** @param {string} name @param {string} label @param {string} options */
  function field(name, label, options) {
    const key = id + "-" + name;
    const common = `id="${key}" name="${name}" aria-describedby="${key}-error" required`;
    const control = options.startsWith("|")
      ? `<select ${common}><option value="">Choose one</option>${options
          .slice(1)
          .split("|")
          .map((x) => "<option>" + x + "</option>")
          .join("")}</select>`
      : `<input ${common} ${options}>`;
    return `<label for="${key}">${label}${control}<small id="${key}-error"></small></label>`;
  }
  const area = field(
    "area",
    "Lagos area",
    'list="areas" maxlength="80" autocomplete="address-level2" placeholder="e.g. Yaba"',
  );
  const email = field(
    "email",
    "Email address",
    'type="email" autocomplete="email" maxlength="254" placeholder="you@example.com"',
  );
  const name = field("name", "Full name", 'autocomplete="name" maxlength="80"');
  const company = field(
    "company",
    "Business name",
    'autocomplete="organization" maxlength="100"',
  );
  const phone = field(
    "phone",
    "Phone number",
    'type="tel" autocomplete="tel" maxlength="22"',
  );
  const fields = {
    customer: area + email,
    merchant:
      company +
      field(
        "category",
        "Business type",
        "|Restaurant|Grocery store|Supermarket|Other",
      ) +
      area +
      name +
      phone +
      email,
    rider:
      name +
      phone +
      area +
      field("vehicle", "Vehicle", "|Motorcycle|Car|Van") +
      field("ownership", "Do you own it?", "|Yes|No"),
    business:
      company +
      name +
      email +
      field(
        "needs",
        "Delivery needs",
        'maxlength="250" placeholder="What do you need to send?"',
      ),
  };
  return `<form class="join" aria-label="${titles[kind]}" data-source="${id}" data-kind="${kind}" data-address="${address}" method="post" novalidate>
 ${customer ? '<p class="benefit">Get an email when DropX reaches your area.</p>' : ""}<fieldset disabled>${fields[kind]}<button type="submit">${titles[kind]}</button></fieldset>
 <p class="hint">Opens your email app. Send the draft to ${customer ? "request launch updates" : "contact us"}.</p>
 <p role="status" aria-live="polite" tabindex="-1"></p>
 ${customer ? '<a class="privacy" href="privacy.html">How we use your details</a>' : ""}
 <noscript>Email <a href="mailto:${address}">${address}</a> to reach us.</noscript></form>`;
}
const dialogs = /** @type {const} */ (["merchant", "rider", "business"]);
export const campaignForm = form("customer", "waitlist");
export const forms = {
  topForm: form("customer", "top"),
  bottomForm: form("customer", "bottom"),
  dialogs:
    `<datalist id="areas">${site.areas.map((area) => '<option value="' + area + '"></option>').join("")}</datalist>` +
    dialogs
      .map(
        (kind) => `<dialog id="${kind}" aria-labelledby="${kind}-title">
<button type="button" class="close" aria-label="Close">×</button>
<h2 id="${kind}-title">${titles[kind]}</h2>${form(kind, kind)}</dialog>`,
      )
      .join(""),
};
