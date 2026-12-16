// Makani <-> WGS 84 coordinates through MGRS grid zone 40R.
// The Python package (python/src/makani/_core.py) implements the same steps;
// both are checked against the shared tests/vectors.json.
// Source: Taza (https://taza.ae), makani. MIT licence.

// Transverse Mercator (Krueger series to n^3, WGS 84). Error < 1 mm in zone 40.
const A_AXIS = 6378137.0;
const F = 1 / 298.257223563;
const N = F / (2 - F);
const E = Math.sqrt(F * (2 - F));
const K0 = 0.9996;
const FALSE_EASTING = 500000.0;
const ZONE = 40;
const LON0 = ((ZONE * 6 - 183) * Math.PI) / 180; // 57 E

const n2 = N * N, n3 = N * N * N;
const A = (A_AXIS / (1 + N)) * (1 + n2 / 4 + (n2 * n2) / 64);
const ALPHA = [N / 2 - (2 * n2) / 3 + (5 * n3) / 16, (13 * n2) / 48 - (3 * n3) / 5, (61 * n3) / 240];
const BETA = [N / 2 - (2 * n2) / 3 + (37 * n3) / 96, n2 / 48 + n3 / 15, (17 * n3) / 480];
const DELTA = [2 * N - (2 * n2) / 3 - 2 * n3, (7 * n2) / 3 - (8 * n3) / 5, (56 * n3) / 15];

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

/** Raised for input that is not a Makani number or lies outside zone 40R. */
export class MakaniError extends Error {
  constructor(message) {
    super(message);
    this.name = "MakaniError";
  }
}

/** WGS 84 degrees -> [easting, northing] in metres, UTM zone 40 north. */
export function toUtm(lat, lon) {
  lat = Number(lat);
  lon = Number(lon);
  if (!(lat >= -80 && lat <= 84) || !(lon >= -180 && lon <= 180)) {
    throw new MakaniError("latitude or longitude out of range");
  }
  const phi = rad(lat);
  const lam = rad(lon) - LON0;
  const s = Math.sin(phi);
  const t = Math.sinh(Math.atanh(s) - E * Math.atanh(E * s));
  const xiP = Math.atan2(t, Math.cos(lam));
  const etaP = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let xi = xiP, eta = etaP;
  ALPHA.forEach((a, i) => {
    const j = i + 1;
    xi += a * Math.sin(2 * j * xiP) * Math.cosh(2 * j * etaP);
    eta += a * Math.cos(2 * j * xiP) * Math.sinh(2 * j * etaP);
  });
  return [FALSE_EASTING + K0 * A * eta, K0 * A * xi];
}

/** [easting, northing] in UTM zone 40 north -> [lat, lon] in WGS 84 degrees. */
export function fromUtm(easting, northing) {
  const xi = Number(northing) / (K0 * A);
  const eta = (Number(easting) - FALSE_EASTING) / (K0 * A);
  let xiP = xi, etaP = eta;
  BETA.forEach((b, i) => {
    const j = i + 1;
    xiP -= b * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
    etaP -= b * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
  });
  const chi = Math.asin(Math.sin(xiP) / Math.cosh(etaP));
  let phi = chi;
  DELTA.forEach((d, i) => {
    phi += d * Math.sin(2 * (i + 1) * chi);
  });
  const lam = Math.atan2(Math.sinh(etaP), Math.cos(xiP));
  return [deg(phi), deg(lam + LON0)];
}

// MGRS 100 km square letters for zone 40 (set 4: columns A-H; even zone rows
// start at F). Dubai uses columns B, C, D and rows N, P.
const COL_LETTERS = "ABCDEFGH";
const ROW_LETTERS = "ABCDEFGHJKLMNPQRSTUV";
const ROW_OFFSET = 5;

function square(easting, northing) {
  const col = Math.floor(easting / 100000);
  const row = Math.floor(northing / 100000);
  return COL_LETTERS[col - 1] + ROW_LETTERS[(row + ROW_OFFSET) % 20];
}

