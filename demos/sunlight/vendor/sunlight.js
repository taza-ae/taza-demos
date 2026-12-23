// dubai-sunlight: which side of a Dubai home gets the sun, when, and how strongly.
// Sun position: NOAA solar calculator formulas (Meeus), NOAA refraction. Clear sky: Bird and
// Hulstrom (1981). Vertical walls, isotropic sky and ground light. Shade from other buildings
// is NOT included. No dependencies. Source: Taza (https://taza.ae), dubai-sunlight. MIT licence.

export const DUBAI_LAT = 25.2048;
export const DUBAI_LON = 55.2708;
export const DUBAI_TZ = 4; // Gulf Standard Time, UTC+4, no daylight saving

export const DIRECTIONS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];

// Clear-sky inputs by month (index 0 = January): daytime medians 2023-2025, CAMS aerosol
// optical depth at 550 nm, ERA5 precipitable water (cm) and surface pressure (hPa).
export const DUBAI_AOD550 = [0.22, 0.31, 0.29, 0.30, 0.32, 0.42, 0.65, 0.61, 0.45, 0.32, 0.25, 0.28];
export const DUBAI_WATER_CM = [1.72, 1.74, 1.78, 1.67, 1.93, 2.49, 3.58, 3.88, 2.97, 2.74, 2.16, 1.85];
export const DUBAI_PRESSURE_HPA = [1017.8, 1016.0, 1013.5, 1008.9, 1005.1, 998.3,
  995.4, 998.6, 1002.6, 1009.8, 1014.7, 1016.8];
export const ANGSTROM_ALPHA = 0.5;
export const OZONE_CM = 0.30;
export const GROUND_ALBEDO = 0.25;
export const SOLAR_CONSTANT = 1367.0;

const R = Math.PI / 180;

export class SunlightError extends Error {
  constructor(msg) { super(msg); this.name = "SunlightError"; }
}

/** 'W' -> 270. Accepts one of the 16 compass names or degrees. */
export function directionAzimuth(direction) {
  if (typeof direction === "number") return ((direction % 360) + 360) % 360;
  const d = String(direction).trim().toUpperCase();
  const i = DIRECTIONS.indexOf(d);
  if (i < 0) throw new SunlightError(`unknown direction ${direction}; use one of ${DIRECTIONS.join(", ")} or degrees`);
  return i * 22.5;
}

/** 270 -> 'W'. Nearest of the 16 compass points. */
export function directionName(azimuth) {
  const a = ((azimuth % 360) + 360) % 360;
  return DIRECTIONS[Math.floor((a + 11.25) / 22.5) % 16];
}

/** A moment given as Dubai local time. Month is 1-12. */
export function dubaiTime(year, month, day, hour = 0, minute = 0, second = 0) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, second) - DUBAI_TZ * 3600000);
}

function toDate(when) {
  if (when instanceof Date) return when;
  if (typeof when === "number") return new Date(when);
  throw new SunlightError("when must be a Date or epoch milliseconds");
}

export function julianDay(when) {
  return toDate(when).getTime() / 86400000 + 2440587.5;
}

function solarTerms(jd) {
  const t = (jd - 2451545.0) / 36525.0;
  const l0 = ((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360 + 360) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const mr = m * R;
  const c = Math.sin(mr) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * mr) * (0.019993 - 0.000101 * t)
    + Math.sin(3 * mr) * 0.000289;
  const trueLong = l0 + c;
  const trueAnom = m + c;
  const dist = (1.000001018 * (1 - e * e)) / (1 + e * Math.cos(trueAnom * R));
  const omega = 125.04 - 1934.136 * t;
  const appLong = trueLong - 0.00569 - 0.00478 * Math.sin(omega * R);
  const eps0 = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * R);
  const decl = Math.asin(Math.sin(eps * R) * Math.sin(appLong * R)) / R;
  const y = Math.tan(eps * R / 2) ** 2;
  const l0r = l0 * R;
  const eot = 4 / R * (y * Math.sin(2 * l0r) - 2 * e * Math.sin(mr)
    + 4 * e * y * Math.sin(mr) * Math.cos(2 * l0r)
    - 0.5 * y * y * Math.sin(4 * l0r) - 1.25 * e * e * Math.sin(2 * mr));
  return [decl, eot, dist];
}

/** Atmospheric refraction in degrees for a true elevation in degrees (NOAA). */
export function refraction(elevation) {
  if (elevation > 85) return 0;
  const te = Math.tan(elevation * R);
  let r;
  if (elevation > 5) r = 58.1 / te - 0.07 / te ** 3 + 0.000086 / te ** 5;
  else if (elevation > -0.575) r = 1735 + elevation * (-518.2 + elevation * (103.4 + elevation * (-12.79 + elevation * 0.711)));
  else r = -20.774 / te;
  return r / 3600;
}

