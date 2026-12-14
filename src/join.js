document.querySelectorAll("form[data-join]").forEach((form) => {
  const field =
    /** @type {HTMLInputElement|null} */ form.querySelector("input[name=area]");
  if (!(field instanceof HTMLInputElement)) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const area = field.value.trim();
    location.href =
      "mailto:hello@dropx.africa?subject=" +
      encodeURIComponent("Send me DropX launch deals") +
      "&body=" +
      encodeURIComponent("Please send me DropX launch deals for " + area + ".");
  });
});
