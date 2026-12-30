# Issue 26157

Frontend main 1.63.0 (`c7aa606919969c58e44426c338de5b9214843069`) and reported frontend 1.62.4 (`b1d5de2f2c797da7dd2d18bdf5dd73eb3aabd92a`) use the same ComfyUI 0.48.0 CPU backend and template catalog 0.11.130. The browser is headless Chromium 153.0.8010.12 on Debian 13 at device scale 2 and 1920 × 1080 CSS pixels. The factory bundles ComfyUI_devtools from the tested frontend checkout. No third-party packs, input images or models were installed or downloaded.

Put the reproduction directory under `.repro/issue-26157/` in the frontend checkout and source `/workspace/.swarmhost-env`. To run the gallery path:

```bash
REPRO_CASE=gallery REPRO_BUILD=main-gallery node_modules/.bin/tsx .repro/issue-26157/repro.ts
```

Omit `REPRO_CASE` for the attached workflow. Use a distinct `REPRO_BUILD` for each run to name the screenshot. The attachment uses placeholder image basenames in the published copy. No image previews loaded in either case. The gallery case uses the real template picker and the “Just open” action.

The script finds the link through the live `element` input and verifies the `elements` output of Create Bounding Boxes. It records both CSS-pixel offsets from the rendered line's endpoints to the visible DOM socket centers. It verifies that the line was drawn rather than inferring alignment from geometry alone. The draw path is `src/lib/litegraph/src/LGraphCanvas.ts:5578` and the Vue slot lookup is `src/renderer/core/canvas/litegraph/slotCalculations.ts:172` on main. No root cause is established.

The author used core 0.50.0, template catalog 0.11.145, headed Chromium 156.0.8078.159, Gnome at 200% desktop scale and an RTX 5060 Ti. The author confirmed the Dark palette and the gallery trigger with no image loaded.
