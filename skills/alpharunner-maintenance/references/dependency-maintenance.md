# AlphaRunner dependency-maintenance details

Distilled from the repo-owned `docs/dependency-maintenance.md`. When these
details drift from the repo file, the repo file wins.

## Compatibility decisions (November 2026)

- Vite 8 resolves `~/*` using `resolve.tsconfigPaths: true`. The obsolete
  `vite-tsconfig-paths` / `tsconfck` dependency chain is removed. The separate
  `.storybook/vite.config.ts` must use native paths too; the canonical
  config-loading regression and isolated Storybook build cover it. TypeScript
  6.0.3 is supported by typescript-eslint 8.73 (`>=4.8.4 <6.1.0`). `paths`
  values remain relative to tsconfig.json; deprecated `baseUrl` is unnecessary.
  Recheck compiler peers before moving to TypeScript 7; do not suppress
  deprecation diagnostics.
- Nitro `3.0.261103-rc` is the reviewed Vite-8-compatible release. Earlier
  `3.0.1-alpha.1`/`.2` were not a satisfactory peer-compatible solution.
  Revisit this exact pin when a newer supported release passes peers and the
  full build.
- MSW 3 uses `onUnhandledFrame`; TanStack Start server functions use
  `.validator()`. Regenerate the tracked browser worker with
  `pnpm exec msw init public --save` whenever MSW changes. The worker-parity
  regression compares the served asset against the installed package, so
  skipping install lifecycle scripts cannot silently leave an older wire
  protocol in production-shaped output. Regression tests cover both API
  migrations and worker parity.
- ESLint 10 requires intentional error boundaries. `SanitizedError` discards
  potentially secret-bearing causes; tests assert that upstream secrets and
  causes are not retained. Do not fix lint by attaching raw
  environment/Garmin errors.
- December 3 registry and strict-resolution checks admit lucide-react 1.85.0,
  tailwind-merge 3.7.3, globals 17.15.0, Storybook 11.0.0 (including its
  React/Vite adapter), and Vite 8.4.1 under the unchanged 1440-minute
  release-age policy. Newer releases (e.g. lucide-react 1.86.0, Storybook
  11.0.1, React/Vite plugin 6.3.1) were still too young at that check; retain
  the highest mature supported release. Query publication times and retry
  strict resolution every daily run, including held packages. These are
  time-bounded holds, not permanent exclusions. TypeScript 6.0.3 remains the
  highest stable compiler admitted by the freshly queried typescript-eslint
  8.74.0 `<6.1.0` peer; revisit when that range widens. Never add age
  exemptions to make an update succeed. Keep original `allowBuilds` and
  release-age policy; review any automatic pnpm policy edits before accepting
  a lockfile.

## Required verification (full sequence)

Use Node 24 and the declared pnpm. Install with `pnpm install
--frozen-lockfile --ignore-scripts` in the candidate (skip root `prepare`,
which installs shared Git hooks). Keep dependency build permissions unchanged;
do not approve newly proposed agent skills automatically. A forced reinstall
can additionally verify the store. An offline reinstall requires both package
archives **and** complete policy metadata; if metadata is missing, fetch it
with the same policies, then retry offline.

Run all gates with an allowlisted environment, a disposable HOME, synthetic
`DATABASE_URL=postgresql://synthetic:synthetic@127.0.0.1:1/never_connect`,
`MSW=false`, and no access to `../env-profiles`. Prefer a read-only host
filesystem with only the candidate writable and a network namespace disabled
(e.g. bubblewrap). Permit registry networking only while installing; store
metadata/caches inside the candidate. Never load the real local/prod env files.

```sh
pnpm peers check
pnpm lint            # eslint --max-warnings=0
pnpm typecheck       # tsc --noEmit
pnpm test:run        # vitest run
```

Never run dev, deployment, profile-install, database, or Garmin commands as
part of dependency validation.