/** Where the sun is at a moment: altitude (refraction included) and azimuth clockwise from north, degrees. */
export function sunPosition(when, lat = DUBAI_LAT, lon = DUBAI_LON) {
  const d = toDate(when);
  const jd = julianDay(d);
  const [decl, eot, dist] = solarTerms(jd);
  const ms = d.getTime();
  const minutes = (((ms % 86400000) + 86400000) % 86400000) / 60000;
  const tst = (((minutes + eot + 4 * lon) % 1440) + 1440) % 1440;
  const ha = tst / 4 - 180;
  const latr = lat * R, dr = decl * R, har = ha * R;
  let cz = Math.sin(latr) * Math.sin(dr) + Math.cos(latr) * Math.cos(dr) * Math.cos(har);
  cz = Math.max(-1, Math.min(1, cz));
  const zen = Math.acos(cz) / R;
  const az = ((Math.atan2(Math.sin(har), Math.cos(har) * Math.sin(latr) - Math.tan(dr) * Math.cos(latr)) / R + 180) % 360 + 360) % 360;
  const alt = 90 - zen;
  const altApp = alt + refraction(alt);
  return { altitude: altApp, azimuth: az, zenith: 90 - altApp, trueAltitude: alt,
    declination: decl, equationOfTime: eot, distanceAu: dist };
}

function utcMinutesEvent(y, mo, d, lat, lon, kind) {
  const base = Date.UTC(y, mo - 1, d);
  let guess = 720 - 4 * lon;
  for (let i = 0; i < 4; i++) {
    const [decl, eot] = solarTerms(julianDay(base + guess * 60000));
    if (kind === "noon") { guess = 720 - 4 * lon - eot; continue; }
    const latr = lat * R, dr = decl * R;
    const x = Math.cos(90.833 * R) / (Math.cos(latr) * Math.cos(dr)) - Math.tan(latr) * Math.tan(dr);
    if (Math.abs(x) > 1) return null;
    const ha = Math.acos(x) / R;
    guess = 720 - 4 * (lon + (kind === "rise" ? ha : -ha)) - eot;
  }
  return guess;
}

