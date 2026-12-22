# Issue 25014 follow-up, 2026-12-22

Verdict: needs-info. No root cause or source line established.
Main tested: 1fe4cba629457d0f241c8d3120a12a108f786d52 (1.63.0).
Backend: ComfyUI 0.48.0, CPU, multi-user. Chromium 153.0.8010.12,
Debian 13 Linux, 1440x1000. No model download or generation.

Input: unmodified 3m_SDE_GPU_Error.json from the author's 2026-12-16 comment,
https://github.com/user-attachments/files/36464729/3m_SDE_GPU_Error.json
The 2026-12-17 answer identifies dpmpp_3m_sde, distinct from the earlier
sde_gpu variants, but pastes an API prompt containing literal Array(2)
placeholders. It is not valid JSON, contains no saved UI widgets/positions,
and cannot be loaded as supplied. Do not treat it as an original pre-failure save.

Verified public repositories in ComfyUI-Manager custom-node-list.json:
- shiimizu/ComfyUI_smZNodes fa16c4dca9068706966728376e5d3ecad92f7a91
- rgthree/rgthree-comfy bc48c6aaeca87bedbc14245d89f9bc6be37a630e
- pythongosssss/ComfyUI-Custom-Scripts 609f3afaa74b2f88ef9ce8d939626065e3247469
Installed only through /workspace/.install-custom-node.sh into backend container.
smZ initially failed for missing lark, then loaded after subsequent startup.
Both smZ node types were in /object_info; rgthree loaded. Custom-Scripts failed
with PermissionError writing pysssss.json. Other 17 reported packs absent.
Setup ComfyUI_devtools and core websocket-image helper were present.

Rerun from /workspace/frontend after the above pack installations:
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-25014/repro.ts
node_modules/.bin/tsx .repro/issue-25014/roundtrip.ts

main.json: 18 nodes, 19 saved/loaded links, 0 changed named connections,
0 page errors, both saved and loaded samplers dpmpp_2m.
main-roundtrip.json: independently select dpmpp_3m_sde, dpmpp_3m_sde_gpu,
and dpmpp_2m_sde_gpu on both samplers in the earlier attachment, serialize
and reload through app.loadGraphData. All 6 values retained. These are synthetic
probes, not the author's missing original save or real OS selection recording.
Screenshots main.png and main-roundtrip.png collapse other nodes after measuring.
No frontend code diff. Earlier merged #25315 fixes dialog centering only.
No open PR located for this sampler substitution after searches for issue number,
sampler reset, and sampler_name. No not-reproducible/already-fixed claim.

Unmatched: Mint/Firefox/ROCm, Windows/Edge, core 0.49.0, other packs, models,
generation, and Custom-Scripts failed import. Need original valid workflow before
substitution or recording that locates when it changes. Screenshots, scripts,
measurements and workflow checked for tokens/email/personal data before upload.
