/**
 * Entry point. Initialises the Leaflet map and wires up modules.
 * Keep this file thin — delegate everything to purpose-specific modules.
 *
 * @module main
 */

import { CONFIG } from './config.js';

const map = L.map('map', {
  center: CONFIG.map.center,
  zoom:   CONFIG.map.zoom,
  minZoom: CONFIG.map.minZoom,
  maxZoom: CONFIG.map.maxZoom,
  maxBounds: CONFIG.map.maxBounds,
  maxBoundsViscosity: CONFIG.map.maxBoundsViscosity,
});

L.tileLayer(CONFIG.tiles.osm.url, {
  attribution: CONFIG.tiles.osm.attribution,
  maxZoom:     CONFIG.tiles.osm.maxZoom,
}).addTo(map);
