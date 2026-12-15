# Issue 25014 follow-up, 2026-12-15

This run addresses the second smZ workflow attached by PrometheusPjt at 2026-12-15T01:52:06Z: https://github.com/user-attachments/files/36356395/Smz_error.1.json . It replaces the earlier file with 17 links, whose sampler conditioning and latent inputs were already empty. The new file has 17 nodes and 23 links, saved frontend 1.61.21; core nodes record 0.49.0 and smZ nodes 1.3.1.

Main: d4232c99ac16ed983c3f7851f648687b327bb0a8, frontend 1.62.2, real ComfyUI 0.48.0 CPU/multi-user, Chromium 153.0.8010.12, Debian 13, 1440x1000.

Packs verified against ComfyUI-Manager custom-node-list.json and installed only with /workspace/.install-custom-node.sh:
- shiimizu/ComfyUI_smZNodes fa16c4dca9068706966728376e5d3ecad92f7a91 (1.3.1)
- rgthree/rgthree-comfy bc48c6aaeca87bedbc14245d89f9bc6be37a630e
- pythongosssss/ComfyUI-Custom-Scripts 609f3afaa74b2f88ef9ce8d939626065e3247469
- city96/ComfyUI-GGUF 6ea2651e7df66d7585f6ffee804b20e92fb38b8a (also named by author, no GGUF nodes in attachment)
- setup's ComfyUI_devtools

smZ initially failed for missing lark. Installing the author's GGUF pack with the helper bootstrapped pip via its requirements path; another helper installation/restart let smZ's normal import install compel/lark. No install.py or other pack script was invoked manually. Final restart has no smZ IMPORT FAILED and /object_info contains smZ CLIPTextEncode and smZ Settings. No models downloaded.

Rerun from /workspace/frontend:
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-25014/repro.ts
Set REPRO_LABEL to name an alternate build's JSON and PNG.

main.json: 23 saved and 23 loaded links; no missing or changed named source/output -> destination/input connections, no extra named connections, zero page errors. Six target_slot indices move because sampler widget inputs are restored, but the same links still go to positive, negative and latent_image. Comparing raw slot indices alone would misdiagnose this. The script saves both comparisons and all loaded input names/links.

No root cause or source line established for the reported wire corruption. Existing native-dialog centering PR #25315 is merged as a2eeb50df6a168ad9c051231a08c321ebccb2afb; it does not establish a fix for the workflow symptom. Remaining CSS symptoms are not rejudged by this run.

Differences not removed: author's Firefox/Mint/ROCm and core 0.49.0 from attachment (original issue core 0.47.0); other 16 named packs absent; no generation or models. Public attachment text and local app screenshot contain no token, email or personal data. No raw author comments with signed image URLs are included.
