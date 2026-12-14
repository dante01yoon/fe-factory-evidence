# Issue 25521 reproduction

Verdict: needs-info. No product changes or candidate patch.

Main: 405347f787278bfd5df446adc63d1922dbf99020, frontend 1.62.2.
Reported release: v1.61.13, bbd4f88a9dd8e0f91d7b027d3f44b578b170e560.
Backend: real ComfyUI 0.48.0, CPU, multi-user, --front-end-root; same container for both frontends. Backend source git metadata is absent in the image.
Browser: bundled Chromium 153.0.8010.12, headless, Debian 13 Linux, 1440x1000.
Packs: no third-party packs installed; only setup-provided ComfyUI_devtools, copied from each tested frontend checkout at the commit above. No models or GPU used.

Rerun from /workspace/frontend:

```bash
. /workspace/.swarmhost-env
REPRO_LABEL=main node_modules/.bin/tsx .repro/issue-25521/repro.ts
```

For the release, check out v1.61.13, run pnpm install --frozen-lockfile, rebuild/restart with bash /workspace/.factory-start.sh, and use REPRO_LABEL=release-1.61.13. Return to origin/main, install and rebuild afterward.

The script initializes a real backend user, opens a blank workflow, adds the backend-registered SaveVideo and CLIPLoader definitions, copies CLIPLoader with the canvas clipboard API, pastes it, measures graph node counts and captures console errors. Cases: format=auto with format.codec=auto, format.codec=h264, and removal control without SaveVideo. No API routes or node definitions are mocked.

Both builds: auto and h264 cases 2 -> 3 nodes; control 1 -> 2; no dynamic-widget exception. A console resource 404 occurs in the first case and is preserved in JSON; it does not roll back the paste. Screenshots show successful paste; JSON is the quantitative evidence.

Root cause remains unconfirmed. The reported throw is src/core/graph/widgets/dynamicWidgets.ts:244-246 on main, where updateWidgets requires the combo widget to remain in node.widgets. sync at lines 293-299 rebuilds options without children. Neither path produced the reported exception here, so these code observations do not establish a stale-widget cause. The dynamicComboWidget / withComfyDynamicCombo implementations are unchanged between the two tested builds.

Unremoved environment differences: Windows 11 vs Linux; unreported browser/Desktop version, renderer/settings and extension set; author's failing saved workflow is unavailable. GPU/models were not required for the described paste operation. Cannot call the issue already fixed or rule out an environment-dependent frontend regression.

Related work checked: #24023 (legacy positional migration), #20074 (socket-only dynamic-combo construction), merged #23896 (nested restoration), merged #24483 (agent serialization). None establishes a fix for this fresh-node paste case. Search for issue number and exact exception found no matching PR; no exact duplicate found by SaveVideo/paste search.
