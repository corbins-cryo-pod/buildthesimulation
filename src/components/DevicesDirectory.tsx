import { useEffect, useMemo, useState } from "preact/hooks";

import { AXIS, FORM, REGULATORY, FUNCTION, facetSlug } from "../lib/device-facets.js";
import { groupDeviceCardsForBrowsing } from "../lib/device-browse-groups.js";
import { groupDeviceEntries } from "../lib/device-families.js";
import { downloadCatalogCsv } from "../lib/catalog-csv.js";

import { hasPlate, dedicatedPoster, getPlateRecord } from "../lib/registry-plate/records.js";
import { getDeviceModel } from "../lib/devices/catalog.js";
import { deviceRoutes } from "../lib/device-routes.js";
import { getPicturedEntry } from "../lib/device-photos.js";

const workbenchDevices = new Set(deviceRoutes.map(route => route.slug));

type DevicePhoto = {
  src: string;
  thumbnail: string;
  width: number;
  height: number;
  thumbnailWidth: number;
  thumbnailHeight: number;
  alt: string;
  kind: string;
  caption: string;
  credit: string;
  sourceUrl: string;
  sourceLabel: string;
  license: string;
  licenseUrl: string;
  changes?: string;
  versionNote?: string;
  additionalViews?: DevicePhoto[];
};

type DeviceEntry = {
  title: string;
  slug: string;
  description: string;
  order: number;
  device_id?: string;
  code?: string;
  interface_class?: string;
  status?: string;
  modality?: string;
  website?: string;
  last_updated?: string;
  tags: string[];
  facets?: { axis: string[]; function: string[]; form: string[]; regulatory: string; origin: string };
  hasRecordings: boolean;
  modelPreview?: string | null;
  photo?: DevicePhoto | null;
};

function norm(s: string) {
  return (s ?? "").trim().toLowerCase();
}

