# DropX pre-launch website · deployment handoff for JB

**Scope** — Publish a Lagos waitlist with customer, merchant, rider and business registration. Ordering, payments, referrals and launch broadcasts are outside this release. The owner has deferred public deployment. Start on protected staging.

## What ships

One Node process serves the pages, validates submissions, writes registrations and notification jobs atomically, and delivers queued email through Resend. All three customer forms share a waitlist. Customers receive a confirmation only. Merchant and business requests queue a confirmation plus an internal alert. Riders supply a phone number and trigger a staff alert only. The alert identifies the record without disclosing contact details. A success screen acknowledges receipt. It does not verify email ownership or guarantee mail delivery.

**Run the Node service.** Publishing dist or opening index.html directly uses email drafts. Do not serve the repository as a static directory. The local preview on port 4173 is for synthetic tests only.

## Branded waitlist

Share /waitlist for campaigns. The WhatsApp link appears on the production build and shares only the public URL. Source tracking preserves the first placement. Back up the database before the first start. Migration 002 upgrades existing SQLite files automatically. Use npm run leads -- demand with DATABASE_PATH set to reconcile counts. The existing application dashboard remains separate.

## Deployment assumptions

Use a single Linux host with persistent local disk, one process, a dedicated unprivileged user, a process supervisor, TLS reverse proxy and outbound HTTPS to api.resend.com. No external database account is required. The service uses Node's built-in SQLite. Multi-replica hosting, network shares, serverless functions and ephemeral disks need a different persistence design. Do not point two environments at one database.

Use a maintained Node release with node:sqlite and the built-in fetch API. Development tests used Node 25.8.1. Verify the selected supported runtime on staging. The service and build use only Node built-ins. npm dependencies and Chrome are needed for the test suite. Run npm ci --ignore-scripts and npm run verify in CI with deployment variables unset. Confirm Actions results on the exact revision.

## Configure staging first

1. Extract into a new release directory. Keep the previous working release. Set /srv/dropx/current to the active directory. Create an OS user and group named dropx. Create a private, persistent data directory owned by that user, mode 0700. Grant read access to the app files and write access only to the data directory.
2. Copy .env.example to /etc/dropx/site.env outside the release, restrict permissions and supply values through the host secret manager. Use a separate file, host, port, data directory and mail credentials per environment. Never put the API key in source, HTML, logs or chat.
3. Set APP_ENV=staging, PUBLIC_ORIGIN to the exact lowercase https origin without a trailing slash, PORT to the loopback port and DATABASE_PATH to an absolute file in the private directory. SQLite creates the database and schema on first startup. A missing volume can look like a new empty database. Verify the mount before every start.
4. Configure RESEND_API_KEY and MAIL_FROM with a verified sending domain. TEST_INBOX must be a controlled address for staging. All messages, including staff alerts, go there. Use only synthetic records. Verify hello@dropx.africa and business@dropx.africa receive replies. Change public contact addresses in src/config/site.mjs before building if required.
5. From the release directory, build as the release owner and start as the restricted service user. The build only needs APP_ENV and PUBLIC_ORIGIN. The commands below assume the environment file is readable by the operator. Use the service unit for ongoing operation.

```sh
node --env-file=/etc/dropx/site.env scripts/build.mjs
node --env-file=/etc/dropx/site.env scripts/start.mjs
```

6. Adapt deploy/dropx.service to the actual executable, directory and writable data path. For staging change ReadWritePaths to the staging directory. Install and enable the unit after the foreground check. Use deploy/nginx.conf.example inside a TLS configuration, preserve the original Host and Origin, and proxy all paths. Protect staging with access controls. Apply per-client throttling at the edge, accounting for any upstream proxy. The application also caps total registrations at 600 attempts per minute per process.
7. Monitor GET /healthz through the configured hostname. It checks a database read. Separately alert on failed jobs, old queued jobs, disk space, process restarts and provider bounces. Never log request bodies. Configure the provider's suppression and bounce handling. No automated launch campaign is enabled.

## Acceptance checklist

- [ ] Root returns 200 through TLS, /healthz returns ok, and a missing URL returns 404. Staging remains private and noindex. No email-draft instructions appear in the hosted forms.
- [ ] Enter the same test email on /waitlist, in the hero and in the footer. Confirm one lead and one confirmation. Submit a merchant, rider and business enquiry. A fresh database now contains four leads and six jobs. Verify delivery to the test inbox only and confirm that replies reach the approved team.
- [ ] Check invalid inputs, keyboard navigation, a mobile device and browser back. Confirm no registration or database file is readable through HTTP.
- [ ] Restart the service. Verify the same four leads. Test a provider outage on staging, then restore credentials and verify queued mail retries. After four failed attempts, inspect failed jobs and reconcile actual delivery before any manual resend.
- [ ] Take a consistent SQLite backup, restore it separately, run integrity_check and reconcile counts. Record recovery time and backup ownership. Confirm the retention schedule, privacy and terms copy, merchant permissions, and named leads owners with the business.
- [ ] Record commit, checks, test results, monitoring contacts and rollback release in masterplan.md. Obtain explicit launch approval.

## Privacy review

Use [the privacy review checklist](PRIVACY-REVIEW.md) to confirm the controller details, retention and provider settings. JB determines and verifies the routing inboxes. Privacy and terms are drafts for review.

## Production and rollback

For production use APP_ENV=production, a fresh persistent production database, the approved PUBLIC_ORIGIN, verified MAIL_FROM and live API key. Clear TEST_INBOX and set MERCHANT_INBOX, RIDER_INBOX and BUSINESS_INBOX. Rebuild with production settings to generate canonical links, sitemap and social metadata. Repeat smoke checks with authorized test recipients. Keep staging data out of production.

If any release check fails, stop promotion. For rollback, stop the service, restore the previous compatible code and build settings, and restart against the current database. Do not overwrite new leads with an old snapshot. Check queue state and smoke-test again. If the previous release is static only, pause registration and retain the database until a compatible service is restored.

## Restricted operations

Run on the host as an authorized operator. Replace 42 with the verified record ID. Inspect personal details only in a private terminal.

```sh
node --env-file=/etc/dropx/site.env scripts/leads.mjs summary
node --env-file=/etc/dropx/site.env scripts/leads.mjs demand
node --env-file=/etc/dropx/site.env scripts/leads.mjs show 42
node --env-file=/etc/dropx/site.env scripts/leads.mjs opt-out 42
node --env-file=/etc/dropx/site.env scripts/leads.mjs erase 42
```

Summary lists the latest 50 IDs and queue totals. Demand excludes opted-out customers. Opt-out suppresses pending jobs. Erasure removes the lead and related local history. Handle backups and provider records under the approved retention process. See database/README.md for the input contract.
