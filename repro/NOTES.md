# Issue 23461 reproduction

Frontend main e1e4a9387f09b8f4a4d3b4420bd54b349d87bd49, package 1.62.2; supplemental v1.59.6 c62d747f378e0fa277cbb5137bffaf282598c64c. Backend 0.48.0, multi-user --cpu. Linux, Playwright Chromium 153.0.8010.12, 1440x1000, headless. No third-party packs installed; setup-provided ComfyUI_devtools present.

From /workspace/frontend:

```bash
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-23461/repro.ts online
node_modules/.bin/tsx .repro/issue-23461/repro.ts offline
```

Create/reuse backend user factory-triage, set Comfy.userId on /api/users, load local app, open Browse Templates through its command, collect 12 samples at 500ms intervals and a screenshot. Offline blocks all non-local browser requests, keeping the local backend available. Backend internet access is unchanged. These are fresh browser contexts; no signed-in account. Browser profiles/cache are not the author's.

Main: first eight visible cards have nine loaded image elements in all 12 samples; sources and card dimensions stay fixed. Last four sampled cards are below the viewport and have no loaded image elements. All nine local /templates/* image requests return 200 in the offline-browser run. External blocking causes eight aborted requests (feature/release checks and model availability probes), not template media failures. v1.59.6 online: ten loaded images across the first eight cards, likewise stable. Catalog content and ordering differ between builds, so this is not a matched-version falsification of the report.

Verdict: needs-info. No confirmed root cause. Relevant rendering owner: src/components/common/LazyImage.vue:78-119 (intersection/load/error state) and src/platform/workflow/templates/components/thumbnails/TemplatePreview.vue. Do not infer a loading-state regression from these successful loads. Need exact frontend/core/browser/OS versions, the affected cards' names, and a failing thumbnail URL/status/error from the offline installation. No workflow JSON is needed for this template-browser report.

Both original attachment URLs deliver the same 4.46s video (SHA256 0a59aa6d0d248908a702473783b0977cf2984a9ea3ba8194694af4f12552b489). Viewed at 2 fps: some loaded previews persist while lower cards show a moving placeholder-like gradient. Author works offline, browser/OS/exact frontend version not provided. We did not reproduce that mixed loaded/placeholder state on the sampled visible cards. Original recordings are not re-uploaded here.

Searches: no targeted open template-flicker fix found. Bot-mentioned #16430 concerns Agent reply asset previews, not this surface. Merged #24578 changes catalog media URL handling; this local backend serves bundled /templates media (no catalog-media endpoint observed). #24883 is a separate node-preview report, already awaiting a reply to our marker. No frontend patch.
