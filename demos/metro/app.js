import { $, $$, root, start, onChange, t, num, lang, isDark, css, calm, PLAY, PAUSE } from "./shared/ui.js";
import { Camera, layLabels } from "./shared/camera.js";
import { others } from "./shared/others.js";
import { words } from "./words.js";

start(words); others();

const INK = {
  light: { red: "#cf3340", green: "#24884f", tram: "#b86a10", blue: "#2a74c9" },
  dark: { red: "#ff6670", green: "#4fc784", tram: "#ffab4a", blue: "#6db0ff" },
};
const hue = (l) => INK[isDark() ? "dark" : "light"][l];
const ORDER = ["red", "green", "tram", "blue"];

let data, shore;
try { [data, shore] = await Promise.all(["metro", "shore"].map(async (n) => (await fetch(`data/${n}.json`)).json())); }
catch (e) { $("#oops").hidden = false; $("#oops").textContent = t("failed"); throw e; }

// ---- time is counted in years: 2009.69 is 9 September 2009
const when = (d) => { const [y, m, q = 1] = d.split("-").map(Number); return y + (m - 1) / 12 + (q - 1) / 365; };
const M0 = 8, M1 = 251;                                  // September 2009 to December 2029, months since January 2009
const START = 2009 + M0 / 12, PLAN = when("2023-11-24");
const FULL = [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const MOMENTS = [["2009-09-09", "red"], ["2010-04-30", "red"], ["2011-03-11", "red"], ["2011-09-09", "green"], ["2014-03-01", "green"], ["2014-11-11", "tram"], ["2021-01-01", "red"], ["2021-06-01", "red"],
  ["2023-11-24", "blue"], ["2024-12-19", "blue"], ["2025-06-09", "blue"], ["2026-11-22", "blue"], ["2029-09-09", "blue"]].map(([d, l], i) => ({ d, l, at: when(d), key: "e" + i }));

const stops = data.stations, byId = Object.fromEntries(stops.map((s) => [s.id, s]));
for (const s of stops) { s.at = s.open ? when(s.open) : PLAN; s.main = s.lines[s.lines.length - 1] === "red" ? "red" : s.lines[0]; }
for (const l of data.lines) {
  l.at = when(l.t); l.len = [0];
  for (let i = 2; i < l.c.length; i += 2) l.len.push(l.len.at(-1) + Math.hypot(l.c[i] - l.c[i - 2], l.c[i + 1] - l.c[i - 1]));
}
const land = new Path2D();
for (const r of shore.rings) { let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; land[i ? "lineTo" : "moveTo"](x * shore.unit, y * shore.unit); } land.closePath(); }

let now = M1, picked = null, hot = null, playing = 0;
const time = () => 2009 + (now + 1) / 12 - 1 / 365;       // the end of the chosen month
const dataYear = (y) => (y < 2018 ? 0 : Math.min(2025, Math.floor(y)));
/** Trips a day, gliding from one year's figure to the next over its first months. */
function trips(s, y) {
  const k = dataYear(y); if (!k || !s.y) return 0;
  const v = s.y[k]?.[0] ?? 0, u = s.y[k - 1]?.[0] ?? 0, f = y >= 2026 ? 1 : Math.min(1, (y - k) * 3);
  return s.at <= y ? u + (v - u) * f : 0;
}
const nameNow = (s, y) => {
  if (lang === "ar") return s.ar.replace(/ \(\D+\)$/, "");
  if (s.plan) return s.en.replace(/ \(\D+\)$/, "");
  const n = s.names?.filter((n) => when(n[1]) <= y).at(-1); return n ? n[0] : s.en;
};

// ---- canvas
const canvas = $("#map"), ctx = canvas.getContext("2d");
const cam = new Camera(canvas, { min: 2, max: 220, box: [-2000, 2000, 60000, 56000] }, () => dirty());
const placed = stops.filter((s) => s.p && !s.id.startsWith("blue-creek") && s.id !== "blue-centrepoint");
const EXT = [Math.min(...placed.map((s) => s.p[0])), Math.min(...placed.map((s) => s.p[1])), Math.max(...placed.map((s) => s.p[0])), Math.max(...placed.map((s) => s.p[1]))];
const narrow = () => innerWidth <= 760;
const room = () => { const d = $(".dock").offsetHeight; return narrow() ? { left: 16, right: 22, top: $(".head").getBoundingClientRect().bottom + (lang === "ar" ? 12 : -34), bottom: d + 112 } : { left: 70, right: 130, top: 60, bottom: d + 50 }; };
const home = () => cam.framing(EXT, room());

