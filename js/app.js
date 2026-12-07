/* Governing Rome: rendering and interaction. Reads window.ROME from js/data.js. */
{
const R = window.ROME;
R.events.sort((a, b) => a.y - b.y);

/* ---------- interface language: English defaults, Arabic from js/data.ar.js on ar.html ---------- */
const AR = document.documentElement.lang === "ar";
const EN = {
  yr: y => (y < 0 ? `${-y} BC` : `AD ${y}`),
  span: ([a, b]) => {
    if (a === b) return EN.yr(a);
    if (a < 0 && b > 0) return `${-a} BC – AD ${b}`;
    if (a < 0) return `${-a}–${-b} BC`;
    return `AD ${a}–${b}`;
  },
  comma: ", ", to: " to ",
  years: n => `${n} year${n === 1 ? "" : "s"}`, underYear: "under a year", tradYears: n => `${n} years, traditional`,
  rulersN: n => `${n} ruler${n === 1 ? "" : "s"}`,
  flowTitle: name => `${name}: how power flowed`,
  cardFormula: "Ruling formula", cardPower: "Where power lay", cardChange: "What changed", cardSources: "Main sources",
  readChapter: n => `Read chapter ${n}`, showEvents: "Show its events",
  posts: n => `${n} posts`, majTitle: ": the 97th vote, a majority", majLegend: "97th vote: majority",
  pressZoom: "Press to zoom in",
  showing: (s, w) => `Showing ${s}, ${w} years. `,
  hintGroups: "Each block is a dynasty or period: press one to zoom in.",
  hintBars: "Press a ruler's bar or a turning-point marker for details.",
  emptyGroups: "Press a dynasty block to zoom in, or a turning-point marker for its details.",
  emptyBars: "Press a ruler's bar or a turning-point marker to see its details here.",
  dynasty: "Dynasty or period", turning: "Turning point", happened: "What happened", source: "Source", zoomDate: "Zoom to this date",
  came: "Came to power", ended: "How it ended", note: "Note", zoomReign: "Zoom to this reign", showList: "Show in the list",
  closeDetails: "Close details",
  endsH: (n, a, b, v, d, nat) => `Of ${n} emperors from ${a} to ${b}, ${v} met a violent end, ${d} were deposed or abdicated, and ${nat} died naturally`,
  endsSub: c => `Principate (27 BC – AD 284): ${c.pv} of ${c.pn} violent; in the third-century crisis alone, ${c.cv} of ${c.cn}. ` +
    `Late Empire (284–565): ${c.lv} of ${c.ln} violent, ${c.ld} deposed. Eastern empire (565–1453): ${c.ev} of ${c.en} violent, ` +
    `${c.ed} deposed or abdicated, often by blinding or the monastery rather than death.`,
  blockPrin: "Principate, in order of accession", blockLate: "Late Empire, West and East, 284–565", blockEast: "Eastern empire, 565–1453",
  periods: "Periods", closer: "Closer",
  allThemes: "All themes", allEras: "All eras", allCats: "All categories",
  tlCount: (n, N) => `Showing ${n} of ${N} events`, tlEmpty: "No events match. Clear the search or choose All themes.",
  glCount: (n, N) => `${n} of ${N} terms`, glEmpty: "No terms match. Try a shorter search.",
  qScore: (r, n, N) => `${r} correct of ${n} answered, ${N} questions`, qStart: N => `${N} questions; choose an answer to see the explanation`,
  correct: "Correct.", notQuite: "Not quite.", think: "Think further:",
  copied: "Bibliography copied.", copyBlocked: "Copying was blocked here. Select the list and copy it by hand."
};
const UI = Object.assign({}, EN, (AR && window.ROME_AR && window.ROME_AR.ui) || {});
/* time charts start from the reading side: left in English, right in Arabic */
const SIDE = AR ? "right" : "left";


const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
};

/* the language switch keeps the reader's place */
$$(".lang").forEach(a => a.addEventListener("click", () => {
  if (location.hash) a.setAttribute("href", a.getAttribute("href").split("#")[0] + location.hash);
}));

