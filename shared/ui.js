// Language, theme and the about sheet. Nothing is stored: no cookies, no local storage, no analytics.
const ask = new URLSearchParams(location.search);
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const root = document.documentElement;
if (window !== window.parent && location.hostname.endsWith(".hf.space")) root.dataset.hf = "";        // makes room for the buttons Hugging Face lays over the page

const heard = [];
/** Runs on every change of language or theme. */
export const onChange = (fn) => heard.push(fn);
const tell = () => heard.forEach((fn) => fn());

let words = { en: {}, ar: {} };
export let lang = "en";
/** Text for a key in the current language; {x} takes values from the second argument. */
export const t = (key, vars = {}) => (words[lang][key] ?? words.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
export const isDark = () => root.dataset.theme === "dark";
export const css = (name) => getComputedStyle(root).getPropertyValue(name).trim();
/** A number with Western digits, kept left to right inside Arabic text. */
export const num = (v, d = 0) => `<span class="num">${Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−")}</span>`;

function setLang(to) {
  lang = to;
  root.lang = to;
  root.dir = to === "ar" ? "rtl" : "ltr";
  for (const el of $$("[data-t]")) el.innerHTML = t(el.dataset.t);
  for (const el of $$("[data-label]")) { el.setAttribute("aria-label", t(el.dataset.label)); if (el.matches("button")) el.title = t(el.dataset.label); }
  document.title = t("title");
  const b = $("#lang");
  b.textContent = to === "ar" ? "English" : "العربية";
  b.lang = to === "ar" ? "en" : "ar";
}

function setTheme(to) {
  root.dataset.theme = to;
  $("#theme svg").innerHTML = to === "dark"
    ? '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>'
    : '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/>';
}

/** Wire the top bar. `dict` holds the page's own words, {en, ar}. */
export function start(dict) {
  words = dict;
  const night = matchMedia("(prefers-color-scheme: dark)");
  const asked = ask.get("theme") || ask.get("__theme");        // Hugging Face passes __theme
  let chosen = asked === "dark" || asked === "light";
  setTheme(chosen ? asked : night.matches ? "dark" : "light");
  setLang(ask.get("lang") === "ar" ? "ar" : "en");
  night.addEventListener("change", (e) => { if (!chosen) { setTheme(e.matches ? "dark" : "light"); tell(); } });
  $("#theme").onclick = () => { chosen = true; setTheme(isDark() ? "light" : "dark"); tell(); };
  $("#lang").onclick = () => { setLang(lang === "ar" ? "en" : "ar"); tell(); };
  const sheet = $("#about");
  $("#info").onclick = () => { sheet.showModal(); sheet.scrollTop = 0; };
  $(".close", sheet).onclick = () => sheet.close();
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
}

export const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 4.6v14.8c0 .8.9 1.3 1.6.8l11-7.4c.6-.4.6-1.2 0-1.6l-11-7.4c-.7-.5-1.6 0-1.6.8z"/></svg>';
export const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="4" width="4.6" height="16" rx="1.3"/><rect x="13.9" y="4" width="4.6" height="16" rx="1.3"/></svg>';