const labels = placed.map((s) => ({ s, el: Object.assign(document.createElement("div"), { className: "maplabel off" + (s.plan ? " plan" : "") }), x: s.p[0], y: s.p[1], anchor: 0 }));
$("#labels").append(...labels.map((l) => l.el));
const radius = (v) => Math.sqrt(v) * (narrow() ? 0.062 : 0.088) * Math.min(2.2, Math.max(1, Math.pow(45 / cam.s, 0.35)));

function trace(l, share) {
  const total = l.len.at(-1), upto = total * share; ctx.beginPath(); ctx.moveTo(l.c[0], l.c[1]);
  for (let i = 1; i < l.len.length; i++) {
    const x = l.c[i * 2], y = l.c[i * 2 + 1];
    if (l.len[i] <= upto) ctx.lineTo(x, y);
    else { const f = (upto - l.len[i - 1]) / (l.len[i] - l.len[i - 1]); ctx.lineTo(l.c[i * 2 - 2] + (x - l.c[i * 2 - 2]) * f, l.c[i * 2 - 1] + (y - l.c[i * 2 - 1]) * f); break; }
  }
}
function paint() {
  queued = 0;
  const y = time(), dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(cam.w * dpr), h = Math.round(cam.h * dpr), k = dpr / cam.s, px = cam.s;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = css("--sea"); ctx.fillRect(0, 0, w, h);
  ctx.setTransform(k, 0, 0, k, w / 2 - cam.x * k, h / 2 - cam.y * k);
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.strokeStyle = css("--shallow"); for (const [width, a] of [[34, 0.16], [22, 0.22], [11, 0.4]]) { ctx.globalAlpha = a; ctx.lineWidth = width * px; ctx.stroke(land); }
  ctx.globalAlpha = 1; ctx.fillStyle = css("--land"); ctx.fill(land, "evenodd");
  // lines
  const thick = Math.min(7, Math.max(3.2, 190 / cam.s)) * px, ready = playing ? 0.3 : 0;
  for (const pass of [0, 1]) for (const l of data.lines) {
    const from = l.plan ? PLAN : l.at; if (y < from) continue;
    trace(l, ready ? Math.min(1, (y - from) / (l.plan ? 1 : ready)) : 1);
    if (!pass) { if (l.plan) continue; ctx.strokeStyle = css("--land"); ctx.lineWidth = thick + 3 * px; ctx.stroke(); continue; }
    ctx.strokeStyle = hue(l.l); ctx.lineWidth = l.plan ? thick * 0.8 : thick; ctx.setLineDash(l.plan ? [thick * 1.1, thick * 1.9] : []); ctx.stroke(); ctx.setLineDash([]);
  }
  // circles, large ones first so small ones stay on top
  const on = placed.filter((s) => s.at <= y).sort((a, b) => trips(b, y) - trips(a, y));
  for (const s of on) {
    const r = radius(trips(s, y)) * px; if (r < 1) continue;
    ctx.beginPath(); ctx.arc(...s.p, r, 0, 7); ctx.globalAlpha = 0.26; ctx.fillStyle = hue(s.main); ctx.fill();
    ctx.globalAlpha = 0.85; ctx.lineWidth = 1.2 * px; ctx.strokeStyle = hue(s.main); ctx.stroke(); ctx.globalAlpha = 1;
  }
  for (const s of on) {
    const young = playing ? Math.max(0, 1 - (y - s.at) / 0.5) : 0, big = s === picked || s === hot;
    const r = (Math.min(5.5, Math.max(2.6, 130 / cam.s)) + young * 5 + (big ? 2.5 : 0)) * px;
    ctx.beginPath(); ctx.arc(...s.p, r, 0, 7); ctx.fillStyle = s.plan ? css("--land") : css("--solid"); ctx.fill();
    ctx.lineWidth = (big ? 3.2 : 1.9) * px; ctx.strokeStyle = hue(s.main); ctx.stroke();
  }
  for (const l of labels) {
    const s = l.s; l.on = s.at <= y; l.rank = s === picked || s === hot ? 1e9 : trips(s, y) || (s.plan ? 900 : 1000);
    const n = nameNow(s, y); if (l.text !== n) { l.el.textContent = l.text = n; l.bw = l.bh = null; }
    const left = cam.toScreen(...s.p)[0] > cam.w - 120 || (narrow() && s.plan); l.anchor = left ? 1 : 0; l.dx = (left ? -1 : 1) * (Math.min(16, radius(trips(s, y))) + 8);
  }
  layLabels(cam, labels.slice().sort((a, b) => b.rank - a.rank), covered);
  said(y);
}
let queued = 0, covered = [];
const dirty = () => { root.classList.toggle("moved", !!cam.moved); queued ||= requestAnimationFrame(paint); };

