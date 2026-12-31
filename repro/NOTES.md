# Issue 26157

Tested frontend main 1.63.0 (`d51b6a1e0ab6713783b557966945aea08ee1789c`) and 1.62.4 (`b1d5de2f2c797da7dd2d18bdf5dd73eb3aabd92a`) on ComfyUI 0.48.0 CPU with template catalog 0.11.130. Headless Chromium 153.0.8010.12 ran on Debian 13 with device scale factor 2, a 1920 × 1080 CSS viewport, and default browser zoom. Nodes 2.0 and the Dark preset were selected. The bundled ComfyUI_devtools came from the tested frontend checkout. No third-party packs, input images or models were installed or downloaded.

Put this directory at `.repro/issue-26157/` in the frontend checkout. Start the real backend serving the frontend build and source `/workspace/.swarmhost-env`. From the frontend root, run both cases.

```bash
REPRO_CASE=gallery REPRO_BUILD=main-gallery node_modules/.bin/tsx .repro/issue-26157/repro.ts
REPRO_BUILD=main-attachment node_modules/.bin/tsx .repro/issue-26157/repro.ts
```

Substitute the build label to name other screenshots. The gallery case opens the real template picker and selects “Just open.” The workflow copy uses placeholder image basenames. Both cases measured zero loaded input previews before any workflow execution.

The script captures the rendered line endpoints, then subtracts the visible DOM socket centers. Across both builds the maximum absolute per-axis offset was 0.000290 CSS pixels for the gallery template and 0.004779 CSS pixels for the attached workflow. The drawing path is `src/lib/litegraph/src/LGraphCanvas.ts:5831` on main and Vue slot positions enter through `src/renderer/core/canvas/litegraph/slotCalculations.ts:178`. Neither build showed the offset, so no responsible code path was established.

The reporter used core 0.50.0, templates 0.11.145, headed Chromium 156.0.8078.159, GNOME at 200% desktop scale, and an RTX 5060 Ti. They confirmed the Dark palette, immediate gallery trigger with no loaded input image, and identical behavior with graphics acceleration off. The factory did not match the core, template catalog, Chromium, compositor or hardware.
