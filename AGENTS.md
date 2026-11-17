# Admin web repository

This directory is an independent React + TypeScript application and Git repository. Own all UI components, API code/types, npm dependencies/lockfile, tests, environment samples, CI and deployment files here. Do not add sibling-source imports, shared packages, submodules, a parent package manager workspace or root build tooling.

Integrate with a separately running backend through configurable HTTP endpoints. Do not require its source checkout. Run `npm ci` and `npm run build` from this repository. Browser smoke tests use a separately running development API and write artifacts only here.

WhatsApp sending and payment checkout remain disabled by user choice. Never commit environment secrets, node_modules or build/test artifacts.

This app is exclusively for platform administrators. Do not add seller screens or registration.
