// Rent cheque schedule: dates, amounts that add up exactly, CSV and calendar.
// The Python twin is python/rent_cheques/schedule.py; both must give identical
// output for every case in tests/schedules.json.
// Dates are plain calendar days (no time zones): "YYYY-MM-DD" strings.

import { AmountError, formatAed, toFils, wordsAr, wordsEn } from "./words.js";

export const WEEKDAYS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const WEEKDAYS_AR = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"];

/** Saturday and Sunday: the UAE federal weekend since 1 January 2022. */
export const UAE_WEEKEND = [6, 7];

export class ScheduleError extends Error {
  constructor(message) {
    super(message);
    this.name = "ScheduleError";
  }
}

// ----- calendar days as integers (days since 1970-01-01), proleptic Gregorian

function daysFromCivil(y, m, d) {
  y -= m <= 2 ? 1 : 0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function civilFromDays(z) {
  z += 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp + (mp < 10 ? 3 : -9);
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d];
}

function isLeap(y) {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

function lastDay(y, m) {
  return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

function iso(y, m, d) {
  return String(y).padStart(4, "0") + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
}

function isoFromDays(z) {
  return iso(...civilFromDays(z));
}

// ISO weekday, Monday = 1 ... Sunday = 7; 1970-01-01 was a Thursday.
function isoWeekday(z) {
  return ((((z + 3) % 7) + 7) % 7) + 1;
}

function parseDate(value, name) {
  if (value instanceof Date) {
    throw new ScheduleError(name + " must be a YYYY-MM-DD string (a Date has a time zone)");
  }
  if (typeof value !== "string") throw new ScheduleError(name + " must be a YYYY-MM-DD string");
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) throw new ScheduleError(name + " must be YYYY-MM-DD, got " + JSON.stringify(value));
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > lastDay(y, mo)) {
    throw new ScheduleError(name + " must be YYYY-MM-DD, got " + JSON.stringify(value));
  }
  if (y < 1900 || y > 2198) throw new ScheduleError(name + " must be between 1900 and 2198");
  return { y, m: mo, d };
}

/**
 * Add whole months to a "YYYY-MM-DD" date.
 * monthEnd "clamp": 31 January + 1 month = 28/29 February; + 2 months = 31 March.
 * monthEnd "keep": a start on the last day of a month gives the last day of every month.
 */
export function addMonths(start, months, monthEnd = "clamp") {
  const s = typeof start === "string" ? parseDate(start, "start") : start;
  return iso(...addMonthsParts(s, months, monthEnd));
}

function addMonthsParts(s, months, monthEnd) {
  if (monthEnd !== "clamp" && monthEnd !== "keep") throw new ScheduleError("monthEnd must be 'clamp' or 'keep'");
  const index = s.y * 12 + (s.m - 1) + months;
  const y = Math.floor(index / 12);
  const m = index - y * 12 + 1;
  const last = lastDay(y, m);
  if (monthEnd === "keep" && s.d === lastDay(s.y, s.m)) return [y, m, last];
  return [y, m, Math.min(s.d, last)];
}

function shiftWeekend(z, weekend, weekendDays) {
  if (weekend === "keep") return z;
  const step = weekend === "next" ? 1 : -1;
  while (weekendDays.includes(isoWeekday(z))) z += step;
  return z;
}

/**
 * Split a total (fils) into `cheques` amounts that add up exactly. Every
 * cheque gets the same amount, in whole dirhams if wholeDirhams; the rest
 * (less than one dirham per cheque) goes on the first or last cheque.
 */
export function splitAmount(totalFils, cheques, rounding = "first", wholeDirhams = true) {
  if (rounding !== "first" && rounding !== "last") throw new ScheduleError("rounding must be 'first' or 'last'");
  const unit = wholeDirhams ? 100 : 1;
  const base = Math.floor(totalFils / (cheques * unit)) * unit;
  const rest = totalFils - base * cheques;
  const amounts = new Array(cheques).fill(base);
  amounts[rounding === "first" ? 0 : cheques - 1] += rest;
  return amounts;
}

