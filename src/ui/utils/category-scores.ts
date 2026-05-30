import { getOriginHost } from '../../shared/domains';
import type { ScanResult, ScoreCategory } from '../../shared/types';

export type SummaryImpactTier = 'neutral' | 'caution' | 'warning' | 'critical';

export function getSubScore(scan: ScanResult, category: ScoreCategory): number {
  const sub = scan.score.subScores?.find((s) => s.category === category);
  return sub?.score ?? scan.score.total;
}

export function getCookiesStorageScore(scan: ScanResult): number {
  const cookies = getSubScore(scan, 'cookies');
  const storage = getSubScore(scan, 'storage');
  return Math.round((cookies + storage) / 2);
}

export function scoreTone(score: number): 'low' | 'medium' | 'high' {
  if (score >= 80) return 'low';
  if (score >= 60) return 'medium';
  return 'high';
}

function impactTierFromDeduction(deduction: number): SummaryImpactTier {
  if (deduction <= 0) return 'neutral';
  if (deduction <= 4) return 'caution';
  if (deduction <= 12) return 'warning';
  return 'critical';
}

function sumScoreItemPoints(
  scan: ScanResult,
  filter: (item: ScanResult['score']['items'][number]) => boolean,
): number {
  return (scan.score?.items ?? [])
    .filter(filter)
    .reduce((sum, item) => sum + Math.abs(item.points), 0);
}

export function getSummaryImpactTier(
  scan: ScanResult,
  category: 'cookies' | 'permissions' | 'trackers' | 'scripts' | 'network' | 'security',
): SummaryImpactTier {
  const isHttps = scan.url.startsWith('https://');

  switch (category) {
    case 'cookies':
      return impactTierFromDeduction(
        sumScoreItemPoints(scan, (item) => item.category === 'cookie' || item.category === 'storage'),
      );
    case 'permissions':
      return impactTierFromDeduction(
        sumScoreItemPoints(scan, (item) => item.category === 'permission'),
      );
    case 'trackers':
      return impactTierFromDeduction(
        sumScoreItemPoints(scan, (item) => item.category === 'tracker'),
      );
    case 'scripts':
      return impactTierFromDeduction(
        sumScoreItemPoints(
          scan,
          (item) => item.category === 'third-party' && item.label.includes('script'),
        ),
      );
    case 'network':
      return impactTierFromDeduction(
        sumScoreItemPoints(
          scan,
          (item) => item.category === 'third-party' && item.label.includes('domain'),
        ),
      );
    case 'security': {
      const deduction =
        sumScoreItemPoints(
          scan,
          (item) => item.category === 'transport' || item.category === 'form',
        ) + (isHttps ? 0 : 10);
      return impactTierFromDeduction(deduction);
    }
    default:
      return 'neutral';
  }
}

export function scanHostname(scan: ScanResult): string {
  return getOriginHost(scan.url);
}
