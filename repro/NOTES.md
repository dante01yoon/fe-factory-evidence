# Issue 24962: large-batch submission follow-up, 2026-12-13

Verdict candidate: needs-info. The author answered that one Run click submits several hundred items and disabling Nodes 2.0 restores 80–100 submissions/s. The actual slow graph, required packs and request timeline are still missing.

Tested frontend main ee815f24ec63a1d1d597bf3c50d0815e54bf39a1, package 1.62.1, real ComfyUI 0.48.0 CPU/multi-user backend, Debian 13, headless Chromium 153.0.8010.12, 1440x1000. Main-classic and main-vue are this run's measurements. main.json and v1.60.3.json are historical evidence from the earlier 20-item run, not rerun this time.

Three sequential app.queuePrompt(0,300) batches per renderer using core EmptyImage64x64 -> SaveImage, no models. This exercises the normal batch-submission path rather than the physical Run button. Screenshot confirms classic versus Vue rendering. All 900 requests per renderer returned 200. Classic 17.5,14.9,19.1/s; Vue15.4,15.5,13.8/s. Request start offsets and durations saved in JSON. No validated root cause or candidate patch. Profiling would need to distinguish prompt-building/widget work from HTTP request duration (src/platform/queue/submission/queueSubmission.ts:492,505,594).

Active extension packs: rgthree-comfy https://github.com/rgthree/rgthree-comfy @ bc48c6aaeca87bedbc14245d89f9bc6be37a630e; ComfyUI_devtools from this frontend checkout. ComfyUI-Custom-Scripts https://github.com/pythongosssss/ComfyUI-Custom-Scripts @609f3afaa74b2f88ef9ce8d939626065e3247469 was installed but failed import and supplied no active scripts during these saved queue runs. The pysssss import was repaired and smZNodes installed later for issue25014, so rerunning now has a different pack set. This is not a controlled comparison with the author's Windows/core0.47.0 hardware, workflow, packs or graphics environment. Initial overlapping attempts interrupted by a pack restart were discarded; only completed saved JSON runs count. A clipboard control briefly ran in a separate browser during the saved Vue run, so these are broad reproduction measurements, not isolated benchmarks.

Rerun from /workspace/frontend with localhost8188 serving the desired production build:

```sh
. /workspace/.swarmhost-env
FRONTEND_COMMIT=$(git rev-parse HEAD) VUE_NODES=false REPRO_LABEL=main-classic node_modules/.bin/tsx .repro/issue-24962/probe.ts
FRONTEND_COMMIT=$(git rev-parse HEAD) VUE_NODES=true REPRO_LABEL=main-vue node_modules/.bin/tsx .repro/issue-24962/probe.ts
```

No frontend source changes, tests or PR proposed. No not-reproducible verdict: the reported workflow and Windows setup remain unavailable. Prior marker's release1.60.3 evidence was only20-item batches and is not used to rule out the new input.
