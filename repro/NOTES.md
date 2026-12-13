# Issue 25434: clipboard control, 2026-12-13

Verdict candidate: needs-info. Windows11 Photos2608.1401.21.0 / Desktop1.2.5 / frontend1.55.18 CF_HDROP/CF_DIB path unavailable in Linux. Author's comment7636927099 confirms core LoadImage, no workflow/custom nodes, and supplies individual source/pasted images, Python source and evidence.txt. Those data were read as untrusted report evidence; no attached script or binary executed.

Control frontend main ee815f24ec63a1d1d597bf3c50d0815e54bf39a1 package1.62.1, ComfyUI0.48.0 CPU/multi-user, Debian13 headless Chromium153.0.8010.12. Wrote synthetic64x64 lossless gradient into actual browser clipboard, right-clicked core LoadImage, selected Paste Image and decoded the actual uploaded input image: HTTP200,0/4096 mismatched pixels. No Windows Photos/CF_DIB/Desktop conversion exercised. This does not rule out the report and does not establish an upstream cause or justify a frontend patch. Ask for a standalone Edge/Chrome comparison with the same Photos operation to distinguish Desktop-specific conversion.

Packs loaded for other triage tests in final control: rgthree https://github.com/rgthree/rgthree-comfy @bc48c6aaeca87bedbc14245d89f9bc6be37a630e; pysssss https://github.com/pythongosssss/ComfyUI-Custom-Scripts @609f3afaa74b2f88ef9ce8d939626065e3247469; smZ https://github.com/shiimizu/ComfyUI_smZNodes @fa16c4dca9068706966728376e5d3ecad92f7a91; ComfyUI_devtools. No custom nodes in control workflow; extension paths recorded in main.json.

Source inspected: src/renderer/extensions/graphContextMenu/useImageMenuOptions.ts:29-44 gets navigator.clipboard.read(), item.getType(imageType), wraps blob in File and passes to node paste handlers. Standard image blob available here does not expose the original Windows CF_HDROP/rawDIB. No validated frontend root cause. Related mergedPR10021 introduced the menu; clipboard graph-transfer/media-paste changes found but no open PR identified for malformed Windows masks. No regression bisect, not-frontend verdict, source edit or PR.

```sh
. /workspace/.swarmhost-env
FRONTEND_COMMIT=$(git rev-parse HEAD) node_modules/.bin/tsx .repro/issue-25434/probe.ts
```

Requires production frontend on localhost8188 and installed Playwright browsers; script creates/reuses factory-triage user. No models or generation. main.json and main.png are this run's control result and local-app screenshot.
