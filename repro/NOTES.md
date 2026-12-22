# Issue 24962 — 2026-12-22
Tested origin/main 557f47d1e865058e22a52065e538bfd0b4f8bfff, frontend 1.63.0, backend ComfyUI 0.48.0, Debian 13 Linux, headless Chromium 153.0.8010.12.
Only bundled extensions and the setup's ComfyUI_devtools from the same frontend commit; no issue-specific packs.
Rerun from frontend checkout: REPRO_LABEL=main-2026-12-22 node_modules/.bin/tsx .repro/issue-24962/repro.ts
Place repro.ts and workflow.json in .repro/issue-24962 first. Backend must be multi-user CPU on localhost:8188.
The author supplied this workflow previously: 64x64 Empty Image -> Save Image. Two 300-item normal queuePrompt batches, one per renderer, 600/600 HTTP 200. Classic 19.21/s, Vue 11.94/s. Median request duration 27.61ms / 42.11ms. Not generation throughput or physical clicks; sequential trials do not attribute causality.
No confirmed root cause. Author's Dec 17 screenshot shows several prompt requests with totals 2.05s, 1.34s, 710ms and 1.93s, but no Timing breakdown. Timing tab is needed to distinguish browser queueing/connection wait, server wait and download.
Differences: author's Windows portable, Python 3.13.6, core 0.47.0, frontend 1.60.3, --use-ck-attention, packs and graphics/network conditions. Earlier listen and renderer observations were withdrawn by the author. Older-release comparison is in the existing v1.60.3.json; this run is needs-info, not not-reproducible.