// Decode region: two coarse polygons [lon, lat] drawn a little outside Dubai's
// mainland and the Hatta enclave. Not a legal boundary; it only has to tell
// apart candidates that are 100 km apart.
export const DUBAI_REGION = Object.freeze([
  [54.76, 25.14], [54.84, 24.94], [54.88, 24.9], [55.2, 24.65],
  [55.335, 24.61], [55.53, 24.64], [55.75, 24.75], [55.64, 25.22],
  [55.26, 25.4], [55.2, 25.4], [54.89, 25.26],
]);
export const HATTA_REGION = Object.freeze([
  [56.05, 24.88], [56.07, 24.73], [56.115, 24.725], [56.215, 24.78], [56.22, 24.86],
]);

function inside(poly, lon, lat) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** True if the point lies in the coarse Dubai decode region (mainland or Hatta). */
export function inDubai(lat, lon) {
  return inside(DUBAI_REGION, lon, lat) || inside(HATTA_REGION, lon, lat);
}

function region(lat, lon) {
  if (inside(DUBAI_REGION, lon, lat)) return "dubai";
  if (inside(HATTA_REGION, lon, lat)) return "hatta";
  return null;
}

// Parsing and formatting
const DIGIT_MAP = { "٠": 0, "١": 1, "٢": 2, "٣": 3, "٤": 4, "٥": 5, "٦": 6, "٧": 7, "٨": 8, "٩": 9,
  "۰": 0, "۱": 1, "۲": 2, "۳": 3, "۴": 4, "۵": 5, "۶": 6, "۷": 7, "۸": 8, "۹": 9 };
export const westernDigits = (s) => String(s).replace(/[٠-٩۰-۹]/g, (c) => String(DIGIT_MAP[c]));
const SEPARATORS = /[\s ‏‎\-_.,/]+/g;
const pad5 = (x) => String(x).padStart(5, "0");

/** Return [eastingDigits, northingDigits] as numbers, or throw MakaniError. */
export function parseMakani(text) {
  if (typeof text === "number" && Number.isInteger(text)) text = String(text).padStart(10, "0");
  if (typeof text !== "string") throw new MakaniError("a Makani number is a string of 10 digits");
  let s = westernDigits(text).trim();
  s = s.replace(/^(makani|مكاني)\s*(no\.?|number|رقم)?\s*:?\s*/i, "");
  s = s.replace(SEPARATORS, "");
  if (!/^\d{10}$/.test(s)) throw new MakaniError("a Makani number has exactly 10 digits, e.g. 26036 71492");
  return [Number(s.slice(0, 5)), Number(s.slice(5))];
}

/** Normalise any accepted spelling to the official "12345 67890" form. */
export function formatMakani(text) {
  const [e, n] = parseMakani(text);
  return `${pad5(e)} ${pad5(n)}`;
}

function checkZone(lat, lon) {
  if (!(lon >= 54 && lon < 60 && lat >= 24 && lat < 32)) {
    throw new MakaniError("point is outside grid zone 40R (54-60 E, 24-32 N)");
  }
}

function roundMetres(lat, lon) {
  lat = Number(lat);
  lon = Number(lon);
  checkZone(lat, lon);
  const [e, n] = toUtm(lat, lon);
  // Dubai Municipality rounds to the nearest metre (checked on its own data)
  return [Math.floor(e + 0.5), Math.floor(n + 0.5)];
}

/**
 * Coordinates -> 10-digit grid code "EEEEE NNNNN", rounded to the metre.
 * Only building entrances registered by Dubai Municipality are official Makani numbers.
 */
export function encode(lat, lon) {
  const [e, n] = roundMetres(lat, lon);
  return `${pad5(e % 100000)} ${pad5(n % 100000)}`;
}

/**
 * MGRS string accepted by the official Makani search, e.g. "40R CN 26036 71492".
 * toMgrs(lat, lon) encodes a point; toMgrs("26036 71492") decodes the number first.
 */
