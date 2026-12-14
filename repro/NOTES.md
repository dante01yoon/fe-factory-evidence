# Issue 24938: needs-info

Frontend: origin/main 3ac358c0af02f85339e05bf967725519362482c3, package 1.62.2.
Backend: real ComfyUI 0.48.0, CPU, multi-user, --front-end-root; Python 3.12.3, torch 2.14.1+cpu.
Browser: Playwright Chromium 153.0.8010.12, headless; Debian GNU/Linux 13, 1440x1000.
Packs: no third-party packs installed. Setup ComfyUI_devtools is mounted from frontend tools/devtools at the tested commit; core websocket_image_save.py is also present. No models or paid APIs used.
Commands start with `. /workspace/.swarmhost-env`; cwd /workspace/frontend.

Rerun: `node_modules/.bin/tsx .repro/issue-24938/repro.ts`.
The script creates/reuses a dedicated backend user, builds and loads EmptyImage (64x64) -> SaveImage, submits once through app.queuePrompt(0,1), reads the real backend history, and captures the app.

Measured: one POST /api/prompt HTTP 200; backend history status_str=success/completed=true with one 64x64 output. Zero DOM preview images at the screenshot checkpoint. This proves local backend execution only, not that the Desktop selection issue is fixed or that the UI displayed an output preview. No sign-in or paid service was used.

Author already supplied frontend 1.49.2, Chromium and a screenshot reading "This computer · uses credits". The screenshot was inspected; it does not identify the video node(s). No workflow was supplied and the author says they do not know how to provide it.

Suspected root cause: unknown. Cannot distinguish selected installation/service, partner API nodes, or local-model nodes from available material. No file/line attribution is supported. Search for issue number, local/cloud selection and credits yielded no verified targeted fix. Windows/Desktop, the author's 1.49.2 build, the second installation, the author video workflow, models and account state are unavailable; no before/after frontend test or cloud billing test was performed.

Missing: workflow saved through Workflow > Export (or a screenshot naming the video nodes), Desktop version/OS, and precise installation-switch sequence plus full plan prompt. Verdict is needs-info, not not-frontend or not-reproducible. Screenshots/JSON/logs were checked for personal data and tokens; only the local test app is shown.
