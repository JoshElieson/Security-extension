import type { ScanResult } from '../../shared/types';
import {
  getCookiesStorageScore,
  getSubScore,
} from '../utils/category-scores';
import { NetworkPanel } from './NetworkPanel';
import { CookieStoragePanel } from './CookieStoragePanel';
import { PermissionsPanel } from './PermissionsPanel';
import { FormsPanel } from './FormsPanel';
import { Timeline } from './Timeline';

interface DetailsBreakdownProps {
  scan: ScanResult;
}

export function DetailsBreakdown({ scan }: DetailsBreakdownProps) {
  return (
    <section className="site-results" aria-label="Detailed scan breakdown">
      <div className="category-sections">
        <CookieStoragePanel
          cookies={scan.cookies}
          storage={scan.storage}
          score={getCookiesStorageScore(scan)}
        />
        <NetworkPanel scan={scan} score={getSubScore(scan, 'network')} />
        <PermissionsPanel permissions={scan.permissions} score={getSubScore(scan, 'permissions')} />
        <FormsPanel forms={scan.forms} score={getSubScore(scan, 'forms')} />
        <Timeline events={scan.timeline} />
      </div>
    </section>
  );
}
