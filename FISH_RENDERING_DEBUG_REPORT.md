# Fish School Rendering Debug Report

## A. Root cause

The primary failure was **occlusion by the page UI, not a WebGL resize or shader failure**.

Banner-triggered schools use `spawnInView: true`. Before the fix, their center was placed at `x = +/- 0.4 * viewport.width` in world coordinates. With this scene's perspective camera, the z=0 plane maps approximately one world unit to one CSS pixel. Thus, for a 1300-pixel-wide viewport, the school center projected to x=130 or x=1170: directly under the left and right side panels. Those panels have `z-index: 2`; the fixed fish canvas has `z-index: 1`. The panels therefore painted over the schools.

The reported DevTools behavior is explained when docking DevTools narrows the page below the 1024-pixel responsive breakpoint: the side panels move out of those screen positions, exposing the same canvas. The resize also changes the R3F viewport and causes the school setup to be recalculated. I did not open Chrome DevTools itself; I reproduced the relevant viewport/layout transition with browser viewport resizing.

There was also a separate lifecycle issue: `createSchool()` allocated geometry, materials, and an `InstancedMesh` inside `useMemo`. React StrictMode can invoke render-time memo calculations more than once in development, but the discarded school did not get the committed component's cleanup. I moved resource creation into an effect with matching disposal. This is a cleanup fix, not the visibility root cause.

## B. Evidence

### Layout and projection

- The fish container is fixed to the viewport and has `z-index: 1` in [FishSwimmer3D.css](./src/styles/FishSwimmer3D.css); `.side-panel` and `.center-panel` use `z-index: 2` in [App.css](./src/App.css).
- Before the fix, at 1300x800, the banner-spawn x positions were 130 and 1170 CSS pixels, with screen y=220. Browser hit testing at those points returned a side-panel button (`✓ Tonics`) and the login button, respectively.
- At 980x700, the responsive layout had moved the side panels below the initial spawn row. Hit testing at x=98 and x=882 returned the transparent `.center-panel` wrapper rather than a side-panel control. [App.css](./src/App.css) applies this layout at `max-width: 1024px`.
- After the fix, the deterministic 1300x800 test projected the school center to x=455 or x=845, y=220. At x=455, hit testing returned the central wheel's SVG rather than a side-panel button; the school was visible through that central artwork.
- A second deterministic post-fix click at 980x700 also rendered the selected school; the canvas and CSS viewport both measured 980x700.

For the 1300x800 run, the selected school (`mackerelSchool`) had an initial world-space center of `[-195, 180, 0]` when moving right. The opposite direction mirrors the x coordinate. The school also has the configured per-fish spawn spread. With a 35-degree vertical field of view, the camera setup places the z=0 plane at the viewport's CSS-pixel scale. The computed camera values for this run are aspect 1.625 and z approximately 1268.6; the configured near/far planes are 0.1 and 5000.

The browser reported a 1300x800 CSS canvas and 1300x800 drawing buffer at device pixel ratio 1. At 980x700, the canvas likewise matched the CSS viewport. This does not establish behavior on every high-DPI device, but there was no initial zero-size canvas or stale viewport in these runs.

### Rendering pipeline

- Development console output confirmed the banner event and selected school, e.g.:

  ```text
  [FishSwimmer3D] banner requested mackerelSchool
  [FishSwimmer3D] created mackerelSchool school (70)
  ```

- With the pre-fix off-screen/covered automatic route, development override `?fish=mackerelSchool` rendered a school made from the GLTF models. This exercises the same `InstancedMesh` and instanced swim-material path.
- After the fix, the banner-click test rendered the instanced school while `.fish-swimmer` elements were forcibly hidden in the test page. This isolated the 3D school from the separate 2D fish system.
- No shader compilation error or page error was observed in the targeted browser runs. A WebGL2 context was available and `gl.getError()` returned `NO_ERROR` in the initial check. That error check alone does not prove shader correctness; visible output from the actual instanced GLTF shader is the stronger evidence.
- The [fishSchool.js](./src/lib/fishSchool.js) update code sets instance matrices and the custom phase attribute dirty, uses `mesh.count = kd.ids.length`, and disables frustum culling for the instanced mesh. The visible school confirms that this path produces draw output in the tested browser.

One attempted canvas `readPixels` check returned zero bytes. The renderer does not preserve the drawing buffer by default, so that post-render readback was not evidence that the scene was blank. Screenshots and visible output were used instead.

## C. Experiments

