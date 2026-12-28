# Validation plan · Offline sprint and private links

[Español](2026-12-28-sprint-handoff-plan.es.md)

[Design](../specs/2026-12-28-sprint-handoff-design.md)

## S1 · `pnpm run test:web`

Offer an offline sample from the disconnected setup screen. Keep the existing HTML demo. Reuse the same synthetic boards, show fictional data at all times and discard them on return or connection. Send zero requests for the sample.

`src/main.mjs`, `src/demo.mjs`, `src/sample.mjs`, `src/view.mjs`, `panel/style.css`, `panel/main.js`, `tests/ui.cjs`.

## S2 · `pnpm run bundle`

Let people copy a single canonical issue link after checking the site. Reject invalid inputs. Use only a reserved local URL in the sample. Support manual selection if the clipboard is unavailable. Test the actual panel on narrow screens.

`src/main.mjs`, `src/view.mjs`, `src/link.mjs`, `panel/style.css`, `panel/main.js`, `tests/link.test.mjs`, `tests/ui.cjs`, `tests/harness.cjs`.

## S3 · `pnpm run check`

Document offline use, the clipboard contents, individual access and the optional Team Spaces flow in both languages. Version the standalone package and verify its archive and permissions.

`package.json`, `README.md`, `README.es.md`, `tests/docs.test.mjs`.

Run the tests for each change first and rerun after implementation. Finish with the full project checks and a manual test on a trial installation.
