# Issue 23311 resize comparison

- Frontend main `019ea2226290de6c60feacf3ffe111ea84891ec2` (1.63.0)
- ComfyUI 0.48.0 CPU/multi-user, Debian 13, Chromium 153.0.8010.12 headless
- No issue-specific packs. The backend ships websocket_image_save.py and the factory loads ComfyUI_devtools from the tested checkout.
- To rerun from the frontend checkout with the factory backend ready, place resize.ts under .repro/issue-23311/ and run `node_modules/.bin/tsx .repro/issue-23311/resize.ts` after sourcing /workspace/.swarmhost-env.
- The script adds the three core nodes to an empty graph at 100% zoom, then drags each southeast handle down 240 px and back up 160 px. Measurements are viewport pixels.
- The Chromium result gives no confirmed root cause for the reported Firefox behavior. The frontend resize gesture enters through the southeast handle in src/renderer/extensions/vueNodes/components/NodeResizeHandle.vue:21. The reported Firefox ESR and GNOME/Wayland were unavailable.
