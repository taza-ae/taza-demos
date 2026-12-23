// UAE dirham amounts in English and Arabic words.
// Amounts are whole fils (1 dirham = 100 fils), never floats.
// The Python twin is python/rent_cheques/words.py; both must give identical
// output for every case in tests/amounts.json.

export const MAX_FILS = 99999999999999; // 999,999,999,999.99 dirhams

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export class AmountError extends Error {
  constructor(message) {
    super(message);
    this.name = "AmountError";
  }
}

// ---------------------------------------------------------------------------
// Reading amounts
// ---------------------------------------------------------------------------

function normaliseDigits(text) {
  let out = "";
  for (const ch of text) {
    let i = ARABIC_DIGITS.indexOf(ch);
    if (i < 0) i = PERSIAN_DIGITS.indexOf(ch);
    if (i >= 0) out += String(i);
    else if (ch === "٫") out += ".";
    else if (ch === "٬") out += ",";
    else out += ch;
  }
  return out;
}

const PREFIXES = ["AED", "aed", "Dhs", "DHS", "dhs", "Dh", "dh", "د.إ", "درهم"];

/**
 * Read an amount in dirhams and return whole fils.
 * Accepts a whole number of dirhams, or a string such as "120000",
 * "120,000.50", "AED 1,500", "١٢٠٠٠٠". Numbers with a fraction are refused:
 * pass a string instead.
 */
export function toFils(amount) {
  if (typeof amount === "bigint") amount = Number(amount);
  if (typeof amount === "number") {
    if (!Number.isInteger(amount)) {
      throw new AmountError("pass the amount as a string, e.g. '1500.50', not a fraction");
    }
    if (amount < 0) throw new AmountError("amount must not be negative");
    const fils = amount * 100;
    if (fils > MAX_FILS) throw new AmountError("amount is above 999,999,999,999.99");
    return fils;
  }
  if (typeof amount !== "string") throw new AmountError("amount must be a number or a string");
  let text = normaliseDigits(amount).trim();
  for (const p of PREFIXES) {
    if (text.startsWith(p)) text = text.slice(p.length).trim();
    if (text.endsWith(p)) text = text.slice(0, text.length - p.length).trim();
  }
  text = text.replace(/[   ]/g, "");
  if (!text) throw new AmountError("empty amount");
  const dot = text.indexOf(".");
  let whole = dot < 0 ? text : text.slice(0, dot);
  let frac = dot < 0 ? null : text.slice(dot + 1);
  if (whole.includes(",")) {
    const groups = whole.split(",");
    if (!(groups[0].length >= 1 && groups[0].length <= 3) || groups.slice(1).some((g) => g.length !== 3)) {
      throw new AmountError("thousands separators are misplaced: " + JSON.stringify(amount));
    }
    whole = groups.join("");
  }
  if (!/^[0-9]+$/.test(whole)) throw new AmountError("not an amount: " + JSON.stringify(amount));
  if (frac !== null) {
    if (!/^[0-9]{1,2}$/.test(frac)) throw new AmountError("fils must be one or two digits: " + JSON.stringify(amount));
    frac = (frac + "0").slice(0, 2);
  } else {
    frac = "00";
  }
  if (whole.replace(/^0+/, "").length > 12) throw new AmountError("amount is above 999,999,999,999.99");
  const fils = Number(whole) * 100 + Number(frac);
  if (fils > MAX_FILS) throw new AmountError("amount is above 999,999,999,999.99");
  return fils;
}

function checkFils(fils) {
  if (!Number.isInteger(fils)) throw new AmountError("fils must be an integer");
  if (fils < 0 || fils > MAX_FILS) throw new AmountError("fils out of range");
}

function checkInt(n) {
  if (!Number.isInteger(n)) throw new AmountError("number must be an integer");
  if (n < 0 || n > 999999999999) throw new AmountError("number must be between 0 and 999,999,999,999");
}

