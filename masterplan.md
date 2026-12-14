# DropX website master plan

**Goal** — Help Lagos customers, merchants, riders and businesses register interest before launch. Measure demand by area and make every successful submission available to the team.

**Current status** — Local Git records confirm pushes for Phase 1 (7c053b9), Phase 2 (d59e3b1), Phase 3 (5d67f55), Phase 4 (e8c3efe) and Phase 5 (f94f74b). Remote CI remains unverified. Phase 3 supports local SQLite registration with synthetic data. The standalone HTML still uses email drafts. No production collection or delivery is enabled. The JB handoff adds a single-server Node entry point with persistent SQLite and configurable Resend delivery. Live staging validation and deployment remain pending.

**Scope** — Preserve the visual identity, food photography, Lagos voice and “Chop well. Pay less.” Keep ordering, payments, live tracking, document verification and app downloads outside the pre-launch release. Phases 1–6 cover the public waitlist. Phases 7–8 follow separately.

## How we work

1. Start each subphase with an owner, a short-lived branch and testable acceptance criteria. Record decisions and unresolved dependencies in the pull request.
2. Write a failing test for a defect or new behaviour where practical. Make the smallest change that passes, then refactor and rerun the relevant checks.
3. Review the diff, test the preview and attach evidence. Check a subphase only after its deliverables and tests pass. Keep incomplete or blocked items unchecked.
4. **Change a phase gate from `[ ]` to `[x]` only after every subphase is checked, the applicable engineering gates pass on the same revision, and a reviewer records the result below.** A successful deployment alone cannot close a phase.
5. Introduce CI in Phase 1. Run every established check thereafter. Record why a check does not apply, for example email delivery before email exists. A failed, cancelled, flaky or unexpectedly skipped check blocks sign-off. All pre-launch gates apply by Phase 6.
6. Reopen an affected gate if a regression invalidates its evidence. Link the defect, fix it and attach a new passing run. Keep earlier evidence in Git history.
7. **Commit and push every phase to GitHub.** Push the tested implementation to its phase branch, verify the remote commit and required checks, then commit and push the checklist and sign-off evidence. Verify the final remote revision and CI result before reporting completion. If the push or checks fail, keep the phase open, record the blocker and retry. Never combine unpushed phases or force-push. A push does not authorize a production release.

### Sign-off register

Update this table in the same change as the phase checkbox. Link the tested commit, CI report, manual test notes and any deployment or rollback evidence. Use redacted records and synthetic test data. A solo maintainer can document a self-review when no second reviewer is available.

| Phase | Tested commit / PR | Test and review evidence | Reviewer | Date |
|---|---|---|---|---|
| 1. Foundation | — | — | — | — |
| 2. Pre-launch UX | — | — | — | — |
| 3. Registration | — | — | — | — |
| 4. Delivery pipeline | — | — | — | — |
| 5. Release readiness | — | — | — | — |
| 6. Public waitlist | — | — | — | — |
| 7. Growth | — | — | — | — |
| 8. Live service | — | — | — | — |

## Engineering standards

### Architecture and source control

- Proposed stack: Astro, strict TypeScript, component CSS, serverless API routes, Supabase PostgreSQL and Resend. Choose Vercel or Cloudflare after testing runtime compatibility. Record final choices, cost, data handling and operational ownership before provisioning.
- Keep the marketing site independently deployable. Render static content as HTML. Use client JavaScript only for interactions that need it. Preserve native links, forms and FAQ controls.
- Keep reusable UI in `src/components`, pages and API routes in `src/pages`, validated configuration in `src/config`, shared logic in `src/lib`, database changes in `database/migrations` and tests in `tests`.
- Use a private `dropx-website` repository, protected `main`, short-lived `feature/`, `fix/` and `chore/` branches, descriptive commits and squash merges. Require passing checks and one independent approval when another engineer is available. Block force pushes and direct changes to main.
- Pin the runtime and package manager. Commit the lockfile, install with `npm ci` and document local setup, scripts, environment variables, migrations, deployment and rollback. Keep secrets out of Git, client bundles, screenshots and logs.
- Use one source for launch mode, service areas, contact addresses, approved claims and dates. Default to pre-launch when configuration is missing. Fail the build if live mode lacks required destinations.

### Required checks

These are proposed acceptance targets, not measured scores. Define the following npm scripts and use the same commands locally and in GitHub Actions.

