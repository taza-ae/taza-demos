import { $, root, start, onChange, t, num, lang, css, calm, PLAY, PAUSE } from "./shared/ui.js";
import { others } from "./shared/others.js";
import { sunPosition, wallSun, dubaiTime, directionName, DUBAI_AOD550 } from "./vendor/sunlight.js";
import { words } from "./words.js";

start(words); others();

// The tables are copies of dubai-sunlight's: nothing is worked out here but the drawing.
let data;
try { data = await (await fetch("data/sun.json")).json(); }
catch (e) { $("#oops").hidden = false; $("#oops").textContent = t("failed"); throw e; }

const YEAR = +data.day[0].date.slice(0, 4), DAY = +data.day[0].date.slice(8);     // the tables' year, and the 15th
const D = data.dirs, HOURS = data.hours.map((h) => +h.slice(0, 2));
const T0 = HOURS[0] * 60, T1 = (HOURS.at(-1) + 1) * 60;                           // 05:00 to 20:00, minutes of the day
const STEP = 360 / D.length;                                                      // 22.5 degrees between directions

// ---- what is chosen: a month, a minute of the day, how the home is turned, and one of its four sides
let month = 6, minute = 16 * 60, base = 12, slot = 0, mode = "min", playing = 0, spin = base * STEP;
const face = (k = slot) => D[(base + 4 * k) % D.length];
const moment = () => dubaiTime(YEAR, month, DAY, 0, Math.floor(minute));
const row = (d = face()) => data.month[month - 1][d];

// ---- small helpers
const seen = new Map();
/** Sets the inside of an element only when it changes, and keeps the keyboard focus on the same button. */
function put(el, html) {
  if (seen.get(el) === html) return;
  const held = el.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  seen.set(el, html); el.innerHTML = html;
  if (held != null) $(`[data-k="${held}"]`, el)?.focus();
}
const narrow = () => innerWidth <= 760;
const clock = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(Math.floor(min % 60)).padStart(2, "0")}`;
const monthName = (m, style = "long") => new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", { timeZone: "UTC", month: style }).format(new Date(Date.UTC(YEAR, m - 1, DAY)));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const dir = (d) => t("d" + d);
const span = (s) => `<span class="num">${s}</span>`;
/** "05:30-10:44; 13:54-19:09" from the table, as it is, with dashes for the eye. */
const spans = (s) => s.split("; ").map((x) => span(x.replace("-", "–"))).join(lang === "ar" ? "، " : ", ");

// ---- the warm scale, read from the page's own colours
let stops = [];
const readStops = () => { stops = ["--w1", "--w2", "--w3", "--w4"].map((n) => css(n).match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16))); };
function warm(v) {
  if (!(v > 0)) return "var(--wash)";
  const x = Math.min(1, v) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
  return `rgb(${stops[i].map((c, k) => Math.round(c + (stops[i + 1][k] - c) * f)).join(" ")})`;
}
/** The colour of one clock hour of a month on a wall: by minutes of sun or by energy. No colour when the sun is down. */
const shade = (d, j, m = month) => {
  const v = data.hour[m - 1][d][mode][j];
  return v == null ? "transparent" : v > 0 ? warm(mode === "min" ? v / 60 : v / data.top.wh) : "var(--line)";
};

// ---- the compass: the sky seen from above, straight up in the middle, the horizon on the rim
const RIM = 150, HOME = 42;
const at = (r, deg) => { const a = (deg * Math.PI) / 180; return [r * Math.sin(a), -r * Math.cos(a)]; };
const sky = (alt, az) => at((RIM * (90 - Math.max(0, alt))) / 90, az);
const xy = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const line = (p, q) => `x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}"`;
const EDGE = [[-HOME, -HOME, HOME, -HOME], [HOME, -HOME, HOME, HOME], [HOME, HOME, -HOME, HOME], [-HOME, HOME, -HOME, -HOME]];

