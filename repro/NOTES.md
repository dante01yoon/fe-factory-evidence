# Issue 24883: needs-info

Frontend: origin/main 3ac358c0af02f85339e05bf967725519362482c3, package 1.62.2.
Backend: real ComfyUI 0.48.0, CPU, multi-user, --front-end-root; Python 3.12.3, torch 2.14.1+cpu.
Browser: Playwright Chromium 153.0.8010.12, headless; Debian GNU/Linux 13, 1440x1000.
Packs: no third-party packs installed. Setup ComfyUI_devtools is mounted from frontend tools/devtools at the tested commit; core websocket_image_save.py is also present. No models or paid APIs used.
Commands start with `. /workspace/.swarmhost-env`; cwd /workspace/frontend.

Rerun: `node_modules/.bin/tsx .repro/issue-24883/repro.ts`.
The script creates/reuses a dedicated backend user, executes EmptyImage (512x512 green) into SaveImage and PreviewImage, and measures 20 alternating zoom wheel events per renderer. It saves the workflow and raw rAF samples.

Important limitation: live output previews were absent in the initial attempt. The final script records liveImagesBeforeHistory=0 at its checkpoint, reads the real successful backend job history and assigns those outputs through app.nodeOutputs before testing zoom. It does not emulate backend execution or mock network routes, but this is a history-seeded visual probe, not a complete reproduction of the author's execution path. Main's output routing is outside this report's established cause. Earlier live-only attempts timed out; the initial screenshot is retained locally only.

Vue: 210 samples, 2 loaded images throughout, 0 missing/unloaded DOM-image frames; scale 0.9..1; 0 /view requests during zoom. Classic: 210 samples, 0 /view requests, two retained output images; DOM counters are inapplicable because images are painted on canvas. Screenshots show both previews. These counters cannot detect compositor/GPU flicker or quantify classic-canvas flicker. No timing or GPU-performance conclusion is claimed. Only 512x512 previews and a narrow scale range were tested.

Suspected root cause: unknown; no file/line attribution supported. Related areas reviewed: src/renderer/extensions/vueNodes/components/ImagePreview.vue, useVueNodeResizeTracking.ts; open PRs #20872 (cache revalidation), #12299 (resize batching), merged #24526 (preview-resolution selection). No claim that they fix this report. Since no matching reproduction exists, their heads were not tested.

Missing: minimal saved workflow and enabled pack names/versions, renderer setting, and frontend version corresponding to the working core 0.46.0 environment. Windows Desktop/portable, NVIDIA GPU, author workflow/packs, reported 1.61.13 and older frontend were not tested. Verdict is needs-info, not not-reproducible or not-frontend.

The __name init script provides tsx/esbuild's function-name helper for browser-evaluated sampling functions; it does not alter app logic. Screenshots/JSON/logs were checked for personal data and tokens; only the local test app is shown.

## 2026-12-23 follow-up

Frontend 1.63.0 at fc7fee39342e508a50f94c80d81f3a8412f47f2e, ComfyUI 0.48.0 (CPU, multi-user), Chromium 153.0.8010.12, Debian 13. No third-party node packs. ComfyUI_devtools is bundled with the factory setup.

From the frontend checkout after sourcing the factory environment, run:

```sh
REPRO_LABEL=main-2026-12-23 node_modules/.bin/tsx .repro/issue-24883/repro.ts
```

The probe populates two 512×512 outputs from backend history because no live images appeared. Nodes 2.0 kept both DOM images loaded in all 212 frames and both renderers recorded zero /view requests during 20 zoom events each. The probe cannot determine the root cause because it does not exercise Windows Desktop/GPU composition or the Krea Turbo workflow. No suspect code line has been verified.
