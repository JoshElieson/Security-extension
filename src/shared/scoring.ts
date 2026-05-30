/** Re-export severity-based scoring used by the background scan pipeline. */
export {
  SCORE_BASE,
  SCORE_WEIGHTS,
  computeScore,
  enrichDomainsWithTrackers,
  getTopScoreFactors,
  placeholderScore,
  scoreToRiskLevel,
} from './scoring/index';
