# Logging independent acceptance

AI-driven development under the [architecture protocol](https://github.com/nuxt-layers/architecture/blob/master/CONTRIBUTING.md).

Local-only fixture, never public deployment. Uses the published Logging contract at accepted master. Theme Manager's public default/test composition only; English catalogue shim is not real i18n acceptance. Regenerate the lockfile and verify frozen installation for this candidate. No tests run by AI.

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
Playwright is selected by the canonical Development Tools catalogue and pinned to avoid the documented Node 26 extraction regression in versions below 1.60.0 (https://github.com/microsoft/playwright/issues/40724 and https://github.com/microsoft/playwright/issues/40998). Browser installation uses the supported CLI, local browser storage and a bounded timeout; no manually extracted files or markers. On Linux CI, provision system libraries using the supported Playwright install --with-deps command in a suitably privileged runner before testing. Commit the regenerated lockfile after verification. Browser suite covers six routes in both modes, scoped form interaction, keyboard focus, confirmation reset, narrow viewport and serious/critical automated axe violations across the full composed page. Automated accessibility is not complete WCAG conformance; manual checks remain required. No browser test executed by AI.

## Interactive diagnostic fixtures

On development server startup the private host producer submits 250 synthetic diagnostics (200 for fixture-a and 50 for fixture-b) through the published Logging intake. The console reports actual receipt outcomes. Records persist in PostgreSQL, with a 24-hour visibility retention window. Startup seeds each tenant/source only if no recent records exist. Occurrence times span the preceding 30–40 minutes; receipt times are the actual startup times. No browser submission endpoint or production data is introduced.

Open /logging/records, enter tenant `fixture-a`, source `authentication`, `authorisation`, `identity`, `scheduler`, `storage`, `mailer` or `infrastructure`, and select a local-time interval covering server startup. Load records. Use severity, code, correlation, limit and offset to exercise supported filters. Use the same scope on overview, delivery and settings. Local delivery acknowledges writes; the synthetic external sink initially refuses errors and reports uncertain fatal writes when invoked; explicit retry and evidence-only reconciliation can be exercised. The other tenant is deliberately inaccessible to the fixed fixture caller. Durable recovery is available for the synthetic sink; real provider rights remain unavailable; this is not production IAM or Clock acceptance.

## Integrated PostgreSQL acceptance (development branch)

Provision the `logging` database owner once from the infrastructure repository with `./scripts/new-desktop-database-owner.ps1 -Owner logging`. Start Docker Desktop and confirm the development stack is ready. The host reads only the scoped runtime credential file; the migration script reads the migration credential file. Do not commit either file.

```powershell
pnpm install --no-frozen-lockfile
pnpm db:migrate
pnpm test:postgres
pnpm dev
```

The lockfile must be regenerated and committed before frozen-lockfile acceptance. This candidate exercises an immutable Logging compliance revision before acceptance; reconcile to accepted master after owner approval. The synthetic fixture Clock and sink evidence are test-only, not operational evidence. Navigate to `http://127.0.0.1:3107/logging`, choose tenant `fixture-a` and source `authentication`, and select a time interval covering startup. The server seeds sanitised diagnostics through the public intake contract, including explicit refusals at the synthetic remote sink. The sink is test-only, not external provider evidence. Restart retains PostgreSQL data. This is a local acceptance application, not a production deployment.


### Additive contract acceptance

The actual PostgreSQL normalised intake test uses the published createPostgresLogging and source-bound publisher APIs, retains the same persisted read/recomposition and isolation assertions, and verifies that the runtime role cannot invoke migrations. The Nuxt fixture uses the owned composition and migration helpers; synthetic records and simulated external acknowledgements remain explicitly fixture-only. No host i18n shim is required. Stop this fixture host before starting application-test-template because both use the same provisioned Logging store.

### Independent browser admission

Start the loopback fixture afresh before a complete acceptance run. HTTP tests use the default synthetic fixture operator; light and dark browser projects use separate explicitly allowlisted synthetic fixture principals with the same tenant and permissions. The reserved HTTP rate-probe principal verifies that Logging's unchanged per-principal limit returns 429 while the default operator remains admitted. Unrecognised fixture selectors are refused. Browser tests explicitly fail on unexpected 429 responses. These identities are development-only fixture inputs, not real authentication, and must never be used in an operational host. No Logging admission limit or production authorisation policy is relaxed.

### Reconstructed fixture consumption

`pnpm dev` first seeds the durable fixture through the published headless PostgreSQL composition, bound producer and scoped queries, then starts the separately composed Nuxt consumer. The seed is explicit synthetic test data, not a capability implementation or production authentication. No host code reads Logging's store for seed deduplication. The browser fixture panel uses the published typed Nuxt client. The dedicated synthetic server principal exercises the separately authenticated diagnostic HTTP API; browser origin and unregistered credentials are refused. Run `pnpm test:postgres` with both dev hosts stopped. For disabled and remapped presentation, set LOGGING_TEST_MODE to api-only or remapped before starting dev, and run `pnpm test:presentation-mode` in a terminal with the same variable. Default mode is gui. Do not run two active writers against the local Logging schema.
