# Issue 25165: fix attempt blocked before implementation

Tested origin/main af899471f5784e647e337f702335cc88596e336a, frontend 1.62.0, backend ComfyUI 0.42.1 CPU, Debian 13, Playwright Chromium 153.0.8010.12. Only the setup-provided ComfyUI_devtools test pack was present; no custom packs installed by this run.

Evidence branch issue-25165 at 7c7d70967bbedd025b0bd75ded769a2a6af9778c had no repro/ directory or candidate.diff. Reconstructed repro.ts from the issue's attached workflow and the latest marker comment. Run from /workspace/frontend after sourcing /workspace/.swarmhost-env:

    node_modules/.bin/tsx .repro/issue-25165/repro.ts

main.json records string_a as an empty string, expected ["1",0]. Inputs remain values, values.a, values.b, f_string. main.png shows the local app.

Suspected cause: src/lib/litegraph/src/subgraph/ExecutableNodeDTO.ts:385 (_getBypassSlotIndex), positional and exact-type matching can select unconnected inputs before the connected compatible input.

Build precondition failed: existing open PR https://github.com/Comfy-Org/ComfyUI_frontend/pull/25256 by ansonlam23 targets this issue. No competing branch, test, fix, commit or PR was created. That PR was inspected but NOT checked out or reproduced. Its body explicitly excludes the preceding string widgets case. Frontend checkout and backend stayed on origin/main throughout.

No candidate.diff is available: the evidence branch lacked the previous candidate and implementation was not started. The four gaps in the revision note remain unverified: wildcard/empty downstream compatibility with bypass output; ownerSlot with null linkId; linked inputs resolving to nothing through muted/bypassed chains; string_b-only and preceding-string-widget scenarios. No claim that those tests pass is made.

No issue comment: latest marker comment has no author reply after it, and no factory PR was opened. A maintainer must decide coordination with the existing PR before a competing build can proceed.
