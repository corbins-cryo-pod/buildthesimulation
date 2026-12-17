/**
 * Register a frozen *visual input* from the parafoveal laboratory in the
 * original whole-array simulator. Nothing here relabels cells, fields, or
 * predictions between the left-eye tissue and the legacy right-eye grid.
 */
import { placePoint, retinalToVisual, sampleRaster } from "./coordinates.mjs";

const modes = Object.freeze({
  argus: "electrical",
  prima: "photovoltaic",
  opto: "optogenetic",
  hybrid: "hybrid",
});
export function arrayTechnology(mode) {
  if (Object.hasOwn(modes, mode)) return modes[mode];
  if (Object.values(modes).includes(mode)) return mode;
  throw Error("No whole-array benchmark exists for this interface. Use the local field model.");
}
export function localMode(modality) {
  return Object.keys(modes).find(key => modes[key] === modality);
}

const WIDTH = 270, HEIGHT = 160;
export const FRAME_SCALES = Object.freeze({
  native: { widthDeg: 0.94, centerDeg: 3.4, fieldDeg: 8 },
  projected: { widthDeg: 8, centerDeg: 0, fieldDeg: 8 },
  wide: { widthDeg: 20, centerDeg: 0, fieldDeg: 20 },
});

// Sample once. A new video frame or moving bar cannot perturb a comparison
// while the array solver runs. Positive screen y points down.
export function captureVisionFrame(sample, label) {
  if (typeof sample !== "function") throw Error("Select a frame in the visual laboratory first.");
  const values = new Float32Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; ++y) {
    for (let x = 0; x < WIDTH; ++x) {
      const value = sample(175.5 + x, -79.5 + y);
      if (!Number.isFinite(value)) throw Error("The selected frame has missing light samples.");
      values[WIDTH * y + x] = Math.min(1, Math.max(0, value));
    }
  }
  return {
    values, label: (typeof label === "string" && label.trim().slice(0, 96)) || "Current stimulus",
  };
}

// Piecewise constant source pixels, area averaged onto the destination.
// Black outside the rectangular crop. The square raster avoids the original
// image engine's center crop. Rerunning a saved experiment requires only this
// self-contained raster, not the original photo or video.
export function projectVisionFrame(frame, scale) {
  if (!Object.hasOwn(FRAME_SCALES, scale)) throw Error("Choose an array image scale.");
  const spec = FRAME_SCALES[scale];
  const step = spec.widthDeg / spec.fieldDeg;
  const left = WIDTH * (0.5 + spec.centerDeg / spec.fieldDeg - step / 2);
  const top = (WIDTH - step * HEIGHT) / 2;
  const values = new Array(WIDTH * WIDTH).fill(0);
  for (let y = 0; y < HEIGHT; ++y) {
    const y0 = top + y * step, y1 = y0 + step;
    for (let x = 0; x < WIDTH; ++x) {
      const x0 = left + x * step, x1 = x0 + step;
      const value = frame.values[y * WIDTH + x];
      if (!value) continue;
      for (let j = Math.floor(y0); j < Math.ceil(y1); ++j) {
        const h = Math.min(y1, j + 1) - Math.max(y0, j);
        for (let i = Math.floor(x0); i < Math.ceil(x1); ++i) {
          const w = Math.min(x1, i + 1) - Math.max(x0, i);
          const k = j * WIDTH + i;
          values[k] = Math.min(1, values[k] + value * w * h);
        }
      }
    }
  }
  return {
    stimulus: "image",
    customImage: { width: WIDTH, height: WIDTH, values },
    frames: null, motion: false, frameIndex: 0, contrast: 1,
    fieldDeg: spec.fieldDeg, offsetXDeg: 0, offsetYDeg: 0, zoom: 1,
  };
}

