# Issue 25221

Tested frontend 1.63.0 at 87bab92f49, real ComfyUI 0.48.0 CPU/multi-user, Chromium 153.0.8010.12, Debian 13 Linux. No third-party packs installed. Setup's ComfyUI_devtools and core websocket helper present. Author did not specify a frontend version; screenshots and December 22 follow-up were read.

Run `. /workspace/.swarmhost-env` then `node_modules/.bin/tsx .repro/issue-25221/repro.ts` from `/workspace/frontend`, with these files copied into that directory. The script enables Nodes 2.0 and dark palette, creates UNETLoader at width 270, assigns a synthetic long filename, then measures label and tooltip. No models downloaded or executed.

Measured label width 8 px, padding 8 px, text width 63 px. Tooltip contains unet_name and the complete synthetic filename. The row still hides the label. PR #24770 merged as 2e5f31164c, and tags v1.62.1, v1.62.2, v1.62.3, v1.63.0 contain that commit. It restores hover access, not persistent label visibility or the broader layout requested. No claim that all of the issue is fixed, and no closure planned. Question asks current version and recording only if hover access remains broken.

Owning row label is `src/renderer/extensions/vueNodes/widgets/components/layout/WidgetLayoutFieldLabel.vue:24`; the flex/truncate classes allow zero text width. SharedNodeTooltipTrigger.vue:44 detects hidden headings and makes the name available in the row tooltip. No code change for this issue.

Approved needs-info comment posted at https://github.com/Comfy-Org/ComfyUI_frontend/issues/25221#issuecomment-7965483454 . No issue closure or frontend code change. The question asks the current frontend version and a recording only if hover access remains broken after the merged tooltip change. Backend and checkout restored to origin/main after triage.
