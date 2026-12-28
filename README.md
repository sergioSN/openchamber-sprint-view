# Sprint View for OpenChamber

[Español](README.es.md) · [Install](#install-and-connect) · [Read scopes](#read-scopes) · [Build and test](#build-and-test)

See the active sprint on a Jira Cloud Scrum board. Check delivery by issue count and story points, filter by assignee, and open flagged issues from the panel. Sprint View 0.1.1 is a read-only prototype for OpenChamber 2.11.1 or later. Each person connects their own Atlassian account. The panel currently uses Spanish labels.

## Try a sprint before connecting Jira

After installation, choose **Ver sprint de ejemplo** on the connection screen. On **Faro Digital**, switch between the two sample sprints or filter by person. **Plataforma** has no active sprint. **Salir del ejemplo** brings you back. The walkthrough uses fictional data and makes no Jira requests. Connecting an account with a valid Cloud ID switches to its live board.

## Optional Team Spaces handoff

Open **WEB-142** in the sample or any valid issue in a connected board. Check the link before choosing **Copiar para Team Spaces**. In the live view, the optional site domain must match the site of your **Cloud ID**. The panel cannot check that pairing. The sample only offers a link for **WEB-142**, which points to a reserved practice address.

Only the issue URL is copied. If copying is unavailable, copy the selected text manually. Paste it into **Enlace a Jira u otra tarea** on a new or existing Team Spaces task. Check who can see that board before saving. The link can reveal the site and issue key. Sharing the URL does not grant access to Jira. Clear the clipboard when finished. You can use Sprint View independently.

## If you already use the Jira extension

[Jira 0.6.0](https://github.com/pgquiles/openchamber-jira/blob/v0.6.0/README.md) also lists sprint issues in **Issues and PRs**. Press **Ctrl+K**, then **B** (on macOS, **⌘K**, then **B**). Open **Jira → All groups** and select the active sprint under a Scrum board. Set the status filter to **All** and the people filter to **Anyone** to include completed work and other assignees.

Sprint View adds a team progress summary, search and cards grouped by status. You can install either extension independently.

## Install and connect

1. In OpenChamber, open **Settings → Extensions → Add**. Use this repository's Git URL or select `openchamber-sprint-view-0.1.1.zip` from [a local build](#build-and-test). Check the requested integration before confirming.
2. Sign in to your Jira site. Replace YOUR-SITE in `https://YOUR-SITE.atlassian.net/_edge/tenant_info` with the site's name. Copy the `cloudId` UUID.
3. In **Settings → Extensions → Sprint View**, paste the **Cloud ID**. To enable **Abrir en Jira**, also enter the domain of the same site, for example `team.atlassian.net`. To open a specific board by default, enter the number after `/boards/` in its URL.
4. If your organization permits it, create a [scoped Atlassian API token](https://id.atlassian.com/manage-profile/security/api-tokens) for Jira with the [read scopes](#read-scopes) below. See Atlassian's [token management guide](https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/) for creation and revocation.
5. In **Settings → Integrations → Sprint View**, enter the email address of your Atlassian account and the token. Use only the integration form for credentials. OpenChamber manages this connection independently of other Jira extensions.
6. Open **Sprint View** and select a Scrum board. If several sprints are active, pick one. Select **Actualizar** to refresh.

## Read scopes

The basic view uses the following scopes to [read boards, sprints and issues](https://developer.atlassian.com/cloud/jira/software/rest/api-group-board/).

- `read:board-scope:jira-software`
- `read:project:jira`
- `read:sprint:jira-software`
- `read:issue-details:jira`
- `read:jql:jira`

Your Jira account also needs access to the board, its filter, the projects and the issues.

### Optional story points and flags

If you know the field IDs, enter the numeric story point field and the flag field in Sprint View settings. An ID looks like `customfield_10016`. The numbers vary by site. Manual values apply to every board you open and take precedence over automatic detection.

**Consultar configuración y catálogo de campos** is off by default. To try automatic detection, turn it on only if your organization approves the following additional scopes for [board configuration](https://developer.atlassian.com/cloud/jira/software/rest/api-group-board/) and the [field catalog](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-fields/#api-rest-api-3-field-get).

- `read:board-scope.admin:jira-software`
- `read:field:jira`
- `read:avatar:jira`
- `read:project-category:jira`
- `read:field-configuration:jira`

## Reading the panel

- **Coverage** includes issues visible to your account that belong to both the selected board and sprint. A board filter can exclude work from other teams sharing the sprint.
- **Avance** counts issues in Jira's Done status category (`done`), including cancelled issues if Jira classifies them that way. Local filters keep the team total. Columns show the statuses of visible issues and may differ from the board's custom columns.
- **Puntos** shows completed points followed by the total available estimate. A dash means an estimate is missing. Zero remains zero.
- **Con aviso** includes issues with a visible flag, an active impediment field or a recognized blocked status. The panel does not analyze issue dependency links.
- Open a card for its assignee, priority, type, status and points. With the site domain configured, you can open the issue in Jira.

## Connection and limits

Sprint View requests GET operations through OpenChamber under `https://api.atlassian.com/ex/jira/{cloudId}`. The token stays with the host. The panel keeps issues in memory only. This version supports Jira Cloud. Jira Data Center requires a different connection.

For a 401, check the site, email, scopes and token expiry. Reconnect if OpenChamber disconnected the integration. For a 403, check board and project permissions. For a 429, wait before refreshing. If a query exceeds 2,000 items or 100 pages, or pagination returns duplicates, retry or open Jira to avoid using a partial total.

## Build and test

Use Node.js 24.10 or later, pnpm 12.30.1 and Chromium. If you have Corepack, run `corepack enable pnpm` once to use the version pinned in `package.json`. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run bundle
pnpm run test:web
```

- `pnpm run bundle` tests the client, builds the panel, updates license notices, validates the package with the SDK and writes the installation ZIP and its SHA-256 checksum to `dist/`.
- `pnpm run test:web` checks the UI in Chromium with a simulated host. If your browser is outside `/usr/bin/chromium`, set `CHROMIUM_PATH`.
- Open `dist/demo-sprint.html` to try the filters and cards offline with fictional data. This separate HTML file uses the same sample as the installable ZIP.

To check a live connection, compare the visible issues and points with the same Jira board under the same account. Automated tests use simulated Jira responses.
