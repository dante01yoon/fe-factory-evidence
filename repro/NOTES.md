# DynamicCombo autogrow link reproduction

- Main tested at `312a7fb47556b382842b0d2a149967b3aff9189e` (frontend 1.63.0) against ComfyUI 0.48.0 on Debian 13, headless Chromium 153.0.8010.12.
- Base and fixed runs use core node definitions. The extra main run loaded [Agent Panel](https://github.com/artokun/comfyui-mcp-panel) at `49015a3f6cc2cc4e646202374265a048b5be898f`. The pack was removed after the extra run. The reproducer only changes the canvas, without running inference or the Agent Panel orchestrator.
- The author's backend exposes Seedance 2.6 and 2.6 Flash. This backend exposes Seedance 2.5 and 2.5 Flash with the same reference image group.
- Copy `repro.ts` to `/workspace/frontend/.repro/issue-26132/`. With the factory backend serving the target build, run `. /workspace/.swarmhost-env` then `cd /workspace/frontend` and `node_modules/.bin/tsx .repro/issue-26132/repro.ts`.
- Both assignments lost three of four links on main. Both kept all four original IDs on the rebuilt candidate.
- In [dynamicWidgets.ts](https://github.com/Comfy-Org/ComfyUI_frontend/blob/312a7fb47556b382842b0d2a149967b3aff9189e/src/core/graph/widgets/dynamicWidgets.ts#L298-L306), DynamicCombo rebuilds the input layout and matches links by slot name before the new autogrow group has recreated its higher slots.
