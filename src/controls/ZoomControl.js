/**
 * Custom zoom control that replaces Leaflet's default +/- buttons with
 * inline SVG icons loaded asynchronously from /assets/svg/.
 *
 * @module controls/ZoomControl
 */

export class ZoomControl extends L.Control {

  /** @param {L.ControlOptions} [options] */
  constructor(options = {}) {
    super({ position: 'topleft', ...options });
  }

  /**
   * @param {L.Map} map
   * @returns {HTMLElement}
   */
  onAdd(map) {
    const container = L.DomUtil.create('div', 'cc-zoom');

    // Prevent clicks and scroll from reaching the map beneath the control.
    L.DomEvent.disableClickPropagation(container);
    L.DomEvent.disableScrollPropagation(container);

    this._inBtn  = this._makeButton(container, '+', 'cc-zoom__btn cc-zoom__btn--in',  () => map.zoomIn(), 'Zoom in');
    this._outBtn = this._makeButton(container, '−', 'cc-zoom__btn cc-zoom__btn--out', () => map.zoomOut(), 'Zoom out');

    this._loadSvg('assets/svg/zoomin.svg',  this._inBtn);
    this._loadSvg('assets/svg/zoomout.svg', this._outBtn);

    if (this.options.helpHandler) {
      const helpBtn = this._makeButton(container, '?', 'cc-zoom__btn cc-zoom__btn--help',
        this.options.helpHandler, 'How to use this map');
      helpBtn.style.marginTop = '10px';
      this._loadSvg('assets/svg/help_icon.svg', helpBtn);
    }

    return container;
  }

  /**
   * @param {HTMLElement}  container
   * @param {string}       fallback   Visible text until SVG loads.
   * @param {string}       className
   * @param {() => void}   handler
   * @returns {HTMLButtonElement}
   */
  _makeButton(container, fallback, className, handler, ariaLabel) {
    const btn = /** @type {HTMLButtonElement} */ (
      L.DomUtil.create('button', className, container)
    );
    btn.type        = 'button';
    btn.textContent = fallback;
    btn.setAttribute('aria-label', ariaLabel ?? fallback);
    btn.title = ariaLabel ?? fallback;
    L.DomEvent.on(btn, 'click', handler);
    return btn;
  }

  /**
   * Fetches an SVG file and injects it as inline markup into `element`,
   * replacing the fallback text.  Silently does nothing on failure.
   *
   * @param {string}      url
   * @param {HTMLElement} element
   */
  async _loadSvg(url, element) {
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      element.innerHTML = await res.text();
    } catch {
      // Keep fallback text.
    }
  }
}
