# BIM-002 — DATA_CONTRACT AMENDMENT A2 — FINAL
## The Native Connector Contract (Wrapper Retired, Seam Unchanged)

> Status: **FINAL — stamped 2026-07-18** · Supersedes Amendment A1's *route-internals* description ONLY. Everything at or above the route-handler boundary — chatService behavior, D1(b) sentinel, falsy-session guard, snake_case wire, mode flag — is **inherited unchanged from A1** and restated here only where load-bearing.

---

## A2.1 — The seam after the port

```
BEFORE (A1 / BIM-001):  chatService ─▶ /api/agent/* ─▶ Python Wrapper ─▶ ADK Bundle
AFTER  (A2 / BIM-002):  chatService ─▶ /api/agent/* ────────────────▶ ADK Bundle
                                        └── same external contract; only the box's insides changed
```

The route handlers' **external contracts are FROZEN and identical to A1**:
- `POST /api/agent/run` accepts `RunAgentRequest` → returns `{ response: string, session_id: string, agent_state?: 'completed' | 'input_required' }` (`agent_state` added 2026-10-31, see A2.6; additive, optional, A1 clients ignore it)
- `POST /api/agent/history` accepts `GetHistoryRequest` → returns `{ history: Message[] }`
- Errors: 500 `{error}` config fault · 502 `{error}` upstream/parse fault · optional `Authorization` passed through (reserved slot, R2)
- **Auth (A2.7, 2026-11-01):** 401 `{error: "Not signed in"}` without a valid Supabase session · 403 for a role outside the page's allow-list or a body `user_id` that is not the caller's · 400 for a malformed `session_id`. The upstream ADK `user_id` is always the server-verified id.

## A2.2 — Internal protocol (native ADK api_server)

| Op | Call |
|---|---|
| Create session | `POST {ADK_BUNDLE_URL}/apps/{agent_name}/users/{user_id}/sessions/{session_id}` — empty JSON body |
| Run | `POST {ADK_BUNDLE_URL}/run` — body `{ app_name, user_id, session_id, new_message: { role: "user", parts: [{ text }] } }` → event array |
| History | `GET {ADK_BUNDLE_URL}/apps/{agent_name}/users/{user_id}/sessions/{session_id}` → session object w/ events |

**N1 rule:** these paths are the Architect's port target from wrapper evidence; the Engineer verifies against disk before building — disk wins, deviations get ruled at plan review.

## A2.3 — Connector behaviors (the ported jewels)

1. **Session bootstrap:** request `session_id` null/empty → generate `session-${Date.now()}` (R4) → create → run. The generated id returns to the service in `session_id` (the frontend adopts it — existing behavior).
2. **Retry-once:** run failure bearing the session-not-found signature → create the session → retry run **exactly once**. Any second failure → 502. No other retries anywhere (wrapper parity).
3. **Response selection:** reversed scan of the event array; first event authored `model` containing **either** a text part (→ `agent_state: 'completed'`) **or** the ADK input-required encoding (→ `agent_state: 'input_required'`, see A2.6) → its text is `response`. No qualifying event → 502 `{error: "No model response in events"}` (wrapper-equivalent failure). _Revised 2026-10-31: text-only selection discarded valid input-required replies (Web Developer, 21 s and 7 s failures)._
4. **History normalization:** session events → `Message[]`: author `model` → `role: "assistant"`, author user → `role: "user"`; a model event contributes its text part, or the question text of an input-required encoding (A2.6); other non-text/system events skipped. Order preserved oldest→newest (what the UI renders today). Completed replies appear in history only once the upstream marks its artifact final (A2.6 §persistence).
5. **Budgets (all agents):** run path 3645s TOTAL (create + run + retry inclusive; split: run call 3630s, create 10s); history 30s. `maxDuration = 3660` on the run route; browser send timeout 3690s. Upstream Hermes `A2A_REPLY_TIMEOUT=3600` (web profiles) sits inside the run-call cap. A connector-side timeout returns **504** with an explanatory `error` stating the time actually allotted (no retry); the browser renders 504 as "Timed out waiting for the agent", not "Could not reach". _Revised 2026-10-28: 90s/75s/90 → 255s/240s/260 after the Web Architect 502, then → 945s/930s/960 for a ~15-minute waiting window (see `~/Downloads/WEB_ARCHITECT_502_REPAIR.md`). Revised 2026-10-30 → 1845s/1830s/1860, browser 1890s, Hermes 1800s for a ~30-minute window. Revised 2026-10-31 → 2745s/2730s/2760, browser 2790s, Hermes 2700s for a ~45-minute window. Revised 2026-10-31 (evening) → 3645s/3630s/3660, browser 3690s, Hermes 3600s for a ~60-minute window after a run broke the 45-minute limit._

## A2.4 — Environment migration (R1)

| Var | Status |
|---|---|
| `ADK_BUNDLE_URL` | **NEW** — server-only, ADK api_server base. `.env.example`: `https://<bundle-service>-<project-number>.<region>.run.app` (structural placeholder ONLY — AM-2 doctrine) |
| `ADK_WRAPPER_URL` | **RETIRED** — removed from code and `.env.example` in this module |
| `NEXT_PUBLIC_CHAT_MODE` | Unchanged (mock fail-safe) |

