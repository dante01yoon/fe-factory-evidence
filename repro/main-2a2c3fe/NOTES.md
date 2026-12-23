# Issue 25839 — App Mode LoadImage upload

- Frontend 1.63.0, `2a2c3fe846e6dad9c7eb8e4f8b1be0347aefda7d` (`origin/main` at setup).
- ComfyUI 0.48.0, CPU/multi-user, Debian 13, Chromium 153.0.8010.12. Core nodes and the factory ComfyUI_devtools helper from the same frontend commit. No third-party packs.
- Run from `/workspace/frontend` with `. /workspace/.swarmhost-env` and `node_modules/.bin/tsx .repro/issue-25839/main-2a2c3fe/repro.ts` against the factory backend on localhost:8188.
- Both rendered buttons open file choosers. Each upload returns 200, updates the widget to the new filename, and loads a 64 px preview. The runner reconstructs a minimal core graph and sets its App Mode input configuration before loading it. It exercises browser file selection on Linux.
- Cause remains undetermined. Current main wires the preview click to the loader's upload callback in `src/components/builder/useLoaderDropIndicator.ts:118–119`. The original saved app and Windows Desktop/core 0.49.3 setup were unavailable.
