# WBM Admin Web

Independent React/TypeScript platform-admin application and Git repository. No seller screens, registration flow, shared source packages or sibling imports.

Run `npm ci` then `npm run dev`. Open http://127.0.0.1:5174 and sign in with a backend superuser account. Non-admin accounts are rejected; the backend independently enforces admin authorization.

Configure API_PROXY_TARGET in .env for the independently running backend. Default: http://127.0.0.1:8000. The development proxy avoids cross-origin browser requests. For direct API hosting, configure backend CORS for this application's origin.

Build: `npm run build`. Docker: `docker compose up --build`, port 8081. API_UPSTREAM specifies a reachable backend origin. This repository starts no backend service.

Implemented: administrator login/logout, workspace listing, audited suspension/reactivation. Tokens stay in memory. Refreshing the page requires login. Payment and WhatsApp sending remain disabled. Docker and browser integration for this split have not been run locally.