Real values: `.env.local` only, Coordinator-managed, never committed.

## A2.5 — What A1 said would happen here (receipt)

A1 §A1.6 promised: "The route handler **signatures above do not change** in Phase B. That is the whole point of Phase A." This amendment is that promise, kept. chatService's BACKEND_SWAP_NOTES require **no edits** — the seam it documents is untouched; only a one-line note that the upstream is now native ADK may be added to the routes' own header comments.

## A2.6 — `agent_state` and the input-required encoding (added 2026-10-31 / 2026-11-01)

**Upstream behavior.** Hermes' A2A platform hint tells every web agent to begin a clarification with `[INPUT_REQUIRED]`. The Hermes adapter (`plugins/platforms/a2a/adapter.py::_finalize_task`) strips the marker and sets A2A task state `input-required`. ADK 2.7.1 `RemoteA2aAgent._add_mock_function_call` encodes that state as a **function-call part**, not a text part:

```
{ "author": "web_developer_agent", "content": { "role": "model", "parts": [
    { "functionCall": { "name": "mock_function_call_for_required_user_input",
                        "args": { "input_required": "<question text>" } } } ] } }
```

On the `/run` wire the key is camelCase `functionCall`; in the ADK session store (`<agent>/.adk/session.db`, returned by the history GET) it is `function_call`. The connector accepts both (`INPUT_REQUIRED_FUNCTION` in `adk.ts`).

**Contract.**

| Field | Value | Meaning | UI |
|---|---|---|---|
| `agent_state` | `'completed'` | the agent finished; `response` is its answer | "Replied in …" |
| `agent_state` | `'input_required'` | the agent asked a question; `response` is the question; the session stays open and the next user message in the same `session_id` answers it | "Replied in … — needs your input" |
| `agent_state` | absent | pre-A2.6 server; treat as `'completed'` | — |

`chatService` maps the field to `SendOutcome` (`'input_required'` wins over a text-classified `'completed'`). Nothing else in the frozen A1 contract changes. Type: `AgentTurnState` in `src/types/index.ts`.

**Continuation.** ADK sends the follow-up with the input-required task's id; Hermes mints a new task per inbound message, so answering works regardless of Hermes' 300 s orphan watchdog (which marks a still-open input-required task "failed" for bookkeeping only).

**Persistence (history reload).** ADK persists only non-partial events. Hermes' single-shot `artifactUpdate` carried no `lastChunk`, so ADK marked every completed reply `partial=True` and never stored it — history reloads showed questions and failures but no finished answers. Fixed upstream 2026-11-01 (`protocol.artifact_update` → `"lastChunk": true`; live after the gateways restart). Verified on a disposable gateway running the fix: four turns → eight history entries, each completed reply stored exactly once (`partial=False`), no duplicates; the status-only event per turn has no parts and is skipped by rule 4.

## A2.7 — Caller identity and session ownership (added 2026-11-01)

**Why.** The Hermes web agents now treat Workbench assignments as operator instructions (they arrive under the authenticated A2A identity `adk`). That is only sound if the Workbench itself proves who sent them. Before this section the run and history routes accepted unauthenticated POSTs and trusted `body.user_id`.

**Rule.** Every `/api/agent/*` handler starts with `requireCaller(roles)` (`src/app/api/agent/_lib/auth.ts`):

| Step | Behavior |
|---|---|
| Identity | server Supabase client from the request cookies → `auth.getUser()` (validated against Supabase Auth; never `getSession()`). No user or an auth error → **401** `Not signed in`, zero upstream calls. |
| Role | `user_roles.role` must be in the page's allow-list: run/history = member, admin, superadmin (same as `(cyberize)/layout.tsx`); instructions GET/PUT = admin, superadmin (same as `mission-control/layout.tsx`). Otherwise **403**. |
| Claimed user | `body.user_id` may be absent or equal to the verified id; anything else → **403** `user_id does not match the signed-in user`, zero upstream calls. |
| Session id | must match `^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$` → else **400**. |
| Upstream | ADK create/run/history always use the verified id. |

**Ownership.** ADK keys sessions by `(app_name, user_id, session_id)`. With the user id derived server-side, a caller can only address sessions stored under their own id: another user's session id is "not found" for history (502, no data) and, for run, the retry-once rule creates a fresh empty session under the caller (no read, no append to the other user's events, and no shared Hermes context, because the A2A context id lives in the session's events).

**Out of scope, recorded.** ADK `api_server` itself has no auth and relies on binding to 127.0.0.1 (true for the running process); `start_server.sh` passes `--host=0.0.0.0`, which would bypass this section — do not use it on a shared network. Supabase `chat_sessions` (the session index) returned PGRST205 "table not found" to an anonymous probe on 2026-11-01; the index degrades non-blocking per BIM-004.

**Version A2 1.0-FINAL** · 2026-07-18 · applies atop A1 (BIM001 folder) — A1 remains historical record.