function frame() {
  const svg = $("#compass");
  svg.innerHTML = `<g id="petals"></g>
    <circle r="${RIM}" class="ground"/><circle r="${(RIM * 2) / 3}" class="ring"/><circle r="${RIM / 3}" class="ring"/>
    <g id="marks"></g>
    <g id="home"><rect x="${-HOME}" y="${-HOME}" width="${HOME * 2}" height="${HOME * 2}" rx="3" class="floor"/>
      <path class="rooms" d="M-8 ${-HOME}V4M${-HOME} 4H${HOME}M12 4V${HOME}"/>
      ${EDGE.map((e, k) => `<line id="e${k}" class="edge" x1="${e[0]}" y1="${e[1]}" x2="${e[2]}" y2="${e[3]}"/><line class="hit" data-slot="${k}" x1="${e[0]}" y1="${e[1]}" x2="${e[2]}" y2="${e[3]}"/>`).join("")}
      <path id="mark" class="mark" d="M-24 ${-HOME - 7}v-10h48v10"/></g>
    <g id="path"></g>
    <line id="ray" class="ray"/><g id="sun"><circle r="19" class="halo"/><circle r="8.5" class="disc"/></g>`;
  seen.delete($("#petals")); seen.delete($("#marks")); seen.delete($("#path"));
}

function compass() {
  const top = data.top.h, picked = D.indexOf(face());
  put($("#petals"), D.map((d, i) => {
    const v = data.month[month - 1][d].h / top, a = i * STEP;
    return `<line class="slot${i === picked ? " on" : ""}" ${line(at(161, a), at(191, a))}/>`
      + (v > 0 ? `<line class="petal${i === picked ? " on" : ""}" ${line(at(161, a), at(161 + 30 * v, a))}/>` : "")
      + `<line class="hit" data-dir="${i}" ${line(at(152, a), at(197, a))}/>`;
  }).join(""));
  put($("#marks"), ["N", "E", "S", "W"].map((c, i) => { const p = at(lang === "ar" && i % 2 ? 126 : 134, i * 90); return `<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" class="${c === "N" ? "north" : ""}">${t("c" + c)}</text>`; }).join(""));

  // the sun's path on the 15th, a dot at each full hour
  const key = month + lang;
  if (compass.key !== key) {
    compass.key = key;
    const pts = [], dots = [];
    for (let m = T0; m <= T1; m += 5) {
      const p = sunPosition(dubaiTime(YEAR, month, DAY, 0, m));
      if (p.altitude <= 0) continue;
      const q = sky(p.altitude, p.azimuth); pts.push(xy(q));
      if (m % 60 === 0) {
        const far = Math.hypot(q[0], q[1]), out = far < 16 ? [0, -1] : [q[0] / far, q[1] / far];
        dots.push(`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.6"/>` + (m % 180 === 0 ? `<text x="${(q[0] + out[0] * 13).toFixed(1)}" y="${(q[1] + out[1] * 13).toFixed(1)}">${m / 60}</text>` : ""));
      }
    }
    put($("#path"), `<polyline class="under" points="${pts.join(" ")}"/><polyline points="${pts.join(" ")}"/>${dots.join("")}`);
  }

  $("#home").style.transform = `rotate(${spin}deg)`;
  $("#mark").style.transform = `rotate(${slot * 90}deg)`;
  const now = moment(), sun = sunPosition(now), up = sun.altitude > 0;
  for (let k = 0; k < 4; k++) {
    const w = wallSun(now, face(k)), e = $("#e" + k);
    e.style.stroke = up && w.sunOnWall ? warm(w.total / data.top.w) : "";
    e.classList.toggle("lit", up && w.sunOnWall);
  }
  const s = sky(sun.altitude, sun.azimuth), far = Math.hypot(s[0], s[1]);
  $("#sun").style.display = up ? "" : "none";
  $("#sun").setAttribute("transform", `translate(${xy(s)})`);
  const ray = $("#ray"), reach = HOME * 1.5;
  ray.style.display = up && far > reach + 14 ? "" : "none";
  if (far > 0) { ray.setAttribute("x1", s[0] * (1 - 12 / far)); ray.setAttribute("y1", s[1] * (1 - 12 / far)); ray.setAttribute("x2", (s[0] / far) * reach); ray.setAttribute("y2", (s[1] / far) * reach); }
  return { sun, up };
}

