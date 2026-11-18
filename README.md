# WBM Admin Web

Independent React/TypeScript platform-admin application and Git repository. No seller screens, registration flow, shared source packages or sibling imports.

Run `npm ci` then `npm run dev`. Open http://127.0.0.1:5174 and sign in with a backend superuser account. Non-admin accounts are rejected; the backend independently enforces admin authorization.

Configure API_PROXY_TARGET in .env for the independently running backend. Default: http://127.0.0.1:8000. The development proxy avoids cross-origin browser requests. For direct API hosting, configure backend CORS for this application's origin.

Build: `npm run build`. Docker: `docker compose up --build`, port 8081. API_UPSTREAM specifies a reachable backend origin. This repository starts no backend service.

Implemented: administrator login/logout, workspace listing, audited suspension/reactivation. Sessions are stored in sessionStorage for the current browser tab. Refresh restores the session after checking administrator access with the backend. Sign out clears the saved session. Payment and WhatsApp sending remain disabled. Docker and browser integration for this split have not been run locally.

Seller onboarding is managed in Admin Web: enter business name, owner username, email and initial password. This creates a Trial workspace and regular owner account atomically, records the administrator in the audit log, and lets the seller sign in. Share credentials securely. Existing usernames are rejected; attaching existing users to additional workspaces is not part of this form.

Workspace management: use View details to inspect usage, members and the latest 50 audit events. Edit business name, plan label, contact limit, subscription status or suspension. Changes are audited with before/after values. Plan labels do not trigger payments, and lowering capacity preserves existing contacts. Search filters workspaces by business name or plan.

## Plan catalog

Plans are database records with name, price in minor currency units (100 paise = INR 1), currency, monthly/yearly interval, contact limit and active status. Admin Web's Manage plans section creates/edits them; onboarding requires an active plan. Deactivate instead of deleting plans used by workspaces. Plan assignment copies the plan name and contact limit to the workspace so catalog changes do not silently alter existing entitlements; reassign to apply new limits. Rates are informational, not payment processing.

Run `python manage.py migrate --settings=config.settings.local` to create and backfill the catalog. Existing workspace plan names and contact limits are preserved, with rates initialized to zero because no prior prices existed; configure actual prices in Manage plans. Existing API responses retain plan names and contact limits and add subscription_plan and plan_details. Workspace updates now select subscription_plan instead of editing plan names/limits directly.

## Subscription periods and history

Plan validity is an explicit number of days, independent of the price billing interval. Assigning or renewing starts a new period immediately; renewal replaces the old period rather than extending unused days. Each history entry snapshots the price, currency, contact limit and dates. Existing subscriptions are initialized from the migration date because historical purchase dates are unavailable (monthly defaults to 30 days, yearly to 365). Trial is the designated free, active, non-expiring fallback. Suspension is preserved on expiry, and existing contacts are never deleted.

Run migrations before using this feature. Admin workspace details show expiry and subscription history and include Renew plan from today. Expiry is enforced on workspace access and writes. To expire idle workspaces automatically, run Redis plus these two long-running processes with the same settings and database as the API:

```powershell
python -m celery -A config worker --pool=solo -Q celery,maintenance
python -m celery -A config beat
```

Celery defaults to production settings; set `DJANGO_SETTINGS_MODULE=config.settings.local` in both development terminals. The expiry job runs every 60 seconds. As a scheduler alternative, run `python manage.py expire_subscriptions --settings=config.settings.local` every minute. No payment collection or automatic paid renewal occurs.

In workspace details, Adjust subscription validity lets an administrator extend or shorten the current paid subscription to a future date, with a required reason. Dates are entered in the browser local timezone and sent with an explicit UTC offset. The current history entry is updated, and an audit event retains the original/new dates and actor. Trial stays non-expiring; expired periods must be renewed. Stale adjustments are rejected after a plan change or renewal.

Administration has separate Workspaces and Plans sections. Workspace overview and Recent activity use separate tabs; activity scrolls within a bounded panel. Unused plans can be deleted with confirmation. Trial and plans referenced by current workspaces or subscription history are protected; deactivate these plans instead.
