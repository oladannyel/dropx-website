# DropX website

**Server deployment** — Start with [JB’s handoff](HANDOFF.md). The registration service requires the Node process and persistent disk.

Run `npm run preview` and open http://127.0.0.1:4173 to test database-backed registration. Use synthetic contacts only. Run `npm run leads` to inspect the queue. The [registration guide](database/README.md) explains data handling and remaining launch requirements.

Opening index.html directly still prepares email drafts. The preview does not send email.

## Run locally

Use Node 25.8.1, npm 11.11.0 and Chrome. Run `npm ci --ignore-scripts` and `npm run verify`. Open `index.html` to preview the result. The standalone files are for design review only.

Edit the sections in `src/components`, form templates in `scripts/forms.mjs`, styles in `src/site.css` and settings in `src/config/site.mjs`. Run `npm run build` to regenerate both HTML files. The original page is preserved in Phase 1 commit 496225e. Leave LAUNCH_MODE unset or set it to prelaunch.

## Quality checks

The static Node build uses HTML partials, strict TypeScript checking of JavaScript, ESLint, Prettier, Node tests and Playwright Core. Astro and Vitest adoption remain open. Coverage checks measure launch configuration and server modules separately.

The browser tests intercept drafts, inject fixture responses into the test page only and exercise the five forms. Chrome captures nine layout widths in test-results with fallback fonts and reduced motion. Review screenshots for intentional changes. Cross-browser testing and a persistent visual regression baseline remain open.

See [masterplan.md](masterplan.md) for the phase gates. No production deployment is configured.

## Phase 4 checks

Run npm run verify to build and exercise the site. After building, npm run test:a11y checks seven Chrome states with axe-core. It blocks serious and critical violations. Manual keyboard, screen-reader and real-device checks still apply.

Run npm run test:release to inventory dist and exercise a local backup and recovery drill. The test writes test-results/manifest.json with SHA-256 digests, byte counts and the GitHub revision if available. Test databases are synthetic and outside dist.

The workflow keeps test reports and successful static previews for seven days. Inspect the checks and preview artifacts for the same revision. Verify the revision and file digests before promotion. The preview contains the static email fallback. No workflow deploys to a public host.

For a failed staged frontend release, pause promotion, retain the failing revision and diagnostics, and restore the previous compatible static artifact. Keep the current registration store. Check all forms and reconcile submissions received during recovery before resuming. Restore backups only into an isolated database for verification. Record revision IDs, timestamps and recovery evidence in the master plan.

## Phase 5 preview and release settings

Default builds block indexing. Configure PUBLIC_ORIGIN only for an approved production build using the exact HTTPS origin without a trailing slash. This sets canonical URLs, organization and sharing metadata, robots rules and sitemap entries in dist. The root HTML files remain previews. Configure the web host to serve 404.html with HTTP 404 status. Indexing directives do not limit access to private previews.

The privacy and terms drafts need owner review before publication. Verify both mailboxes and update the notice when switching to hosted registration. Run npm run test:readiness after building for a local mobile transfer budget, compressed script size and page navigation. These checks exclude external fonts and do not replace Lighthouse or real-device testing.
