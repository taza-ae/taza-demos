// Dubai move-in costs: what a tenant pays before getting the keys to a rented home in Dubai,
// what comes back, and when. Every figure comes from records/items.json, each with its source.
// Source: Taza (https://taza.ae), dubai-move-in-costs. Information, not legal or financial advice.
// Works in Node (ES module) and in the browser.
import DATA from './data.js';

export const VERSION = '1.0.1';
export const ITEMS = DATA.items;
export const TIMELINE = DATA.timeline;
export const SOURCES = DATA.sources;

export const EXTRAS = {
  cooling_deposit: ['cooling.account', true, 'District cooling deposit', 'تأمين التبريد المركزي'],
  cooling_connection: ['cooling.account', false, 'District cooling connection', 'رسوم توصيل التبريد المركزي'],
  gas_deposit: ['gas.account', true, 'Gas deposit', 'تأمين الغاز'],
  gas_connection: ['gas.account', false, 'Gas connection', 'رسوم توصيل الغاز'],
  internet_setup: ['internet.setup', false, 'Internet installation', 'تركيب الإنترنت'],
  permit_deposit: ['building.move_in_permit', true, 'Move-in permit deposit', 'تأمين تصريح الانتقال'],
  permit_fee: ['building.move_in_permit', false, 'Move-in permit fee', 'رسوم تصريح الانتقال'],
};

// Round to fils, half up (the same in the Python library).
export function r2(x) { return Math.floor(x * 100 + 0.5 + 1e-9) / 100; }

export function record(rid, on = null) {
  const c = ITEMS.filter((it) => it.id === rid);
  if (!c.length) throw new Error('unknown record ' + rid);
  if (on == null) { const live = c.filter((it) => it.effective_to == null); return live.length ? live[0] : c[c.length - 1]; }
  for (const it of c) {
    const s = (it.effective_from || '0000').slice(0, 10), e = it.effective_to || '9999';
    if (s <= on && on <= e) return it;
  }
  return c[0];
}

export function rdcClaimFee(amount, channel = 'online') {
  const v = record('rdc.money_claim_fee').value;
  let t = Math.min(v.max, Math.max(v.min, amount * v.rate)) + v.process_service + v.knowledge + v.innovation;
  if (channel === 'trustee_centre') t += v.trustee_centre_partner_fee * (1 + v.vat_on_partner_fee);
  return r2(t);
}