function splitCsv(s: string | null) {
  if (!s) return [] as string[];
  return s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function toTitleCase(s: string) {
  // Minimal “display” helper; keep words as-is for multiword labels.
  if (!s) return s;
  return s
    .split(" ")
    .map((w) => (w.length ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

const FACETS = {
  axis: [{ label: "Any", value: "" }, ...AXIS.map(([value, label]) => ({ label, value }))],
  interfaceType: [
    { label: "Any", value: "" },
    { label: "Intracortical", value: "intracortical" },
    { label: "ECoG", value: "ecog" },
    { label: "sEEG", value: "seeg" },
    { label: "Endovascular", value: "endovascular" },
    { label: "PNI", value: "pni" },
    { label: "DBS", value: "dbs" },
    { label: "SCS", value: "scs" },
    { label: "Cochlear", value: "cochlear" },
    { label: "Retinal", value: "retinal" },
    { label: "Auditory brainstem", value: "brainstem" },
    { label: "Chemical sensing", value: "sensing" },
    { label: "Other", value: "other" },
  ],
  directionality: FUNCTION.map(([value, label]) => ({ label, value })),
  formFactor: [{ label: "Any", value: "" }, ...FORM.map(([value, label]) => ({ label, value }))],
  regulatory: [{ label: "Any", value: "" }, ...REGULATORY.map(([value, label]) => ({ label, value }))],
};

// Use the same identity and reconstruction scope as the viewer on each device sheet.
function modelInfo(entry: DeviceEntry) {
  const plate = getPlateRecord(entry.device_id);
  if (!plate) return null;
  const model = getDeviceModel(entry.device_id);
  const kinds: Record<string, string> = {
    "planar-probe": "Penetrating probe",
    "cylindrical-lead": "Implanted lead contact window",
    "nerve-cuff": "Peripheral nerve cuff",
    "flat-cuff": "Peripheral nerve cuff",
    "exposed-wire": "Intrafascicular wire",
    "carbon-row": "Intracortical fiber row",
    "chip-envelope": "Wireless chip package envelope",
    "surface-grid": model?.id.startsWith("neuropixels-") ? "Intracortical recording window"
      : entry.device_id === "BTSD-0006" ? "Intrafascicular contact window" : "Surface contact patch",
    stentrode: "Endovascular stent array",
    connexus: "Cortical microwire module",
    neuralink: "Flexible thread implant",
    utah: "Penetrating array",
    neuropixels: "CMOS recording shank",
  };
  return {
    name: plate.name,
    scope: plate.scope,
    kind: kinds[model?.kind] ?? entry.interface_class ?? "Reference geometry",
    measurement: model?.specs?.[1]?.join(" · ") ?? "",
    dimensions: model?.specs?.flat().join(" ") ?? plate.documented ?? "",
  };
}

export default function DevicesDirectory(props: { entries: DeviceEntry[]; gallery?: boolean }) {
  const { gallery = false } = props;
  const [filterSearch, setFilterSearch] = useState("");
  const [stage, setStage] = useState("");
  const [fabricationOnly, setFabricationOnly] = useState(false);
  const [modelsOnly, setModelsOnly] = useState(false);
  const [recordingsOnly, setRecordingsOnly] = useState(false);
  const [photosOnly, setPhotosOnly] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [query, setQuery] = useState("");
  const [axis, setAxis] = useState("");
  const [iface, setIface] = useState("");
  const [form, setForm] = useState("");
  const [reg, setReg] = useState("");
  const [origin, setOrigin] = useState("");
  const [dir, setDir] = useState<Set<string>>(new Set());

  // Load initial state from URL once.
  useEffect(() => {
    const url = new URL(window.location.href);
    const q = url.searchParams.get("q") ?? "";
    const axis0 = url.searchParams.get("axis") ?? "";
    const iface0 = url.searchParams.get("iface") ?? "";
    const form0 = url.searchParams.get("form") ?? "";
    setReg(norm(url.searchParams.get("reg") ?? ""));
    setOrigin(norm(url.searchParams.get("origin") ?? ""));
    const dir0 = splitCsv(url.searchParams.get("dir"));

    setStage(norm(url.searchParams.get("stage") ?? ""));
    setFabricationOnly(url.searchParams.get("fabrication") === "1");
    setModelsOnly(url.searchParams.get("models") === "1");
    setRecordingsOnly(url.searchParams.get("recordings") === "1");
    setPhotosOnly(url.searchParams.get("photos") === "1");
    setQuery(q);
    setAxis(facetSlug(axis0));
    setIface(norm(iface0));
    setForm(facetSlug(form0));
    setDir(new Set(dir0.map(norm).filter(Boolean)));
    setInitialized(true);
  }, []);

  // Keep URL in sync (shareable filters) without full navigation.
  useEffect(() => {
    if (!initialized) return;
    const url = new URL(window.location.href);

    if (stage) url.searchParams.set("stage", stage); else url.searchParams.delete("stage");
    if (fabricationOnly) url.searchParams.set("fabrication","1"); else url.searchParams.delete("fabrication");
    if (modelsOnly) url.searchParams.set("models", "1"); else url.searchParams.delete("models");
    if (recordingsOnly) url.searchParams.set("recordings", "1"); else url.searchParams.delete("recordings");
    if (photosOnly) url.searchParams.set("photos", "1"); else url.searchParams.delete("photos");
    const q = query.trim();
    if (q) url.searchParams.set("q", q);
    else url.searchParams.delete("q");

    if (axis) url.searchParams.set("axis", axis);
    else url.searchParams.delete("axis");

    if (iface) url.searchParams.set("iface", iface);
    else url.searchParams.delete("iface");

    if (form) url.searchParams.set("form", form);
    else url.searchParams.delete("form");

    if (reg) url.searchParams.set("reg", reg); else url.searchParams.delete("reg");
    if (origin) url.searchParams.set("origin", origin); else url.searchParams.delete("origin");

    const dirList = [...dir].filter(Boolean).sort();
    if (dirList.length) url.searchParams.set("dir", dirList.join(","));
    else url.searchParams.delete("dir");

    window.history.replaceState(window.history.state, "", url);
    setFilterSearch(url.search);
  }, [query, axis, iface, form, reg, origin, dir, initialized, stage, modelsOnly, photosOnly, recordingsOnly, fabricationOnly]);

  const normalizedEntries = useMemo(() => {
    return props.entries.map((e) => {
      const model = modelInfo(e);
      const tags = (e.tags ?? []).map(norm).filter(Boolean);
      const tagSet = new Set(tags);

      // Make search match also include common facet fields.
      const haystack = norm(
        [
          e.title,
          model?.name, model?.scope, model?.kind, model?.dimensions, model?.measurement,
          e.description,
          e.code,
          e.interface_class,
          e.status,
          e.modality,
          ...(e.tags ?? []),
          ...(e.facets ? [...e.facets.axis, ...e.facets.form, e.facets.regulatory, e.facets.origin] : []),
        ].join(" \n")
      );

      const fx = e.facets ?? { axis: [], function: [], form: [], regulatory: "", origin: "" };
      const ifaceHit =
        FACETS.interfaceType.map((x) => x.value).find((v) => v && tagSet.has(v)) ?? norm(e.interface_class ?? "");
      const dirHits: string[] = fx.function.map(norm);

      return {
        ...e,
        model,
        _tags: tagSet,
        _haystack: haystack,
        _axisSet: new Set(fx.axis),
        _iface: ifaceHit,
        _formSet: new Set(fx.form),
        _reg: fx.regulatory,
        _origin: norm(fx.origin),
        _dir: new Set(dirHits),
      };
    });
  }, [props.entries]);

  const filtered = useMemo(() => {
    const q = norm(query);
    return normalizedEntries.filter((e: any) => {
      if (stage && norm(e.status ?? "") !== stage) return false;
      if ((gallery || modelsOnly) && !e.model) return false;
      if (fabricationOnly && !workbenchDevices.has(e.slug)) return false;
      if (recordingsOnly && !e.hasRecordings) return false;
      if (photosOnly && !e.photo) return false;
      if (axis && !e._axisSet.has(axis)) return false;
      if (iface && e._iface !== iface && !e._tags.has(iface)) return false;
      if (form && !e._formSet.has(form)) return false;
      if (reg && e._reg !== reg) return false;
      if (origin && e._origin !== origin) return false;

      // Directionality is multi-select AND.
      for (const d of dir) {
        const dn = norm(d);
        if (!dn) continue;
        if (!e._dir.has(dn)) return false;
      }

      if (q && !e._haystack.includes(q)) return false;
      return true;
    });
  }, [normalizedEntries, gallery, query, axis, iface, form, reg, origin, dir, stage, modelsOnly, photosOnly, recordingsOnly, fabricationOnly]);

  const originOptions = useMemo(() => {
    const set = new Map<string, string>();
    for (const e of props.entries) { const o = e.facets?.origin; if (o) set.set(norm(o), o); }
    return [{ label: "Any", value: "" }, ...[...set.entries()].sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => ({ label, value }))];
  }, [props.entries]);

  const grouped = useMemo(() => groupDeviceEntries(filtered), [filtered]);
  const visibleEntries = useMemo(() => grouped.flatMap(card => card.entries), [grouped]);

  const browseGroups = useMemo(() => groupDeviceCardsForBrowsing(grouped), [grouped]);

  const hasFilters = query.trim() || axis || iface || form || reg || origin || dir.size || stage || modelsOnly || photosOnly || recordingsOnly || fabricationOnly;

  function clearAll() {
    setFabricationOnly(false);
    setRecordingsOnly(false);
    setStage(""); setModelsOnly(false); setPhotosOnly(false);
    setQuery("");
    setAxis("");
    setIface("");
    setForm("");
    setReg("");
    setOrigin("");
    setDir(new Set());
  }

  function toggleDir(v: string) {
    const vn = norm(v);
    setDir((prev) => {
      const next = new Set(prev);
      if (next.has(vn)) next.delete(vn);
      else next.add(vn);
      return next;
    });
  }

  return (
    <section class="card device-directory">
      <nav class="catalog-heading" aria-label="Device catalog">
        <a aria-current={!gallery ? "page" : undefined} href={`/devices/${filterSearch}`}>Device families</a>
        <a aria-current={gallery ? "page" : undefined} href={`/devices/models/${filterSearch}`}>3D models</a>
        <a href="/devices/compare/">Compare specifications</a>
        <a href="/simulations/foundry/">Device Foundry →</a>
      </nav>
      {(fabricationOnly || (query.trim() && norm("Masmanidis 64D UCLA reticle").includes(norm(query)))) &&
        <p class="study">Simulation reference · <a href="/devices/masmanidis-64d/">Trace the Masmanidis 64D reticle →</a></p>}
      <div class="top">
        <label class="search">
          <span class="srOnly">{gallery ? "Search 3D models" : "Search devices"}</span>
          <input
            value={query}
            onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
            placeholder={gallery ? "Search models or dimensions…" : "Search devices or interfaces…"}
            spellcheck={false}
          />
        </label>

        <div class="topRight">
          {!gallery && <label class="model-filter"><input type="checkbox" checked={modelsOnly} onChange={(e) => setModelsOnly((e.target as HTMLInputElement).checked)} /> Has a 3D model</label>}

          <label class="model-filter"><input type="checkbox" checked={recordingsOnly} onChange={(e) => setRecordingsOnly((e.target as HTMLInputElement).checked)} /> Has measured recordings</label>

          <label class="model-filter"><input type="checkbox" checked={fabricationOnly} onChange={(e) => setFabricationOnly((e.target as HTMLInputElement).checked)} /> Fabrication study</label>
          <button type="button" class="clear" onClick={() => downloadCatalogCsv('device-catalog.csv', ['Code','Title','Evidence stage','Interface class','Modality','Model available','Last reviewed','Catalog URL','Primary source','Description'], visibleEntries.map(e=>[e.code,e.title,e.status,e.interface_class,e.modality,hasPlate(e.device_id)?'yes':'no',e.last_updated,new URL(`/devices/${e.slug}/`,window.location.origin).href,e.website,e.description]))}>Export results CSV</button>
          <output class="count" aria-live="polite">{gallery ? `${filtered.length} model${filtered.length === 1 ? "" : "s"}` : `${visibleEntries.length} records`}</output>
          {hasFilters ? (
            <button type="button" class="clear" onClick={clearAll}>
              Clear
            </button>
          ) : null}
        </div>
      </div>

      <div class="body">
        <aside class="sidebar">
          <div class="filter-table">
          <FacetRadio
            title="Axis"
            name="axis"
            value={axis}
            options={FACETS.axis}
            onChange={(v) => setAxis(v)}
          />

          <FacetRadio
            title="Interface type"
            name="iface"
            value={iface}
            options={FACETS.interfaceType}
            onChange={(v) => setIface(norm(v))}
          />

          <FacetMulti
            title="Directionality"
            values={dir}
            options={FACETS.directionality}
            onToggle={(v) => toggleDir(v)}
          />

          <FacetRadio
            title="Regulatory"
            name="reg"
            value={reg}
            options={FACETS.regulatory}
            onChange={(v) => setReg(norm(v))}
          />

          <FacetRadio
            title="Origin country"
            name="origin"
            value={origin}
            options={originOptions}
            onChange={(v) => setOrigin(norm(v))}
          />

          <FacetRadio
            title="Form factor"
            name="form"
            value={form}
            options={FACETS.formFactor}
            onChange={(v) => setForm(v)}
          />
          </div>
        </aside>

        <div class="results">
          {gallery ? <>
            <p class="gallery-note">Each model shows a single configuration. Open it for dimensions, reconstruction limits and available downloads. <a href="/devices/04-neuropixels-probe/#engineering-model">Neuropixels 1.0 drawings, STEP and GLB →</a></p>
            <div class="grid model-grid">
              {filtered.map(e => {
                if (!e.model) return null;
                const viewer = `/devices/${e.slug}/#instrument-plate`;
                return (
                  <article key={e.slug} class="item model-card">
                    <a class="primaryEntry" href={viewer}>
                      {e.modelPreview ? <div class="model-preview"><img src={e.modelPreview} loading="lazy" decoding="async" width="720" height="460" alt={`Reference geometry for ${e.model.name}`} /></div>
                        : <div class="model-textplate">Interactive geometry</div>}
                      <div class="familyLabel">{e.model.kind}</div>
                      <h3 class="itemTitle">{e.model.name}</h3>
                    </a>
                    <p class="desc">{e.model.scope}</p>
                    {e.model.measurement && <p class="model-measurement">{e.model.measurement}</p>}
                    <div class="badges">
                      <a class="badge" href={viewer}>Open 3D model →</a>
                      <a class="badge" href={`/devices/${e.slug}/`}>Device sheet</a>
                    </div>
                  </article>
                );
              })}
              {!filtered.length && <p class="muted">No matching models. Try a device name or clear the filters.</p>}
            </div>
          </> : <div class="grid">
            {browseGroups.flatMap(group => group.cards).map(({family, entries, representative: e}: any) => {
              const pictured = getPicturedEntry(entries, e);
              const poster = dedicatedPoster(e.device_id);
              return (
              <article key={family?.id ?? e.slug} class={`item familyCard ${pictured ? 'has-photo' : ''}`}>
                {pictured ? <figure class="catalog-photo">
                  <a class="catalog-photo-image" href={`/devices/${pictured.slug}/`} aria-label={`View images and specifications of ${pictured.title}`}>
                    <img src={pictured.photo.thumbnail} srcSet={pictured.photo.width > pictured.photo.thumbnailWidth ? `${pictured.photo.thumbnail} ${pictured.photo.thumbnailWidth}w, ${pictured.photo.src} ${pictured.photo.width}w` : undefined} sizes="(max-width: 900px) calc(100vw - 84px), 360px" width={pictured.photo.width} height={pictured.photo.height} loading="lazy" decoding="async" alt={pictured.photo.alt} />
                    <span class="photo-hover" aria-hidden="true">View the interface <span>→</span></span>
                  </a>
                  <figcaption>
                    <span>{pictured.photo.kind}{pictured.photo.additionalViews?.length ? ` · ${pictured.photo.additionalViews.length + 1} views` : ''}</span>
                    <span class="photo-record">{pictured.code}</span>
                  </figcaption>
                  <p class="catalog-photo-caption">{pictured.photo.caption}</p>
                  {pictured.slug !== e.slug && <p class="pictured-version">Pictured: <a href={`/devices/${pictured.slug}/`}>{pictured.title}</a>. Other family versions differ.</p>}
                </figure> : poster ? <figure class="catalog-photo">
                  <a class="catalog-photo-image" href={`/devices/${e.slug}/#instrument-plate`} aria-label={`Open the 3D model of ${e.title}`}>
                    <img src={poster} width="720" height="460" loading="lazy" decoding="async" alt="Reconstructed mesh segment with microLEDs and grafted cells" />
                    <span class="photo-hover" aria-hidden="true">Explore the model →</span>
                  </a>
                  <figcaption><span>3D reconstruction · mesh detail</span><span class="photo-record">{e.code}</span></figcaption>
                </figure> : <figure class="catalog-photo catalog-photo-unavailable" aria-label="No verified device photograph available"><div class="catalog-photo-placeholder"><span>DEVICE IMAGE</span><strong>Photograph pending verification</strong><span>{e.code ?? 'REFERENCE RECORD'}</span></div><figcaption><span>Image unavailable · device record retained</span></figcaption></figure>}
                {family && <div class="familyLabel">{family.title} - {family.kind}</div>}
                <a class="primaryEntry" href={`/devices/${e.slug}/`}>
                  <h3 class="itemTitle">{e.title}</h3>
                  <p class="desc">{e.description}</p>
                </a>
                {family && <p class="familyNote">{family.summary}</p>}
                <div class="badges">
                  {hasPlate(e.device_id) && <a class="badge" href={`/devices/${e.slug}/#instrument-plate`}>Open 3D model →</a>}
                  {workbenchDevices.has(e.slug) && <a class="badge" href={`/devices/${e.slug}/#device-simulations`}>Fabrication studies →</a>}
                  {e.hasRecordings && <a class="badge" href={`/devices/${e.slug}/#measured-recordings`}>Measured recordings</a>}
                  {e._iface && <span class="badge">{toTitleCase(e._iface)}</span>}
                  {e.status && <span class="badge">{toTitleCase(e.status)} evidence</span>}
                </div>
                {pictured && <details class="catalog-photo-credit">
                  <summary>Photo credit</summary>
                  <p>{pictured.photo.credit} · <a href={pictured.photo.sourceUrl} target="_blank" rel="noopener noreferrer">{pictured.photo.sourceLabel}</a> · <a href={pictured.photo.licenseUrl} target="_blank" rel="noopener noreferrer">{pictured.photo.license}</a>. {pictured.photo.changes}</p>
                </details>}
                {family && entries.length > 1 && <details class="familyHistory">
                  <summary>{family.recordsLabel ?? 'Past versions and parallel branches'} ({entries.length - 1})</summary>
                  <ul>{entries.filter((p:any) => p.slug !== e.slug).map((p:any) => <li>
                    <a href={`/devices/${p.slug}/`}>{p.title}</a>{hasPlate(p.device_id) && <a class="badge" href={`/devices/${p.slug}/#instrument-plate`}>3D model →</a>}
                    {p.hasRecordings && <a class="badge" href={`/devices/${p.slug}/#measured-recordings`}>Measured recordings</a>}
                    <span>{family.changes[p.order]}</span>
                  </li>)}</ul>
                </details>}
              </article>
            ); })}

            {!grouped.length ? <p class="muted">No matching devices.</p> : null}
          </div>}
        </div>
      </div>

      <style>{`
        .device-directory{margin-top:14px;padding:22px 22px;border-radius:0;border:1px solid var(--border);background:transparent}
        .device-directory .catalog-heading{display:flex;align-items:baseline;gap:.85rem 1.6rem;flex-wrap:wrap;padding:0 0 1rem;margin:0 0 1.2rem;border-bottom:1px solid var(--border);font:italic var(--title-card) var(--font-heading)}
        .device-directory .catalog-heading a{text-underline-offset:.24em;text-decoration-thickness:1px}
        .device-directory .catalog-heading a[aria-current]{text-decoration:none;font-style:normal;font-weight:700}
        .device-directory .study{font:italic 1rem var(--font-body)}
        @media(max-width:900px){
          .device-directory .catalog-heading{font-size:1.3rem;gap:.65rem 1.1rem}
          .device-directory{padding:14px}
        }
        .device-directory .gallery-note{margin:0 0 1.2rem;line-height:1.5;max-width:76ch}
        .device-directory .top{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
        .device-directory .search{flex:1;min-width:min(260px,100%)}
        .device-directory .search input{width:100%;padding:10px 12px;border-radius:0;border:1px solid var(--border);background:var(--panelStrong);color:inherit;font-size:16px}
        .device-directory .search input:focus{border-color:var(--borderStrong)}

        .device-directory .topRight{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
        .device-directory .count{opacity:.72;font-size:16px}
        .device-directory .clear{cursor:pointer;border-radius:0;border:1px solid var(--border);background:transparent;color:inherit;padding:8px 12px;font-size:16px;opacity:.9}
        .device-directory .clear:hover{border-color:var(--borderStrong);background:var(--panelHover)}

        .device-directory .body{margin-top:16px;display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
        .device-directory .sidebar{display:grid;grid-template-columns:1fr 1fr;min-width:0;padding:0;border:0;background:transparent}
        .device-directory .sidebar,.device-directory .sidebar *{font-family:"Twentieth Century",Arial,sans-serif;font-style:normal;font-weight:700;text-shadow:none}
        .device-directory .model-filter{display:flex;gap:8px;align-items:center;font:700 12px "Twentieth Century",Arial,sans-serif;font-style:normal;letter-spacing:.035em!important}
        .device-directory .filter-table{grid-column:1/-1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));border:1px solid var(--text);background:transparent;min-width:0}
        @media(max-width:1000px){.device-directory .filter-table{grid-template-columns:repeat(3,minmax(0,1fr))}}
        @media(max-width:600px){.device-directory .filter-table{grid-template-columns:repeat(2,minmax(0,1fr))}.device-directory .topRight{width:100%;justify-content:space-between}}
        .device-directory .results{min-width:0}
        .device-directory .grid{display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:18px 16px;align-items:start}
        @media (max-width: 900px){.device-directory .grid{grid-template-columns:1fr}}

        .device-directory .item{display:block;padding:18px;border-radius:0;border:1px solid var(--border);background:var(--panel);color:inherit;text-decoration:none;min-width:0}
        .device-directory .item:hover{border-color:var(--borderStrong);background:var(--panelHover)}
        .catalog-photo{margin:0 0 18px}
        .catalog-photo-placeholder{height:235px;border:1px solid var(--border);background:var(--panelStrong);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:16px}
        .catalog-photo-placeholder span{font-size:11px;letter-spacing:.12em;opacity:.6}
        .catalog-photo-placeholder strong{font-size:16px;font-weight:400;opacity:.8}
        .catalog-photo-image{display:grid;position:relative;overflow:hidden;border-radius:0;background:#f5f4f0;color:#272922;text-decoration:none}
        .catalog-photo-image img{width:100%;height:235px;object-fit:scale-down;padding:16px;transition:transform .45s ease}
        .catalog-photo-image:hover img{transform:scale(1.04)}
        .catalog-photo figcaption{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px 8px;font-size:11px;font-style:italic;padding-top:9px;opacity:.68}
        .catalog-photo-caption{font-size:13px;line-height:1.45;font-style:italic;margin:8px 0 0;opacity:.8}
        .photo-record{font-style:normal;font-size:10px;letter-spacing:.025em}
        .photo-hover{position:absolute;right:10px;bottom:10px;background:#f8f7f2;border:1px solid #deddd4;border-radius:0;padding:5px 9px;font-size:13px;font-style:italic;opacity:0;transform:translateY(4px);transition:opacity .2s,transform .2s}
        .photo-hover span{margin-left:12px}
        .catalog-photo-image:is(:hover,:focus-visible) .photo-hover{opacity:1;transform:none}
        .pictured-version{font-size:12px;line-height:1.55;margin:9px 0 0;opacity:.8}
        .catalog-photo-credit{margin-top:12px;font-size:11px;opacity:.7}
        .catalog-photo-credit p{font-size:11px;line-height:1.6;margin:7px 0 0;overflow-wrap:anywhere}
        .familyLabel{font-size:12px;text-transform:uppercase;letter-spacing:.05em;opacity:.65;margin-bottom:10px;line-height:1.5}
        .primaryEntry{color:inherit;text-decoration:none}.primaryEntry:hover h3{text-decoration:underline}
        .familyNote{font-size:13px;opacity:.75;line-height:1.6;margin:12px 0}
        .familyHistory{border-top:1px solid var(--border);padding-top:12px;margin-top:14px}.familyHistory summary{cursor:pointer;line-height:1.5;font-size:14px}
        .familyHistory ul{list-style:none;padding:0;margin:10px 0 0}.familyHistory li{border-top:1px solid var(--border);padding:10px 0}.familyHistory span{display:block;font-size:13px;line-height:1.6;opacity:.75;margin-top:5px}.familyHistory a{color:inherit}
        .device-directory .itemTitle{margin:0;font-size:var(--title-card);font-weight:400;line-height:1.08}
        .device-directory .desc{margin:10px 0 0;font-size:17px;opacity:.78;line-height:1.5}

        .device-directory .badges{margin-top:10px;display:flex;flex-wrap:wrap;gap:6px}
        .device-directory .badge{opacity:.78;font-size:14px;border:1px solid var(--border);border-radius:0;padding:4px 8px;background:var(--panelStrong)}

        .device-directory .muted{opacity:.72;margin:0;line-height:1.5}
        .device-directory .srOnly{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
        @media(max-width:680px){.device-directory{padding:18px}.device-directory .item{padding:16px}.catalog-photo-image img{height:260px}.photo-hover{opacity:1;transform:none}}
        @media(prefers-reduced-motion:reduce){.catalog-photo-image img,.photo-hover{transition:none}.catalog-photo-image:hover img{transform:none}}
      `}</style>
    </section>
  );
}

function FacetRadio(props: {
  title: string;
  name: string;
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset class="facet">
      <legend class="facetTitle">{props.title}</legend>
      <div class="facetList">
        {props.options.map((opt) => {
          const id = `${props.name}-${opt.value || "any"}`;
          const checked = norm(props.value) === norm(opt.value);
          return (
            <label class="row" htmlFor={id}>
              <input
                id={id}
                type="radio"
                name={props.name}
                checked={checked}
                onChange={() => props.onChange(opt.value)}
              />
              <span class="lbl">{opt.label}</span>
            </label>
          );
        })}
      </div>

      <style>{facetCss}</style>
    </fieldset>
  );
}

function FacetMulti(props: {
  title: string;
  values: Set<string>;
  options: Array<{ label: string; value: string }>;
  onToggle: (v: string) => void;
}) {
  return (
    <fieldset class="facet">
      <legend class="facetTitle">{props.title}</legend>
      <div class="facetList">
        {props.options.map((opt) => {
          const id = `${opt.value}`;
          const checked = props.values.has(norm(opt.value));
          return (
            <label class="row" htmlFor={id}>
              <input id={id} type="checkbox" checked={checked} onChange={() => props.onToggle(opt.value)} />
              <span class="lbl">{opt.label}</span>
            </label>
          );
        })}
      </div>
      <style>{facetCss}</style>
    </fieldset>
  );
}

const facetCss = `
  .device-directory .facet{display:flex;flex-direction:column;align-self:stretch;min-width:0;min-inline-size:0;margin:0;padding:0 8px 3px;border:0;background:transparent}
  .device-directory .facetTitle{box-sizing:border-box;float:none;display:flex;align-items:flex-end;justify-content:center;width:calc(100% + 16px);max-width:none;height:25px;min-height:25px;padding:6px 5px 4px;margin:0 -8px 4px;border:0;border-bottom:1px solid var(--border);opacity:.72;font-size:12px;line-height:1.1!important;letter-spacing:.085em!important;text-align:center;text-transform:uppercase}
  .device-directory .facetList{display:flex;flex-direction:column;gap:1px;clear:both;width:100%;margin:0}
  .device-directory .row{display:flex;gap:7px;align-items:flex-start;justify-content:flex-start;cursor:pointer;user-select:none;min-height:0;min-width:0;width:100%;padding:1px 4px;border:0;background:transparent;text-align:left;line-height:1.1!important}
  .device-directory .row input{appearance:auto;flex:0 0 13px;width:13px;height:13px;margin:0;accent-color:var(--text)}
  .device-directory .lbl{font-size:12px;line-height:1.1!important;letter-spacing:.035em!important;text-align:left;white-space:normal;overflow-wrap:normal;hyphens:none}
`;
