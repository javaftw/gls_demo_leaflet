import { CONFIG } from '../config.js';
import { formatNumber, estimatePower, formatPower, nullOrValue } from './popup-utils.js';

const GEAR_ICON = `<svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"
    width="18" height="18" aria-hidden="true">
  <circle cx="10" cy="10" r="3" stroke="currentColor" stroke-width="1.5"/>
  <path d="M10 2v2M10 16v2M2 10h2M16 10h2
           M4.93 4.93l1.41 1.41M13.66 13.66l1.41 1.41
           M4.93 15.07l1.41-1.41M13.66 6.34l1.41-1.41"
        stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

/**
 * Returns an HTML string for use in layer.bindPopup().
 * Locate and close handlers are wired separately via map.on('popupopen').
 */
export function buildPumpStationPopup(feature) {
  const p = feature.properties;
  const name = (p.name || 'Pump Station').toUpperCase();
  const accent = CONFIG.colors.pump;
  const [lng, lat] = feature.geometry.coordinates;

  const powerW = estimatePower(p.flow_ls, p.head_m);
  const hasWarning = p.flow_ls == null || p.head_m == null;

  const warning = hasWarning
    ? `<div class="popup-warning">⚠ Some operational data is pending</div>`
    : '';

  return `
<div class="infra-popup">
  <div class="popup-header" style="background:${accent}">
    <span class="popup-header__icon">${GEAR_ICON}</span>
    <span class="popup-header__name">${name}</span>
    <button class="popup-header__close" data-popup-close aria-label="Close">×</button>
  </div>
  <div class="popup-body">
    ${warning}
    <div class="popup-row">
      <span class="popup-label">Flow Rate</span>
      <span class="popup-value">${nullOrValue(p.flow_ls, v => `${formatNumber(v, 1)} l/s`)}</span>
    </div>
    <div class="popup-row">
      <span class="popup-label">Pump Head</span>
      <span class="popup-value">${nullOrValue(p.head_m, v => `${formatNumber(v, 0)} m`)}</span>
    </div>
    <div class="popup-row popup-row--last">
      <span class="popup-label">Est. Power</span>
      <span class="popup-value">${nullOrValue(powerW, w => formatPower(w))}</span>
    </div>
    <div class="popup-footer">
      <a class="popup-locate-link" data-locate-lat="${lat}" data-locate-lng="${lng}"
         href="#" title="Fly to this pump station">Locate</a>
    </div>
  </div>
</div>`;
}