// ---- words beside the map
const fmt = (d, o) => new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", { timeZone: "UTC", ...o }).format(new Date(d + "T00:00:00Z"));
const began = Object.fromEntries(ORDER.map((l) => [l, Math.min(...data.lines.filter((x) => x.l === l).map((x) => x.at))]));
const count = (y, line) => stops.filter((s) => s.open && s.at <= y && (!line || (y >= began[line] && s.lines.includes(line)))).length;
let memo = "";
function said(y) {
  const yr = 2009 + Math.floor(now / 12), mo = Math.floor(now) % 12, iso = `${yr}-${String(mo + 1).padStart(2, "0")}-01`;
  const key = [yr, mo, lang, isDark(), dataYear(y), !!playing].join(); if (key === memo) return; memo = key;
  $("#year").innerHTML = `<span class="num">${yr}</span><small>${fmt(iso, { month: "long" })}</small>`;
  $("#sum").setAttribute("aria-live", playing ? "off" : "polite");
  $("#sum").innerHTML = t(y >= PLAN ? "openPlan" : "open", { n: num(count(y)) });
  const e = MOMENTS.filter((m) => m.at <= y).at(-1);
  $("#event").hidden = !e; if (e) { $("#event").style.setProperty("--c", hue(e.l)); $("#event").innerHTML = `<time>${fmt(e.d, { day: "numeric", month: "long", year: "numeric" })}</time>${t(e.key)}`; }
  $("#lines").innerHTML = ORDER.map((l) => { const n = l === "blue" ? 0 : count(y, l), plan = l === "blue" && y >= PLAN; return `<li class="${n || plan ? "on" : ""} ${l === "blue" ? "plan" : ""}" style="--c:${hue(l)}"><i></i>${t(l)}<b>${plan ? t("planned") : n ? num(n) : ""}</b></li>`; }).join("");
  const k = dataYear(y), top = k ? stops.filter((s) => s.y?.[k]).sort((a, b) => b.y[k][0] - a.y[k][0]).slice(0, 8) : [];
  $("#rankTitle").textContent = k ? t(y >= 2026 ? "rankHeld" : "rank", { y: k }) : ""; $("#rankTitle").hidden = !k;
  $("#hint").textContent = k ? "" : t("noTrips"); $("#hint").hidden = !!k;
  const want = top.map((s) => `<li><button data-s="${s.id}"><span>${nameNow(s, y)}</span><b>${num(s.y[k][0])}</b><i style="--c:${hue(s.main)};--v:${(s.y[k][0] / top[0].y[k][0]).toFixed(3)}"></i></button></li>`).join("");
  if ($("#rank").dataset.k !== key) { const old = $("#rank").contains(document.activeElement) ? document.activeElement.dataset.s : null; $("#rank").innerHTML = want; if (old) $(`#rank [data-s="${old}"]`)?.focus(); }
  const r = $("#t"); r.value = Math.round(now); r.setAttribute("aria-valuetext", fmt(iso, { month: "long", year: "numeric" }));
  $("#cut")?.setAttribute("width", Math.max(0, now - M0));
}
$("#rank").onclick = (e) => { const b = e.target.closest("button"); if (b) pick(byId[b.dataset.s], true); };

