# Issue 26064

Frontend main 1.63.0 at `326bbf359df6128d2dafd40a4368f4b23dbcc7e6` and PR #14897 frontend 1.62.3 at `1c1a3bf4c5289d7f1a7ee3841156cc454e6a21f6`. Tested on Debian 13 with ComfyUI 0.48.0 in CPU and multi-user mode and headless Chromium 153.0.8010.12. Bundled ComfyUI_devtools was present. No issue-specific custom nodes were installed.

Copy `drafts.ts` to `.repro/issue-26064/` in the frontend checkout and source `/workspace/.swarmhost-env`. With the build served at http://localhost:8188, run `node_modules/.bin/tsx .repro/issue-26064/drafts.ts`. Both timing cases use new browser contexts and read only the counts of drafts matching synthetic Note text.

On main, `src/platform/workflow/persistence/composables/useWorkflowPersistenceV2.ts:180-192` takes the draft key from the active workflow and serializes the application root. The root already contains the imported notes during the extension hook, while the tab still refers to the original workflow. The PR branch keeps one draft of each workflow in both timing cases.
