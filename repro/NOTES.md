# Issue 25839, 2026-12-22

Frontend main e5768392378c5e38c1e1ce24ff02125a7741343a (1.63.0) and author-reported v1.61.21, 1082394b04. Backend ComfyUI 0.48.0 CPU/multi-user on Debian 13; Chromium 153.0.8010.12. Built each checkout using /workspace/.factory-start.sh after frozen-lockfile installation. Both runs returned HTTP 200 for image upload, image widget value factory-app-upload.png, preview complete=true, naturalWidth=64, and no pageerror events.

Rerun from /workspace/frontend:
`. /workspace/.swarmhost-env`
`REPRO_BUILD=main node_modules/.bin/tsx .repro/issue-25839/repro.ts`
For the older build, check out v1.61.21, pnpm install --frozen-lockfile, rebuild with the helper, then use REPRO_BUILD=v1.61.21. Return to origin/main, install and rebuild afterwards.

Script creates a multi-user account and sets Comfy.userId before opening the app, builds a core LoadImage -> SaveImage workflow and exposes image through extra.linearData with linearMode=true. Opens the actual upload file input using input.click() and satisfies Playwright's filechooser with a generated PNG. This exercises file selection/upload completion; native Windows dialog interaction is not tested. It does not reproduce the author's exact exported .app.json (none attached), the separately mentioned dead temp-file restoration, or the tab border issue.

Environment differences: Windows Desktop 0.49.3 vs standalone Linux backend 0.48.0; reported Chrome version unspecified vs Chromium 153; CPU vs unspecified GPU (no inference attempted); author's custom-node packs unspecified. Local bundled devtools and VideoHelperSuite 4d907bee61e92c2e65af3bd6383a4e4d356126d1 were installed for the other issue in this run. No other third-party packs. Nodes 2.0 default was used; no model run is required for upload state.

Verdict needs-info, not not-reproducible: missing app JSON and environment differences could explain the miss on both frontend builds. No root cause established. Relevant frontend upload completion is src/renderer/extensions/vueNodes/widgets/components/WidgetSelectDropdown.vue and its useNodeImageUpload/useComboUpload paths; no change proposed. Open #11461 introduces a useUpload composable/spinner, #10841 concerns drag/drop; neither claims this file-dialog symptom. No PR claiming this issue was found, so neither was run.
