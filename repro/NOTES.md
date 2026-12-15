# Issue 23305 — slow loading with many subgraphs

Issue: https://github.com/Comfy-Org/ComfyUI_frontend/issues/23305

The author reports frontend 1.58.5, backend 0.44.0, Chrome on Windows 11, Nodes 2.0 enabled, a 4.39 MB workflow with 551 root nodes and 192 definitions. No workflow or trace file is attached. The only comment is a bot linking related work.

Local environment: Linux 6.1 x86_64, 4 vCPUs (Xeon 2.20 GHz), headless Playwright Chromium 153.0.8010.12, 1440x1000, DPR 1, ComfyUI 0.48.0 CPU. No additional node packs. Setup's ComfyUI_devtools fixture is present from frontend tools/devtools; no pack install was needed. Backend image has no .git metadata, so its commit cannot be independently recovered.

Run from /workspace/frontend:

    . /workspace/.swarmhost-env
    node_modules/.bin/tsx .repro/issue-23305/repro.ts

The script creates/reuses a synthetic backend user before loading the app, builds a graph from the real core PrimitiveStringMultiline node and real convertToSubgraph output, then repeats loads into the same returned workflow object (two warmups, three measurements). It writes workflow.json, measurements.json and main.png. It does not execute a model or install code. Frontend version/commit are recorded in measurements.json and must match the served build.

Baseline abe99343f4 (1.62.2): three post-warmup load times 31.587, 43.149, 35.881 seconds; two-frame settle 32.663, 44.956, 36.690 seconds. 551 root nodes, 192 sibling definitions, 3,840 interior nodes, 842,345 serialized bytes, no links. This demonstrates a slow synthetic load, not the original graph topology or attribution.

Suspected code from the report remains src/utils/graphTraversalUtil.ts:1000 (findPartialExecutionPathToGraph), called through getExecutionIdByNode at :503 and executionIdFromState at :648. No focused frontend root cause or safe cache invalidation rule has been verified on the author's data. src/stores/widgetValueStore.ts:617 also has per-node widget scans; changing it based on this synthetic input would not establish a fix for this issue.

Rejected diagnostics: rejected-multiple-tabs.json created new retained tabs per sample; overlap with an aborted issue-23059 run invalidates part of that series. Do not use it as a benchmark. profile-summary.json is an exploratory CPU-sample summary from a different single load: its requested 5-second window overran to 26.36 seconds because CDP could not stop during blocked main-thread work. No raw profile was kept. Its top individual frame entries cannot establish total/inclusive cost of graph traversal; exclude it from causal conclusions. profile.ts retains the attempted command for audit, not as an approved performance benchmark.

Draft auto-save failures appeared as toasts during imports. Treat that, the synthetic graph, Linux/headless browser and newer backend as unresolved environment differences. No old-version comparison or fixed-main claim is made. Ask for the original sanitized workflow/topology and an exported bounded profile from that exact workflow.

Current-main confirmation: rebuilt origin/main e773d3d945ecfe728d248a11c3ac4776009af979 (frontend 1.62.2) after fetching. The only commit since the baseline is billing-only PR #25543, with no lockfile change. Reused the saved exact synthetic workflow in a fresh browser via confirm-main.ts: cold load 20,123.6 ms; two-frame settle 20,585.7 ms; 551 root nodes, 192 definitions and 3,840 interior nodes. This is an observation, not a comparable benchmark against the baseline's warm reloads.

    . /workspace/.swarmhost-env
    node_modules/.bin/tsx .repro/issue-23305/confirm-main.ts

confirm-measurements.json and main.png are the final current-main confirmation. measurements.json / baseline-abe99343f4.json and baseline-abe99343f4.png belong to the earlier baseline. The slow synthetic case is confirmed; the author's original topology and dominant-cost diagnosis are not. Proposed verdict: needs-info, requesting the sanitized original workflow and an exported bounded profile from it. No fix or candidate diff has been written.

Setup fixture tools/devtools tree: 88d9ea472fadcaeaf44e67828616e3597af09b4e in tested frontend commit.
