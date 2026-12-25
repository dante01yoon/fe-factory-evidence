# Issue 24962 — 2026-12-25

Frontend 1.63.0 at origin/main `11e6fcdb0021fdcbcc298b8d9d58bb7954635f00`. ComfyUI 0.48.0 (CPU, multi-user), Debian 13 Linux, headless Chromium 153.0.8010.12. The factory's ComfyUI_devtools comes from the same frontend commit. ComfyUI's bundled websocket_image_save.py was present. No third-party packs installed.

Put repro.ts and workflow.json in .repro/issue-24962. From the frontend checkout, source /workspace/.swarmhost-env and run:
```sh
REPRO_LABEL=main-2026-12-25 node_modules/.bin/tsx .repro/issue-24962/repro.ts
```

The script loads the supplied 64×64 Empty Image → Save Image workflow and calls the normal queue path once with 300 jobs per renderer. Classic accepted 300/300 at 15.1/s (median request 33.7 ms, p95 66.9 ms). Nodes 2.0 accepted 300/300 at 23.3/s (median 23.9 ms, p95 41.7 ms). This measures submission in two sequential trials. The slowest request was 959 ms. The author's follow-up list shows 4–15 ms and 2.00–3.54 s total times for localhost prompt requests.

Root cause remains open. The frontend submit path is packages/api-client/src/ComfyApi.ts:1645, reached through src/scripts/app.ts:2053. The screenshot does not show the phase that accounts for the delay. Differences include Windows portable, ComfyUI 0.47.0, frontend 1.60.3, Python 3.13.6, --use-ck-attention, and the author's browser and pack setup.
