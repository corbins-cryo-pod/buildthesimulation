# Simulation pages

Use [Optogenetics](../src/pages/simulations/optogenetics/index.astro) as the working example. The [shared stylesheet](../src/styles/laboratory.css) and [components](../src/components/laboratory/) are opt-in. Each laboratory owns its experiments, rendering, calculations, and file formats.

## Starting a page

For a route at `src/pages/simulations/<name>/index.astro`, start with the smallest set of components the experiment needs.

```astro
---
import Laboratory from '../../../components/laboratory/Laboratory.astro';
import ChapterIndex from '../../../components/laboratory/ChapterIndex.astro';
import SectionLinks from '../../../components/laboratory/SectionLinks.astro';
import ExperimentGuide from '../../../components/laboratory/ExperimentGuide.astro';
const chapters = [
  { id: 'experiment', label: 'Experiment', href: '#experiment' },
  { id: 'methods', label: 'Methods', href: '#methods' }
];
---
<Laboratory title="Example Laboratory" description="Compare recordings across trials.">
  <Fragment slot="references">
    <ExperimentGuide>
      <p>Choose a trial and compare its recording with the reference.</p>
      <a href="#methods">Model assumptions</a>
    </ExperimentGuide>
  </Fragment>
  <ChapterIndex label="Laboratory chapters" chapters={chapters} />
  <SectionLinks label="Experiment sections" links={[
    { href: '#settings', label: 'Settings' },
    { href: '#recordings', label: 'Recordings' }
  ]} />
  <article class="lab-work">
    <section id="experiment">
      <h2 class="lab-heading">Experiment</h2>
      <div id="settings" class="lab-tools"><slot name="controls" /></div>
      <div id="recordings" class="lab-plot"><slot name="plot" /></div>
    </section>
    <section id="methods"><h2>Methods</h2><slot name="methods" /></section>
  </article>
</Laboratory>
```

Replace the example slots with the lab's existing controls, plot, and model notes. A single experiment may only need the title and the work area. Use the references slot for a guide, documentation or downloads. The guide uses a native dialog with Escape, focus return and a visible close button.

## Navigation and state

- Use chapter links for separate pages or ordinary section anchors. For separate pages, pass `current` as the active chapter ID.
- For mutually exclusive experiments, omit `href` and provide `controls` with the associated panel ID. `ChapterIndex` emits buttons with `id="tab-…"`, `data-chapter`, `aria-controls` and an initial `aria-pressed` state. Update pressed states, panel visibility and any per-chapter `SectionLinks` together in the existing workspace handler. Keep cancellation and playback decisions there.
- Make a bookmarked section reopen the correct panel and collapsed controls. Preserve browser history, keyboard focus and existing URLs. The sticky index measures its height for anchor offsets. See [Optogenetics navigation](../src/lib/optogenetics/workspace.js) for an example.
- The page inherits the main site theme. Canvas renderers should read `document.documentElement.dataset.theme` at startup and redraw on `bts:themechange` without resetting the experiment.

## Presentation

Use one compressed Bodoni heading, the site's Century text and its heading face for instrument labels. Leave the global masthead and theme control to `Laboratory`. Start with the experiment. Put assumptions next to the relevant result and detailed methods in a guide, disclosure or chapter. Reserve illustrations for figures that explain the model or respond to a control.

| Class | Use |
| --- | --- |
| `.lab-work` | Controls, labels, forms, tables and disclosures |
| `.lab-heading`, `.lab-tools` | Heading and compact controls that wrap |
| `.lab-action` | Primary run or calculate button |
| `.lab-plot` | Responsive SVG with legible axes and units |
| `.lab-metrics` | Readouts with a label in a span and a value in strong inside each div |
| `.lab-scroll` | Local scrolling for wide data tables |
| `.lab-exports` | File actions with the label first |

Keep instrument-specific layout, axes, units and data colors under a lab-specific class. Use `--lab-hair`, `--lab-wash`, `--lab-blue`, `--lab-warm` and `--lab-alert` for rules, shading and accents. Pair colors with labels or line styles.

## Migrating a laboratory

1. Record existing URLs, modes, controls, default results, downloads, licenses and numerical checks. Keep the original calculation paths.
2. Adopt the shell, then the navigation and shared control styles. Keep per-lab CSS scoped. Check for a conflicting static index before adding an Astro route.
3. Test keyboard access, both themes, direct links, Back and Forward, narrow phones and a wide desktop. Check that the sticky index clears focused controls and inspect plots after resizing.
4. Run the original tests. Compare a known trial, cancellation, replay, validation errors, and file round trips before and after. If the lab has a standalone copy, test it offline as well. See [the Optogenetics checks](../workbench/optogenetics/docs/DEPLOYMENT-V03.md).
