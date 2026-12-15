# Issue 24962 — 2026-12-15

Verdict: needs-info. The author's Dec 15 reply says removing --listen eliminates the slowdown. Earlier replies establish one Run click with several hundred items and Nodes 2.0 involvement. The actual workflow, pack versions, and browser URL before/after remain missing.

Frontend served in all three cases: origin/main c4e9bfd60010be7dcecfd7072fb525865d6818de, 1.62.2. Backend: ComfyUI 0.48.0 CPU, multi-user. Chromium 153.0.8010.12, Debian 13 Linux. No issue-specific custom packs; only the setup's ComfyUI_devtools helper from the frontend checkout and bundled backend extensions. No models.

Command from /workspace/frontend (source /workspace/.swarmhost-env first):

    FRONTEND_COMMIT=c4e9bfd60010be7dcecfd7072fb525865d6818de LISTEN_MODE=0.0.0.0 REPRO_LABEL=main-listen-vue VUE_NODES=true node_modules/.bin/tsx .repro/issue-24962/probe.ts

Set VUE_NODES=false for classic. Script calls app.queuePrompt(0,300) three times on EmptyImage(64x64) -> SaveImage. Captures every prompt POST's start, duration and status. It measures submission, not image-generation throughput or physical button clicks.

The normal setup backend uses Docker bridge networking and --listen 0.0.0.0 at localhost:8188. For the no-listen comparison a temporary container used the same image comfyui-ci-container-local:0.0.29 and the same readonly frontend/devtools mounts, --network host, and command:

    python3 main.py --cpu --multi-user --port 8189 --front-end-root /frontend

Then run with BASE_URL=http://localhost:8189 LISTEN_MODE=absent REPRO_LABEL=main-loopback-vue VUE_NODES=true. The temporary container was removed after measurement. This changes Docker networking, port and backend user/history state; it is not an isolated test of the flag. Starting the second backend overlapped the listening Nodes 2.0 trials and adds CPU contention, so rate differences cannot establish a renderer or listen-flag regression.

Classic with listen: 21.1,19.5,14.9 submissions/s. Nodes 2.0 with listen: 16.1,9.5,11.4/s. Nodes 2.0 without listen: 19.7,17.9,17.4/s. Every case sent 900 requests, all HTTP 200. Reported 1-2/s not reproduced. Median/p95 request durations: 19.2/43.7ms, 37.1/85.8ms, 16.2/37.6ms respectively. Raw timestamps in JSON.

Author differences: Windows, actual workflow, packs and GPU, core 0.47.0 versus 0.48.0 here, frontend 1.60.3 versus 1.62.2, and possibly LAN/proxy versus localhost. Prior evidence on this branch tested 1.60.3; this run follows the new reply on main only and does not claim not-reproducible.

No root cause established, so no source file/line can responsibly be named. No candidate patch or frontend diff. Earlier queue-refresh fix #13274 and related #13272 do not establish this mechanism. Ask for minimal slow workflow plus browser address and exact startup commands before/after flag removal.
