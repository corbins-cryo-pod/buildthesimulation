# Crystal Palace lighting and rendering

Balanced is the default. On desktop, open **Laboratory Menu → Graphics → Cinematic lighting** for 4096-pixel sun and moon shadows, screen-space ambient occlusion and shafts of sunlight. The last two effects reuse scene depth and the cached shadow map. Cinematic mode also adds live worktop reflections. Unsupported devices fall back to Balanced. Entering immersive VR releases the cinematic render targets and uses the global reflection map. Leaving VR restores the desktop selection.

## Repeat a comparison

Run `npm ci` and `npm run dev`. Open one of these paths on the development server.

| View | Path |
| --- | --- |
| North windows | `/simulations/crystal-palace/?benchmark=reference&graphics=cinematic&hour=14.5` |
| Steel bench | `/simulations/crystal-palace/?benchmark=worktop&graphics=cinematic&hour=14.5` |
| Fern Bank | `/simulations/crystal-palace/?benchmark=fern-bank&graphics=cinematic&hour=14.5` |
| South palms | `/simulations/crystal-palace/?benchmark=palm-walk&graphics=cinematic&hour=14.5` |
| East landing | `/simulations/crystal-palace/?benchmark=branch-garden&graphics=cinematic&hour=14.5` |
| Banyan roots | `/simulations/crystal-palace/?benchmark=root-garden&graphics=cinematic&hour=14.5` |
| Lower ravine | `/simulations/crystal-palace/?benchmark=ravine-garden&graphics=cinematic&hour=14.5` |
| East garden | `/simulations/crystal-palace/?benchmark=glass-garden&graphics=cinematic&hour=14.5` |
| Cascade | `/simulations/crystal-palace/?benchmark=cascade-terrace&graphics=cinematic&hour=14.5` |
| Microfabrication | `/simulations/crystal-palace/?benchmark=cleanroom&graphics=cinematic&hour=14.5` |
| Microfabrication at night | `/simulations/crystal-palace/?benchmark=cleanroom&graphics=cinematic&hour=22` |

Remove `&graphics=cinematic` for Balanced. The benchmark starts in the approved layout with a paused clock and shared edits disabled. The aisle camera was fitted to the pendants, window bays and partition in the reference screenshot. Use a 1381 × 654 canvas for the original framing.

Keep the camera still and let the working model count settle. After 60 warmup frames, the readout below the canvas summarizes 120 intervals between animation callbacks. These include compositor and application time. The draw and triangle counts include all passes and any shadow refreshes. In VR, launch the page over HTTPS, enter immersive mode, hold the view steady, then exit to read the separate headset result. Check both eyes while turning toward the vegetation. Compare median and 95th percentile frame time against 13.89 ms at 72 Hz or 11.11 ms at 90 Hz.

## Light under the canopy

Select **Garden paths → Garden · banyan roots** for a close look from the northeast boardwalk. The viewpoint follows the height of the existing walking surface. The detailed release includes 21 buttresses with branching rootlets, moss and small ferns on the surveyed bark. These add 6,684 triangles across six meshes. Four instanced batches place 496 curled leaves, shed fronds and twigs on dry slopes. Their 30,544 triangles are culled per instance against both eyes.

The cached sun and moon shadow map includes one additional draw on refresh. The batch uses 8,867 sampled leaves, the seven mature palms and 14 nearby trees. Its positions and indices occupy 643,638 bytes for 43,200 triangles. The shadow batch stays fixed when offscreen plants drop out of the visitor's view. The boardwalk receives these shadows and uses a packed texture for grain, relief and roughness. The hillside and forest floor share a second relief map.

Outdoor materials estimate the length of the viewing ray outside the glass cylinder, then adjust haze for altitude, weather and daylight. Add `&weather=rain` to compare the same view during rain. Cinematic mode also weights the existing 16 sunlight samples more strongly in humid air below the canopy. Balanced and VR use the material effect without the fullscreen scattering pass. The fixed reflection panoramas still represent the earlier grove. They omit these small root and litter additions.

### Before and after the forest update

