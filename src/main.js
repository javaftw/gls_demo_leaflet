/**
 * Entry point. Initialises the Leaflet map and wires up modules.
 * Keep this file thin — delegate everything to purpose-specific modules.
 *
 * @module main
 */

import { CONFIG } from './config.js';
import { ZoomControl }      from './controls/ZoomControl.js';
import { LayersPanel }      from './controls/LayersPanel.js';
import { DataLayersPanel }  from './controls/DataLayersPanel.js';
import { GlsOfficesPanel }  from './controls/GlsOfficesPanel.js';
import { HelpModal }        from './ui/HelpModal.js';

const map = L.map('map', {
  center: CONFIG.map.center,
  zoom:   CONFIG.map.zoom,
  minZoom: CONFIG.map.minZoom,
  maxZoom: CONFIG.map.maxZoom,
  zoomControl: false,
});

// Help modal — always instantiated so the help button works every time,
// but auto-shown only on the first load of each browser session.
const helpModal = new HelpModal();

// Controls
new ZoomControl({ helpHandler: () => helpModal.show() }).addTo(map);
new LayersPanel().addTo(map);
new DataLayersPanel().addTo(map);
new GlsOfficesPanel().addTo(map);

if (HelpModal.shouldShow()) {
  setTimeout(() => helpModal.show(), 350);
}
