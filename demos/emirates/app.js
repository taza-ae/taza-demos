import { $, $$, start, onChange, t, num, lang, calm } from "./shared/ui.js";
import { others } from "./shared/others.js";
import { words } from "./words.js";

start(words); others();

let data, outline;
try { [data, outline] = await Promise.all(["rules", "outline"].map(async (n) => (await fetch(`data/${n}.json`)).json())); }
catch (e) { $("#oops").hidden = false; $("#oops").textContent = t("failed"); throw e; }

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const asked = new URLSearchParams(location.search).get("topic");
let topic = data.topics.find((x) => x.id === asked) || data.topics[0];

/** A date of the dataset in words: a full day, or a year where only the year is known. */
const day = (d) => d.length < 10 ? `<span class="num">${esc(d)}</span>`
  : new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(d + "T00:00:00Z"));

// ---- the emirates as small shapes: one outline each, drawn once and reused
const [fx, fy, fw, fh] = outline.frame, [nx, ny, nw, nh] = outline.north;
document.body.insertAdjacentHTML("beforeend", `<svg class="shapes" width="0" height="0" aria-hidden="true" focusable="false"><defs>
  ${data.emirates.map((e) => `<path id="shape-${e.id}" d="${outline.shapes[e.id].d}"/>`).join("")}
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="hatch-back" width="7" height="7"/><path class="hatch-line" d="M0 0V7"/></pattern></defs></svg>`);
const all = data.emirates.map((e) => `<use href="#shape-${e.id}"/>`).join("");
/** A small map with one emirate picked out: the northern emirates close up, or the whole country for Abu Dhabi, which is most of it. */
const mini = (id) => { const whole = outline.shapes[id].c[0] < nx; return `<svg class="mini${whole ? " whole" : ""}" viewBox="${whole ? [fx, fy, fw, fh].join(" ") : [nx, ny, nw, nh].join(" ")}" aria-hidden="true" focusable="false"><g class="land">${all}</g><use class="on" href="#shape-${id}"/></svg>`; };
$("#atlas").innerHTML = `<svg viewBox="${nx} ${ny} ${nw} ${nh}" focusable="false">${data.emirates.map((e) => `<use href="#shape-${e.id}" data-e="${e.id}"/>`).join("")}</svg>
  <figcaption><span><i class="k"></i><b data-k="legendFound"></b></span><span><i class="k gap"></i><b data-k="legendGap"></b></span></figcaption>`;
$("#mapcredit").textContent = outline.credit;

// ---- one cell: the rule in a sentence, since when, where it is written, when it was read
const links = (c) => !c.src ? "" : `<h4>${t("sources")}</h4><ul>${c.src.map((id) => { const s = data.sources[id]; return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener" lang="en" dir="ltr" title="${esc(s.publisher)}: ${esc(s.title)}">${esc(s.short)}</a></li>`; }).join("")}</ul>`;
const law = (c) => !c.law ? "" : `<p class="law" lang="en" dir="ltr">${esc(c.law)}${c.article ? `<span>${esc(c.article)}</span>` : ""}</p>`;
const span = (b) => b.from && b.to ? t("fromTo", { a: day(b.from), b: day(b.to) }) : b.to ? t("until", { d: day(b.to) }) : b.from ? t("fromOnly", { d: day(b.from) }) : "";
function more(c) {
  const before = (c.before || []).map((b) => `<div class="before"><h4>${t("beforeTitle")}</h4><p class="span">${span(b)}</p><p>${esc(b[lang])}</p>${law(b)}<div class="src">${links(b)}</div></div>`).join("");
  if (!c.law && !before) return `<div class="more"></div>`;
  return `<details class="more"><summary>${[c.law && t("lawTitle"), before && t("beforeTitle")].filter(Boolean).join(" · ")}</summary>${law(c)}${before}</details>`;
}
const body = (c) => `
  <p class="when${c.status === "gap" ? " gap" : ""}"><i></i>${c.status === "gap" ? t("gapTag") : c.from ? t("since", { d: day(c.from) }) : t("whenRead")}</p>
  <p class="rule">${esc(c[lang])}</p>
  <div class="src">${links(c)}</div>
  ${more(c)}
  <p class="read">${t("read", { d: day(c.checked) })}</p>`;

function drawTopics() {
  $("#topics").innerHTML = data.topics.map((x) => `<button type="button" role="radio" aria-checked="${x === topic}" tabindex="${x === topic ? 0 : -1}" data-id="${x.id}">${esc(x[lang])}</button>`).join("");
}
function draw() {
  $("#q").textContent = lang === "ar" ? topic.ar : topic.q;        // the dataset words the question in English only; the Arabic page shows the topic's Arabic title
  $("#said").innerHTML = t("said", { q: esc(topic.said) });
  const row = data.emirates.map((e) => [e, data.cells[e.id][topic.id]]);
  $("#tally").innerHTML = t("tally", { n: num(row.filter(([, c]) => c.status === "current").length) });
  $("#grid").innerHTML = row.map(([e, c]) => `<article class="cell${c.status === "gap" ? " gap" : ""}" data-e="${e.id}" aria-labelledby="h-${e.id}"><header><h3 id="h-${e.id}">${esc(e[lang])}</h3>${mini(e.id)}</header>${body(c)}</article>`).join("");
  for (const u of $$("#atlas use")) u.classList.toggle("gap", data.cells[u.dataset.e][topic.id].status === "gap");
}
function drawFederal() {
  $("#fed").innerHTML = data.federal.map((c, i) => `<article class="cell" aria-labelledby="f-${i}"><header><h3 id="f-${i}">${esc(c["title_" + lang])}</h3></header>${body(c)}</article>`).join("");
  for (const b of $$("#atlas [data-k]")) b.textContent = t(b.dataset.k);
}

// ---- choosing a question: one tab stop, arrow keys move and choose, as in a group of radio buttons
function choose(x, focus) {
  topic = x; drawTopics(); draw();
  const b = $(`#topics [data-id="${x.id}"]`);
  if (focus) b.focus();
  b.scrollIntoView({ block: "nearest", inline: "center", behavior: calm ? "auto" : "smooth" });
}
$("#topics").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) choose(data.topics.find((x) => x.id === b.dataset.id), true); });
$("#topics").addEventListener("keydown", (e) => {
  const i = data.topics.indexOf(topic), n = data.topics.length, fwd = lang === "ar" ? "ArrowLeft" : "ArrowRight", back = lang === "ar" ? "ArrowRight" : "ArrowLeft";
  const to = e.key === fwd || e.key === "ArrowDown" ? (i + 1) % n : e.key === back || e.key === "ArrowUp" ? (i + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
  if (to < 0) return;
  e.preventDefault(); choose(data.topics[to], true);
});

// ---- the large map and the cards point at each other
const point = (id) => { for (const el of $$("#atlas use, #grid .cell")) el.classList.toggle("hot", !!id && el.dataset.e === id); };
for (const kind of ["pointerover", "focusin"]) $("#grid").addEventListener(kind, (e) => point(e.target.closest(".cell")?.dataset.e));
for (const kind of ["pointerleave", "focusout"]) $("#grid").addEventListener(kind, () => point(null));
$("#atlas").addEventListener("pointerover", (e) => point(e.target.dataset?.e));
$("#atlas").addEventListener("pointerleave", () => point(null));

let shown = lang;
onChange(() => { if (shown === lang) return; shown = lang; drawTopics(); draw(); drawFederal(); });
drawTopics(); draw(); drawFederal();
document.documentElement.dataset.ready = "1";