These measurements compare `be1ee43` with the updated garden using Chromium software WebGL. Both captures use Cinematic mode at 1381 × 654 with the same poses and clear skies at 14:30, except for the 22:00 night pair. Only the main camera is counted. Triangle and draw counts exclude shadow refreshes, worktop reflections and post-processing. They do not measure shader cost or headset frame time.

| View | Earlier triangles | Updated triangles | Change | Earlier → updated draws |
| --- | ---: | ---: | ---: | ---: |
| East walk | 1,425,040 | 1,432,878 | +0.55% | 145 → 151 |
| Palms | 1,161,019 | 1,176,393 | +1.32% | 148 → 156 |
| Roots | 642,423 | 646,025 | +0.56% | 89 → 95 |
| Cascade | 1,034,204 | 1,034,204 | 0.00% | 105 → 105 |
| Glass walk | 674,182 | 678,670 | +0.67% | 94 → 99 |
| Fern Bank | 1,246,246 | 1,246,768 | +0.04% | 107 → 110 |
| Ravine | 297,195 | 299,187 | +0.67% | 40 → 42 |
| Aisle | 3,322,109 | 3,332,181 | +0.30% | 526 → 532 |
| Cleanroom | 3,123,182 | 3,133,512 | +0.33% | 519 → 525 |
| Night | 3,123,182 | 3,133,512 | +0.33% | 519 → 525 |

## Earlier garden and reflection measurements

These captures compare the initial photorealism branch (`acf592a`) and the garden and reflection revision (`be1ee43`) in Chromium with software WebGL, clear weather and a 14:30 clock. Main camera counts exclude shadows, fullscreen passes and any worktop refresh. The final column shows the extra equipment geometry on a reflection refresh. Hardware timing still needs measurement.

| View | Previous triangles | Current triangles | Main draws before → after | Reflection triangles / draws |
| --- | ---: | ---: | ---: | ---: |
| Instrument aisle | 4,216,983 | 3,322,109 | 533 → 526 | 34,243 / 33 |
| Steel bench | 2,887,936 | 2,247,700 | 613 → 599 | 39,367 / 40 |
| Microfabrication | 3,985,683 | 3,123,182 | 529 → 519 | 15,119 / 25 |
| Fern Bank | 2,189,793 | 1,246,246 | 110 → 107 | 0 / 0 |
| South palms | 1,568,950 | 1,161,019 | 154 → 148 | 1,850 / 3 |

The Monstera meshes retain the traced outlines and holes at all distances. Only long edges need subdivision. The garden batches test each instance against both headset eyes. The cascade follows the system reduced-motion setting.

## Reflections

On desktop, Balanced and Cinematic use four pairs of Cycles panoramas. The inward faces of the glass and polished metals share one texture array. Projecting reflected rays onto the circular room and blending neighbouring wings reduces sliding at the windows. The sky and lamp weights follow the live clock, weather and light controls. Fast mode and immersive VR use the hall environment.

Cinematic mode overlays a separate reflection of nearby instruments only on the horizontal stainless worktops. It follows the overview meshes and their registered transforms. Fine controls, screen readouts and active simulation details can differ from the working models. The small render target is cached while the camera and equipment stay still. Weather and light changes recolour it without another capture. Construction mode and VR release it. Glass and other metals reflect the fixed scene.

## Rebuild assets

The checked-in assets are ready for the normal site build. With npm dependencies installed, run these commands from the repository root after changes to the fixed shell, permanent lighting or grove. The bakes used Blender 4.3.2.

```sh
blender -b --factory-startup -t 3 --python-exit-code 1 -P scripts/bake_palace_irradiance.py
blender -b --factory-startup -t 2 --python-exit-code 1 -P scripts/bake_palace_probes.py
```

The irradiance volume blends fixed daylight and lamp contributions with live weather and time. Moving instruments sample the field at their new positions. Direct sun and moon shadows and bench contacts update in the browser. The reflection bake includes permanent lighting and exterior trees. It excludes movable furniture and instruments.

If the canopy artwork changes, install the dependencies listed in `scripts/compress-palace-canopy.py` and run it with Python. Headsets that support ASTC can use the mipmapped 6×6 atlas. WebP remains available as a fallback.
