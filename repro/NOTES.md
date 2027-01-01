# Issue 25221 reproduction

Tested frontend 1.63.0, commit `3cb35ae8cf7cb8d42270cc155e8300ae8baf76f1`, on ComfyUI 0.48.0 in CPU/multi-user mode with headless Chromium 153.0.8010.12 on Debian 13. The setup's bundled ComfyUI_devtools helper was present. No third-party custom node packs were installed and no models were downloaded or run.

From the frontend checkout serving this commit on port 8188, copy `repro.ts` into `.repro/issue-25221/`. Run `. /workspace/.swarmhost-env` and then `node_modules/.bin/tsx .repro/issue-25221/repro.ts`. The script uses the checkout's existing `browser_tests/assets/missing/missing_model_promoted_widget.json` fixture and synthetic filenames. It requests 270 px for compact cases; the subgraph renders at 303 px because of its minimum width. It records actual DOM dimensions in `measured.json`.

`src/renderer/extensions/vueNodes/widgets/components/layout/WidgetLayoutFieldLabel.vue:27` allows the label to shrink to zero content width. PR #22580 documents that narrow rows prioritize widget values. PR #24770 restores the truncated label on hover.
