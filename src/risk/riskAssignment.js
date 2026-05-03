/**
 * Pure data function — no Leaflet dependency.
 *
 * Properties written here use the underscore prefix (_riskLevel) to signal
 * that they are synthetic/computed, not sourced from the original dataset.
 * This makes it easy to strip or re-compute them without touching real fields.
 */

/**
 * Assigns a `_riskLevel` property to every feature in the collection using
 * a weighted random draw against riskConfig.weights.
 *
 * Weights are normalised internally so they need not sum to exactly 1.
 *
 * @param {GeoJSON.FeatureCollection} featureCollection  Mutated in place.
 * @param {{ levels: string[], weights: number[] }} riskConfig
 * @returns {GeoJSON.FeatureCollection}  The same object, for chaining.
 */
export function assignRiskLevels(featureCollection, riskConfig) {
  const { levels, weights } = riskConfig;
  const total = weights.reduce((sum, w) => sum + w, 0);

  for (const feature of featureCollection.features) {
    let r = Math.random() * total;
    let assigned = levels[levels.length - 1]; // fallback: last level
    for (let i = 0; i < levels.length; i++) {
      r -= weights[i];
      if (r <= 0) { assigned = levels[i]; break; }
    }
    feature.properties._riskLevel = assigned;
  }

  return featureCollection;
}
