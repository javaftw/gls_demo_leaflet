/**
 * "How to use this map" modal — shown automatically on first load of each
 * browser session. Uses sessionStorage so it reappears on every new session
 * but not on same-session refreshes.
 *
 * Plain DOM implementation — no Leaflet dependency.
 *
 * @module ui/HelpModal
 */

const SESSION_KEY = 'helpModalSeen';

const SECTIONS = [
  {
    heading: '🗺 Navigation',
    items: [
      { glyph: '＋ / −', text: 'Use the zoom buttons (top-left) to zoom in and out, or scroll the mouse wheel anywhere on the map.' },
      { glyph: '↖ drag', text: 'Click and drag to pan anywhere on the map — there are no geographic boundaries.' },
    ],
  },
  {
    heading: '🛰 Base Layers',
    items: [
      { glyph: '●', text: 'The <strong>Base Layers</strong> panel (top-right) lets you switch the background map. Choose from OpenStreetMap, Esri Satellite, Esri Topo, CartoDB Positron, CartoDB Dark Matter, or Stamen Toner Lite.' },
      { glyph: '▾', text: 'Click the panel header to collapse or expand it.' },
    ],
  },
  {
    heading: '📂 Data Layers',
    items: [
      { glyph: '☑', text: 'The <strong>Data Layers</strong> panel contains five GIS layers: <em>Pipelines</em>, <em>Pump Stations</em>, <em>Reservoirs</em>, <em>Suburbs</em>, and <em>Buildings</em>.' },
      { glyph: '▸', text: 'Click a layer heading to expand it into sub-items. <strong>Pipelines</strong> are grouped by diameter (50–225 mm); <strong>Pump Stations</strong> and <strong>Reservoirs</strong> list each feature by name; <strong>Suburbs</strong> shows each suburb in a distinct colour with a map label.' },
      { glyph: '☑', text: 'Click any sub-item row to toggle that feature group on or off. The checkbox fills with the layer colour when active.' },
      { glyph: '⊡', text: 'Use the <strong>Select All / Deselect All</strong> button to toggle every sub-item at once.' },
      { glyph: '⤢', text: 'The small zoom icon on the right of each row fits the map to that layer\'s extent.' },
    ],
  },
  {
    heading: '🏗 Infrastructure Popups',
    items: [
      { glyph: '●', text: '<strong>Pump Stations</strong> (orange circles) show flow rate, pump head, and estimated power. A ⚠ banner appears when operational data is incomplete.' },
      { glyph: '●', text: '<strong>Reservoirs</strong> (cyan circles) show storage capacity (with a visual capacity bar), top water level, and derived pressure zone.' },
      { glyph: '⊙', text: 'Click <em>Locate</em> at the bottom of any popup to fly the map to that feature. Click <strong>×</strong> to close.' },
    ],
  },
  {
    heading: '⚠ Pipeline Risk View',
    items: [
      { glyph: '↔', text: 'Expand the <strong>Pipelines</strong> layer, then toggle the <strong>Risk View</strong> switch at the top of the sub-list.' },
      { glyph: '●', text: 'Each pipeline segment is recoloured by assessed risk level: <span style="color:#4caf50">■ Low</span> · <span style="color:#ff9800">■ Moderate</span> · <span style="color:#e53935">■ High</span> · <span style="color:#7b1fa2">■ Imminent</span>.' },
      { glyph: '🔑', text: 'A <strong>Pipeline Risk</strong> legend appears at the bottom of the screen while Risk View is active.' },
    ],
  },
  {
    heading: '📄 Pipeline Risk Report',
    items: [
      { glyph: '⬇', text: 'Once the Pipelines layer has loaded, an <strong>⬇ Report</strong> button appears in the Risk View row. Click it to generate a PDF report of all <span style="color:#e53935"><strong>High</strong></span> and <span style="color:#7b1fa2"><strong>Imminent</strong></span> risk features.' },
      { glyph: '🗺', text: 'Each page entry includes a <strong>minimap snapshot</strong> showing the target pipeline segment (coloured by risk) in context with surrounding pipes, plus metadata: Feature ID, Risk Level, Length, Diameter, and coordinates.' },
      { glyph: '⏳', text: 'A progress indicator at the top of the screen shows <em>Generating report… (N of M)</em> while the PDF is being assembled. The map remains fully interactive throughout.' },
      { glyph: '💾', text: 'The PDF downloads automatically when complete, named <em>pipeline-risk-report-YYYY-MM-DD.pdf</em>.' },
    ],
  },
  {
    heading: '🏢 GLS Offices',
    items: [
      { glyph: '📍', text: 'The <strong>GLS Offices</strong> panel lists the three GLS office locations: Stellenbosch (HQ), Pretoria, and Pietermaritzburg.' },
      { glyph: '☑', text: 'Click the coloured square to toggle a marker\'s visibility on the map.' },
      { glyph: '↗', text: 'Click the <u>office name</u> to fly the map directly to that location. Clicking the marker on the map opens a popup with the full address and telephone number.' },
    ],
  },
];

