# Issue 23311 resize comparison

- Frontend main `345a78ae4915b3940e6274c3b8e9bbc415e47300` (1.63.0) and release `fd07b73339fec72623c7a46e6719907395c644a7` (1.62.3).
- ComfyUI 0.48.0, CPU and multi-user, Debian 13, headless Chromium 153.0.8010.12. No issue-specific packs. The factory provides the checkout’s `ComfyUI_devtools` helper.
- From the frontend checkout, with the selected build served at `http://localhost:8188/`, run `. /workspace/.swarmhost-env` and `node_modules/.bin/tsx .repro/issue-23311/resize.ts`. The script prints JSON and saves measurements and screenshots under `.repro/issue-23311/`.
- The script adds three core nodes at 100% zoom and drags each southeast handle down 240 px, then up 160 px. Measurements are viewport pixels. The measured gesture enters through `src/renderer/extensions/vueNodes/components/NodeResizeHandle.vue:28`.
- The Firefox-specific failure remains unverified locally. The factory has Chromium only. The reporter’s core versions and the reported Firefox, GNOME/Wayland and Windows/macOS environments differ from the factory.
