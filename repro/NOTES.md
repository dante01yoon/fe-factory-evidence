# Issue 25660 — reproduction and follow-up, 2026-12-22

Issue: https://github.com/Comfy-Org/ComfyUI_frontend/issues/25660
PR: https://github.com/Comfy-Org/ComfyUI_frontend/pull/25663

Main: 557f47d1e865058e22a52065e538bfd0b4f8bfff (1.63.0).
Original PR: 562fc65c09d0179031f3924c2d23ad6c4adaf3b7 (1.62.3).
Revisions: 7055a81c427779a1b5736b4ba63e218da9e2f84d (failure isolation), 926b9a0b78e0f4924687bc8fa03abcae3832ae91 (direct field collection); source patch saved as revision.diff.
Backend: ComfyUI 0.48.0, CPU, Linux. Chromium 153.0.8010.12; host Node 26.15.1.
Pack: https://github.com/ausboss/ComfyUI-AusBoss at d16aec5be40c2bc0dce2a5d3a19d9c260a32df11, verified in ComfyUI-Manager's public custom-node list and installed only into the backend container with the factory helper. Import succeeded and AUSBOSS_NODES_SaveImage appeared in object_info. No model execution.

## Rerun

From /workspace/frontend, source /workspace/.swarmhost-env. Ensure factory-triage exists via GET/POST http://localhost:8188/api/users. Scripts set Comfy.userId on the API origin before opening the app.

node_modules/.bin/tsx .repro/issue-25660/repro.ts <phase>
node_modules/.bin/tsx .repro/issue-25660/review-repro.ts <phase>
node_modules/.bin/tsx .repro/issue-25660/serialization-probe.ts

The first script loads four generated Pillow PNG/WebP controls through app.handleFile(file, 'file_drop'). The second also loads two WebPs with 100,000-level embedded objects and explicit legacy fields. The final probe measures Chromium JSON.parse/stringify for array/object nesting at 1,000/10,000/100,000. It records the host Node version but runs JSON operations in Chromium. Node serialization was checked separately via a direct Node probe at the same depths. All completed on the tested runtimes.

python .repro/issue-25660/make-images.py
python .repro/issue-25660/make-deep-images.py

These regenerate fixtures from workflow.json. prepare.ts is the historical graph creator and requires the registered AusBoss node.

## Measurements

followup-main.json: PNG and legacy WebP retain [80,200] / [580,350], groups=1. Mixed-tag WebP becomes [100,130] / [470,130], groups=0. Object-only WebP becomes one LoadImage at [0,0], groups=0.
followup-pr.json: all six restore the saved positions and one group.
followup-fixed.json: failure-isolation revision restores all six.
followup-final.json: final collection simplification restores all six.
Screenshots are the mixed-tag case in each corresponding build.

Inputs are generated fixtures, not the author's original file or 3,724-image corpus. No physical drag, older browsers, model execution or MOSS-image pack was exercised. Mixed tags mirror historical AusBoss v2.27; the current pack is used to register the node, not to generate images.

## Root cause and fix

Main src/scripts/metadata/webp.ts splits every EXIF string at its first colon, missing JSON object fields. The PR's readExifMetadata uses the existing getFromLegacyComment reader and preserves explicit legacy tags per field. No writer/schema/storage change.

Review follow-up at src/scripts/metadata/webp.ts:60: resolve explicit precedence before JSON.stringify, and isolate conversion failure per embedded field rather than discard all metadata through the file-wide catch. The bot observed a nesting failure on Node 24; current Node/Chromium did not throw naturally at 100,000 levels, so unit tests simulate JSON.stringify throwing on a deeply nested field. Both workflow and prompt, both explicit tag cases, and independently usable siblings are covered.

pnpm test:unit src/scripts/pnginfo.test.ts
Original PR: six new failures, 28 passes (revision-red.log).
With current main's WebP reader substituted into the same test harness: 11 failures, 23 passes (current-main-red.log).
pnpm test:unit src/scripts/pnginfo.test.ts src/scripts/metadata/parser.test.ts src/scripts/metadata/legacyComment.test.ts
Revised source: 53 passes (revision-green.log).

Existing broad export validation for workflow objects belongs to workflowExtractionUtil.ts; the raw metadata reader does not certify editor workflow validity.

## Delivery checks

The first push saw untracked .repro scripts as unused source files. They are moved outside the checkout only during the push and restored afterwards, without changing Knip or hooks. The next push caught cognitive complexity 16 / CRAP31.6; direct Object.assign of parsed fields removes the entries-to-loop copying. The final Fallow audit passes, final-green.log records 53 passes, and normal hooks pass. No checks were bypassed. Two fix commits after the original reach the playbook revision limit.

## Final disposition: build-blocked

The PR/body's second review returned revise: local stringify failures currently omit a workflow field silently, so the caller may fall back to an API prompt and lose layout without a distinguishable or reported degraded outcome. Required gap: make conversion failure observable, report once at the owning boundary without metadata contents, and cover caller behavior. The composer ADR deliberately suppresses missing-workflow warnings, while canvas import has different ownership; this needs consumer-aware handling.

Review and two-revision budgets are exhausted. No frontend commits were pushed, no PR title/body was edited, and no review thread reply/resolution or issue comment was posted. The published PR remains at562fc65c09. Existing review thread remains unresolved for a maintainer. Do not interpret successful measurements as approval to deliver this candidate.

candidate.diff is the full candidate against origin/main557f47d1e865058e22a52065e538bfd0b4f8bfff. followup.diff contains both local follow-up commits relative to the published PR head562fc65c09. These preserve the work outside the ephemeral workspace. Independent final review: reviewer-delivery-25663.md.
