# V3 bounded QA repair and live-readiness handoff

Recorded 2026-12-02_13-06-55_BDT. Engineering self-check, not independent certification. Next reviewer: GLM, under Jarvis. Main-app live readiness remains **BLOCKED**, not accepted. No commit, push, deployment, backend rewrite, provisioning or modification of Tony’s browser data.

## Identity and scope
Checkout: /home/moose/NEXT.JS/stark-ai-workbench-nextjs-frontend-v3
Branch: main
Full baseline/current HEAD: ed0d2ea0ea8d73ece70b20e7b6d2c7deae87707b
Candidate: uncommitted working tree; no new candidate SHA. Existing V3 and independent QA records preserved. Read agent_docs/QA_V3_2026-12-02/REPORT.md and PLAN.md. Their internal attribution says Kimi; Director requested GLM's independent retest. Evidence is referenced by file, not an inferred certification.

This pass changes five product files and five test files, listed with hashes below. No UI redesign, routes, data schema, workforce identity or storage namespace changes. Earlier CLAUDE.md per-change approval/module workflow conflicts with the Director's explicit continuous bounded authorization; followed the Director's scope.

## Findings: reproduction → correction → evidence

| Finding | Reproduction before repair | Small correction and evidence |
|---|---|---|
| F1 | Actual chatService + project controller with controlled global fetch: network rejection after submission, 200 malformed JSON, structurally missing response, and unreadable 502 all resolved failed instead of uncertain. Four failing assertions preserved. | Add optional responseUncertain metadata to SendResult. Legacy sentinel text and failed/timed_out outcomes remain unchanged. V3 maps unconfirmed transport/parse results to uncertain, retains UUID and user message, blocks resend and permits history review. Readable route 500/502 failure, 504 timeout, input-required and completed responses retain existing outcomes. Browser and Node tests use real service/controller, not a mocked throwing sendMessage. |
| F2 | Rendered settings saved trimmed database name but left padded visible draft and dirty state; corrected test harness reproduced the exact stale input. | On successful store update only, replace draft with parsed normalized data. Copy immediately uses the saved selected environment; persistence and clipboard verified. |
| F3 | Two concurrent real-service history calls produced two fetches. | Guard existing per-thread historyLoading state before incrementing version/dispatching. Success/error release loading; send still invalidates earlier history, disposal/account changes remain guarded. Later refresh works. Existing test expecting duplicate concurrent requests now tests dedup then valid sequential refresh; newer-send stale-history guard remains. |
| F4 | Failed list followed by successful subscription reload still displayed its alert. | Successful current/mounted/active reload clears error alongside replacing list. Component regression checks empty state returns after refresh. |
| F5 | Mock speech engine synchronous throw left handlers/global listener installed. | Detach failed utterance handlers, release only its owned listener, rethrow for existing UI error handling. No catch-path global cancel; a reentrant replacement owner remains active. Controlled engine tests; actual audible output unverified. |

F1 does not infer cancellation or non-execution from a connection error. No automatic send retry added. Browser timeout and HTTP504 retain their existing timed_out/review behavior. A route error with readable error text retains the explicit server outcome; an unusable response does not establish whether work ran. No transport timeout, request payload, endpoint, API, auth or backend service changes.

## Checks and baseline
Node v24.16.0; npm 11.13.0. Existing locked dependencies reused, no package/lockfile changes or installations this pass.
Working directory for every command: /home/moose/NEXT.JS/stark-ai-workbench-nextjs-frontend-v3

