# Issue 25839, 2026-12-22

Disposition: env-unreproducible (skipped). Independent review found the Windows/Desktop
OS-file-dialog report outside the supported selection gate. The initial needs-info
assessment was withdrawn; no issue comment or PR was posted. No root cause/source
line established. No frontend diff.
Real backend 0.48.0 CPU/multi-user; Debian 13; Chromium 153.0.8010.12;
1440x1000. Generated 1x1 PNG, intentionally a tiny white dot in screenshots.
No network mocks, generation, external model download, or custom loader.

Main: 1fe4cba629457d0f241c8d3120a12a108f786d52, frontend 1.63.0.
Reported version: v1.61.21, 1082394b04f364e9298afc4a00741fff05ecc423.
The older tag was checked out, dependencies installed with --frozen-lockfile,
and rebuilt via /workspace/.factory-start.sh. Main was restored/rebuilt afterward.

Script constructs core LoadImage -> PreviewImage, exposes image in
extra.linearData.inputs and PreviewImage in outputs, sets extra.linearMode=true,
and loads via app.loadGraphData. Multi-user created via /api/users, localStorage
identity set on /api/users before loading app, onboarding dismissed using
/api/devtools/set_settings as in repository fixture.
Preview path: clicks real drop-zone indicator, receives Playwright filechooser,
sets generated PNG. Upload path: sets files on the real Upload-labelled input
with Playwright setInputFiles; this does not exercise a native Windows chooser.

Rerun from /workspace/frontend:
. /workspace/.swarmhost-env
REPRO_LABEL=main-clean node_modules/.bin/tsx .repro/issue-25839/repro.ts
REPRO_LABEL=main-upload REPRO_TRIGGER=upload node_modules/.bin/tsx .repro/issue-25839/repro.ts
For old build, checkout v1.61.21, install dependencies, rebuild, then:
REPRO_LABEL=v1.61.21 node_modules/.bin/tsx .repro/issue-25839/repro.ts
Return to origin/main, install dependencies and rebuild afterward.

Decisive outputs: main-clean.json, main-upload.json, v1.61.21.json.
Each: one upload request, HTTP 200, image widget changed from example.png to
corresponding triage-25839-*.png, preview.complete=true, naturalWidth=1,
0 page errors. Main-clean/main-upload and old version had no third-party packs.
Setup devtools and core websocket-image helper present. Initial main.json probe
had smZ/rgthree from other issue and failed Custom-Scripts import; repeat
main-clean confirms success without them. Old release tested preview path only.

Unmatched: author's exact exported app (not supplied), unknown enabled packs,
Windows, Desktop integration, Chrome 159 vs Chromium 153, backend 0.49.3 vs
0.48.0, stale temp/session state and real model execution. Thus no conclusion
about where the user's upload fails, no not-reproducible or already-fixed claim.
Relevant code inspected: useLoaderDropIndicator.ts, useImageUploadWidget.ts,
useNodeFileInput.ts and FormDropdownInput.vue. Current paths work in this setup.

PR search: issue number no hit, LoadImage upload/app mode upload found open
10841 (drag/drop), 11461 (spinner), merged 25161 (non-combo button visibility),
15359 (audio/video previews), 10122 (drag/drop). None established as this failure.
No duplicate found by open issue search app mode upload.
The original app JSON and standalone Chrome comparison remain unknown. No
request was posted because this candidate was skipped under the environment gate.

Screenshots inspected: local app only, no token/email/person. Scripts and JSON
checked for credentials/personal data. No application code or saved-format change.