export function moveInCosts({
  annual_rent, home = 'flat', furnished = false, cheques = 4, broker = true, commission_rate = 0.05,
  deposit_rate = null, ejari = 'online', meter = 'small', extras = {}, renewal_increase_pct = 0,
  renewal_commission_rate = 0, on = null,
} = {}) {
  if (!(annual_rent > 0)) throw new Error('annual_rent must be positive');
  if (!(cheques >= 1) || !Number.isInteger(cheques)) throw new Error('cheques must be a whole number, 1 or more');
  if (!['flat', 'villa'].includes(home)) throw new Error("home must be 'flat' or 'villa'");
  if (!['online', 'trustee_centre'].includes(ejari)) throw new Error("ejari must be 'online' or 'trustee_centre'");
  if (!['small', 'large'].includes(meter)) throw new Error("meter must be 'small' or 'large'");
  extras = extras || {};
  for (const k of Object.keys(extras)) if (!(k in EXTRAS)) throw new Error('unknown extra: ' + k);
  const vat = 0.05, items = [];
  const add = (rid, amount, bucket, label = null, labelAr = null) => {
    const rec = record(rid, on);
    items.push({ id: rid, label: label || rec.title, label_ar: labelAr || rec.title_ar, amount: r2(amount),
      bucket, stage: rec.stage, step: rec.step, basis: rec.basis });
  };
  add('rent.first_cheque', annual_rent / cheques, 'rent');
  const dep = record('deposit.security', on).value;
  const rate = deposit_rate != null ? deposit_rate : dep[furnished ? 'furnished' : 'unfurnished'];
  add('deposit.security', annual_rent * rate, 'returned');
  const commission = broker ? r2(annual_rent * commission_rate) : 0;
  if (broker && commission_rate > 0) add('agency.commission', commission * (1 + vat), 'spent',
    "Broker's commission + 5% VAT", 'عمولة الوسيط مع ضريبة القيمة المضافة 5%');
  add('ejari.registration', record('ejari.registration', on).value[ejari], 'spent');
  add('dewa.security_deposit', record('dewa.security_deposit', on).value[home], 'returned');
  add('dewa.activation', record('dewa.activation', on).value[meter + '_meter'], 'spent');
  for (const [k, amount] of Object.entries(extras)) {
    if (amount) { const [rid, back, en, ar] = EXTRAS[k]; add(rid, amount, back ? 'returned' : 'spent', en, ar); }
  }
  const total = (b) => r2(items.filter((i) => i.bucket === b).reduce((s, i) => s + i.amount, 0));
  const rentPart = total('rent'), backPart = total('returned'), gonePart = total('spent');
  const hr = record('dm.housing_fee', on).value;
  const housing1 = r2(annual_rent * hr), year1Extra = r2(gonePart + housing1);
  const rent2 = r2(annual_rent * (1 + renewal_increase_pct / 100));
  const ejari2 = record('ejari.renewal', on).value[ejari];
  const commission2 = renewal_commission_rate ? r2(r2(rent2 * renewal_commission_rate) * (1 + vat)) : 0;
  const housing2 = r2(rent2 * hr), year2Extra = r2(ejari2 + commission2 + housing2);
  const moveOutFee = record('dewa.move_out_fee', on).value[meter + '_meter'];
  const security = items.find((i) => i.id === 'deposit.security').amount;
  return {
    inputs: { annual_rent, home, furnished, cheques, broker, commission_rate: broker ? commission_rate : 0,
      deposit_rate: rate, ejari, meter, extras: { ...extras }, renewal_increase_pct, renewal_commission_rate, on },
    items,
    before_keys: { total: r2(rentPart + backPart + gonePart), rent: rentPart, returned: backPart, spent: gonePart },
    housing_fee_monthly: r2(housing1 / 12),
    year_one: { rent: r2(annual_rent), fees_before_keys: gonePart, housing_fee: housing1,
      total: r2(annual_rent + year1Extra), extra_over_rent: year1Extra, extra_pct_of_rent: r2(year1Extra / annual_rent * 100) },
    year_two: { rent: rent2, ejari: ejari2, commission: commission2, housing_fee: housing2,
      total: r2(rent2 + year2Extra), extra_over_rent: year2Extra, extra_pct_of_rent: r2(year2Extra / rent2 * 100) },
    move_out: { dewa_move_out_fee: moveOutFee, deposits_held: backPart, back_if_nothing_deducted: r2(backPart - moveOutFee),
      rdc_fee_to_claim_security_deposit: rdcClaimFee(security) },
  };
}

const fmt = (x) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function checklist(result, lang = 'en') {
  const ar = lang === 'ar', cur = ar ? 'درهم' : 'AED', byStep = {}, lines = [];
  for (const it of result.items) (byStep[it.step] = byStep[it.step] || []).push(it);
  const word = { returned: ar ? 'يُسترد' : 'comes back', spent: ar ? 'لا يُسترد' : 'gone', rent: ar ? 'إيجار مدفوع مقدماً' : 'rent paid ahead' };
  for (const st of TIMELINE.steps) {
    lines.push('[ ] ' + (ar ? st.day_ar : st.day) + ': ' + (ar ? st.ar : st.en));
    for (const it of byStep[st.id] || []) lines.push('    - ' + (ar ? it.label_ar : it.label) + ': ' + fmt(it.amount) + ' ' + cur + ' (' + word[it.bucket] + ')');
    if (st.id === 'first_bill') lines.push('    - ' + (ar ? 'رسوم السكن شهرياً' : 'Housing fee each month') + ': ' + fmt(result.housing_fee_monthly) + ' ' + cur);
  }
  const b = result.before_keys;
  lines.push(ar
    ? `المجموع قبل استلام المفاتيح: ${fmt(b.total)} درهم، منها إيجار ${fmt(b.rent)}، ويُسترد لاحقاً ${fmt(b.returned)}، ولا يُسترد ${fmt(b.spent)}.`
    : `Total before the keys: AED ${fmt(b.total)}, of which rent ${fmt(b.rent)}, comes back later ${fmt(b.returned)}, gone ${fmt(b.spent)}.`);
  lines.push('Source: Taza (https://taza.ae), dubai-move-in-costs. ' + (ar ? 'معلومات وليست استشارة قانونية.' : 'Information, not legal advice.'));
  return lines;
}

export default { VERSION, ITEMS, TIMELINE, SOURCES, EXTRAS, r2, record, rdcClaimFee, moveInCosts, checklist };
