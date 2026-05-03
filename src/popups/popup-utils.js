import { CONFIG } from '../config.js';

/**
 * Locale-aware number formatter. Returns null for null/undefined input so
 * callers can pipe through nullOrValue.
 */
export function formatNumber(n, decimals = 0) {
  if (n == null) return null;
  return n.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Returns an HTML string: a thin two-part bar showing capacity as a
 * percentage of max_kl. Fill colour matches the reservoir accent.
 */
export function capacityBar(capacity_kl, max_kl = 10000) {
  const pct = Math.min(100, Math.round((capacity_kl / max_kl) * 100));
  return `<div class="capacity-bar-track"><div class="capacity-bar-fill" style="width:${pct}%;background:${CONFIG.colors.reservoir}"></div></div>`;
}

/**
 * Maps a TWL value to a human-readable pressure zone label using the
 * thresholds in CONFIG.pressureZones. Returns null for null input.
 */
export function pressureZoneLabel(twl_m) {
  if (twl_m == null) return null;
  for (const zone of CONFIG.pressureZones) {
    if (zone.maxTwl == null || twl_m < zone.maxTwl) return zone.label;
  }
  return CONFIG.pressureZones[CONFIG.pressureZones.length - 1].label;
}

/**
 * Hydraulic power estimate: P = (ρ · g · Q · H) / η
 * Q is converted from l/s → m³/s internally. Returns null if either
 * input is null.
 */
export function estimatePower(flow_ls, head_m, efficiency = 0.75) {
  if (flow_ls == null || head_m == null) return null;
  const Q = flow_ls / 1000;
  return (1000 * 9.81 * Q * head_m) / efficiency;
}

/**
 * Formats a watt value as '~X.X kW'. Returns null if watts is null so
 * callers can pipe through nullOrValue.
 */
export function formatPower(watts) {
  if (watts == null) return null;
  return `~${(watts / 1000).toFixed(1)} kW`;
}

/**
 * Returns formatter(val) if val is non-null, otherwise a styled
 * 'Data pending' span.
 */
export function nullOrValue(val, formatter = v => String(v)) {
  if (val == null) return `<span class="popup-data-pending">Data pending</span>`;
  return formatter(val);
}

/**
 * Registers a single map.on('popupopen') listener that handles both the
 * custom close button and the Locate link for all infra popups.
 * Safe to call multiple times — only registers once per map instance.
 */
const _mapsWithHandlers = new WeakSet();

export function setupPopupHandlers(map) {
  if (_mapsWithHandlers.has(map)) return;
  _mapsWithHandlers.add(map);

  map.on('popupopen', e => {
    const el = e.popup.getElement();
    if (!el) return;

    const closeBtn = el.querySelector('[data-popup-close]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => map.closePopup(), { once: true });
    }

    const locateLink = el.querySelector('[data-locate-lat]');
    if (locateLink) {
      locateLink.addEventListener('click', evt => {
        evt.preventDefault();
        map.flyTo(
          [parseFloat(locateLink.dataset.locateLat), parseFloat(locateLink.dataset.locateLng)],
          16,
        );
        map.closePopup();
      }, { once: true });
    }
  });
}
