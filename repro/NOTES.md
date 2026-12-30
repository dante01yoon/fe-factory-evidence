# Issue 26157

Tested frontend main (package version 1.63.0) at `87fd75460854904a6d3300f432517c711911113d` and frontend 1.62.4 at `b1d5de2f2c797da7dd2d18bdf5dd73eb3aabd92a`. Real ComfyUI 0.48.0 CPU backend, Debian 13, headless Chromium 153.0.8010.12, 1920 × 1080 CSS viewport and device scale factor 2. No issue-specific packs. The setup's ComfyUI_devtools helper was bundled at each tested frontend commit.

Put this directory in `.repro/issue-26157/` in the frontend checkout. Source `/workspace/.swarmhost-env`, then run `REPRO_BUILD=main node_modules/.bin/tsx .repro/issue-26157/repro.ts` there. For the synthetic image case run `REPRO_BUILD=main-background REPRO_CASE=background REPRO_PALETTE=classic node_modules/.bin/tsx .repro/issue-26157/repro.ts`. For the release check, rebuild with the release checked out, restart the backend, and substitute `v1.62.4` in the output names.

The script loads the supplied workflow with Nodes 2.0 enabled and compares the canvas endpoint with the displayed socket's center. It identifies link 80 by ID and uses its live slot indices after load. The source is Create Bounding Boxes `elements`, and the target is FLUX 3 Image Layout Prompt `element`. An initial fixed-index probe mistakenly measured the unrelated `prompt` widget after the loader moved `element` from input 0 to input 1. The canvas draw path is in `src/lib/litegraph/src/LGraphCanvas.ts`, and socket positions come from `src/renderer/core/canvas/litegraph/slotCalculations.ts`. No root cause is established.

On 2026-12-30 the same script ran on main 1.63.0 (4beea4c1845cbb30107427b0ef1b5ee010ec8a2a) and the reported frontend 1.62.4 (b1d5de2f2c797da7dd2d18bdf5dd73eb3aabd92a). The reporter confirmed the Dark preset, Chromium 156.0.8078.159 and core 0.50.0 via the About screenshot. The local backend was still 0.48.0 CPU, with Debian 13 and headless Chromium 153.0.8010.12. The report used headed Chromium on GNOME at 200% scaling with an RTX 5060 Ti and original image inputs. The local run matched the 2× device scale with a 1920 × 1080 CSS viewport and used synthetic 4096 × 3072 images. It did not execute the graph, install models or install third-party packs.

Run from the frontend root after rebuilding each commit:
```bash
. /workspace/.swarmhost-env
REPRO_BUILD=main-dark REPRO_CASE=background REPRO_PALETTE=dark node_modules/.bin/tsx .repro/issue-26157/repro.ts
```
Substitute `v1.62.4-dark` for the release build. Dark is the default preset and omits the root data-theme attribute, so palette is null in the JSON. Both builds drew link 80, requested two local image previews, and aligned both ends within 0.005 CSS pixels. No cause is established.
