/**
 * Floating, collapsible layers panel — base layer switcher and overlay
 * placeholder. Does not use L.control.layers; fully custom DOM.
 *
 * @module controls/LayersPanel
 */

import { CONFIG } from '../config.js';

export class LayersPanel extends L.Control {

  /** @param {L.ControlOptions} [options] */
  constructor(options = {}) {
    super({ position: 'topright', ...options });

    /** @type {Array<{cfg: object, layer: L.TileLayer, el: HTMLElement}>} */
    this._layers = [];
    /** @type {{cfg: object, layer: L.TileLayer, el: HTMLElement}|null} */
    this._active = null;
    this._open   = true;
  }

  /**
   * @param {L.Map} map
   * @returns {HTMLElement}
   */
  onAdd(map) {
    this._map = map;
    /** @type {string|null} Base layer id saved before risk view activates. */
    this._preRiskLayerId = null;

    map.on('riskview:on', () => {
      this._preRiskLayerId = this._active ? this._active.cfg.id : null;
      this.setBaseLayer('carto-dark');
    });

    map.on('riskview:off', () => {
      if (this._preRiskLayerId) {
        this.setBaseLayer(this._preRiskLayerId);
        this._preRiskLayerId = null;
      }
    });

    const container = L.DomUtil.create('div', 'layers-panel');
    L.DomEvent.disableClickPropagation(container);
    L.DomEvent.disableScrollPropagation(container);

    // ── Header ───────────────────────────────────────────────────────────
    const header = L.DomUtil.create('div', 'layers-panel__header', container);
    L.DomUtil.create('span', 'layers-panel__title', header).textContent = 'Base Layers';
    this._arrow = L.DomUtil.create('span', 'layers-panel__arrow', header);
    this._arrow.textContent = '▾';
    L.DomEvent.on(header, 'click', this._toggle, this);

    // ── Body ─────────────────────────────────────────────────────────────
    this._body = L.DomUtil.create('div', 'layers-panel__body', container);

    // Base layers section
    const baseSection = L.DomUtil.create('div', 'layers-panel__section', this._body);
    L.DomUtil.create('p', 'layers-panel__section-label', baseSection).textContent = 'Base layers';
    const list = L.DomUtil.create('div', 'layers-panel__list', baseSection);

    CONFIG.tileLayers.forEach((cfg, i) => {
      const layer = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom:     cfg.maxZoom,
        ...(cfg.subdomains && { subdomains: cfg.subdomains }),
      });

      const item = L.DomUtil.create('div', 'layers-panel__item', list);
      L.DomUtil.create('span', 'layers-panel__dot', item);
      L.DomUtil.create('span', 'layers-panel__item-label', item).textContent = cfg.label;

      const entry = { cfg, layer, el: item };
      this._layers.push(entry);
      L.DomEvent.on(item, 'click', () => this._activate(entry));

      if (i === 0) {
        layer.addTo(map);
        this._markActive(entry);
      }
    });

    return container;
  }

  // ── Public API ────────────────────────────────────────────────────────────

  /**
   * Programmatically switch the active base layer by config id.
   * @param {string} id
   */
  setBaseLayer(id) {
    const entry = this._layers.find(e => e.cfg.id === id);
    if (entry) this._activate(entry);
  }

  // ── Private ───────────────────────────────────────────────────────────────

  /** @param {{cfg: object, layer: L.TileLayer, el: HTMLElement}} entry */
  _activate(entry) {
    if (entry === this._active) return;

    if (this._active) {
      this._map.removeLayer(this._active.layer);
      L.DomUtil.removeClass(this._active.el, 'layers-panel__item--active');
    }

    entry.layer.addTo(this._map);
    entry.layer.bringToBack();
    this._markActive(entry);
  }

  /** @param {{cfg: object, layer: L.TileLayer, el: HTMLElement}} entry */
  _markActive(entry) {
    L.DomUtil.addClass(entry.el, 'layers-panel__item--active');
    this._active = entry;
  }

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
