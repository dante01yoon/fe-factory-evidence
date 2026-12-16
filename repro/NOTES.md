# Issue 24962 — 2026-12-16

Tested frontend main 594259ba66b6e2f47ef1f754e7a4741e4d540f70 (1.62.3), real ComfyUI 0.48.0, Python 3.12.3, CPU, Debian 13.8, Chromium 153.0.8010.12 headless. Backend: --cpu --multi-user --listen 0.0.0.0 --front-end-root /frontend. Only setup ComfyUI_devtools (same frontend commit) and bundled extensions; no issue-specific packs installed.

Run from /workspace/frontend:

```sh
. /workspace/.swarmhost-env
REPRO_LABEL=main-2026-12-16 node_modules/.bin/tsx .repro/issue-24962/repro.ts
```

workflow.json is the author's supplied graph, retrieved unchanged from the previous evidence branch. Script reviewed before execution. It loads the graph and uses app.queuePrompt(0, 300) once per renderer, recording every POST /api/prompt. No real model required. Measurements are submission throughput, not generation speed or physical Run clicks. Screenshots show the local app only; inspected for personal data.

Classic: 300/300 HTTP 200, 18.8416 submissions/s. Nodes 2.0: 300/300 HTTP 200, 16.8099 submissions/s. No 1–2/s slowdown reproduced. Single sequential trials do not establish a renderer performance difference.

Verdict: needs-info. No established root cause or frontend regression. Normal submission entry point: src/scripts/app.ts:1956. Author's latest reply says slowdown returned without --listen and they will stop investigating. Actual Windows/Python 3.13.6/core 0.47.0/--use-ck-attention environment, enabled packs, graphics and exact connection address remain differences. Prior reported-version runs are recorded in earlier issue comments; this run tests current main only and makes no not-reproducible verdict.

Related earlier queue work: #13272/#13274 (merged queue-update waiting change), #23414 (merged queue-domain consolidation); #24789 (open queue-time value control redesign). No matching open PR targeting #24962 found. No change proposed.
