# Issue 23059 — slowdown after a workflow finishes

Issue: https://github.com/Comfy-Org/ComfyUI_frontend/issues/23059

The author reports frontend 1.58.5, Chromium/Helium 157.0.8103.38 on Windows build 10.0.26300, RTX 3090, hardware acceleration, 3440x1440 at 144 Hz, both node renderers. The body describes DevTools invalidation/selector measurements but attaches neither a workflow nor exported trace. There are no comments.

Tested current origin/main e773d3d945ecfe728d248a11c3ac4776009af979, frontend 1.62.2, ComfyUI backend 0.48.0 CPU. Linux 6.1 x86_64, headless Chromium 153.0.8010.12, SwiftShader software renderer, viewport 1440x1000, DPR 1. Setup's ComfyUI_devtools fixture is present from the frontend checkout; no other node pack was installed. The backend container has no .git directory, so a backend commit cannot be recovered independently of its reported version.

Run sequentially from /workspace/frontend:

    . /workspace/.swarmhost-env
    node_modules/.bin/tsx .repro/issue-23059/repro.ts
    RENDERER=classic node_modules/.bin/tsx .repro/issue-23059/repro.ts

The script creates/reuses a synthetic backend user and loads a fresh browser context. The generated graph is core EmptyImage -> PreviewImage plus 100 disconnected PrimitiveStringMultiline nodes. EmptyImage uses a different color each run to avoid a cached execution. It queues through window.app.queuePrompt, requires a successful real backend history entry, records 90 rAF intervals per idle/zoom window, two zoom warmups and two observations before and after completion, and a 100 ms blocking positive control. It also checks actual pan offsets before and after and records min/max zoom scale to verify that wheel events are applied. Classic and Vue runs use separate browser contexts and the same script; data filenames identify the arm. Raw intervals, DOM element counts, identity and selectors are saved in measurements-*.json. workflow-*.json contains the generated graph and main-*.png shows the local app after testing.

This is a controlled replacement for the missing original workflow. It does not reproduce a long GPU/model workflow or the author's Windows/display/browser environment. No conclusion that the original bug is fixed is supported. The positive control confirms the rAF collection can detect a 100 ms block; the initial idle-before window may include startup work and is not a steady-state benchmark.

Related merged PR #23424, commit 2144d8c6358ee5167bbb11226967658fac12c2ea, specifically rewrites nested :has() descendant selectors and document-root :has() selectors. PR #23693 adds a warning for document-root :has() selectors from loaded stylesheets. Current source uses the flat selector forms. These are public leads, not an independently measured historical fix of this user's case. No older release was tested and no already-fixed or not-reproducible verdict or closure is claimed.

Suspected subsystem from the report: styles formerly emitted by group-has-* variants and root rules in src/components/sidebar/SideToolbar.vue (now rewritten by #23424). Style invalidation must be confirmed with an exported trace from a workflow that still exhibits the slowdown on a current build before selecting a focused change.

An initial run was aborted because it overlapped another issue's performance experiment; it is rejected and was not retained as final evidence. Final renderer runs are sequential.

Final measured results (all times ms, two zoom observations per state):

| Renderer | Before p50 / p95 | After p50 / p95 |
| --- | --- | --- |
| Vue | 33.3 / 50.0; 33.3 / 50.0 | 33.3 / 33.4; 33.3 / 50.0 |
| Classic | 33.4 / 50.1; 33.4 / 50.0 | 33.4 / 50.1; 33.4 / 50.1 |

Both jobs completed successfully with output node 2. Vue DOM count was 6,037 in the measured zoom windows; classic was 881. Zoom scale ranged 0.1372–10 in every measured zoom window. Actual pan offset changed before and after execution in both renderers. The positive-control maximum interval was about 100 ms in both arms. No sustained ~143 ms/frame (7 fps) post-run state was observed in this replacement workflow. This is needs-info due to missing exact workload and unavailable Windows/RTX/display conditions, not a not-reproducible verdict.

One initial classic process ended with status 143 before saving measurements. It was retried once successfully with the same command; no conclusion is drawn from that incomplete run.

Setup fixture tools/devtools tree: 88d9ea472fadcaeaf44e67828616e3597af09b4e in tested frontend commit.