| Check | Pass condition |
|---|---|
| `npm run format:check` | Prettier reports no differences |
| `npm run lint` | ESLint reports zero errors and warnings |
| `npm run check` | Strict TypeScript and Astro checks pass |
| `npm run test:unit` | Vitest passes with at least 80% coverage of lines, statements, functions and branches in application logic |
| `npm run test:integration` | All API, migration, storage, permission and email queue scenarios pass against isolated services |
| `npm run build` | Clean production build with valid configuration and no exposed secrets |
| `npm run test:links` | Zero missing local assets, broken internal links or unmatched fragment targets |
| `npm run test:e2e` | All critical Playwright journeys pass in Chromium, Firefox and WebKit with no unexpected console errors |
| `npm run test:a11y` | Zero serious or critical axe findings across pages, menus and form states. Manual accessibility checks also pass |
| `npm run test:visual` | All unexpected screenshot differences resolved. Intentional changes reviewed before updating baselines |
| `npm run test:performance` | Lighthouse CI mobile median of three consistent runs per public page meets the budgets below |
| Security workflow | No detected credentials, unresolved high or critical production dependency vulnerabilities, or failed static analysis checks |
| Release smoke tests | Correct environment and launch mode, valid HTTPS, page and assets load, synthetic registration persists once, notification is queued, monitoring works |

### Performance and accessibility budgets

- Lighthouse mobile minimums — performance 90, accessibility 95, SEO 95 and best practices 95. Test the public build in an isolated environment. Keep actual previews private and excluded from indexing.
- Cold initial load — at most 750 KB transferred and 75 KB compressed JavaScript, including third parties. Measure before scrolling on a fixed mobile profile with cache disabled.
- Target LCP ≤2.5 s and CLS ≤0.1 in lab tests. After release, track LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1 at the 75th percentile by device class when sufficient field data exists. Record missing field data as pending.
- Target WCAG 2.2 AA. Check keyboard order, visible focus, skip link, accessible names, contrast, screen-reader announcements, reduced motion, zoom and reflow. Automated scores alone cannot certify accessibility.
- Test 320, 360, 390, 430, 768, 860, 861, 1024 and 1440 px widths. Include a real Android device and iPhone before release. Check loaded and fallback fonts, slow connections and failed requests.

## Phase 1 — Foundation and baseline

- [ ] **1.1 Preserve the original.** Record reference screenshots and an inventory of links, forms and assets. Keep backups, logo archives, prompts, credentials and unused design material outside the published build. Inspect staged files before the first commit.
- [ ] **1.2 Establish GitHub.** Confirm the owner and repository visibility. Initialize Git, configure the remote, add ignore rules, README, PR template, ownership and branch rules. Verify a clean clone contains only intended files.
- [ ] **1.3 Build the site shell.** Extract the existing sections into components. Keep the logo, headings, palette, image proportions and animation. Remove obsolete styles after comparing screenshots.
- [ ] **1.4 Start CI.** Add clean install, formatting, lint, type checks, unit tests for configuration, build, link checks and secret scanning. Verify a deliberate failure blocks the test PR, then restore green.
- [ ] **Phase 1 gate** — A clean clone builds reproducibly. Baseline checks pass, internal destinations resolve and a reviewer accepts the visual comparison.

## Phase 2 — Pre-launch UX and copy

- [ ] **2.1 Set expectations.** Remove unconfirmed December 2026 dates from visible copy and metadata. Keep both existing merchant logos as requested. Review permissions before public release. Hide unverified claims about coverage, pricing, wallets, tracking, apps and business plans.
- [x] **2.2 Restore navigation.** Add a mobile menu for all sections and FAQs. Test keyboard operation, Escape, focus return, sticky-header offsets, browser back and the 860/861 px breakpoint. Make the header CTA focus the waitlist field.
- [x] **2.3 Build the forms.** Use one customer component in the hero and footer with unique IDs. Add distinct merchant, rider and business forms. Route “Your name here” to the merchant form. Keep email as a secondary contact. Use a searchable Lagos area list with an Other option.
- [x] **2.4 Test interaction states.** Use fixtures for empty, invalid, submitting, saved, repeated, offline, server error and rate-limited states. Preserve input on retry. Announce errors and success. Do not show simulated success on a public build.
- [ ] **Phase 2 gate** — All controls have a tested destination or action. Navigation, content review, fixture-based form tests, keyboard checks and responsive screenshots pass. No page-wide overflow or hidden essential actions.

Local checks — npm run verify passed with Chrome at 320, 360, 390, 430, 768, 860, 861, 1024 and 1440 px. Both original logo images match Phase 1. Navigation, dialogs, validation, draft handoff and response fixtures passed. Public email delivery, final approval of claims and remote CI remain unverified.

### Recommended copy

