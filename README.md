# Logging independent acceptance

Local-only host for the rebuilt Logging artefact, pinned to 35f43a40c4b1b66e7eb07ec60f47e72fbdf9955d. No duplicate diagnostic GUI or service logic. Synthetic identity and authorisation ports model parent (fixture-a), child (fixture-b), unrelated sibling (fixture-c) and denied roles. Parent has an explicit downward read grant only to fixture-b. This is not operational IAM acceptance.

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