export class HelpModal {

  constructor() {
    this._backdrop = null;
    this._card     = null;
    this._built    = false;
  }

  /** Show the modal (builds DOM on first call). */
  show() {
    if (!this._built) this._build();
    document.body.appendChild(this._backdrop);
    // Allow one rAF so the element is in the DOM before adding the visible class
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this._backdrop.classList.add('help-modal-backdrop--visible');
        this._card.classList.add('help-modal-card--visible');
      });
    });
    document.addEventListener('keydown', this._onKeyDown);
  }

  /** Dismiss the modal and store the session flag. */
  hide() {
    sessionStorage.setItem(SESSION_KEY, '1');
    this._backdrop.classList.remove('help-modal-backdrop--visible');
    this._card.classList.remove('help-modal-card--visible');
    document.removeEventListener('keydown', this._onKeyDown);
    // Remove from DOM after the CSS transition ends
    this._backdrop.addEventListener('transitionend', () => {
      if (this._backdrop.parentNode) this._backdrop.parentNode.removeChild(this._backdrop);
    }, { once: true });
  }

  /** Returns true if the modal should be shown this session. */
  static shouldShow() {
    return !sessionStorage.getItem(SESSION_KEY);
  }

  // ── Private ───────────────────────────────────────────────────────────────

  _build() {
    // Backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'help-modal-backdrop';
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) this.hide();
    });

    // Card
    const card = document.createElement('div');
    card.className = 'help-modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', 'How to use this map');
    backdrop.appendChild(card);

    // Header
    const header = document.createElement('div');
    header.className = 'help-modal-header';
    header.innerHTML = `
      <div class="help-modal-title">Stellenbosch Water Infrastructure</div>
      <div class="help-modal-subtitle">How to use this map</div>`;
    card.appendChild(header);

    // Scrollable body
    const body = document.createElement('div');
    body.className = 'help-modal-body';
    body.innerHTML = SECTIONS.map(section => `
      <div class="help-modal-section">
        <h3 class="help-modal-section-heading">${section.heading}</h3>
        <ul class="help-modal-list">
          ${section.items.map(item => `
            <li class="help-modal-item">
              <span class="help-modal-glyph" aria-hidden="true">${item.glyph}</span>
              <span class="help-modal-text">${item.text}</span>
            </li>`).join('')}
        </ul>
      </div>`).join('');
    card.appendChild(body);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'help-modal-footer';
    const btn = document.createElement('button');
    btn.className = 'help-modal-btn';
    btn.textContent = 'Explore the map';
    btn.addEventListener('click', () => this.hide());
    footer.appendChild(btn);
    card.appendChild(footer);

    this._backdrop = backdrop;
    this._card     = card;
    this._built    = true;

    this._onKeyDown = e => {
      if (e.key === 'Escape') this.hide();
    };
  }
}
