import { CONFIG } from '../config.js';
import { formatNumber, capacityBar, pressureZoneLabel, nullOrValue } from './popup-utils.js';

const TANK_ICON = `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"
    width="18" height="18" aria-hidden="true">
  <rect x="2" y="7" width="16" height="10" rx="2"
        stroke="currentColor" stroke-width="1.5"/>
  <path d="M6 7V5a4 4 0 0 1 8 0v2"
        stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M2 12h16" stroke="currentColor" stroke-width="1"
        stroke-dasharray="2 2" opacity="0.55"/>
</svg>`;

/**
 * Returns an HTML string for use in layer.bindPopup().
 * Locate and close handlers are wired separately via map.on('popupopen').
 */
export function buildReservoirPopup(feature) {
  const p = feature.properties;
  const name = (p.name || 'Reservoir').toUpperCase();
  const accent = CONFIG.colors.reservoir;
  const [lng, lat] = feature.geometry.coordinates;

  const capacityRow = `
    <div class="popup-row">
      <span class="popup-label">Capacity</span>
      <span class="popup-value">${nullOrValue(p.capacity_kl, v => `${formatNumber(v)} kl`)}</span>
    </div>
    ${p.capacity_kl != null ? capacityBar(p.capacity_kl) : ''}`;

  return `
<div class="infra-popup">
  <div class="popup-header" style="background:${accent}">
    <span class="popup-header__icon">${TANK_ICON}</span>
    <span class="popup-header__name">${name}</span>
    <button class="popup-header__close" data-popup-close aria-label="Close">×</button>
  </div>
  <div class="popup-body">
    ${capacityRow}
    <div class="popup-row">
      <span class="popup-label">Top Water Level</span>
      <span class="popup-value">${nullOrValue(p.twl_m, v => `${formatNumber(v, 1)} m`)}</span>
    </div>
    <div class="popup-row popup-row--last">
      <span class="popup-label">Pressure Zone</span>
      <span class="popup-value">${nullOrValue(pressureZoneLabel(p.twl_m))}</span>
    </div>
    <div class="popup-footer">
      <a class="popup-locate-link" data-locate-lat="${lat}" data-locate-lng="${lng}"
         href="#" title="Fly to this reservoir">Locate</a>
    </div>
  </div>
</div>`;
}
