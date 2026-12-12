# Crystal Palace · anatomy and handling review

Open **Anatomy atlas** above the Simulation Laboratory, or use the room’s **Hologram controls → Anatomy atlas**. On the workbench branch the atlas is at `/simulations/crystal-palace/anatomy/`. To open a specific example in the room, use **Project in the VR lab** or visit `/simulations/crystal-palace/?anatomy=cortex&level=ultra`.

## Twelve independent models

| Tissue | Tissue scale | Cellular scale | Ultrastructure |
| --- | --- | --- | --- |
| [Retina](../src/lib/crystal-palace/anatomy/retina.js) | Mouse-inspired retina with pigment epithelium, interneurons, photoreceptors, Müller glia and ganglion cells | Rod connecting cilium, basal body and doublets | Ten mature discs with a 35 nm repeat and 4 nm lumen, incisures and rim scaffolds |
| [Cochlea](../src/lib/crystal-palace/anatomy/cochlea.js) | OpenEar ZETA spiral with an illustrative basal window | Inner and outer hair cells, supporting cells, sensory bundles and membranes | Mammalian ribbon, 36 nm vesicles, tethers and afferent ending around an assumed 20 nm cleft |
| [Cortex](../src/lib/crystal-palace/anatomy/cortex.js) | Six neocortical layers with sampled processes and vessels | A dendritic fork with thin, stubby and mushroom spines | Excitatory contact with a modeled 22 nm cleft, vesicles, mitochondrion, postsynaptic density and spine apparatus |
| [Peripheral nerve](../src/lib/crystal-palace/anatomy/nerve.js) | Staggered cuts through five fascicles with connective tissue and vessels | Myelinated axon, Schwann cell ends and a 1 µm nodal gap | Curved paranodal wraps at a nominal 16 nm pitch, junctional bands, cytoskeleton and mitochondrion |

The **Scale, assumptions and sources** drawer links each tissue to its references. The human cochlear spiral follows the existing [OpenEar ZETA reference](../src/lib/cochlear/atlas-reference.json) by [Sieber and colleagues](https://doi.org/10.5281/zenodo.1473724), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). New chamber sweeps, cut faces and nerve bundles are schematic. The small-scale cochlear examples also draw on animal microscopy.

The models are deterministic false-color illustrations. Geometry, sampling density, organelle counts, shapes and some thicknesses are simplified. Selecting another scale opens a separate example, without registration between fields. These are not segmented electron microscopy volumes. Measurements apply to the drawn surfaces only. No anatomy selection edits the notebook, drives a scope input or changes the [21-cable passive experiment](crystal-palace-passive-model.md).

## Desktop and touch review

1. Select a tissue and a scale. Drag to rotate, right-drag or pan with two fingers, and zoom with the wheel or a pinch. The orthographic scale bar updates with zoom.
2. Select any visible structure or its key. **Isolate** hides the rest. **Show all** restores context. Reduce **Depth** to clip the front of the specimen along its original axis, even after rotation. This opens the meshes without capping them.
3. Choose **Measure** and select two surface points. The readout uses the straight 3D chord in the model coordinate frame. The screen line can appear shorter when rotated. A third point starts a new pair. Changing the cut or selected structure clears the pair.
4. Use **Project in the VR lab**. The link carries the tissue and scale. Camera pose, cut, isolation and measurement stay local to the viewer. Use **Anatomy atlas** above the lab to return to the selected plate.

## Quest walkthrough

Use a secure branch build in Quest Browser. An initial desktop check can use `npm run dev` on localhost. Physical headset validation remains open.

1. Try the seated and standing postures. Open **Laboratory Menu → Holograms → Anatomy atlas**, select **Cortex · Ultrastructure** and approach the projector. Confirm the left display gives the model span in biological units even when the projection is resized.
2. In Operate mode use the trigger or index pinch to pick a surface. Check that its name and description appear on the station display. Use **Holograms → Identify & isolate structures**, select **Synaptic vesicles**, reopen the same menu and choose **Isolate selection**. **Show all structures** restores the rest. Try the same model in both hands, then release one hand and turn the other.
3. Choose **Nerve experiment → Handbook**. Grip a marked page arrow or use the middle-finger grab gesture. Pull toward the center until the bar turns green, then release. Reverse before release to cancel. Try the opposite arrow, the original page buttons, moving the title strip, folding and recentering. Repeat with a multi-page saved note. The gesture should leave the record unchanged.
4. While turning a page, aim the other hand behind the sheet. A second action should not start a teleport, move a contact or grab a projection. Interrupt tracking and confirm the current page stays put. Check the same interruption on an instrument panel and verify its previous position returns.
5. At a dial, try the trigger and side grip in each order. Release them in both orders. Confirm the first gesture owns that hand until released, the dial does not stick and the other hand stays independent. Check controller feedback and reach with both posture settings.
6. Return to the passive experiment. Pin a reference, rotate the cuff, project both sections and select a fiber. Save and reopen a run. At 09-05 check that a real patch gesture takes precedence over the synthetic MODEL overlay. Exit and re-enter VR. Check frame pacing during model changes, close inspection and multiple simultaneous projections.

## Rendering and regression checks

Geometry is built on demand in a module worker and transferred as indexed typed arrays. A local builder covers browsers without workers. Each plate uses six or seven opaque structure meshes. The optional depth shading pass runs only in the separate atlas with a fine pointer and at most two million drawing-buffer pixels. The room keeps its own renderer and lighting. Multiple projections consume additional GPU memory until removed.

Run `node --test tests/anatomy-*.mjs tests/research-*.mjs tests/palace-*.mjs tests/bnc-*.mjs` for focused regression checks. The tests exercise surface measurements, ray selection, worker cancellation, isolation, independent disposal, page gestures, interrupted grips, instrument input ownership and saved placements. Synthetic controller tests cannot assess headset comfort, tactile feedback or actual frame rate.
