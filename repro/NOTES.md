# Issue 25660

Issue: https://github.com/Comfy-Org/ComfyUI_frontend/issues/25660

Base: ee54762e433154b0b5564852011cafd1aa1a6f53, frontend 1.62.3.
Backend: ComfyUI 0.48.0, Python 3.12.3, CPU, Linux; Chromium 153.0.8010.12.
Pack: https://github.com/ausboss/ComfyUI-AusBoss at d16aec5be40c2bc0dce2a5d3a19d9c260a32df11. Installed with the factory helper from its ComfyUI-Manager listing. Import succeeded and AUSBOSS_NODES_SaveImage appeared in /object_info. No model execution required.

## Inputs and limits

The author's current only comment (edited since the initial fetch), https://github.com/Comfy-Org/ComfyUI_frontend/issues/25660#issuecomment-7789489541, names outpaint_sample.webp and outpaint_sample_workflow.json but contains no attachment URLs in the GitHub API response. These are locally generated, valid Pillow WebP/PNG images, not the author's originals. prepare.ts creates a real EmptyImage and the registered AusBoss Save Image node in the served app; make-images.py embeds the resulting graph and a one-group layout in four images.

The mixed-tag fixture matches the historical writer in AusBoss v2.27.0 (2ec0c6c425285609b65b4bb3820e709e081cc1cf), nodes/_image_save_helpers.py:316-331: prompt:<JSON> in Make, {"workflow": <object>} in ImageDescription. The all-object fixture exercises the issue body's second format. PNG and capitalized legacy tags are controls. See https://github.com/ausboss/ComfyUI-AusBoss/commit/09bf3e99080009a8df09038e9a85ffb24c5243d6 for the pack's November writer change. Current AusBoss writes the legacy form; the historical pack was not executed. An attempt to install the historical SHA through the helper failed because its depth-50 clone lacked that tree. Only the current approved pack was installed successfully. rgthree was briefly installed during candidate screening, then removed before the fixed reproduction; neither main nor fixed measurements used rgthree.

## Rerun

Create/reuse user factory-triage through GET/POST http://localhost:8188/api/users. The scripts look up that user and set Comfy.userId while on /api/users before loading the app.

From /workspace/frontend:

```
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-25660/repro.ts main
```

For another checkout/build use a different argument, e.g. fixed or review, so it does not overwrite main.json/main.png. The script invokes app.handleFile(file, 'file_drop'), the canvas drop's real file-loading entry point, with the embedded bytes. It does not synthesize a physical drag. It records actual graph node positions and group count from the real app served by the backend, and takes the screenshot for the mixed-tag case.

To regenerate the files, retain workflow.json and run python .repro/issue-25660/make-images.py. prepare.ts can recreate the initial graph if needed, followed by make-images.py.

## Deciding measurements

main.json: PNG and legacy WebP preserve [80,200], [580,350], groups=1. Mixed-tag WebP produces [100,130], [470,130], groups=0. All-object WebP creates one LoadImage at [0,0], groups=0.
fixed.json: all four preserve [80,200], [580,350], groups=1.

Root cause: src/scripts/metadata/webp.ts:92 splits every EXIF string at its first colon, treating the opening {"workflow" as a tag name. No workflow is returned. Explicit prompt tags reconstruct a graph without layout; without either explicit tag, the app imports the file as a new image node.

Fix: use the existing legacyComment reader for object-valued EXIF strings in the WebP reader, encode recognized workflow/prompt objects back to its established string return contract, and keep explicit legacy tags authoritative per field. No workflow writer/schema/storage changes.

Tests: pnpm test:unit src/scripts/pnginfo.test.ts failed 5 new cases / passed 23 before the fix. pnpm test:unit src/scripts/pnginfo.test.ts src/scripts/metadata/parser.test.ts src/scripts/metadata/legacyComment.test.ts passed all 47 after it. Tests exercise the real getFromWebpFile export through getWebpMetadata.

Related PR #25647 extracts WebP TIFF parsing into a shared reader for JPEG XL. Its new readExifText still splits at the first colon and does not handle these object metadata forms; it is not a fix targeting #25660. The two PRs overlap in webp.ts and may need normal conflict resolution if both proceed.

## Build blocked at delivery gate

Candidate commit 0a8c099cc9 passes the targeted tests and real-backend reproduction, normal commit hooks, and targeted lint/format checks. Normal pre-push failed Fallow complexity for src/scripts/metadata/webp.ts:51 (promise arrow): cyclomatic16, cognitive39, static CRAP71.3. The branch was not pushed to the frontend repository and no PR was created. Candidate patch is saved as candidate.diff. The open gap is to reduce the owning reader's nested parsing complexity while preserving both object forms and explicit legacy precedence, then rerun all checks and review the revised diff before publication.

The first pre-push attempt also found untracked .repro scripts via knip. Temporarily staging that evidence outside the checkout allowed normal dependency analysis/knip/generated checks to proceed and exposed the actual source complexity failure. No hook or gate was bypassed. push-failure.log records the decisive normal pre-push output.

## Follow-up run 2026-12-17

Base 01b62edbdb2e23cc98f2273ff6b8b76b0c8f24d1, frontend 1.62.3; same ComfyUI 0.48.0 CPU / Linux / Chromium 153.0.8010.12 and same AusBoss commit above. Pack reinstalled through helper and AUSBOSS_NODES_SaveImage confirmed in /object_info; no import failure. Original fixture limitations still apply. The author supplied no downloadable attachment URLs in the full REST issue/comments payload. New comments confirm 92 legacy and 176 object files in their corpus; that corpus was not exercised here.

Current candidate extracts EXIF text handling into readExifMetadata in src/scripts/metadata/webp.ts:48, reusing getFromLegacyComment before legacy splitting and preserving explicit tags per field. No writer, workflow schema or storage changes. Tests: 5 new failures / 23 passes on unchanged main; all 47 targeted tests green. Rebuilt fixed.json restores both positions and 1 group for all four files. Earlier fixed.json and candidate.diff are superseded by this run. Exact rerun command remains above.
