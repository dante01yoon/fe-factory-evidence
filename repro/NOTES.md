# Issue 25014 follow-up, 2026-12-23

Verdict: needs-info. Main was 0472ddabe767fa0f4458a2bb767cf19abac1f35b (1.63.0).
ComfyUI 0.48.0 CPU/multi-user, Chromium 153.0.8010.12, Debian 13 Linux.
No model downloads or generation. The original downloaded PNG was unavailable.

Installed into the backend through the factory helper from ComfyUI-Manager's registry list.
- https://github.com/shiimizu/ComfyUI_smZNodes at fa16c4dca9068706966728376e5d3ecad92f7a91. Both smZ node types were registered. A first startup failed to import lark and subsequent startup loaded the pack.
- https://github.com/rgthree/rgthree-comfy at bc48c6aaeca87bedbc14245d89f9bc6be37a630e. Served 53 extension scripts.
- https://github.com/pythongosssss/ComfyUI-Custom-Scripts at 609f3afaa74b2f88ef9ce8d939626065e3247469. Import failed with a permission error writing pysssss.json. The other 17 packs from the original UI report were absent. The environment includes ComfyUI_devtools.

Run from /workspace/frontend after installing the packs above.

```sh
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-25014/png-import.ts
```

The script uses the real app/file-open entry point and generates two harmless synthetic PNGs. The parsed-summary-shaped JSON fixture produced zero nodes. An A1111-style raw parameters fixture with a Steps line produced ten nodes with dpmpp_2m and 20 steps. It also fetches the December 16 workflow attachment as JSON data, compares link counts and sampler widgets, and records both samplers keeping dpmpp_2m and all 19 links loading. Zero page errors. Matched the relevant packs above, but not Firefox/Mint/ROCm, Windows/Edge, the reported earlier core/frontend versions, or the entire pack stack.

No cause established for the reported sampler substitution. smZNodes wraps the app's PNG file handler in web/metadata.js around lines 100–133, and its A1111 importer looks for the Steps line at 411–415. The frontend's own path is src/scripts/app.ts:2227 and src/scripts/pnginfo.ts:56–58. The synthetic fixtures do not tell us which chunks the original image contained. #25315 fixed extension dialog centering. #24055 altered viewport fitting after import.
