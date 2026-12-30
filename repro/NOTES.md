# Issue 26215

The report used frontend 1.63.0 at c1f9e65 in Storybook on macOS with Chrome 159. This reproduction exercises the same navigation item in Settings, on frontend main 1.63.0 at 4beea4c1845cbb30107427b0ef1b5ee010ec8a2a, on real ComfyUI 0.48.0 (CPU), Debian 13, headless Chromium 153.0.8010.12. The setup includes its bundled ComfyUI_devtools helper. No issue-specific packs were installed.

In a frontend checkout that is being served at localhost:8188, put this directory at .repro/issue-26215/ and run:

```bash
. /workspace/.swarmhost-env
node_modules/.bin/tsx .repro/issue-26215/repro.ts
```

The script opens Settings, starts at the search box and tabs through the number of available categories. It tests Enter and Space after keyboard navigation and uses a mouse click as a control. Set REPRO_BUILD=fixed for the fixed build output name.

The root cause is that NavItem.vue renders a div with a button role and no tab stop or native activation (line 4 on main). NavTitle.vue uses a clickable div for collapsible headings (line 2 on main). These are the components that own the interactions.

Fixed source commit `1e5ed231f239e6edf7f79a67bd5c9b4f2ac6a929`. The focus sequence reached 9 of 9 Settings categories. Enter selected User and Space selected Comfy, each from its focused category. Clicking User also succeeded. On main Tab reached 0 of 9 categories and neither activation changed the selected category.

Component check: `pnpm --filter @comfyorg/design-system test src/components/navigation`. The three new cases failed on unchanged main and the full set of four passed on the branch. Settings and Templates consumer tests passed (56).
