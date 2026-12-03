---
name: alpharunner-maintenance
description: Maintain the alpharunner repo (sodium-elon/alpharunner) per its repository-owned rules — dependency updates, isolated verification gates, the SemVer-on-every-merge hard rule, and running-release provenance (the service must be built from released main). Use for any work in that repo, especially dependency upgrades, repair patches, and verification runs.
---

# AlphaRunner Maintenance

Applies to work in `/home/john/projects/alpharunner.workspace/alpharunner` (GitHub `sodium-elon/alpharunner`, TanStack Start + Vite + Drizzle, Nitro output under the wrapper's `srv/`). The repo owns durable guidance in `AGENTS.md` and `docs/dependency-maintenance.md`; this skill is the distilled operational version. **If this skill and the repo files conflict, the repo files win — update this skill to match.**

## Hard rule: SemVer on every merge to main

- Do not merge into `main` unless the same PR bumps `version` in the applicable app/release `package.json`. Patch = fixes and maintenance (including docs, tests, CI, internal changes); minor = backward-compatible features; major = breaking changes.
- Use the latest remote `main` as the baseline; recalculate if it advances. Keep affected lockfile metadata in sync; do not bump unrelated packages or runtime copies under `srv/`. No applicable manifest = no bump needed.
- If a separate release PR or post-merge workflow conflicts, stop the merge and reconcile with John. Don't bypass checks or bump twice. A bump authorizes no tagging, publishing, or deployment.
- Full workspace policy: `/home/john/projects/STRUCTURE.md`.

## Maintenance scope & authority

- Work in an isolated sibling worktree. Bump the app patch version for maintenance. Keep `packageManager`'s pnpm version **and integrity** in sync with the lockfile. Track shared `AGENTS.md`/`CLAUDE.md` alongside maintenance changes.
- John authorizes *tested* dependency maintenance and narrow compatibility repairs without a PR. That does not grant production deployment/restart, database, or Garmin-command permission during dependency validation.
- This skill is repo maintenance only. Garmin/import/running-coaching operations are covered by the repo's in-repo domain skills (`skills/alpharunner-garmin-run-import`, `skills/running-coaching`, `skills/sportscoach-decisions`).

## Dependency updates & required verification

Condensed from `docs/dependency-maintenance.md` (full compatibility holds in `references/dependency-maintenance.md`):

- Use Node 24 and the declared pnpm. Install with `pnpm install --frozen-lockfile --ignore-scripts` in the candidate (skips root `prepare`, which installs shared Git hooks). Keep dependency build permissions unchanged; do not approve newly proposed agent skills automatically. A forced reinstall can additionally verify the store.
- Gates (lefthook pre-commit/pre-push): `pnpm lint` (eslint `--max-warnings=0`), `pnpm typecheck` (`tsc --noEmit`), `pnpm test:run` (vitest). Run `pnpm peers check` when peer ranges change.
- Isolated environment: disposable HOME, synthetic `DATABASE_URL=postgresql://synthetic:synthetic@127.0.0.1:1/never_connect`, `MSW=false`, no access to `../env-profiles`. Prefer a read-only host filesystem with only the candidate writable and a network namespace disabled (e.g. bubblewrap). Permit registry networking only while installing.
- Never load the real local/prod env files; never run dev, deployment, profile-install, database, or Garmin commands as part of dependency validation.
- Respect the release-age policy: no new age exemptions; time-bounded compatibility holds must be re-queried against the registry every daily run, and their revisit conditions honored.

## Running release provenance (main → running service)

- The deployed service is `alpharunner.service` (port 3050), `WorkingDirectory=/home/john/projects/alpharunner.workspace/srv`, executing `srv/run.mjs` (built output), `Requires=palladium.service`. Its unit comment is explicit: *"Install only from verified released main."*
- The running version must be built from the released revision of authoritative remote `main` — never from dirty source or local-only commits — with provenance verified (artifact hashes vs the declared release).
- Deployment (build/install/restart) requires **separate John authorization**. This skill never deploys. Source merges leave the runtime intentionally pending until that authorization exists.
- The read-only `daily-project-production-convergence` cron (09:00) verifies: primary clean main, local == remote main, artifacts built from that revision, and SemVer version vectors. A healthy audit is verification, not deployment permission.

## Skill sync

This skill is installed into skillshare from `github.com/sodium-elon/alpharunner/skills/alpharunner-maintenance` (commit-pinned). After repo changes, refresh with `skillshare install -u github.com/sodium-elon/alpharunner/skills/alpharunner-maintenance` (or `skillshare update`) so every synced target tracks main.
