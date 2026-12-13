# Issue 25473

Environment: Debian GNU/Linux 13, headless Chromium 153.0.8010.12, viewport 1440x1000, real multi-user ComfyUI 0.48.0 in CPU mode. No public custom packs installed; ComfyUI_devtools test helper supplied by setup is present. No model downloads or workflow execution. Templates backend package 0.11.130. Frontend main package 1.62.1 at ee815f24ec63a1d1d597bf3c50d0815e54bf39a1.

Rerun from /workspace/frontend after copying this repro/ directory into .repro/issue-N/ and sourcing /workspace/.swarmhost-env. The backend must already serve the intended build at localhost:8188. Scripts create/reuse a dedicated test user and set Comfy.userId on /api/users before loading the app.

Command: `VUE_NODES=true node_modules/.bin/tsx .repro/issue-25473/repro.ts`. Set BUILD_LABEL=v1.61.17 when testing that release. Tested tag commit 4df35192e59454500028fc949c05ad25adb475cb (frontend 1.61.17).

workflow.json was generated locally with real core MiniMaxH3ReferenceToVideo and four LoadImage nodes, connecting ref_images.ref_image_0..3. The final main rerun uses the exact workflow serialized on 1.61.17. The script loads it, stores it through the devtools folder helper under the dedicated user/workflows directory, clicks the saved sidebar workflow, clears, and drags the saved sidebar row onto the real canvas.

Verified results (initial app load / sidebar drag): 1.61.17 = 4 / 1 links; main = 4 / 4 links. The sidebar-click measurement is inconclusive: its readiness condition was already true before the click, so it does not prove that sidebar opening completed. The helper placed the JSON file in the workflows directory; the UI save action was not tested. On the older drag ref_image_0 is linked and ref_image_1 empty; main preserves ref_image_0..3 and ref_image_4 empty. Nodes 2.0 enabled.

Verdict: already-fixed on tested current main (package 1.62.1); no claim about which published release first contains it. Related merged PR #24992 changes clipboard reconnection from serialized indices to saved names; current owning code src/core/graph/clipboard/graphTransfer.ts:341 and :408. Suspected old cause: configured dynamic inputs shift their indices, so old targetSlotByLink reconnects by an obsolete slot. No independent commit bisect attributes this reproduction solely to that PR. Open PR #20234 concerns reload restoration, not this already-working main drag path. Related issues #9779 and #24270 concern copy/paste and reload respectively.

Differences from author: Chromium vs Firefox, backend 0.48.0 vs 0.48.0-20-g35415aed1, generated 5-node case vs author's unprovided 103-link workflow. The old-version reproduction is positive despite these differences.
