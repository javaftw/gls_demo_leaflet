/**
 * Generates a PDF report of high and imminent risk pipeline features.
 * Each qualifying feature gets a minimap snapshot (via leaflet-image) plus
 * a metadata block, laid out on A4 pages.
 *
 * Depends on browser globals loaded via CDN:
 *   turf         — @turf/turf
 *   leafletImage — leaflet-image
 *   jspdf        — jsPDF UMD (access via window.jspdf.jsPDF)
 *
 * @module reports/PipelineRiskReport
 */

/**
 * Recursively coerce coordinate values to finite numbers.
 * Guards against strings, undefined, Infinity, and NaN.
 */
function _parseCoords(c) {
  if (!Array.isArray(c)) {
    const n = Number(c);
    return isFinite(n) ? n : 0;
  }
  if (!Array.isArray(c[0])) {
    return c.map(v => { const n = Number(v); return isFinite(n) ? n : 0; });
  }
  return c.map(_parseCoords);
}

function _normalizeFC(fc) {
  return {
    ...fc,
    features: fc.features.map(f => ({
      ...f,
      geometry: f.geometry
        ? { ...f.geometry, coordinates: _parseCoords(f.geometry.coordinates) }
        : f.geometry,
    })),
  };
}

/**
 * Returns true only if the feature has at least one real coordinate ring.
 * Filters out the ~64% of pipeline records that have "coordinates": [] in
 * the source dataset — these are null/incomplete GIS records with length_m 0.
 */
function _hasGeometry(feature) {
  const coords = feature.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length === 0) return false;
  // MultiLineString: outer array must contain at least one non-empty ring
  if (Array.isArray(coords[0])) return coords.some(r => Array.isArray(r) && r.length > 0);
  return true;
}

/**
 * Turf-independent fallback: returns the first numeric [lng, lat] pair
 * found anywhere in a geometry's coordinate tree.
 */
function _firstCoordPair(geometry) {
  if (!geometry?.coordinates) return [0, 0];
  let c = geometry.coordinates;
  while (Array.isArray(c[0])) c = c[0];
  const lng = Number(c[0]);
  const lat = Number(c[1]);
  return [isFinite(lng) ? lng : 0, isFinite(lat) ? lat : 0];
}

/**
 * Composite the leaflet-image canvas onto a solid black background canvas
 * so the PDF always shows vectors on black regardless of transparency.
 */
function _onBlack(src) {
  const dst = document.createElement('canvas');
  dst.width  = src.width;
  dst.height = src.height;
  const ctx = dst.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, dst.width, dst.height);
  ctx.drawImage(src, 0, 0);
  return dst;
}

export class PipelineRiskReport {
  /**
   * @param {object} featureCollection  Full pipeline GeoJSON with _riskLevel on each feature
   * @param {L.Map}  map                Visible map — read-only, never modified
   */
  constructor(featureCollection, map) {
    this._fc  = featureCollection;
    this._map = map;
  }