// ---- words and figures beside the compass
const plain = (html) => html.replace(/<[^>]+>/g, "");
function say({ sun, up }) {
  const time = clock(minute), day = data.day[month - 1];
  put($("#clock"), `${span(time)}<small>${monthName(month)}</small>`);
  const where = up ? t("sunUp", { alt: num(sun.altitude), dir: dir(directionName(sun.azimuth)) }) : t("sunDown");
  $("#sum").setAttribute("aria-live", playing ? "off" : "polite");
  put($("#sum"), where);
  put($("#day"), t("day", { month: monthName(month), rise: span(day.rise), set: span(day.set) }));
  put($("#faces"), t("faces", { dir: dir(face()) }));
  if (!playing) $("#compass").setAttribute("aria-label", plain(t("skyLabel", { side: dir(face()), sun: where })));

  const now = moment();
  put($("#sides"), [0, 1, 2, 3].map((k) => {
    const d = face(k), r = row(d), w = wallSun(now, d), state = up ? (w.sunOnWall ? "inSun" : "inShade") : "night";
    return `<li><button data-k="${k}" aria-pressed="${k === slot}">
      <span class="top"><span class="nm">${cap(dir(d))}</span><span class="chip ${state}">${t(state)}</span></span>
      <span class="figs"><span><b>${num(r.h, 2)}</b> ${t("perDay")}</span><span><b>${num(r.k, 2)}</b> ${t("energy")}</span></span>
      <span class="when">${r.on === "none" ? t("none15") : t("on15", { when: spans(r.on) })}</span></button></li>`;
  }).join(""));

  const r = row(), w = wallSun(now, face());
  put($("#one"), `<dt>${t("nowTitle", { time: span(time) })}</dt><dd>${t("nowW", { w: num(w.total), b: num(w.beam) })}</dd>
    <dt>${t("after3")}</dt><dd>${t("after3v", { h: num(r.a, 2), k: num(r.ka, 2) })}</dd>
    <dt>${t("peak")}</dt><dd>${t("peakV", { w: num(r.p) })}</dd>`);
}

// ---- the year, hour by hour, for the chosen side
function heat() {
  const d = face(), j0 = Math.min(HOURS.length - 1, Math.floor((minute - T0) / 60));
  let h = "<span></span>" + D.slice(0, 12).map((_, i) => `<span class="mo${i + 1 === month ? " on" : ""}">${lang === "ar" ? i + 1 : monthName(i + 1, "narrow")}</span>`).join("");
  HOURS.forEach((hr, j) => {
    h += `<span class="hr">${hr % 3 === 0 ? data.hours[j] : ""}</span>`;
    for (let m = 1; m <= 12; m++) h += `<i data-m="${m}" data-j="${j}"${m === month && j === j0 ? ' class="on"' : ""} style="background:${shade(d, j, m)}"></i>`;
  });
  put($("#heat"), h);
  $("#heat").setAttribute("aria-label", t("heatLabel", { side: dir(d) }));
  put($("#key"), `<i class="scale"></i>${t(mode === "min" ? "keyMin" : "keyWh", { top: num(data.top.wh, 1) })}`);
  $("#byMin").setAttribute("aria-pressed", mode === "min"); $("#byWh").setAttribute("aria-pressed", mode === "wh");
}

// ---- the two sliders, each with a small chart of the chosen side behind it
function deck() {
  const d = face();
  put($("#mbars"), data.month.map((m, i) => `<i class="${i + 1 === month ? "on" : ""}" style="--v:${((m[d].h / data.top.h) * 100).toFixed(1)}%"></i>`).join(""));
  put($("#mticks"), data.month.map((_, i) => `<span>${lang === "ar" ? (narrow() && i % 3 ? "" : monthName(i + 1)) : monthName(i + 1, narrow() ? "narrow" : "short")}</span>`).join(""));
  put($("#hbars"), HOURS.map((_, j) => `<i style="background:${shade(d, j)}"></i>`).join(""));
  put($("#hticks"), HOURS.filter((h) => h % 3 === 0).map((h) => `<span style="inset-inline-start:${(((h * 60 - T0) / (T1 - T0)) * 100).toFixed(2)}%">${String(h).padStart(2, "0")}:00</span>`).join(""));
  const m = $("#m"), h = $("#h");
  m.value = month; m.setAttribute("aria-valuetext", monthName(month));
  h.value = Math.round(minute / 10) * 10; h.setAttribute("aria-valuetext", clock(minute));
}

