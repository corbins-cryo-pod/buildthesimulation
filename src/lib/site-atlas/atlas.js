(() => {
  // Keep only the atlas in downloaded copies. Exclude site navigation, search
  // hydration, and any page or dialog the reader opened after initialization.
  const initialView = document.getElementById("site-atlas").outerHTML;
  const script = document.currentScript;
  function offlinePage() {
    const style = getComputedStyle(document.documentElement);
    const tokens = [
      "paper",
      "outer",
      "ink",
      "muted",
      "border",
      "accent",
      "panelStrong",
      "panelHover",
      "viewer-bg",
      "viewer-grid",
      "viewer-rule",
    ]
      .map((key) => "--" + key + ":" + style.getPropertyValue("--" + key))
      .join(";");
    return `<!doctype html><html lang="en" data-theme="${document.documentElement.dataset.theme}">
 <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Site Atlas | Build the Simulation</title>
 <style>:root{${tokens};color-scheme:${style.colorScheme};--font-body:Georgia,serif;--font-heading:Arial,sans-serif}body{margin:0}</style>
 ${$("atlas-style").outerHTML}</head><body>${initialView}${$("snapshot").outerHTML}${script.outerHTML}</body></html>`;
  }
  const $ = (id) => document.getElementById(id),
    F = (n) => n.toLocaleString("en-US"),
    esc = (s) =>
      String(s ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
  const glyphs = {
    map: '<path d="m3 8 8-4 9 5-4 10-10-2Zm8-4 5 15M3 8l13 11"/><g fill="var(--paper)"><circle cx="11" cy="4" r="2.4"/><circle cx="3" cy="8" r="2.2"/><circle cx="20" cy="9" r="2.2"/><circle cx="16" cy="19" r="2.5"/><circle cx="6" cy="17" r="2"/></g>',
    list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>',
    book: '<path d="M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5Q16 3 12 6v15"/>',
    search:
      '<circle cx="10.3" cy="10.3" r="6.7"/><path d="m15.3 15.3 5.7 5.7"/>',
    info: '<circle cx="12" cy="12" r="9.2"/><path d="M12 16v-5m0-3v-.1"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    back: '<path d="m15 6-6 6 6 6"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    fit: '<path d="M3 9V3h6M3 15v6h6m6 0h6v-6M15 3h6v6"/><circle cx="12" cy="12" r="3"/>',
    expand: '<path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6"/>',
    layers: '<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    path: '<circle cx="5" cy="6" r="2.6"/><circle cx="19" cy="18" r="2.6"/><path d="M8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9"/>',
    ext: '<path d="M14 4h6v6m-1-5-9 9M9 5H4v15h15v-5"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    print: '<path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 13h12v8H6z"/>',
    date: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    pane: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    links:
      '<path d="M9 15l6-6m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3"/>',
    swap: '<path d="M4 8h16l-4-4M20 16H4l4 4"/>',
    check: '<path d="m4 13 5 5L20 6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
  };
  function I(n, w = 18) {
    return (
      '<svg width="' +
      w +
      '" height="' +
      w +
      '" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (glyphs[n] || "") +
      "</svg>"
    );
  }
  function btn(act, label, ico = "", c = "") {
    return (
      '<button class="btn ' +
      c +
      '" data-do="' +
      act +
      '">' +
      (ico ? I(ico, 17) : "") +
      label +
      "</button>"
    );
  }
  function icon(act, label, ico, c = "") {
    return (
      '<button class="iconbtn ' +
      c +
      '" title="' +
      esc(label) +
      '" aria-label="' +
      esc(label) +
      '" data-do="' +
      act +
      '">' +
      I(ico, 19) +
      "</button>"
    );
  }
  const G = [
    [
      "Simulations",
      "#078676",
      "/simulations/",
      "Neural models, sensory systems, stimulation and Crystal Palace.",
    ],
    [
      "Devices",
      "#2e66c7",
      "/devices/",
      "Hardware sheets, comparison tools, 3D models and recording viewers.",
    ],
    [
      "Companies & labs",
      "#9255b6",
      "/companies/",
      "Company and research group briefs, plus the organization atlas.",
    ],
    [
      "Applications",
      "#cd4b68",
      "/applications/",
      "Studies and research uses connected to hardware and institutions.",
    ],
    [
      "Equipment",
      "#d65a26",
      "/simulations/equipment/",
      "The equipment register, instrument records and development roadmap.",
    ],
    [
      "Instrument simulators",
      "#ae8420",
      "/simulations/equipment/01-01/simulator/",
      "Original interactive models and documentary exhibits for the 199 instruments.",
    ],
    [
      "Revisions & prototypes",
      "#25849f",
      "/simulations/equipment/prototypes/",
      "Revision briefs, standalone experiments, supporting notes and earlier prototypes.",
    ],
    [
      "Design & fabrication",
      "#648942",
      "/simulations/foundry/",
      "Device design, process routes, foundry benches and handoff tools.",
    ],
    [
      "Workflows",
      "#695bcc",
      "/simulations/equipment/updates/",
      "Shared virtual lab, connected workflows and updated equipment viewers.",
    ],
    ["Home", "var(--ink)", "/", "The site’s starting point."],
  ].map(([name, color, path, desc], id) => ({
    name,
    color,
    path,
    desc,
    id,
    items: [],
  }));
  const host = "https://buildthesimulation.com",
    ext = (url, title, cls = "") =>
      '<a rel="noopener noreferrer" target="_blank" href="' +
      esc(url) +
      '" class="' +
      cls +
      '">' +
      esc(title) +
      " " +
      I("ext", 14) +
      "</a>",
    live = (p, label = "Open page", cls = "btn primary") =>
      ext(host + p.url, label, cls);
  const dot = (g) => '<i class="dot" style="--c:' + G[g].color + '"></i>',
    tit = (id) => P[id]?.title || "",
    idOf = (u) => byUrl.get(u)?.id;
  let DB,
    P,
    E = [],
    byUrl = new Map(),
    edgeTotals = [0, 0, 0, 0],
    tab = "map",
    sel = -1,
    group = -1,
    part = "links",
    enabled = [true, false, true, true],
    prev = [],
    hidden = false,
    route = null,
    pageNum = 0,
    filters = { q: "", g: -1, t: "", z: "", sort: "main" },
    bookq = "",
    bookg = -1,
    results = [],
    timer,
    lim = 45;
  const seq = [0, 1, 2, 3, 7, 4, 5, 6, 8],
    priority = [
      "/",
      "/simulations/",
      "/devices/",
      "/companies/",
      "/applications/",
      "/simulations/equipment/",
      "/simulations/crystal-palace/",
      "/cortex/",
      "/simulations/retinal-implant/",
      "/simulations/neuron-selectivity/",
      "/simulations/foundry/atlas/",
      "/simulations/equipment/updates/",
      "/simulations/interface-designer/",
      "/cells/",
      "/simulations/cochlear-implant/",
      "/simulations/optogenetics/",
      "/devices/compare/",
      "/devices/models/",
    ];
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[‐‑–—]/g, "-")
      .replace(/\s+/g, " ")
      .trim();
  function initData() {
    P = DB.pages;
    P.forEach((p) => {
      byUrl.set(p.url, p);
      G[p.g].items.push(p.id);
      p.out = [];
      p.inc = [];
      p.rel = [];
      p.nav = [];
      p.navIn = [];
      p.head = normalize([p.title, p.code].join(" "));
      p.hit = normalize(
        [
          p.url,
          p.type,
          p.zone || "",
          (p.aliases || []).join(" "),
          p.keywords,
          p.summary,
          G[p.g].name,
        ].join(" "),
      );
      p.body = normalize(
        [p.steps, p.features, p.tips, p.controls.flat(), p.toc.map((t) => t[0])]
          .flat()
          .join(" "),
      );
      p.rank = priority.includes(p.url)
        ? priority.indexOf(p.url)
        : 100 + p.id / 2000;
    });
    G.forEach((a) => (a.root = idOf(a.path)));
    function add(a, b, k, data) {
      const l = { a, b, k, data };
      E.push(l);
      edgeTotals[k]++;
      if (k === 2) {
        P[a].rel.push(l);
        P[b].rel.push(l);
      } else {
        P[a][k === 1 ? "nav" : "out"].push(l);
        P[b][k === 1 ? "navIn" : "inc"].push(l);
      }
    }
    P.forEach((p) => p.links.forEach(([b, k, data]) => add(p.id, b, k, data)));
    DB.related.forEach(([a, b, why]) => add(a, b, 2, why));
    for (let p of P) {
      p.degree = p.out.length + p.inc.length + p.rel.length;
      p.out.sort((a, b) => a.k - b.k);
      p.inc.sort((a, b) => a.k - b.k);
    }
  }
  function query(q, pool = P) {
    q = normalize(
      q.replace(/^https?:\/\/(?:www\.)?buildthesimulation\.com/i, ""),
    ).split(/[?#]/)[0];
    const terms = q.split(/\s+/).filter(Boolean);
    let ans = [];
    for (let p of pool) {
      let score = 0;
      for (let t of terms) {
        let j = p.head.indexOf(t);
        if (j >= 0) score += j == 0 ? 0 : 1;
        else if (p.hit.includes(t)) score += 6;
        else if (p.body.includes(t)) score += 18;
        else {
          score = -1;
          break;
        }
      }
      if (score < 0) continue;
      if (q && p.code === q && p.type === "Instrument record") score -= 2;
      if (
        q &&
        [
          p.url.toLowerCase(),
          p.title.toLowerCase(),
          ...(p.aliases || []),
        ].includes(q)
      )
        score = -7;
      else if (q && p.head.startsWith(q)) score -= 3;
      if (q && ["Device sheet", "Instrument record"].includes(p.type))
        score -= 0.18;
      ans.push([p, score + p.rank / 200]);
    }
    return ans.sort((a, b) => a[1] - b[1]).map((a) => a[0]);
  }
  function crumb(p) {
    return '<div class="metaname">' + dot(p.g) + esc(p.type) + "</div>";
  }
  function stat(num, name) {
    return (
      '<div class="stat"><b>' + F(num) + "</b><span>" + name + "</span></div>"
    );
  }
  function row(id, desc = "", act = "pick", cls = "linkrow") {
    let p = P[id];
    return (
      '<button class="' +
      cls +
      '" data-do="' +
      act +
      ":" +
      id +
      '">' +
      dot(p.g) +
      '<span class="content">' +
      esc(p.title) +
      (desc ? '<span class="desc">' + esc(desc) + "</span>" : "") +
      "</span>" +
      I("right", 15) +
      "</button>"
    );
  }
  function pop(msg) {
    $("notice").textContent = msg;
    $("notice").hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => ($("notice").hidden = true), 2900);
  }
  function addr(replace = false) {
    let s = new URLSearchParams();
    if (tab != "map") s.set("view", tab);
    if (group >= 0) s.set("section", group);
    if (sel >= 0) s.set("page", P[sel].url);
    if (route) s.set("path", route.nodes.join(".") + "-" + route.mode);
    try {
      history[replace ? "replaceState" : "pushState"](
        {},
        "",
        location.pathname + location.search + "#" + s,
      );
    } catch {}
  }
  function parse() {
    let s = new URLSearchParams(location.hash.slice(1));
    tab = ["map", "pages", "manual"].includes(s.get("view"))
      ? s.get("view")
      : "map";
    group = s.has("section") && G[s.get("section")] ? +s.get("section") : -1;
    sel = idOf(s.get("page")) ?? -1;
    route = null;
    if (s.has("path")) {
      let [n, m] = s.get("path").split("-"),
        a = n.split(".").map(Number);
      if (a.every((i) => P[i]) && a.length > 1 && ["0", "1", "2"].includes(m))
        route = findPath(a[0], a.at(-1), +m);
    }
    if (tab == "pages") filters.g = group;
  }
  function go(view = "map", id = -1, g = -1, r = null) {
    if (sel >= 0 && id >= 0 && id !== sel) {
      prev.push(sel);
      if (prev.length > 40) prev.shift();
    }
    tab = view;
    sel = id;
    group = g;
    route = r;
    hidden = false;
    $("side").classList.remove("expand");
    $("manual").classList.remove("browse");
    if (tab === "map") part = "links";
    if (tab === "pages") {
      filters = { q: "", g, t: "", z: "", sort: "main" };
      pageNum = 0;
    }
    addr();
    render();
  }
  function render() {
    $("tabs").innerHTML = [
      ["map", "Map", "map"],
      ["pages", "Directory", "list"],
      ["manual", "Manual", "book"],
    ]
      .map(
        ([t, l, i]) =>
          '<button data-do="tab:' +
          t +
          '" class="tab ' +
          (tab == t ? "on" : "") +
          '" ' +
          (tab === t ? 'aria-current="page"' : "") +
          ">" +
          I(i) +
          l +
          "</button>",
      )
      .join("");
    $("field").hidden = tab !== "map";
    $("side").hidden = tab !== "map" || hidden;
    $("pages").hidden = tab !== "pages";
    $("manual").hidden = tab !== "manual";
    if (tab === "map") {
      paintSide();
      maptools();
      resetMap();
    } else if (tab === "pages") {
      directory();
    } else {
      manual();
    }
  }
  const togNames = [
    "Page links",
    "Shared navigation",
    "Related topics",
    "Interactive links",
  ];
  function toggles() {
    return (
      '<div class="cap" style="margin-bottom:7px">Connections</div>' +
      [0, 3, 2, 1]
        .map(
          (k) =>
            '<button data-do="toggle:' +
            k +
            '" role="switch" aria-checked="' +
            enabled[k] +
            '" class="toggle" title="' +
            F(edgeTotals[k]) +
            ' total"><i class="linekey k' +
            k +
            '"></i>' +
            togNames[k] +
            '<i class="switch"></i></button>',
        )
        .join("")
    );
  }
  function mobileExpand() {
    return icon(
      "expand",
      "Expand or reduce details",
      $("side").classList.contains("expand") ? "down" : "up",
      "clear onlymobile",
    );
  }
  function overview() {
    let counts = enabled.reduce((n, b, k) => n + (b ? edgeTotals[k] : 0), 0);
    return (
      '<div class="section"><div class="spread"><h2>Site overview</h2>' +
      mobileExpand() +
      '</div><div class="stats">' +
      stat(P.length, "Pages") +
      stat(counts, "Connections") +
      "</div></div>" +
      '<div class="section"><div class="spread"><span class="cap">Sections</span><button class="bare" data-do="pick:0">Home page</button></div><div class="list">' +
      seq
        .map(
          (i) =>
            '<button data-group="' +
            i +
            '" data-do="group:' +
            i +
            '" class="groupitem">' +
            dot(i) +
            G[i].name +
            '<span class="count">' +
            F(G[i].items.length) +
            "</span>" +
            I("right", 14) +
            "</button>",
        )
        .join("") +
      "</div></div>" +
      '<div class="section">' +
      toggles() +
      '</div><div class="section"><button class="footnote" data-do="about">' +
      I("date", 15) +
      " Snapshot · Dec 21, 2026 " +
      I("info", 15) +
      "</button></div>"
    );
  }
  function groupInfo() {
    let g = G[group],
      items = g.items.map((i) => P[i]);
    return (
      '<div class="section"><div class="spread"><div class="metaname">' +
      dot(group) +
      F(items.length) +
      " pages</div>" +
      icon("home", "All sections", "close", "clear") +
      '</div><h2 class="heroTitle">' +
      g.name +
      '</h2><div class="summary">' +
      g.desc +
      '</div><div class="actions">' +
      btn("dir:" + group, "Browse section", "list", "primary") +
      btn("gmanual:" + group, "Manual", "book") +
      '</div></div><div class="section">' +
      toggles() +
      '</div><div class="section"><div class="cap">Most connected pages</div><div class="list">' +
      items
        .sort((a, b) => b.degree - a.degree)
        .slice(0, 12)
        .map((p) => row(p.id, p.type + " · " + F(p.degree) + " connections"))
        .join("") +
      "</div></div>"
    );
  }
  function section(items, cap, limit = 10) {
    if (!items.length) return "";
    return (
      '<div class="linkbox"><div class="cap">' +
      esc(cap) +
      " · " +
      F(items.length) +
      '</div><div class="list">' +
      items.slice(0, limit).join("") +
      (items.length > limit
        ? "<details><summary>Show " +
          F(items.length - limit) +
          " more</summary>" +
          items.slice(limit).join("") +
          "</details>"
        : "") +
      "</div></div>"
    );
  }
  function endpoint(e, i) {
    return e.a === i ? e.b : e.a;
  }
  function edgeDesc(e) {
    return e.k === 2
      ? e.data
      : e.k === 1
        ? "Shared navigation"
        : e.data
            .map((x) => x[1] || x[0])
            .filter(
              (s, i, a) =>
                a.findIndex((x) => x.toLowerCase() === s.toLowerCase()) === i,
            )
            .slice(0, 2)
            .join(" · ");
  }
  function connections(p, full = false) {
    const block = (v, label) =>
      section(
        v.map((e) => {
          let id = endpoint(e, p.id);
          let msg = (e.k === 3 ? "Interactive · " : "") + edgeDesc(e);
          if (e.k === 2 && e.a !== p.id)
            msg = "From " + P[e.a].title + " · " + msg;
          let h = row(id, msg, full ? "read" : "pick");
          if (
            full &&
            e.a === p.id &&
            e.k === 0 &&
            e.data.some((x) => x[0] !== P[id].url)
          )
            h +=
              '<div style="margin:0 0 7px 15px">' +
              e.data
                .map((t) => ext(host + t[0], t[0], "tiny break"))
                .join("<br>") +
              "</div>";
          return h;
        }),
        label,
        full ? 18 : 6,
      );
    let active = full ? [true, true, true, true] : enabled;
    let h =
      block(
        p.out.filter((e) => active[e.k]),
        "Links to",
      ) +
      block(
        p.inc.filter((e) => active[e.k]),
        "Linked from",
      ) +
      (active[2] ? block(p.rel, "Related topics") : "") +
      (active[1]
        ? block(p.nav, "Shared links out") + block(p.navIn, "Shared links in")
        : "");
    return (
      h ||
      '<p class="small">No connections are visible with these settings. Change the connection filters to see other links.</p>'
    );
  }
  function warn(p) {
    return p.missing
      .map(
        (x) =>
          '<p class="note warn">The link to ' +
          esc(x) +
          " returned HTTP 404 on Dec 21.</p>",
      )
      .join("");
  }
  function guide(p) {
    const list = (label, items, t = "ul") =>
      items?.length
        ? "<h3>" +
          label +
          "</h3><" +
          t +
          ">" +
          items.map((x) => "<li>" + esc(x) + "</li>").join("") +
          "</" +
          t +
          ">"
        : "";
    return (
      '<div class="guide">' +
      list("How to use it", p.steps, "ol") +
      list("Features and outputs", p.features) +
      (p.tips.length
        ? "<h3>Things to watch</h3>" +
          p.tips.map((x) => '<p class="note">' + esc(x) + "</p>").join("")
        : "") +
      warn(p) +
      "</div>"
    );
  }
  function controls(p) {
    if (!p.controls.length)
      return '<p class="small">No named controls in the initial HTML. See the guide for interactions loaded at runtime.</p>';
    let last;
    return (
      '<div class="small">' +
      F(p.controls.length) +
      " controls in the initial page. Options and starting values can change during use.</div>" +
      p.controls
        .map(([name, desc, g]) => {
          let h =
            g !== last && g ? '<div class="ctitle">' + esc(g) + "</div>" : "";
          last = g;
          return (
            h +
            '<div class="ctrl"><b>' +
            esc(name) +
            "</b>" +
            (desc ? "<span>" + esc(desc) + "</span>" : "") +
            "</div>"
          );
        })
        .join("")
    );
  }
  function paintSide(same = false) {
    let a = $("side"),
      y = a.scrollTop;
    a.classList.toggle("focus", sel >= 0 || !!route);
    if (route) a.innerHTML = routeInfo();
    else if (sel < 0) a.innerHTML = group < 0 ? overview() : groupInfo();
    else {
      let p = P[sel];
      a.innerHTML =
        '<div class="section"><div class="spread">' +
        crumb(p) +
        '<div class="row">' +
        mobileExpand() +
        icon("close", "Close page", "close", "clear") +
        '</div></div><h2 class="heroTitle">' +
        esc(p.title) +
        '</h2><p class="summary">' +
        esc(p.summary) +
        '</p><div class="actions">' +
        live(p) +
        btn("read:" + sel, "Manual", "book") +
        '</div></div><div class="smallTabs">' +
        [
          ["links", "Links"],
          ["guide", "Guide"],
          ["controls", "Controls"],
        ]
          .map(
            ([k, n]) =>
              '<button class="' +
              (part === k ? "on" : "") +
              '" data-do="part:' +
              k +
              '">' +
              n +
              "</button>",
          )
          .join("") +
        '</div><div class="section" id="subcontent">' +
        (part === "links"
          ? connections(p)
          : part === "guide"
            ? guide(p)
            : controls(p)) +
        '</div><div class="section">' +
        toggles() +
        "</div>";
    }
    a.scrollTop = same ? y : 0;
  }
  function maptools() {
    $("maphead").innerHTML =
      (sel >= 0 || route || group >= 0
        ? btn("home", "All pages", "map")
        : '<button class="btn" data-do="groups">' +
          I("layers", 17) +
          "All sections " +
          I("down", 15) +
          "</button>") +
      (sel >= 0 && prev.length ? icon("back", "Previous page", "back") : "") +
      btn("path", "Find path", "path") +
      (sel >= 0 ? icon("layers", "Connection filters", "layers") : "");
    $("zoom").innerHTML =
      '<div class="toolgroup"><button data-do="minus" title="Zoom out" aria-label="Zoom out">' +
      I("minus") +
      '</button><button class="zoomvalue" data-do="fit" id="zoomvalue" title="Fit to view">100%</button><button data-do="plus" title="Zoom in" aria-label="Zoom in">' +
      I("plus") +
      '</button><button class="fit" data-do="fit" aria-label="Fit to view" title="Fit to view">' +
      I("fit") +
      "</button></div>";
    $("aux").innerHTML = icon(
      "hide",
      hidden ? "Show details" : "Use full width",
      hidden ? "pane" : "expand",
    );
  }

  const can = $("network"),
    cx = can.getContext("2d");
  let W = 0,
    H = 0,
    DPR = 1,
    z = 1,
    tx = 0,
    ty = 0,
    hover = null,
    hg = -1,
    N = [],
    L = [],
    hubs = [],
    pillBoxes = [],
    anim = 0,
    hoverPos = null,
    over = false,
    focus = false;
  const TAU = Math.PI * 2,
    sin = Math.sin,
    cos = Math.cos,
    sq = (x) => x * x,
    clamp = (a, x, b) => Math.max(a, Math.min(x, b));
  const rnd = (i) => {
    let r = sin(i * 38.39 + 91.273) * 9951.873;
    return r - Math.floor(r);
  };
  const placements = [
    [0.297, 0.787, 0.181, 0.193],
    [0.335, 0.204, 0.175, 0.2],
    [0.127, 0.474, 0.128, 0.19],
    [0.127, 0.174, 0.111, 0.154],
    [0.803, 0.244, 0.17, 0.205],
    [0.876, 0.643, 0.139, 0.213],
    [0.611, 0.763, 0.213, 0.226],
    [0.551, 0.164, 0.108, 0.136],
    [0.627, 0.455, 0.098, 0.137],
    [0.405, 0.477, 0.0, 0.0],
  ];
  function resize() {
    if (tab !== "map") return;
    let w = can.clientWidth,
      h = can.clientHeight;
    if (!w || !h) return;
    W = w;
    H = h;
    DPR = Math.min(window.devicePixelRatio || 1, 2.25);
    can.width = Math.round(W * DPR);
    can.height = Math.round(H * DPR);
    layout();
    frame();
  }
  function resetMap() {
    z = 1;
    tx = ty = 0;
    hover = null;
    hg = -1;
    $("tooltip").hidden = true;
    resize();
  }
  function frame() {
    if (!anim)
      anim = requestAnimationFrame(() => {
        anim = 0;
        if (tab === "map") draw();
      });
  }
  function layout() {
    const small = W < 600;
    const padH = small ? 52 : 68,
      padB = small ? 49 : 63,
      padX = small ? 18 : 32;
    const aw = W - 2 * padX,
      ah = Math.max(100, H - padH - padB),
      mx = W / 2,
      my = padH + ah * 0.5;
    N = [];
    L = [];
    hubs = [];
    pillBoxes = [];
    over = sel < 0 && !route && group < 0;
    focus = sel >= 0 && !route;
    let keep = new Set(),
      lk = [];
    function point(i, x, y, r, hub = false) {
      let p = P[i];
      if (!p) return;
      keep.add(i);
      N[i] = { id: i, g: p.g, x, y, r, hub };
    }
    function hub(i, x, y, name, c) {
      hubs.push({ id: i, x, y, name, c });
      point(i, x, y, 9, true);
    }
    if (route) {
      let n = route.nodes.length;
      route.nodes.forEach((i, j) => {
        let t = (j + 0.52) / (n + 0.04),
          x = mx + Math.sin(j * 2.4) * Math.min(aw * 0.18, 135),
          y = padH + t * ah;
        point(i, x, y, 7);
        if (j) lk.push(route.edges[j - 1]);
      });
    } else if (focus) {
      point(sel, mx, my, 12, true);
      let p = P[sel];
      lk = [...p.out, ...p.inc, ...p.rel, ...p.nav, ...p.navIn].filter(
        (e) => enabled[e.k],
      );
      let close = [...new Set(lk.map((e) => endpoint(e, sel)))];
      const len = close.length;
      close.sort(
        (a, b) => P[a].g - P[b].g || P[b].degree - P[a].degree || a - b,
      );
      const amax = Math.min(aw * 0.43, ah * 0.7),
        bmax = Math.min(ah * 0.436, aw * 0.54);
      for (let j = 0; j < len; j++) {
        let a = -Math.PI * 0.5 + (TAU * j) / len,
          r =
            len < 17
              ? 0.83
              : len < 29
                ? j % 2
                  ? 0.98
                  : 0.67
                : Math.sqrt(0.14 + 0.86 * ((j * 0.618034) % 1));
        if (len === 2) a += Math.PI * 0.28;
        point(
          close[j],
          mx + r * amax * cos(a),
          my + r * bmax * sin(a),
          len < 25 ? 6 : len < 80 ? 4.6 : 3.2,
        );
      }
    } else if (group >= 0) {
      let g = G[group],
        items = g.items.slice().sort((a, b) => P[b].degree - P[a].degree);
      let root =
        g.items.includes(g.root) && ![5, 6].includes(group) ? g.root : items[0];
      point(root, mx, my, 10);
      items = items.filter((i) => i !== root);
      for (let j = 0; j < items.length; j++) {
        let a = j * 2.3999632 + 0.75,
          r = Math.sqrt((j + 5) / (items.length + 5)),
          id = items[j];
        point(
          id,
          mx + aw * 0.459 * r * cos(a),
          my + ah * 0.45 * r * sin(a),
          clamp(3.5, 4.8 + Math.log2(1 + P[id].degree) * 0.45, 8),
        );
      }
      lk = E.filter((e) => keep.has(e.a) && keep.has(e.b) && enabled[e.k]);
    } else {
      const factor = clamp(0.57, Math.min(aw / 955, ah / 635), 1.6);
      G.forEach((g, j) => {
        let [rx, ry, rw, rh] = placements[j];
        if (W < 640) {
          [rx, ry] = [
            [0.18, 0.805],
            [0.41, 0.29],
            [0.15, 0.53],
            [0.14, 0.13],
            [0.819, 0.232],
            [0.83, 0.67],
            [0.57, 0.917],
            [0.61, 0.05],
            [0.736, 0.451],
            [0.411, 0.52],
          ][j];
          if (j === 6) rh = 0.163;
        }
        let x = padX + rx * aw,
          y = padH + ry * ah;
        const radX = aw * rw,
          radY = ah * rh;
        let items = g.items
          .slice()
          .sort((a, b) => P[b].degree - P[a].degree || a - b);
        let root = [5, 6].includes(j) ? -j - 1 : g.root;
        if (root >= 0) items = items.filter((i) => i !== root);
        g.x = x;
        g.y = y;
        if (root >= 0) point(root, x, y, j === 9 ? 12 : 8, true);
        hubs.push({
          id: root,
          x,
          y,
          name:
            W < 800
              ? [
                  "Simulations",
                  "Devices",
                  "Organizations",
                  "Studies",
                  "Equipment",
                  "Simulators",
                  "Revisions",
                  "Fabrication",
                  "Workflows",
                  "Home",
                ][j]
              : g.name,
          c: g.color,
          g: j,
        });
        const count = items.length;
        items.forEach((id, t) => {
          let a = t * 2.399963 + 1.2 * j,
            dist = Math.sqrt((t + 3) / (count + 3));
          let lobes =
            1 +
            0.085 * sin(5 * a + j * 1.23) +
            0.09 * cos(3 * a - j) +
            0.045 * Math.sin(9 * a + 1);
          let R = dist * lobes * (0.89 + 0.15 * rnd(id + 18));
          a += 0.045 * sin(a * 6) + 0.025 * rnd(id);
          let nx = x + radX * R * cos(a),
            ny = y + radY * R * sin(a);
          if (W < 640) ny = clamp(padH, ny, padH + ah);
          let r =
            (1.7 +
              0.65 * rnd(id) +
              0.42 * Math.min(6, Math.log2(P[id].degree + 1)) +
              (1 - dist) * 1.4) *
            factor;
          if (j === 6) r *= 0.84;
          if (W < 640) r *= 0.66;
          point(id, nx, ny, r);
        });
      });
      // Relax the point field without adding any artificial edges.
      for (let pass = 0; pass < 6; pass++) {
        let bins = new Map(),
          cell = 28;
        for (let n of N) {
          if (!n) continue;
          let ix = Math.floor(n.x / cell),
            iy = Math.floor(n.y / cell);
          for (let dx = -1; dx <= 1; dx++)
            for (let dy = -1; dy <= 1; dy++) {
              let arr = bins.get((iy + dy) * 10000 + ix + dx);
              if (!arr) continue;
              for (let m of arr) {
                let gap = (m.r + n.r) * 1.16 + factor * 1.5,
                  ax = m.x - n.x,
                  ay = m.y - n.y,
                  d = Math.hypot(ax, ay);
                if (!d || d > gap) continue;
                let step = ((gap - d) * 0.49) / d;
                if (!m.hub) {
                  m.x += ax * step;
                  m.y += ay * step;
                }
                if (!n.hub) {
                  n.x -= ax * step;
                  n.y -= ay * step;
                }
              }
            }
          let k = iy * 10000 + ix;
          if (!bins.has(k)) bins.set(k, []);
          bins.get(k).push(n);
        }
      }
      lk = E.filter((e) => enabled[e.k]);
    }
    for (let e of lk) {
      let a = N[e.a],
        b = N[e.b];
      if (!a || !b) continue;
      let dx = b.x - a.x,
        dy = b.y - a.y;
      let x1 = a.x + dx * 0.32,
        y1 = a.y + dy * 0.32,
        x2 = b.x - dx * 0.32,
        y2 = b.y - dy * 0.32;
      if (over && a.g !== b.g) {
        let g = G[a.g],
          h = G[b.g],
          k = 0.22 + 0.06 * rnd(e.a * 3 + e.b),
          bend = 0.105 * (a.g < b.g ? 1 : -1);
        let offX = (h.y - g.y) * bend,
          offY = (g.x - h.x) * bend;
        x1 = g.x + (h.x - g.x) * k + offX + (a.x - g.x) * 0.33;
        y1 = g.y + (h.y - g.y) * k + offY + (a.y - g.y) * 0.33;
        x2 = h.x - (h.x - g.x) * k + offX + (b.x - h.x) * 0.33;
        y2 = h.y - (h.y - g.y) * k + offY + (b.y - h.y) * 0.33;
      } else {
        let bend = route
          ? 0.13
          : focus
            ? e.k === 2
              ? -0.085
              : 0.065
            : 0.135 * (rnd(a.id + b.id) > 0.5 ? 1 : -1);
        x1 += dy * bend;
        x2 += dy * bend;
        y1 -= dx * bend;
        y2 -= dx * bend;
      }
      L.push({ e, a, b, x1, y1, x2, y2 });
    }
  }
  function pos(n) {
    return {
      x: (n.x - W / 2) * z + W / 2 + tx,
      y: (n.y - H / 2) * z + H / 2 + ty,
    };
  }
  function arc(x, y, r, c, stroke, sw) {
    cx.beginPath();
    cx.arc(x, y, r, 0, TAU);
    cx.fillStyle = c;
    cx.fill();
    if (stroke) {
      cx.lineWidth = sw;
      cx.strokeStyle = stroke;
      cx.stroke();
    }
  }
  function radius(n) {
    return Math.max(1.45, n.r * Math.sqrt(z));
  }
  function draw() {
    const theme = getComputedStyle(document.documentElement);
    const paper = theme.getPropertyValue("--paper").trim(),
      ink = theme.getPropertyValue("--ink").trim();
    const rule = theme.getPropertyValue("--viewer-rule").trim();
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cx.clearRect(0, 0, W, H);
    if ($("zoomvalue")) $("zoomvalue").textContent = Math.round(z * 100) + "%";
    const pointing = hover !== null || hg >= 0,
      near = new Set();
    if (hover !== null) near.add(hover);
    let strong = [],
      ps = N.map(pos),
      thin = W < 650;
    for (let l of L) {
      if (
        pointing &&
        (l.a.id === hover || l.b.id === hover || l.a.g === hg || l.b.g === hg)
      ) {
        strong.push(l);
        near.add(l.a.id);
        near.add(l.b.id);
      }
    }
    function curve(l, bright = false) {
      let { a, b, e } = l,
        same = a.g === b.g,
        p = ps[a.id],
        q = ps[b.id];
      const local = focus || route,
        thick = bright || local;
      let col =
        G[
          (focus
            ? a.id === sel
              ? b
              : a
            : bright && hover !== null
              ? a.id === hover
                ? b
                : a
              : same || a.g === 9
                ? b
                : a
          ).g
        ].color;
      let op = local
        ? route
          ? 0.84
          : L.length > 50
            ? 0.27
            : 0.7
        : !over
          ? 0.24
          : same
            ? 0.27
            : a.hub || b.hub
              ? 0.15
              : 0.071;
      if (e.k === 1) op *= 0.45;
      if (e.k === 3 && over) op *= 0.38;
      if (pointing && !bright) op *= 0.18;
      if (bright) op = strong.length > 60 ? 0.25 : 0.86;
      if (over && e.k === 2 && !bright) op *= 0.72;
      cx.globalAlpha = op;
      cx.lineWidth = thick
        ? route
          ? 2.1
          : 1.45
        : clamp(0.45, (same ? 0.9 : 0.82) * Math.sqrt(z), 2);
      cx.strokeStyle = col;
      cx.setLineDash(
        e.k === 0
          ? []
          : e.k === 3
            ? [8, 4]
            : e.k === 2
              ? thick
                ? [5, 4]
                : [2.4, 3.1]
              : [1, 3],
      );
      const f = pos({ x: l.x1, y: l.y1 }),
        t = pos({ x: l.x2, y: l.y2 });
      cx.beginPath();
      cx.moveTo(p.x, p.y);
      cx.bezierCurveTo(f.x, f.y, t.x, t.y, q.x, q.y);
      cx.stroke();
      if (
        (thick || z > 2.6) &&
        e.k !== 2 &&
        (L.length < 90 || bright || z > 2.6)
      ) {
        let ang = Math.atan2(q.y - t.y, q.x - t.x),
          r = radius(b) + 2,
          x = q.x - r * cos(ang),
          y = q.y - r * sin(ang),
          len = thick ? 7 : 5;
        cx.fillStyle = col;
        cx.beginPath();
        cx.moveTo(x, y);
        cx.lineTo(x - len * cos(ang - 0.48), y - len * sin(ang - 0.48));
        cx.lineTo(x - len * cos(ang + 0.48), y - len * sin(ang + 0.48));
        cx.fill();
      }
    }
    for (let l of L) curve(l);
    for (let l of strong) curve(l, true);
    cx.setLineDash([]);
    cx.globalAlpha = 1;
    function paintNode(n) {
      let p = ps[n.id],
        r = radius(n),
        col = G[n.g].color;
      if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) return;
      let chosen = n.id === hover || sel === n.id;
      cx.globalAlpha =
        pointing && !near.has(n.id) && hg !== n.g && !chosen ? 0.14 : 1;
      if (chosen || n.hub || route) {
        arc(p.x, p.y, r + 4, paper, col, 1.4);
        arc(p.x, p.y, r + 1.5, col);
      } else arc(p.x, p.y, r, col, paper, Math.min(1.4, r * 0.24));
      cx.globalAlpha = 1;
    }
    N.forEach((n) => {
      if (!n.hub) paintNode(n);
    });
    N.forEach((n) => {
      if (n.hub) paintNode(n);
    });
    pillBoxes = [];
    cx.textBaseline = "middle";
    cx.textAlign = "center";
    function box(n, title, style = 0, allow = false) {
      let p = pos(n),
        id = n.id,
        c = G[n.g].color;
      let size =
        style === 1
          ? thin
            ? 11.5
            : clamp(13, W / 64, 16)
          : style === 2
            ? thin
              ? 12
              : 15
            : thin
              ? 11
              : 13;
      cx.font =
        (style ? "700 " : "400 ") +
        size +
        "px " +
        theme.getPropertyValue(style ? "--font-heading" : "--font-body");
      let max =
        style === 1
          ? thin
            ? 105
            : 225
          : style === 2
            ? Math.min(290, W * 0.64)
            : Math.min(W * (thin ? 0.32 : 0.24), 195);
      let s = title,
        ow = cx.measureText(s).width;
      if (ow > max) {
        while (s.length > 3 && cx.measureText(s + "…").width > max)
          s = s.slice(0, -1);
        s = s.trim() + "…";
      }
      let black = style === 2,
        hh = style === 1 ? (thin ? 23 : 31) : black ? 32 : 22;
      let ww =
        cx.measureText(s).width +
        (style === 1 ? (thin ? 23 : 35) : black ? 24 : 12);
      let x = p.x - ww / 2,
        y = style === 1 ? p.y - hh / 2 : p.y + radius(n) + 5;
      if (black && over) y = p.y + 19;
      if (thin && over && black) return;
      if (!style && focus && (p.x < 0 || p.x > W || p.y < 0 || p.y > H)) return;
      if (!style) {
        if (p.y < H * 0.46) y = p.y - radius(n) - hh - 4;
        if (y < 5) y = p.y + radius(n) + 3;
      }
      if (allow && style && z === 1) {
        x = clamp(5, x, W - ww - 5);
        y = clamp(6, y, H - hh - 6);
      }
      if (x + ww < 1 || y + hh < 1 || x > W - 1 || y > H - 1) return;
      if (focus && !style) {
        x = clamp(3, x, W - ww - 3);
        if (
          pillBoxes.some(
            (b) =>
              x < b.x + b.w + 3 &&
              x + ww + 3 > b.x &&
              y < b.y + b.h + 4 &&
              y + hh + 4 > b.y,
          )
        )
          y = y < p.y ? p.y + radius(n) + 4 : p.y - radius(n) - hh - 4;
      }
      if (
        !allow &&
        (x < 1 ||
          x + ww > W - 1 ||
          y < 0 ||
          y + hh > H - 2 ||
          pillBoxes.some(
            (b) =>
              x < b.x + b.w + 3 &&
              x + ww + 3 > b.x &&
              y < b.y + b.h + 4 &&
              y + hh + 4 > b.y,
          ))
      )
        return;
      let active = n.g === hg;
      cx.globalAlpha = over && pointing && !active && hover === null ? 0.58 : 1;
      cx.save();
      cx.beginPath();
      cx.rect(x, y, ww, hh);
      cx.fillStyle = black || active ? ink : paper;

      cx.fill();
      cx.restore();
      if (style === 1 && !active) {
        cx.strokeStyle = rule;
        cx.lineWidth = 0.85;
        cx.stroke();
      }
      if (style === 1)
        arc(x + (thin ? 10 : 15), y + hh / 2, thin ? 3.3 : 4.6, c);
      cx.fillStyle = black || active ? paper : ink;
      cx.fillText(
        s,
        x + ww / 2 + (style === 1 ? (thin ? 5 : 8) : 0),
        y + hh / 2 + 0.65,
      );
      cx.globalAlpha = 1;
      pillBoxes.push({ x, y, w: ww, h: hh, id, g: style === 1 ? n.g : -1 });
    }
    if (over) {
      for (let n of hubs) {
        if (n.g === 9) {
          let p = pos(n);
          cx.save();
          cx.translate(p.x, p.y);
          cx.strokeStyle = paper;
          cx.lineWidth = 1.55;
          cx.lineJoin = "round";
          cx.beginPath();
          cx.moveTo(-6, 0);
          cx.lineTo(0, -5.4);
          cx.lineTo(6, 0);
          cx.moveTo(-4.5, -1);
          cx.lineTo(-4.5, 5);
          cx.lineTo(4.5, 5);
          cx.lineTo(4.5, -1);
          cx.stroke();
          cx.restore();
          box(N[0], "Home", 2, true);
        } else if (z < 2.65) box(n, n.name, 1, true);
      }
    }
    if (focus) {
      box(N[sel], tit(sel), 2, true);
      let s = ps[sel];
      pillBoxes.push({
        x: s.x - 17,
        y: s.y - 17,
        w: 34,
        h: 34,
        id: sel,
        g: -1,
      });
    }
    if (route)
      route.nodes.forEach((i, j) => box(N[i], j + 1 + ". " + tit(i), 2, true));
    if (!route && (!over || z > 1.32)) {
      let list = N.filter(Boolean).sort(
        (a, b) => P[b.id].degree - P[a.id].degree,
      );
      for (let n of list) {
        if (n.id === sel || (over && n.hub && z < 2.65)) continue;
        if (
          (!focus || L.length > 38) &&
          z <= 1.25 &&
          pillBoxes.length > Math.max(9, Math.round((W * H) / 33000))
        )
          break;
        let s = tit(n.id).replace(
          / · (Simulator|Revised preview|Revision notes)$/,
          "",
        );
        box(n, s);
      }
    }
  }
  function pickAt(x, y) {
    for (let i = pillBoxes.length - 1; i >= 0; i--) {
      let b = pillBoxes[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    let best = null,
      dist = 1e10;
    for (let n of N) {
      if (!n) continue;
      let s = pos(n),
        d = sq(x - s.x) + sq(y - s.y);
      if (d < dist && d < sq(Math.max(8, radius(n) + 3))) {
        dist = d;
        best = { id: n.id, g: -1 };
      }
    }
    return best;
  }
  function enterHover(x, y) {
    let h = pickAt(x, y);
    const tip = $("tooltip");
    let next = h && h.g < 0 ? h.id : null,
      nextGroup = h?.g ?? -1;
    if (hover === next && hg === nextGroup) return;
    hover = next;
    hg = nextGroup;
    can.style.cursor = h ? "pointer" : "grab";
    if (!h) {
      tip.hidden = true;
      frame();
      return;
    }
    if (hg >= 0) {
      tip.innerHTML =
        "<b>" +
        esc(G[hg].name) +
        '</b><span class="small">' +
        F(G[hg].items.length) +
        " pages · Select to explore</span>";
    } else {
      let p = P[h.id];
      let e = focus ? L.find((v) => endpoint(v.e, sel) === h.id)?.e : null;
      tip.innerHTML =
        crumb(p) +
        "<b>" +
        esc(p.title) +
        '</b><div class="small">' +
        (e
          ? esc(
              e.k === 2
                ? e.data
                : e.k === 1
                  ? "Shared navigation"
                  : e.k === 3
                    ? edgeDesc(e)
                    : e.a === sel
                      ? "Linked from the selected page"
                      : "Links to the selected page",
            )
          : p.out.length +
            " out · " +
            p.inc.length +
            " in · " +
            p.rel.length +
            " related") +
        "</div>";
    }
    tip.hidden = false;
    tip.style.left =
      clamp(
        8,
        x + 16 + tip.offsetWidth > W ? x - 18 - tip.offsetWidth : x + 16,
        W - tip.offsetWidth - 8,
      ) + "px";
    tip.style.top = clamp(8, y + 14, H - tip.offsetHeight - 8) + "px";
    frame();
  }
  function dropHover() {
    hover = null;
    hg = -1;
    $("tooltip").hidden = true;
    frame();
  }
  function zoom(f, x = W / 2, y = H / 2) {
    dropHover();
    let nz = clamp(0.45, z * f, 12);
    tx = x - W / 2 - ((x - W / 2 - tx) * nz) / z;
    ty = y - H / 2 - ((y - H / 2 - ty) * nz) / z;
    z = nz;
    frame();
  }
  let ptr = new Map(),
    moved = false,
    dist0 = 0,
    startX,
    startY;
  can.onwheel = (e) => {
    e.preventDefault();
    zoom(
      Math.exp(
        clamp(-0.42, -e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0017), 0.42),
      ),
      e.offsetX,
      e.offsetY,
    );
  };
  can.onpointerdown = (e) => {
    dropHover();
    ptr.set(e.pointerId, [e.offsetX, e.offsetY]);
    can.setPointerCapture(e.pointerId);
    moved = ptr.size > 1;
    startX = e.offsetX;
    startY = e.offsetY;
    dist0 = 0;
    can.style.cursor = "grabbing";
  };
  can.onpointermove = (e) => {
    let x = e.offsetX,
      y = e.offsetY;
    if (!ptr.has(e.pointerId)) {
      if (e.pointerType !== "touch") enterHover(x, y);
      return;
    }
    let [px, py] = ptr.get(e.pointerId);
    ptr.set(e.pointerId, [x, y]);
    if (ptr.size === 2) {
      let [a, b] = [...ptr.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (dist0) zoom(d / dist0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      dist0 = d;
      moved = true;
      return;
    }
    if (Math.hypot(x - startX, y - startY) > 4) moved = true;
    if (moved) {
      tx += x - px;
      ty += y - py;
      frame();
    }
  };
  can.onpointerup = (e) => {
    ptr.delete(e.pointerId);
    can.style.cursor = "grab";
    if (moved) return;
    let h = pickAt(e.offsetX, e.offsetY);
    if (h) {
      if (h.g >= 0) go("map", -1, h.g);
      else if (h.id !== sel) go("map", h.id, -1);
    }
  };
  can.onpointercancel = (e) => ptr.delete(e.pointerId);
  can.onpointerleave = dropHover;
  $("side").onpointerover = (e) => {
    let el = e.target.closest("[data-group]");
    if (over && el) {
      hg = +el.dataset.group;
      frame();
    }
  };
  $("side").onpointerout = (e) => {
    if (hg !== -1 && e.target.closest("[data-group]")) {
      hg = -1;
      frame();
    }
  };

  function groupOptions(g) {
    return (
      '<option value="-1">All sections</option>' +
      [...seq, 9]
        .map(
          (i) =>
            '<option value="' +
            i +
            '" ' +
            (g === i ? "selected" : "") +
            ">" +
            G[i].name +
            "</option>",
        )
        .join("")
    );
  }
  function options(vals, pick, first) {
    return (
      '<option value="">' +
      first +
      "</option>" +
      vals
        .map(
          (v) =>
            "<option " +
            (pick === v ? "selected" : "") +
            ' value="' +
            esc(v) +
            '">' +
            esc(v) +
            "</option>",
        )
        .join("")
    );
  }
  function searchbox(id, hint, q = "") {
    return (
      '<label class="searchbox">' +
      I("search", 18) +
      '<input type="search" aria-label="' +
      hint +
      '" id="' +
      id +
      '" placeholder="' +
      hint +
      '" value="' +
      esc(q) +
      '"></label>'
    );
  }
  function directory() {
    $("pages").innerHTML =
      '<div class="directory"><div class="spread"><h2 class="view-title">Page directory</h2>' +
      btn("csv", "Export CSV", "download") +
      '</div><div class="filters">' +
      searchbox("dq", "Search titles, paths and controls", filters.q) +
      '<select id="dg" aria-label="Section">' +
      groupOptions(filters.g) +
      '</select><select id="dt" aria-label="Page type">' +
      options(
        [...new Set(P.map((p) => p.type))].sort(),
        filters.t,
        "All page types",
      ) +
      '</select><select id="dz" aria-label="Equipment zone" style="max-width:190px">' +
      options(
        [...new Set(P.map((p) => p.zone).filter(Boolean))].sort(),
        filters.z,
        "All zones",
      ) +
      '</select><button data-do="dir:-1" class="bare">Clear</button></div><div id="directoryList"></div></div>';
    for (let key of ["q", "t", "g", "z"])
      $("d" + key).oninput = (e) => {
        filters[key] = key === "g" ? +e.target.value : e.target.value;
        pageNum = 0;
        renderTable();
      };
    $("pages").scrollTop = 0;
    renderTable();
  }
  function filtered() {
    let l = P.filter(
      (p) =>
        (filters.g < 0 || p.g === filters.g) &&
        (!filters.t || p.type === filters.t) &&
        (!filters.z || p.zone === filters.z),
    );
    l = query(filters.q, l);
    if (filters.sort === "alpha")
      l.sort((a, b) => a.title.localeCompare(b.title, "en", { numeric: true }));
    if (["out", "inc", "rel"].includes(filters.sort))
      l.sort((a, b) => b[filters.sort].length - a[filters.sort].length);
    if (filters.sort === "fewest")
      l.sort((a, b) => a.inc.length - b.inc.length);
    return l;
  }
  function renderTable() {
    const list = filtered(),
      limit = 50,
      n = Math.ceil(list.length / limit),
      chunk = list.slice(pageNum * limit, pageNum * limit + limit);
    let s =
      '<div class="spread"><span class="small">' +
      F(list.length) +
      " of " +
      F(P.length) +
      ' pages</span><select id="ds" aria-label="Sort pages">' +
      [
        ["main", "Relevance"],
        ["alpha", "Name A–Z"],
        ["inc", "Most incoming links"],
        ["fewest", "Fewest incoming links"],
        ["out", "Most outgoing links"],
        ["rel", "Most related pages"],
      ]
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '" ' +
            (filters.sort === k ? " selected" : "") +
            ">" +
            v +
            "</option>",
        )
        .join("") +
      "</select></div>";
    s += chunk.length
      ? '<div class="table"><div class="record head"><span>Page</span><span>Type</span><span class="recnum" title="Links from other pages">In</span><span class="recnum" title="Links to other pages">Out</span><span class="recnum">Related</span><span>View</span></div>' +
        chunk
          .map(
            (p) =>
              '<div class="record"><button style="min-width:0" data-do="read:' +
              p.id +
              '" title="' +
              esc(p.title) +
              '"><span class="rtitle">' +
              dot(p.g) +
              " &nbsp;" +
              esc(p.title) +
              '</span><span class="rpath">' +
              esc(p.url) +
              '</span></button><span class="small">' +
              esc(p.type) +
              '</span><span class="recnum">' +
              p.inc.length +
              '</span><span class="recnum">' +
              p.out.length +
              '</span><span class="recnum">' +
              p.rel.length +
              '</span><div class="row">' +
              icon("pick:" + p.id, "Show on map", "map", "clear") +
              icon("read:" + p.id, "Read guide", "book", "clear") +
              "</div></div>",
          )
          .join("") +
        "</div>"
      : '<div class="note">No matches. Try a shorter search or clear the filters.</div>';
    if (n > 1)
      s +=
        '<div class="spread padtop"><button class="btn" data-do="pg:-1" ' +
        (!pageNum ? "disabled" : "") +
        ">Previous</button><span>Page " +
        (pageNum + 1) +
        " of " +
        n +
        '</span><button class="btn" data-do="pg:1" ' +
        (pageNum + 1 >= n ? "disabled" : "") +
        ">Next</button></div>";
    $("directoryList").innerHTML = s;
    $("ds").onchange = (e) => {
      filters.sort = e.target.value;
      pageNum = 0;
      renderTable();
    };
  }
  function manual() {
    $("shelf").innerHTML =
      '<div class="shelftop"><div class="spread"><button class="bare" data-do="read:-1">Manual home</button>' +
      icon("shelf", "Read article", "book", "onlymobile clear") +
      "</div>" +
      searchbox("bq", "Search the manual", bookq) +
      '<select id="bg" style="width:100%" aria-label="Manual section">' +
      groupOptions(bookg) +
      '</select><div id="bookcount" class="cap"></div></div><div id="booklist"></div>';
    $("bg").onchange = (e) => {
      bookg = +e.target.value;
      lim = 45;
      renderShelf();
    };
    $("bq").oninput = (e) => {
      bookq = e.target.value;
      lim = 45;
      renderShelf();
    };
    renderShelf();
    $("reader").scrollTop = 0;
    let p = P[sel];
    $("article").innerHTML =
      '<div class="onlymobile" style="margin-bottom:20px">' +
      btn("shelf", "Browse manual", "list") +
      "</div>" +
      (p ? article(p) : intro());
  }
  function renderShelf() {
    let list = query(
      bookq,
      P.filter((p) => bookg === -1 || p.g === bookg),
    );
    $("bookcount").textContent = F(list.length) + " pages";
    $("booklist").innerHTML =
      list
        .slice(0, lim)
        .map(
          (p) =>
            '<button class="docitem ' +
            (sel === p.id ? "on" : "") +
            '" data-do="read:' +
            p.id +
            '" title="' +
            esc(p.url) +
            '">' +
            dot(p.g) +
            '<span class="content">' +
            esc(p.title) +
            '<span class="desc">' +
            esc(p.type) +
            "</span></span></button>",
        )
        .join("") +
      (list.length > lim
        ? btn("morebook", "Show more", "plus", "clear")
        : list.length
          ? ""
          : '<p class="small">No matches. Change the search or section.</p>');
    if (lim === 45) $("booklist").scrollTop = 0;
  }
  function intro() {
    let starts = [
      [
        "/",
        "Find a device, lab or study",
        "Use site search and the manufacturer index.",
      ],
      [
        "/devices/01-utah-microelectrode-array/",
        "Trace a device from hardware to evidence",
        "Explore the Utah Array’s geometry, recording data and studies.",
      ],
      [
        "/simulations/neuron-selectivity/",
        "Investigate single-neuron control",
        "Move between the guided experiments and the underlying evidence.",
      ],
      [
        "/cortex/",
        "Run a cortical experiment",
        "Place an implant, replay a spike and compare pinned results.",
      ],
      [
        "/simulations/retinal-implant/",
        "Follow an image through the retina",
        "Change the visual stimulus, inspect cells and test arrays.",
      ],
      [
        "/simulations/foundry/atlas/",
        "Connect device designs to instruments",
        "Read process steps, evidence and equipment matches.",
      ],
      [
        "/simulations/equipment/updates/",
        "Follow a file between instruments",
        "Explore the connected workflows and updated viewers.",
      ],
      [
        "/simulations/crystal-palace/",
        "Navigate Crystal Palace",
        "Find the laboratory stations and explore desktop and VR controls.",
      ],
    ];
    return (
      '<h2 class="view-title">Site manual</h2><p class="summary">Pick a page to see what it does, how to use it and which pages connect to it. Search by device, experiment, equipment ID or control name.</p><div class="guide"><h3>Starting points</h3>' +
      starts
        .map(
          ([u, t, d]) =>
            '<button class="starter" data-do="read:' +
            idOf(u) +
            '">' +
            dot(byUrl.get(u).g) +
            "<span><b>" +
            t +
            "</b><small>" +
            d +
            "</small></span>" +
            I("right") +
            "</button>",
        )
        .join("") +
      '<h3>How the site fits together</h3><p>Organizations connect to devices and studies. A study can use another group’s hardware. Check its device and collaboration fields before assigning ownership. Device sheets link into the Foundry, where a profile can identify instruments for an individual process step.</p><p class="padtop">For a station, start at its equipment record. Compare the original simulator, revision brief and standalone viewer by the two-part ID. An updated workflow can use only a small part of the model. Read its evidence notes before interpreting results.</p><h3>Shared controls</h3><p>On pages with the main header, use Ctrl or ⌘ + K to open site search. Navigate suggestions with the arrow keys and Enter. Use Theme to change the reading palette. Standalone viewers can have their own controls.</p><div class="actions">' +
      btn("md", "Download manual", "download") +
      btn("about", "Coverage and downloads", "info") +
      btn("path", "Find a path", "path") +
      "</div></div>"
    );
  }
  function extra(p) {
    const details = (title, arr, make) =>
      arr?.length
        ? "<details><summary>" +
          esc(title) +
          " · " +
          arr.length +
          '</summary><div class="detailslist">' +
          arr.map(make).join("") +
          "</div></details>"
        : "";
    let r =
      details("Section outline", p.toc, ([title, h]) =>
        h
          ? ext(host + p.url + "#" + encodeURIComponent(h), title)
          : "<span>" + esc(title) + "</span>",
      ) +
      details("Linked resources", p.assets, ([title, url]) =>
        ext(url, title || url.split("/").at(-1)),
      ) +
      details("External references", p.refs, ([title, url]) =>
        ext(url, title || url.slice(0, 100)),
      ) +
      details("Alternate views", p.variants, ([title, url]) =>
        ext(host + url, title || url),
      ) +
      details("Redirects here", p.aliases, (u) => ext(host + u, u));
    let source = p.source.includes("manifest.json")
      ? "Build manifest"
      : p.source.includes("/zones/")
        ? "Equipment data"
        : "Source file";
    r +=
      '<div style="margin:20px 0" class="small break"><b>' +
      source +
      " · </b>" +
      ext(
        "https://github.com/corbins-cryo-pod/buildthesimulation/blob/" +
          DB.commit +
          "/" +
          p.source,
        p.source,
      ) +
      "</div>";
    return r;
  }
  function fabrication(p) {
    if (!p.profile) return "";
    let str =
      '<section class="reference"><h2>Fabrication routes</h2><p class="small">Foundry status · ' +
      esc(p.fab) +
      ". Equipment IDs below identify potential tool matches for the named step.</p>";
    for (let id of p.profile) {
      let profile = DB.profiles[id];
      str +=
        "<details><summary>" +
        esc(profile.title) +
        "</summary><p>" +
        esc(profile.summary) +
        "</p><ol>" +
        profile.steps
          .map(
            (s) =>
              "<li>" +
              esc(s.title) +
              ' <span class="tiny">(' +
              esc(s.status) +
              ')</span><div class="row" style="flex-wrap:wrap">' +
              s.tools
                .filter((t) => byUrl.has("/simulations/equipment/" + t + "/"))
                .map(
                  (t) =>
                    '<button class="bare" title="' +
                    esc(byUrl.get("/simulations/equipment/" + t + "/").title) +
                    '" data-do="read:' +
                    idOf("/simulations/equipment/" + t + "/") +
                    '">' +
                    esc(t) +
                    "</button>",
                )
                .join("") +
              "</div></li>",
          )
          .join("") +
        "</ol></details>";
    }
    return (
      str +
      '<div class="padtop">' +
      ext(
        host + p.url + "#device-manufacturing",
        "Manufacturing on the device sheet",
      ) + " · " + ext(
        host + "/simulations/foundry/atlas/#device=" + p.url.split("/")[2],
        "Compare in the manufacturing atlas",
      ) +
      "</div></section>"
    );
  }
  function versions(p) {
    if (!/^\d\d-\d\d$/.test(p.code || "")) return "";
    let order = [
      "Instrument record",
      "Simulator",
      "Revision brief",
      "Revised viewer",
      "Updated viewer",
      "Prototype",
      "Supplement",
      "Workflow",
    ];
    let others = P.filter((x) => x.code === p.code && x.id !== p.id).sort(
      (a, b) => order.indexOf(a.type) - order.indexOf(b.type),
    );
    return (
      '<section class="reference"><h2>Station ' +
      p.code +
      '</h2><p class="small">' +
      esc(p.zone || "Equipment family") +
      '</p><div class="list">' +
      others
        .map((x) =>
          row(
            x.id,
            x.station
              ? "Crystal Palace · " +
                  (x.station === "documentary"
                    ? "Documentary exhibit"
                    : "Virtual exercise")
              : x.type,
            "read",
          ),
        )
        .join("") +
      "</div></section>"
    );
  }
  function article(p) {
    return (
      '<div class="spread">' +
      crumb(p) +
      icon("print", "Print this guide", "print", "clear") +
      '</div><h2 class="view-title">' +
      esc(p.title) +
      '</h2><p class="summary">' +
      esc(p.summary) +
      '</p><div class="actions">' +
      live(p) +
      btn("pick:" + p.id, "Show on map", "map") +
      btn("path", "Find path", "path") +
      '</div><div class="rpath break" style="margin-top:16px;white-space:normal">' +
      esc(p.url) +
      "</div>" +
      guide(p) +
      versions(p) +
      fabrication(p) +
      '<section class="reference"><h2>Page reference</h2>' +
      (p.controls.length
        ? "<details><summary>Controls and options · " +
          p.controls.length +
          "</summary>" +
          controls(p) +
          "</details>"
        : "") +
      extra(p) +
      '</section><section class="reference"><h2>Connections</h2>' +
      connections(p, true) +
      "</section>"
    );
  }
  function modal(title, body) {
    let d = $("dialog");
    d.innerHTML =
      '<div class="dialogHead"><h2>' +
      title +
      "</h2>" +
      icon("dismiss", "Close dialog", "close", "clear") +
      '</div><div class="dialogBody">' +
      body +
      "</div>";
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }
  function about() {
    modal(
      "About the atlas",
      '<p class="summary">A reference for ' +
        ext(host + "/", "Build the Simulation") +
        '. This snapshot was collected on December 21, 2026.</p><h3>Reading the map</h3><p>Each dot represents one page. Select a section label to isolate its pages or pick a dot to see that page and its neighbors. Zoom in to reveal titles. Line ends show direction in focused views. Positions group pages by topic and carry no numerical meaning.</p><div class="note">Solid lines represent links in page markup. Long dashes mark destinations revealed by controls in the Foundry atlas, the Crystal Palace equipment picker and the stimulation archive. Short dashes show related topics or workflow matches. Dotted lines show shared navigation. A related page need not be directly reachable.</div><p>Use Find path for the shortest sequence between two pages. Choose site links for a route through the page content and interactive selectors. The Directory and Manual also work with a keyboard.</p>' +
        "<h3>What the snapshot covers</h3><p>" +
        F(P.length) +
        " unique pages, " +
        F(edgeTotals[0]) +
        " links in page markup, " +
        F(edgeTotals[3]) +
        " interactive links, " +
        F(edgeTotals[2]) +
        " topic pairs and " +
        F(edgeTotals[1]) +
        " additional navigation links. A pair can have both a link and a topic match. Repeated links from one page to the same destination count once. The home page is separate from the nine sections.</p>" +
        "<p>Sources include live HTML, the " +
        ext(host + "/search-index.json", "search index") +
        ", the " +
        ext(
          host + "/simulations/equipment/catalogue.json",
          "equipment catalog",
        ) +
        ", device routes in the Foundry, and " +
        ext(
          "https://github.com/corbins-cryo-pod/buildthesimulation/tree/" +
            DB.commit,
          "GitHub main at " + DB.commit.slice(0, 8),
        ) +
        ". The source link in each guide points to a content file, page template or build manifest.</p>" +
        "<p>The index combines initial markup with selected links verified in scripts and manifests. Some modes, logged-in functions, VR actions and links created by JavaScript may be missing. Query strings and fragments share a page entry. The index omits an unfilled viewer template, non-page assets and unlisted pages absent from these sources. The guides describe documented behavior. Individual experiments and external references have not all been tested.</p>" +
        "<details><summary>Pages without an incoming content link · " +
        P.filter((p) => !p.inc.length).length +
        '</summary><p class="small">These include embedded views and alternate routes. They may still be reachable through scripts, search or an external link.</p>' +
        P.filter((p) => !p.inc.length)
          .map((p) => row(p.id, p.url, "read"))
          .join("") +
        "</details>" +
        "<details><summary>Redirects encountered · " +
        Object.keys(DB.aliases).length +
        "</summary>" +
        Object.entries(DB.aliases)
          .map(
            ([a, b]) =>
              '<div class="note break">' +
              esc(a) +
              "<br>Opens " +
              ext(host + b, b) +
              "</div>",
          )
          .join("") +
        "</details>" +
        '<div class="note warn">One unresolved page link. ' +
        ext(
          host + "/simulations/microfabrication/",
          "Microfabrication Laboratory",
        ) +
        " links to /simulations/microfabrication/methods/, which returned HTTP 404.</div>" +
        '<h3>Keep a copy</h3><p>Save a self-contained HTML copy for offline browsing. The live pages and references still need an internet connection. The data export includes the page guides, source paths and typed connections.</p><div class="actions">' +
        btn("offline", "Save offline atlas", "download", "primary") +
        btn("md", "Manual Markdown", "book") +
        btn("json", "Data JSON", "download") +
        btn("edgecsv", "Connections CSV", "download") +
        "</div>",
    );
  }
  let idx = 0;
  function search() {
    let d = $("dialog");
    d.innerHTML =
      '<div class="dialogHead">' +
      I("search", 22) +
      '<input autofocus id="q" type="search" aria-label="Search the atlas" placeholder="Search pages, controls, equipment IDs…" autocomplete="off">' +
      icon("dismiss", "Close search", "close", "clear") +
      '</div><div id="hits" class="searchresults"></div>';
    d.showModal();
    $("q").focus();
    function fill() {
      idx = 0;
      let q = $("q").value.trim();
      let all = query(q);
      results = q
        ? all.slice(0, 60)
        : priority.slice(6, 14).map((u) => byUrl.get(u));
      $("hits").innerHTML =
        '<div class="cap">' +
        (q
          ? F(all.length) + " results" + (all.length > 60 ? " · First 60" : "")
          : "Quick access") +
        "</div>" +
        results
          .map((p, i) =>
            row(
              p.id,
              p.type + " · " + p.url,
              tab === "manual" ? "read" : "pick",
              "searchitem" + (!i ? " on" : ""),
            ),
          )
          .join("") +
        (!all.length
          ? '<p class="note">No matching page. Try a shorter title, a tool name or an ID such as 01-01.</p>'
          : "");
      $("hits").scrollTop = 0;
    }
    $("q").oninput = fill;
    $("q").onkeydown = (e) => {
      if (!results.length) return;
      if (e.key === "Enter") {
        $("hits").querySelector(".on").click();
        return;
      }
      if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      idx =
        (idx + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
        results.length;
      let arr = $("hits").querySelectorAll(".searchitem");
      arr.forEach((a, i) => a.classList.toggle("on", i === idx));
      arr[idx].scrollIntoView({ block: "nearest" });
    };
    fill();
  }
  function findPath(a, b, mode = 0) {
    let parent = new Map([[a, null]]),
      queue = [a];
    for (let i = 0; i < queue.length && !parent.has(b); i++) {
      let j = queue[i],
        p = P[j];
      let adj = p.out;
      if (mode === 1) adj = adj.concat(p.nav);
      if (mode === 2) adj = adj.concat(p.rel);
      for (let e of adj) {
        let t = endpoint(e, j);
        if (parent.has(t)) continue;
        parent.set(t, { from: j, e });
        queue.push(t);
      }
    }
    if (!parent.has(b)) return null;
    let nodes = [b],
      edges = [];
    let q = b;
    while (q !== a) {
      let r = parent.get(q);
      nodes.unshift(r.from);
      edges.unshift(r.e);
      q = r.from;
    }
    return { nodes, edges, mode };
  }
  let ends = [0, 0],
    rm = 0;
  function pathfinder() {
    ends = route
      ? [route.nodes[0], route.nodes.at(-1)]
      : [
          sel >= 0 ? sel : idOf("/devices/01-utah-microelectrode-array/"),
          idOf("/simulations/equipment/01-01/"),
        ];
    if (ends[0] === ends[1]) ends[1] = idOf("/simulations/foundry/atlas/");
    rm = route?.mode ?? 0;
    modal(
      "Find a path",
      '<p class="small">Choose two pages to find the shortest route. Page links are directional. Topic connections work both ways.</p>' +
        [0, 1]
          .map(
            (i) =>
              '<div class="endpoints"><div class="spread"><label for="ep' +
              i +
              '">' +
              (i ? "To" : "From") +
              "</label>" +
              (i
                ? ""
                : '<button class="bare" data-do="swap">' +
                  I("swap", 15) +
                  " Swap</button>") +
              '</div><input type="search" id="ep' +
              i +
              '" autocomplete="off" value="' +
              esc(tit(ends[i])) +
              '"><div id="matches' +
              i +
              '" class="choices" hidden></div></div>',
          )
          .join("") +
        '<label class="endpoints" style="display:block">Connections<select id="mode" style="width:100%;margin-top:6px"><option value="0">Site links, including interactive links</option><option value="1">Site links and shared navigation</option><option value="2">Site links and related topics</option></select></label><div class="actions">' +
        btn("runpath", "Show path", "path", "primary") +
        '</div><div id="patherror" role="status"></div>',
    );
    $("mode").value = rm;
    $("mode").onchange = (e) => (rm = +e.target.value);
    for (let k of [0, 1]) {
      let a = $("ep" + k);
      a.onfocus = () => {
        a.select();
        $("matches" + (1 - k)).hidden = true;
      };
      a.oninput = () => {
        let box = $("matches" + k);
        ends[k] = -1;
        let l = query(a.value).slice(0, 10);
        box.hidden = false;
        box.innerHTML =
          l.map((p) => row(p.id, p.url, "end:" + k, "searchitem")).join("") ||
          '<div class="note">No matches</div>';
        box.scrollTop = 0;
      };
      a.onkeydown = (e) => {
        let b = $("matches" + k).querySelector("button");
        if (
          (e.key === "Enter" || e.key === "ArrowDown") &&
          !$("matches" + k).hidden &&
          b
        ) {
          e.preventDefault();
          if (e.key === "Enter") b.click();
          else b.focus();
        }
      };
    }
  }
  function routeInfo() {
    return (
      '<div class="section"><div class="spread"><h2>Shortest path</h2>' +
      icon("home", "Close path", "close", "clear") +
      '</div><p class="small padtop">' +
      route.edges.length +
      (route.edges.length === 1 ? " step · " : " steps · ") +
      ["Site links", "Includes shared navigation", "Includes related topics"][
        route.mode
      ] +
      '</p></div><div class="section">' +
      route.nodes
        .map((i, k) => {
          let e = route.edges[k];
          return (
            row(i, P[i].type) +
            (e
              ? '<div class="routeleg break"><span class="cap">' +
                togNames[e.k] +
                "</span><br>" +
                esc(edgeDesc(e)) +
                ((e.k === 0 || e.k === 3) && e.data[0]
                  ? "<br>" + ext(host + e.data[0][0], "Follow link", "small")
                  : "") +
                "</div>"
              : "")
          );
        })
        .join("") +
      '<div class="actions">' +
      btn("path", "Edit path", "path") +
      "</div></div>"
    );
  }
  function saveFile(data, name, mime) {
    let url = URL.createObjectURL(new Blob([data], { type: mime })),
      a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }
  function csv(arr, name) {
    const s = (x) => {
      let v = String(x ?? "");
      if (/^[=+@\-\t\r]/.test(v)) v = "'" + v;
      return '"' + v.replaceAll('"', '""') + '"';
    };
    saveFile(
      "\ufeff" + arr.map((r) => r.map(s).join(",")).join("\r\n"),
      name + ".csv",
      "text/csv;charset=utf-8",
    );
  }
  function exportManual() {
    const lines = [
      "# Build the Simulation • Site manual",
      "",
      "December 21, 2026  |  " + F(P.length) + " pages",
      "",
      "Open a page title to use the site. Equipment records, original simulators and revisions have separate entries. Control lists reflect initial page markup. Some controls appear only after a selection. The last section of each entry separates site links from suggested reading.",
      "",
      "## Sections",
      "",
    ];
    const cleanmd = (s) =>
      String(s)
        .replaceAll("\\", "\\\\")
        .replaceAll("[", "\\[")
        .replaceAll("]", "\\]")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll("|", "\\|")
        .replaceAll("*", "\\*")
        .replaceAll("_", "\\_")
        .replaceAll("`", "\\`");
    const md = (p) =>
      "[" +
      cleanmd(p.title) +
      "](" +
      host +
      encodeURI(p.url).replaceAll("(", "%28").replaceAll(")", "%29") +
      ")";
    const order = [9, ...seq];
    for (let id of order)
      lines.push("- [" + G[id].name + "](#section-" + id + ")");
    for (let id of order) {
      let g = G[id];
      lines.push(
        "",
        '<a id="section-' + id + '"></a>',
        "",
        "## " + g.name,
        "",
        g.desc,
        "",
      );
      let items = g.items
        .map((i) => P[i])
        .sort((a, b) =>
          a.rank < 100 || b.rank < 100
            ? a.rank - b.rank
            : a.title.localeCompare(b.title, "en", { numeric: true }),
        );
      for (let p of items) {
        lines.push(
          "### " + md(p),
          "",
          "*" +
            cleanmd(p.type) +
            "* · [Source](" +
            "https://github.com/corbins-cryo-pod/buildthesimulation/blob/" +
            DB.commit +
            "/" +
            encodeURI(p.source) +
            ")",
          "",
          cleanmd(p.summary),
          "",
          "**How to use it**",
          "",
          ...p.steps.map((s, i) => i + 1 + ". " + cleanmd(s)),
          "",
          "**Features and outputs**",
          "",
          ...p.features.map((s) => "- " + cleanmd(s)),
          "",
        );
        for (let s of p.tips) lines.push("> " + cleanmd(s), "");
        if (p.controls.length)
          lines.push(
            "**Controls in the initial page**",
            "",
            "| Section | Control | Options or range |",
            "|---|---|---|",
            ...p.controls.map(
              ([n, d, g]) =>
                "| " +
                cleanmd(g) +
                " | " +
                cleanmd(n) +
                " | " +
                cleanmd(d) +
                " |",
            ),
            "",
          );
        if (p.profile)
          for (let i of p.profile) {
            let f = DB.profiles[i];
            lines.push(
              "**" + cleanmd(f.title) + "**",
              "",
              cleanmd(f.summary || "") || "Foundry route",
              "",
              "",
              ...f.steps.map(
                (s, i) =>
                  i +
                  1 +
                  ". " +
                  cleanmd(s.title) +
                  (s.tools.length ? " · " + s.tools.join(", ") : ""),
              ),
              "",
            );
          }
        if (p.out.length)
          lines.push(
            "**Links to**",
            "",
            p.out.map((e) => md(P[e.b])).join(" · "),
            "",
          );
        if (p.inc.length)
          lines.push(
            "**Linked from**",
            "",
            p.inc.map((e) => md(P[e.a])).join(" · "),
            "",
          );
        if (p.rel.length)
          lines.push(
            "**Related reading**",
            "",
            ...p.rel.map(
              (e) => "- " + md(P[endpoint(e, p.id)]) + " · " + cleanmd(e.data),
            ),
            "",
          );
        if (p.missing.length)
          lines.push(
            "Unavailable during the snapshot · " + p.missing.join(", "),
            "",
          );
      }
    }
    saveFile(
      lines.join("\n"),
      "BuildTheSimulation-Manual.md",
      "text/markdown;charset=utf-8",
    );
  }

  function action(str) {
    let [k, v, b] = str.split(":"),
      n = +v,
      d = $("dialog");
    if (
      d.open &&
      ![
        "runpath",
        "swap",
        "end",
        "json",
        "md",
        "offline",
        "edgecsv",
        "toggle",
      ].includes(k)
    )
      d.close();
    switch (k) {
      case "home":
        go();
        break;
      case "tab":
        if (v === tab && v === "map") {
          go();
          break;
        }
        if (v === tab && v === "manual") {
          go("manual");
          break;
        }
        if (v !== tab) {
          if (v === "manual") {
            bookg = -1;
            bookq = "";
            lim = 45;
          }
          go(v, v === "manual" ? sel : -1, v === "pages" ? group : -1);
        }
        break;
      case "group":
        go("map", -1, n);
        break;
      case "pick":
        go("map", n);
        break;
      case "read":
        if (n < 0 || tab !== "manual") {
          bookq = "";
          bookg = -1;
          lim = 45;
        }
        go("manual", n);
        break;
      case "gmanual":
        bookq = "";
        bookg = n;
        lim = 45;
        go("manual", G[n].root);
        if (innerWidth <= 760) $("manual").classList.add("browse");
        break;
      case "dir":
        go("pages", -1, n);
        break;
      case "part": {
        let y = $("side").scrollTop;
        part = v;
        paintSide();
        $("side").scrollTop = Math.min(
          y,
          $("side").querySelector(".smallTabs").offsetTop,
        );
        break;
      }
      case "back": {
        let id = prev.pop();
        if (id !== undefined) {
          sel = -1;
          go("map", id);
        }
        break;
      }
      case "close":
        go();
        break;
      case "hide":
        hidden = !hidden;
        $("side").hidden = hidden;
        maptools();
        resetMap();
        break;
      case "expand":
        $("side").classList.toggle("expand");
        paintSide(true);
        break;
      case "shelf":
        $("manual").classList.toggle("browse");
        break;
      case "toggle":
        enabled[n] = !enabled[n];
        paintSide(true);
        if (d.open)
          $("dialog").querySelector(".dialogBody").innerHTML = toggles();
        layout();
        frame();
        break;
      case "layers":
        modal("Map filters", toggles());
        break;
      case "groups":
        modal(
          "Explore a section",
          seq
            .map(
              (i) =>
                '<button class="starter" data-do="group:' +
                i +
                '">' +
                dot(i) +
                "<span>" +
                G[i].name +
                '</span><span class="small">' +
                G[i].items.length +
                "</span>" +
                I("right", 15) +
                "</button>",
            )
            .join(""),
        );
        break;
      case "fit":
        resetMap();
        break;
      case "minus":
        zoom(0.8);
        break;
      case "plus":
        zoom(1.25);
        break;
      case "about":
        about();
        break;
      case "search":
        search();
        break;
      case "path":
        pathfinder();
        break;
      case "swap":
        ends.reverse();
        for (let j of [0, 1]) {
          $("ep" + j).value = tit(ends[j]);
          $("matches" + j).hidden = true;
        }
        break;
      case "end":
        ends[n] = +b;
        $("ep" + n).value = tit(+b);
        $("matches" + n).hidden = true;
        $("patherror").textContent = "";
        break;
      case "runpath": {
        if (ends.some((i) => i < 0) || ends[0] === ends[1]) {
          $("patherror").innerHTML =
            '<div class="note">Choose two different pages from the results.</div>';
          break;
        }
        let r = findPath(...ends, rm);
        if (r) {
          d.close();
          go("map", -1, -1, r);
        } else
          $("patherror").innerHTML =
            '<div class="note">There’s no route in this direction with these connections. Try swapping the pages or changing which connections are included.</div>';
        break;
      }
      case "pg":
        pageNum += n;
        renderTable();
        $("pages").scrollTop = 0;
        break;
      case "morebook": {
        let y = $("booklist").scrollTop;
        lim += 100;
        renderShelf();
        $("booklist").scrollTop = y;
        break;
      }
      case "csv":
        csv(
          [
            [
              "Page",
              "URL",
              "Section",
              "Type",
              "Summary",
              "Incoming",
              "Outgoing",
              "Related",
              "How to use",
              "Features",
              "Notes",
              "Repository path",
            ],
            ...filtered().map((p) => [
              p.title,
              host + p.url,
              G[p.g].name,
              p.type,
              p.summary,
              p.inc.length,
              p.out.length,
              p.rel.length,
              p.steps.join("\n"),
              p.features.join("\n"),
              p.tips.join("\n"),
              p.source,
            ]),
          ],
          "BuildTheSimulation-pages",
        );
        break;
      case "edgecsv":
        csv(
          [
            ["From", "To", "Kind", "Direction", "Evidence"],
            ...E.map((e) => [
              P[e.a].url,
              P[e.b].url,
              togNames[e.k],
              e.k === 2 ? "Both" : "Directed",
              edgeDesc(e),
            ]),
          ],
          "BuildTheSimulation-connections",
        );
        break;
      case "md":
        exportManual();
        break;
      case "offline":
        saveFile(
          offlinePage(),
          "BuildTheSimulation-Atlas.html",
          "text/html;charset=utf-8",
        );
        break;
      case "json":
        saveFile(
          JSON.stringify({
            date: "2026-12-21",
            site: host,
            sections: G.map((g) => g.name),
            schema: {
              links:
                "[destination page ID, 0 for static links, 1 for navigation, 3 for interactive links, [[href, label], ...]]",
              related: "[page ID, page ID, reason] undirected",
            },
            ...DB,
            pages: P.map(
              ({
                nav,
                navIn,
                out,
                inc,
                rel,
                head,
                hit,
                body,
                rank,
                degree,
                ...p
              }) => p,
            ),
          }),
          "BuildTheSimulation-data.json",
          "application/json",
        );
        break;
      case "print":
        window.print();
        break;
    }
  }
  function setup() {
    $("bar").querySelector(".find").innerHTML =
      I("search", 18) + "Search the atlas<kbd>/</kbd>";
    $("info").innerHTML = I("info", 21);
    $("site-atlas").addEventListener("click", (e) => {
      let el = e.target.closest("[data-do]");
      if (el) action(el.dataset.do);
    });
    $("dialog").addEventListener("click", (e) => {
      if (e.target === $("dialog")) {
        let a = e.target.getBoundingClientRect();
        if (
          e.clientX < a.left ||
          e.clientX > a.right ||
          e.clientY < a.top ||
          e.clientY > a.bottom
        )
          e.target.close();
      }
    });
    window.onpopstate = () => {
      parse();
      hidden = false;
      render();
    };
    document.addEventListener("keydown", (e) => {
      if (
        document.querySelector("dialog[open]") ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)
      )
        return;
      if (e.key === "/" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        search();
        return;
      }
      if (e.key === "Escape") {
        if (tab === "map") go();
        else if (tab === "manual") go("manual");
        return;
      }
      if (e.ctrlKey || e.metaKey || tab !== "map") return;
      if (e.key === "+" || e.key === "=") zoom(1.25);
      if (e.key === "-") zoom(0.8);
      if (e.key === "0") resetMap();
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        tx += e.key === "ArrowLeft" ? 48 : e.key === "ArrowRight" ? -48 : 0;
        ty += e.key === "ArrowUp" ? 48 : e.key === "ArrowDown" ? -48 : 0;
        frame();
      }
    });
    function refreshTheme() {
      G[9].color = getComputedStyle(document.documentElement)
        .getPropertyValue("--ink")
        .trim();
      frame();
    }
    refreshTheme();
    window.addEventListener("bts:themechange", refreshTheme);
    document.fonts.ready.then(frame);
    const ob = new ResizeObserver(resize);
    ob.observe($("field"));
    parse();
    render();
  }
  async function start() {
    const data = Uint8Array.from(atob($("snapshot").textContent), (c) =>
      c.charCodeAt(0),
    );
    DB = await new Response(
      new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).json();
    initData();
    setup();
  }
  start().catch((e) => {
    $("side").innerHTML =
      '<div class="section">The atlas could not open. Use a current browser with JavaScript and gzip decompression enabled.<p class="small padtop">' +
      esc(e.message) +
      "</p></div>";
    console.error(e);
  });
})();
