# Issue 24270 reproduction

Issue: https://github.com/Comfy-Org/ComfyUI_frontend/issues/24270
Verdict: needs-info. No root cause established; no source change proposed.

Frontend main: 765904a793 (1.62.3).
Frontend comparison: c62d747f378e0fa277cbb5137bffaf282598c64c (v1.59.6).
Backend: ComfyUI 0.48.0, CPU, multi-user, Linux. Browser: Chromium 153.0.8010.12.
No third-party custom node packs installed. The setup's ComfyUI_devtools helper is mounted from the frontend checkout by .factory-start.sh.

Run from /workspace/frontend after sourcing /workspace/.swarmhost-env:

```
REPRO_NODE=GeminiNanoBanana2V2 REPRO_VUE=false REPRO_OUTPUT=.repro/issue-24270/main-gemini node_modules/.bin/tsx .repro/issue-24270/repro.ts
REPRO_NODE=OpenAIGPTImageNodeV2 REPRO_VUE=false REPRO_OUTPUT=.repro/issue-24270/main-openai node_modules/.bin/tsx .repro/issue-24270/repro.ts
```

Repeat with REPRO_VUE=true and distinct REPRO_OUTPUT names for Nodes 2.0.
The script creates/reuses a local test user, creates three LoadImage sources and the real backend-defined API node, connects image_1..image_3, initially connects image_2 from source 1 then replaces it with source 2 (matching the author's video), serializes/reloads, saves the local workflow, switches to a blank tab and back, and reloads the page. It never queues or calls a paid API.
The saved workflow name is Repro-24270.json; rerunning overwrites this test workflow only.

Measurements record connected input names, link ids and origin node ids before and after each transition. Every tested case retained 3 connections with origins 2,3,4 in order. Replacing image_2 changes its link id from 2 to 3; that is expected, and its origin remains source 3.

The issue body reports frontend 1.58.5 / 1.59.6 and ComfyUI 0.46.0 Windows Portable. The author's follow-up links a seven-second recording, with Gemini Nano Banana 2.1 and a replacement of the second image connection; it does not provide workflow JSON or updated versions. Frames at 0s, 1s and 5s were inspected. Our newer backend supplies newer node definitions/model defaults. Windows Portable, original core 0.46.0, original node schema, exact workflow/model selection and the recording's frontend version were not matched. No model execution was attempted. These differences prevent claiming already-fixed or a definitive not-reproducible verdict.

Investigation lead: src/core/graph/widgets/dynamicWidgets.ts:746 on tested main owns restoreAutogrowGroup. Merged PR #23042 (025765b6308375e936df5d409cb9401b92d3c4ff) changed autogrow restoration; it is related evidence, not an identified fix for this report. Open related issues #10136 (10+ slots reordered) and #9779 (copy/paste drops links) exercise other cases. No open PR targeting #24270 was found.

Ask for the workflow saved before refresh from the existing recording, and whether the problem persists on a current frontend with its exact versions. No PR is warranted by these measurements.

No tokens, email addresses, account sessions or personal images are included. All PNGs selected for publication show the local app with the container's bundled example.png.
