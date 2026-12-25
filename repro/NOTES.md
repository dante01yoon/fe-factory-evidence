# Clipboard upload control for issue 25434

Tested frontend 1.63.0 at `6df94684405cbc4282db0f761d5f6270f40038d4`, ComfyUI 0.48.0 CPU, and Chromium 153.0.8010.12 on Debian 13. The factory's ComfyUI_devtools helper came from the tested frontend checkout. No third-party packs were installed.

Copy `clipboard-boundary.mts` to `frontend/.repro/issue-25434/`. From `/workspace/frontend`, run `node_modules/.bin/tsx .repro/issue-25434/clipboard-boundary.mts` after sourcing `/workspace/.swarmhost-env` and verifying the backend is listening on port 8188.

Both synthetic PNGs reached ComfyUI byte for byte. The frontend calls `navigator.clipboard.read()` and wraps the browser image blob in a File for the node. See `src/renderer/extensions/graphContextMenu/useImageMenuOptions.ts` at line 33. The author's Windows capture places the shift in the browser-provided PNG before the frontend hands it to the upload path. The local test exercises that handoff with Linux PNG clipboard data.
