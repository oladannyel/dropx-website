import js from "@eslint/js";
export default [
  js.configs.recommended,
  {
    languageOptions: {
      globals: Object.fromEntries(
        "HTMLInputElement document location matchMedia innerHeight addEventListener requestAnimationFrame process URL console"
          .split(" ")
          .map((k) => [k, "readonly"]),
      ),
    },
  },
];
