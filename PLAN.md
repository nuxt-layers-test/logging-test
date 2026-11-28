# Final acceptance plan

Candidate 1948b2caae6d534638dc3ef55c3c6b0cc15bb45f. Provider local verification: 47 implementation tests passed. This branch temporarily pins the exact packaged candidate for independent acceptance; after implementation squash merge restore #master and regenerate the lockfile against the merged revision. The lockfile must be generated locally by pnpm, not fabricated. Run typecheck, headless, HTTP against the local dev fixture, and browser tests in both configured modes. Existing fixture providers are not real external integrations. No tests run by AI.
