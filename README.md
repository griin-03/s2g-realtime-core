# S2G — Realtime Timer Core

Selected code from **Study Together (S2G)**, a study platform built by **Le Thanh Tung**. This repository demonstrates the shared timer's server-anchored arithmetic and matching browser clock, without publishing the platform backend.

[Portfolio](https://tungledev.id.vn) · [GitHub](https://github.com/griin-03)

## What to inspect

- [Server domain](src/shared-timer-domain.cjs): explicit start/pause/end transitions, accumulated time, countdown limits and room expiry.
- [Browser clock](src/shared-clock.ts): the matching elapsed/display calculations and server time sampled against a monotonic browser clock.
- [Tests](tests/shared-timer.test.cjs): pause/resume, backwards clock samples, expired rooms, duration caps, music position and YouTube host validation.

```mermaid
sequenceDiagram
    participant C as Browser
    participant S as Private server integration
    participant D as Published timer domain
    C->>S: Authorized timer command
    S->>D: transition(room, action, serverNow)
    D-->>S: status, accumulatedMs, anchorAt
    S-->>C: Persisted room snapshot + serverNow
    Note over C: Advance display using sampled server time and performance.now()
```

The clock advances from an anchor rather than requiring a server tick for every room. Pausing stores accumulated time; resuming establishes a new anchor. A room's deadline bounds elapsed time even if a client reconnects later.

## Run locally

```sh
npm ci
npm test
npm run check
```

Node.js 20 or newer is required. Tests are local and deterministic: no SQL server, live user, Socket.IO connection or production environment is required.

## Scope and limits

This is the timer's arithmetic core. Authentication, membership permissions, persistence transactions, concurrency/version checks, Socket.IO delivery, reconnect recovery, presence and reward accounting belong to the private integration and are not implemented here. Passing these tests is not evidence that all those integration concerns are solved.

`serverClock()` estimates one-way delay as half the observed round trip. It does not eliminate network asymmetry. The caller must advance from a monotonic clock, resample after reconnect and use server snapshots as authority.

The domain expects validated, server-owned room records. It is not an HTTP input-validation or authorization layer.

See [SOURCE_SCOPE.md](SOURCE_SCOPE.md) for the exact extraction.