/* ---------- reading depth ---------- */
const setDepth = d => {
  document.documentElement.dataset.depth = d;
  $$(".depth button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.depth === d)));
  store.set("rome-depth", d);
};
$$(".depth button").forEach(b => b.addEventListener("click", () => setDepth(b.dataset.depth)));
setDepth(store.get("rome-depth") === "essentials" ? "essentials" : "full");

/* ---------- era band ---------- */
const MIN = -753, MAX = 1453;
const pct = y => (y - MIN) / (MAX - MIN) * 100;
const bandEl = $("#band"), axisEl = $("#axis");
/* every visit starts at the first era, the kings, and the reader moves forward from there */
let era = R.order[0];

bandEl.innerHTML = R.band.map(b => {
  const w = pct(b.to) - pct(b.from);
  return `<button type="button" class="seg ${b.pos || ""}${b.hatch ? " hatch" : ""}" data-era="${b.era}" style="${SIDE}:${pct(b.from).toFixed(3)}%;width:calc(${w.toFixed(3)}% - 2px);--c:var(--c-${b.tone || b.era})" aria-label="${esc(b.aria)}"><span>${esc(b.label)}</span></button>`;
}).join("");

function fitBand() {
  $$(".seg", bandEl).forEach(s => {
    s.classList.remove("tight");
    const tw = s.firstElementChild.offsetWidth;
    s.classList.toggle("tight", tw > s.clientWidth - 18);
  });
  const W = axisEl.clientWidth;
  if (!W) return;
  const placed = [];
  const ticks = R.ticks.slice().sort((a, b) => a.p - b.p);
  for (const t of ticks) {
    const w = t.l.length * 7.4 + 8;
    let x = pct(t.y) / 100 * W - w / 2;
    x = Math.max(0, Math.min(W - w, x));
    if (placed.some(p => x < p.x + p.w + 8 && p.x < x + w + 8)) continue;
    placed.push({x, w, l: t.l});
  }
  axisEl.innerHTML = placed.map(p => `<span style="${SIDE}:${p.x.toFixed(1)}px;width:${p.w.toFixed(0)}px">${esc(p.l)}</span>`).join("");
}
const bandObserver = new ResizeObserver(fitBand);
bandObserver.observe(axisEl);

$("#eras").innerHTML = R.order.map(k => {
  const e = R.eras[k];
  return `<li><button type="button" class="era-btn" data-era="${k}" style="--c:var(--c-${k})" aria-pressed="false"><span class="sw"></span><span>${esc(e.name)}<small>${esc(e.short)}</small></span></button></li>`;
}).join("");

/* ---------- constitution diagram ---------- */
function roundPath(pts, r = 8) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const d1 = Math.hypot(x1 - x0, y1 - y0), d2 = Math.hypot(x2 - x1, y2 - y1);
    const rad = Math.min(r, d1 / 2, d2 / 2);
    const ax = x1 - (x1 - x0) / d1 * rad, ay = y1 - (y1 - y0) / d1 * rad;
    const bx = x1 + (x2 - x1) / d2 * rad, by = y1 + (y2 - y1) / d2 * rad;
    d += ` L${ax},${ay} Q${x1},${y1} ${bx},${by}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${last[0]},${last[1]}`;
}

function drawDiagram() {
  const e = R.eras[era], g = e.diagram;
  /* In Arabic the drawing is mirrored on the 900-wide canvas, so flows read right to left */
  const M = x => (AR ? 900 - x : x);
  const paths = g.edges.map(ed =>
    `<path class="edge${ed.accent ? " accent" : ""}${ed.dash ? " dash" : ""}" d="${roundPath(ed.pts.map(([x, y]) => [M(x), y]))}" marker-end="url(#ah-${ed.accent ? "a" : "m"})"/>`).join("");
  const nodes = g.nodes.map(n => {
    const w = n.w || 210, h = 34 + 18 * n.sub.length;
    /* Arabic text is set right-to-left from the box's right edge, so numbers inside it keep Arabic order */
    const nx = AR ? 900 - n.x - w : n.x;
    const tx = AR ? nx + w - 14 : nx + 14, ta = AR ? ' direction="rtl" text-anchor="start"' : "";
    return `<g class="node${n.focal ? " focal" : ""}"><rect x="${nx}" y="${n.y}" width="${w}" height="${h}" rx="6"/>` +
      `<text class="nm" x="${tx}" y="${n.y + 25}"${ta}>${esc(n.name)}</text>` +
      n.sub.map((s, i) => `<text class="sb" x="${tx}" y="${n.y + 46 + i * 18}"${ta}>${esc(s)}</text>`).join("") + `</g>`;
  }).join("");
  const labels = g.edges.filter(ed => ed.label).map(ed =>
    `<text class="el${ed.accent ? " accent" : ""}" x="${M(ed.lx)}" y="${ed.ly}"${AR ? ' direction="rtl"' : ""} text-anchor="${ed.anchor || "middle"}">${esc(ed.label)}</text>`).join("");
  $("#dia").innerHTML =
    `<svg viewBox="0 0 900 ${g.h}" role="img" aria-labelledby="dia-title dia-desc">` +
    `<title id="dia-title">${esc(UI.flowTitle(e.name))}</title><desc id="dia-desc">${esc(g.desc)}</desc>` +
    `<defs><marker id="ah-m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="ah-m" d="M0,1 L9,5 L0,9 z"/></marker>` +
    `<marker id="ah-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path class="ah-a" d="M0,1 L9,5 L0,9 z"/></marker></defs>` +
    `<g>${paths}</g><g>${nodes}</g><g>${labels}</g></svg>`;
  $("#dia-cap").textContent = g.caption;
}

function drawCard() {
  const e = R.eras[era];
  $("#card").innerHTML =
    `<p class="dates">${esc(e.dates)}</p><h3>${esc(e.name)}</h3><p class="latin">${esc(e.latin)}</p>` +
    `<dl><div><dt>${UI.cardFormula}</dt><dd>${esc(e.formula)}</dd></div><div><dt>${UI.cardPower}</dt><dd>${esc(e.power)}</dd></div>` +
    `<div><dt>${UI.cardChange}</dt><dd>${esc(e.change)}</dd></div><div><dt>${UI.cardSources}</dt><dd>${esc(e.sources)}</dd></div></dl>` +
    `<div class="acts"><a class="btn" href="#${e.chapter}">${esc(UI.readChapter(e.num))}</a><button type="button" class="btn" id="era-events">${UI.showEvents}</button></div>`;
  $("#era-events").addEventListener("click", () => {
    tEra = era;
    $("#tl-era").value = era;
    drawTimeline();
    $("#timeline").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  });
}

function selectEra(k) {
  if (!R.eras[k]) return;
  era = k;
  $("#stage").style.setProperty("--era", `var(--c-${k})`);
  $$(".seg", bandEl).forEach(s => s.classList.toggle("on", s.dataset.era === k));
  $$(".era-btn").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.era === k)));
  drawDiagram();
  drawCard();
}
bandEl.addEventListener("click", ev => { const s = ev.target.closest(".seg"); if (s) selectEra(s.dataset.era); });
$("#eras").addEventListener("click", ev => { const b = ev.target.closest(".era-btn"); if (b) selectEra(b.dataset.era); });
document.addEventListener("keydown", ev => {
  if (!ev.target.closest || !ev.target.closest("#eras, #band")) return;
  if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
  const i = R.order.indexOf(era) + (ev.key === "ArrowRight" ? 1 : -1);
  if (i >= 0 && i < R.order.length) { selectEra(R.order[i]); $(`.era-btn[data-era="${R.order[i]}"]`).focus(); ev.preventDefault(); }
});