function row(no, kind, due, date, fils, hundred, useAnd, coversFrom = null, coversTo = null) {
  const wd = isoWeekday(date);
  return {
    no,
    kind,
    date: isoFromDays(date),
    weekday: WEEKDAYS_EN[wd - 1],
    weekday_ar: WEEKDAYS_AR[wd - 1],
    moved_from: date !== due ? isoFromDays(due) : null,
    amount_fils: fils,
    amount: formatAed(fils),
    words_en: wordsEn(fils, { useAnd }),
    words_ar: wordsAr(fils, { hundred }),
    covers_from: coversFrom === null ? null : isoFromDays(coversFrom),
    covers_to: coversTo === null ? null : isoFromDays(coversTo),
  };
}

function isWhole(n, lo, hi) {
  return Number.isInteger(n) && n >= lo && n <= hi;
}

/**
 * Make a rent cheque schedule. Options mirror the Python keyword arguments:
 * schedule(rent, start, { cheques, termMonths, rounding, wholeDirhams, monthEnd,
 *   weekend, weekendDays, deposit, depositDate, hundred, useAnd })
 */
export function schedule(rent, start, {
  cheques = 4, termMonths = 12, rounding = "first", wholeDirhams = true, monthEnd = "clamp",
  weekend = "keep", weekendDays = UAE_WEEKEND, deposit = null, depositDate = null,
  hundred = "مائة", useAnd = true,
} = {}) {
  const total = toFils(rent);
  if (total <= 0) throw new AmountError("rent must be more than zero");
  const s = parseDate(start, "start");
  if (!isWhole(cheques, 1, 12)) throw new ScheduleError("cheques must be a whole number from 1 to 12");
  if (!isWhole(termMonths, 1, 24)) throw new ScheduleError("term_months must be a whole number from 1 to 24");
  if (!["keep", "next", "previous"].includes(weekend)) {
    throw new ScheduleError("weekend must be 'keep', 'next' or 'previous'");
  }
  const days = [...new Set(weekendDays)].sort((a, b) => a - b);
  if (days.some((d) => !isWhole(d, 1, 7))) throw new ScheduleError("weekend_days are ISO weekday numbers 1-7");
  if (days.length === 7) throw new ScheduleError("at least one day of the week must be a working day");
  if (total < cheques) throw new AmountError("rent is smaller than one fils per cheque");

  const startDay = daysFromCivil(s.y, s.m, s.d);
  const end = daysFromCivil(...addMonthsParts(s, termMonths, monthEnd));
  let spacing;
  const dues = [];
  if (termMonths % cheques === 0) {
    spacing = "months";
    for (let i = 0; i < cheques; i++) {
      dues.push(daysFromCivil(...addMonthsParts(s, (termMonths / cheques) * i, monthEnd)));
    }
  } else {
    spacing = "days";
    const span = end - startDay;
    for (let i = 0; i < cheques; i++) {
      dues.push(startDay + Math.floor((2 * i * span + cheques) / (2 * cheques)));
    }
  }
  const amounts = splitAmount(total, cheques, rounding, wholeDirhams);

  const rows = dues.map((due, i) => {
    const until = i + 1 < cheques ? dues[i + 1] : end;
    const date = shiftWeekend(due, weekend, days);
    return row(i + 1, "rent", due, date, amounts[i], hundred, useAnd, due, until - 1);
  });

  let depositRow = null;
  let depositFils = 0;
  if (deposit !== null && deposit !== undefined && deposit !== "" && deposit !== 0) {
    depositFils = toFils(deposit);
    if (depositFils) {
      const ds = depositDate ? parseDate(depositDate, "deposit_date") : s;
      const due = daysFromCivil(ds.y, ds.m, ds.d);
      depositRow = row(0, "deposit", due, shiftWeekend(due, weekend, days), depositFils, hundred, useAnd);
    }
  }

  if (rows.reduce((a, r) => a + r.amount_fils, 0) !== total) {
    throw new ScheduleError("internal error: cheques do not add up");
  }

  return {
    rent_fils: total,
    rent: formatAed(total),
    cheques,
    term_months: termMonths,
    start: iso(s.y, s.m, s.d),
    end: isoFromDays(end - 1),
    spacing,
    rounding,
    weekend,
    weekend_days: days,
    rows,
    deposit: depositRow,
    total_fils: total + depositFils,
    total: formatAed(total + depositFils),
  };
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const CSV_COLUMNS = ["no", "kind", "date", "weekday", "amount_aed", "words_en", "words_ar",
  "covers_from", "covers_to", "moved_from"];

function csvField(value) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/[,"\r\n]/.test(text)) text = '"' + text.replace(/"/g, '""') + '"';
  return text;
}

function plainAed(fils) {
  const f = fils % 100;
  return String((fils - f) / 100) + "." + String(f).padStart(2, "0");
}

/** The schedule as CSV text (deposit first). bom: start with a byte-order mark for spreadsheets. */
export function toCsv(result, { bom = true } = {}) {
  const rows = (result.deposit ? [result.deposit] : []).concat(result.rows);
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of rows) {
    const values = {
      no: r.no, kind: r.kind, date: r.date, weekday: r.weekday, amount_aed: plainAed(r.amount_fils),
      words_en: r.words_en, words_ar: r.words_ar, covers_from: r.covers_from, covers_to: r.covers_to,
      moved_from: r.moved_from,
    };
    lines.push(CSV_COLUMNS.map((c) => csvField(values[c])).join(","));
  }
  return (bom ? "\ufeff" : "") + lines.join("\r\n") + "\r\n";
}