let queued = 0;
function draw() { queued = 0; say(compass()); heat(); deck(); }
const dirty = () => { queued ||= requestAnimationFrame(draw); };

// ---- turning the home and choosing a side
function turn(by) { base = (base + by + D.length) % D.length; spin += by * STEP; dirty(); }
/** Turns the home the short way until the chosen side faces direction i. */
function aim(i) { let by = (i - D.indexOf(face()) + D.length) % D.length; if (by > D.length / 2) by -= D.length; turn(by); }
$("#ccw").onclick = () => turn(-1);
$("#cw").onclick = () => turn(1);
$("#sides").onclick = (e) => { const b = e.target.closest("button"); if (b) { slot = +b.dataset.k; dirty(); } };
$("#compass").onclick = (e) => {
  if (e.target.dataset.dir) aim(+e.target.dataset.dir);
  else if (e.target.dataset.slot) { slot = +e.target.dataset.slot; dirty(); }
};
$("#heat").onclick = (e) => { const c = e.target.closest("i"); if (c) { stop(); month = +c.dataset.m; minute = T0 + c.dataset.j * 60 + 30; dirty(); } };
$("#byMin").onclick = () => { mode = "min"; dirty(); };
$("#byWh").onclick = () => { mode = "wh"; dirty(); };
$("#m").oninput = () => { month = +$("#m").value; dirty(); };
$("#h").oninput = () => { stop(); minute = +$("#h").value; dirty(); };

// ---- play the day
function stop() {
  cancelAnimationFrame(playing); playing = 0; minute = Math.round(minute / 10) * 10;
  $("#play").innerHTML = PLAY; $("#play").setAttribute("aria-label", t("playBtn")); $("#play").title = t("playBtn");
}
function play() {
  if (minute >= T1 - 10) minute = T0;
  let last = performance.now(), wait = 0;
  const step = (ms) => {
    const dt = Math.min(60, ms - last) / 1000; last = ms;
    if (calm) { wait += dt; if (wait >= 0.7) { wait = 0; minute = Math.min(T1, minute + 60); } }     // whole hours, no gliding
    else minute = Math.min(T1, minute + dt * 75);
    playing = minute < T1 ? requestAnimationFrame(step) : 0;
    if (!playing) stop();
    draw();
  };
  playing = requestAnimationFrame(step);
  $("#play").innerHTML = PAUSE; $("#play").setAttribute("aria-label", t("pauseBtn")); $("#play").title = t("pauseBtn");
}
$("#play").onclick = () => { if (playing) { stop(); dirty(); } else play(); };
addEventListener("keydown", (e) => {
  if (e.key === " " && !e.target.closest("button,input:not([type=range]),dialog[open]")) { e.preventDefault(); $("#play").click(); }
});

// ---- the two sentences of the about sheet that carry figures: filled from the table and from the library
function about() {
  const h = (m, d) => (data.month[m - 1][d].h ? num(data.month[m - 1][d].h, 2) : t("noHours"));
  $("#aboutFact").innerHTML = t("aboutFact", { jn: h(6, "N"), js: h(6, "S"), ds: h(12, "S"), dn: h(12, "N") });
  $("#limitSky").innerHTML = t("limitSky", { a1: num(DUBAI_AOD550[0], 2), a7: num(DUBAI_AOD550[6], 2) });
}

function dress() {
  readStops(); seen.clear(); compass.key = ""; frame(); about();
  if (playing) { $("#play").innerHTML = PAUSE; $("#play").setAttribute("aria-label", t("pauseBtn")); $("#play").title = t("pauseBtn"); } else $("#play").innerHTML = PLAY;
  draw();
}
addEventListener("resize", dirty); onChange(dress);
dress();
root.dataset.ready = "1";
