# v22.0 alpha 1 — storage foundation
- shared/storage.js: common load/save, structural check, stale snapshot rejection, corrupt snapshot write block. Existing key unchanged. No atomic cross-tab locking; legacy mutations may remain in memory after failed save. JSON restore still bypasses repository.
- app.js, talent/js/legacy/app.js: repository integration; root apostrophe HTML escaping fixed.
- role-*.html, talent/index.html: repository script inclusion (redirect pages unchanged where not applicable).
- .github/workflows/talent-regression.yml: root and shared file triggers.
- package.json, package-lock.json, talent/tests/shared-storage.test.js: version and tests.
- All 37 JS files syntax checked; six Node suites passed. Browser checks not performed for this build. No new dependencies. Full redesign, login, input audit, finance, history, complete per-file semantic audit remain open. Not a production release; use test data and backup before installation.
