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
In another terminal: `pnpm test:http`. Fixture binds loopback port 3107; no real identity or evidence provider. Baseline evidence: 26 implementation tests, one independent headless test and seven independent HTTP tests passed locally on Node 26.13.0 / Nuxt 4.6.4 before the expanded acceptance suite. New lifecycle and HTTP tests remain unexecuted. Full browser, axe, real i18n, Clock and provider acceptance remain outstanding.
