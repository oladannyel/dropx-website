# Registration data contract

The preview binds to 127.0.0.1 on port 4173. Use synthetic data only. It writes to the Git-ignored .local/registrations.sqlite file, outside the static site. The static HTML continues to use email drafts. No public endpoint can read records.

## Inputs

POST /api/register accepts a same-origin JSON object up to 8 KiB with a UUID Idempotency-Key. Each form keeps its key across network retries and generates a new one after an edit or success. An explicit submit requests a launch update or a response to the enquiry. It does not authorize promotions.

| Kind | Source | Required input | Uniqueness |
|---|---|---|---|
| customer | top, bottom or waitlist | area, email | normalized email |
| merchant | merchant | company, category, area, name, phone, email | normalized email |
| rider | rider | name, phone, area, vehicle, ownership | normalized phone |
| business | business | company, name, email, needs | request key only |

The API stores the purpose version, timestamp, source and normalized fields. Email is lowercased. Nigerian national phone numbers are normalized to +234. The three customer forms share one signup. Repeated business enquiries with distinct keys remain separate. New and existing registrations return the same 202 acknowledgement. An API acknowledgement confirms local storage or an existing signup. Email delivery is independent.

## Local operations

Run npm run leads for the latest 50 IDs and queue totals. Use npm run leads -- show 1 to inspect a synthetic lead. Use npm run leads -- opt-out 1 to cancel unsent work and retain the opt-out timestamp. Use npm run leads -- erase 1 to delete the selected lead and its queued jobs and retry keys. Replace 1 with the intended ID. Clear test records when a test finishes. The automated suite uses disposable databases.

Only the local operator should have filesystem access. Do not publish the workspace, database files or test reports containing contact details. Serve only dist for a static build.

## Before accepting real signups

Obtain operations approval for the fields, named recipients, access roles, retention period and privacy text. Provision isolated staging and production storage. The local SQLite migration is for the Node preview only. Do not run it on PostgreSQL or an ephemeral serverless filesystem. Verify restricted database permissions and backup restoration before switching to a hosted service.

Registration and notification jobs commit together. Customers get one confirmation job. Merchant and business requests also queue a staff follow-up. Riders queue a staff follow-up without requesting an email address. The dispatcher accepts an injected delivery function and is exercised with test doubles. There is no outbound mail process in the local preview. The hosted Node entry point runs the Resend worker. See HANDOFF.md for staging and production settings.

Connect a verified sender and approved staff recipients in staging. Use the job ID as a provider idempotency key, recheck opt-out before dispatch and bound delivery time below the two-minute lease. Verify retries after 1, 2 and 4 minutes, failed-job alerts, bounce handling and opt-out. Replace the single loopback rate counter with a shared production limiter and review spam protection before launch.
Run `npm run leads -- demand` to count active customer submissions by area and first placement. Opted-out records are excluded. Case and outer whitespace are normalized. These counts do not establish email ownership.
