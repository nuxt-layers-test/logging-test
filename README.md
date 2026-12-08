# Independent Logging acceptance

Reconstructed from the Logging-free baseline 7cc6933a0bf376475c86bce93ccdd081b4b0620f. The host installs Logging, supplies a scoped PostgreSQL connection and explicit isolated test access, selects the public Nuxt contribution and calls `composeLogging` once. It does not implement a second diagnostic GUI, query adapter or Logging store. Fixture definitions are source-owned synthetic data; seed generation is a separate headless consumer using public service methods. Test identities, Clock quality, independent approval and optional sink results are explicitly synthetic; PostgreSQL is real.

With both other development hosts stopped, provision the Logging owner through the accepted infrastructure contract. Run `pnpm install --frozen-lockfile`, `pnpm test:browser:install` if required, then `pnpm test:acceptance`. It applies the owned migration, verifies real provider and public lifecycle behaviour, seeds only synthetic records, runs HTTP and both browser projects, then starts the API-only and remapped presentation variants independently. No existing schema or data is dropped. For manual review, run `pnpm fixture:seed` then `pnpm dev`.

The CI provider job uses a disposable PostgreSQL 18 instance with the canonical scoped-role provisioning SQL. This is additional real-provider evidence, not verification of the owner's Docker Desktop instance or real IAM, legal or external-provider authority.

Previous tests and evidence remain in Git history; the redundant fixture viewer is deliberately absent. Its navigation test now verifies the standard workspace and preservation of genuine application shell state.

CI separates the provider/HTTP/route-mode phase from browser installation and browser acceptance. Local `pnpm test:acceptance` performs both phases with the already provisioned browser. The native pnpm 12 executable and JS distributions are invoked directly in their appropriate forms.
