// Data-only proposal; there are no renderer, observer or network dependencies.
// Reviewed project-provenance proposal SHA-256: 64c15464ca68c1458dbccae68283e900e4ae848bcbc28aac0b50083d84cb3b1c
export const PROJECT_PROVENANCE_SCHEMA = 'bts.crystal-palace.station-project-provenance.v1';
export const PROJECT_PROVENANCE_SECTION_LABEL = 'Project provenance';

const PUBLISHER = 'Build the Simulation';
const PROJECT_LABELS = Object.freeze({
  'revised-project-exhibit': 'Revised project exhibit',
  'first-party-project-notes': 'Project design notes',
});
const STATION_ID = /^[0-9]{2}-[0-9]{2}$/u;
const NOTE_STATIONS = new Set(['09-12', '14-10', '14-11']);
const SOFTWARE_STATIONS = new Set(['01-01', '01-02', '01-04', '01-05']);
const SRC = [
  ["01-01","KLayout + KiCad + FreeCAD (custom workstation)","software-project",[["revised-project-exhibit","01–01 | BTS mask design console","/simulations/equipment/01-01/revised/","Custom CAD workstation: passive DRC continuity, raster vs vector and verified GDSII export"]]],
  ["01-02","COMSOL Multiphysics / FEBio / NEURON (software station)","software-project",[["revised-project-exhibit","01–02 | Multiphysics workstation","/simulations/equipment/01-02/revised/","Custom station and inert material resistivity lesson with guarded electrical contacts"]]],
  ["01-04","Neuroglancer / CAVE / FIJI (custom workstation)","software-project",[["revised-project-exhibit","01–04 | Connectomics console · synthetic seam review","/simulations/equipment/01-04/revised/","Synthetic orthogonal tile review and tracing; no biological data or remote service"]]],
  ["01-05","SpikeInterface / NWB / Python (custom workstation)","software-project",[["revised-project-exhibit","01–05 | Synthetic signal review","/simulations/equipment/01-05/revised/","Authored workstation for synthetic passive signal review and alignment"]]],
  ["01-06","Custom 19-inch server rack, NAS and UPS","authored-custom-project",[["revised-project-exhibit","01–06 | Archive integrity rehearsal","/simulations/equipment/01-06/revised/","Custom dry rack and local synthetic artifact integrity, no networks or hardware commands"]]],
  ["01-07","BTS-DRAFT Mk I original adjustable table and monitor","authored-custom-project",[["revised-project-exhibit","01–07 | Drafting scale relay","/simulations/equipment/01-07/revised/","Original drafting bench with passive exact dimensions and geometric export"]]],
  ["06-10","Custom PDMS casting and curing bench","authored-custom-project",[["revised-project-exhibit","Custom dry workbench · Paper Projections","/simulations/equipment/06-10/revised/","Custom dry sealed table documentary exterior from existing design source and unrelated art tile"]]],
  ["09-12","Custom three-electrode cell / saline bath","authored-custom-project",[["revised-project-exhibit","09-12 · BTS-CELL-3E Mk II-Dry","/simulations/equipment/09-12/revised/","Authored dry circuit only, no chemistry; open and swapped leads guarded"],["first-party-project-notes","09-12 reference sheet · Mk II-Dry","/equipment-revised/09-12/operator-notes.html","Original dry reference sheet for BTS-CELL-3E Mk II-Dry, not wet chemistry or real instrument operation."]]],
  ["10-14","Custom organ-bath rig with recording and stimulation cuffs","authored-custom-project",[["revised-project-exhibit","Dry Display Fixture · 10-14","/simulations/equipment/10-14/revised/","Original dry block fixture and passive clearance, no circuitry or equipment"]]],
  ["11-10","Custom microLED array test fixture","authored-custom-project",[["revised-project-exhibit","Archived Custom Fixture · Independent Paper Series","/simulations/equipment/11-10/revised/","Original nonfunctional custom figure and physically independent paper arithmetic exhibit"]]],
  ["14-10","Custom motorized flex test rig","authored-custom-project",[["revised-project-exhibit","14-10 · Original dry cyclic bend exhibit","/simulations/equipment/14-10/revised/","Original passive cyclic geometry and synthetic deterministic checkpoint/lineage transfer"],["first-party-project-notes","14-10 · Custom flex exhibit references","/equipment-revised/14-10/operator-notes.html","Original fixture design and evidence for a dry geometry demonstration, not fatigue calibration or a vendor manual."]]],
  ["14-11","Custom temperature-controlled saline aging array","authored-custom-project",[["revised-project-exhibit","14-11 · Dry reliability archive","/simulations/equipment/14-11/revised/","Original static custom case, static read-only dry synthetic signed impedance archives; no actual processing/extrapolation"],["first-party-project-notes","14-11 · Original design and verification","/equipment-revised/14-11/operator-notes.html","Original design and verification notes for a dry reliability archive, not an aging-process model or vendor manual."]]],
  ["15-13","Custom electrode array and auditory stimulation bench","authored-custom-project",[["revised-project-exhibit","BTS · Closed design study · 15-13","/simulations/equipment/15-13/revised/","Unbuilt custom sealed housing derived from original project design, with separate parallelogram art"]]],
  ["15-14","Custom photovoltaic/electrical retinal implant test platform","authored-custom-project",[["revised-project-exhibit","15-14 · unbuilt cabinet concept and detached shape-fit puzzle","/simulations/equipment/15-14/revised/","Unbuilt project concept exterior with detached unrelated rounded-tile fit gallery"]]],
  ["16-02","Custom Faraday cage / patch rig enclosure","authored-custom-project",[["revised-project-exhibit","16–02 | Shielded witness bench","/simulations/equipment/16-02/revised/","Original synthetic low-noise cabinet and passive recorded metric trace; not real protective performance"]]],
  ["16-03","Custom 1800 x 750 x 900 mm steel bench (design choice)","authored-custom-project",[["revised-project-exhibit","16–03 | Precision bench placement review","/simulations/equipment/16-03/revised/","Original working mechanical support/drawer and dry static reaction illustration only"]]],
  ["16-11","Custom wafer cassette, tweezers, vacuum wand and carriers","authored-custom-project",[["revised-project-exhibit","16-11 · Dry Custody Bridge","/simulations/equipment/16-11/revised/","Original fictional dry marker bridge and exclusive position ledger, no physical operations"]]],
  ["16-12","Custom dishes, multiwell plates, tubes, vials and racks","authored-custom-project",[["revised-project-exhibit","16-12 · Dry Index Plate","/simulations/equipment/16-12/revised/","Custom dry inert geometric index carrier and typed identity state, no workflows or wet lab"]]],
  ["16-13","Custom BNC, SMA, USB, triax, FFC and headstage families","authored-custom-project",[["revised-project-exhibit","16-13 · Dry Connector Library","/simulations/equipment/16-13/revised/","Inert custom connector panel, offline mechanical fit and synthetic data handoff"]]],
  ["16-14","Custom pump, regulator, tubing, gauge and manifold families","authored-custom-project",[["revised-project-exhibit","16-14 · Detached Clearance Comparator","/simulations/equipment/16-14/revised/","Custom inert sealed utility exterior and unrelated dry dimensional clearance comparator"]]],
  ["16-15","Custom cabinets, lab stools, PPE, amber glazing and task lamps","authored-custom-project",[["revised-project-exhibit","16-15 · Archive Drawer & Lamp","/simulations/equipment/16-15/revised/","Custom archive cabinet, stool and lamp props; working inert drawer, door, fit and local virtual lighting"]]],
];
const UNRESOLVED = [
  ["04-06","pending-instrument-identity","04-06 is a ReynoldsTech-style author reference without an established maker/model or owner media."],
  ["11-06","exact-commercial-source-unavailable","11-06 passive SDPM7590 historical OEM archive does not currently deliver a PDF; the active-air sibling is not a substitute."],
];

