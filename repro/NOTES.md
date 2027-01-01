# Issue 26157 · 2027-01-01 UTC

Real ComfyUI 0.48.0 in CPU mode, templates 0.11.130, Debian 13, headless Chromium 153.0.8010.12, 1920 × 1080 CSS viewport at 2× device scale. Nodes 2.0 and the Dark preset were selected. Bundled developer tooling only. No third-party packs, loaded image previews or workflow execution. The two reporter-supplied object-info responses exactly matched their local equivalents after sorting keys.

The reproduction opens the gallery template with Just open, or loads the supplied workflow with local missing-image placeholders. It measures the signed CSS-pixel distances between the rendered link's endpoints and the centers of the visible Vue socket dots. The reported offset did not reproduce. The frontend paths inspected were `src/renderer/core/canvas/litegraph/slotCalculations.ts:172` and `src/lib/litegraph/src/LGraphCanvas.ts`. No root cause or fixing commit was established.

| Frontend | Commit | Gallery max absolute per-axis offset | Attachment max absolute per-axis offset |
| --- | --- | ---: | ---: |
| Main 1.63.0 | `bb47f78b61f78b3475446b6597f0feed14a0603b` | 0.000289 CSS px | 0.004779 CSS px |
| 1.62.4 | `b1d5de2f2c797da7dd2d18bdf5dd73eb3aabd92a` | 0.000289 CSS px | 0.004779 CSS px |

On release 1.62.4 the gallery also measured 0 CSS px at 100% canvas zoom. Raw offsets and preview counts are in the JSON files.

Copy this directory to `.repro/issue-26157/` in the frontend checkout and serve the desired build on the real backend. From the frontend root run:

```bash
. /workspace/.swarmhost-env
REPRO_CASE=gallery REPRO_BUILD=check-gallery node_modules/.bin/tsx .repro/issue-26157/repro.ts
REPRO_BUILD=check-attachment node_modules/.bin/tsx .repro/issue-26157/repro.ts
REPRO_CASE=gallery REPRO_ZOOM=100 REPRO_BUILD=check-gallery-100 node_modules/.bin/tsx .repro/issue-26157/repro.ts
```
