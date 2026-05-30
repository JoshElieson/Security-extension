import type { DomainSummary } from '../types';

import { isTrackerLike } from '../tracker-list';



export function enrichDomainsWithTrackers(domains: DomainSummary[]): DomainSummary[] {

  return domains.map((d) => ({

    ...d,

    isTrackerLike: d.isTrackerLike ?? isTrackerLike(d.host),

  }));

}

