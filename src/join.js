const toggle = document.getElementById("menu");
const links = document.getElementById("links");
if (toggle && links) {
  const closeMenu = () => toggle.setAttribute("aria-expanded", "false");
  toggle.addEventListener("click", () =>
    toggle.setAttribute(
      "aria-expanded",
      String(toggle.getAttribute("aria-expanded") !== "true"),
    ),
  );
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      toggle.getAttribute("aria-expanded") === "true"
    ) {
      closeMenu();
      toggle.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (event.target instanceof Node && !toggle.contains(event.target))
      closeMenu();
  });
  document.addEventListener("focusin", (event) => {
    if (
      event.target instanceof Node &&
      !links.contains(event.target) &&
      !toggle.contains(event.target)
    )
      closeMenu();
  });
  matchMedia("(max-width: 860px)").addEventListener("change", closeMenu);
}
document.querySelector("nav .btn")?.addEventListener("click", (event) => {
  if (document.querySelector(".hero .again")) {
    event.preventDefault();
    const again = document.querySelector(".hero .again");
    if (again instanceof HTMLElement) again.focus();
    document
      .querySelector(".hero [role=status]")
      ?.scrollIntoView({ block: "center" });
    return;
  }
  document.getElementById("top-area")?.focus({ preventScroll: true });
});
document.querySelectorAll("[data-open]").forEach((trigger) => {
  const dialog = document.getElementById(
    trigger.getAttribute("data-open") || "",
  );
  if (dialog instanceof HTMLDialogElement)
    trigger.addEventListener("click", () => dialog.showModal());
});
document.querySelectorAll("dialog").forEach((dialog) => {
  dialog
    .querySelector(".close")
    ?.addEventListener("click", () => dialog.close());
});
/** @param {HTMLInputElement|HTMLSelectElement} input */
function problem(input) {
  const value = input.value.trim();
  if (input.name === "website") return "";
  if (!value) return "This field is required.";
  if (
    input.name === "email" &&
    (!input.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))
  )
    return "Enter a valid email address.";
  if (
    input.name === "area" &&
    (value.toLowerCase() === "other" || !/[a-z]/i.test(value))
  )
    return "Type your Lagos area here.";
  if (
    input.name === "phone" &&
    !/^\+?\d{7,15}$/.test(value.replace(/[ ()-]/g, ""))
  )
    return "Enter a valid phone number.";
  return "";
}
document.querySelectorAll("form[data-kind]").forEach((form) => {
  if (!(form instanceof HTMLFormElement)) return;
  const group = form.querySelector("fieldset");
  const status = form.querySelector("p[role=status]");
  const submit = form.querySelector("button");
  if (!group || !(status instanceof HTMLElement) || !submit) return;
  const title = submit.textContent;
  const inputs = Array.from(form.querySelectorAll("input,select")).filter(
    (input) =>
      input instanceof HTMLInputElement || input instanceof HTMLSelectElement,
  );
  let requestId = "";
  function clearResult() {
    if (status instanceof HTMLElement) {
      status.parentElement?.querySelector(".again")?.remove();
      status.replaceChildren();
      delete status.dataset.state;
    }
  }
  function showResult(saved = false, areaName = "") {
    if (!(form instanceof HTMLFormElement)) return;
    if (!(status instanceof HTMLElement)) return;
    const local = form.dataset.local === "true";
    const heading = document.createElement("strong");
    heading.textContent = saved
      ? local
        ? "Saved locally"
        : "Thanks! You’re on the list."
      : "One last step";
    const message = document.createElement("span");
    message.textContent = saved
      ? local
        ? "Local test complete. No email sent."
        : "We’ll email you when we launch in " + (areaName || "your area") + "."
      : "Send the draft to request updates. If it didn’t open, email " +
        form.dataset.address +
        ".";
    status.dataset.state = saved ? "saved" : "draft";
    status.replaceChildren(heading, message);
    if (saved) {
      const again = document.createElement("button");
      again.type = "button";
      again.className = "again";
      again.textContent = "Use another email";
      again.addEventListener("click", () => {
        clearResult();
        const area = form.querySelector("input[name=area]");
        if (area instanceof HTMLInputElement) area.focus();
      });
      status.after(again);
    }
    status.focus({ preventScroll: true });
    status.scrollIntoView({ block: "nearest" });
  }
  group.disabled = false;
  for (const input of inputs) {
    input.addEventListener("input", () => {
      if (
        input.name === "area" &&
        input.value === "Other" &&
        input instanceof HTMLInputElement
      ) {
        input.value = "";
        input.placeholder = "Enter your area";
        input.focus();
      }
      requestId = "";
      input.removeAttribute("aria-invalid");
      const error = document.getElementById(input.id + "-error");
      if (error) error.textContent = "";
      clearResult();
    });
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (group.disabled) return;
    let invalid;
    clearResult();
    for (const input of inputs) {
      const message = problem(input);
      const error = document.getElementById(input.id + "-error");
      if (error) error.textContent = message;
      input.setAttribute("aria-invalid", String(!!message));
      if (message && !invalid) invalid = input;
    }
    if (invalid) {
      status.textContent = "Check the highlighted fields.";
      invalid.focus();
      return;
    }
    const endpoint = form.dataset.endpoint;
    if (!endpoint) {
      const body = inputs
        .map(
          (input) =>
            (input.labels?.[0]?.firstChild?.textContent || input.name) +
            ": " +
            input.value.trim(),
        )
        .join("\n");
      if (form.dataset.kind === "customer") showResult();
      else
        status.textContent =
          "Send the draft to finish. If it didn’t open, email " +
          form.dataset.address +
          ".";
      location.href =
        "mailto:" +
        form.dataset.address +
        "?subject=" +
        encodeURIComponent("DropX — " + title) +
        "&body=" +
        encodeURIComponent(body);
      return;
    }
    const payload = Object.fromEntries(
      inputs
        .filter((i) => i.name !== "website" || i.value)
        .map((input) => [input.name, input.value.trim()]),
    );
    requestId ||= crypto.randomUUID();
    group.disabled = true;
    submit.textContent = "Sending…";
    status.textContent = "Sending…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(12000),
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": requestId,
        },
        body: JSON.stringify({
          kind: form.dataset.kind,
          source: form.dataset.source,
          ...payload,
        }),
      });
      if (response.status === 429) {
        status.textContent = "Please wait a moment and try again.";
        return;
      }
      if (!response.ok || (await response.json()).accepted !== true)
        throw new Error("Unconfirmed");
      requestId = "";
      form.reset();
      if (form.dataset.kind === "customer") showResult(true, payload.area);
      else
        status.textContent =
          form.dataset.local === "true"
            ? "Thanks! Local test complete. No email sent."
            : "Thanks! We’ve received your details.";
    } catch {
      status.textContent = "We couldn’t save your details. Try again.";
    } finally {
      group.disabled = false;
      submit.textContent = title;
    }
  });
});
