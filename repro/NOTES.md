# Issue 23311, 2026-12-15

Provisional verdict: needs-info. The report is specific to Firefox ESR on Debian/GNOME/Wayland; this environment has only the setup-installed Chromium. No frontend fix or PR. No code changes.

Tested frontend 1.62.2 origin/main d4232c99ac16ed983c3f7851f648687b327bb0a8, ComfyUI 0.48.0 CPU/multi-user, Debian 13 headless Chromium 153.0.8010.12, viewport 1440x1000. All four manually installed custom node packs were removed with the approved helper first. Only setup's ComfyUI_devtools remains; main-chromium.json records /extensions.

Author: QuantitativeQuip, frontend 1.58.5, core 0.45.0, Firefox 153.5.0 ESR, Debian 13 GNOME/Wayland, Python 3.13.16, no custom nodes. Their report gives a complete five-step resize example but no recording or test on current main. Related closed issue #14486 has both a former Firefox/Ubuntu success and later Debian ESR failures, including the same author. No assumption that the earlier fix #18093 fixed this recurrence.

Script follows the visible pointer interaction: enable Nodes 2.0, create real PrimitiveStringMultiline (Text (Multiline)), drag its SE handle 240px down, then 160px up. DOM height measured 230 -> 470 -> 310px; model height 200 -> 440 -> 280px; width stays 400px. Zero page errors. This Chromium result does not establish Firefox behavior.

Rerun on the configured backend from /workspace/frontend:
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-23311/repro.ts

Required-browser attempt:
REPRO_BROWSER=firefox node_modules/.bin/tsx .repro/issue-23311/repro.ts

It fails before launching: browserType.launch: Executable doesn't exist at /workspace/.factory/ms-playwright/firefox-1543/firefox/firefox (full output in firefox-blocked.log). We did not install browsers or override executablePath. A headless Playwright Firefox also would not establish the author's native ESR/Wayland environment. The reported frontend 1.58.5 was not tested for this issue because the required browser remains unavailable; a not-reproducible verdict is therefore unsupported.

Related open PR #23160 changes ownership of growable widget row heights after resize; it is not a demonstrated Firefox-specific fix and was not rebuilt because the reported Firefox failure could not be reproduced here. PR #15031 concerns zoomed-out rendering, not a demonstrated fix. Number, Firefox-resize and title searches found no directly targeting PR. No root cause or source line established. Candidate area: src/renderer/extensions/vueNodes/composables/useNodeResize.ts and LGraphNode.vue, not diagnosed.

Question: does it persist on current frontend 1.62.2 or newer in the same Firefox/Linux session? If so, provide a short recording with Text (Multiline) enlarged and shrunk, and the frontend version in that recording. Do not ask again for browser, OS, packs, workflow or steps already supplied.

Screenshots show only the local synthetic node and no tokens, email, personal data or models. Browser launch log contains local executable paths only. No private URLs are included.
