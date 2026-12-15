# Issue 23101 — 2026-12-15

Verdict: already-fixed. Used the exact workflow JSON from the issue body. No custom node packs are named or required: ResizeImageMaskNode, PrimitiveInt, LoadImage, PreviewImage are all core. No models downloaded or generation attempted; this is graph conversion and prompt serialization only.

Frontend builds tested:
- main c4e9bfd60010be7dcecfd7072fb525865d6818de, 1.62.2
- v1.57.6 142b9fc0a9a2d6e4fcc5275aaee7d61f575a5890, 1.57.6 (the author's release)

Both served by real ComfyUI 0.48.0 CPU, multi-user, --listen 0.0.0.0, Chromium 153.0.8010.12, Debian 13 Linux. Setup's ComfyUI_devtools helper active, copied from the respective checkout by factory-start.sh, plus bundled backend extensions. No issue-specific custom packs. Author used Windows 11, Edge, core 0.44.0; these differ but the reported frontend mechanism reproduces on the older build here.

From /workspace/frontend after sourcing /workspace/.swarmhost-env:

    FRONTEND_COMMIT=$(git rev-parse HEAD) FRONTEND_VERSION=1.62.2 REPRO_LABEL=main node_modules/.bin/tsx .repro/issue-23101/probe.ts

For old build, git switch --detach v1.57.6, pnpm install --frozen-lockfile, bash /workspace/.factory-start.sh, then same command with FRONTEND_VERSION=1.57.6 REPRO_LABEL=v1.57.6. Return to origin/main, reinstall lockfile and rebuild afterwards.

Script loads workflow.json, inspects inputs and graphToPrompt, invokes the actual graph.convertToSubgraph(new Set([resizeNode])) operation, re-inspects inputs and prompt, and opens the inner canvas for screenshots. It does not mock node definitions. It does not submit to backend execution: LoadImage's example.png file is not required to observe the graph/prompt corruption.

1.57.6 before conversion: width linked to node 2 (Int 768); height linked to node 3 (Int 432); crop unlinked, center. After: width unlinked with default 512; height linked to node 2; crop linked to node 3. Main before/after: width -> node 2, height -> node 3, crop center/unlinked.

Root cause fixed by merged PR #20743, commit 7e0d6cfe59c6b9439667d19d70568f8eeca7c3e1: src/lib/litegraph/src/subgraph/subgraphUtils.ts, multiClone (main around line 242). Replaced detached createNode/configure/serialize round trip with structuredClone(node.serialize()), preserving live DynamicCombo input ordering and link IDs. git tag --contains confirms v1.60.1 is the first stable local frontend tag containing the fix (v1.60.0 excluded); v1.61.x also contains it.

Existing issue conversation: miscos330's Nov 18 comment checked with a Vitest definition and identified #20743. Author Albabit's Nov 19 reply requested a backport or to wait for core to bundle >=1.60.1. This run provides the missing real browser comparison. Related #21298 was closed as superseded by #20743; #22870/#22217 are closed feature work. No new patch or factory PR.

Screenshots reviewed for personal data; only local app UI, synthetic node values, no tokens or emails.
