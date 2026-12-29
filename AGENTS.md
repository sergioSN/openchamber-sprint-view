# Sprint View for OpenChamber

Use [ai-de-harness](.harness-lock.json) at the pinned revision. Follow the
[Codex Cloud startup guide](https://github.com/sergioSN/opencode-harness/blob/e429e65ebe581e1d195b3e046e2c8f3256326ac9/docs/codex.md#start-each-codex-cloud-task)
and read the shared rules before editing. Use `ship-change` for substantial changes.

- Keep Sprint View installable independently. It uses OpenChamber's SDK and individual credentials managed by the host. Only issue GET requests to the configured Jira Cloud site through the SDK. Keep the demo offline.
- Do not persist tokens, issue data or user identities. Use synthetic data for tests and images. Never report partial results as a complete sprint.
- Edit `src/`, `tests/`, `scripts/` and static assets in `panel/`. Regenerate and commit `panel/main.js` and `NOTICE` for Git installation.
- With Node.js 24.10 or later and pnpm 12.30.1, run `pnpm install --frozen-lockfile --ignore-scripts`, `pnpm run bundle` and `pnpm run test:web`. Chromium is required for UI tests.
- Keep Spanish interface labels. Write documentation in English by default and maintain a matching Spanish `.es.md` guide. Link the two versions.
- Use atomic conventional commits in English. Publish only with authorization.
