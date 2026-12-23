# Issue 25434 clipboard boundary control

Frontend 1.63.0, commit `8f4d128632150d695848136147b9e5265b408415`. ComfyUI 0.48.0 CPU and multi-user, Chromium 153.0.8010.12 headless, Debian 13 Linux. No third-party packs installed. The setup includes its ComfyUI_devtools helper from the tested frontend commit and the bundled Websocket image helper from ComfyUI 0.48.0.

From `/workspace/frontend`, run `. /workspace/.swarmhost-env` then `node_modules/.bin/tsx .repro/issue-25434/clipboard-boundary.mts` against the running factory backend at port 8188. The script creates or reuses a local factory user, uploads two synthetic 64 × 64 PNG images using LoadImage → Paste Image, then reads the stored PNGs from the real backend. It compares each stored file byte for byte with `navigator.clipboard.read()` and compares the decoded pixels to the clean and shifted inputs. The shifted control is generated with a three-column shift before clipboard write. No Windows DIB or CF_HDROP data is replayed.

In `src/renderer/extensions/graphContextMenu/useImageMenuOptions.ts:35–46`, the menu reads Chromium's clipboard item, selects its image MIME type and passes that blob to the node upload. Both controls preserved the clipboard bytes exactly. The reporter's native Windows data suggests corruption during conversion from the malformed bitmap to PNG. To test that boundary directly and assess the proposed original-file preference, obtain the browser-exposed types and compare its PNG before upload against the stored image during the same Windows replay.

## Earlier clipboard control

Verdict candidate: needs-info. Windows11 Photos2608.1401.21.0 / Desktop1.2.5 / frontend1.55.18 CF_HDROP/CF_DIB path unavailable in Linux. Author's comment7636927099 confirms core LoadImage, no workflow/custom nodes, and supplies individual source/pasted images, Python source and evidence.txt. Those data were read as untrusted report evidence; no attached script or binary executed.

Control frontend main ee815f24ec63a1d1d597bf3c50d0815e54bf39a1 package1.62.1, ComfyUI0.48.0 CPU/multi-user, Debian13 headless Chromium153.0.8010.12. Wrote synthetic64x64 lossless gradient into actual browser clipboard, right-clicked core LoadImage, selected Paste Image and decoded the actual uploaded input image: HTTP200,0/4096 mismatched pixels. No Windows Photos/CF_DIB/Desktop conversion exercised. This does not rule out the report and does not establish an upstream cause or justify a frontend patch. Ask for a standalone Edge/Chrome comparison with the same Photos operation to distinguish Desktop-specific conversion.

Packs loaded for other triage tests in final control: rgthree https://github.com/rgthree/rgthree-comfy @bc48c6aaeca87bedbc14245d89f9bc6be37a630e; pysssss https://github.com/pythongosssss/ComfyUI-Custom-Scripts @609f3afaa74b2f88ef9ce8d939626065e3247469; smZ https://github.com/shiimizu/ComfyUI_smZNodes @fa16c4dca9068706966728376e5d3ecad92f7a91; ComfyUI_devtools. No custom nodes in control workflow; extension paths recorded in main.json.

Source inspected: src/renderer/extensions/graphContextMenu/useImageMenuOptions.ts:29-44 gets navigator.clipboard.read(), item.getType(imageType), wraps blob in File and passes to node paste handlers. Standard image blob available here does not expose the original Windows CF_HDROP/rawDIB. No validated frontend root cause. Related mergedPR10021 introduced the menu; clipboard graph-transfer/media-paste changes found but no open PR identified for malformed Windows masks. No regression bisect, not-frontend verdict, source edit or PR.

```sh
. /workspace/.swarmhost-env
FRONTEND_COMMIT=$(git rev-parse HEAD) node_modules/.bin/tsx .repro/issue-25434/probe.ts
```

Requires production frontend on localhost8188 and installed Playwright browsers; script creates/reuses factory-triage user. No models or generation. main.json and main.png are this run's control result and local-app screenshot.
