# Issue 25658, 2026-12-30

- Baseline frontend 1.63.0 at 498488625890f5ca49d122d58970c31519ca53e0. PR #26191 frontend 1.63.0 at 09044291cd51178992a09c24562bd49d12710fb1.
- ComfyUI 0.48.0, CPU/multi-user, Debian 13, headless Chromium 153.0.8010.12. The factory's bundled development tools were present. VideoHelperSuite was the sole third-party pack.
- VideoHelperSuite https://github.com/Kosinkadink/ComfyUI-VideoHelperSuite at 4d907bee61e92c2e65af3bd6383a4e4d356126d1. Verify `GET /object_info/VHS_BatchManager` includes the node before running the script.
- Copy `repro.ts` into `/workspace/frontend/.repro/issue-25658/`, source `/workspace/.swarmhost-env` and run `node_modules/.bin/tsx .repro/issue-25658/repro.ts` from `/workspace/frontend` with the desired frontend build serving at localhost:8188. The script writes `main-measurements.json`, `second-pass.png` and `main.png` beside itself on either build. Saved measurements use separate names per build.

The script uploads four generated PNGs, creates a workflow with Meta Batch Manager at one frame per batch, resizes using ImageScale and queues Video Combine once. The backend requeues the remaining three batches. Both builds completed all four batches. The test exercises backend requeue using generated inputs on the CPU. The RelayVSR workflow, historical frontend boundary and multiple active client sessions were outside this test.

Animation-frame samples with a running node ID per pass were 16/18, 0/40, 0/39 and 0/111 on main. They were 12/14, 32/33, 25/27 and 54/109 on PR #26191. Counts group frames by the number of execution starts observed. The last group includes post-completion frames.

In `src/stores/executionStore.ts:784` on main, `ownershipByWorkflowId` skips jobs absent from the initial queue snapshot when instance or path ownership is unknown. PR #26191 stamps the originating workflow instance and maps the requeued job on execution events. The reproduction supports `review-existing`.
