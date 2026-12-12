# Crystal Palace lighting and rendering

Balanced is the default. On desktop, open **Laboratory Menu → Graphics → Cinematic lighting** for 4096-pixel sun and moon shadows, screen-space ambient occlusion and shafts of sunlight. The last two effects reuse scene depth and the cached shadow map. Unsupported devices fall back to Balanced. Entering immersive VR releases the cinematic render targets and uses the global reflection map. Leaving VR restores the desktop selection.

## Repeat a comparison

Run `npm ci` and `npm run dev`. Open one of these paths on the development server.

| View | Path |
| --- | --- |
| North windows | `/simulations/crystal-palace/?benchmark=reference&graphics=cinematic&hour=14.5` |
| Microfabrication | `/simulations/crystal-palace/?benchmark=cleanroom&graphics=cinematic&hour=14.5` |
| Microfabrication at night | `/simulations/crystal-palace/?benchmark=cleanroom&graphics=cinematic&hour=22` |

Remove `&graphics=cinematic` for Balanced. The benchmark starts in the approved layout with a paused clock and shared edits disabled. The aisle camera was fitted to the pendants, window bays and partition in the reference screenshot. Use a 1381 × 654 canvas for the original framing.

Keep the camera still and let the working model count settle. After 60 warmup frames, the readout below the canvas summarizes 120 intervals between animation callbacks. These include compositor and application time. The draw and triangle counts include all passes and any shadow refreshes. In VR, launch the page over HTTPS, enter immersive mode, hold the view steady, then exit to read the separate headset result. Check both eyes while turning toward the vegetation. Compare median and 95th percentile frame time against 13.89 ms at 72 Hz or 11.11 ms at 90 Hz.

In Chromium with software WebGL, the main camera pass alone produced these results at 14:30. They exclude shadow refreshes and fullscreen passes. Hardware timing still needs measurement.

| View | Working models | Original triangles | Cinematic triangles | Draws before → after |
| --- | ---: | ---: | ---: | ---: |
| Aisle | 29 | 6,168,637 | 4,216,983 | 530 → 533 |
| Microfabrication | 47 | 5,982,529 | 3,985,683 | 526 → 529 |

## Rebuild assets

The checked-in assets are ready for the normal site build. With npm dependencies installed, run these commands from the repository root after changes to the fixed shell or approved layout. The bakes used Blender 4.3.2.

```sh
blender -b --factory-startup -t 3 --python-exit-code 1 -P scripts/bake_palace_irradiance.py
blender -b --factory-startup -t 2 --python-exit-code 1 -P scripts/bake_palace_probes.py
```

The irradiance volume blends fixed daylight and lamp contributions with live weather and time. Moving instruments sample the field at their new positions. Direct sun and moon shadows and bench contacts update in the browser. The four local reflection panoramas capture the approved layout and stay fixed during edits.

If the canopy artwork changes, install the dependencies listed in `scripts/compress-palace-canopy.py` and run it with Python. Headsets that support ASTC can use the mipmapped 6×6 atlas. WebP remains available as a fallback.