/* ---------- cursus honorum ---------- */
let lstate = "81";
function drawLadder() {
  const L = R.ladder[lstate];
  $("#ladder").innerHTML = L.rows.map(r =>
    `<div class="lrow ${r.cls || ""}"><div class="lo"><b>${esc(r.o)}</b><span>${esc(r.age)}</span></div>` +
    `<div class="dots" role="img" aria-label="${esc(UI.posts(r.n))}">${"<i></i>".repeat(r.n)}</div><div class="ln">${esc(r.note)}</div></div>`).join("");
  $("#ladder-ratio").textContent = L.ratio;
  $$("#ladder-tabs button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.l === lstate)));
}
$("#ladder-tabs").innerHTML = Object.keys(R.ladder).sort((a, b) => b - a).map(k =>
  `<button type="button" class="chip" data-l="${k}">${esc(R.ladder[k].label)}</button>`).join("");
$("#ladder-tabs").addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) { lstate = b.dataset.l; drawLadder(); } });
drawLadder();

/* ---------- centuriate assembly units ---------- */
{
  let i = 0;
  $("#units").innerHTML = R.centuries.map(g => Array.from({length: g.n}, () => {
    i++;
    return `<i class="u ${g.k}${i === 97 ? " maj" : ""}" title="${esc(g.l)}${i === 97 ? esc(UI.majTitle) : ""}"></i>`;
  }).join("")).join("");
  $("#units-legend").innerHTML = R.centuries.map(g =>
    `<li><i class="u ${g.k}"></i>${esc(g.l)}: ${g.n}</li>`).join("") + `<li><i class="u maj" style="background:none"></i>${esc(UI.majLegend)}</li>`;
}

/* ---------- Augustus' powers ---------- */
{
  const astro = y => (y < 0 ? y + 1 : y);
  const a0 = astro(-44), a1 = astro(14) + 1;
  const px = y => (y - a0) / (a1 - a0) * 100;
  const label = UI.yr;
  const box = $("#augustus");
  box.style.setProperty("--m27", `${px(astro(-27)).toFixed(2)}%`);
  box.innerHTML = R.augustus.map(r =>
    `<div class="arow"><div class="al">${esc(r.l)}</div><div class="at">` +
    r.s.map(([a, b, cls]) => {
      const L = px(astro(a)), W = px(astro(b) + 1) - L;
      const t = a === b ? label(a) : `${label(a)}${UI.to}${label(b)}`;
      return `<span class="ab ${cls}" style="${SIDE}:${L.toFixed(2)}%;width:${W.toFixed(2)}%" title="${esc(t)}"></span>`;
    }).join("") + `</div></div>`).join("") +
    `<div class="aaxis">` + [[-40, label(-40)], [-27, label(-27), "k"], [-10, label(-10)], [1, label(1)], [10, label(10)]].map(([y, l, k]) =>
      `<span class="${k || ""}" style="${SIDE}:${px(astro(y)).toFixed(2)}%">${l}</span>`).join("") + `</div>`;
}

