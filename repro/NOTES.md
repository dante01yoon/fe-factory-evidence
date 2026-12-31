# Issue 26157

ComfyUI 0.48.0 CPU, template catalog 0.11.130, Debian 13, and headless Chromium 153.0.8010.12. Chromium used a 1920 × 1080 CSS viewport and device scale factor 2. Nodes 2.0 and Dark were enabled. ComfyUI_devtools was bundled with the tested checkout. No third-party packs or model files were used for the historical runs.

| Frontend | Commit | Gallery max absolute per-axis offset | Attachment max absolute per-axis offset |
| --- | --- | ---: | ---: |
| 1.61.3.dev2 | `61c17d5341d5db28e3be2aced092484d0c3b3554` | 0.000290 CSS px | 0.173184 CSS px |
| 1.61.11.dev1 | `1f09c8c0a6666a7d91bedbd90a0289774651cafb` | 0.000290 CSS px | 0.004779 CSS px |
| 1.63.0 main | `ec495529c1d89de7e98680784041c7ef76bf8c7e` | 0.000290 CSS px | 0.004779 CSS px |

The historical commits come from the published development packages' build manifests. Each was built from source and served by the local backend. The earliest build opens the gallery workflow directly after selecting the template card. Later builds present a Just open action. All six measurements observed zero loaded input previews, and no workflow was executed. The small older attachment offset was at the source socket, not the target socket shown in the report.

Place this directory at `.repro/issue-26157/` in the frontend checkout. Source `/workspace/.swarmhost-env`, start the real backend serving the frontend build, and run these commands from the frontend root:

```bash
REPRO_CASE=gallery REPRO_BUILD=check-gallery node_modules/.bin/tsx .repro/issue-26157/repro.ts
REPRO_BUILD=check-attachment node_modules/.bin/tsx .repro/issue-26157/repro.ts
```

The script subtracts visible Vue socket centers from the coordinates passed to the LiteGraph link renderer. On current main that path goes through `src/renderer/core/canvas/litegraph/slotCalculations.ts` and `src/lib/litegraph/src/LGraphCanvas.ts`. The reported visible gap was absent at both ends of the development range. No responsible commit was established. The included local object_info responses let the reporter's current node schemas be compared without a downgrade.

The reporter used ComfyUI 0.50.0, templates 0.11.145, headed Chromium 156.0.8078.159 and GNOME 200% desktop scaling. They confirmed Dark, immediate gallery trigger with no loaded image and the same symptom with Chromium graphics acceleration disabled.
