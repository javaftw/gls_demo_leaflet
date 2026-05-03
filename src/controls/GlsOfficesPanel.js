/**
 * Standalone collapsible panel listing GLS office locations.
 * Each row toggles the marker on the map; the zoom button flies to it.
 * Clicking a marker opens a popup with address and telephone.
 *
 * @module controls/GlsOfficesPanel
 */

import { CONFIG }            from '../config.js';
import { setupPopupHandlers } from '../popups/popup-utils.js';


export class GlsOfficesPanel extends L.Control {

  constructor(options = {}) {
    super({ position: 'topright', ...options });
    this._open = true;
  }

  onAdd(map) {
    this._map = map;

    const container = L.DomUtil.create('div', 'layers-panel');
    L.DomEvent.disableClickPropagation(container);
    L.DomEvent.disableScrollPropagation(container);

    // ── Header ───────────────────────────────────────────────────────────
    const header = L.DomUtil.create('div', 'layers-panel__header', container);
    L.DomUtil.create('span', 'layers-panel__title', header).textContent = 'GLS Offices';
    this._arrow = L.DomUtil.create('span', 'layers-panel__arrow', header);
    this._arrow.textContent = '▾';
    L.DomEvent.on(header, 'click', this._toggle, this);

    // ── Body ─────────────────────────────────────────────────────────────
    this._body = L.DomUtil.create('div', 'layers-panel__body', container);
    const list = L.DomUtil.create('div', 'layers-panel__list', this._body);

    this._loadOffices(list, map);

    return container;
  }

  _loadOffices(list, map) {
    const cfg = CONFIG.glsOffices;

    Promise.all([
      fetch('assets/svg/gls_icon.svg').then(r => r.ok ? r.text() : '').catch(() => ''),
      fetch(cfg.path).then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }),
    ])
      .then(([iconSvg, data]) => {
        const icon = L.divIcon({
          className:   'gls-marker',
          html:        iconSvg,
          iconSize:    [50, 50],
          iconAnchor:  [25, 25],
          popupAnchor: [0, -28],
        });

        setupPopupHandlers(map);
        data.features.forEach(feature => {
          const name       = cfg.names[feature.properties.id] ?? `Office ${feature.properties.id}`;
          const [lng, lat] = feature.geometry.coordinates;
          const latlng     = L.latLng(lat, lng);

          const marker = L.marker(latlng, { icon });
          marker.bindPopup(this._buildPopup(name, feature.properties, iconSvg), {
            className: 'infra-popup-wrapper',
            maxWidth:  300,
            minWidth:  230,
          });
          marker.addTo(map);

          this._buildRow(list, name, marker, latlng);
        });
      })
      .catch(err => console.error('[GlsOfficesPanel] load failed:', err));
  }

  _buildRow(container, name, marker, latlng) {
    const item = L.DomUtil.create('div', 'layers-panel__item', container);

    const checkbox = L.DomUtil.create('span', 'layers-panel__checkbox', item);
    checkbox.style.setProperty('--layer-color', CONFIG.glsOffices.color);
    L.DomUtil.addClass(item, 'layers-panel__item--active');

    const label = L.DomUtil.create('span', 'layers-panel__item-label layers-panel__item-label--link', item);
    label.textContent = name;
    label.title = `Fly to ${name}`;

    let visible = true;

    // Checkbox toggles marker visibility
    L.DomEvent.on(checkbox, 'click', e => {
      L.DomEvent.stopPropagation(e);
      if (visible) {
        this._map.removeLayer(marker);
        visible = false;
        L.DomUtil.removeClass(item, 'layers-panel__item--active');
      } else {
        marker.addTo(this._map);
        visible = true;
        L.DomUtil.addClass(item, 'layers-panel__item--active');
      }
    });

    // Clicking the name flies to the office
    L.DomEvent.on(label, 'click', e => {
      L.DomEvent.stopPropagation(e);
      if (!visible) {
        marker.addTo(this._map);
        visible = true;
        L.DomUtil.addClass(item, 'layers-panel__item--active');
      }
      this._map.flyTo(latlng, 14, { duration: 1.5 });
    });
  }

  _buildPopup(name, props, iconSvg = '') {
    const accent   = CONFIG.glsOffices.color;
    const phoneTel = props.Phone.replace(/\s/g, '');
    return `
<div class="infra-popup">
  <div class="popup-header" style="background:${accent}">
    <span class="popup-header__icon">${iconSvg}</span>
    <span class="popup-header__name">${name.toUpperCase()}</span>
    <button class="popup-header__close" data-popup-close aria-label="Close">×</button>
  </div>
  <div class="popup-body">
    <div class="popup-row">
      <span class="popup-label">Address</span>
      <span class="popup-value popup-value--wrap">${props.Address}</span>
    </div>
    <div class="popup-row popup-row--last">
      <span class="popup-label">Telephone</span>
      <span class="popup-value"><a class="popup-tel-link" href="tel:${phoneTel}">${props.Phone}</a></span>
    </div>
  </div>
</div>`;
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
