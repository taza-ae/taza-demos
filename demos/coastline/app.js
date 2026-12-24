import { $, $$, root, start, onChange, t, num, lang, isDark, css, calm, PLAY, PAUSE } from "./shared/ui.js";
import { Camera, layLabels } from "./shared/camera.js";
import { others } from "./shared/others.js";
import { Film } from "./film.js";
import { words } from "./words.js";

start(words); others();

// Year -> colour, the same on the map, in the chart and in the list
const RAMPS = {
  light: [[1986, "#3a5a92"], [2002, "#2f7fae"], [2004, "#1f9a98"], [2007, "#52ad74"], [2010, "#b3b84a"], [2015, "#eab03d"], [2020, "#e87a35"], [2026, "#c9363c"]],
  dark: [[1986, "#5b7fc4"], [2002, "#48a3d8"], [2004, "#35bdb8"], [2007, "#6cce90"], [2010, "#cfd35f"], [2015, "#ffc853"], [2020, "#ff9450"], [2026, "#ff5d5f"]],
};
// Where each name sits: a point in metres and the side of the point the text is on (1 = text ends there)
const ZONES = {
  "palm-jebel-ali": { at: [10200, 33300], a: 0.5 },
  "dubai-islands": { at: [40800, 3500], a: 1 },
  "palm-jumeirah": { at: [23000, 26500], a: 1 },
  "the-world": { at: [24600, 14800], a: 1 },
  "jebel-ali-port": { at: [22300, 34300], a: 0 },
  "port-rashid-maritime-city": { at: [38200, 9700], a: 1 },
  "jumeirah-bay": { at: [35300, 15900], a: 1, far: 34 },
  "naia-island": { at: [31500, 20300], a: 1, far: 34 },
  "dubai-harbour": { at: [24700, 30100], a: 1 },
  bluewaters: { at: [23900, 31600], a: 1 },
  "creek-extension-and-canal": { at: [41200, 20400], a: 0.5 },
};
const TOWNS = { deira: [45200, 9700], burDubai: [40600, 12200], jumeirah: [35500, 20200], marina: [28100, 31300], jebelAli: [19500, 45000], gulf: [14000, 20500] };
const COAST = [7000, 500, 49000, 43300];

const meta = await (await fetch("data/coast.json")).json();
const S = meta.series, YEARS = meta.years, LAST = 2026, FIRST = 1984;
/** Published Landsat figure for a zone at any moment; between two years it runs in a straight line. */
function added(zone, y) {
  const v = S[zone].landsat; if (y >= LAST) return v.at(-1);
  if (y < 1986) return v[0] + ((v[1] - v[0]) * (y - FIRST)) / 2;
  const i = YEARS.indexOf(Math.floor(y)); return v[i] + (v[i + 1] - v[i]) * (y - Math.floor(y));
}
const ids = Object.keys(ZONES).sort((a, b) => S[b].landsat.at(-1) - S[a].landsat.at(-1));
let year = LAST, from = FIRST, two = false, playing = 0, film = null;

// ---- page furniture
const canvas = $("#map"), A = $("#a"), B = $("#b");
const labels = [];
for (const id of ids) {
  const el = Object.assign(document.createElement("div"), { className: "maplabel off" });
  labels.push({ id, el, x: ZONES[id].at[0], y: ZONES[id].at[1], anchor: ZONES[id].a, far: ZONES[id].far });
}
for (const [id, p] of Object.entries(TOWNS)) labels.push({ town: id, el: Object.assign(document.createElement("div"), { className: "maplabel off " + (id === "gulf" ? "gulf" : "town") }), x: p[0], y: p[1], far: id === "gulf" ? 1e9 : 75 });
$("#labels").append(...labels.map((l) => l.el));
$("#zones").innerHTML = ids.map((id) => `<li><button data-z="${id}"><span></span><b class="num"></b><i></i></button></li>`).join("");
const rows = $$("#zones button");
rows.forEach((b) => (b.onclick = () => look(b.dataset.z)));
const widest = Math.max(...ids.map((id) => S[id].landsat.at(-1)));