// The reference engine reports electrical contacts and network samples in
// retinal coordinates. PRIMA pixel centers are in local device coordinates.
// Keep every site in device order, even if the upright scene clips its center.
export function fieldMarkers(result, optical = false) {
  const { config, scene, photovoltaic, electrical, neural } = result;
  const span = scene.fieldDeg;
  let all, item, quantity, note, fields, layer;
  function point({ id, xUm, yUm }, index, lit, values) {
    const { xDeg, yDeg } = retinalToVisual(xUm, yUm);
    const x = 0.5 + xDeg / span, y = 0.5 - yDeg / span;
    const inFrame = x >= 0 && y >= 0 && x < 1 && y < 1;
    const center = inFrame ? sampleRaster(scene, xDeg, yDeg, span) : null;
    return { id, index, x, y, xDeg, yDeg, xUm, yUm, lit, values, inFrame, center };
  }
  if (photovoltaic) {
    layer = "photovoltaic";
    item = "pixel centers";
    quantity = "positive weighted light input";
    note = "Light is averaged over the pixel aperture and weighted. The signed electrode current is sampled halfway through the final optical pulse. The background shows the input before any projector shift.";
    fields = [
      ["illumination", "Weighted light", "fraction"],
      ["photocurrentUa", "Photocurrent", "µA"],
      ["snapshotCurrentUa", "Electrode current", "µA"],
    ];
    all = photovoltaic.geometry.pixels.map((pixel, i) => {
      const { xUm, yUm } = placePoint(pixel, config.placement);
      const m = photovoltaic.physics.pixelMetrics[i];
      return point({ id: pixel.id, xUm, yUm }, i, m.illumination > 0,
        [m.illumination, m.photocurrentUa, m.snapshotCurrentUa]);
    });
  } else if (electrical && !(optical && config.modality === "hybrid")) {
    layer = "electrical";
    item = "contact centers";
    quantity = "positive encoded amplitude";
    note = "Amplitude includes any current budget. A contact with a positive command can miss the simulated time window. The pulse count reflects that window.";
    if (config.inputMode === "shared")
      note = "The encoder samples five points around the contact center. " + note;
    fields = [
      ["drive", "Encoder drive", "fraction"],
      ["amplitudeUa", "Amplitude", "µA"],
      ["pulseCount", "Pulses", ""],
    ];
    all = electrical.contacts.map((p, i) => point(p, i, p.amplitudeUa > 0,
      [p.drive, p.amplitudeUa, p.pulseCount]));
  } else {
    layer = "optical";
    item = "network samples";
    quantity = "modeled illumination";
    note = "These are sample locations in the ganglion grid. Target irradiance includes attenuation at the selected cell layer. The response includes all active inputs.";
    const recruitment = config.fidelity === "recruitment";
    fields = [
      ["incidentMwMm2", "Projected irradiance", "mW/mm²"],
      ["targetMwMm2", "Target irradiance", "mW/mm²"],
      [recruitment ? "recruitment" : "rateHz", recruitment ? "Recruitment" : "Firing rate",
        recruitment ? "unitless" : "spikes/s"],
    ];
    all = neural.cells.map((p, i) => point(p, i, result.drive.optical[i] > 0,
      [result.drive.incidentLight[i], result.drive.optical[i], neural.response[i]]));
  }
  return {
    all, markers: all.filter(p => p.inFrame), count: all.length,
    lit: all.filter(p => p.lit).length, item, quantity, fields, layer, note, span,
    experimentId: result.experimentId, modality: config.modality,
  };
}

// Only IDs originate in imported files. Prefix formula-like IDs and quote
// embedded punctuation so that these cells remain text in spreadsheets.
export function sitesCsv(sites) {
  const id = value => '"' + String(value).replace(/^[=+@-]/, "'$&").replaceAll('"', '""') + '"';
  const rows = [
    ["site", "experimentId", "modality", "layer", "fieldDeg", "inFrame", "visualXDeg", "visualYDeg",
      "retinalXUm", "retinalYUm", "centerLuminanceFraction", ...sites.fields.map(([key]) => key)],
    ...sites.all.map(p => [
      id(p.id), sites.experimentId, sites.modality, sites.layer, sites.span, p.inFrame,
      p.xDeg, p.yDeg, p.xUm, p.yUm, p.center, ...p.values,
    ]),
  ];
  return rows.map(row => row.join(",")).join("\r\n") + "\r\n";
}