function groupThousands(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** 12500050 -> "125,000.50" */
export function formatAed(fils) {
  checkFils(fils);
  const f = fils % 100;
  return groupThousands((fils - f) / 100) + "." + String(f).padStart(2, "0");
}

// ---------------------------------------------------------------------------
// English
// ---------------------------------------------------------------------------

const EN_ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
  "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_SCALES = [[1000000000, "billion"], [1000000, "million"], [1000, "thousand"]];

function enBelow100(n) {
  if (n < 20) return EN_ONES[n];
  const ones = n % 10;
  return EN_TENS[(n - ones) / 10] + (ones ? "-" + EN_ONES[ones] : "");
}

function enBelow1000(n, useAnd) {
  const rest = n % 100;
  const hundreds = (n - rest) / 100;
  const parts = [];
  if (hundreds) parts.push(EN_ONES[hundreds] + " hundred");
  if (rest) {
    if (hundreds && useAnd) parts.push("and");
    parts.push(enBelow100(rest));
  }
  return parts.join(" ");
}

/**
 * Whole number in English words, British style by default.
 * numberEn(1501) -> "one thousand five hundred and one"
 */
export function numberEn(n, { useAnd = true } = {}) {
  checkInt(n);
  if (n === 0) return "zero";
  const parts = [];
  let rest = n;
  for (const [size, name] of EN_SCALES) {
    const count = Math.floor(rest / size);
    rest -= count * size;
    if (count) parts.push(enBelow1000(count, useAnd) + " " + name);
  }
  if (rest) {
    if (parts.length && rest < 100 && useAnd) parts.push("and");
    parts.push(enBelow1000(rest, useAnd));
  }
  return parts.join(" ");
}

function title(text) {
  return text.split(" ").map((word) => (word === "and" ? word
    : word.split("-").map((w) => w.slice(0, 1).toUpperCase() + w.slice(1)).join("-"))).join(" ");
}

/**
 * Amount in English words for a cheque.
 * wordsEn(150050) -> "One thousand five hundred dirhams and fifty fils only"
 * case: "sentence", "title" or "upper".
 */
export function wordsEn(fils, { useAnd = true, case: textCase = "sentence", only = true } = {}) {
  checkFils(fils);
  const f = fils % 100;
  const dirhams = (fils - f) / 100;
  const parts = [];
  if (dirhams || !f) parts.push(numberEn(dirhams, { useAnd }) + (dirhams === 1 ? " dirham" : " dirhams"));
  if (f) {
    if (parts.length) parts.push("and");
    parts.push(numberEn(f, { useAnd }) + " fils");
  }
  if (only) parts.push("only");
  const text = parts.join(" ");
  if (textCase === "sentence") return text.slice(0, 1).toUpperCase() + text.slice(1);
  if (textCase === "title") return title(text);
  if (textCase === "upper") return text.toUpperCase();
  throw new AmountError("case must be 'sentence', 'title' or 'upper'");
}

// ---------------------------------------------------------------------------
// Arabic
// ---------------------------------------------------------------------------
// All words are in the nominative (raf'), as written after "فقط" on a cheque.
// The counted nouns (درهم، فلس، ألف، مليون، مليار) are all masculine.

const AR_UNITS = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"];
const AR_TEENS_FIRST = ["", "أحد", "اثنا", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
const AR_TENS = ["", "عشرة", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const AR_HUNDREDS = {
  "مائة": ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"],
  "مئة": ["", "مئة", "مئتان", "ثلاثمئة", "أربعمئة", "خمسمئة", "ستمئة", "سبعمئة", "ثمانمئة", "تسعمئة"],
};

export const NOUNS = {
  dirham: { sing: "درهم", dual: "درهمان", plural: "دراهم", acc: "درهماً" },
  fils: { sing: "فلس", dual: "فلسان", plural: "فلوس", acc: "فلساً" },
  thousand: { sing: "ألف", dual: "ألفان", construct: "ألفا", plural: "آلاف", acc: "ألفاً" },
  million: { sing: "مليون", dual: "مليونان", construct: "مليونا", plural: "ملايين", acc: "مليوناً" },
  billion: { sing: "مليار", dual: "ملياران", construct: "مليارا", plural: "مليارات", acc: "ملياراً" },
};

const AR_SCALES = [[1000000000, "billion"], [1000000, "million"], [1000, "thousand"]];

function arBelow100(n) {
  if (n <= 10) return AR_UNITS[n];
  if (n < 20) return AR_TEENS_FIRST[n - 10] + " عشر";
  const ones = n % 10;
  const tens = (n - ones) / 10;
  return ones ? AR_UNITS[ones] + " و" + AR_TENS[tens] : AR_TENS[tens];
}

function arBelow1000(n, hundred, construct) {
  const rest = n % 100;
  const hundreds = (n - rest) / 100;
  const parts = [];
  if (hundreds) {
    let word = AR_HUNDREDS[hundred][hundreds];
    if (hundreds === 2 && construct && !rest) word = word.slice(0, -1); // مائتان -> مائتا
    parts.push(word);
  }
  if (rest) parts.push(arBelow100(rest));
  return parts.join(" و");
}

function arCounted(count, noun, hundred, followed) {
  const forms = NOUNS[noun];
  if (count === 1) return forms.sing;
  if (count === 2) return followed ? forms.construct : forms.dual;
  const rest = count % 100;
  const number = arBelow1000(count, hundred, rest === 0);
  if (rest === 0) return number + " " + forms.sing;
  if (rest <= 2) {
    const head = arBelow1000(count - rest, hundred, true) + " " + forms.sing;
    const tail = rest === 1 ? forms.sing : (followed ? forms.construct : forms.dual);
    return head + " و" + tail;
  }
  if (rest <= 10) return number + " " + forms.plural;
  return number + " " + (followed ? forms.sing : forms.acc);
}

function checkHundred(hundred) {
  if (!Object.prototype.hasOwnProperty.call(AR_HUNDREDS, hundred)) {
    throw new AmountError("hundred must be 'مائة' or 'مئة'");
  }
}

/**
 * Whole number in Arabic words, nominative, masculine counting form.
 * numberAr(2000) -> "ألفان"; numberAr(1500) -> "ألف وخمسمائة"
 */
export function numberAr(n, { hundred = "مائة" } = {}) {
  checkInt(n);
  checkHundred(hundred);
  if (n === 0) return "صفر";
  const parts = [];
  let rest = n;
  for (const [size, name] of AR_SCALES) {
    const count = Math.floor(rest / size);
    rest -= count * size;
    if (count) parts.push(arCounted(count, name, hundred, false));
  }
  if (rest) parts.push(arBelow1000(rest, hundred, false));
  return parts.join(" و");
}

function arAmount(n, noun, hundred) {
  const forms = NOUNS[noun];
  if (n === 1) return forms.sing + " واحد";
  if (n === 2) return forms.dual;
  const rest = n % 100;
  if (rest === 0) {
    const groups = [];
    let r = n;
    for (const [size, name] of AR_SCALES) {
      const count = Math.floor(r / size);
      r -= count * size;
      if (count) groups.push([count, name]);
    }
    const words = groups.map(([count, name], i) =>
      arCounted(count, name, hundred, i === groups.length - 1 && r === 0));
    if (r) words.push(arBelow1000(r, hundred, true));
    return words.join(" و") + " " + forms.sing;
  }
  if (rest <= 2) {
    return arAmount(n - rest, noun, hundred) + " و" + (rest === 1 ? forms.sing : forms.dual);
  }
  const number = numberAr(n, { hundred });
  return number + " " + (rest <= 10 ? forms.plural : forms.acc);
}

/**
 * Amount in Arabic words for a cheque.
 * wordsAr(150050) -> "فقط ألف وخمسمائة درهم وخمسون فلساً لا غير"
 */
export function wordsAr(fils, { hundred = "مائة", only = true } = {}) {
  checkFils(fils);
  checkHundred(hundred);
  const f = fils % 100;
  const dirhams = (fils - f) / 100;
  const parts = [];
  if (dirhams) parts.push(arAmount(dirhams, "dirham", hundred));
  if (f) parts.push(arAmount(f, "fils", hundred));
  let text = parts.length ? parts.join(" و") : "صفر درهم";
  if (only) text = "فقط " + text + " لا غير";
  return text;
}
