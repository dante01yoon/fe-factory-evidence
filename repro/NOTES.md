# Issue 25725 — partial candidate, build-blocked

Main: 557f47d1e865058e22a52065e538bfd0b4f8bfff, frontend 1.63.0.
Real ComfyUI 0.48.0 CPU/multi-user backend on localhost:8188, Debian 13 Linux,
headless Chromium 153.0.8010.12. Only bundled extensions and setup devtools at
this frontend commit. No issue-specific custom packs. All executable core node
types in the attached packed.json were present in /object_info. No models or
reference PNGs downloaded, no GPU/model execution. Author reports core 0.49.0,
frontend 1.62.3, Linux Mint 22.3, Firefox. These remain differences, but prompt
serialization reproduces the three exact reported wrong values in Chromium.

Rerun: copy repro.ts and packed.json into .repro/issue-25725 in the frontend
checkout, source /workspace/.swarmhost-env, then:
REPRO_LABEL=main node_modules/.bin/tsx .repro/issue-25725/repro.ts
It loads the author's saved packed workflow, exports the prompt, unpacks its
subgraph, exports again, and saves full workflow/prompt objects. No /prompt POST
or image generation. Screenshot contains missing model/input warnings; those
are expected and do not determine the serialization verdict.

main.json:
- packed switch 459:484 on_false = original instruction; thinking=false,
  use_default_template=true on Generate Text 459:500.
- unpacked switch 514 on_false missing; thinking=true,
  use_default_template=false on Generate Text 516.

Root cause: src/lib/litegraph/src/LGraph.ts around 2529-2532 sends an original
numeric slot to adoptPromotedWidgetValue after materialization has removed or
reordered converted widget inputs. The helper at
src/core/graph/subgraph/adoptPromotedWidgetValue.ts main lines 24-28 requires a
concrete widget target. Plain STRING switch on_false has no target widget.

candidate.diff contains a PARTIAL source fix and real-backend browser regression
plus original workflow test asset. It selects the target widget by the original
source input widget name. Candidate build/repro preserves both booleans but
STILL LOSES on_false. candidate.json records this. No passing whole-issue test.
The candidate does not define how to materialize a host-owned constant for a
plain target slot when the boundary node is removed. No new persistence field,
node-specific shared-code check or new dependency was introduced.

Test on unchanged main:
PLAYWRIGHT_TEST_URL=http://localhost:8188 pnpm exec playwright test browser_tests/tests/subgraph/subgraphUnpackPromotedValues.spec.ts --project=chromium --reporter=line
RED: onFalse undefined, thinking true, useDefaultTemplate false.
Same test on candidate: RED only onFalse undefined; both booleans correct.
pnpm test:unit src/lib/litegraph/src/subgraph/SubgraphConversion.test.ts: 48 passed.
Lint/format logs accompany the report. No unit test for the candidate's new
name-mapping behavior was added, so the shared-code gate is also incomplete.
No frontend push or PR. Keep this as evidence for a complete implementation,
not a ready-to-apply production fix.

Reviewed precedent: merged #15002 (concrete promoted widget adoption), merged
#25307 (autogrow link remapping), accepted ADR-SUBGRAPH-PROMOTION-represent-
promoted-widgets-as-linked-inputs, ADR-SUBGRAPH-INPUTS-internal-editors-share-
host-widgets, docs/WIDGET_SERIALIZATION.md, relevant subgraph-boundaries-and-
promotion architecture sections. Host owns the exterior value; no accepted
precedent was established for the missing plain-input constant carrier.

No open PR established as targeting this reproduction. Open #14233 matches the
helper symbol but concerns wrapper identity; #16323 concerns preflight failure
handling. No claim that either fixes this bug. No PR branch rerun.

Open gaps: preserve plain on_false through unpack; add lowest-level unit test
using real owning definitions for input remapping; pass complete regression,
rebuild/repro, source checks and saved-format review if a carrier is introduced.
Main is restored/rebuilt before finishing the run.