/* ---------- chronology: true-scale chart, fasti table, summary ---------- */
{
  const astro = y => (y < 0 ? y + 1 : y);
  const fmt = UI.yr, span = UI.span;
  const len = ([a, b]) => { const n = astro(b) - astro(a); return n < 1 ? UI.underYear : UI.years(n); };
  const lenR = r => (r.tl ? UI.tradYears(r.tl) : len(r.y));
  const groups = Object.fromEntries(R.rulerGroups.map(g => [g.k, g]));
  const rulers = R.rulers.map((r, i) => ({...r, id: `r${i}`, grp: groups[r.g]}));
  const byId = Object.fromEntries(rulers.map(r => [r.id, r]));
  const keys = R.keyEvents.map(([y, k], i) => {
    const ev = R.events.find(e => e.y === y);
    return ev ? {...ev, k, id: `k${i}`} : null;
  }).filter(Boolean);
  const emperors = rulers.filter(r => !["kings", "republic"].includes(r.g));
  const endGrp = r => R.ends[r.end].grp;

  let zoom = R.chronZooms[0], sel = null, groupMode = false;
  const tracks = {reg: $("#ct-reg"), rul: $("#ct-rul"), key: $("#ct-key"), ax: $("#ct-ax")};
  const hist = x => (x <= 0 ? x - 1 : x);
  const smooth = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  const eraOfYear = y => (y < -509 ? "regal" : y < -133 ? "republic" : y < -27 ? "crisis" : y < 284 ? "principate" : y < 565 ? "late" : "east");

  /* Reigns that began and ended in one year get consecutive quarter-year slots;
     a longer reign starting that year begins after them, so no bar hides another. */
  const segs = [];
  rulers.forEach(r => (r.segs || [[r.y[0], r.y[1], "b"]]).forEach(([a, b, lane]) => segs.push({r, a, b, lane})));
  {
    const slots = {};
    segs.filter(x => x.a === x.b).forEach(x => {
      const key = `${x.lane}${x.a}`;
      slots[key] = (slots[key] || 0) + 1;
      x.x1 = astro(x.a) + 0.25 * (slots[key] - 1);
      x.x2 = x.x1 + 0.25;
    });
    segs.filter(x => x.a !== x.b).forEach(x => {
      x.x1 = astro(x.a) + 0.25 * (slots[`${x.lane}${x.a}`] || 0);
      x.x2 = astro(x.b);
    });
    segs.sort((p, q) => (q.x2 - q.x1) - (p.x2 - p.x1));
  }

  /* One block per dynasty or period, used when single reigns would be too thin to read or press */
  const blocks = R.rulerGroups.map((g, i) => {
    const ss = segs.filter(x => x.r.g === g.k);
    if (!ss.length) return null;
    const lanes = new Set(ss.map(x => x.lane));
    const rs = rulers.filter(r => r.g === g.k);
    return {g, i, lane: lanes.size === 1 ? [...lanes][0] : "b", x1: Math.min(...ss.map(x => x.x1)), x2: Math.max(...ss.map(x => x.x2)),
      rs, y: [Math.min(...rs.map(r => r.y[0])), Math.max(...rs.map(r => r.y[1]))]};
  }).filter(Boolean);
  blocks.forEach((b, i) => {
    const next = blocks.slice(i + 1).find(n => n.lane === b.lane || n.lane === "b" || b.lane === "b");
    if (next && next.x1 < b.x2 && next.x1 > b.x1) b.x2 = next.x1;
  });
  const blockOf = k => blocks.find(b => b.g.k === k);

  function tickStep(n) { return n > 1500 ? 200 : n > 800 ? 100 : n > 300 ? 50 : n > 120 ? 25 : 10; }
  function draw() {
    const d0 = astro(zoom.a), d1 = astro(zoom.b) + 1, w = d1 - d0;
    const P = x => (x - d0) / w * 100;
    const step = tickStep(w);
    const ticks = [];
    for (let y = Math.ceil(zoom.a / step) * step; y <= zoom.b; y += step) if (y !== 0) ticks.push(y);
    const grid = ticks.map(y => `<i class="gl" style="${SIDE}:${P(astro(y)).toFixed(3)}%"></i>`).join("");
    const bar = (a, b, extra, x1 = astro(a), x2 = astro(b)) => {
      if (x2 - x1 < 0.25) x2 = x1 + 0.25;
      if (x2 <= d0 || x1 >= d1) return null;
      const L = P(Math.max(x1, d0)), R2 = P(Math.min(x2, d1));
      return `${SIDE}:${L.toFixed(3)}%;width:calc(${(R2 - L).toFixed(3)}% - 1px);${extra}`;
    };

    tracks.reg.innerHTML = grid + R.regimes.map(g => {
      const st = bar(g.a, g.b, `--c:var(--c-${g.era})`);
      return st ? `<button type="button" tabindex="-1" class="cs b zin${g.era === "crisis" || g.hatch ? " hatch" : ""}" data-zoom="${g.zoom}" style="${st}" title="${esc(g.l)}: ${esc(span([g.a, g.b]))}. ${esc(UI.pressZoom)}"><span>${esc(g.l)}</span></button>` : "";
    }).join("");

    groupMode = (tracks.rul.clientWidth || 700) / w < 1.2;
    const notes = (R.chronNotes || []).map(n => {
      const st = bar(n.a, n.b, "--c:var(--muted)");
      return st ? `<div class="cs ${n.lane} base note" style="${st}"><span>${esc(n.l)}</span></div>` : "";
    }).join("");
    let body;
    if (groupMode) {
      body = blocks.map(b => {
        const tone = b.lane === "e" ? "east" : b.g.era;
        const st = bar(0, 0, `--c:var(--c-${tone})`, b.x1, b.x2);
        if (!st) return "";
        return `<button type="button" tabindex="-1" class="cs ${b.lane} zin${b.i % 2 ? " alt" : ""}${sel === `g:${b.g.k}` ? " on" : ""}" data-group="${b.g.k}" style="${st}" title="${esc(b.g.l)}${UI.comma}${esc(span(b.y))}: ${esc(UI.rulersN(b.rs.length))}. ${esc(UI.pressZoom)}"><span>${esc(b.g.s)}</span></button>`;
      }).join("");
    } else {
      body = segs.map((x, i) => {
        const tone = x.lane === "e" ? "east" : (x.r.tone || x.r.grp.era);
        const st = bar(x.a, x.b, `--c:var(--c-${tone})`, x.x1, x.x2);
        if (!st) return "";
        const cls = `cs ${x.lane}${x.r.base ? " base" : rulers.indexOf(x.r) % 2 ? " alt" : ""}${x.r.id === sel ? " on" : ""}`;
        return `<button type="button" tabindex="-1" class="${cls}" data-id="${x.r.id}" style="${st}" title="${esc(x.r.n)}: ${esc(span(x.r.y))}"><span>${esc(x.r.n)}</span></button>`;
      }).join("");
    }
    tracks.rul.innerHTML = grid + notes + body;

    const W = tracks.key.clientWidth || 800;
    const placed = [];
    let marks = "";
    const inView = keys.filter(k => astro(k.y) >= d0 && astro(k.y) <= d1);
    const cands = inView.map((k, i) => {
      const p = P(astro(k.y));
      marks += `<button type="button" tabindex="-1" class="kd${k.id === sel ? " on" : ""}" data-id="${k.id}" style="${SIDE}:${p.toFixed(3)}%" title="${esc(k.d)}: ${esc(k.t)}"></button>`;
      const lw = k.k.length * 7 + 6, px = Math.max(0, Math.min(W - lw, p / 100 * W - lw / 2));
      return {k, lw, px, pri: i === 0 || i === inView.length - 1 ? 0 : 1, i};
    });
    /* first and last turning points in view keep their labels; others fill the gaps left to right */
    cands.sort((p, q) => p.pri - q.pri || p.i - q.i).forEach(c => {
      if (placed.some(q => c.px < q.px + q.lw + 8 && q.px < c.px + c.lw + 8)) return;
      placed.push(c);
    });
    const labels = placed.map(c => `<span class="kl" style="${SIDE}:${c.px.toFixed(1)}px;width:${c.lw}px">${esc(c.k.k)}</span>`).join("");
    tracks.key.innerHTML = grid + marks + labels;

    const AW = tracks.ax.clientWidth || 800;
    let edge = -Infinity;
    tracks.ax.innerHTML = ticks.map(y => {
      const t = fmt(y), tw = t.length * 7.2 + 6;
      let x = P(astro(y)) / 100 * AW - tw / 2;
      x = Math.max(0, Math.min(AW - tw, x));
      if (x < edge) return "";
      edge = x + tw + 8;
      return `<span style="${SIDE}:${x.toFixed(1)}px;width:${tw.toFixed(0)}px">${t}</span>`;
    }).join("");

    $$(".cs", $("#chron")).forEach(el => {
      const sp = el.firstElementChild, full = sp.textContent, short = R.shortNames[full];
      el.classList.remove("tight");
      if (short && sp.offsetWidth > el.clientWidth) sp.textContent = short;
      el.classList.toggle("tight", sp.offsetWidth > el.clientWidth);
    });
    $$("#chron-zoom button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.z === zoom.k)));
    $("#chron-range").textContent = UI.showing(span([zoom.a, zoom.b]), w) + (groupMode ? UI.hintGroups : UI.hintBars);
  }

  /* Details card, opened under whatever was pressed */
  function card() {
    const box = $("#chron-detail");
    $$("#fasti tr.on").forEach(t => t.classList.remove("on"));
    if (!sel) {
      box.innerHTML = `<p class="cd-empty">${groupMode ? UI.emptyGroups : UI.emptyBars}</p>`;
      return;
    }
    let tone, html;
    if (sel.startsWith("g:")) {
      const b = blockOf(sel.slice(2));
      tone = b.lane === "e" ? "east" : b.g.era;
      html = `<p class="rk">${UI.dynasty}</p><h4>${esc(b.g.l)}</h4><p class="rd">${esc(span(b.y))}${UI.comma}${esc(UI.rulersN(b.rs.length))}</p>` +
        `<p class="cd-list">${b.rs.map(r => `<button type="button" data-pick="${r.id}">${esc(r.n)}</button>`).join("")}</p>` +
        (b.g.note ? `<p class="cd-note">${esc(b.g.note)}</p>` : "") +
        `<div class="acts"><button type="button" class="btn" data-act="list" data-row="grp-${b.g.k}">${UI.showList}</button></div>`;
    } else if (sel.startsWith("k")) {
      const k = keys.find(x => x.id === sel);
      tone = eraOfYear(k.y);
      html = `<p class="rk">${UI.turning}</p><h4>${esc(k.t)}</h4><p class="rd">${esc(k.d)}</p>` +
        `<dl><div><dt>${UI.happened}</dt><dd>${esc(k.x)}</dd></div><div><dt>${UI.source}</dt><dd>${esc(k.s)}</dd></div></dl>` +
        `<div class="acts"><button type="button" class="btn" data-act="zoomyear">${UI.zoomDate}</button></div>`;
    } else {
      const r = byId[sel], e = R.ends[r.end];
      tone = r.tone || r.grp.era;
      html = `<p class="rk">${esc(r.grp.l)}</p><h4>${esc(r.n)}</h4><p class="rd">${esc(span(r.y))}${UI.comma}${esc(lenR(r))}</p>` +
        `<dl><div><dt>${UI.came}</dt><dd>${esc(r.acc)}</dd></div>` +
        `<div><dt>${UI.ended}</dt><dd><i class="endm g-${e.grp}"></i>${esc(r.how)}</dd></div>` +
        (r.note ? `<div><dt>${UI.note}</dt><dd>${esc(r.note)}</dd></div>` : "") + `</dl>` +
        `<div class="acts"><button type="button" class="btn" data-act="zoomreign">${UI.zoomReign}</button><button type="button" class="btn" data-act="list" data-row="row-${r.id}">${UI.showList}</button></div>`;
      const row = document.getElementById(`row-${r.id}`);
      if (row) row.classList.add("on");
    }
    box.innerHTML = `<div class="cd-card" style="--c:var(--c-${tone})"><i class="cd-caret" aria-hidden="true"></i>` +
      `<button type="button" class="cd-x" data-act="close" aria-label="${esc(UI.closeDetails)}">×</button>${html}</div>`;
    place();
  }
  function place() {
    const box = $("#chron-detail"), c = $(".cd-card", box);
    if (!c) return;
    const id = sel.startsWith("g:") ? `[data-group="${sel.slice(2)}"]` : `[data-id="${sel}"]`;
    const anchor = $(`#chron ${id}`), wrapEl = $(".chron-wrap");
    if (anchor && wrapEl.scrollWidth > wrapEl.clientWidth) {
      const a0 = anchor.getBoundingClientRect(), w0 = wrapEl.getBoundingClientRect();
      if (a0.right < w0.left + 24 || a0.left > w0.right - 24) wrapEl.scrollLeft += (a0.left + a0.width / 2) - (w0.left + w0.width / 2);
    }
    const wrap = wrapEl.getBoundingClientRect(), b = box.getBoundingClientRect();
    let x = b.width / 2;
    if (anchor) {
      const a = anchor.getBoundingClientRect();
      x = Math.max(wrap.left, Math.min(wrap.right, a.left + a.width / 2)) - b.left;
    }
    const cw = c.offsetWidth, left = Math.max(0, Math.min(b.width - cw, x - cw / 2));
    c.style.marginLeft = `${left}px`;
    $(".cd-caret", c).style.left = `${Math.max(18, Math.min(cw - 18, x - left))}px`;
  }
  function reveal() {
    const c = $("#chron-detail .cd-card");
    if (c && c.getBoundingClientRect().bottom > innerHeight) c.scrollIntoView({block: "nearest", behavior: smooth()});
  }
  function setZoom(a, b) {
    zoom = {k: "custom", a: Math.max(-760, Math.round(a)), b: Math.min(1460, Math.round(b))};
    if (zoom.a === 0) zoom.a = -1;
    if (zoom.b === 0) zoom.b = 1;
  }
  function fitZoom(r) {
    const a = astro(r.y[0]), b = astro(r.y[1]);
    zoom = R.chronZooms.filter(z => a >= astro(z.a) && b <= astro(z.b) + 1)
      .sort((p, q) => (p.b - p.a) - (q.b - q.a))[0] || R.chronZooms[0];
  }
  function pick(id) { sel = id; draw(); card(); reveal(); }

  const zrow = (t, label) => `<div class="zrow"><span>${label}</span>` +
    R.chronZooms.filter(z => z.t === t).map(z => `<button type="button" class="chip" data-z="${z.k}">${esc(z.l)}</button>`).join("") + `</div>`;
  $("#chron-zoom").innerHTML = zrow("period", esc(UI.periods)) + zrow("close", esc(UI.closer));
  $("#chron-zoom").addEventListener("click", ev => {
    const b = ev.target.closest("button");
    if (!b) return;
    zoom = R.chronZooms.find(z => z.k === b.dataset.z);
    if (sel && sel.startsWith("g:")) sel = null;
    draw(); card();
  });
  $("#chron").addEventListener("click", ev => {
    const t = ev.target.closest("button");
    if (!t) return;
    if (t.dataset.zoom) { zoom = R.chronZooms.find(z => z.k === t.dataset.zoom); sel = null; draw(); card(); return; }
    if (t.dataset.group) {
      const b = blockOf(t.dataset.group), pad = Math.max(2, (b.x2 - b.x1) * 0.06);
      setZoom(hist(Math.floor(b.x1 - pad)), hist(Math.ceil(b.x2 + pad)));
      pick(`g:${b.g.k}`);
      return;
    }
    if (t.dataset.id) pick(t.dataset.id);
  });
  $("#chron-detail").addEventListener("click", ev => {
    const t = ev.target.closest("button");
    if (!t) return;
    if (t.dataset.pick) { fitZoom(byId[t.dataset.pick]); pick(t.dataset.pick); return; }
    const act = t.dataset.act;
    if (act === "close") { sel = null; draw(); card(); }
    else if (act === "zoomreign") { fitZoom(byId[sel]); draw(); place(); }
    else if (act === "zoomyear") { const k = keys.find(x => x.id === sel); setZoom(k.y - 40, k.y + 40); draw(); place(); }
    else if (act === "list") { const row = document.getElementById(t.dataset.row); if (row) row.scrollIntoView({block: "center", behavior: smooth()}); }
  });
  document.addEventListener("keydown", ev => {
    if (ev.key === "Escape" && sel && $("#chron-detail .cd-card")) { sel = null; draw(); card(); }
  });

  /* fasti table, grouped */
  $("#fasti tbody").innerHTML = R.rulerGroups.map(g => {
    const rs = rulers.filter(r => r.g === g.k);
    if (!rs.length) return "";
    const a = Math.min(...rs.map(r => r.y[0])), b = Math.max(...rs.map(r => r.y[1]));
    return `<tr class="grp" id="grp-${g.k}" style="--c:var(--c-${g.era})"><th colspan="5">${esc(g.l)}${UI.comma}${esc(span([a, b]))}` +
      (g.note ? `<small>${esc(g.note)}</small>` : "") + `</th></tr>` +
      rs.map(r => {
        const e = R.ends[r.end];
        return `<tr id="row-${r.id}"><td class="yr">${esc(span(r.y))}</td>` +
          `<td class="nm"><button type="button" data-id="${r.id}">${esc(r.n)}</button>${r.note ? `<small>${esc(r.note)}</small>` : ""}</td>` +
          `<td class="len">${esc(lenR(r))}</td><td>${esc(r.acc)}</td>` +
          `<td><i class="endm g-${e.grp}" title="${esc(e.l)}"></i>${esc(r.how)}</td></tr>`;
      }).join("");
  }).join("");
  $("#fasti").addEventListener("click", ev => {
    const b = ev.target.closest(".nm button");
    if (!b) return;
    fitZoom(byId[b.dataset.id]);
    sel = b.dataset.id;
    draw(); card();
    $("#chron-top").scrollIntoView({behavior: smooth()});
  });

  /* how reigns ended: computed from the data */
  const count = list => {
    const c = {natural: 0, violent: 0, deposed: 0, uncertain: 0};
    list.forEach(r => { c[endGrp(r)]++; });
    return c;
  };
  const all = count(emperors);
  const prin = emperors.filter(r => r.y[0] < 284), late = emperors.filter(r => r.y[0] >= 284 && r.y[0] < 565);
  const east = emperors.filter(r => r.y[0] >= 565), c3 = emperors.filter(r => r.y[0] >= 235 && r.y[0] < 284);
  const cp = count(prin), cl = count(late), ce = count(east), cc = count(c3);
  $("#ends-h").textContent = UI.endsH(emperors.length, emperors[0].n, emperors[emperors.length - 1].n, all.violent, all.deposed, all.natural);
  $("#ends-sub").textContent = UI.endsSub({pv: cp.violent, pn: prin.length, cv: cc.violent, cn: c3.length, lv: cl.violent, ln: late.length,
    ld: cl.deposed, ev: ce.violent, en: east.length, ed: ce.deposed});
  const block = (label, list) => `<div class="eblock"><p>${esc(label)}</p><div class="eunits">` +
    list.map(r => `<i class="eu g-${endGrp(r)}" title="${esc(r.n)}${UI.comma}${esc(span(r.y))}: ${esc(R.ends[r.end].l)}"></i>`).join("") + `</div></div>`;
  $("#ends-units").innerHTML = block(UI.blockPrin, prin) + block(UI.blockLate, late) + block(UI.blockEast, east);
  $("#ends-legend").innerHTML = Object.entries(R.endGroups).map(([k, l]) => `<li><i class="eu g-${k}"></i>${esc(l)}: ${all[k]}</li>`).join("");

  const chronObserver = new ResizeObserver(() => { draw(); place(); });
  chronObserver.observe(tracks.ax);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { draw(); place(); });
  draw();
  card();
}