- Affected initial reproduction: 6 failed / 19 passed across real boundary + speech; four F1, one F3, one F5 failures. /tmp/stark-v3-repair-reproduce.log.
- Initial UI harness had missing jest-dom import and nonpersistent storage stub; retained its failures, repaired test setup, then reproduced F2/F4 on original source: 2 failures. /tmp/stark-v3-repair-ui-confirmed-reproduce.log. Original source copies only in /tmp; no Git reset.
- ./node_modules/.bin/jest --runInBand src/__tests__/workbench src/__tests__/utils/speech.test.ts src/__tests__/services/chatService.live.test.ts — 131/131 passed before adding one additional reentrant speech regression.
- ./node_modules/.bin/jest --runInBand --json --outputFile=/tmp/stark-v3-repair-jest.json — **404 passed / 37 failed / 441 total**, 38 passing / 10 failing suites. Exact 37 failure identities match independently tested HEAD baseline JSON in agent_docs/QA_V3_2026-12-02/evidence/stark-v3-qa-baseline-jest.json. Before repair QA candidate:390/37; now14 additional passing tests, zero new failures.
- NEXT_PUBLIC_CHAT_MODE=live npm run build -- --webpack — PASS with existing Supabase configuration, no fake endpoint or credential placeholders. /tmp/stark-v3-repair-build.log.
- ./node_modules/.bin/tsc --noEmit — PASS; /tmp/stark-v3-repair-types.log.
- Browser: Full initial run:44 passed /2 failed. The new network/parse browser tests wrongly expected automatic history recovery; actual UI correctly waited for Refresh history. Corrected those test interactions, without changing product code or weakening assertions. Affected retest:3/3 passed. All46 current cases have passed across full run + affected retest, not claimed as a single final full green run. Raw initial and retest logs retained. Actual dev root-to-sign-in separately verified in fresh Chrome; screenshot actual-dev-sign-in.png. Controlled recovery screenshots explicitly label mocked identity/HTTP and show preserved message, recovered owned history and continuing uncertainty review gate.
- git diff --check — PASS.

## Live configuration and actual served app
Normal URL http://localhost:3100/ → existing /auth → authenticated /chat library → /chat/[projectId]. Demo remains optional at /demo/workbench. Fresh real browser entry/auth checks do not prove successful authenticated login.

Initial effective configuration: NEXT_PUBLIC_CHAT_MODE absent; ADK_BUNDLE_URL_V1 absent; NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY present. Live mode is now enabled only in the launched processes/build environment. Effective running-server inspection: NEXT_PUBLIC_CHAT_MODE present and live enabled; ADK_BUNDLE_URL_V1 absent. No configuration values printed. .env.local byte-integrity verified unchanged.

Authorized project search covered effective environment, local env presence, manifest/config, recovery records and project docs. Found historical wrapper URLs for /run_agent and /get_history; these are not a verified current ADK api_server endpoint and were not reused. No ADK endpoint invented, no placeholder substituted, no secret store/cloud lookup or resource modification.

