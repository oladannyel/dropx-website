# DropX website

Phase 1 preserves the original Lagos landing page for a visual comparison. This is a development baseline. The forms still open an email draft. Do not deploy it as a working waitlist.

## Run locally

Use Node 25.8.1, npm 11.11.0 and Google Chrome. Run `npm ci --ignore-scripts` and `npm run verify`. Open `dist/index.html` for the built site. No credentials are required. Leave `LAUNCH_MODE` unset or set it to `prelaunch`.

Edit sections in `src/components`, shared styles in `src/site.css` and launch settings in `src/config/site.mjs`. Run `npm run build` after changes. Keep the original `index.html` unchanged for the baseline test. Only the generated site in `dist/` belongs in a future deployment.

## Quality gates

The initial Node build uses HTML partials, strict TypeScript checking of JavaScript, ESLint, Prettier, Node tests and Playwright Core. Astro and Vitest adoption remain open. Coverage currently measures launch configuration only. Inline partials contain incomplete HTML and are verified through the assembled page.

The baseline compares full-page Chrome screenshots at six widths with external fonts blocked and reduced motion enabled. The original and built screenshots appear under `test-results/`. Review intentional UX changes before replacing this comparison in Phase 2.

Use the [master plan](masterplan.md) for phase sign-off. Push each phase to a reviewed branch and verify the remote revision and CI before closing it. There is no deployment job, database or email backend in this checkpoint.