1. **Traced event, scene, camera, CSS, and instancing code.** [TitleBanner.jsx](./src/components/TitleBanner.jsx) calls `requestRandomFishSchool`; that event selects a configured school and sets `spawnInView`. Camera setup derives its aspect and distance from R3F's `size`. The shader patch in [fishSwim.js](./src/lib/fishSwim.js) replaces `<begin_vertex>` but leaves Three.js's later project/instancing chunks intact.
2. **Checked school model assets.** A sample of the GLBs examined had a single mesh, one material, custom `_FIN`/`_PIVOT` attributes, and no mesh-node transforms. This was not an exhaustive audit of every model.
3. **Forced a school through the development override before changing code.** `?fish=mackerelSchool` rendered the school after it crossed into view, showing that the GLTF instancing/custom shader pipeline can render without a resize.
4. **Clicked the banner before the fix.** The event and school-creation logs appeared, but no 3D school was visible in the short captures. At desktop width, hit testing showed that the calculated spawn positions sat underneath the higher-stacking side panels.
5. **Compared viewport layouts.** At 1300x800, the original projected positions landed on side-panel buttons. At 980x700, the responsive breakpoint moved the side panels and those same relative positions were no longer covered. This simulates the layout effect of a docked DevTools resize; DevTools itself was not opened.
6. **Clicked the banner after the fix with deterministic selection.** The browser test temporarily fixed `Math.random` to select `mackerelSchool`, hid the separate 2D `.fish-swimmer` layer, and observed the 3D school at both 1300x800 and 980x700. The 1300x800 canvas was at DPR 1; there were no captured console errors.
7. **Checked automatic spawning.** With the development query override absent, a controlled random value made the normal automatic timer choose `cutlassLine` after its configured 10-second first delay. The school was created and rendered without a banner click.
8. **Checked exit cleanup.** With `?fish=predators`, the browser logged school creation and then `predators removed: exited screen` after the school crossed the viewport. The canvas remained mounted with the persistent fish.
9. **Checked build and existing tests.** `npm run build` compiled successfully. `CI=true npm test -- --watchAll=false --runInBand` passed all 3 suites and 12 tests. `git diff --check` passed.

I did **not** substitute a basic material, run a separate single non-instanced custom-shader comparison, or directly enumerate every instance matrix from the renderer. Those tests were not necessary to identify the overlay cause after the real instanced custom-shader school rendered.

## D. Changes made

### [FishSwimmer3D.jsx](./src/components/FishSwimmer3D.jsx)

1. Moved banner-spawn schools from 40% of the viewport width off the center to 15% of the viewport width off the center. This keeps the initial school in the central lane instead of directly behind the desktop side panels:

   ```js
   spawnInView
     ? -direction * viewport.width * 0.15
     : direction * -(viewport.width / 2 + 300)
   ```

   Automatic off-screen spawning is unchanged.

2. Made school construction an effect-owned resource lifecycle instead of allocating it during `useMemo`. The effect now disposes the exact school it created during dependency changes, StrictMode effect replay, and unmount:

   ```js
   useEffect(() => {
     const instance = createSchool(schoolOptions.options);
     setSchoolSetup({ ...schoolOptions, instance });
     return () => instance.dispose();
   }, [entry.type, schoolOptions]);
   ```

   Construction errors are stored and re-thrown during render so the existing `FishErrorBoundary` still handles them. The animation loop and exit detection guard against the initial state before the effect has created a school.

3. Did not change [fishSchool.js](./src/lib/fishSchool.js), [fishSwim.js](./src/lib/fishSwim.js), the GLTF models, the Canvas configuration, or the banner event mechanism.

### [FISH_RENDERING_DEBUG_REPORT.md](./FISH_RENDERING_DEBUG_REPORT.md)

Added this report with the evidence, experiments, changes, reproduction steps, and remaining questions.

## E. Why DevTools made the fish appear

On a desktop viewport wider than 1024 CSS pixels, the old banner-spawn formula placed fish at screen x≈10% or x≈90%. The left/right panels occupied those positions and were stacked above the fish canvas. Docked DevTools reduces the page's CSS viewport. If that crosses the 1024-pixel breakpoint, the page moves the side panels below the center content, uncovering the fish. R3F also responds to the resize; the school setup depends on viewport width and height, so it is recalculated.

This accounts for the observation without requiring DevTools to repair WebGL, trigger a missing render loop, or fix the shader. The exact breakpoint crossed by the user's browser remains dependent on their display and DevTools docking width.

## F. Remaining concerns

- Verify on the user's actual Chrome window and display dimensions, including the exact docked DevTools width. The automated test simulated viewport resizing, not a real DevTools panel.
- The fix keeps the initial spawn in a central lane using a proportional offset. Other page layouts or future changes to panel widths may justify deriving a safe spawn region from layout rather than using a ratio.
- A browser run surfaced a `THREE.WARNING: Multiple instances of Three.js being imported.` warning in the tooling event stream. It was not correlated with shader errors or the invisible-school behavior and was not investigated as part of this fix.
- The rendered models and custom instanced shader were tested in Chromium/WebGL2 here; other browsers, GPUs, WebGL1, and high-DPI configurations were not tested.
- No fish-specific automated tests currently cover spawn projection, occlusion, or effect cleanup.

## G. Reproduction and verification

### Original behavior

1. Start the app with `npm start` and open it in a desktop Chrome viewport wider than 1024 CSS pixels.
2. Click the title banner. Development logs show the banner request and school creation; the initial school is placed at 10% or 90% of the viewport width, under the side panels.
3. Dock DevTools and reduce the viewport below 1024 pixels. The responsive layout moves the panels; the viewport resize also causes R3F to recalculate the school setup.

### Fixed behavior

1. Start the updated app with `npm start` at a desktop viewport wider than 1024 pixels.
2. Click the title banner. The school starts at 35% or 65% of the viewport width and is visible in the central lane without opening DevTools.
3. Wait for the school to traverse the screen; it should be removed with the existing exited-screen logic.
4. To check a deterministic school in development, use `?fish=mackerelSchool` or `?fish=predators`. Automatic spawning remains enabled when no `fish` query override is present.

## H. Questions for a second opinion

1. Is a 15%-of-viewport center offset the right long-term spawn rule, or should the UI expose a measured safe region for background animations?
2. Does the observed multiple-Three.js-instances warning indicate a separate dependency/import issue that should be resolved?
3. Should fish schools remain visible behind the translucent center wheel while passing behind peripheral panels, or should movement avoid occluded UI regions entirely?