| Location | Copy |
|---|---|
| Status | Coming soon to Lagos |
| Hero | Chop well. Pay less. |
| Supporting line | Meals and everyday staples from Lagos kitchens and stores, delivered to your gate. |
| Header, hero and footer CTA | Join the waitlist |
| Customer fields | Lagos area · Email address |
| Form helper | We’ll email you when DropX reaches your area. |
| Staples | Stock up for less. |
| Food | Lagos meals you love. |
| How it works | How DropX will work |
| Merchant CTA | Become a partner |
| Rider CTA | Register to ride |
| Business CTA | Contact our team |
| Launch FAQ | When can I order? We’re getting ready to launch in Lagos. Join the waitlist for updates. |
| Customer confirmation | Thanks! We’ll email you when we launch in your area. |
| Partner, rider or business confirmation | Thanks! We’ve received your details. |
| Invalid email | Enter a valid email address. |
| Missing area | Select or enter your area. |
| Submitting | Sending… |
| Network error | We couldn’t save your details. Try again. |
| Rate limit | Please wait a moment and try again. |

Use the same public acknowledgement for new and existing registrations. Keep launch notifications separate from optional promotional messages. Only promise communications the team can deliver.

## Phase 3 — Registration and data handling

Local evidence — npm run verify passed on the Node preview. Chrome submitted all five forms against SQLite. Tests cover persistence after reopening, parallel signups, separate business enquiries, invalid requests, isolated reads, queue rollback, retry exhaustion, opt-out and deletion. Server coverage reached 97.45% lines, 91.45% branches and 100% functions. See [registration operations](database/README.md). Hosted storage, permissions, delivery and operational approvals are still open.

- [ ] **3.1 Define the data contract.** Confirm the fields below with operations. Use email for customer launch updates by default. Document required fields, purpose, retention, permitted staff access and deletion steps before collecting real data.

| Audience | Initial fields |
|---|---|
| Customer | Lagos area, email |
| Merchant | Business name, category, area, contact name, phone, email |
| Rider | Name, phone, operating area, vehicle type, ownership status |
| Business | Company, contact name, email, delivery needs |

- [ ] **3.2 Implement storage.** Add versioned migrations, constraints and least-privilege access. Keep registration records private. Store audience, normalized contact, area where relevant, source, timestamp and applicable consent history. Separate repeat business enquiries from duplicate signups.
- [ ] **3.3 Implement the API.** Validate and trim inputs on the server, reject whitespace and excessive lengths, normalize contact details, enforce rate limits and add accessible spam protection. Use database uniqueness per audience and idempotent retries. Prevent contact enumeration.
- [ ] **3.4 Connect all forms.** Confirm success only after durable storage. Save notification work in the same transaction. Retry delivery independently and alert on repeated failure. Route merchant, rider and business leads to named staff. Verify sender and reply-to mailboxes using authorized test inboxes.
- [ ] **3.5 Test failure paths.** Cover invalid input, simultaneous duplicate submits, timeouts after save, unavailable database, delayed email, retry exhaustion, unauthorized reads, opt-out and deletion. Verify both customer forms create one record for the same address. Confirm staff can retrieve the correct lead.
- [ ] **Phase 3 gate** — Integration and browser tests pass against isolated data. A successful submission survives reload, duplicates create no extra notifications, and a failed save never displays success. Staff can reconcile records and delivery status.

## Phase 4 — CI/CD and release controls

Local progress — Chrome and axe-core cover desktop, mobile, menu, customer validation and three dialog error states. The release test inventories the build, detects tampering and unexpected files, checks a synthetic SQLite backup and verifies frontend recovery without replacing newer registrations. The workflow adds evidence and static preview artifacts. Remote Actions, enforced checks, performance gates, hosted environments, alert routing and a staging rollback drill remain unverified.

- [ ] **4.1 Isolate environments.** Separate local, PR preview, staging and production credentials, databases, email recipients and analytics. Use synthetic data in tests. Restrict preview access and prevent indexing. Never expose production secrets to PR jobs.
- [ ] **4.2 Enforce PR checks.** Run the required checks above on each revision. Build and deploy a preview, run browser, accessibility, screenshot and performance checks, then publish redacted reports. Pin third-party actions to reviewed revisions, limit workflow permissions and enable Dependabot.
- [ ] **4.3 Control promotion.** After merge, test the exact release commit in staging. Record artifact identity and environment settings. Require approval for production, serialize deployments and reject stale releases. Promote the tested artifact where supported. Recheck any environment-specific rebuild.
- [ ] **4.4 Rehearse recovery.** Retain the last known good deployment. Use backward-compatible migrations, verify a backup restore and rehearse a failed smoke test in staging. Alert the owner and restore the previous compatible build without discarding new registrations.
- [ ] **Phase 4 gate** — Demonstrate a blocked bad PR, passing preview, approved staging candidate and successful rollback drill. Attach workflow runs and recovery timing.

## Phase 5 — Release readiness