export function toMgrs(latOrMakani, lon, { square: sq } = {}) {
  if (lon !== undefined && lon !== null) {
    const [e, n] = roundMetres(latOrMakani, lon);
    return `40R ${square(e, n)} ${pad5(e % 100000)} ${pad5(n % 100000)}`;
  }
  const [ed, nd] = parseMakani(latOrMakani);
  if (sq === undefined || sq === null) sq = decode(latOrMakani).square;
  return `40R ${String(sq).toUpperCase()} ${pad5(ed)} ${pad5(nd)}`;
}

const round7 = (x) => Math.round(x * 1e7) / 1e7;

function candidate(ed, nd, col, row) {
  const e = col * 100000 + ed;
  const n = row * 100000 + nd;
  const [lat, lon] = fromUtm(e, n);
  const sq = square(e, n);
  return {
    lat: round7(lat),
    lon: round7(lon),
    square: sq,
    mgrs: `40R ${sq} ${pad5(ed)} ${pad5(nd)}`,
    easting: e,
    northing: n,
    region: region(lat, lon),
  };
}

/** Every reading of the number in zone 40R near Dubai, best first. */
export function decodeAll(text) {
  const [ed, nd] = parseMakani(text);
  const out = [];
  for (const row of [27, 28]) for (const col of [2, 3, 4]) out.push(candidate(ed, nd, col, row));
  const rank = { dubai: 0, hatta: 1, null: 2 };
  const key = (c) => [rank[c.region], Math.floor(c.northing / 100000) !== 27 ? 1 : 0, Math.floor(c.easting / 100000) !== 3 ? 1 : 0];
  return out
    .map((c, i) => ({ c, i, k: key(c) }))
    .sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2] || a.i - b.i)
    .map((x) => x.c);
}

/**
 * Makani number -> {lat, lon, square, mgrs, region, ambiguous, candidates}.
 * Hatta (square DN) overlaps the inland desert of square CN: such numbers come
 * back with ambiguous = true and both readings in candidates (mainland first).
 */
export function decode(text) {
  const every = decodeAll(text);
  const hits = every.filter((c) => c.region !== null);
  if (!hits.length) throw new MakaniError(`no reading of ${formatMakani(text)} falls inside Dubai`);
  return { ...hits[0], ambiguous: hits.length > 1, candidates: hits };
}

/** True if the text is 10 digits and at least one reading lies inside Dubai. */
export function isValidMakani(text) {
  try {
    return decodeAll(text).some((c) => c.region !== null);
  } catch (e) {
    if (e instanceof MakaniError) return false;
    throw e;
  }
}

/** Parse "40R CN 26036 71492" (spaces optional) -> {lat, lon, makani}. */
export function fromMgrs(text) {
  const s = westernDigits(text).replace(/\s+/g, "").toUpperCase();
  const m = /^40R([A-H])([A-V])(\d{5})(\d{5})$/.exec(s);
  if (!m) throw new MakaniError("expected a 1 m MGRS reference in zone 40R, e.g. 40R CN 26036 71492");
  const col = COL_LETTERS.indexOf(m[1]) + 1;
  const rowIdx = ROW_LETTERS.indexOf(m[2]);
  const ed = Number(m[3]), nd = Number(m[4]);
  for (let row = 26; row < 36; row++) {
    if ((row + ROW_OFFSET) % 20 === rowIdx) {
      const c = candidate(ed, nd, col, row);
      if (c.lat >= 24 && c.lat < 32) return { lat: c.lat, lon: c.lon, makani: `${pad5(ed)} ${pad5(nd)}` };
    }
  }
  throw new MakaniError(`square ${m[1]}${m[2]} is not in latitude band R`);
}

/** Link to the number on the official makani.ae map. */
export function makaniUrl(text) {
  return "https://www.makani.ae/q?l=E&m=" + formatMakani(text).replace(" ", "%20");
}

/** Link to home sale and rent prices around the point on taza.ae's Dubai map. */
export function tazaUrl(latOrMakani, lon, zoom = 16) {
  let lat;
  if (lon === undefined || lon === null) {
    const d = decode(latOrMakani);
    lat = d.lat;
    lon = d.lon;
  } else {
    lat = Number(latOrMakani);
  }
  return `https://taza.ae/map/#@${Number(lat).toFixed(5)},${Number(lon).toFixed(5)},${zoom}z`;
}
