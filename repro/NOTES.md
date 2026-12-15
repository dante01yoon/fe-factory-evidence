# Issue 25014 follow-up, 2026-12-15

Main tested: d65c21807d4c5d5112d9896e037bdc8df40bc9ae, frontend 1.62.2.
Real ComfyUI 0.48.0, CPU, multi-user, http://localhost:8188/.
Chromium 153.0.8010.12, Debian 13 Linux, viewport 1440x1000.

Author's second attachment: https://github.com/user-attachments/files/36356395/Smz_error.1.json
Saved frontend 1.61.21; core node properties 0.49.0; smZNodes 1.3.1.
The author now says it was rebuilt using defaults, reports sampler substitution,
and confirms Windows 11/Microsoft Edge as well as Linux. The exact frontend
version of that latest Windows test is not provided. The original issue used
1.61.13 versus 1.60.3, core 0.47.0, Firefox on Mint.

Installed only with /workspace/.install-custom-node.sh; all four repositories
verified in ComfyUI-Manager's public custom-node-list.json:
- shiimizu/ComfyUI_smZNodes fa16c4dca9068706966728376e5d3ecad92f7a91
- rgthree/rgthree-comfy bc48c6aaeca87bedbc14245d89f9bc6be37a630e
- city96/ComfyUI-GGUF 6ea2651e7df66d7585f6ffee804b20e92fb38b8a
- pythongosssss/ComfyUI-Custom-Scripts 609f3afaa74b2f88ef9ce8d939626065e3247469
  FAILED IMPORT: PermissionError writing /ComfyUI/custom_nodes/ComfyUI-Custom-Scripts/pysssss.json.
The first three loaded without IMPORT FAILED; /object_info registers both smZ
types. Setup's ComfyUI_devtools is also present. Other 16 reported packs absent.
No models downloaded and no generation queued. No manual container edits.

Run from /workspace/frontend:
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-25014/repro.ts
REPRO_GPU_VARIANT=1 REPRO_LABEL=gpu-values node_modules/.bin/tsx .repro/issue-25014/repro.ts

main.json/main.png: unmodified second attachment. 17 nodes, 23 saved and 23
loaded links, zero missing/changed named connections, zero page errors.
Sampler nodes 6 and 17 save and load euler_ancestral_cfg_pp unchanged.
Raw target_slot indices change for six links as widget inputs are restored;
named endpoints are the comparison oracle, not raw slot indices.

gpu-values.json/gpu-values.png: explicitly synthetic variant of the same
workflow, setting sampler_name in both positional and named saved values to
dpmpp_2m_sde_gpu (node 6), dpmpp_3m_sde_gpu (node 17). Both values are offered
by the backend and load unchanged. Connections also unchanged. This is a
loading probe, not an original failing workflow and not a generation test.

Verdict: needs-info. Missing input is an original saved workflow that actually
contains the intended GPU sampler value, the affected node id and exact
frontend version when it changes. No root cause or responsible source line is
established for the new sampler substitution or earlier wire report.
The original dialog-centering PR #25315 is merged (a2eeb50df6a168ad9c051231a08c321ebccb2afb);
it does not establish a fix for sampler substitution. Remaining CSS symptoms
are not rejudged by this run. No build verdict and no production diff.

Unmatched environments: Windows 11/Edge, Mint/Firefox/ROCm, core 0.49.0,
other 16 packs, pysssss failed import, real models/generation. This is not
proof of not-reproducible or not-frontend. No old-release conclusion made.
Screenshots inspected: local app only, no tokens, emails or personal data.
Scripts, JSON and workflow inspected for credentials and personal data.

Latest author reply: issue #25014, final author comment at 2026-12-15T05:06:11Z; says the original file will be attached when available. No new file or exact affected frontend version supplied.

This run: smZ initially failed to import for missing lark; after subsequent allowed helper installs/restarts its built-in dependency setup completed and both smZ types registered. Final startup showed no smZ IMPORT FAILED. pysssss still failed as above. No manual container edits or install.py executed.
