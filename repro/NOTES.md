# Issue 26157 · Incognito follow-up

Each run launched a fresh Chromium browser context. The backend was ComfyUI
0.48.0 (CPU, multi-user) on Debian 13, with templates 0.11.130 and bundled
devtools only. Chromium 153.0.8010.12 used a 1920×1080 CSS viewport at device
scale 2. Nodes 2.0 and the Dark palette were enabled. The source and target
node definitions returned by `/api/object_info` matched the reporter's.
The workflows were opened without image previews and were never executed.

The reported link is Create Bounding Boxes `elements` → FLUX 3 Image Layout
Prompt `element`. The script records signed CSS-pixel offsets from the
rendered link endpoints to the socket centers. The maximum absolute offset
across both endpoints and axes is reported. The relevant geometry entry
point is `src/renderer/core/canvas/litegraph/slotCalculations.ts:172`. No root
cause or fixing commit was established.

Restore the evidence to `.repro/issue-26157/`, serve the build with
`bash /workspace/.factory-start.sh`, then run from the frontend root:

```bash
. /workspace/.swarmhost-env
REPRO_CASE=gallery REPRO_ZOOM=100 REPRO_BUILD=check-gallery node_modules/.bin/tsx .repro/issue-26157/repro.ts
REPRO_BUILD=check-attachment node_modules/.bin/tsx .repro/issue-26157/repro.ts
```

The attachment case uses the reporter's graph with missing-image placeholders.
The template case uses **Just open** in the Templates gallery.

| Frontend | Commit | Gallery at 100% canvas zoom | Attachment at ~58% canvas zoom |
| --- | --- | ---: | ---: |
| Main 1.63.0 | `3fe55e827ac2fb88d1e5da2548d0ba13f208a6c0` | 0 CSS px | 0.00477895 CSS px |
| 1.62.4 | `b1d5de2f2c797da7dd2d18bdf5dd73eb3aabd92a` | 0 CSS px | 0.00477895 CSS px |

The reporter saw the offset in Incognito on desktop Chromium 156 with GNOME
scaling at 200%, ComfyUI 0.50.0, and templates 0.11.145. Emulated device scale
does not reproduce the host compositor. This run did not establish which
environment difference accounts for the mismatch.
