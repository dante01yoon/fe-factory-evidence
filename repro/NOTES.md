# Issue 26271

Base frontend 1.63.0 at `ec495529c1d89de7e98680784041c7ef76bf8c7e`. ComfyUI 0.48.0 CPU on Debian 13, headless Chromium 153.0.8010.12. Bundled devtools and rgthree-comfy (`https://github.com/rgthree/rgthree-comfy`, commit `274be266c91a00b99123230ba6b7cba210e48fd5`). The two rows use synthetic LoRA names. The workflow requires no model files or execution.

From the frontend checkout, source `/workspace/.swarmhost-env`, serve the frontend with `bash /workspace/.factory-start.sh`, and run:

```bash
REPRO_BUILD=check node_modules/.bin/tsx .repro/issue-26271/repro.ts
```

The script uses the real registered Power Lora Loader node and compares shared widget values with the pixels painted on the node. Opening Properties adds six legacy canvases. On main, turning the first LoRA on with Properties open changes the boolean but leaves the node's row checksum at 2789230507. After deselection and panel closure, further input still leaves the node row unchanged. With the patch, the on/off value and strength changes redraw both while selected and after deselection.

The cause is the single per-widget `triggerDraw` assignment in `src/renderer/extensions/vueNodes/widgets/components/WidgetLegacy.vue` at the original lines 87 and 106. Mounting the panel replaces the node's callback. Unmounting the panel assigns a no-op.
