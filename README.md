# Logging independent acceptance

AI-driven development under the [architecture protocol](https://github.com/nuxt-layers/architecture/blob/master/CONTRIBUTING.md).

Local-only fixture, never public deployment. Uses published Logging contract and candidate commit fd5164ce6e3f7f894dc78be6a7780412dcd7c17e; switch to accepted master after merge. Theme Manager's public default/test composition only; English catalogue shim is not real i18n acceptance. Regenerate the lockfile and verify frozen installation for this candidate. No tests run by AI.

PowerShell:
```powershell
pnpm install --no-frozen-lockfile
pnpm install --frozen-lockfile
pnpm test:headless
pnpm typecheck
pnpm dev
```
In another terminal: `pnpm test:http`. Fixture binds loopback port 3107; no real identity or evidence provider. Earlier independent results are historical. Current candidate requires headless, HTTP, browser and host typecheck verification. Full manual accessibility, real i18n, Clock and production provider acceptance remain outstanding.

Browser acceptance (existing loopback server, separate terminal):
```powershell
pnpm install --no-frozen-lockfile
pnpm install --frozen-lockfile
pnpm test:browser:install
pnpm test:browser
```
Playwright 1.65.1 is pinned to avoid the documented Node 26 extraction regression in versions below 1.60.0 (https://github.com/microsoft/playwright/issues/40724 and https://github.com/microsoft/playwright/issues/40998). Browser installation uses the supported CLI, local browser storage and a bounded timeout; no manually extracted files or markers. On Linux CI, provision system libraries using the supported Playwright install --with-deps command in a suitably privileged runner before testing. Commit the regenerated lockfile after verification. Browser suite covers six routes in both modes, scoped form interaction, keyboard focus, confirmation reset, narrow viewport and serious/critical automated axe violations across the full composed page. Automated accessibility is not complete WCAG conformance; manual checks remain required. No browser test executed by AI.

## Interactive diagnostic fixtures

On development server startup the private host producer submits 250 synthetic diagnostics (200 for fixture-a and 50 for fixture-b) through the published Logging intake. The console reports actual receipt outcomes. Records are process-local, retained for up to 24 hours and reset on server restart. Occurrence times span the preceding 30–40 minutes; receipt times are the actual startup times. No browser submission endpoint or production data is introduced.

Open /logging/records, enter tenant `fixture-a`, source `authentication`, `authorisation`, `identity`, `scheduler`, `storage`, `mailer` or `infrastructure`, and select a local-time interval covering server startup. Load records. Use severity, code, correlation, limit and offset to exercise supported filters. Use the same scope on overview, delivery and settings. Local delivery acknowledges writes; the synthetic external sink refuses errors and reports uncertain fatal writes when invoked. The other tenant is deliberately inaccessible to the fixed fixture caller. Durable recovery and real provider rights remain unavailable; this is not production IAM or Clock acceptance.