function chart() {
  const W = M1 - M0, svg = $("#chart"), H = 48, top = 80; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const X = (y) => Math.max(0, (y - 2009) * 12 - M0), base = new Array(W + 1).fill(0); let body = "";
  for (const l of ORDER) {
    const mine = stops.filter((s) => s.main === l && !(s.id === "blue-creek" || s.id === "blue-centrepoint")), up = base.map((b, i) => b + mine.filter((s) => (s.plan ? when(s.plan) : s.at) <= 2009 + (i + M0 + 1) / 12).length);
    const pts = []; up.forEach((v, i) => { if (i) pts.push([i, up[i - 1]]); pts.push([i, v]); }); const back = []; base.forEach((v, i) => { if (i) back.push([i, base[i - 1]]); back.push([i, v]); });
    const p = (a) => a.map(([x, v]) => `${x},${(H - 1 - (v / top) * (H - 2)).toFixed(1)}`).join(" ");
    body += `<polygon points="${p(pts)} ${p(back.reverse())}" fill="${hue(l)}" ${l === "blue" ? 'fill-opacity=".45"' : ""}/>`; up.forEach((v, i) => (base[i] = v));
  }
  svg.innerHTML = `<defs><clipPath id="c"><rect id="cut" y="-2" height="${H + 4}" width="${now - M0}"/></clipPath></defs><g opacity=".2">${body}</g><g clip-path="url(#c)">${body}</g><path d="M0 ${H - 0.5}H${W}" stroke="${css("--line")}" vector-effect="non-scaling-stroke"/>`;
  $("#ticks").innerHTML = (narrow() ? [2010, 2015, 2020, 2025] : [2010, 2012, 2014, 2016, 2018, 2020, 2022, 2024, 2026, 2028]).map((y) => `<span style="inset-inline-start:${(X(y) / W) * 100}%">${y}</span>`).join("");
}

// ---- one station
function pick(s, fly) {
  picked = s; const box = $("#stop"); box.hidden = !s; $("#side").inert = !!s; root.classList.toggle("picked", !!s);
  if (!s) { dirty(); return; }
  stop();
  const pair = stops.find((x) => x !== s && x.p && s.p && x.mode === s.mode && x.en === s.en && x.plan);
  const last = s.y && Math.max(...Object.keys(s.y).filter((y) => s.y[y][1] >= 6 && y < 2026).map(Number));
  const rows = [s.open ? [t("opened"), fmt(s.open, { day: "numeric", month: "long", year: "numeric" })] : [t("plannedFor"), fmt(s.plan, { day: "numeric", month: "long", year: "numeric" })]];
  if (last > 0) rows.push([t("perDay", { y: last }), num(s.y[last][0])]);
  let h = `<button class="x" aria-label="${t("closeBtn")}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h2 tabindex="-1">${s[lang]}</h2><p class="sub"><bdi lang="${lang === "ar" ? "en" : "ar"}">${s[lang === "ar" ? "en" : "ar"]}</bdi></p>
    <div class="chips">${[...s.lines, ...(pair ? pair.lines : [])].map((l) => `<span style="--c:${INK.light[l]}">${t(l)}${l === "blue" ? ", " + t("planned") : ""}</span>`).join("")}</div>
    <dl>${rows.map((r) => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl>`;
  if (s.plan) h += `<p class="sub">${t(s.acc.startsWith("existing") ? "planSame" : "planNote")}</p>`;
  if (s.m) {
    const n = 108, max = Math.max(...s.m.filter(Boolean)), X = (i) => (i / (n - 1)) * 250; let d = "", pen = false;
    s.m.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? "L" : "M"}${X(i).toFixed(1)} ${(56 - (v / max) * 50).toFixed(1)}`; if (!pen && s.m[i + 1] == null) d += "h.1"; pen = true; });
    h += `<h3>${t("months")}</h3><svg class="months" viewBox="0 0 250 58" preserveAspectRatio="none" role="img" aria-label="${t("months")}" ${lang === "ar" ? 'style="transform:scaleX(-1)"' : ""}><path d="M0 57H250" stroke="${css("--line")}" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="${hue(s.main)}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><div class="ends"><span>2018</span><span>${t("estNote")}</span><span>2026</span></div>${s.mode === "metro" ? `<p class="sub">${t("jump")}</p>` : ""}`;
  }
  if (s.mode === "tram") h += `<p class="sub">${t("tramNote")}</p>`;
  if (s.names && s.names.length > 1) h += `<h3>${t("names")}</h3><ul>${s.names.map((n) => `<li><span dir="ltr">${n[0]}</span><span class="num">${n[1].slice(0, 4)}–${n[2] ? n[2].slice(0, 4) : ""}</span></li>`).join("")}</ul>`;
  if (lang === "ar" && s.arOurs) h += `<p class="sub">${t("arOurs")}</p>`;
  box.innerHTML = h; box.scrollTop = 0;
  $(".x", box).onclick = () => { pick(null); canvas.focus({ preventScroll: true }); };
  if (s.at > time()) { now = Math.min(M1, Math.ceil((s.at - 2009) * 12)); memo = ""; }
  if (fly && s.p) { cam.moved = true; const z = Math.min(cam.s, 16), off = narrow() ? [0, -cam.h * 0.2] : [(lang === "ar" ? 1 : -1) * -90, -30]; cam.fly({ s: z, x: s.p[0] - off[0] * z * -1, y: s.p[1] - off[1] * z }, 800); }
  dirty();
}
function nearest(x, y, reach) {
  const seen = time(); let best = null, d = reach;
  for (const s of placed) { if (s.at > seen) continue; const p = cam.toScreen(...s.p), q = Math.hypot(p[0] - x, p[1] - y); if (q < d) { d = q; best = s; } }
  return best;
}
cam.tap = (x, y, e) => pick(nearest(x, y, e.pointerType === "touch" ? 28 : 16));
canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || e.buttons) return; const s = nearest(e.offsetX, e.offsetY, 14); if (s !== hot) { hot = s; canvas.style.cursor = s ? "pointer" : ""; dirty(); } });
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && picked && !$("#about").open) pick(null);
  if (e.key === " " && !e.target.closest("button,input:not([type=range]),dialog[open]")) { e.preventDefault(); $("#play").click(); }
});
const find = $("#find");
find.oninput = () => { const v = find.value.trim().toLowerCase(), s = stops.find((s) => s.p && (s.en.toLowerCase() === v || s.ar === v || s.names?.some((n) => n[0].toLowerCase() === v))); if (s) { find.value = ""; pick(s, true); } };

