import { $, $$, root, start, onChange, t, num, lang } from "./shared/ui.js";
import { others } from "./shared/others.js";
import { schedule, toFils, toCsv, toIcs, AmountError, ScheduleError } from "./vendor/index.js";
import { words } from "./words.js";

start(words); others();

// Every date, amount and word below comes from the library. This file only reads the form and draws the answer.
const chosen = { cheques: 4, weekend: "keep", rounding: "first", monthEnd: "clamp", hundred: "مائة" };
let plan = null;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const date = (iso, o = { day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn" : "en-GB", { timeZone: "UTC", ...o }).format(new Date(iso + "T00:00:00Z"));
const when = (iso) => `<time datetime="${iso}">${date(iso)}</time>`;
const aed = (amount) => t("aed", { v: `<span class="num">${amount}</span>` });
const days = (iso) => Date.parse(iso + "T00:00:00Z") / 864e5;

function options() {
  return {
    cheques: chosen.cheques, termMonths: Number($("#term").value), rounding: chosen.rounding, wholeDirhams: $("#whole").checked,
    monthEnd: chosen.monthEnd, weekend: chosen.weekend, weekendDays: $("#wdays").value.split(",").map(Number),
    deposit: $("#deposit").value.trim() || null, hundred: chosen.hundred, useAnd: $("#useand").checked,
  };
}

/** Asks the library for the schedule. Returns the key of a message when the form cannot be read. */
function work() {
  plan = null;
  try { toFils($("#rent").value); } catch (e) { if (e instanceof AmountError) return "badRent"; throw e; }
  if ($("#deposit").value.trim()) try { toFils($("#deposit").value); } catch (e) { if (e instanceof AmountError) return "badDeposit"; throw e; }
  try { plan = schedule($("#rent").value, $("#start").value, options()); }
  catch (e) {
    if (e instanceof AmountError) return "badRent";
    if (e instanceof ScheduleError) return /^start/.test(e.message) ? "badDate" : /^term/.test(e.message) ? "badTerm" : "bad";
    throw e;
  }
  return "";
}

function card(r, i) {
  const rent = r.kind === "rent";
  const title = rent ? t("chequeNo", { no: num(r.no), n: num(plan.cheques) }) : t("depositTitle");
  const line = (code, text) => `<div class="w"><p lang="${code}" dir="${code === "ar" ? "rtl" : "ltr"}">${esc(text)}</p><button type="button" class="copy" data-i="${i}" data-copy="${code}" aria-label="${t(code === "ar" ? "copyAr" : "copyEn")}">${t("copy")}</button></div>`;
  return `<li class="slip${rent ? "" : " dep"}">
    <div class="stub" aria-hidden="true">${rent ? `<b class="num">${r.no}</b><span class="num">/ ${plan.cheques}</span>` : "<b>+</b>"}</div>
    <div class="body">
      <h3>${title}</h3>
      <div class="top"><p class="date">${when(r.date)}<small>${lang === "ar" ? r.weekday_ar : r.weekday}</small></p><p class="amt">${aed(r.amount)}</p></div>
      ${line("en", r.words_en)}${line("ar", r.words_ar)}
      ${rent || r.moved_from ? `<p class="foot">${rent ? t("covers", { a: when(r.covers_from), b: when(r.covers_to) }) : ""}${r.moved_from ? ` <span class="moved">${t("moved", { d: when(r.moved_from) })}</span>` : ""}</p>` : ""}
    </div></li>`;
}

function draw() {
  const bad = work(), say = $("#say");
  say.hidden = !bad; say.textContent = bad ? t(bad) : "";
  for (const [id, keys] of [["rent", ["badRent"]], ["deposit", ["badDeposit"]], ["start", ["badDate"]], ["term", ["badTerm"]]]) $("#" + id).setAttribute("aria-invalid", keys.includes(bad));
  root.classList.toggle("empty", !plan);
  $$("#counts button").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.n === chosen.cheques));
  for (const seg of $$(".seg[data-key]")) for (const b of $$("button", seg)) b.setAttribute("aria-pressed", b.dataset.v === chosen[seg.dataset.key]);
  if (!plan) { $("#sum").innerHTML = `<p class="none">${t(bad)}</p>`; $("#rows").innerHTML = $("#span").innerHTML = ""; return; }

  // equal amounts side by side: "1 × 28,334.00, 2 × 28,333.00"
  const groups = [];
  for (const r of plan.rows) { const g = groups.find((x) => x.fils === r.amount_fils); if (g) g.n += 1; else groups.push({ fils: r.amount_fils, amount: r.amount, n: 1 }); }
  $("#sum").innerHTML = `<p class="parts">${groups.map((g) => `<span><b><span class="num">${g.n}</span> ×</b> ${aed(g.amount)}</span>`).join("")}</p>
    <p>${t("sumAdds", { rent: aed(plan.rent) })}${plan.deposit ? `. ${t("sumDeposit", { total: aed(plan.total) })}` : ""}</p>
    <p class="term">${t("sumTerm", { a: when(plan.start), b: when(plan.end) })}</p>
    ${plan.spacing === "days" ? `<p class="term">${t("byDays", { n: num(plan.cheques), m: num(plan.term_months) })}</p>` : ""}`;

  const a = days(plan.start), b = days(plan.end), place = (iso) => Math.min(100, Math.max(0, ((days(iso) - a) / (b - a || 1)) * 100)).toFixed(2);
  $("#span").setAttribute("aria-label", t("spanLabel"));
  $("#span").innerHTML = `<div class="rail">${plan.rows.map((r) => `<i style="inset-inline-start:${place(r.date)}%"><b class="num">${r.no}</b></i>`).join("")}</div>
    <div class="ends"><span>${date(plan.start, { day: "numeric", month: "short", year: "numeric" })}</span><span>${date(plan.end, { day: "numeric", month: "short", year: "numeric" })}</span></div>`;

  $("#rows").innerHTML = (plan.deposit ? [plan.deposit] : []).concat(plan.rows).map(card).join("");
}

