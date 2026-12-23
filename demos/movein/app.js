import { $, $$, start, onChange, t, num, lang } from "./shared/ui.js";
import { others } from "./shared/others.js";
import { words } from "./words.js";
// The calculator is the published library of dubai-move-in-costs, copied unchanged into vendor/. Every amount on the page is its output.
import { moveInCosts, record, r2, SOURCES, TIMELINE, EXTRAS } from "./vendor/index.js";

start(words); others();

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const en = (s, tag = "p", cls = "") => `<${tag}${cls ? ` class="${cls}"` : ""} lang="en" dir="ltr">${esc(s)}</${tag}>`;        // the records explain themselves in English only
const fils = (v) => t("aed", { v: num(v, 2) });                                        // a line of the bill, always to the fils
const plain = (v) => t("aed", { v: Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) });        // the same for a screen reader's label
const money = (v) => t("aed", { v: num(v, Number.isInteger(v) ? 0 : 2) });             // an amount inside a sentence
/** A date of the records in words: a full day, or as written where it is only a year or a note. */
const day = (d) => !/^\d{4}-\d\d-\d\d$/.test(d) ? `<span class="num">${esc(d)}</span>`
  : new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(d + "T00:00:00Z"));

// ---- the choices that are buttons, and the fields the library takes
const state = { home: "flat", furn: "0", cheques: "4", broker: "1", ejari: "online", meter: "small" };
$("#com").value = r2(record("agency.commission").value * 100);        // the record's own figure, as a start
$("#extras").insertAdjacentHTML("afterbegin", Object.keys(EXTRAS).map((k) => `<div class="field"><label for="x-${k}" data-x="${k}"></label><input id="x-${k}" type="number" inputmode="decimal" min="0" step="50" placeholder="0" autocomplete="off"></div>`).join(""));
const nameExtras = () => { for (const l of $$("[data-x]")) l.textContent = EXTRAS[l.dataset.x][lang === "ar" ? 3 : 2]; };

/** What is asked of the library: the same call its own page makes. */
function asked() {
  const extras = {};
  for (const k of Object.keys(EXTRAS)) { const v = +$("#x-" + k).value; if (v > 0) extras[k] = v; }
  const dep = $("#dep").value === "" ? null : Math.max(0, +$("#dep").value) / 100;
  return { annual_rent: +$("#rent").value, home: state.home, furnished: state.furn === "1", cheques: +state.cheques, broker: state.broker === "1",
    commission_rate: Math.max(0, +$("#com").value) / 100, deposit_rate: dep, ejari: state.ejari, meter: state.meter, extras, renewal_increase_pct: +$("#inc").value || 0 };
}

// ---- one line of the bill: what it is, who is paid, whether it comes back, and behind it the working and the sources
const PAID = { "rent.first_cheque": "pLandlord", "deposit.security": "pLandlord", "agency.commission": "pBroker", "ejari.registration": "pDld",
  "dewa.security_deposit": "pDewa", "dewa.activation": "pDewa", "cooling.account": "pCooling", "gas.account": "pGas", "internet.setup": "pTelecom", "building.move_in_permit": "pBuilding" };
const BASIS = { custom: "bCustom", official_fee: "bOfficial", company_price: "bCompany", building_rule: "bBuilding", contract: "bContract" };
const TAG = { rent: "tagRent", returned: "tagBack", spent: "tagGone" };
const NAME = { rent: "rentPaid", returned: "back", spent: "gone" };