const EXHIBIT_SCOPE = "First-party virtual project documentation. Not a real-instrument photograph or an OEM handbook.";
const SOFTWARE_SCOPE = 'Original workstation exhibit. The register names reference software; no external application launch or installed exact software version is asserted.';
const isId = input => typeof input === 'string' && STATION_ID.test(input);
const isText = input => typeof input === 'string' && input.length > 0 && input.length <= 800;

function bindReviewedSources() {
  const byId = Object.create(null);
  let noteCount = 0;
  let softwareCount = 0;
  for (const [stationId, registerModel, category, sources] of SRC) {
    const isSoftware = SOFTWARE_STATIONS.has(stationId);
    if (!isId(stationId) || Object.hasOwn(byId, stationId) || !isText(registerModel)
      || category !== (isSoftware ? 'software-project' : 'authored-custom-project')
      || sources.length !== (NOTE_STATIONS.has(stationId) ? 2 : 1)) {
      throw new Error('Invalid reviewed project-provenance identity');
    }
    if (isSoftware) softwareCount++;
    const linked = sources.map(([kind, title, href, scope], index) => {
      const isExhibit = index === 0;
      const expectedKind = isExhibit ? 'revised-project-exhibit' : 'first-party-project-notes';
      const expectedPath = isExhibit
        ? '/simulations/equipment/' + stationId + '/revised/'
        : '/equipment-revised/' + stationId + '/operator-notes.html';
      if (kind !== expectedKind || href !== expectedPath || !isText(title) || !isText(scope)) {
        throw new Error('Invalid reviewed project-provenance link');
      }
      if (!isExhibit) noteCount++;
      return Object.freeze({kind, label:PROJECT_LABELS[kind], title, publisher:PUBLISHER, href, scope,
        ...(isExhibit ? {provenanceNote:isSoftware ? SOFTWARE_SCOPE : EXHIBIT_SCOPE} : {})});
    });
    byId[stationId] = Object.freeze({stationId, registerModel, category, sources:Object.freeze(linked)});
  }
  if (Object.keys(byId).length !== 21 || noteCount !== 3 || softwareCount !== 4) {
    throw new Error('Unexpected reviewed project-provenance coverage');
  }
  return Object.freeze(byId);
}