/* ---------- timeline explorer ---------- */
const eraOf = y => (y < -509 ? "regal" : y < -133 ? "republic" : y < -27 ? "crisis" : y < 284 ? "principate" : y < 565 ? "late" : "east");
let tTheme = "all", tEra = "all", tQ = "";
$("#tl-themes").innerHTML = [["all", UI.allThemes], ...Object.entries(R.themes)].map(([k, l]) =>
  `<button type="button" class="chip" data-t="${k}" aria-pressed="${k === "all"}">${esc(l)}</button>`).join("");
$("#tl-era").innerHTML = `<option value="all">${esc(UI.allEras)}</option>` + R.order.map(k => `<option value="${k}">${esc(R.eras[k].name)}</option>`).join("");
function drawTimeline() {
  const q = tQ.trim().toLowerCase();
  const list = R.events.filter(ev =>
    (tTheme === "all" || ev.th === tTheme) &&
    (tEra === "all" || eraOf(ev.y) === tEra) &&
    (!q || `${ev.d} ${ev.t} ${ev.x} ${ev.s}`.toLowerCase().includes(q)));
  $("#tl-count").textContent = UI.tlCount(list.length, R.events.length);
  $("#tl-list").innerHTML = list.length ? list.map(ev =>
    `<li class="ev" style="--c:var(--c-${eraOf(ev.y)})"><div class="ey">${esc(ev.d)}</div><div><h4>${esc(ev.t)}</h4><p>${esc(ev.x)}</p>` +
    `<p class="es"><span class="tag">${esc(R.themes[ev.th])}</span>${esc(ev.s)}</p></div></li>`).join("")
    : `<li class="empty">${esc(UI.tlEmpty)}</li>`;
  $$("#tl-themes button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.t === tTheme)));
}
$("#tl-themes").addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) { tTheme = b.dataset.t; drawTimeline(); } });
$("#tl-era").addEventListener("change", ev => { tEra = ev.target.value; drawTimeline(); });
$("#tl-q").addEventListener("input", ev => { tQ = ev.target.value; drawTimeline(); });
drawTimeline();

