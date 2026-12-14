# Issue 21301

Verdict: needs-info. The Linux smoke test supports the missing window-blur cancellation mechanism; Windows Alt+Tab on Cloud was not reproduced.

Tested frontend origin/main 405347f787278bfd5df446adc63d1922dbf99020, version 1.62.2. Backend ComfyUI 0.48.0, CPU/multi-user; Chromium 153.0.8010.12; Debian 13, viewport 1440x1000. No custom packs installed for this issue. The environment includes the ComfyUI_devtools helper.

From /workspace/frontend, source /workspace/.swarmhost-env, then run:

```sh
node_modules/.bin/tsx .repro/issue-21301/repro.ts
```

The script creates an isolated backend user, selects the legacy renderer, creates a real core EmptyImage node and drags from its IMAGE output using Playwright mouse input. It dispatches a synthetic window blur, records the connector state, and presses Escape as a positive control. During drag: true; after synthetic blur: true; after Escape: false. This does not emulate Windows focus switching or the Cloud 1.57 runtime. No models are executed.

Suspected mechanism: src/lib/litegraph/src/LGraphCanvas.ts:1992 bindEvents has no window blur cancellation; src/lib/litegraph/src/LGraphCanvas.ts:3953 processKey handles Escape cancellation. Closed PR #23092 proposed blur cancellation; it was withdrawn without merging. No open PR targeting #21301 was found. The bot's reference to #21439 did not resolve as a PR in this repository.

Missing inputs: whether it still occurs on a current Windows build, renderer mode, and the actual focus-switch event sequence. All existing issue text and comments were read; there were no comments.
