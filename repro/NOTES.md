# Issue 25014 — 2026-12-14 follow-up

Verdict: needs-info for the newly clarified smZNodes disconnected/wrongly connected wires. No workflow JSON or smZ version supplied; no assertion that this symptom failed to reproduce or is outside the frontend. No code changes.

Tested origin/main 04b39c753984b4a5a6180eec68d6036f2199e929, frontend 1.62.2, real ComfyUI 0.48.0 CPU/multi-user, Debian 13, Chromium 153.0.8010.12, viewport 1440x1000. Author uses frontend 1.61.13 / 1.60.3, core 0.47.0, Linux Mint 22.3, Firefox, ROCm. Other 17 packs, author workflow/models, Firefox and GPU not tested.

Registry eligibility checked against ComfyUI-Manager custom-node-list.json. Installed only via /workspace/.install-custom-node.sh:
- https://github.com/rgthree/rgthree-comfy bc48c6aaeca87bedbc14245d89f9bc6be37a630e
- https://github.com/pythongosssss/ComfyUI-Custom-Scripts 609f3afaa74b2f88ef9ce8d939626065e3247469
- https://github.com/shiimizu/ComfyUI_smZNodes fa16c4dca9068706966728376e5d3ecad92f7a91 (same as preceding triage; author's version unknown)
- setup's ComfyUI_devtools also present.
All three imported on final startup, smZ CLIPTextEncode and smZ Settings in object_info; custom scripts and rgthree in extensions. No model downloads or install.py executed. Initial custom-scripts directory permissions failed; removed using helper and reinstalled with umask 000; fresh startup imported it. Stale installer log tails still show prior import failures.

Rerun from /workspace/frontend:
. /workspace/.swarmhost-env
FRONTEND_COMMIT=$(git rev-parse HEAD) REPRO_LABEL=main-2026-12-14 node_modules/.bin/tsx .repro/issue-25014/probe.ts
FRONTEND_COMMIT=$(git rev-parse HEAD) REPRO_LABEL=main-2026-12-14 node_modules/.bin/tsx .repro/issue-25014/feed.ts

probe.ts opens actual pack dialogs/settings. Measurements: rgthree 800x924 at (320,38), footer inside 1440x1000 viewport; pysssss words 1068x800 at (186,100); crowded settings row width 379. PR25315 merged as a2eeb50df6a168ad9c051231a08c321ebccb2afb and is included in main; centering fixed, not every issue symptom. Historical root cause: Tailwind Preflight margin reset; packages/design-system/src/css/theme.css native dialog auto margin restored. No root cause established for the smZ connection symptom because saved graph data is missing. Settings crowding persists; not diagnosed in this reply-focused run. feed.ts queues a synthetic solid-color 64x64 image only.

Author conversation: Dec14 08:32:37Z clarifies disconnected/wrongly connected wires; 08:32:57Z repeats earlier zoomed-out screenshot. No JSON, commit or specific affected connection supplied. Body API prompt is core-only and cannot establish smZ saved link state. Earlier screenshots retained in GitHub; private feed images not requested.

Feed measurement: one loaded 64x64 image in a 1440x126 panel. Toolbar 192x36. Screenshot shows an unrelated “3 issues found” toast from core-only API prompt loading; no conclusion about smZ connections is inferred from this synthetic graph.