function sources(rec) {
  if (!rec.sources.length) return "";
  return `<h4>${t("sources")}</h4><ul class="src">${rec.sources.map(({ id, where }) => {
    const s = SOURCES[id];
    const name = s.kind === "primary" ? `<span lang="en" dir="ltr">${esc(s.title)}</span>` : t("press", { d: day(s.doc_date) });        // the press pages back the customs only
    return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${name}</a>${s.kind === "primary" ? en(s.publisher, "span", "pub") : ""}${en(where, "span", "where")}</li>`;
  }).join("")}</ul><p class="read">${t("read", { d: day(rec.checked) })}</p>`;
}
function line(it) {
  const rec = record(it.id), who = PAID[it.id];
  const back = rec.return_how ? `<h4>${t("howBack")}</h4>${en(rec.return_how)}<h4>${t("whenBack")}</h4>${en(rec.return_when)}`
    : rec.returned.length > 3 ? `<h4>${t("doesBack")}</h4>${en(rec.returned)}` : "";
  return `<details class="line ${it.bucket}" name="line" data-id="${it.id} ${it.bucket}">
    <summary><span class="what"><b>${esc(lang === "ar" ? it.label_ar : it.label)}</b><small>${who ? t("paidTo", { who: t(who) }) + " · " : ""}${t(BASIS[it.basis])}</small></span>
      <span class="amt"><b>${fils(it.amount)}</b><small><i></i>${t(TAG[it.bucket])}</small></span></summary>
    <div class="why"><h4>${t("howWorked")}</h4>${en(rec.formula)}${back}${sources(rec)}</div>
  </details>`;
}

const upTo = TIMELINE.steps.findIndex((s) => s.id === "keys");        // the bill ends on the day of the keys
function bill(r) {
  const steps = TIMELINE.steps.slice(0, upTo + 1).map((s) => {
    const lines = r.items.filter((it) => it.step === s.id);
    return `<section class="step${lines.length ? "" : " bare"}"><header><b>${esc(lang === "ar" ? s.day_ar : s.day)}</b><p>${esc(lang === "ar" ? s.ar : s.en)}</p></header>${lines.map(line).join("")}</section>`;
  }).join("");
  return `${steps}<p class="sum"><span>${t("before")}</span><b>${fils(r.before_keys.total)}</b></p>`;
}

// ---- after the keys: the monthly fee, the two years on top of rent, and leaving
const links = (...ids) => `<ul class="src">${[...new Set(ids.flatMap((id) => record(id).sources.map((s) => s.id)))].map((id) =>
  `<li><a href="${esc(SOURCES[id].url)}" target="_blank" rel="noopener"><span lang="en" dir="ltr">${esc(SOURCES[id].title)}</span></a></li>`).join("")}</ul>`;
const title = (id) => esc(record(id)[lang === "ar" ? "title_ar" : "title"]);
const part = (label, v) => `<li><span>${label}</span><b>${fils(v)}</b></li>`;
function after(r) {
  const one = r.year_one, two = r.year_two, out = r.move_out;
  return `
  <div class="fact"><h3>${t("y1")}</h3><p class="fig">${fils(one.extra_over_rent)}</p><p class="of">${num(one.extra_pct_of_rent, 2)}% ${t("ofrent")}</p>
    <ul class="parts">${part(t("gone"), one.fees_before_keys)}${part(title("dm.housing_fee"), one.housing_fee)}</ul></div>
  <div class="fact"><h3>${t("y2")}</h3><p class="fig">${fils(two.extra_over_rent)}</p><p class="of">${num(two.extra_pct_of_rent, 2)}% ${t("ofrent")}</p>
    <ul class="parts">${part(title("ejari.renewal"), two.ejari)}${two.commission ? part(title("agency.commission"), two.commission) : ""}${part(title("dm.housing_fee"), two.housing_fee)}</ul>
    <p class="say">${t("hf", { x: money(r.housing_fee_monthly) })}</p></div>
  <div class="fact"><h3>${t("mo")}</h3>
    <p class="say">${t("moline", { f: money(out.dewa_move_out_fee), b: money(out.back_if_nothing_deducted) })}</p>
    <p class="say">${t("rdc", { x: money(out.rdc_fee_to_claim_security_deposit) })}</p></div>
  <div class="fact srcs"><h3>${t("sources")}</h3>${links("dm.housing_fee", "ejari.renewal", "dewa.move_out_fee", "rdc.money_claim_fee")}</div>`;
}

// ---- drawing
function draw() {
  let r;
  try { r = moveInCosts(asked()); } catch (e) { r = null; }
  $(".cols").classList.toggle("empty", !r);
  if (!r) { $("#total").innerHTML = `<span class="need">${t("needRent")}</span>`; $("#docktotal").innerHTML = ""; return; }
  const b = r.before_keys, kinds = ["rent", "returned", "spent"];
  $("#dep").placeholder = r2(r.inputs.deposit_rate * 100);                // the deposit the library applies when the field is left empty
  $("#total").innerHTML = fils(b.total);
  $("#total").dataset.v = b.total;
  $("#docktotal").innerHTML = fils(b.total);
  const bar = kinds.filter((k) => b[k] > 0).map((k) => `<i class="${k}" style="flex-grow:${b[k]}"></i>`).join("");
  $("#split").innerHTML = bar; $("#dockbar").innerHTML = bar;
  $("#split").setAttribute("aria-label", kinds.map((k) => `${t(NAME[k])} ${plain(b[k])}`).join(lang === "ar" ? "، " : ", "));
  $("#legend").innerHTML = kinds.map((k) => `<li class="${k}"><i></i><span>${t(NAME[k])}</span><b>${fils(b[k])}</b></li>`).join("");
  const was = $("#receipt details[open]")?.dataset.id;                    // the line that was open stays open
  $("#receipt").innerHTML = bill(r);
  if (was) $(`#receipt details[data-id="${was}"]`)?.setAttribute("open", "");
  $("#after").innerHTML = after(r);
}

// one choice in each group of buttons
$("#f").addEventListener("click", (e) => {
  const b = e.target.closest(".seg button"); if (!b) return;
  for (const x of $$("button", b.parentNode)) x.setAttribute("aria-pressed", x === b);
  state[b.parentNode.dataset.k] = b.dataset.v; draw();
});
$("#f").addEventListener("input", draw);
$("#f").addEventListener("submit", (e) => e.preventDefault());

// on a phone the total follows the reader once the large figure has scrolled away
new IntersectionObserver(([e]) => $("#dock").classList.toggle("on", !e.isIntersecting)).observe($("#total"));

onChange(() => { nameExtras(); draw(); });
nameExtras(); draw();
document.documentElement.dataset.ready = "1";