const cam = new Camera(canvas, { min: 2.5, max: 260, box: [2000, -3000, 54000, 49000] }, () => dirty());
const narrow = () => innerWidth <= 760;
function room() {
  const dock = $(".dock").offsetHeight;
  return narrow() ? { left: 8, right: 8, top: $(".head").getBoundingClientRect().bottom + (lang === "ar" ? 4 : -70), bottom: dock + 70 } : { left: 60, right: 60, top: 30, bottom: dock + 30 };
}
const home = () => cam.framing(COAST, room());
function look(zone) {
  const p = room(); if (narrow()) p.top = 150; else { p.left = 380; p.right = 330; p.top = 70; }
  cam.moved = true; cam.fly(cam.framing(meta.zones[zone], p));
}

// ---- the chart is also the key: its colours are the map's colours
function chart() {
  const svg = $("#chart"), v = (y) => added("all", y), top = 82;
  svg.setAttribute("viewBox", "0 0 420 54");
  const X = (y) => (y - FIRST) * 10, Y = (k) => 53 - (Math.max(0, k) / top) * 52;
  const line = YEARS.map((y) => `${X(y)},${Y(v(y)).toFixed(1)}`).join(" ");
  const ramp = RAMPS[isDark() ? "dark" : "light"];
  const stops = ramp.map(([y, c]) => `<stop offset="${((y - FIRST) / 42).toFixed(3)}" stop-color="${c}"/>`).join("");
  svg.innerHTML = `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="420">${stops}</linearGradient><clipPath id="c"><rect id="cut" y="-2" height="60"/></clipPath></defs>
    <polygon points="0,53 ${line} 420,53" fill="${css("--wash")}"/><path d="M0 53.5H420" stroke="${css("--line")}" vector-effect="non-scaling-stroke"/>
    <polygon points="0,53 ${line} 420,53" id="fill" fill="url(#g)" clip-path="url(#c)"/>`;
  $("#ticks").innerHTML = [1984, 1990, 2000, 2010, 2020, 2026].filter((y) => !(narrow() && (y === 1990 || y === 2020))).map((y) => `<span style="inset-inline-start:${((y - FIRST) / 42) * 100}%">${y}</span>`).join("");
}

const shown = (y) => (Math.round(y) === 1985 ? 1984 : Math.round(y));   // 1985 has no clear picture
let said = "";
function words_() {
  const y = shown(year), f = shown(from), d1 = (v) => num(v, 1), ramp = RAMPS[isDark() ? "dark" : "light"];
  const head = $("#year"); head.classList.toggle("pair", two);
  const label = two ? `${f}<span class="to">${lang === "ar" ? "←" : "→"}</span>${y}` : String(y);
  if (head.innerHTML !== label) head.innerHTML = label;
  const total = added("all", two ? y : year) - (two ? added("all", f) : 0);
  let s;
  if (two) s = f === y ? t("same") : t("sumTwo", { n: d1(total), a: f, b: y }) + `<br><i class="key" style="background:${film?.look?.gain}"></i>${t("gained")} &nbsp; <i class="key" style="background:${film?.look?.loss}"></i>${t("lost")}`;
  else s = total < 0.05 ? t("none") : t("sumOne", { n: d1(total) });
  if (s !== said) $("#sum").innerHTML = said = s;
  $("#sum").setAttribute("aria-live", playing ? "off" : "polite");
  rows.forEach((b) => {
    const id = b.dataset.z, v = added(id, two ? y : year) - (two ? added(id, f) : 0), k = Math.abs(v) < 0.05 ? 0 : v;
    b.children[1].textContent = (k > 0 && two ? "+" : "") + k.toFixed(1).replace("-", "−");
    b.children[2].style.setProperty("--v", Math.min(1, Math.abs(k) / widest).toFixed(3));
    b.children[2].style.setProperty("--c", two ? (k < 0 ? film?.look?.loss : film?.look?.gain) : ramp.reduce((c, r) => (HALF[id] >= r[0] ? r[1] : c), ramp[0][1]));
  });
  for (const l of labels) if (l.id) {
    const end = S[l.id].landsat.at(-1), v = added(l.id, year);
    l.on = l.id === "creek-extension-and-canal" ? (v < -0.3 && cam.s < 60) : v > Math.max(0.15, end * 0.12);
  }
  $("#fill")?.setAttribute("fill", two ? film?.look?.gain : "url(#g)");
  $("#cut")?.setAttribute("x", two ? (f - FIRST) * 10 : 0);
  $("#cut")?.setAttribute("width", Math.max(0, (two ? y - f : year - FIRST) * 10));
  B.setAttribute("aria-valuetext", String(y)); A.setAttribute("aria-valuetext", String(f));
}
// the year by which a project had half of its present area, for its colour in the list
const HALF = Object.fromEntries(ids.map((id) => { const v = S[id].landsat, e = v.at(-1); return [id, YEARS[v.findIndex((x) => Math.abs(x) >= Math.abs(e) / 2)]]; }));

