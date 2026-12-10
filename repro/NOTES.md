# Issue 24962 queue submission reproduction

Frontend main: a5c23f467196f89d5beb293234ede3d7f5ea637f, 1.62.1.
Author release: v1.60.3, 725f5df04c4ae65c08dcb419f658577e6baccce6.
Backend: ComfyUI 0.42.1 CPU, multi-user Docker. Browser: Chromium 153.0.8010.12 on Debian 13 Linux.

Run from frontend repository root with its dependencies and installed Playwright Chromium:

```sh
. /workspace/.swarmhost-env
FRONTEND_COMMIT=$(git rev-parse HEAD) REPRO_LABEL=main node_modules/.bin/tsx .repro/issue-24962/probe.ts
```

Serve the chosen production frontend at localhost:8188 on a real ComfyUI backend first. Copy this directory into `.repro/issue-24962/` if restoring evidence. Script creates/reuses a local test user, loads EmptyImage 64x64 -> SaveImage, then submits three batches of 20. It saves small black images locally in the backend; no models or paid APIs are used.

main.json: no third-party custom packs; ComfyUI_devtools test pack present.
v1.60.3.json: ComfyUI_devtools plus ComfyUI-Custom-Scripts at 609f3afaa74b2f88ef9ce8d939626065e3247469 and rgthree-comfy at bc48c6aaeca87bedbc14245d89f9bc6be37a630e (installed for separate layout triage). These are not a controlled performance comparison between frontend versions.

Main: 13.36, 32.16, 29.90 submissions/s; v1.60.3: 13.60, 23.31, 21.07 submissions/s. Every POST /api/prompt returned 200 (60 per build). Does not reproduce reported 1-2/s for this workload. No root cause established. Relevant submission path: src/platform/queue/submission/queueSubmission.ts:515 on main; app.queuePrompt exercises its real submission loop.

Unremoved differences: reporter uses Windows, backend 0.47.0, unknown hardware, workload, custom packs, browser version, and queue method. This tests app.queuePrompt(0,20), not repeated physical clicks. Need workflow, pack isolation, submission method and request timing to compare.
