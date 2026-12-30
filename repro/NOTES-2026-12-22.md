# Issue 25658, 2026-12-22

Main tested: e5768392378c5e38c1e1ce24ff02125a7741343a, frontend 1.63.0. Backend 0.48.0, CPU/multi-user, Debian 13, Chromium 153.0.8010.12.
Pack: https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite at 4d907bee61e92c2e65af3bd6383a4e4d356126d1, verified against ComfyUI-Manager's list and loaded successfully through the authorized container helper.

Rerun from /workspace/frontend on main:
`. /workspace/.swarmhost-env`
`node_modules/.bin/tsx .repro/issue-25658/repro.ts`

Four generated PNGs, one frame/batch, ImageScale -> VideoCombine, real backend requeues. No RelayVSR model inference. All four passes succeed. Animation-frame samples grouped by number of execution_start events: pass windows 1..4 have 11/13, 0/19, 0/21, 0/75 non-null runningNodeId samples. Windows include time after completion; they are not bounded by active progress intervals. second-pass.png shows active processing with no highlight.

Root cause: src/stores/executionStore.ts:726-739 ownershipByWorkflowId drops jobs not in the initial queue snapshot when no per-tab instance/path mapping exists. VHS requeues directly with new job UUIDs, retaining graph identity but not creating the frontend mapping.

regression-test.diff applies two temporary tests to the existing ownership suite. Run `git apply .repro/issue-25658/regression-test.diff` then `pnpm test:unit src/stores/executionStore.workflowOwnership.test.ts`. On unchanged main, the second-pass highlight expectation fails (null instead of '1'), 27 tests pass. The test for rejecting another client's unmapped job with a locally unique matching graph ID passes.

candidate.diff is a temporary adaptation of the author's unique-open-graph fallback to current main's serializedGraphId helper. Apply it after regression-test.diff and rerun the same command. The second-pass test passes, but the other-client ownership test fails (true instead of false); 27 pass. This tests the ownership gate directly, not two real browser clients. Revert both patches after testing; neither was committed to the frontend.

Verdict build-blocked: the candidate passes the requeue case but changes routing of an unknown job from another client to a copied graph. Safe association with the originating tab remains unresolved. The author also identified the closed-source-tab case. No green suite, lint/build/fixed-browser gate or PR is claimed. The reported v1.61.8 -> v1.61.9 boundary was not independently bisected in this run. Proposed routing/document ADRs were read; no accepted product refusal is asserted. Related open PR #24309 explicitly leaves routing rules unchanged; it does not claim to fix requeues.
