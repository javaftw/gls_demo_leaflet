/**
 * Floating, collapsible panel for toggling GeoJSON data layers.
 * Regular layers: lazy-fetched on first enable, cached thereafter.
 * Sub-item layers (subItems: true in config): loaded once, split into
 * per-feature toggleable rows with coloured outlines and map labels.
 *
 * @module controls/DataLayersPanel
 */

import { CONFIG }            from '../config.js';
import { onEachReservoir }   from '../layers/reservoirs.js';
import { onEachPumpStation } from '../layers/pumpstations.js';
import { getRiskStyle, getStandardStyle } from '../layers/pipelines.js';
import { assignRiskLevels }  from '../risk/riskAssignment.js';
import { RiskColourKey }     from '../risk/riskColourKey.js';
import { PipelineRiskReport } from '../reports/PipelineRiskReport.js';

let _colourKey = null;
function _initColourKey() {
  if (_colourKey) return;
  _colourKey = new RiskColourKey();
  _colourKey.onAdd(CONFIG.risk);
}

const FEATURE_HANDLERS = {
  'reservoir':    onEachReservoir,
  'pump-station': onEachPumpStation,
};

const ZOOM_ICON_SVG = `<svg viewBox="0 0 12 12" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M1 4V1h3M8 1h3v3M11 8v3H8M4 11H1V8"
        fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export class DataLayersPanel extends L.Control {

  constructor(options = {}) {
    super({ position: 'topright', ...options });
    this._entries = [];
    this._open = true;
  }

  onAdd(map) {
    this._map = map;

    const container = L.DomUtil.create('div', 'layers-panel');
    L.DomEvent.disableClickPropagation(container);
    L.DomEvent.disableScrollPropagation(container);

    const header = L.DomUtil.create('div', 'layers-panel__header', container);
    L.DomUtil.create('span', 'layers-panel__title', header).textContent = 'Data Layers';
    this._arrow = L.DomUtil.create('span', 'layers-panel__arrow', header);
    this._arrow.textContent = '▾';
    L.DomEvent.on(header, 'click', this._toggle, this);

    this._body = L.DomUtil.create('div', 'layers-panel__body', container);
    const list = L.DomUtil.create('div', 'layers-panel__list', this._body);

    CONFIG.dataLayers.forEach(cfg => {
      if (cfg.subItems) {
        this._buildSubItemsParent(cfg, list);
      } else {
        this._buildLayerRow(cfg, list);
      }
    });

    return container;
  }

  // ── Row builders ──────────────────────────────────────────────────────────

  _buildLayerRow(cfg, container) {
    const item = L.DomUtil.create('div', 'layers-panel__item', container);

    const checkbox = L.DomUtil.create('span', 'layers-panel__checkbox', item);
    checkbox.style.setProperty('--layer-color', cfg.color);

    L.DomUtil.create('span', 'layers-panel__item-label', item).textContent = cfg.label;

    const zoomBtn = L.DomUtil.create('button', 'layers-panel__zoom-btn', item);
    zoomBtn.innerHTML = ZOOM_ICON_SVG;
    zoomBtn.title = `Zoom to ${cfg.label}`;
    zoomBtn.setAttribute('aria-label', `Zoom to ${cfg.label}`);

    const entry = { cfg, geojsonLayer: null, enabled: false, loading: false, el: item, zoomBtn };
    this._entries.push(entry);

    L.DomEvent.on(item, 'click', () => this._toggleLayer(entry));
    L.DomEvent.on(zoomBtn, 'click', e => {
      L.DomEvent.stopPropagation(e);
      this._zoomToLayer(entry);
    });
  }

  _buildSubItemsParent(cfg, container) {
    // Parent row: expand toggle + label + zoom-to-all (no per-layer checkbox)
    const item = L.DomUtil.create('div', 'layers-panel__item layers-panel__item--parent', container);

    const expandBtn = L.DomUtil.create('button', 'layers-panel__expand-btn', item);
    expandBtn.textContent = '▸';

    L.DomUtil.create('span', 'layers-panel__item-label', item).textContent = cfg.label;

    // "Select All / Deselect All" — hidden until data is loaded
    const selectAllBtn = L.DomUtil.create('button', 'layers-panel__select-all-btn', item);
    selectAllBtn.style.display = 'none';

    const zoomBtn = L.DomUtil.create('button', 'layers-panel__zoom-btn', item);
    zoomBtn.innerHTML = ZOOM_ICON_SVG;
    zoomBtn.title = `Zoom to all ${cfg.label}`;
    zoomBtn.setAttribute('aria-label', `Zoom to all ${cfg.label}`);

    // Sub-list — sibling after the parent row, collapsed initially
    const subList = L.DomUtil.create('div',
      'layers-panel__sub-list layers-panel__sub-list--collapsed', container);

    // Risk-view row — only for the pipelines layer (group mode)
    let riskInput  = null;
    let reportBtn  = null;
    if (cfg.id === 'pipelines') {
      const riskRow = L.DomUtil.create('div', 'risk-view-row', subList);

      const riskLabel = L.DomUtil.create('label', 'risk-view-label', riskRow);
      riskLabel.style.setProperty('--risk-active-color', CONFIG.risk.colours.high);

      riskInput = document.createElement('input');
      riskInput.type      = 'checkbox';
      riskInput.className = 'risk-view-toggle';
      riskInput.disabled  = true;
      riskInput.title     = 'Load pipelines first';
      riskLabel.appendChild(riskInput);

      const track = document.createElement('span');
      track.className = 'risk-view-toggle-track';
      riskLabel.appendChild(track);

      const riskText = document.createElement('span');
      riskText.className = 'risk-view-label-text';
      riskText.textContent = 'Risk View';
      riskLabel.appendChild(riskText);

      // Prevent clicks on the label bubbling to the parent row's click handler
      riskLabel.addEventListener('click', e => e.stopPropagation());

      reportBtn = document.createElement('button');
      reportBtn.className   = 'report-download-btn';
      reportBtn.textContent = '⬇ Report';
      reportBtn.disabled    = true;
      reportBtn.title       = 'Load pipelines first';
      reportBtn.addEventListener('click', e => e.stopPropagation());
      riskRow.appendChild(reportBtn);
    }

    const entry = {
      cfg,
      geojsonLayer:      null,   // L.FeatureGroup of all sub-layers; set after load
      featureCollection: null,   // raw GeoJSON with _riskLevel; set after load
      enabled: false,
      loading: false,
      el: item,
      zoomBtn,
      selectAllBtn,
      subList,
      expandBtn,
      subOpen: false,
      subLoaded: false,
      subItemEntries: [],
      riskInput,            // null for non-pipeline layers
      riskActive: false,
      reportBtn,            // null for non-pipeline layers
    };
    this._entries.push(entry);

    L.DomEvent.on(item, 'click', () => this._toggleSubList(entry));
    L.DomEvent.on(expandBtn, 'click', e => {
      L.DomEvent.stopPropagation(e);
      this._toggleSubList(entry);
    });
    L.DomEvent.on(selectAllBtn, 'click', e => {
      L.DomEvent.stopPropagation(e);
      this._toggleSelectAll(entry);
    });
    L.DomEvent.on(zoomBtn, 'click', e => {
      L.DomEvent.stopPropagation(e);
      this._zoomToSubParent(entry);
    });
  }

  // ── Sub-items (per-feature rows) ──────────────────────────────────────────

  async _toggleSubList(entry) {
    entry.subOpen = !entry.subOpen;
    entry.expandBtn.textContent = entry.subOpen ? '▾' : '▸';

    if (entry.subOpen) {
      L.DomUtil.removeClass(entry.subList, 'layers-panel__sub-list--collapsed');
      if (!entry.subLoaded && !entry.loading) {
        await this._loadSubItems(entry);
      }
    } else {
      L.DomUtil.addClass(entry.subList, 'layers-panel__sub-list--collapsed');
    }
  }

  async _loadSubItems(entry) {
    entry.loading = true;
    const loadingEl = L.DomUtil.create('div', 'layers-panel__sub-loading', entry.subList);
    loadingEl.textContent = 'Loading…';

    try {
      const res = await fetch(entry.cfg.path);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      entry.subList.removeChild(loadingEl);

      const opts = (typeof entry.cfg.subItems === 'object') ? entry.cfg.subItems
        : { mode: 'feature', nameField: 'SUBURB', colorMode: 'random', showLabel: true };

      if (opts.mode === 'group') {
        assignRiskLevels(data, CONFIG.risk);   // attach _riskLevel to every feature
        entry.featureCollection = data;        // store for report generation
        this._buildGroupedRows(entry, data, opts);
      } else {
        this._buildFeatureRows(entry, data, opts);
      }

      entry.geojsonLayer = L.featureGroup(entry.subItemEntries.map(se => se.geoLayer));
      entry.subLoaded = true;

      entry.subItemEntries.forEach(se => this._toggleSubItem(se));
      entry.selectAllBtn.style.display = '';
      this._updateSelectAllBtn(entry);

      if (entry.riskInput) {
        _initColourKey();
        entry.riskInput.disabled = false;
        entry.riskInput.title    = 'Toggle risk colour view';
        entry.riskInput.addEventListener('change', () => this._togglePipelineRisk(entry));
      }

      if (entry.reportBtn) {
        entry.reportBtn.disabled = false;
        entry.reportBtn.title    = 'Download PDF report of high & imminent risk features';
        entry.reportBtn.addEventListener('click', e => {
          e.stopPropagation();
          this._downloadReport(entry);
        });
      }

    } catch (err) {
      console.error(`[DLP] failed to load ${entry.cfg.label}:`, err);
      loadingEl.textContent = 'Failed to load';
    } finally {
      entry.loading = false;
    }
  }

  /** Per-feature sub-items: pump stations, reservoirs, suburbs. */
  _buildFeatureRows(entry, data, opts) {
    const nameField = opts.nameField  || 'name';
    const colorMode = opts.colorMode  || 'fixed';
    const showLabel = opts.showLabel  || false;

    const features = [...data.features].sort((a, b) =>
      (a.properties[nameField] || '').localeCompare(b.properties[nameField] || ''));

    // Detect duplicates and append a counter suffix
    const counts = {};
    features.forEach(f => { const n = f.properties[nameField] || '?'; counts[n] = (counts[n] || 0) + 1; });
    const seen = {};
    const names = features.map(f => {
      const base = f.properties[nameField] || '?';
      if (counts[base] < 2) return base;
      seen[base] = (seen[base] || 0) + 1;
      return `${base} (${seen[base]})`;
    });

    const featureHandler = opts.popupType ? FEATURE_HANDLERS[opts.popupType] : null;

    features.forEach((feature, idx) => {
      const name  = names[idx];
      const color = colorMode === 'random' ? this._itemColor(idx) : entry.cfg.color;

      const geoLayer = L.geoJSON(feature, {
        style: feat => {
          const t = feat.geometry ? feat.geometry.type : '';
          if (t === 'Point' || t === 'MultiPoint') return {};
          return { color, fillColor: color, fillOpacity: 0.12, weight: 2, opacity: 0.9 };
        },
        pointToLayer: (_, latlng) => L.circleMarker(latlng, {
          radius: 6, color, fillColor: color, fillOpacity: 0.85, weight: 1.5,
        }),
        onEachFeature: featureHandler
          ? (f, l) => featureHandler(f, l, this._map)
          : undefined,
      });

      const labelMarker = showLabel ? L.marker(this._featureCenter(feature), {
        icon: L.divIcon({
          className: 'suburb-label-wrapper',
          html: `<span class="suburb-label">${name}</span>`,
          iconSize: [0, 0], iconAnchor: [0, 0],
        }),
        interactive: false,
      }) : null;

      this._addSubRow(entry, { name, color, geoLayer, labelMarker });
    });
  }

  /** Grouped sub-items: pipelines by diameter. */
  _buildGroupedRows(entry, data, opts) {
    const groupField = opts.groupBy;
    const unit       = opts.unit || '';
    const color      = entry.cfg.color;

    const groups = new Map();
    data.features.forEach(feat => {
      const val = feat.properties[groupField];
      if (val == null) return;
      if (!groups.has(val)) groups.set(val, []);
      groups.get(val).push(feat);
    });

    const sortedKeys = [...groups.keys()].sort((a, b) => {
      const na = Number(a), nb = Number(b);
      return (!isNaN(na) && !isNaN(nb)) ? na - nb : String(a).localeCompare(String(b));
    });

    const nums   = sortedKeys.map(Number).filter(n => !isNaN(n));
    const minVal = Math.min(...nums);
    const maxVal = Math.max(...nums);

    sortedKeys.forEach(key => {
      const features = groups.get(key);
      const n        = Number(key);
      const weight   = (!isNaN(n) && minVal !== maxVal)
        ? Math.round((1 + 3 * (n - minVal) / (maxVal - minVal)) * 10) / 10
        : 2;
      const name = `${key}${unit}`;

      const geoLayer = L.geoJSON(
        { type: 'FeatureCollection', features },
        { style: getStandardStyle },
      );

      this._addSubRow(entry, { name, color, geoLayer, labelMarker: null });
    });
  }

  /** Shared DOM + subEntry builder used by both handlers above. */
  _addSubRow(entry, { name, color, geoLayer, labelMarker }) {
    const row = L.DomUtil.create('div', 'layers-panel__item layers-panel__item--sub', entry.subList);

    const checkbox = L.DomUtil.create('span', 'layers-panel__checkbox', row);
    checkbox.style.setProperty('--layer-color', color);

    L.DomUtil.create('span', 'layers-panel__item-label', row).textContent = name;

    const zoomBtn = L.DomUtil.create('button', 'layers-panel__zoom-btn', row);
    zoomBtn.innerHTML = ZOOM_ICON_SVG;
    zoomBtn.title = `Zoom to ${name}`;

    const subEntry = { name, color, geoLayer, labelMarker, enabled: false, el: row, zoomBtn, parentEntry: entry };
    entry.subItemEntries.push(subEntry);

    L.DomEvent.on(row, 'click', () => this._toggleSubItem(subEntry));
    L.DomEvent.on(zoomBtn, 'click', e => {
      L.DomEvent.stopPropagation(e);
      this._zoomToSubItem(subEntry);
    });
  }

  _togglePipelineRisk(entry) {
    entry.riskActive = !entry.riskActive;
    const styleFn = entry.riskActive ? getRiskStyle : getStandardStyle;
    entry.subItemEntries.forEach(se => se.geoLayer.setStyle(styleFn));
    entry.riskActive ? _colourKey.show() : _colourKey.hide();

    if (entry.riskActive) {
      this._map.fire('riskview:on');
      const bounds = entry.geojsonLayer ? entry.geojsonLayer.getBounds() : null;
      if (bounds && bounds.isValid()) {
        this._map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
      }
    } else {
      this._map.fire('riskview:off');
    }
  }

  async _downloadReport(entry) {
    if (!entry.featureCollection || !entry.reportBtn) return;
    entry.reportBtn.disabled = true;
    try {
      const report = new PipelineRiskReport(entry.featureCollection, this._map);
      await report.generate();
    } catch (err) {
      console.error('[DLP] report generation failed:', err);
    } finally {
      entry.reportBtn.disabled = false;
    }
  }

  _toggleSubItem(subEntry) {
    if (subEntry.enabled) {
      this._map.removeLayer(subEntry.geoLayer);
      if (subEntry.labelMarker) this._map.removeLayer(subEntry.labelMarker);
      subEntry.enabled = false;
      L.DomUtil.removeClass(subEntry.el, 'layers-panel__item--active');
    } else {
      subEntry.geoLayer.addTo(this._map);
      if (subEntry.labelMarker) subEntry.labelMarker.addTo(this._map);
      subEntry.enabled = true;
      L.DomUtil.addClass(subEntry.el, 'layers-panel__item--active');
    }
    if (subEntry.parentEntry) this._updateSelectAllBtn(subEntry.parentEntry);
  }

  _updateSelectAllBtn(entry) {
    const allOn = entry.subItemEntries.every(se => se.enabled);
    entry.selectAllBtn.textContent = allOn ? 'Deselect All' : 'Select All';
  }

  _toggleSelectAll(entry) {
    const allOn = entry.subItemEntries.every(se => se.enabled);
    entry.subItemEntries.forEach(se => {
      if (allOn ? se.enabled : !se.enabled) this._toggleSubItem(se);
    });
  }

  _zoomToSubItem(subEntry) {
    if (!subEntry.enabled) this._toggleSubItem(subEntry);
    const bounds = subEntry.geoLayer.getBounds();
    if (bounds.isValid()) {
      this._map.fitBounds(bounds, { padding: [20, 20], maxZoom: 15 });
    }
  }

  async _zoomToSubParent(entry) {
    if (!entry.subLoaded && !entry.loading) {
      await this._toggleSubList(entry);   // opens panel and loads data
    }
    if (!entry.geojsonLayer) return;
    const bounds = entry.geojsonLayer.getBounds();
    if (bounds.isValid()) {
      this._map.fitBounds(bounds, { padding: [24, 24], maxZoom: 13 });
    }
  }

  // ── Regular layer toggle / zoom ───────────────────────────────────────────

  async _toggleLayer(entry) {
    if (entry.loading) return;

    if (entry.enabled) {
      this._map.removeLayer(entry.geojsonLayer);
      entry.enabled = false;
      L.DomUtil.removeClass(entry.el, 'layers-panel__item--active');
      return;
    }

    await this._ensureLoaded(entry);
    if (!entry.geojsonLayer) return;

    entry.geojsonLayer.addTo(this._map);
    entry.enabled = true;
    L.DomUtil.addClass(entry.el, 'layers-panel__item--active');
  }

  async _zoomToLayer(entry) {
    if (entry.loading) return;

    await this._ensureLoaded(entry);
    if (!entry.geojsonLayer) return;

    if (!entry.enabled) {
      entry.geojsonLayer.addTo(this._map);
      entry.enabled = true;
      L.DomUtil.addClass(entry.el, 'layers-panel__item--active');
    }

    try {
      const bounds = entry.geojsonLayer.getBounds();
      if (bounds.isValid()) {
        this._map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });
      }
    } catch (e) {
      console.warn('[DLP] getBounds failed', e);
    }
  }

  async _ensureLoaded(entry) {
    if (entry.geojsonLayer) return;

    entry.loading = true;
    L.DomUtil.addClass(entry.el, 'layers-panel__item--loading');
    L.DomUtil.removeClass(entry.el, 'layers-panel__item--error');

    try {
      const res = await fetch(entry.cfg.path);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${entry.cfg.path}`);
      const data = await res.json();

      const color = entry.cfg.color;
      entry.geojsonLayer = L.geoJSON(data, {
        style: (feature) => {
          const t = feature.geometry ? feature.geometry.type : '';
          if (t === 'Point' || t === 'MultiPoint') return {};
          return { color, fillColor: color, fillOpacity: 0.15, weight: 2, opacity: 0.8 };
        },
        pointToLayer: (_, latlng) => L.circleMarker(latlng, {
          radius: 6, color, fillColor: color, fillOpacity: 0.85, weight: 1.5,
        }),
      });
    } catch (err) {
      console.error(`[DLP] failed to load "${entry.cfg.label}":`, err);
      L.DomUtil.addClass(entry.el, 'layers-panel__item--error');
      entry.zoomBtn.title = `Failed to load ${entry.cfg.label}`;
    } finally {
      L.DomUtil.removeClass(entry.el, 'layers-panel__item--loading');
      entry.loading = false;
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Golden-angle hue distribution — maximises visual separation between colours. */
  _itemColor(index) {
    const hue = Math.round((index * 137.508) % 360);
    return `hsl(${hue}, 65%, 42%)`;
  }

  /** Bounding-box centre of a GeoJSON feature — good enough for label placement. */
  _featureCenter(feature) {
    let minLon = Infinity, maxLon = -Infinity;
    let minLat = Infinity, maxLat = -Infinity;
    const walk = c => {
      if (typeof c[0] === 'number') {
        if (c[0] < minLon) minLon = c[0];
        if (c[0] > maxLon) maxLon = c[0];
        if (c[1] < minLat) minLat = c[1];
        if (c[1] > maxLat) maxLat = c[1];
      } else { c.forEach(walk); }
    };
    walk(feature.geometry.coordinates);
    return L.latLng((minLat + maxLat) / 2, (minLon + maxLon) / 2);
  }

  // ── Panel collapse ────────────────────────────────────────────────────────

  _toggle() {
    this._open = !this._open;
    if (this._open) {
      L.DomUtil.removeClass(this._body, 'layers-panel__body--collapsed');
      this._arrow.textContent = '▾';
    } else {
      L.DomUtil.addClass(this._body, 'layers-panel__body--collapsed');
      this._arrow.textContent = '▸';
    }
  }
}
