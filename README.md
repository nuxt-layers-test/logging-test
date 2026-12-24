# Logging independent acceptance

Local-only host for the rebuilt Logging artefact, pinned to logging-legacy 0aa399e7fa7948f31d81e03331e7710f842d11b1 (merged rebuild). No duplicate diagnostic GUI or service logic. Synthetic identity and authorisation ports model parent (fixture-a), child (fixture-b), unrelated sibling (fixture-c) and denied roles. Parent has an explicit downward read grant only to fixture-b. This is not operational IAM acceptance.

## Setup

Provision the Logging PostgreSQL owner through the infrastructure repository. Start Docker Desktop. The runtime and migration connections use the existing scoped LOCALAPPDATA credentials.

The candidate pin requires a regenerated lockfile; do not merge until frozen installation succeeds.

PowerShell:

```powershell
fnm use 26.14.0
pnpm install --no-frozen-lockfile
pnpm install --frozen-lockfile
pnpm db:migrate
$env:LOGGING_TEST_TOKEN = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32)).ToLowerInvariant()
$env:PLAYWRIGHT_BROWSERS_PATH = '0'
pnpm test:browser:install
pnpm dev
```

Open http://127.0.0.1:3107/sign-in and use the generated local token. In a second terminal set LOGGING_TEST_TOKEN to the same value (do not commit it) and PLAYWRIGHT_BROWSERS_PATH=0; run pnpm test:http and pnpm test:browser. These run tests owned by Logging in tests/server and tests/app. The host uses loopback HTTP only, a transient HttpOnly session, synthetic policies/approval, and PostgreSQL persistence. Remote producer HTTP intake is disabled. Manual role switching and presentation review are required. No production IAM, Clock, external destination or regulatory acceptance is asserted.

## Shared development checks

Use `pnpm toolchain:verify`, `pnpm toolchain:drift`, `pnpm toolchain:sync` and `pnpm check:layout` as in the reference application template. `pnpm report:architecture` reports the current candidate's provisional composition attribution; `pnpm check:architecture` is strict and will fail while the manifest is incomplete or exceeds the ceiling. Do not treat a report as conformance. Fixture identity policy and test-only code require separate ownership attribution before completing the manifest.
