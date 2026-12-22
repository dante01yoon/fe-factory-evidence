# Issue 25753

Main: 87bab92f49fe3be8373fc8ed4be9f4f303835964, frontend 1.63.0. Backend ComfyUI 0.48.0 CPU/multi-user. Chromium 153.0.8010.12 on Debian 13 Linux. No third-party packs installed; setup's ComfyUI_devtools and core websocket helper present.

Run from `/workspace/frontend` after copying this directory to `.repro/issue-25753/`:

```
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-25753/repro.ts
```

The two workflow files are the author's public T0_Seed.json and T1_Reroute.json. No model was downloaded and no sampling was executed; the script checks the actual output of app.graphToPrompt, which is used to build the backend request. Windows Portable, Edge 159, ComfyUI 0.49.2, Python 3.13 and GPU execution were not exercised. The stale browser-generated prompt seed reproduces independently of those differences.

`measured-main.json`: direct seeds 999999,1234567,7654321; rerouted seeds all 222222 despite matching displayed source values. `measured-fixed.json`: both paths track all three values.

Root cause: `src/extensions/core/widgetValuePropagation.ts:54` resolves only immediate targets; native Reroute has no value widget. The candidate follows Reroute output links before applying existing widget assignments and callbacks. Regression test drives real Primitive and Reroute registrations and deferred restoration with one and two reroutes.

No workflow schema or new field; existing widget values and serializers carry the corrected destination seed. The PR documents persistence precedent and compatibility. `25753-red.log` and `25753-green.log` record regression results.

Candidate frontend commit: 0ef53615f2 (factory/issue-25753-primitive-reroute-seed). Final table test cases use it.for for three reported seed values at one/two Reroutes; 57 tests pass across widgetInputs and widgetValuePropagation suites. Repository commit hooks (oxfmt, oxlint, ESLint, server-facts lint and typecheck:app) pass. The obsolete conditional-test-logic baseline entry was removed by the hook.

## Related PR verification

The human comment https://github.com/Comfy-Org/ComfyUI_frontend/issues/25753#issuecomment-7866828678 proposed open PR #12201 as a potential fix. Built its head 80f7228558cd5ce3e78b9d3830d8e9c2043bf373 (frontend 1.62.3), after pnpm install --frozen-lockfile, and reran the same script on the same backend. Direct prompt seeds follow 999999/1234567/7654321; all routed prompt seeds remain 222222. See measured-pr-12201.json and 2026-12-22/pr-12201.png. That PR resolves widgetless forceInput targets, while KSampler has a seed widget; the candidate preserves ordinary direct-link widget propagation for this case.

Returned to the candidate branch on current origin/main (rebase reports up to date), rebuilt normally with factory-start, and reran the script: measured-fixed-final.json confirms both paths follow all three values. Final unit suites pass57 tests; standalone oxlint exit0, ESLint and oxfmt pass. The original commit hooks passed including typecheck:app. Tracked working tree is clean. The exact red test command is `pnpm test:unit src/extensions/core/widgetInputs.test.ts -t 'propagates .* through'`: six failures without the production fix.

## Build blocked at final push gate

No frontend branch was pushed and no PR opened. Normal pre-push hooks passed dependency cruise, Knip and generated-spec checks, then failed Fallow's complexity gate: applyFirstWidgetValueToGraph has cognitive complexity17, cyclomatic15 and84 lines. See25753-push-gate.log. The test parser also warns test cases34->33 even though Vitest measured57passing tests after expanding the real-extension test into6table cases; this is a warning, not the failing complexity check.

The patch is preserved as candidate.diff, commit0ef53615f2 on local factory/issue-25753-primitive-reroute-seed. Functional red/green and rebuilt browser evidence hold; the open gap is reducing complexity in the owning propagation module and passing the normal pre-push audit. Do not bypass hooks or adjust thresholds. The PR artifact consumed two reviews (revise then approve); publication was stopped by this later gate failure. measured-publish-confirm.json is a fresh compliant original-script run using Chromium153.0.8010.12 with both paths correct.

Local evidence scripts are ignored only through checkout-local .git/info/exclude because Knip originally counted them as unused product files; repository config was not changed. No frontend push used force or --no-verify.

Final triage result: build-blocked. Independently approved comment posted at https://github.com/Comfy-Org/ComfyUI_frontend/issues/25753#issuecomment-7965851243 . Final comment reviewer reran the unchanged original script on setup-installed Chromium 153.0.8010.12 with exit 0 and both candidate workflows following all three source values. No frontend branch or PR was published because the normal pre-push complexity gate fails. Checkout and backend returned to origin/main 87bab92f49fe3be8373fc8ed4be9f4f303835964; app and system_stats health checks passed, core 0.48.0. Candidate patch remains in candidate.diff for a subsequent approved fix attempt.
