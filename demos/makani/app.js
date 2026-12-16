import { $, $$, start, onChange, t, num, lang, isDark, css, calm, root } from "./shared/ui.js";
import { others } from "./shared/others.js";
import { decode, encode, formatMakani, fromUtm, toUtm, makaniUrl, tazaUrl, westernDigits, toMgrs, MakaniError } from "./vendor/makani.js";
import { mapStyle } from "./style-map.js";
import { words } from "./words.js";

start(words); others();

// ---- what is on screen: a number, the places it can be, and the chosen one
let state = null, map = null, pins = [], how = false;
const q = $("#q");
const narrow = () => innerWidth <= 760;

function fromNumber(text) {
  const d = decode(text);                       // throws when nothing falls in Dubai
  return { n: formatMakani(text), places: d.candidates, i: 0, typed: true };
}
function fromSpot(lat, lon) {
  const n = encode(lat, lon);
  let places = [];
  try { places = decode(n).candidates; } catch { /* outside Dubai */ }
  let i = places.findIndex((p) => Math.hypot(p.lat - lat, p.lon - lon) < 0.01);
  if (i < 0) { places = [{ lat, lon, region: null, mgrs: toMgrs(lat, lon) }]; i = 0; }
  return { n, places, i, typed: false };
}
/** Accepts a Makani number in any spelling, or "25.1972, 55.2744". */
function read(text) {
  const ll = /^\s*(-?\d{1,2}\.\d+)\s*[,،;\s]\s*(-?\d{1,3}\.\d+)\s*$/.exec(westernDigits(text));
  return ll ? fromSpot(+ll[1], +ll[2]) : fromNumber(text);
}
function complain(key) { const s = $("#say"); s.hidden = !key; s.textContent = key ? t(key) : ""; s.dataset.key = key || ""; q.setAttribute("aria-invalid", !!key); }

function search(text) {
  try { state = read(text); complain(""); }
  catch (e) {
    if (!(e instanceof MakaniError)) throw e;
    return complain(/\d{10}/.test(westernDigits(text).replace(/\D/g, "")) && westernDigits(text).replace(/\D/g, "").length === 10 ? "nowhere" : "bad");
  }
  q.value = state.n; if (document.activeElement === q) q.select();
  setHow(false, true); show(); go();
}

const place = (p) => t(p.region === "hatta" ? "hatta" : p.region ? (state.places.length > 1 ? "inland" : "dubai") : "outside");
function show() {
  const { n, places, i, typed } = state, [e, no] = n.split(" "), two = places.length > 1;
  $("#result").hidden = false;
  $("#plate").innerHTML = `<b>${e}</b><b>${no}</b><span dir="auto">${t("east")}</span><span dir="auto">${t("north")}</span>`;
  const note = two ? "two" : places[0].region ? (typed ? "" : "spot") : "far";
  $("#note").hidden = !note; $("#note").textContent = note ? t(note) : "";
  const p = places[i];
  $("#choose").hidden = !two;
  $("#choose").innerHTML = two ? places.map((x, k) => `<button data-go="${k}" aria-pressed="${k === i}"><i>${k + 1}</i>${place(x)}</button>`).join("") : "";
  $("#places").innerHTML = `${two ? "" : `<h2>${place(p)}</h2>`}
    <p class="ll"><span class="num">${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}</span></p>
    <p class="mgrs"><span class="num">${p.mgrs}</span></p>
    <div class="acts"><button data-copy="${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}">${t("copy")}</button>${p.region ? `<a href="${makaniUrl(n)}" target="_blank" rel="noopener">${t("official")}</a><a href="${tazaUrl(p.lat, p.lon)}" target="_blank" rel="noopener">${t("homes")}</a>` : ""}</div>`;
  $("#how").lastElementChild.textContent = t(how ? "howOff" : "how");
  $("#how").setAttribute("aria-pressed", how);
  root.style.setProperty("--sheet", narrow() ? $("#result").offsetHeight + 12 + "px" : "0px");
  mark();
}
$("#result").onclick = async (e) => {
  const g = e.target.closest("[data-go]"), c = e.target.closest("[data-copy]");
  if (g) { state.i = +g.dataset.go; state.seen = true; show(); go(how ? 0 : 16); $(`#choose [data-go="${state.i}"]`).focus({ preventScroll: true }); }
  if (c) {
    try { await navigator.clipboard.writeText(c.dataset.copy); }
    catch { const a = Object.assign(document.createElement("textarea"), { value: c.dataset.copy }); document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); }
    c.textContent = t("copied"); setTimeout(() => (c.textContent = t("copy")), 1600);
  }
};
$("#form").onsubmit = (e) => { e.preventDefault(); if (narrow()) q.blur(); search(q.value); };
q.oninput = () => complain("");
q.onfocus = () => q.select();
$$(".try button").forEach((b) => (b.onclick = () => search(b.dataset.q)));
$("#how").onclick = () => { setHow(!how); show(); go(how ? 0 : 16); };

