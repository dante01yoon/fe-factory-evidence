# Issue 25014: author screenshot follow-up, 2026-12-13

Verdict candidate: review-existing, limited to rgthree centering; settings-label crowding reproduced; toolbar wrapping did not reproduce, and smZ workflow data is missing.

Main ee815f24ec63a1d1d597bf3c50d0815e54bf39a1, package1.62.1; open PR25315 head559ae9337479d464481684031490541a7765609d. Real ComfyUI0.48.0 CPU/multi-user, Debian13, headless Chromium153.0.8010.12,1440x1000. main-current.json / pr25315.json and their feed JSONs are current measurements. main.json/fixed.json/v1.60.3.json are retained historical evidence, not fresh release reruns. PR and return-to-main builds installed with pnpm install --frozen-lockfile because the lockfile differed.

Packs verified against ComfyUI-Manager's public custom-node-list.json and installed only in the backend container via /workspace/.install-custom-node.sh:
- https://github.com/rgthree/rgthree-comfy @bc48c6aaeca87bedbc14245d89f9bc6be37a630e
- https://github.com/pythongosssss/ComfyUI-Custom-Scripts @609f3afaa74b2f88ef9ce8d939626065e3247469
- https://github.com/shiimizu/ComfyUI_smZNodes @fa16c4dca9068706966728376e5d3ecad92f7a91 (default branch; author did not supply their smZ version)
- ComfyUI_devtools from frontend checkout. Other17 packs not installed. Both affected UI packs reproduced the centering/settings state before smZ was added; final main/PR runs include all three packs. Final fresh startup had no IMPORT FAILED; object_info includes smZ CLIPTextEncode and smZ Settings, extensions lists pysssss/rgthree scripts. No install.py, standalone pack script, or model downloads. Installer staging permissions and replacement of existing target needed repair; stale --since2m logs included previous failed imports.

Author comments7610635006/7611007670 show crowded TextAutocompleteEnabled, custom-words dialog and toolbar text; comment7612258601 adds smZ screenshot without workflow. No private Image Feed screenshot requested. Synthetic solid-color64x64 core EmptyImage->SaveImage used instead.

Measured main ->PR: rgthree800x924 at0,0 ->320,38; words1068x800 at186,100 unchanged; custom setting table-row width379 unchanged. Feed displayed one64x64 image in1440x126 bottom panel in each. Toolbar Show Image Feed stayed one line at192x36; the author screenshot wraps its label and also includes Manager, not installed locally. Toolbar wrapping was not reproduced. PR fixes native-dialog centering only; it does not resolve the reported settings layout. No focused second fix or merged regression culprit established in this run. Original centering root cause: Tailwind Preflight resets native dialog margins to0; PR restores auto margins in packages/design-system/src/css/theme.css. No source changes or new PR made in this run.

Rerun from frontend with the three packs installed and the chosen build served at localhost8188:

```sh
. /workspace/.swarmhost-env
FRONTEND_COMMIT=$(git rev-parse HEAD) REPRO_LABEL=main-current node_modules/.bin/tsx .repro/issue-25014/probe.ts
FRONTEND_COMMIT=$(git rev-parse HEAD) REPRO_LABEL=main-current node_modules/.bin/tsx .repro/issue-25014/feed.ts
```

probe.ts opens the real pack dialogs and Settings>pysssss. feed.ts runs safe core image generation and measures real feed images/panel and toolbar. Browser/OS, backend0.47.0, GPU, other packs and the actual smZ workflow differ from author. No not-frontend or not-reproducible verdict is inferred from those differences. Main restored and rebuilt before posting.
