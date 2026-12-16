# Issue 25658 reproduction

Tested frontend origin/main 2d87c3767cd6dd308e3e5b91ab704cb76f2828a3, package 1.62.3; backend ComfyUI 0.48.0, CPU, Linux; Playwright Chromium 153.0.8010.12. Backend has the bundled devtools and VideoHelperSuite, no other additional packs.

Installed with the approved helper:
`bash /workspace/.install-custom-node.sh https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite 4d907bee61e92c2e65af3bd6383a4e4d356126d1`
The repository is listed in ComfyUI-Manager's custom-node-list.json; this is the exact commit in the author's attached workflow. Backend logs show a successful import and /object_info exposes VHS_BatchManager, VHS_LoadImagesPath and VHS_VideoCombine.

Rerun in /workspace/frontend:
`. /workspace/.swarmhost-env`
`node_modules/.bin/tsx .repro/issue-25658/repro.ts`
The four generated PNGs embedded in the script are uploaded through the backend. The script creates a reusable anonymous test user, configures multi-user storage before loading the app, and registers listeners to the real backend events. No websocket frames are synthesized. The __name init script supports tsx's named-function transform inside page.evaluate.

Reduced workflow: VHS_BatchManager (1 frame per batch) -> VHS_LoadImagesPath (four generated 64x64 PNGs) -> ImageScale (2048x2048, lanczos) -> VHS_VideoCombine (video/h264-mp4), also connecting the manager to the combine node. The resize makes each CPU pass long enough to observe across animation frames. Four passes complete successfully. The original RelayVSR model workflow and author's video were not executed; no models were downloaded.

main-measurements.json records all execution_start, progress_state, executing and terminal events, plus runningNodeId sampled at requestAnimationFrame. The final saved run had 29/31 samples with running-node IDs after the first execution_start and 0/23, 0/38, 0/120 after the later starts. Each window ends at the next execution_start, or at capture end for the last window, and includes any idle time after completion. These are start-count windows, not samples bounded by running passes. Event listener snapshots of runningNodeId were deliberately excluded because progress updates are coalesced until an animation frame; use the samples for the display measurement. second-pass.png captures an active job without a highlighted node; main.png is the completed workflow. Both were visually checked for personal data.

Root cause: src/stores/executionStore.ts:646-658, ownershipByWorkflowId, rejects a job created after the page's initial queue snapshot unless there is a tab-instance/session-path mapping. VideoHelperSuite videohelpersuite/utils.py:168-192 requeues directly in the backend under a new UUID, retaining extra_data. Requeued frames carry the same workflow_id but have no new frontend job-to-tab mapping. showActiveJobProgress/applyProgressState consequently keep the visible running-node state empty.

Proposed verdict: build-blocked. No production fix was made. Removing the predatesLoad check would accept a copied graph's UUID as tab ownership; open tabs can share that UUID. The proposed EXECUTION-ROUTING-0049 ADR and proposed GRAPH-DOCUMENT-0026 address this identity boundary. A safe fix needs an unambiguous way to associate the new backend job with its originating tab, rather than assuming a matching graph UUID proves ownership. Related open PR 24309 refactors explicit job targets but explicitly leaves focus/fallback rules unchanged. PR 25285 addresses jobs that already exist at reload, not later requeues. Neither claims to fix this report; neither branch was run.

regression-test.diff adds a unit test through the real execution store's public job registration and API event path. Apply with git apply, run `pnpm test:unit src/stores/executionStore.workflowOwnership.test.ts`, then reverse the patch to clean up. red.log: 25 existing tests pass, the added test fails with expected executingNodeId '1', received null for the second job. No green result or fix is claimed. The test patch is evidence only; no production or permanent test files remain changed.

Open gaps: safe ownership routing for backend-created jobs; no green test or rebuilt fixed reproduction. The factory gate does not pass. No regression version or fixing commit was identified, so the claimed 1.61.8 -> 1.61.9 boundary is not asserted as verified.