// ---- map
const PIN = (label) => `<svg viewBox="0 0 34 44" aria-hidden="true"><path d="M17 43C14 35 2 28 2 16.5a15 15 0 0 1 30 0C32 28 20 35 17 43z" fill="var(--accent)" stroke="var(--solid)" stroke-width="2.4"/>${label ? `<text x="17" y="22.5" text-anchor="middle" font-family="Plex,sans-serif" font-size="16" font-weight="600" fill="var(--on-accent)">${label}</text>` : '<circle cx="17" cy="16.5" r="5.2" fill="var(--on-accent)"/>'}</svg>`;
function mark() {
  if (!map) return;
  pins.forEach((p) => p.remove());
  pins = state.places.map((p, k) => {
    const el = Object.assign(document.createElement("div"), { className: "pin" + (k === state.i ? "" : " second"), innerHTML: PIN(state.places.length > 1 ? k + 1 : "") });
    const m = new maplibregl.Marker({ element: el, anchor: "bottom", draggable: k === state.i }).setLngLat([p.lon, p.lat]).addTo(map);
    el.setAttribute("aria-label", k === state.i ? t("pinLabel") : place(p));
    if (k !== state.i) el.addEventListener("click", (e) => { e.stopPropagation(); state.i = k; show(); go(16); });
    m.on("drag", () => { const at = m.getLngLat(); try { const s = fromSpot(at.lat, at.lng); $("#plate").innerHTML = $("#plate").innerHTML.replace(/<b>\d+<\/b><b>\d+<\/b>/, `<b>${s.n.replace(" ", "</b><b>")}</b>`); } catch { /* far away */ } });
    m.on("dragend", () => spot(m.getLngLat()));
    return m;
  });
  legs();
}
function spot(at) {
  try { state = fromSpot(at.lat, at.lng); } catch { return; }
  complain(""); q.value = state.n; show(); if (how) go(0);
}
function pad() {
  if (narrow()) return { top: $(".find").getBoundingClientRect().bottom + 50, bottom: $("#result").offsetHeight + 24, left: 30, right: 30 };
  const side = $(".panel").offsetWidth + 60; return lang === "ar" ? { top: 80, bottom: 60, left: 60, right: side } : { top: 80, bottom: 60, left: side, right: 60 };
}
function go(zoom = 16) {
  if (!map || !state) return;
  const still = { duration: calm ? 0 : 1300, padding: pad() }, p = state.places[state.i];
  if (how) {
    const [e, n] = toUtm(p.lat, p.lon), e0 = Math.floor(e / 1e5) * 1e5, n0 = Math.floor(n / 1e5) * 1e5;
    const c = [[0, 0], [1e5, 0], [1e5, 1e5], [0, 1e5]].map(([a, b]) => fromUtm(e0 + a, n0 + b));
    map.fitBounds([[Math.min(...c.map((x) => x[1])), Math.min(...c.map((x) => x[0]))], [Math.max(...c.map((x) => x[1])), Math.max(...c.map((x) => x[0]))]], still);
  } else if (state.places.length > 1 && state.typed && !state.seen) {
    state.seen = true; const xs = state.places.map((x) => x.lon), ys = state.places.map((x) => x.lat);
    map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { ...still, maxZoom: 11 });
  } else map.flyTo({ center: [p.lon, p.lat], zoom: Math.max(zoom, Math.min(map.getZoom(), 18)), ...still });
}
function setHow(on, quiet) { how = on; root.toggleAttribute("data-how", on); if (!quiet || !on) { grid(); legs(); } }

