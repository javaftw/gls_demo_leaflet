/**
 * Central configuration for the Stellenbosch Water Infrastructure map.
 * All tile URLs, initial view, zoom constraints, colours, and layer metadata
 * live here so no magic values are scattered across modules.
 *
 * @module config
 */

export const CONFIG = {

  // ── Map initial state ────────────────────────────────────────────────────
  map: {
    /** Geographic centre of Stellenbosch town */
    center: [-33.9321, 18.8602],
    zoom: 13,
    minZoom: 10,
    maxZoom: 19,
    /** Hard bounds — prevents panning far outside the study area */
    maxBounds: [
      [-34.15, 18.65],   // SW corner
      [-33.75, 19.05],   // NE corner
    ],
    maxBoundsViscosity: 0.85,
  },

  // ── Tile sources ─────────────────────────────────────────────────────────
  tiles: {
    /** Default basemap */
    osm: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    },
    /** Topo / terrain basemap */
    topo: {
      url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      attribution: 'Map data: &copy; OpenStreetMap contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
      maxZoom: 17,
    },
    /** Satellite imagery (ESRI) */
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
      maxZoom: 19,
    },
    /** Light greyscale for overlaying thematic data */
    cartoLight: {
      url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20,
    },
  },

  // ── Colour palette ───────────────────────────────────────────────────────
  colors: {
    // Water infrastructure
    pipe:           '#2196F3',   // blue — distribution mains
    pipePressure:   '#0D47A1',   // dark blue — pressure mains
    pipeStorm:      '#78909C',   // grey — stormwater
    reservoir:      '#00BCD4',   // cyan — storage reservoirs
    pump:           '#FF9800',   // orange — pump stations
    valve:          '#9C27B0',   // purple — isolation valves
    hydrant:        '#F44336',   // red — fire hydrants

    // Pressure zones (sequential palette)
    zone1:          '#E3F2FD',
    zone2:          '#90CAF9',
    zone3:          '#1E88E5',
    zone4:          '#0D47A1',

    // UI / highlight
    highlight:      '#FFD600',
    selection:      '#FF6F00',
  },

  // ── GeoJSON data paths ───────────────────────────────────────────────────
  data: {
    pipes:          'data/pipes.geojson',
    reservoirs:     'data/reservoirs.geojson',
    pressureZones:  'data/pressure_zones.geojson',
    pumps:          'data/pumps.geojson',
    valves:         'data/valves.geojson',
    hydrants:       'data/hydrants.geojson',
  },

  // ── Map pane z-index order ───────────────────────────────────────────────
  panes: {
    zones:      { zIndex: 200 },   // pressure zone polygons (bottom)
    pipes:      { zIndex: 300 },   // pipe network lines
    assets:     { zIndex: 400 },   // point assets (reservoirs, pumps, etc.)
    labels:     { zIndex: 500 },   // annotation labels (top)
  },

  // ── Clustering thresholds ────────────────────────────────────────────────
  cluster: {
    /** Pixel radius within which markers are clustered */
    maxClusterRadius: 60,
    /** Disable clustering above this zoom (show individual markers) */
    disableClusteringAtZoom: 17,
  },

};