Local checkpoint — 20 deferred images, prioritized hero, reduced scroll work, preview indexing controls, production metadata generator, contact and error pages, privacy and terms drafts. Local mobile transfer ranged from 256 to 449 KB across two runs with external fonts blocked. Public domain, mailboxes, policy review, live sharing previews, performance audit, real devices, hosting and monitoring remain open.

- [ ] **5.1 Optimize assets.** Generate responsive images, prioritize the hero, lazy-load distant images, reserve dimensions, optimize the rider cutout and self-host licensed fonts. Remove unused assets and avoid redundant scroll work. Check the performance budgets.
- [ ] **5.2 Complete accessibility QA.** Run the full browser and device matrix. Check form labels, touch targets, zoom, focus, error announcements, menu behaviour, FAQ, horizontal shop scrolling and reduced motion. Record device, browser and result.
- [ ] **5.3 Prepare search and sharing.** Set canonical URL, page metadata, social image, favicon, sitemap, robots rules, verified organization details and a useful 404 page. Test WhatsApp link previews and ensure metadata matches launch mode.
- [ ] **5.4 Review privacy and trust.** Publish approved privacy, terms and contact pages. Verify inboxes, partner permissions, consent text, opt-out, retention and deletion. Obtain appropriate review for Nigerian data protection requirements. Check HTTPS, security headers, secret handling and access permissions.
- [ ] **5.5 Configure operations.** Assign owners for uptime, errors, registration failures, email backlog and lead follow-up. Configure alerts and redaction. Track starts, successful saves and failures per audience without raw contact details. Test alert routing and reconcile events with synthetic records.
- [ ] **Phase 5 gate** — Full CI passes. Manual device, accessibility, privacy, content, performance and operational reviews are recorded. No unresolved defect blocks registration, exposes data or misrepresents service availability.

## Phase 6 — Publish the public waitlist

**Deferred until actual deployment at the owner’s request.** Continue pre-launch UX and reporting work locally.

- [ ] **6.1 Approve the release.** Confirm the production domain, DNS, HTTPS, sender identity, backups, launch mode, rollback target and on-call owner. Verify all previous sign-offs against the release candidate. Obtain explicit production approval.
- [ ] **6.2 Deploy and smoke-test.** Verify the public URL, navigation, mobile CTA, forms, notification queue, receipt in a controlled inbox, analytics and error monitoring. Tag synthetic records and exclude them from growth reports. Check that production is indexable and previews remain private.
- [ ] **6.3 Observe and recover.** Monitor the first 24 hours. Investigate storage errors, unexpected duplicates and delivery failures. If a critical flow breaks, stop promotion, alert the owner, roll back to the compatible release and repeat smoke tests.
- [ ] **Phase 6 gate** — Production smoke tests and the 24-hour review pass. Reconcile saved leads and notification outcomes. Record the deployed revision, release URL, owner and review time. The public waitlist is now live.

## Phase 7 — Demand reporting and growth

The dedicated /waitlist shares the existing registration API. Admin UI remains in the separate apps repository.

Local progress — npm run leads -- demand counts active customer registrations by area and first signup placement. These are unverified submissions. Confirmed email ownership, campaign reporting and hosted access controls remain outstanding.

- [ ] **7.1 Build restricted reporting.** Show unique signups by area, audience, date and campaign. Track merchant category, rider vehicle type, funnel completion and delivery failures. Distinguish submitted, verified and opted-out contacts. Count verification only after a recorded verification event.
- [ ] **7.2 Validate insights.** Compare dashboard totals with known test records. Exclude synthetic traffic and duplicates. Check staff permissions and retention. Use demand and available supply to propose opening areas.
- [ ] **7.3 Evaluate campaigns.** Test one approved change at a time with a defined metric and review date. Introduce referrals only if the team approves the offer, tracking and abuse controls.
- [ ] **Phase 7 gate** — Reporting reconciles with stored data, access tests pass and the team accepts the metric definitions. Any shipped experiment passes the same release checks.

## Phase 8 — Transition to live service

- [ ] **8.1 Confirm readiness by area.** Operations verifies actual availability, support, pricing, payment methods and supported delivery types. Verify ordering and app destinations before enabling them.
- [ ] **8.2 Switch by configuration.** Show “Order now” only for supported areas. Keep the waitlist available elsewhere. Update FAQs, social metadata, partner links and contact workflows together.
- [ ] **8.3 Test both modes.** Exercise supported and unsupported areas, missing destinations, failed handoffs and rollback to waitlist mode. Re-run the release pipeline and obtain launch approval before notifying eligible subscribers.
- [ ] **Phase 8 gate** — Verified live journeys pass on mobile and desktop, unsupported visitors retain a working waitlist, rollback is proven and operations signs off.