const line = (a, b, props) => { const c = []; for (let i = 0; i <= 12; i++) { const [lat, lon] = fromUtm(a[0] + ((b[0] - a[0]) * i) / 12, a[1] + ((b[1] - a[1]) * i) / 12); c.push([lon, lat]); } return { type: "Feature", properties: props, geometry: { type: "LineString", coordinates: c } }; };
/** Grid lines for the part of the map in view: 10 km, 1 km or 100 m, and the 100 km squares. */
function grid() {
  if (!map?.getSource("grid")) return;
  const z = map.getZoom(), b = map.getBounds(), step = z < 11 ? 1e4 : z < 14.6 ? 1e3 : 100;
  const [w, s] = toUtm(Math.max(21, b.getSouth()), Math.max(51, b.getWest())), [e, n] = toUtm(Math.min(29, b.getNorth()), Math.min(60, b.getEast()));
  const f = [], m = step;
  if ((e - w) / step < 90) for (let x = Math.floor(w / step) * step; x <= e + m; x += step) if (x % 1e5) f.push(line([x, s - m], [x, n + m], { k: "small" }));
  if ((n - s) / step < 90) for (let y = Math.floor(s / step) * step; y <= n + m; y += step) if (y % 1e5) f.push(line([w - m, y], [e + m, y], { k: "small" }));
  for (let x = Math.ceil(w / 1e5) * 1e5; x <= e; x += 1e5) f.push(line([x, s - m], [x, n + m], { k: "big" }));
  for (let y = Math.ceil(s / 1e5) * 1e5; y <= n; y += 1e5) f.push(line([w - m, y], [e + m, y], { k: "big" }));
  map.getSource("grid").setData({ type: "FeatureCollection", features: f });
}
/** The two distances the number is made of, drawn from the edges of its 100 km square. */
function legs() {
  if (!map?.getSource("legs")) return;
  let f = [];
  if (how && state) {
    const p = state.places[state.i], [e, n] = toUtm(p.lat, p.lon), e0 = Math.floor(e / 1e5) * 1e5, n0 = Math.floor(n / 1e5) * 1e5, [a, b] = state.n.split(" ").map(Number);
    f = [line([e0, n], [e, n], { c: css("--east"), name: t("eastLine", { n: a.toLocaleString("en-US") }) }), line([e, n0], [e, n], { c: css("--north"), name: t("northLine", { n: b.toLocaleString("en-US") }) })];
  }
  map.getSource("legs").setData({ type: "FeatureCollection", features: f });
}

const dress = () => map?.setStyle(mapStyle(isDark() ? "dark" : "light", lang), { diff: false });
onChange(() => { if ($("#say").dataset.key) complain($("#say").dataset.key); if (state) show(); if (map) { dress(); map.getCanvas().setAttribute("aria-label", t("mapLabel")); } });
addEventListener("resize", () => state && show());

// The first number is on the page before the map arrives
state = fromNumber("30032 95320"); q.value = state.n; show();
root.dataset.panel = "1";

const script = document.createElement("script");
script.src = "vendor/maplibre-gl.js";
const oops = (on) => { $("#oops").hidden = !on; };
script.onerror = () => oops(true);
script.onload = () => {
  try {
    maplibregl.setRTLTextPlugin(new URL("vendor/rtl-text.js", location.href).href, true).catch(() => {});
    map = new maplibregl.Map({
      container: "map", style: mapStyle(isDark() ? "dark" : "light", lang), attributionControl: false, maxBounds: [[53.2, 23.6], [57.8, 26.8]], minZoom: 6, maxZoom: 19, dragRotate: false, pitchWithRotate: false, touchPitch: false, fadeDuration: calm ? 0 : 200,
      bounds: [[54.95, 24.95], [55.5, 25.36]], fitBoundsOptions: { padding: pad() },
    });
  } catch (e) { console.error(e); return script.onerror(); }
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
  map.addControl(new maplibregl.AttributionControl({ compact: narrow() }), "bottom-right");
  if (!narrow()) map.addControl(new maplibregl.ScaleControl({ maxWidth: 110 }), "bottom-right");
  map.on("style.load", () => { grid(); legs(); });
  map.on("moveend", grid);
  let tiles = 0;
  map.on("error", (e) => { if (!tiles && (e.sourceId === "osm" || e.tile)) oops(true); });
  map.on("sourcedata", (e) => { if (e.sourceId === "osm" && e.tile?.hasData?.()) { tiles++; oops(false); } });
  map.on("click", (e) => spot(e.lngLat));
  const c = map.getCanvas(); c.setAttribute("aria-label", t("mapLabel")); c.style.cursor = "crosshair";
  c.addEventListener("focus", () => ($("#cross").hidden = !c.matches(":focus-visible"))); c.addEventListener("blur", () => ($("#cross").hidden = true));
  c.addEventListener("keydown", (e) => { if (e.key === "Enter") spot(map.unproject([c.clientWidth / 2, c.clientHeight / 2])); });
  mark();
  map.once("idle", () => (root.dataset.ready = "1"));
};
requestAnimationFrame(() => setTimeout(() => document.head.append(script)));
