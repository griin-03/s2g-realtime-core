# Source scope

Snapshot prepared on 7 December 2026 from the local Study Stream / S2G application.

- `src/shared-timer-domain.cjs` is the production `shared-timer-domain.js`, with its support-module import renamed for this standalone repository.
- `src/domain-support.cjs` contains only the original `MINUTE` constant and `WorkspaceError` class needed by that module. The rest of the private workspace policy/planner is excluded.
- `src/shared-clock.ts` preserves the original timer/music types and exported clock functions. The application HTTP wrapper and inbox API types are excluded.
- `tests/shared-timer.test.cjs` is the original domain test file with paths adapted and the unrelated full music-catalog test removed. Tests exercise real extracted code.

The website, user accounts, schema, private playlists, wallet, subscription/rank rules, API routes, deployment files, media assets and all Git history are excluded.
