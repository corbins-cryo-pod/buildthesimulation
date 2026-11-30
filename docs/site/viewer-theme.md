# 3D viewer theme audit

The same site toggle controls the stage matte, inspector surfaces and focus labels in light (Vintage Ivory) and dark (Graphite and Brass). Theme is applied without replacing the camera, scene, interaction, or material values. The site stores it in the existing preference; a same-origin embedded viewer sees changes to that preference.

| Surface | Theme path |
| --- | --- |
| Device inspectors and Model Finder | Site tokens plus transparent renders from the live 3D asset, including the original crops and insets |
| Native Three.js model and simulation components | The viewer adapter wraps native renderer construction during compilation |
| Equipment prototypes, phase 4 and revised instruments, and legacy standalone simulations | The static publication pass connects the inlined or packaged renderer to the same theme; downloadable source packs are not rewritten |
| Foundry walkthrough and split inspection views | The host requests a complete redraw on the theme event, including the split gutter; only the matte and viewer chrome change |
| Finger Pathway Atlas | V3 composites the matte after bloom and tone mapping; V4 redraws both cortical panes and their shared gutter, even when idle |
| Raw WebGL Neuropixels studio and Neurotissue | Explicit display-clear integration; Neurotissue's software fallback uses the same background |
| Cochlear anatomy fallback | The software rasterizer uses the same theme matte as its WebGL backend |

Scope: authored photography, atlas textures, scientific overlays and signal or microscopy pixels are not recolored. The existing decorative landing animation continues to show through to the site background. Offscreen framebuffer computations and immersive headset rendering are not restyled. The device datasheet layout is unchanged. Oversized backdrop slabs were removed only in the instrument galleries where the source clearly identifies them as display surfaces, not device geometry. The publication inventory at /viewer-theme-coverage.json enumerates adapted copies, not unique 3D models.

Run the site build and the unit and browser checks in tests/viewer-theme.mjs and tests/viewer-theme-browser.py. Browser QA uses actual captured canvas pixels in both themes, not just the button state.
