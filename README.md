# Logging independent acceptance

AI-driven development under the [architecture protocol](https://github.com/nuxt-layers/architecture/blob/master/CONTRIBUTING.md).

Local-only fixture, never public deployment. Uses published Logging contract and candidate commit 5a81d7e802092d473f02f256871f84c5063c2b2b; switch to accepted master after merge. Theme Manager's public default/test composition only; English catalogue shim is not real i18n acceptance. The supplied lockfile is the template baseline and must be regenerated locally before frozen installation. No tests run by AI.

PowerShell:
```powershell
corepack pnpm install --no-frozen-lockfile
corepack pnpm install --frozen-lockfile
corepack pnpm test:headless
corepack pnpm dev
```
In another terminal: `corepack pnpm test:http`. Fixture binds loopback port 3107; no real identity or evidence provider. Commit the regenerated lockfile to the PR. Full browser, axe, real i18n, Clock and provider acceptance remain outstanding.
