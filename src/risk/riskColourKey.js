/**
 * A plain DOM element (not a L.Control) appended to document.body.
 * Fixed-position at the bottom-centre of the viewport.
 * Starts hidden; use show()/hide() to toggle with a CSS fade transition.
 * pointer-events: none so it never blocks map interaction.
 */
export class RiskColourKey {

  constructor() {
    this._el = null;
  }

  /**
   * Builds the pill row and appends it to document.body.
   * Must be called once before show()/hide().
   *
   * @param {{ levels: string[], colours: Record<string,string>, labels: Record<string,string> }} riskConfig
   */
  onAdd(riskConfig) {
    const el = document.createElement('div');
    el.className = 'risk-colour-key';
    el.setAttribute('aria-hidden', 'true');

    const title = document.createElement('span');
    title.className = 'risk-key-title';
    title.textContent = 'Pipeline Risk';
    el.appendChild(title);

    const divider = document.createElement('span');
    divider.className = 'risk-key-divider';
    el.appendChild(divider);

    for (const level of riskConfig.levels) {
      const pill = document.createElement('span');
      pill.className = 'risk-key-pill';

      const dot = document.createElement('span');
      dot.className = 'risk-key-dot';
      dot.style.background = riskConfig.colours[level];

      const label = document.createElement('span');
      label.className = 'risk-key-label';
      label.textContent = riskConfig.labels[level];

      pill.appendChild(dot);
      pill.appendChild(label);
      el.appendChild(pill);
    }

    document.body.appendChild(el);
    this._el = el;
  }

  show() {
    this._el?.classList.add('risk-key-visible');
  }

  hide() {
    this._el?.classList.remove('risk-key-visible');
  }
}
