// The family of demos, linked from each about sheet, with the buying-cost calculator that lives in its own repository.
import { $, onChange, lang } from "./ui.js";
const demos = [
  { id: "bill", space: "dubai-utility-bill", en: "Inside your utility bill", ar: "تفاصيل الفاتورة" },
  { id: "weather", space: "dubai-climate-clock", en: "Dubai, hour by hour", ar: "مناخ دبي" },
  { id: "owner", space: "dubai-ownership-costs", en: "The cost of owning a flat", ar: "تكلفة امتلاك شقة" },
  { id: "atlas", space: "dubai-satellite-atlas", en: "Dubai in three layers", ar: "دبي في ثلاث طبقات" },
  { id: "family", space: "dubai-school-fees-and-rent", en: "School fees and rent", ar: "الرسوم المدرسية والإيجار" },
  { id: "makani", space: "makani-finder", en: "Makani finder", ar: "الباحث عن مكاني" },
  { id: "coastline", space: "dubai-coastline-through-time", en: "Coastline through time", ar: "ساحل دبي عبر الزمن" },
  { id: "metro", space: "dubai-metro-timeline", en: "The metro as it grew", ar: "نمو مترو دبي" },
  { id: "sunlight", space: "dubai-sunlight-by-side", en: "Sun on each side of a home", ar: "الشمس على كل جهة من المنزل" },
  { id: "movein", space: "dubai-move-in-costs", en: "Costs before the keys", ar: "ما تدفعه قبل المفاتيح" },
  { id: "cheques", space: "dubai-rent-cheques", en: "Rent cheques", ar: "شيكات الإيجار" },
  { id: "emirates", space: "uae-emirates-property-rules", en: "Rules of the seven emirates", ar: "قواعد الإمارات السبع" },
];
export function others() {
  const ul = $("[data-others]");
  const draw = () => {
    ul.innerHTML = demos.filter((d) => d.id !== ul.dataset.others)
      .map((d) => `<li><a href="https://huggingface.co/spaces/taza-ae/${d.space}" target="_blank" rel="noopener">${d[lang]}</a></li>`).join("")
      + `<li><a href="https://taza-ae.github.io/buying-in-dubai-compared/" target="_blank" rel="noopener">${lang === "ar" ? "حاسبة تكاليف شراء منزل" : "Home buying costs"}</a></li>`
      + `<li><a href="https://github.com/taza-ae/taza-demos" target="_blank" rel="noopener">${lang === "ar" ? "الشيفرة المصدرية" : "Source code"}</a></li>`;
  };
  draw(); onChange(draw);
}
