# Issue 21303

Verdict: review-existing. The three-tab zoom loss reproduces against a local backend on main. Open PR #14897 fixes this local reproduction. The reported Cloud 1.57 environment was not available.

Main: 405347f787278bfd5df446adc63d1922dbf99020, frontend 1.62.2. PR #14897: 7065a8d4db84af576354f0b7a81e019ea906319b, frontend 1.62.0. Both were rebuilt using /workspace/.factory-start.sh and served by real ComfyUI 0.48.0 CPU/multi-user. Browser Chromium 153.0.8010.12, Debian 13, viewport 1440x1000. No custom packs were installed for this issue; the environment includes ComfyUI_devtools. No models were executed.

Rerun from /workspace/frontend after sourcing /workspace/.swarmhost-env:

```sh
node_modules/.bin/tsx .repro/issue-21303/repro.ts
```

The script creates an isolated backend user and sets Comfy.userId before loading the app. It enables workflow persistence, creates three saved workflows containing a real core EmptyImage node, switches tabs through UI clicks and calls the normal canvas zoom method to set 0.15, 0.55, 1.55. It reloads the browser and visits each tab, recording scale and pan offsets. A startup Templates dialog, if present, is dismissed with Escape before clicking tabs. The first two PR attempts were blocked by that startup dialog; they produced no valid measurements. Only the successful run's measured JSON and screenshot are evidence of the PR outcome.

Main initial measurement: scales after reload [1, 1, 1], offsets all [0, 0]. PR measurement: [0.15, 0.55, 1.55], offsets exactly preserved from before reload. A final main confirmation uses the same script after restoring main and rebuilding.

Root-cause leads on main: src/scripts/changeTracker.ts:610 skips viewport-only snapshots because graphEqual deliberately ignores extra.ds; src/platform/workflow/core/services/workflowService.ts:351 removes an unmodified saved workflow's draft despite changed viewport; src/platform/workflow/persistence/composables/useWorkflowPersistenceV2.ts:205 does the same, and :222 only flushes pending graph changes on pagehide. The serializer already emits extra.ds: src/core/graph/serialization/graphSerializer.ts:200. No new storage field is necessary.

Existing work: #24470 was closed without merging. Broader open #14897 explicitly retains viewport-only drafts and captures viewport on pagehide; tested successfully. A small local candidate was tested before discovering this overlap, then reverted; no frontend commit or PR was created. The final action is to report the tested existing PR, not duplicate it.