/* ---------- glossary ---------- */
const cats = [...new Set(R.glossary.map(g => g.c))].sort();
$("#gl-cat").innerHTML = `<option value="all">${esc(UI.allCats)}</option>` + cats.map(c => `<option>${esc(c)}</option>`).join("");
function drawGlossary() {
  const q = $("#gl-q").value.trim().toLowerCase(), c = $("#gl-cat").value;
  const list = R.glossary.filter(g => (c === "all" || g.c === c) && (!q || `${g.t} ${g.e || ""} ${g.d}`.toLowerCase().includes(q)))
    .sort((a, b) => a.t.localeCompare(b.t, "en"));
  $("#gl-count").textContent = UI.glCount(list.length, R.glossary.length);
  $("#gl-list").innerHTML = list.length ? list.map(g =>
    `<div><dt><span lang="la">${esc(g.t)}</span>${g.e ? `<small>${esc(g.e)}</small>` : ""}</dt><dd>${esc(g.d)}</dd></div>`).join("")
    : `<div class="empty">${esc(UI.glEmpty)}</div>`;
}
$("#gl-q").addEventListener("input", drawGlossary);
$("#gl-cat").addEventListener("change", drawGlossary);
drawGlossary();

/* ---------- self-test ---------- */
const answered = {};
function drawScore() {
  const n = Object.keys(answered).length, right = Object.values(answered).filter(Boolean).length;
  $("#q-score").textContent = n ? UI.qScore(right, n, R.quiz.length) : UI.qStart(R.quiz.length);
}
function drawQuiz() {
  $("#quiz").innerHTML = R.quiz.map((q, i) =>
    `<li class="q" data-i="${i}"><p class="qq"><b>${i + 1}</b>${esc(q.q)}</p><div class="opts">` +
    q.o.map((o, j) => `<button type="button" data-j="${j}">${esc(o)}</button>`).join("") +
    `</div><div class="fb" hidden></div></li>`).join("");
  drawScore();
}
$("#quiz").addEventListener("click", ev => {
  const b = ev.target.closest(".opts button");
  if (!b) return;
  const li = b.closest(".q"), i = +li.dataset.i, q = R.quiz[i];
  if (i in answered) return;
  const j = +b.dataset.j, ok = j === q.a;
  answered[i] = ok;
  $$(".opts button", li).forEach(x => {
    x.disabled = true;
    if (+x.dataset.j === q.a) x.classList.add("right");
    else if (x === b) x.classList.add("wrong");
  });
  const fb = $(".fb", li);
  fb.innerHTML = `<p><b>${esc(ok ? UI.correct : UI.notQuite)}</b> ${esc(q.e)}</p><p class="think">${esc(UI.think)} ${esc(q.f)}</p>`;
  fb.hidden = false;
  drawScore();
});
$("#q-reset").addEventListener("click", () => { for (const k in answered) delete answered[k]; drawQuiz(); });
drawQuiz();