// ---- the form
$("#counts").innerHTML = Array.from({ length: 12 }, (_, i) => `<button type="button" data-n="${i + 1}" aria-pressed="false">${i + 1}</button>`).join("");
$("#counts").onclick = (e) => { const b = e.target.closest("button"); if (b) { chosen.cheques = +b.dataset.n; draw(); } };
for (const seg of $$(".seg[data-key]")) seg.onclick = (e) => { const b = e.target.closest("button"); if (b) { chosen[seg.dataset.key] = b.dataset.v; draw(); } };
for (const el of $$("#form input, #form select")) el.addEventListener(el.matches("select,[type=checkbox]") ? "change" : "input", draw);
$("#form").onsubmit = (e) => e.preventDefault();

// the first day of next month, a plain example to start from
const today = new Date(), next = new Date(today.getFullYear(), today.getMonth() + 1, 1);
$("#start").value = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`;

// ---- taking the answer away: copy, CSV, calendar
$("#rows").onclick = async (e) => {
  const b = e.target.closest(".copy"); if (!b || !plan) return;
  const r = (plan.deposit ? [plan.deposit] : []).concat(plan.rows)[+b.dataset.i];
  try { await navigator.clipboard.writeText(b.dataset.copy === "ar" ? r.words_ar : r.words_en); }
  catch { getSelection().selectAllChildren(b.previousElementSibling); return; }      // no clipboard here: mark the words instead
  b.textContent = t("copied"); setTimeout(() => { b.textContent = t("copy"); }, 1400);
};
function save(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
$("#csv").onclick = () => plan && save("rent-cheques.csv", toCsv(plan), "text/csv;charset=utf-8");
$("#ics").onclick = () => plan && save("rent-cheques.ics", toIcs(plan, new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"), "text/calendar;charset=utf-8");

onChange(draw);
draw();
root.dataset.ready = "1";