function bindUnresolvedSources() {
  const byId = Object.create(null);
  for (const [stationId, state, note] of UNRESOLVED) {
    if (!isId(stationId) || Object.hasOwn(byId, stationId)
      || Object.hasOwn(PROJECT_PROVENANCE_BY_STATION, stationId) || !isText(state) || !isText(note)) {
      throw new Error('Invalid unresolved project-provenance identity');
    }
    byId[stationId] = Object.freeze({stationId, state, note});
  }
  if (Object.keys(byId).join(',') !== '04-06,11-06') {
    throw new Error('Unexpected unresolved project-provenance coverage');
  }
  return Object.freeze(byId);
}

export const PROJECT_PROVENANCE_BY_STATION = bindReviewedSources();
export const PROJECT_PROVENANCE_BLOCKERS = bindUnresolvedSources();
export const PROJECT_PROVENANCE_COUNTS = Object.freeze({
  stations:21, custom:17, software:4, revisedLinks:21, projectNotesLinks:3, blocked:2,
});

/** Use the exact model from the projected equipment register, not a visible or fallback title. */
export function getProjectProvenance(stationId, registerModel) {
  if (!isId(stationId) || typeof registerModel !== 'string') return null;
  const row = PROJECT_PROVENANCE_BY_STATION[stationId];
  return row && row.registerModel === registerModel ? row : null;
}

/** A blocker has no URL, sources, or fallback content. */
export function getProjectProvenanceBlocker(stationId) {
  return isId(stationId) ? PROJECT_PROVENANCE_BLOCKERS[stationId] ?? null : null;
}

/** Optional exact check if a UI first stores a selected link. This does not navigate. */
export function isReviewedProjectProvenancePath(stationId, registerModel, kind, href) {
  if (typeof kind !== 'string' || typeof href !== 'string') return false;
  return getProjectProvenance(stationId, registerModel)?.sources
    .some(source => source.kind === kind && source.href === href) ?? false;
}
