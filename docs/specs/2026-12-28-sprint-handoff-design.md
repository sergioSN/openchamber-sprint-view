# Offline sprint and private links

[Español](2026-12-28-sprint-handoff-design.es.md)

A new user can try Sprint View before connecting Jira. The standalone ZIP and the HTML example share a local Scrum fixture. Switching accounts closes the sample and any issue detail. No sample connection, permission or real site is required. Live data still needs the personal read-only integration.

When a person selects a task, show its destination before copying just the link. Copying is explicit and optional. Keep the title, comments, owner and credentials out of the clipboard. A user can paste the link in Team Spaces or any other tool and review access before sharing it. A site setting needs to refer to the same Jira Cloud site as the Cloud ID. The panel cannot verify that relationship on its own.

## Acceptance criteria and verification

- **S1** Offer an offline sample from the disconnected setup screen. Keep the existing HTML demo. Reuse the same synthetic boards, show fictional data at all times and discard them on return or connection. Send zero requests for the sample. See `pnpm run test:web`.
- **S2** Let people copy a single canonical issue link after checking the site. Reject invalid inputs. Use only a reserved local URL in the sample. Support manual selection if the clipboard is unavailable. Test the actual panel on narrow screens. See `pnpm run bundle`.
- **S3** Document offline use, the clipboard contents, individual access and the optional Team Spaces flow in both languages. Version the standalone package and verify its archive and permissions. See `pnpm run check`.

[Validation plan](../plans/2026-12-28-sprint-handoff-plan.md)
