import js from "@eslint/js";
export default [
  js.configs.recommended,
  {
    languageOptions: {
      globals: Object.fromEntries(
        "Response performance crypto AbortSignal HTMLInputElement HTMLDialogElement HTMLButtonElement HTMLElement HTMLFormElement HTMLSelectElement HTMLTextAreaElement FormData Node fetch Error document location matchMedia innerWidth innerHeight addEventListener requestAnimationFrame process URL console"
          .split(" ")
          .map((k) => [k, "readonly"]),
      ),
    },
  },
];
