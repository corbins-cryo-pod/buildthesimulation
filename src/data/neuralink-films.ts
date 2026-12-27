// Seconds refer to representative preview frames, not boundaries of edits.
type Film = { id: string; name: string; date: string; interval: number; note: string; cues: [number, string, string][] };
export const films: Film[] = [
  {
    id: '4jinl9ykvg8', name: 'Implant Manufacturing', date: '1 Dec 2026', interval: 1,
    note: 'The film cuts between workstations. It gives no scale for the contacts, process order, batch yield or device revision.',
    cues: [
      [3, 'Outer profile', 'A dark circular face sits inside a pale rim. A projecting tab and the lower body are visible in profile.'],
      [10, 'Wafer handling', 'Under amber light, repeated patterns extend across a wafer. The repetition is consistent with batch fabrication.'],
      [14, 'Released array', 'A gloved operator holds a bundle of filaments free of the flat fabrication surface.'],
      [16, 'Thread tips', 'The shafts terminate in narrow loops. Repeated dark marks run back along adjoining shafts. Overlap prevents a reliable channel count.'],
      [20, 'Subassemblies', 'The trays separate pale shells from dark circular pieces. Their position in the tray says little about the final stack.'],
      [28, 'Work cell', 'A machine head moves over rectangular fixtures. The shot alone cannot identify what material is being processed.'],
      [32, 'Registration', 'A magnified view of the circuit appears on the workstation display. It lets an operator compare the positions of small features.'],
      [37, 'Assembly fixture', 'A blue fixture holds the work under magnification. A tool approaches a row of small pads. The joint material is unresolved.'],
      [42, 'Array exit', 'The array extends from one side of a circular assembly. This is the best view of the transition from the package to the flexible fan.'],
      [49, 'Transport fixture', 'Several circular devices sit separately in white rectangular carriers. The rectangular frame surrounds the array during handling.'],
      [58, 'Finished profile', 'Compare the height of the lower body with the much wider upper flange. Perspective rules out measuring a diameter here.'],
    ],
  },
  {
    id: 'jF0t9DdQr7U', name: 'Neuralink 2026', date: '2 Dec 2026', interval: 1,
    note: 'Colored illumination makes the outline easy to follow. It cannot establish enclosure chemistry or sealing performance.',
    cues: [
      [19, 'Magnified assembly', 'A tool approaches the edge of a circular subassembly on a monitor.'],
      [21, 'Mounting holes', 'Look around the perimeter of the illuminated cap for four projecting tabs. The bright ring is interrupted near the edge of the dark face.'],
      [24, 'Batch handling', 'An array of small fixtures occupies a tray. No throughput or inspection result accompanies the shot.'],
      [26, 'Optical head', 'The cut from brain imaging to the robot shows the cluster of optics around its working axis.'],
    ],
  },
  {
    id: 'QJdgHXyJh7M', name: 'Neuralink Overview, Fall 2025', date: '3 Dec 2025', interval: 10,
    note: 'These are presentation slides and demonstrations. Some slides explicitly compare existing hardware with a future design.',
    cues: [
      [760, 'Exploded assembly', 'Compare the named flexible circuit, chassis, coil, ferrite, chips, board and thin-film array with the six functional groups in the PRIME illustration.'],
      [790, 'Recording chip', 'The slide shows a 4 × 5 mm chip and a block diagram. That dimension refers to a silicon die.'],
      [810, 'Spike detection', 'Broadband and filtered traces lead to detected events and then to counts. Follow a single event across those steps.'],
      [860, 'Power and radio', 'The board diagram identifies environmental sensing, the microcontroller, radio and power conversion. The dedicated system on a chip appears in the next-generation row.'],
      [880, 'Wireless power', 'The external charger and receiver coil sit on opposite sides of the scalp in this schematic.'],
      [940, 'Two kinds of pitch', 'The slide tracks smaller spacing at the bond pads and larger numbers of threads. Neither series specifies the longitudinal spacing of recording sites.'],
      [1010, 'Test infrastructure', 'Racks hold repeated test positions. A rack count alone gives no device lifetime or survival curve.'],
    ],
  },
  {
    id: 'FASMejN_5gs', name: 'Neuralink Update, Summer 2025', date: '27 Jun 2025', interval: 10,
    note: 'The presentation moves between implanted hardware, separate stimulation research and prototypes. The version matters at every cut.',
    cues: [
      [2790, 'Stimulation silicon', 'The Blindsight section labels S2 with 1,680 stimulation channels per chip. This number belongs to the stimulation program.'],
      [2820, 'Contact geometry', 'The two thread images compare standard and stimulation designs. The stimulation sites occupy visibly more area.'],
      [3020, 'Insertion cycle', 'The company compares about 17 seconds per thread with 1.5 seconds on a prototype. A cycle excludes much of the operation.'],
      [3160, 'Cartridge assembly', 'A comparison identifies insert molding, a micro-funnel and crimping as changes in how the needle cartridge is manufactured.'],
      [3350, 'Hardware genealogy', 'Early wired research assemblies and round wireless units share a slide. The highlighted lower-right assembly identifies the generation used in the first seven participants.'],
    ],
  },
  {
    id: 'F8p2MamNBgE', name: 'Our First Transdural Procedure', date: '30 Jun 2026', interval: 5,
    note: 'The film mixes animation, a physical model, instrument readouts and clinical footage. The technique still requires access through the skull.',
    cues: [
      [55, 'Surgical animation', 'The animation exposes the cortical surface through a skull opening. Compare the membrane covering that opening in the next shot.'],
      [65, 'Dura preserved', 'A membrane spans the opening. The needle must now cross this layer before the thread can enter cortex.'],
      [155, 'Rehearsal model', 'The demonstrator places a cover over a model brain with red vessels. A window gives access to a limited region.'],
      [185, 'Vessel contrast', 'A branching network emerges in the monochrome image. This view supplies lateral information for planning entry points.'],
      [200, 'Depth measurement', 'In the optical coherence tomography section the two bright interfaces mark the dura and cortical surface. They are separated by a variable gap.'],
      [250, 'Live display', 'The side view labels the dura, subarachnoid space and cortex alongside an overhead image. One view locates the window, the other resolves depth.'],
    ],
  },
  {
    id: 'KO53gwuqZUQ', name: 'Automating Neurosurgery with Robotics', date: '29 Apr 2026', interval: 2,
    note: 'A rehearsal setup helps explain the hardware. It cannot establish the success rate of placements in people.',
    cues: [
      [108, 'Under the head', 'The fine working tool and a larger angled carrier approach the same small working region on the model.'],
      [118, 'Holder', 'The carrier projects from the robot head, holding the array within reach of the insertion mechanism.'],
      [170, 'Relative motion', 'From the side, the implant support and the tool occupy different axes near the curved surface.'],
      [220, 'Optics', 'With part of the cover removed, the lenses and illumination around the insertion path are easier to distinguish.'],
    ],
  },
  {
    id: '_nejC_SaAbw', name: 'Making Needles with Lasers', date: '8 May 2026', interval: 1,
    note: 'This is a magnified tool view. Dimensions and machining tolerances cannot be measured from these frames.',
    cues: [
      [27, 'Needle silhouette', 'A fine shaft widens at its tip in a magnified inspection image.'],
      [33, 'Pickup loop', 'A narrow opening appears against the tool. This is the feature the robot engages to move a flexible thread.'],
      [60, 'Working distance', 'The view widens from the microfeature to the instrument holding the array beneath the optics.'],
    ],
  },
];