let queued = 0, covered = [];   // parts of the screen where labels would sit under a panel
function dirty() { root.classList.toggle("moved", !!cam.moved); queued ||= requestAnimationFrame(paint); }
function paint() {
  queued = 0; words_();
  film?.draw(cam, [from < 1986 && two ? FIRST : from, year], two);
  layLabels(cam, labels, covered);
}

function names() {
  for (const l of labels) { l.el.innerHTML = l.id ? `<b>${t(l.id)}</b>` : t(l.town); l.bw = l.bh = null; }
  rows.forEach((b) => (b.children[0].textContent = t(b.dataset.z)));
  $("#play").innerHTML = playing ? PAUSE : PLAY;
  B.setAttribute("aria-label", t(two ? "toYear" : "oneYear"));
  $(".lead").textContent = t(two ? "leadTwo" : "lead"); said = "";
}
function dress() {
  const d = isDark();
  const look = { fresh: d ? 0.5 : 0.18, sea: css("--sea"), shallow: css("--shallow"), land: css("--land"), gain: d ? "#ffa24d" : "#e2762a", loss: d ? "#b08cff" : "#6a4bc0", ramp: RAMPS[d ? "dark" : "light"] };
  if (film) film.look = look;
  chart(); names(); dirty();
}

// ---- time
function setYear(y) { year = y; B.value = Math.round(y); dirty(); }
function stop() { cancelAnimationFrame(playing); playing = 0; $("#play").innerHTML = PLAY; $("#play").setAttribute("aria-label", t("playBtn")); }
function play() {
  if (two) mode(false);
  if (year >= LAST - 0.01) year = FIRST;
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(60, now - last) / 1000; last = now;
    const speed = year < 2000 ? 9 : year < 2010 ? 2.6 : 5;       // slow down while the islands are being built
    setYear(Math.min(LAST, year + dt * speed));
    if (year >= LAST) { stop(); dirty(); } else playing = requestAnimationFrame(step);
  };
  playing = requestAnimationFrame(step); $("#play").innerHTML = PAUSE; $("#play").setAttribute("aria-label", t("pauseBtn"));
}
$("#play").onclick = () => (playing ? stop() : play());
B.oninput = () => { stop(); year = +B.value; if (two && year <= from) { from = Math.max(FIRST, year - 1); A.value = from; if (year === from) B.value = year = from + 1; } dirty(); };
A.oninput = () => { from = +A.value; if (from >= year) { from = year - 1; A.value = from; } dirty(); };
function mode(on) {
  stop(); two = on; $("#one").setAttribute("aria-pressed", !on); $("#two").setAttribute("aria-pressed", on);
  $(".dock").classList.toggle("pair", on); A.hidden = !on;
  if (on) { if (year < 1990) year = LAST; year = Math.round(year); from = 2001 < year ? 2001 : FIRST; A.value = from; B.value = year; }
  names(); fit();
}
$("#one").onclick = () => mode(false); $("#two").onclick = () => mode(true);
addEventListener("keydown", (e) => { if (e.key === " " && !e.target.closest("button,dialog[open]")) { e.preventDefault(); $("#play").click(); } });

// ---- go
function fit() { cam.measure(); if (!cam.moved) Object.assign(cam, home()); cam.keep(); chart(); words_(); covered = $$(".head,.zones,.dock").map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }); dirty(); }
addEventListener("resize", fit); onChange(() => { dress(); requestAnimationFrame(fit); });
dress(); fit();
document.fonts?.ready.then(() => { labels.forEach((l) => (l.bw = l.bh = null)); fit(); });
try {
  const packed = await fetch("data/coast.bin");
  const bytes = new Uint8Array(await new Response(packed.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  film = new Film(canvas, meta, bytes); film.restored = dirty;
  dress(); fit();
  document.documentElement.dataset.ready = "1";
  if (!calm && !new URLSearchParams(location.search).has("still")) { year = 1998; play(); }
} catch (e) {
  console.error(e); $("#oops").hidden = false; $("#oops").textContent = t("noMap");
}
