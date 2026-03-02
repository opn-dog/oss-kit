# opndog-oss-kit

`opndog-oss-kit` scaffolds security-first open-source projects and enforces quality and security gates before publish and submit.

It is built for both humans and AI agents:
- Human mode: guided command output
- Agent mode: deterministic `--non-interactive --json` flows with stable exit codes

## Product Promise

- Secure-by-default templates
- Test-first generation with Playwright and CI checks
- Human and AI-agent dual mode (`--non-interactive --json`)
- Blocked publish/submit when quality or security gates fail unless explicit risk acceptance is provided

## What Makes Agent Flows Simpler

- `opndog doctor` preflight checks runtime readiness (git, GitHub auth, `OPNDOG_TOKEN`)
- Handoff mode when auth is unavailable (`.opndog/handoff.json`, `.opndog/publish.sh`, `.opndog/submit.sh`)
- Checkpointed orchestration state (`.opndog/ship-state.json`) with `opndog ship --resume`
- Draft submissions supported via `opndog submit --status draft`

## Packages

- `packages/cli`: `opndog` command line interface
- `packages/core`: orchestration, scanners, policy logic, integrations
- `packages/templates`: hardened template assets and generators
- `packages/schemas`: zod schemas for stable machine output

## Requirements

- Node.js 20+
- `pnpm` (this repo uses `pnpm` workspaces)
- Optional for full automation:
  - `GITHUB_TOKEN` or authenticated `gh`
  - `OPNDOG_TOKEN`

## Build And Run The CLI

```bash
pnpm install
pnpm build
pnpm --filter @opndog/cli exec opndog --help
```

## Fast Path (Fully Automated Agent)

```bash
pnpm --filter @opndog/cli exec opndog init webhook-replay-guard --template node-api --mode agent --yes --json
cd webhook-replay-guard
pnpm --filter @opndog/cli exec opndog ship \
  --owner your-org \
  --repo webhook-replay-guard \
  --non-interactive \
  --auth auto \
  --json
```

## Limited-Auth Path (Agent + Human Handoff)

Run preflight first:

```bash
pnpm --filter @opndog/cli exec opndog doctor --auth auto --json
```

If publish/submit cannot continue in the current runtime, commands return exit code `7` and write handoff artifacts under `.opndog/`:

- `.opndog/handoff.json`
- `.opndog/publish.sh`
- `.opndog/submit.sh`

Complete those scripts in a human-authenticated environment, or add missing credentials and resume:

```bash
pnpm --filter @opndog/cli exec opndog ship --owner your-org --repo webhook-replay-guard --resume --json
```

## Commands

- `opndog init <name>`
- `opndog doctor`
- `opndog quality`
- `opndog security`
- `opndog publish github`
- `opndog connect opndog`
- `opndog submit`
- `opndog ship`

Key command options:
- `opndog publish github --auth auto|token|gh|device --handoff`
- `opndog submit --status project|draft --from-manifest`
- `opndog ship --auth auto|token|gh|device --resume --non-interactive --json`

## Exit Codes

- `0`: success
- `2`: input/validation error
- `3`: auth error
- `4`: external API/tooling failure
- `5`: quality gate failure
- `6`: security gate failure
- `7`: human action required (handoff)

## Important Output Files

- `opndog.json`: project metadata and quality/security evidence summary
- `reports/security-summary.json`: normalized findings and policy decisions
- `reports/security.sarif`: SARIF for code scanning
- `.opndog/ship-state.json`: checkpoint state for `ship --resume`
- `.opndog/handoff.json`: machine-readable handoff plan when automation is blocked

## Testing In This Repo

Run all repo checks:

```bash
pnpm quality
pnpm -r build
```

Core tests include mocked external integrations:
- GitHub publish integration tests: `packages/core/test/integration/publish-github.integration.test.ts`
- opn.dog integration tests: `packages/core/test/integration/opndog-api.integration.test.ts`
- End-to-end ship flow (mocked GitHub + opn.dog): `packages/core/test/e2e/ship.e2e.test.ts`
