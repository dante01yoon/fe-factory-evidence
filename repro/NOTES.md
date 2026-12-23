# Preview 3D (Advanced) standalone reproduction

Frontend 1.63.0 at main fc7fee39342e508a50f94c80d81f3a8412f47f2e and fix 2853d6b697eb9d1917695dfbe826f8374251946f. ComfyUI 0.48.0 (CPU, multi-user), Chromium 153.0.8010.12 with software WebGL, Debian 13. No third-party node packs installed. Factory-bundled ComfyUI_devtools is present.

Place repro.ts in .repro/issue-25945 in the frontend checkout and run:

```sh
. /workspace/.swarmhost-env
bash /workspace/.factory-start.sh
REPRO_LABEL=local node_modules/.bin/tsx .repro/issue-25945/repro.ts
```

The sole browser graph node is the real backend-defined Preview3DAdvanced node. The script uploads the repository's animated triangle GLB and injects Load3DAdvanced only into the API prompt as a model-free provider. The backend executes both core nodes and emits a real executed event. The harness forwards WebSocket execution messages after the frontend registers the submitted job, so a 10 ms local execution cannot beat that registration.

The result-viewer list at src/extensions/core/load3d/nodeTypes.ts:6 omitted Preview3DAdvanced. The lazy extension therefore never registered its execution handler when this was the only 3D node in the browser graph. On main, the backend emitted one GLB, the handler was undefined, and there were zero GLB requests. The fix added the node to that list. After rebuilding, the handler was a function, the GLB request returned HTTP 200, and the node rendered the triangle.

Red: pnpm test:unit src/extensions/core/load3d/load3dLazy.test.ts
Green: pnpm test:unit src/extensions/core/load3d
