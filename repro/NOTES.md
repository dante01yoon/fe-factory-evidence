# Issue 25014 follow-up, 2026-12-15

Verdict: needs-info. This run addresses the author's newly supplied Smz_error.json, not all earlier CSS symptoms. No frontend change or PR.

Tested origin/main e773d3d945ecfe728d248a11c3ac4776009af979, frontend 1.62.2; real ComfyUI 0.48.0 CPU/multi-user; Debian 13, Chromium 153.0.8010.12, 1440x1000.

Author's new workflow: https://github.com/user-attachments/files/36354670/Smz_error.json (comment 2026-12-15T00:57:03Z). Saved frontendVersion 1.61.21; core nodes record 0.49.0; smZ nodes record comfyui_smznodes 1.3.1. Original issue environment: frontend 1.61.13 versus 1.60.3, core 0.47.0, Linux Mint/Firefox/ROCm. Those environments, models and other 17 packs were not tested; no execution of the generation workflow.

Packs installed via approved helper after checking ComfyUI-Manager custom-node-list.json:
- https://github.com/shiimizu/ComfyUI_smZNodes fa16c4dca9068706966728376e5d3ecad92f7a91, pyproject version 1.3.1
- https://github.com/rgthree/rgthree-comfy bc48c6aaeca87bedbc14245d89f9bc6be37a630e
- https://github.com/pythongosssss/ComfyUI-Custom-Scripts 609f3afaa74b2f88ef9ce8d939626065e3247469
- setup's ComfyUI_devtools present
Initial smZ import failed for missing lark. On a subsequent helper restart the pack's import code automatically installed compel/lark; no pack install.py was invoked. Final startup imports all three packs and object_info registers smZ CLIPTextEncode and smZ Settings. Helpers' log tails include stale failures. No models downloaded. Custom-Scripts installed with umask 000.

Rerun:
. /workspace/.swarmhost-env
cd /workspace/frontend
node_modules/.bin/tsx .repro/issue-25014/repro.ts

Script creates/reuses a local synthetic user, loads the supplied workflow via app.loadGraphData, and compares every saved link's id, endpoints, slots and type with the loaded graph (numeric/string node IDs normalized). No backend responses or node definitions mocked. 17 nodes, 17 saved/loaded links, zero changed/missing/added links, zero page errors. Both sampler nodes 6 and 17 already have null positive, negative and latent_image inputs in workflow.json. CLIPTextEncode nodes 3 and 4 already have null output link lists. Thus the supplied file cannot establish what connection was lost before it was saved. It does not establish absence of a frontend regression.

No root cause identified for smZ wires; no source location can be supported. Earlier native-dialog positioning fix #25315 merged as a2eeb50df6a168ad9c051231a08c321ebccb2afb; it does not establish a fix for the smZ symptom. Public smZ PR/issue searches found no targeted connection fix. Remaining CSS issues are outside this reply's measurement.

Question: identify one intended source/output -> target/input connection and provide a pre-corruption save if available. Version questions are not repeated because the workflow supplied them.

Screenshot main.png contains only the local app and synthetic user session; no email, tokens or personal data. main.json includes graph metadata from the public attachment. No secret-bearing author comment or signed image URL copied.