  async generate() {
    // Normalise coordinate types once — Turf validates strictly
    const fc = _normalizeFC(this._fc);

    const targets = fc.features.filter(f =>
      _hasGeometry(f) &&
      (f.properties._riskLevel === 'high' || f.properties._riskLevel === 'imminent')
    );

    if (targets.length === 0) {
      alert('No high or imminent risk features found in the current dataset.');
      return;
    }

    // Diameter range — mirrors the weight logic in pipelines.js
    const diams   = fc.features.map(f => f.properties?.diameter_mm).filter(d => d != null);
    const minDiam = diams.length ? Math.min(...diams) : 50;
    const maxDiam = diams.length ? Math.max(...diams) : 225;

    const lineWeight = feature => {
      const d = feature.properties?.diameter_mm;
      if (d == null || minDiam === maxDiam) return 2;
      return Math.round((1 + 3 * (d - minDiam) / (maxDiam - minDiam)) * 10) / 10;
    };

    // Progress indicator
    const progress = this._createProgress(targets.length);

    // Hidden map — single instance, preferCanvas so leaflet-image reads a <canvas> directly
    const container = document.createElement('div');
    container.style.cssText =
      'position:absolute;left:-9999px;top:-9999px;width:400px;height:300px;';
    document.body.appendChild(container);

    const hiddenMap = L.map(container, {
      zoomControl:        false,
      attributionControl: false,
      preferCanvas:       true,
    });
    // container IS the .leaflet-container — inline style overrides the #ddd default
    container.style.background = '#000000';

    // jsPDF
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('portrait', 'mm', 'a4');

    const PAGE_H = 297;
    const MARGIN = 15;
    const IMG_W  = 80;
    const IMG_H  = 60;
    const ROW_H  = IMG_H + 8;           // 68 mm per row
    const META_X = MARGIN + IMG_W + 6;  // 101 mm from left edge

    // ── Page 1 header ─────────────────────────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(24, 41, 88);
    doc.text('Pipeline Risk Report — High & Imminent Features', MARGIN, MARGIN + 7);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(130, 130, 130);
    doc.text(`Generated: ${new Date().toLocaleString()}`, MARGIN, MARGIN + 14);

    let y = MARGIN + 24;

    // ── Per-feature rows ──────────────────────────────────────────────────────
    for (let i = 0; i < targets.length; i++) {
      progress.update(i + 1);

      const feature = targets[i];
      const level   = feature.properties._riskLevel;

      if (y + IMG_H > PAGE_H - MARGIN) {
        doc.addPage();
        y = MARGIN;
      }

      // 100 m buffer around the target feature
      let buffer = feature;
      try { buffer = turf.buffer(feature, 100, { units: 'meters' }); } catch { /* use feature */ }

      // All pipeline features with real geometry that intersect the buffer
      const contextFeatures = fc.features.filter(f => {
        if (!_hasGeometry(f)) return false;
        try { return turf.booleanIntersects(buffer, f); } catch { return false; }
      });

      // ── Hidden-map render ──────────────────────────────────────────────────
      hiddenMap.eachLayer(l => hiddenMap.removeLayer(l));

      // Contextual network — medium grey
      L.geoJSON(
        { type: 'FeatureCollection', features: contextFeatures },
        { style: f => ({ color: '#888888', weight: lineWeight(f), opacity: 0.8, fill: false }) }
      ).addTo(hiddenMap);

      // Target feature on top — coloured by risk level; keep reference for fallback fitBounds
      const targetColor = level === 'imminent' ? '#7b1fa2' : '#e53935';
      const targetLayer = L.geoJSON(feature, {
        style: { color: targetColor, weight: lineWeight(feature) + 0.5, opacity: 1, fill: false },
      });
      targetLayer.addTo(hiddenMap);

      // Fit to buffer extent; fall back to the target layer's own Leaflet bounds
      let fitDone = false;
      try {
        const bbox = turf.bbox(buffer);
        hiddenMap.fitBounds([[bbox[1], bbox[0]], [bbox[3], bbox[2]]], { padding: [16, 16] });
        fitDone = true;
      } catch { /* try fallback */ }

      if (!fitDone) {
        try {
          const bounds = targetLayer.getBounds();
          if (bounds.isValid()) hiddenMap.fitBounds(bounds, { padding: [40, 40] });
        } catch { /* map will render wherever it is */ }
      }

      // Let Leaflet finish rendering vectors (no tiles to wait on)
      await new Promise(resolve => setTimeout(resolve, 200));

      // Capture via leaflet-image, then composite onto solid black for the PDF
      const rawCanvas = await new Promise((resolve, reject) =>
        leafletImage(hiddenMap, (err, c) => (err ? reject(err) : resolve(c)))
      );

      // ── PDF: image ────────────────────────────────────────────────────────
      doc.addImage(_onBlack(rawCanvas).toDataURL('image/png'), 'PNG', MARGIN, y, IMG_W, IMG_H);

      // ── PDF: metadata block ───────────────────────────────────────────────
      // Try turf.centroid → turf.bbox midpoint → raw first coordinate pair
      let lng, lat;
      try {
        const centroid = turf.centroid(feature);
        [lng, lat]     = centroid.geometry.coordinates;
        if (!isFinite(lng) || !isFinite(lat)) throw new Error('non-finite centroid');
      } catch {
        try {
          const bbox = turf.bbox(feature);
          lng = (bbox[0] + bbox[2]) / 2;
          lat = (bbox[1] + bbox[3]) / 2;
          if (!isFinite(lng) || !isFinite(lat)) throw new Error('non-finite bbox');
        } catch {
          [lng, lat] = _firstCoordPair(feature.geometry);
        }
      }

      const props   = feature.properties;
      const fid     = props.fid ?? props.id ?? (i + 1);
      const lengthM = props.length_m    != null ? Number(props.length_m).toFixed(2) : 'N/A';
      const diamMm  = props.diameter_mm != null ? String(props.diameter_mm)         : 'N/A';

      const metaRows = [
        { label: 'Feature ID:',  value: String(fid),  risk: false },
        { label: 'Risk Level:',  value: level.charAt(0).toUpperCase() + level.slice(1), risk: true },
        { label: 'Length:',      value: `${lengthM} m`,   risk: false },
        { label: 'Diameter:',    value: `${diamMm} mm`,   risk: false },
        { label: 'Longitude:',   value: lng.toFixed(6),   risk: false },
        { label: 'Latitude:',    value: lat.toFixed(6),   risk: false },
      ];

      // Vertically centre the 6-row block (6 × 7 mm = 42 mm) within IMG_H
      let ry = y + (IMG_H - metaRows.length * 7) / 2;

      metaRows.forEach(({ label, value, risk }) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        doc.text(label, META_X, ry);

        doc.setFont('helvetica', 'normal');
        if (risk) {
          const [r, g, b] = level === 'imminent' ? [123, 31, 162] : [229, 57, 53];
          doc.setTextColor(r, g, b);
        } else {
          doc.setTextColor(40, 40, 40);
        }
        doc.text(value, META_X + 24, ry);
        doc.setTextColor(40, 40, 40);

        ry += 7;
      });

      // Thin separator line below each row
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, y + IMG_H + 3, 210 - MARGIN, y + IMG_H + 3);

      y += ROW_H;
    }

    // ── Cleanup & download ────────────────────────────────────────────────────
    progress.remove();
    hiddenMap.remove();
    container.remove();

    doc.save(`pipeline-risk-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  }

  _createProgress(total) {
    const el = document.createElement('div');
    el.className = 'report-progress';
    el.textContent = `Generating report… (0 of ${total})`;
    document.body.appendChild(el);
    return {
      update: n => { el.textContent = `Generating report… (${n} of ${total})`; },
      remove: () => { el.parentNode?.removeChild(el); },
    };
  }
}
