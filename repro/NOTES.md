# Issue 25495

Environment: Debian GNU/Linux 13, headless Chromium 153.0.8010.12, viewport 1440x1000, real multi-user ComfyUI 0.48.0 in CPU mode. No public custom packs installed; ComfyUI_devtools test helper supplied by setup is present. No model downloads or workflow execution. Templates backend package 0.11.130. Frontend main package 1.62.1 at ee815f24ec63a1d1d597bf3c50d0815e54bf39a1.

Rerun from /workspace/frontend after copying this repro/ directory into .repro/issue-N/ and sourcing /workspace/.swarmhost-env. The backend must already serve the intended build at localhost:8188. Scripts create/reuse a dedicated test user and set Comfy.userId on /api/users before loading the app.

Commands:
`VUE_NODES=false node_modules/.bin/tsx .repro/issue-25495/repro.ts`
`VUE_NODES=true node_modules/.bin/tsx .repro/issue-25495/repro.ts`
Set BUILD_LABEL=v1.61.13 when testing that release. Tested tag commit bbd4f88a9dd8e0f91d7b027d3f44b578b170e560 (frontend 1.61.13).

Inputs flux.json and ltx.json are the exact public issue attachments. Load both as tabs, reload, then wheel upward 120 units over the canvas and switch to flux and back to ltx three times. Measurements include textarea bounds, computed visibility, and only the first 30 characters of each text value at each point; full-value retention was not verified. Both prompt textareas on flux and the promoted LTX prompt remain visible on both builds/renderers. Hidden markdown editors and inactive-tab textareas are not disappearing prompt evidence.

Verdict: needs-info. Root cause is unconfirmed; DOM-widget visibility is owned by src/components/graph/widgets/DomWidget.vue:3 and src/components/graph/DomWidgets.vue, but no failure was observed to trace. Author has already supplied versions, workflow JSON, browser comparison, and no-custom-node confirmation. Differences: Windows 10 host/WSL, Brave 1.98.63/Edge vs headless Linux Chromium; backend 0.48.2 vs 0.48.0; templates 0.11.132 vs 0.11.130 (we loaded attachments directly); missing source images/models; no physical GPU. These differences prevent a categorical not-reproducible verdict.
