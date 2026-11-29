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

## Integrated PostgreSQL acceptance (development branch)

Provision the `logging` database owner once from the infrastructure repository with `./scripts/new-desktop-database-owner.ps1 -Owner logging`. Start Docker Desktop and confirm the development stack is ready. The host reads only the scoped runtime credential file; the migration script reads the migration credential file. Do not commit either file.

```powershell
pnpm install --no-frozen-lockfile
pnpm db:migrate
pnpm test:postgres
pnpm dev
```

The lockfile must be regenerated and committed before frozen-lockfile acceptance. The branch pins the implementation PR commit for coordinated testing. Navigate to `http://127.0.0.1:3107/logging`, choose tenant `fixture-a` and source `fixture`, and select a time interval covering startup. The server seeds sanitised diagnostics through the public intake contract, including explicit refusals at the synthetic remote sink. The sink is test-only, not external provider evidence. Restart retains PostgreSQL data. This is a local acceptance application, not a production deployment.
