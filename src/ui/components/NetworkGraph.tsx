import { useMemo, useState } from 'react';
import type { DomainSummary, ScanResult } from '../../shared/types';
import { DOMAIN_CATEGORY_LABELS, RISK_COPY } from '../../shared/risk-copy';
import { normalizeHost } from '../../shared/domains';

interface NetworkGraphProps {
  scan: ScanResult;
}

const CATEGORY_COLORS: Record<string, string> = {
  analytics: '#7b9fd4',
  ads: '#d4a054',
  cdn: '#6bb8a0',
  social: '#9b8fd4',
  payment: '#d47b9f',
  api: '#5b8def',
  unknown: '#6b7385',
  center: '#5b8def',
};

export function NetworkGraph({ scan }: NetworkGraphProps) {
  const [selected, setSelected] = useState<DomainSummary | null>(null);
  const centerHost = normalizeHost(scan.origin || scan.url);
  const thirdParty = useMemo(
    () => scan.domains.filter((d) => d.isThirdParty).slice(0, 12),
    [scan.domains],
  );

  if (thirdParty.length === 0) {
    return (
      <section className="section">
        <div className="section-header">{RISK_COPY.graphTitle}</div>
        <div className="section-body">
          <p className="empty">{RISK_COPY.graphEmpty}</p>
        </div>
      </section>
    );
  }

  const maxRequests = Math.max(...thirdParty.map((d) => d.requestCount), 1);

  return (
    <section className="section">
      <div className="section-header">{RISK_COPY.graphTitle}</div>
      <div className="section-body">
        <div className="graph-wrap">
          <svg viewBox="0 0 400 320" className="graph-svg" role="img" aria-label="Third-party domain graph">
            <circle cx={200} cy={160} r={28} fill={CATEGORY_COLORS.center} opacity={0.9} />
            <text x={200} y={165} textAnchor="middle" fill="#e8edf4" fontSize={10}>
              {centerHost.slice(0, 14)}
            </text>
            {thirdParty.map((domain, i) => {
              const angle = (i / thirdParty.length) * Math.PI * 2 - Math.PI / 2;
              const x = 200 + Math.cos(angle) * 120;
              const y = 160 + Math.sin(angle) * 120;
              const r = 8 + (domain.requestCount / maxRequests) * 14;
              const stroke = Math.max(1, (domain.requestCount / maxRequests) * 4);
              const cat = domain.category ?? 'unknown';
              return (
                <g key={domain.host} onClick={() => setSelected(domain)} style={{ cursor: 'pointer' }}>
                  <line
                    x1={200}
                    y1={160}
                    x2={x}
                    y2={y}
                    stroke="rgba(154,163,181,0.4)"
                    strokeWidth={stroke}
                  />
                  <circle cx={x} cy={y} r={r} fill={CATEGORY_COLORS[cat] ?? CATEGORY_COLORS.unknown} />
                  <text x={x} y={y + r + 10} textAnchor="middle" fill="#9aa3b5" fontSize={8}>
                    {domain.host.slice(0, 16)}
                  </text>
                </g>
              );
            })}
          </svg>

          {selected ? (
            <aside className="graph-detail">
              <h3>{selected.host}</h3>
              <p><strong>Category:</strong> {DOMAIN_CATEGORY_LABELS[selected.category ?? 'unknown']}</p>
              <p><strong>Requests:</strong> {selected.requestCount}</p>
              <p><strong>Tracker-like:</strong> {selected.isTrackerLike ? 'Yes' : 'No'}</p>
              <p><strong>Types:</strong> {Object.keys(selected.resourceTypeCounts ?? {}).join(', ') || '—'}</p>
              <button type="button" onClick={() => setSelected(null)}>Close</button>
            </aside>
          ) : (
            <p className="empty" style={{ marginTop: 8 }}>
              Click a domain node for details. Node size and edge thickness reflect request volume.
            </p>
          )}
        </div>
      </div>
      <style>{`
        .graph-wrap { display: flex; flex-direction: column; gap: 0.5rem; }
        .graph-svg { width: 100%; height: auto; background: var(--surface-2); border-radius: 8px; }
        .graph-detail {
          background: var(--surface-2);
          border-radius: 8px;
          padding: 0.75rem;
          font-size: 0.78rem;
        }
        .graph-detail h3 { font-size: 0.85rem; margin-bottom: 0.35rem; word-break: break-all; }
        .graph-detail p { color: var(--muted); margin: 0.2rem 0; }
        .graph-detail button { margin-top: 0.5rem; font-size: 0.75rem; }
      `}</style>
    </section>
  );
}
