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
  },

  // ── Base tile layers — consumed by LayersPanel ──────────────────────────
  // Each entry: { id, label, url, attribution, maxZoom, subdomains? }
  tileLayers: [
    {
      id: 'osm',
      label: 'OpenStreetMap',
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    },
    {
      id: 'esri-imagery',
      label: 'Satellite (Esri)',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community',
      maxZoom: 19,
    },
    {
      id: 'esri-topo',
      label: 'Topo (Esri)',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ, TomTom, Intermap, iPC, USGS, FAO, NPS, NRCAN, GeoBase, Kadaster NL, Ordnance Survey, Esri Japan, METI, Esri China (Hong Kong), and the GIS User Community',
      maxZoom: 19,
    },
    {
      id: 'carto-light',
      label: 'CartoDB Positron',
      url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20,
    },
    {
      id: 'carto-dark',
      label: 'CartoDB Dark Matter',
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20,
    },
    {
      id: 'stadia-toner-lite',
      label: 'Stamen Toner Lite',
      url: 'https://tiles.stadiamaps.com/tiles/stamen_toner_lite/{z}/{x}/{y}{r}.png',
      attribution: '&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://stamen.com">Stamen Design</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 20,
    },
  ],

  // ── Tile sources (legacy — kept for direct reference outside LayersPanel) ─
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

  // ── Data layers — consumed by DataLayersPanel ────────────────────────────
  // color values mirror CONFIG.colors (can't self-reference in a literal)
  dataLayers: [
    { id: 'pipelines',     label: 'Pipelines',     path: 'data/pipelines.geojson',    color: '#2196F3',
      subItems: { mode: 'group',   groupBy: 'diameter_mm', unit: 'mm' } },
    { id: 'pump-stations', label: 'Pump Stations', path: 'data/pumpstations.geojson', color: '#FF9800',
      subItems: { mode: 'feature', nameField: 'name', popupType: 'pump-station' } },
    { id: 'reservoirs',    label: 'Reservoirs',    path: 'data/reservoirs.geojson',   color: '#00BCD4',
      subItems: { mode: 'feature', nameField: 'name', popupType: 'reservoir' } },
    { id: 'suburbs',       label: 'Suburbs',       path: 'data/suburbs.geojson',      color: '#78909C',
      subItems: { mode: 'feature', nameField: 'SUBURB', colorMode: 'random', showLabel: true } },
    { id: 'buildings',     label: 'Buildings',     path: 'data/buildings.geojson',    color: '#8D6E63' },
  ],

  // ── GLS office locations ─────────────────────────────────────────────────
  glsOffices: {
    path:  'data/gls_offices.geojson',
    color: '#182958',   // project navy — matches panel header
    names: { 1: 'Stellenbosch (HQ)', 2: 'Pretoria', 3: 'Pietermaritzburg' },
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

  // ── Pressure zone thresholds (TWL-based) ────────────────────────────────
  // Used by pressureZoneLabel() in popup-utils.js.
  // Each entry applies when twl_m < maxTwl; the final entry (no maxTwl) is the fallback.
  pressureZones: [
    { maxTwl: 175, label: 'Zone 1 – Low Pressure'     },
    { maxTwl: 210, label: 'Zone 2 – Medium Pressure'  },
    { maxTwl: 245, label: 'Zone 3 – High Pressure'    },
    {              label: 'Zone 4 – Elevated Pressure' },
  ],

  // ── Risk assessment ──────────────────────────────────────────────────────
  risk: {
    levels:  ['low', 'moderate', 'high', 'imminent'],
    // Weights needn't sum to exactly 1 — riskAssignment.js normalises them.
    weights: [0.75, 0.22, 0.03, 0.03],
    colours: {
      low:      '#4caf50',
      moderate: '#ff9800',
      high:     '#e53935',
      imminent: '#7b1fa2',
    },
    labels: {
      low:      'Low',
      moderate: 'Moderate',
      high:     'High',
      imminent: 'Imminent',
    },
  },

  // ── Clustering thresholds ────────────────────────────────────────────────
  cluster: {
    /** Pixel radius within which markers are clustered */
    maxClusterRadius: 60,
    /** Disable clustering above this zoom (show individual markers) */
    disableClusteringAtZoom: 17,
  },

};
