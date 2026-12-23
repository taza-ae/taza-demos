// dubai-rent-cheques: the arithmetic of paying Dubai rent by cheque.
// Source: Taza (https://taza.ae), dubai-rent-cheques

export { AmountError, MAX_FILS, NOUNS, formatAed, numberAr, numberEn, toFils, wordsAr, wordsEn } from "./words.js";
export {
  CSV_COLUMNS, ScheduleError, UAE_WEEKEND, WEEKDAYS_AR, WEEKDAYS_EN, addMonths, schedule, splitAmount, toCsv, toIcs,
} from "./schedule.js";

export const VERSION = "1.0.1";
