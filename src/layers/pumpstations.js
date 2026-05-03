import { buildPumpStationPopup } from '../popups/PumpStationPopup.js';
import { setupPopupHandlers } from '../popups/popup-utils.js';

/**
 * onEachFeature callback for the pump station L.geoJSON layer.
 * Binds the popup HTML and ensures the shared popupopen handler is
 * registered on the map (idempotent — safe to call per-feature).
 */
export function onEachPumpStation(feature, layer, map) {
  layer.bindPopup(buildPumpStationPopup(feature), {
    className: 'infra-popup-wrapper',
    maxWidth: 280,
    minWidth: 220,
  });
  setupPopupHandlers(map);
}
