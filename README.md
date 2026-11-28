# Logging independent acceptance

AI-driven development under the [architecture protocol](https://github.com/nuxt-layers/architecture/blob/master/CONTRIBUTING.md).

Local-only fixture, never public deployment. Uses published Logging contract and candidate commit 2ef4135f022907d1fc941c1e8d38be5ca89863a1; switch to accepted master after merge. Theme Manager's public default/test composition only; English catalogue shim is not real i18n acceptance. The lockfile was regenerated and frozen installation verified locally on the accepted candidate. No tests run by AI.

PowerShell:
```powershell
pnpm install --no-frozen-lockfile
pnpm install --frozen-lockfile
pnpm test:headless
pnpm dev
```
In another terminal: `pnpm test:http`. Fixture binds loopback port 3107; no real identity or evidence provider. Local evidence: 26 implementation, five independent headless and nine independent HTTP tests passed on Node 26.13.0 / Nuxt 4.6.4. Full browser, axe, real i18n, Clock and provider acceptance remain outstanding.

Browser acceptance (existing loopback server, separate terminal):
```powershell
pnpm install --no-frozen-lockfile
pnpm install --frozen-lockfile
pnpm test:browser:install
pnpm test:browser
```
Playwright 1.65.1 is pinned to avoid the documented Node 26 extraction regression in versions below 1.60.0 (https://github.com/microsoft/playwright/issues/40724 and https://github.com/microsoft/playwright/issues/40998). Browser installation uses the supported CLI, local browser storage and a bounded timeout; no manually extracted files or markers. On Linux CI, provision system libraries using the supported Playwright install --with-deps command in a suitably privileged runner before testing. Commit the regenerated lockfile after verification. Browser suite covers six routes in both modes, scoped form interaction, keyboard focus, confirmation reset, narrow viewport and serious/critical automated axe violations across the full composed page. Automated accessibility is not complete WCAG conformance; manual checks remain required. No browser test executed by AI.
