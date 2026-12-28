# Reproduction for issue 25221

Frontend 1.63.0, commit `1046b4e8d3662eec94555bea0372a34ec47e46d8`. ComfyUI 0.48.0, headless Chromium 153.0.8010.12, Debian 13 Linux. No third-party custom node packs. The test assigns synthetic filenames and uses no models.

Run from `/workspace/frontend` with the factory backend running on port 8188.

```bash
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-25221/repro.ts
```

At 270 px, the long filename leaves 0 px of content width for the label. A short filename at the same node width leaves 63 px, as does the long filename at 680 px. The tooltip shows the full filename and the label. The test uses core Load Diffusion Model nodes and measures a representative widget row outside a subgraph.

The label in `src/renderer/extensions/vueNodes/widgets/components/layout/WidgetLayoutFieldLabel.vue` (line 27) has no minimum text width. The adjacent value grid in `WidgetLayoutField.vue` uses an invisible sizing string based on the filename, which leaves only padding for the label in the narrow case.