function icsText(text) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function utf8Length(ch) {
  const c = ch.codePointAt(0);
  return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
}

// Fold a content line at 75 octets (RFC 5545 section 3.1).
function fold(line) {
  const out = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const n = utf8Length(ch);
    if (size + n > 75) {
      out.push(current);
      current = " ";
      size = 1;
    }
    current += ch;
    size += n;
  }
  out.push(current);
  return out.join("\r\n");
}

function compact(isoDate) {
  return isoDate.replace(/-/g, "");
}

/**
 * The schedule as an iCalendar file: one all-day event per cheque.
 * stamp: creation time for DTSTAMP, "YYYYMMDDTHHMMSSZ" (UTC), passed in so the
 * same schedule always gives the same file. reminderDays: alert this many days
 * before; 0 for none.
 */
export function toIcs(result, stamp, { reminderDays = 3, title = "Rent cheque" } = {}) {
  if (typeof stamp !== "string" || !/^\d{8}T\d{6}Z$/.test(stamp)) {
    throw new ScheduleError("stamp must look like 20270101T090000Z");
  }
  if (!isWhole(reminderDays, 0, 60)) throw new ScheduleError("reminder_days must be a whole number from 0 to 60");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Taza//dubai-rent-cheques//EN",
    "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  const rows = (result.deposit ? [result.deposit] : []).concat(result.rows);
  for (const r of rows) {
    const p = parseDate(r.date, "date");
    const day = daysFromCivil(p.y, p.m, p.d);
    let summary;
    let detail;
    if (r.kind === "deposit") {
      summary = "Security deposit: AED " + r.amount;
      detail = [r.words_en, r.words_ar];
    } else {
      summary = `${title} ${r.no} of ${result.cheques}: AED ${r.amount}`;
      detail = [r.words_en, r.words_ar, `Covers ${r.covers_from} to ${r.covers_to}`];
    }
    if (r.moved_from) detail.push(`Moved from ${r.moved_from} (weekend)`);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${r.date}-${r.kind}-${r.no}-${r.amount_fils}@dubai-rent-cheques`,
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + compact(r.date),
      "DTEND;VALUE=DATE:" + compact(isoFromDays(day + 1)),
      "SUMMARY:" + icsText(summary),
      "DESCRIPTION:" + icsText(detail.join("\n")),
      "TRANSP:TRANSPARENT",
    );
    if (reminderDays) {
      lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `TRIGGER:-P${reminderDays}D`,
        "DESCRIPTION:" + icsText(summary), "END:VALARM");
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