function hhmm(min) {
  const s = Math.round(min * 60);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`;
}

/**
 * Sunrise, solar noon and sunset on a date. `...Min` are minutes after local midnight (tz hours),
 * `...` are "HH:MM:SS" local strings, `...Date` are Date objects.
 */
export function sunTimes(year, month, day, lat = DUBAI_LAT, lon = DUBAI_LON, tz = DUBAI_TZ) {
  const out = {};
  for (const [k, kind] of [["sunrise", "rise"], ["solarNoon", "noon"], ["sunset", "set"]]) {
    const m = utcMinutesEvent(year, month, day, lat, lon, kind);
    if (m === null) { out[k] = null; out[k + "Min"] = null; out[k + "Date"] = null; continue; }
    out[k + "Min"] = m + tz * 60;
    out[k] = hhmm(m + tz * 60);
    out[k + "Date"] = new Date(Date.UTC(year, month - 1, day) + m * 60000);
  }
  out.dayLengthMinutes = out.sunriseMin !== null && out.sunsetMin !== null ? out.sunsetMin - out.sunriseMin : null;
  out.sunriseAzimuth = out.sunriseDate ? sunPosition(out.sunriseDate, lat, lon).azimuth : null;
  out.sunsetAzimuth = out.sunsetDate ? sunPosition(out.sunsetDate, lat, lon).azimuth : null;
  out.noonAltitude = sunPosition(out.solarNoonDate, lat, lon).altitude;
  return out;
}

/** Cosine of the angle between the sun's rays and a vertical wall's outward normal. > 0: sun on the wall. */
export function incidenceCos(altitude, azimuth, wallAzimuth) {
  if (altitude <= 0) return 0;
  return Math.cos(altitude * R) * Math.cos((azimuth - wallAzimuth) * R);
}

export function sunOnWall(altitude, azimuth, wall) {
  return incidenceCos(altitude, azimuth, directionAzimuth(wall)) > 0;
}

/** Relative optical air mass, Kasten (1966). */
export function airMass(zenith) {
  if (zenith >= 90) return null;
  return 1 / (Math.cos(zenith * R) + 0.15 * (93.885 - zenith) ** -1.25);
}

/** Bird and Hulstrom (1981) clear-sky model: { dni, dhi, ghi } in W/m2. */
export function birdClearSky(zenith, aod500, aod380, waterCm, pressureHpa = 1013.25, ozoneCm = OZONE_CM,
  albedo = GROUND_ALBEDO, dniExtra = SOLAR_CONSTANT, asymmetry = 0.85) {
  const am = airMass(zenith);
  if (am === null) return { dni: 0, dhi: 0, ghi: 0 };
  const amp = am * pressureHpa / 1013.25;
  const tR = Math.exp(-0.0903 * amp ** 0.84 * (1 + amp - amp ** 1.01));
  const o3 = ozoneCm * am;
  const tO = 1 - 0.1611 * o3 * (1 + 139.48 * o3) ** -0.3034 - 0.002715 * o3 / (1 + 0.044 * o3 + 0.0003 * o3 * o3);
  const tUm = Math.exp(-0.0127 * amp ** 0.26);
  const w = waterCm * am;
  const tW = 1 - 2.4959 * w / ((1 + 79.034 * w) ** 0.6828 + 6.385 * w);
  const ta = 0.2758 * aod380 + 0.35 * aod500;
  const tA = Math.exp(-(ta ** 0.873) * (1 + ta - ta ** 0.7088) * am ** 0.9108);
  const tAA = 1 - 0.1 * (1 - am + am ** 1.06) * (1 - tA);
  const rs = 0.0685 + (1 - asymmetry) * (1 - tA / tAA);
  const dni = 0.9662 * dniExtra * tA * tW * tUm * tO * tR;
  const cz = Math.cos(zenith * R);
  const directH = dni * cz;
  const sky = dniExtra * cz * 0.79 * tO * tUm * tW * tAA
    * (0.5 * (1 - tR) + asymmetry * (1 - tA / tAA)) / (1 - am + am ** 1.02);
  const ghi = (directH + sky) / (1 - albedo * rs);
  return { dni, dhi: ghi - directH, ghi };
}

/** Clear-sky { dni, dhi, ghi } for Dubai in a month (1-12), with that month's dust and moisture. */
export function dubaiClearSky(zenith, month, distanceAu = 1) {
  const i = month - 1;
  const a550 = DUBAI_AOD550[i];
  const a500 = a550 * (500 / 550) ** -ANGSTROM_ALPHA;
  const a380 = a550 * (380 / 550) ** -ANGSTROM_ALPHA;
  return birdClearSky(zenith, a500, a380, DUBAI_WATER_CM[i], DUBAI_PRESSURE_HPA[i], OZONE_CM,
    GROUND_ALBEDO, SOLAR_CONSTANT / distanceAu ** 2);
}

/** Sun on a vertical wall, W/m2: beam, sky (isotropic), ground-reflected, total. */
export function wallIrradiance(altitude, azimuth, wallAzimuth, dni, dhi, ghi, albedo = GROUND_ALBEDO) {
  const beam = dni * Math.max(0, incidenceCos(altitude, azimuth, wallAzimuth));
  const sky = dhi * 0.5;
  const ground = ghi * albedo * 0.5;
  return { beam, sky, ground, total: beam + sky + ground };
}

function dubaiMonth(d) {
  return new Date(d.getTime() + DUBAI_TZ * 3600000).getUTCMonth() + 1;
}

/** One wall at one moment in Dubai: sun position, whether the sun is on it, modelled cloudless W/m2. */
export function wallSun(when, wall, lat = DUBAI_LAT, lon = DUBAI_LON) {
  const d = toDate(when);
  const p = sunPosition(d, lat, lon);
  const waz = directionAzimuth(wall);
  const sky = p.altitude > 0 ? dubaiClearSky(p.zenith, dubaiMonth(d), p.distanceAu) : { dni: 0, dhi: 0, ghi: 0 };
  const w = wallIrradiance(p.altitude, p.azimuth, waz, sky.dni, sky.dhi, sky.ghi);
  return { altitude: p.altitude, azimuth: p.azimuth, sunOnWall: w.beam > 0,
    incidenceCos: incidenceCos(p.altitude, p.azimuth, waz),
    dni: sky.dni, dhi: sky.dhi, ghi: sky.ghi, beam: w.beam, sky: w.sky, ground: w.ground, total: w.total };
}

/** Vertical shadow angle, degrees, or null when the sun is behind the wall or down. */
export function profileAngle(altitude, azimuth, wallAzimuth) {
  const c = Math.cos((azimuth - wallAzimuth) * R);
  if (altitude <= 0 || c <= 0) return null;
  return Math.atan(Math.tan(altitude * R) / c) / R;
}

/**
 * How far direct sun reaches across the floor through a window (metres, square to the wall).
 * sill, head: bottom and top of the glass above the floor. overhang: balcony slab depth above the head.
 */
export function sunReach(altitude, azimuth, wallAzimuth, { sill = 0, head = 2.4, overhang = 0 } = {}) {
  if (head <= sill) throw new SunlightError("head must be above sill");
  const pa = profileAngle(altitude, azimuth, wallAzimuth);
  if (pa === null) return { inRoom: false, near: null, far: null, profileAngle: null, glassSunlit: 0 };
  const t = Math.tan(pa * R);
  const litTop = head - overhang * t;
  if (litTop <= sill) return { inRoom: false, near: null, far: null, profileAngle: pa, glassSunlit: 0 };
  return { inRoom: true, near: sill / t, far: litTop / t, profileAngle: pa, glassSunlit: (litTop - sill) / (head - sill) };
}
