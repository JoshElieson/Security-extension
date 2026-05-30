/**
 * WebGuard severity-based scoring.
 *
 * Overall score answers "should the user be concerned?" — not "how many items were detected?"
 */

export {
  SCORE_BASE,
  SCORE_CAPS,
  SCORE_WEIGHTS,
  SEVERITY_PENALTIES,
  clampScore,
  scoreToRiskLevel,
} from './config';

export { computeScore, getTopScoreFactors, placeholderScore } from './compute-score';
export { enrichDomainsWithTrackers } from './trackers';
