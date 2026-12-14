# Issue 25495: GC-triggered promoted textarea loss

Environment: real ComfyUI 0.48.0, CPU, multi-user, Debian 13, headless Chromium 153.0.8010.12, viewport 1440x1000. No added custom packs; setup-provided ComfyUI_devtools helper is present. No models downloaded or executed; missing source images and model selections show red node borders. Backend template package 0.11.130. No personal data or credentials are included.

Builds: v1.61.13 at bbd4f88a9dd8e0f91d7b027d3f44b578b170e560; main 1.62.2 at 665cac8d3f673de5ae294a87d0c6911595b62992, containing merged fix #25517 (6ac1883b728ee9d7ac81b43e257845a9c6373db1). No tag contains that fix as of this run.

Inputs: flux.json and ltx.json are the original issue attachments, recovered from this evidence branch. qwen.json is the bundled image_qwen_image_2_1_image_edit.json from /opt/venv/lib/python3.12/site-packages/comfyui_workflow_templates_json/templates/ in the backend container. The Qwen check opens two identical copies; it does not claim to match the new commenter's exact bf16/int8 pair, which was not attached.

Copy this directory to /workspace/frontend/.repro/issue-25495. In /workspace/frontend, source /workspace/.swarmhost-env and serve the chosen frontend using bash /workspace/.factory-start.sh. Then run:

```
BUILD_LABEL=main-gc VUE_NODES=false node_modules/.bin/tsx .repro/issue-25495/repro.ts
QWEN=true BUILD_LABEL=main-gc VUE_NODES=false node_modules/.bin/tsx .repro/issue-25495/repro.ts
```

Use BUILD_LABEL=v1.61.13-gc on that tag. The script creates/reuses a local test user and sets Comfy.userId before app navigation. It opens two tabs, refreshes, wheel-zooms, switches to the other tab, forces Chromium GC via HeapProfiler.collectGarbage, and switches back, four times. GC is an explicit diagnostic addition to the author's manual sequence; it replaces intermittent browser GC timing. The stages flux-zoom-switch-* name the first tab even in Qwen mode. Hidden markdown and inactive-tab editors are not disappearing prompt evidence. Measurements record the first 30 characters only; full-text equality is not asserted. Screenshots show the local app only.

On 1.61.13 the LTX prompt is initially visible at 422x295 px, then no matching textarea exists on return after the first forced-GC switch. The Qwen prompt is initially visible at 278x28 px and also disappears on first return. Both remain absent through four cycles. Main results are in main-gc-classic/measurements.json and main-gc-qwen-classic/measurements.json.

Cause: src/lib/litegraph/src/node/NodeInputSlot.ts:55 stores _widget via WeakRef; src/scripts/app.ts:1007 unregisters inactive graph DOM widgets. Before #25517 there was no remaining strong reference to the promoted host widget, so GC could remove it; the fallback projection has no DOM element. Main src/lib/litegraph/src/subgraph/SubgraphNode.ts:132 retains each promoted host widget in a WeakMap keyed by its input, with updates through _bindPromotedWidget. This is the already-merged owning-code fix; no new frontend changes were made in this triage.

Original environment differences: Windows 10/WSL with Brave 1.98.63 or Edge, backend 0.48.2, templates 0.11.132, source images/models, physical graphics hardware. New commenter: Windows 11/latest Chrome and backend 0.47.0. This run uses Linux headless Chromium and backend 0.48.0. Reproduction on the reported frontend despite those differences supports the specific widget lifetime diagnosis, but does not verify Windows rendering or model execution.

Final main result: LTX prompt remains visible after every return (422x295 initially, 618x432 after the fourth zoom); Qwen prompt remains visible at 278x28 on both tabs across four cycles, with its recorded prefix. The Qwen wheel coordinate is over a markdown note, so its measured scale stays 0.694; this is a supplementary tab-switch/GC check, not evidence of Qwen canvas zoom. LTX zoom scale changes from 0.879 to 1.287. Verdict: already-fixed by merged #25517.
