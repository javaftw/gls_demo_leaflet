import { CONFIG } from '../config.js';
import { assignRiskLevels } from '../risk/riskAssignment.js';
import { RiskColourKey } from '../risk/riskColourKey.js';

let _layer         = null;
let _riskActive    = false;
let _minDiam       = 50;
let _maxDiam       = 225;
let _colourKey     = null;

function _initColourKey() {
  if (_colourKey) return;
  _colourKey = new RiskColourKey();
  _colourKey.onAdd(CONFIG.risk);
}

function _weight(feature) {
  const d = feature.properties?.diameter_mm;
  if (d == null || _minDiam === _maxDiam) return 2;
  return Math.round((1 + 3 * (d - _minDiam) / (_maxDiam - _minDiam)) * 10) / 10;
}

export function getStandardStyle(feature) {
  return {
    color:   CONFIG.colors.pipe,
    weight:  _weight(feature),
    opacity: 0.85,
  };
}

export function getRiskStyle(feature) {
  const level = feature.properties?._riskLevel ?? 'low';
  return {
    color:   CONFIG.risk.colours[level],
    weight:  _weight(feature),
    opacity: 0.9,
  };
}

/**
 * Lazy-loads the pipeline GeoJSON, assigns risk levels, and returns the
 * L.geoJSON layer. Subsequent calls return the cached layer.
 *
 * @returns {Promise<L.GeoJSON>}
 */
export async function getPipelinesLayer() {
  if (_layer) return _layer;

  _initColourKey();

  const res = await fetch('data/pipelines.geojson');
  if (!res.ok) throw new Error(`[pipelines] HTTP ${res.status}`);
  const data = await res.json();

  // Compute diameter range from the actual dataset for accurate weight scaling
  const diams = data.features
    .map(f => f.properties?.diameter_mm)
    .filter(d => d != null);
  if (diams.length) {
    _minDiam = Math.min(...diams);
    _maxDiam = Math.max(...diams);
  }

  assignRiskLevels(data, CONFIG.risk);

  _layer = L.geoJSON(data, { style: getStandardStyle });
  return _layer;
}

/**
 * Toggles between standard (diameter-colour) and risk-colour styling.
 * Also shows/hides the bottom-centre colour key legend.
 */
export function toggleRiskView() {
  if (!_layer) return;
  _riskActive = !_riskActive;
  _layer.setStyle(_riskActive ? getRiskStyle : getStandardStyle);
  _riskActive ? _colourKey.show() : _colourKey.hide();
}