Exact remaining prerequisites:
1. Authorized current workforce ADK bundle configuration for ADK_BUNDLE_URL_V1 (Architect's manifest bundle v1). Provide a file/configuration location, not a secret in chat.
2. Tony's authorized sign-in interaction/session. Requested once via the asynchronous question; no credentials/session were supplied.

Therefore no real Architect prompt was sent, no real response obtained, and no authenticated upstream history-after-reload proof exists. Controlled results and demo screenshots are not substituted for that proof. Once configuration/session are available, restart the relevant dev server with the authorized endpoint and live mode, send one minimal benign Architect greeting (no edits/build/deploy/provision), reload and confirm the same owned conversation history. Never automatically resend an uncertain prompt.

Server command: NEXT_PUBLIC_CHAT_MODE=live npm run dev -- --webpack -p 3100
Actual checkout verified from /proc: /home/moose/NEXT.JS/stark-ai-workbench-nextjs-frontend-v3
Dev server PID125938, port3100, left running for Tony. Launch log /tmp/stark-v3-repair-dev.log.
QA production command: NEXT_PUBLIC_CHAT_MODE=live npm run start -- -p 3101; server PID125900; stopped after browser checks. Live mode is launch-scoped: future launches must explicitly retain it; .env.local was not edited.

## Boundary review
Only authorized protected-file exception: src/services/chatService.ts (additive metadata + equivalent explicit route failure return). Other seven protected files match HEAD byte-for-byte: run/history routes, adk/auth/longWaitFetch, manifest loader and JSON. Supabase auth utilities, proxy, backend and runtime provider identity unchanged this pass. Legacy consumers continue to receive existing sentinel/outcome semantics. No dependency changes. User data/storage not cleared.

## Independent retest
Read this report plus RECOVERY.md, the five product changes, transportBoundary.test.ts, qaRepairsUi.test.tsx, updated projectOwnership/speech tests and e2e/workbench-qa-repairs.spec.ts. Repeat affected Jest, full Jest baseline identity comparison, tsc, build and real Chrome browser suite. Browser command:
WORKBENCH_TEST_URL=http://localhost:3101 WORKBENCH_AUTH_SMOKE=1 ./node_modules/.bin/playwright test

Evidence: /tmp/stark-v3-repair-*.log, /tmp/stark-v3-repair-jest.json, /tmp/stark-v3-repair-screenshots/, /tmp/stark-v3-repair-source-sha256.txt. ZIP contains timestamped handoff, changed files, hashes, logs, screenshots and preserved failed attempts. This is engineering evidence for GLM's retest, not self-certification.

## This repair's source hashes
```text
f87ef3a89f1ba681d27b63912701810812e24f6f69267fa3fce2c8ea0dfacafd  src/services/chatService.ts
bfd69f4982a01badf85091378ff45fae99a24f9f272d55e275f5f955a77d083f  src/services/workbench/projectChat.ts
2012f9fc7d283a70ccefa865942f1b49cfff1bd4e6b0184020008624786a1814  src/components/workbench/EnvironmentSettings.tsx
897de35016a802d988fe19f033c7644412677b3ae3defe288b190cf2870d1349  src/components/workbench/ProjectFiles.tsx
1696b367c29e604c2d8229ea67ee54b7586a8934325e5585e6e1ab81bd66e58f  src/utils/speech.ts
d65bbdf12f7039d668727e55c3319b57341854fb19eb58287c3b3615b2b5b382  src/__tests__/workbench/transportBoundary.test.ts
20c0a40f069fd56e42df5283f1f055082b7ea88fdd1ebe229473d954e8c64291  src/__tests__/workbench/qaRepairsUi.test.tsx
6e627d1f2ce24684d58b39ed4a9fd75259b9848ed898c74e3af14bd58ce5a6ca  src/__tests__/workbench/projectOwnership.test.ts
17953571007a434965abec98bc89e1f9e486aa93722d9113f25ca45a6dc76a7f  src/__tests__/utils/speech.test.ts
cd59113f604e07a5dea7c31ea14ef9b2222573e46769d86b7fbb3b388238ee6d  e2e/workbench-qa-repairs.spec.ts
```

## Full current worktree inventory (includes prior V3 and independent QA work)
```text
 M next.config.js
 M src/__tests__/auth/LoginForm.test.tsx
 M src/__tests__/utils/speech.test.ts
 M src/app/(cyberize)/chat/ChatInput.tsx
 M src/app/(cyberize)/chat/MessageActions.tsx
 M src/app/(cyberize)/chat/MessageBubble.tsx
 D src/app/(cyberize)/chat/page.tsx
 M src/app/(public)/HomePageContent.tsx
 M src/app/(public)/page.tsx
 M src/components/auth/LoginForm.tsx
 M src/components/global/NavbarHome.tsx
 M src/components/layout/AdminSidebar.tsx
 M src/components/layout/CyberizeSidebar.tsx
 M src/components/layout/Sidebar.tsx
 M src/components/layout/SuperadminSidebar.tsx
 M src/proxy.ts
 M src/services/chatService.ts
 M src/store/useAuthStore.ts
 M src/utils/speech.ts
?? agent_docs/QA_V3_2026-12-02/CANDIDATE_SHA256.txt
?? agent_docs/QA_V3_2026-12-02/PLAN.md
?? agent_docs/QA_V3_2026-12-02/RECOVERY.md
?? agent_docs/QA_V3_2026-12-02/REPORT.md
?? agent_docs/QA_V3_2026-12-02/browser/legacy-isolation.spec.ts
?? agent_docs/QA_V3_2026-12-02/browser/playwright.qa.config.ts
?? agent_docs/QA_V3_2026-12-02/evidence/build-stderr.log
?? agent_docs/QA_V3_2026-12-02/evidence/playwright-full-initial-run.out
?? agent_docs/QA_V3_2026-12-02/evidence/stark-v3-qa-baseline-jest.json
?? agent_docs/QA_V3_2026-12-02/evidence/stark-v3-qa-candidate-jest.json
?? agent_docs/RESPONSES/response_2026-12-02_064218_qa-plan.md
?? agent_docs/RESPONSES/response_2026-12-02_065041_qa-final-report.md
?? agent_docs/V3/HANDOFF.md
?? agent_docs/V3/RECOVERY.md
?? config/model-preferences.json
?? e2e/auth-boundaries.spec.ts
?? e2e/support/live-harness/entry.tsx
?? e2e/support/live-harness/loader.cjs
?? e2e/support/live-harness/platform.tsx
?? e2e/support/liveHarness.ts
?? e2e/workbench-chat.spec.ts
?? e2e/workbench-entry.spec.ts
?? e2e/workbench-files-settings.spec.ts
?? e2e/workbench-live-scopes.spec.ts
?? e2e/workbench-qa-repairs.spec.ts
?? e2e/workbench-readability.spec.ts
?? e2e/workbench-workflow-code.spec.ts
?? e2e/workbench.spec.ts
?? playwright.config.ts
?? session_2026-12-02.md
?? src/__tests__/auth/v3Destinations.test.tsx
?? src/__tests__/workbench/accountHydration.test.tsx
?? src/__tests__/workbench/demoBoundary.test.ts
?? src/__tests__/workbench/environmentSettings.test.ts
?? src/__tests__/workbench/modelPreferences.test.ts
?? src/__tests__/workbench/projectOwnership.test.ts
?? src/__tests__/workbench/qaRepairsUi.test.tsx
?? src/__tests__/workbench/transportBoundary.test.ts
?? src/app/(workbench)/chat/[projectId]/page.tsx
?? src/app/(workbench)/chat/layout.tsx
?? src/app/(workbench)/chat/page.tsx
?? src/app/(workbench)/projects/[projectId]/page.tsx
?? src/app/(workbench)/projects/layout.tsx
?? src/app/(workbench)/projects/page.tsx
?? src/app/(workbench-demo)/demo/workbench/[[...project]]/page.tsx
?? src/app/(workbench-demo)/demo/workbench/layout.tsx
?? src/components/chat/useAutoGrowTextarea.ts
?? src/components/workbench/ComposerFiles.tsx
?? src/components/workbench/Conversation.tsx
?? src/components/workbench/EnvironmentSettings.tsx
?? src/components/workbench/Primitives.tsx
?? src/components/workbench/ProjectFiles.tsx
?? src/components/workbench/ProjectForm.tsx
?? src/components/workbench/ProjectLibrary.tsx
?? src/components/workbench/ProjectMessage.tsx
?? src/components/workbench/ProjectPanel.tsx
?? src/components/workbench/ProjectWorkspace.tsx
?? src/components/workbench/Records.tsx
?? src/components/workbench/SelectedAgentControls.tsx
?? src/components/workbench/WorkbenchProvider.tsx
?? src/components/workbench/WorkbenchSignOut.tsx
?? src/components/workbench/workbench.css
?? src/config/modelPreferences.ts
?? src/services/workbench/projectChat.ts
?? src/services/workbench/projectFiles.ts
?? src/services/workbench/projectStore.ts
?? src/types/workbench.ts
?? src/types/workbenchEnvironment.ts
```
