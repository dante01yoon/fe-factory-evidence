# Issue 25014 follow-up — 2026-12-16

Tested frontend main b50632924a634fffd65cca271978a39ed33cd414 (1.62.3), real
ComfyUI 0.48.0 CPU multi-user, Chromium 153.0.8010.12, Debian 13 Linux,
1440x1000. No generation or model download.

Input: original, unmodified public author attachment in the 2026-12-16 reply:
https://github.com/user-attachments/files/36464729/3m_SDE_GPU_Error.json
Saved frontendVersion 1.61.21, core node versions 0.49.0, smZNodes 1.3.1.
Both positional widgets_values and widgets_values_named save dpmpp_2m in
KSampler nodes 6 and 17. The attachment contains no intended sde_gpu value.

Installations (repositories verified in ComfyUI-Manager custom-node-list.json):
- shiimizu/ComfyUI_smZNodes fa16c4dca9068706966728376e5d3ecad92f7a91
- rgthree/rgthree-comfy bc48c6aaeca87bedbc14245d89f9bc6be37a630e
- pythongosssss/ComfyUI-Custom-Scripts 609f3afaa74b2f88ef9ce8d939626065e3247469
All installed only through /workspace/.install-custom-node.sh. smZ initially
failed for missing lark, but registered both smZ types after subsequent backend
startup and its import-time dependency setup. No install.py invoked manually.
Final docker logs show smZ and rgthree loaded. Custom-Scripts failed to write
pysssss.json (PermissionError). Setup's ComfyUI_devtools is present. Other 17
packs in the original report were not installed. This run addresses the new
sampler attachment only, not the previously investigated CSS symptoms.

Rerun:
. /workspace/.swarmhost-env
cd /workspace/frontend
node_modules/.bin/tsx .repro/issue-25014/repro.ts

main.json: 18 nodes; 19 saved links, 19 loaded links; 0 missing/changed named
connections and 0 new/changed named connections; 0 page errors. Nodes 6 and 17
load sampler_name=dpmpp_2m unchanged. Raw slot indices may change as widgets
are restored; comparison uses named endpoints. Screenshot collapses all nodes
except the samplers after measurements, then pans for readability. Input data
is unmodified. Missing model warnings are expected; execution was not tested.

Verdict: needs-info. The new attachment answers our request for a workflow,
but it already saves the replacement value. No sampler substitution or root
cause/source line is established. Need either an original pre-failure save
with the intended sde_gpu value or a recording of selecting it, saving, and
reopening, with the exact affected frontend version visible.
No old-release assertion; no not-reproducible or not-frontend verdict.

Unmatched: Windows/Edge, Mint/Firefox/ROCm, core 0.49.0, other 17 packs,
Custom-Scripts failed import, models and generation. PR 25315 is merged and
addresses dialog centering only. No open PR found targeting sampler substitution
through searches for 25014, sampler sde, sampler_name; open widget PRs found
are listed in the full triage report. No frontend source diff or build verdict.
Screenshot inspected: local app only; no tokens, email or personal data.
Script, workflow and measured output inspected for credentials/personal data.
