# Issue 24962 — updated 2026-12-15

Verdict: needs-info. No root cause established; no candidate patch or frontend source diff. The latest author reply supplies the workflow and both startup commands and withdraws confidence in Nodes 2.0 as the trigger. The browser address in the slow and fast cases remains unanswered.

## Identity

Frontend 1.62.2, origin/main 8eb2d11a23e55600c814c7169d4b3abd932e667a. Real ComfyUI 0.48.0 CPU backend, Python3.12.3, multi-user; container image comfyui-ci-container-local:0.0.29. Chromium153.0.8010.12 headless, Debian13 Linux, 1280x900 viewport, default DPR1. No issue-specific custom packs or models. Setup ComfyUI_devtools comes from this same frontend commit; backend-bundled websocket_image_save.py is also loaded. No IMPORT FAILED in normal backend logs. No public custom node packs were installed.

The author reports Windows standalone Python3.13.6, core0.47.0, frontend1.60.3 and --use-ck-attention. This CPU/Linux environment cannot match those OS, GPU/attention, package and graphics conditions. These runs do not rule out the report on that system; no not-reproducible or not-frontend conclusion is made. This run does not repeat the older-release test; previous evidence on this branch includes v1.60.3.

## Reproduction

Use the attached workflow.json unchanged: EmptyImage64x64 -> SaveImage. SHA256 21180a567c50e2d981b145ef64b386ee43b70d7f33adb9566704426447bf0e41. Source: author's latest comment, https://github.com/user-attachments/files/36404093/reproduce_slowdown.json. JSON was inspected before use: two core node types, no custom pack references.

From /workspace/frontend:

    . /workspace/.swarmhost-env
    node_modules/.bin/tsx .repro/issue-24962/repro.ts

Current script runs one 300-item batch per renderer via app.queuePrompt(0,300), the normal batch submission path. It does not measure physical clicks or image generation throughput. It creates/reuses a backend user, seeds Comfy.userId on /api/users, loads the graph, switches each renderer through the real setting API, and records prompt request start/completion timestamps and status codes. Data contain only local request timings and backend public version/argv metadata, no credentials. Raw data: main-listen-bridge.json, main-listen-bare.json, main-loopback-host.json; summary-2026-12-15.json lists trial aggregates.

The original main-listen-bridge run used two batches per renderer (the only script difference was trial < 2 rather than trial < 1). All1200 submissions accepted. Classic19.8,18.3/s; Vue14.3,11.4/s. A comparison-container startup overlapped the Vue trials, so these rate differences are not causal renderer evidence.

## Matched flag comparison

A temporary container was created separately for each flag state, with identical image, frontend/devtools mounts, --network host, localhost:8189, CPU/multi-user settings and fresh backend user/history state. Run only one comparison container at once. Example:

    docker run -d --name comfyui-factory-listen-compare --network host --mount type=bind,src=/workspace/.factory/dist,dst=/frontend,readonly --mount type=bind,src=/workspace/.factory/devtools,dst=/ComfyUI/custom_nodes/ComfyUI_devtools,readonly comfyui-ci-container-local:0.0.29 bash -lc 'cd /ComfyUI && exec python3 main.py --cpu --multi-user --port 8189 --listen --front-end-root /frontend'

Wait for GET http://localhost:8189/system_stats to return200, then:

    REPRO_URL=http://localhost:8189 REPRO_LABEL=main-listen-bare node_modules/.bin/tsx .repro/issue-24962/repro.ts

Remove the temporary container with docker rm -f comfyui-factory-listen-compare. Recreate it with exactly the same command but omit --listen. Wait for readiness and run:

    REPRO_URL=http://localhost:8189 REPRO_LABEL=main-loopback-host node_modules/.bin/tsx .repro/issue-24962/repro.ts

Bare --listen defaults to 0.0.0.0,::, verified from core's real argparse parser. Curl resolved localhost to ::1 in that case; without the flag, it connected to127.0.0.1. This reproduces the flag syntax but cannot reproduce the author's unknown browser address or Windows networking.

| Flag | Renderer | Accepted | Submissions/s | Request median/p95 ms |
| --- | --- | --- | --- | --- |
| --listen | classic | 300/300 | 20.7 | 27.9/47.8 |
| --listen | Vue | 300/300 | 17.6 | 30.3/49.7 |
| absent | classic | 300/300 | 11.4 | 40.8/97.8 |
| absent | Vue | 300/300 | 17.7 | 31.2/50.5 |

All1200 matched-comparison submissions returned HTTP200. No1-2/s slowdown observed. The cases were sequential, not interleaved or warmed as a benchmark; the rate differences do not prove that either flag or renderer causes a performance difference. The normal backend on8188 stayed at main and the temporary container was removed after both completed runs.

An earlier additional host-network IPv4-only --listen 0.0.0.0 run ended with exit143 before its fourth trial and final JSON. Its log is preserved locally as main-listen-host.log and excluded from conclusions; the three completed trial rates were20.9,18.6classic and16.5Vue. A premature readiness attempt returned ECONNREFUSED while that container was booting; rerun occurred only after /system_stats returned200. Neither failure was an app bug.

## Existing work and next input

Related closed #13272 and merged #13274 concern redundant queue refresh waiting. Related open #24775 coordinates queue/history performance work. No open PR found that targets #24962's newly reported listen/address mechanism; no PR branch was rerun because this failure did not reproduce. Relevant current submission request is src/platform/queue/submission/queueSubmission.ts:594, reached from src/scripts/app.ts:1972, but no faulty line is established.

The remaining input is the exact browser URL in each flag state, plus the result of keeping --listen enabled and opening literal127.0.0.1 rather than localhost. Do not ask again for the supplied workflow, batch method, startup commands or network recording the author already said they could not obtain.
