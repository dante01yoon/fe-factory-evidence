# Issue 25014 extension dialog layout

Frontend main: a5c23f467196f89d5beb293234ede3d7f5ea637f (1.62.1).
Frontend before: v1.60.3, 725f5df04c4ae65c08dcb419f658577e6baccce6.
Fixed: main plus the reviewed patch in the frontend factory branch / report diff; fixed.json records the base commit, because the patch was built before committing.
Backend: ComfyUI 0.42.1, CPU, multi-user Docker. Browser: Chromium 153.0.8010.12 on Debian 13 Linux, viewport 1440x1000.

Packs resolved through ComfyUI-Manager's public custom-node-list.json:
- https://github.com/pythongosssss/ComfyUI-Custom-Scripts @ 609f3afaa74b2f88ef9ce8d939626065e3247469
- https://github.com/rgthree/rgthree-comfy @ bc48c6aaeca87bedbc14245d89f9bc6be37a630e
- ComfyUI_devtools from the frontend checkout.
Both affected packs loaded successfully after fixing staging permissions in the workspace's install helper (chmod -R a+rwX on the staging copy before docker cp). No install.py or standalone pack installation scripts were run, and no models were downloaded or executed. Initial failed imports and setup retry are in the report; final fresh /extensions includes both packs. An initial run with only rgthree successfully loaded also measured x=0,y=0 on main. The reporter's 18 other packs were not installed.

Restore this directory to .repro/issue-25014 in the frontend repository. Serve the desired production frontend at localhost:8188 on a real backend, install the pinned packs with /workspace/.install-custom-node.sh, then run:

```sh
. /workspace/.swarmhost-env
FRONTEND_COMMIT=$(git rev-parse HEAD) REPRO_LABEL=main node_modules/.bin/tsx .repro/issue-25014/probe.ts
```

The script opens the real RgthreeConfigDialog exported by the pack, measures its geometry and footer, opens Settings > pysssss, measures the real extension-created setting row, and clicks Manage Custom Words to measure its real ComfyDialog. It accepts the local rgthree discard confirmation when closing, and does not save extension settings or load the dialog's suggested remote word list.

Results:
- v1.60.3: rgthree x=320,y=38,800x924; margin=38px 320px.
- main: rgthree x=0,y=0,800x924; margin=0px.
- fixed: rgthree x=320,y=38,800x924; margin=38px 320px.
- pysssss custom words: x=186,y=100,1068x800 on all three builds. Settings row display=table-row on all three (width 383 on 1.60.3, 379 on main/fixed). No claim that these measurements cover every layout issue.

Root cause: packages/design-system/src/css/theme.css imports Tailwind Preflight in layer(base). Its universal margin:0 removes the browser's native dialog auto margins; the existing centering compatibility rule in _legacy-ui.css applies only to .comfy-dialog.comfyui-dialog.comfy-modal. rgthree's own .rgthree-dialog relies on native margins. Restore dialog auto margins in the base layer so explicit utility/component styles can override them. The browser contract test extends the existing native-dialog centering test with a dialog that has no ComfyUI compatibility classes.

No saved-format changes. No claim that pysssss feed/settings symptoms are fixed: the reported screenshots are named but not attached to the issue; Firefox, backend 0.47.0, GPU and the other packs differ. The image feed's populated-image behavior was not exercised.