// ---- play
function stop() { cancelAnimationFrame(playing); playing = 0; $("#play").innerHTML = PLAY; $("#play").setAttribute("aria-label", t("playBtn")); }
function play() {
  pick(null); if (now >= M1 - 0.5) now = M0;
  let last = performance.now();
  const step = (ms) => {
    const dt = Math.min(60, ms - last) / 1000; last = ms;
    const y = time(), busy = MOMENTS.some((m) => y >= m.at - 0.1 && y < m.at + 0.45);       // linger where something opens
    now = Math.min(M1, now + dt * (busy ? 6 : 22));
    playing = now < M1 ? requestAnimationFrame(step) : 0; if (!playing) { stop(); memo = ""; } dirty();
  };
  playing = requestAnimationFrame(step); $("#play").innerHTML = PAUSE; $("#play").setAttribute("aria-label", t("pauseBtn"));
}
$("#play").onclick = () => (playing ? (stop(), (now = Math.round(now)), dirty()) : play());
const slider = $("#t"); slider.min = M0; slider.max = M1; slider.value = now;
slider.oninput = () => { stop(); now = +slider.value; dirty(); };

function dress() {
  memo = ""; find.placeholder = t("find"); $("#all").innerHTML = stops.filter((s) => s.p).map((s) => `<option value="${s[lang]}">`).join("");
  $("#play").innerHTML = playing ? PAUSE : PLAY; chart(); if (picked) pick(picked); dirty();
}
function fit() {
  cam.measure(); if (!cam.moved) Object.assign(cam, home()); cam.keep(); chart(); memo = ""; said(time());
  covered = $$(".head,.side,.dock").map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }); dirty();
}
addEventListener("resize", fit); onChange(() => { dress(); requestAnimationFrame(fit); });
dress(); fit(); document.fonts?.ready.then(() => { labels.forEach((l) => (l.bw = l.bh = null)); fit(); });
document.documentElement.dataset.ready = "1";
if (!calm && !new URLSearchParams(location.search).has("still")) { now = M0; play(); }
