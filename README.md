# DropX website

Run `npm run preview` and open http://127.0.0.1:4173 to test database-backed registration. Use synthetic contacts only. Run `npm run leads` to inspect the queue. The [registration guide](database/README.md) explains data handling and remaining launch requirements.

Opening index.html directly still prepares email drafts. The preview does not send email.

## Run locally

Use Node 25.8.1, npm 11.11.0 and Chrome. Run `npm ci --ignore-scripts` and `npm run verify`. Open `index.html` to preview the result. Only publish the contents of `dist/` after release approval.

Edit the sections in `src/components`, form templates in `scripts/forms.mjs`, styles in `src/site.css` and settings in `src/config/site.mjs`. Run `npm run build` to regenerate both HTML files. The original page is preserved in Phase 1 commit 496225e. Leave LAUNCH_MODE unset or set it to prelaunch.

## Quality checks

The static Node build uses HTML partials, strict TypeScript checking of JavaScript, ESLint, Prettier, Node tests and Playwright Core. Astro and Vitest adoption remain open. Coverage checks measure launch configuration and server modules separately.

The browser tests intercept drafts, inject fixture responses into the test page only and exercise the five forms. Chrome captures nine layout widths in test-results with fallback fonts and reduced motion. Review screenshots for intentional changes. Cross-browser testing and a persistent visual regression baseline remain open.

See [masterplan.md](masterplan.md) for the phase gates. No production deployment is configured.
