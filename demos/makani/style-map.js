// Our own plain map style on OpenFreeMap's OpenMapTiles-schema tiles: water, green, roads, buildings, names.
const PAINT = {
  light: { land: "#f5f0e6", water: "#c3dde6", green: "#dde8cd", sand: "#f0e7d3", block: "#e9e0cf", edge: "#dfd4bf", road: "#ffffff", case: "#ddd2bd", main: "#fde9c6", mainCase: "#dfc08a", rail: "#c9bda8", air: "#e8e1d4", ink: "#2c444e", soft: "#5a6f77", sea: "#4d7f93", halo: "#f8f4ec", grid: "#10262f" },
  dark: { land: "#1a2b32", water: "#0a1d26", green: "#1d3631", sand: "#1e3037", block: "#243941", edge: "#2d444d", road: "#344c56", case: "#14242b", main: "#5a5744", mainCase: "#14242b", rail: "#3a505a", air: "#22363e", ink: "#e4edec", soft: "#a3b7bd", sea: "#6c9db2", halo: "#14242b", grid: "#eff5f3" },
};
const by = (...stops) => ["interpolate", ["exponential", 1.6], ["zoom"], ...stops];
export function mapStyle(theme, lang) {
  const c = PAINT[theme], src = { source: "osm" };
  const name = ["coalesce", ["get", lang === "ar" ? "name:ar" : "name:en"], ["get", "name:latin"]];
  const regular = ["Noto Sans Regular"], bold = ["Noto Sans Bold"];
  const text = (size, font = regular) => ({ "text-field": name, "text-font": font, "text-size": size, "text-max-width": 8 });
  const ink = (color, w = 1.4) => ({ "text-color": color, "text-halo-color": c.halo, "text-halo-width": w });
  const kind = (...k) => ["match", ["get", "class"], k, true, false];
  const roads = (id, k, color, width, minzoom) => ({ ...src, id, type: "line", "source-layer": "transportation", minzoom, filter: ["all", kind(...k), ["!=", ["get", "brunnel"], "tunnel"]], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": width } });
  return {
    version: 8, glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      osm: { type: "vector", url: "https://tiles.openfreemap.org/planet", attribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' },
      grid: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
      legs: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": c.land } },
      { ...src, id: "sand", type: "fill", "source-layer": "landcover", filter: kind("sand"), paint: { "fill-color": c.sand } },
      { ...src, id: "green", type: "fill", "source-layer": "landcover", filter: kind("grass", "wood", "wetland"), paint: { "fill-color": c.green } },
      { ...src, id: "park", type: "fill", "source-layer": "landuse", filter: kind("pitch", "cemetery", "playground", "track"), paint: { "fill-color": c.green } },
      { ...src, id: "water", type: "fill", "source-layer": "water", paint: { "fill-color": c.water } },
      { ...src, id: "air", type: "line", "source-layer": "aeroway", minzoom: 10, paint: { "line-color": c.air, "line-width": by(10, 1, 15, 34) } },
      { ...src, id: "building", type: "fill", "source-layer": "building", minzoom: 13.5, paint: { "fill-color": c.block, "fill-outline-color": c.edge, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13.5, 0, 14.5, 1] } },
      roads("small-case", ["minor", "service", "tertiary"], c.case, by(12, 0.6, 15, 5.5, 18, 22), 12),
      roads("mid-case", ["secondary", "primary"], c.case, by(9, 0.8, 14, 6.5, 18, 30), 9),
      roads("main-case", ["motorway", "trunk"], c.mainCase, by(6, 0.8, 11, 3.6, 14, 8.5, 18, 38), 6),
      roads("small", ["minor", "service", "tertiary"], c.road, by(12, 0.3, 15, 4, 18, 19), 12.5),
      roads("mid", ["secondary", "primary"], c.road, by(9, 0.4, 14, 5, 18, 27), 10),
      roads("main", ["motorway", "trunk"], c.main, by(6, 0.4, 11, 2.2, 14, 6.4, 18, 34), 8),
      { ...src, id: "rail", type: "line", "source-layer": "transportation", minzoom: 11, filter: kind("rail", "transit"), paint: { "line-color": c.rail, "line-width": by(11, 1, 16, 3), "line-dasharray": [3, 2] } },
      { id: "grid", source: "grid", type: "line", paint: { "line-color": c.grid, "line-opacity": ["match", ["get", "k"], "big", 0.5, 0.13], "line-width": ["match", ["get", "k"], "big", 1.6, 1] } },
      { ...src, id: "road-name", type: "symbol", "source-layer": "transportation_name", minzoom: 13, layout: { ...text(["interpolate", ["linear"], ["zoom"], 13, 11, 18, 14]), "symbol-placement": "line", "text-max-angle": 30 }, paint: ink(c.soft) },
      { ...src, id: "sea-name", type: "symbol", "source-layer": "water_name", layout: { ...text(13), "text-letter-spacing": lang === "ar" ? 0 : 0.06 }, paint: { "text-color": c.sea, "text-halo-color": c.water, "text-halo-width": 1 } },
      { ...src, id: "area", type: "symbol", "source-layer": "place", minzoom: 10, filter: kind("suburb", "neighbourhood", "quarter", "village", "hamlet", "island", "isolated_dwelling"), layout: { ...text(["interpolate", ["linear"], ["zoom"], 10, 11, 15, 15]), "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: ink(c.soft) },
      { ...src, id: "town", type: "symbol", "source-layer": "place", maxzoom: 13, filter: kind("city", "town"), layout: { ...text(["match", ["get", "class"], "city", 17, 13], bold), "symbol-sort-key": ["coalesce", ["get", "rank"], 99] }, paint: ink(c.ink, 1.6) },
      { id: "legs-halo", source: "legs", type: "line", layout: { "line-cap": "round" }, paint: { "line-color": c.halo, "line-width": 8, "line-opacity": 0.8 } },
      { id: "legs", source: "legs", type: "line", layout: { "line-cap": "round" }, paint: { "line-color": ["get", "c"], "line-width": 4 } },
      { id: "legs-name", source: "legs", type: "symbol", layout: { "symbol-placement": "line-center", "text-field": ["get", "name"], "text-font": bold, "text-size": 14, "text-offset": [0, -1.1], "text-allow-overlap": true, "text-ignore-placement": true }, paint: { "text-color": ["get", "c"], "text-halo-color": c.halo, "text-halo-width": 2 } },
    ],
  };
}
