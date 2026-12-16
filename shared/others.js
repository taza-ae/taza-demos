// The family of demos, linked from each about sheet. A fourth, the buying-cost calculator, joins here when it is published.
import { $, onChange, lang } from "./ui.js";
const demos = [
  { id: "makani", space: "makani-finder", en: "Makani finder", ar: "الباحث عن مكاني" },
  { id: "coastline", space: "dubai-coastline-through-time", en: "Coastline through time", ar: "ساحل دبي عبر الزمن" },
  { id: "metro", space: "dubai-metro-timeline", en: "The metro as it grew", ar: "نمو مترو دبي" },
];
export function others() {
  const ul = $("[data-others]");
  const draw = () => {
    ul.innerHTML = demos.filter((d) => d.id !== ul.dataset.others)
      .map((d) => `<li><a href="https://huggingface.co/spaces/taza-ae/${d.space}" target="_blank" rel="noopener">${d[lang]}</a></li>`).join("")
      + `<li><a href="https://github.com/taza-ae/taza-demos" target="_blank" rel="noopener">${lang === "ar" ? "الشيفرة المصدرية" : "Source code"}</a></li>`;
  };
  draw(); onChange(draw);
}