/* ---------- bibliography ---------- */
$("#bib").innerHTML = R.bibliography.map(g =>
  `<section><h4 dir="auto">${esc(g.g)}</h4><ul>${g.i.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>`).join("");
$("#bib-copy").addEventListener("click", async () => {
  const text = R.bibliography.map(g => `${g.g}\n${g.i.map(x => `  ${x}`).join("\n")}`).join("\n\n");
  const st = $("#bib-status");
  try { await navigator.clipboard.writeText(text); st.textContent = UI.copied; }
  catch (e) { st.textContent = UI.copyBlocked; }
});

/* ---------- stacked tables on phones ---------- */
$$("table.stack").forEach(t => {
  const heads = $$("thead th", t).map(th => th.textContent.trim());
  $$("tbody tr", t).forEach(tr => Array.from(tr.children).forEach((c, i) => { if (c.tagName === "TD") c.dataset.l = heads[i] || ""; }));
});

/* ---------- chapter bar: one scrollable row, active chapter kept in view ---------- */
{
  const nav = $("#chapnav"), track = $("#cn-track"), prev = $("#cn-prev"), next = $("#cn-next");
  const items = $$("a", track);
  const byId = new Map(items.map(a => [a.getAttribute("href").slice(1), a]));
  const motion = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  /* In a right-to-left page the row starts at the right and scrollLeft runs from 0 down to -max */
  const rtl = getComputedStyle(track).direction === "rtl", sgn = rtl ? -1 : 1;

  function edges() {
    const max = track.scrollWidth - track.clientWidth, pos = track.scrollLeft * sgn;
    const atStart = pos <= 2, atEnd = pos >= max - 2;
    nav.classList.toggle("fits", max <= 2);
    track.style.setProperty("--fl", (rtl ? atEnd : atStart) ? "0px" : "32px");
    track.style.setProperty("--fr", (rtl ? atStart : atEnd) ? "0px" : "32px");
    prev.disabled = atStart;
    next.disabled = atEnd;
  }
  /* The row is animated frame by frame rather than with the browser's smooth scrolling,
     which can cancel a page scroll that is still running after a chapter is chosen. */
  let anim = 0;
  function slide(to) {
    const from = track.scrollLeft, max = track.scrollWidth - track.clientWidth;
    to = rtl ? Math.max(-max, Math.min(0, to)) : Math.max(0, Math.min(max, to));
    cancelAnimationFrame(anim);
    if (motion() === "auto" || Math.abs(to - from) < 2) { track.scrollLeft = to; return; }
    const t0 = performance.now(), dur = 260;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3;
      track.scrollLeft = from + (to - from) * e;
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function reveal(a) {
    const ar = a.getBoundingClientRect(), tr = track.getBoundingClientRect();
    slide(track.scrollLeft + (ar.left + ar.width / 2) - (tr.left + tr.width / 2));
  }
  let current = null;
  function mark(id) {
    if (id === current) return;
    current = id;
    items.forEach(a => a.setAttribute("aria-current", "false"));
    const a = byId.get(id);
    if (a) { a.setAttribute("aria-current", "true"); reveal(a); }
    else slide(0);
  }

  track.addEventListener("scroll", edges, {passive: true});
  const navResize = new ResizeObserver(edges);
  navResize.observe(track);
  prev.addEventListener("click", () => slide(track.scrollLeft - sgn * track.clientWidth * 0.7));
  next.addEventListener("click", () => slide(track.scrollLeft + sgn * track.clientWidth * 0.7));
  track.addEventListener("click", ev => {
    const a = ev.target.closest("a");
    if (a) mark(a.getAttribute("href").slice(1));
  });
  track.addEventListener("keydown", ev => {
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    const fwd = rtl ? "ArrowLeft" : "ArrowRight", back = rtl ? "ArrowRight" : "ArrowLeft";
    const to = ev.key === fwd ? i + 1 : ev.key === back ? i - 1 : ev.key === "Home" ? 0 : ev.key === "End" ? items.length - 1 : null;
    if (to === null || to < 0 || to >= items.length) return;
    ev.preventDefault();
    items[to].focus();
    reveal(items[to]);
  });

  /* the chapter in the reading zone is the active one */
  const inZone = new Set(), order = [...byId.keys()];
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) inZone.add(en.target.id); else inZone.delete(en.target.id); });
    const here = order.filter(id => inZone.has(id));
    if (here.length) mark(here[here.length - 1]);
    else if (scrollY + innerHeight * 0.3 < $("#atlas").offsetTop) mark(null);
  }, {rootMargin: "-30% 0px -65% 0px"});
  byId.forEach((a, id) => { const sec = document.getElementById(id); if (sec) spy.observe(sec); });

  /* reading progress along the bottom edge */
  let ticking = false;
  const progress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    nav.style.setProperty("--p", max > 0 ? Math.min(1, Math.max(0, scrollY / max)).toFixed(4) : 0);
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(progress); } }, {passive: true});
  progress();
  edges();
}

/* ---------- start ---------- */
selectEra(era);
fitBand();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBand);
}
