import type { TimelineEvent } from '../../shared/types';

interface Props {
  events: TimelineEvent[];
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function TimelinePanel({ events }: Props) {
  const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);

  return (
    <details className="section collapsible">
      <summary className="section-header">
        <span>Timeline</span>
        <span className="section-count">{events.length}</span>
      </summary>
      <div className="section-body">
        {sorted.length === 0 ? (
          <p className="empty">No timeline events recorded.</p>
        ) : (
          sorted.map((e) => (
            <div key={e.id} className="timeline-item">
              <span className="timeline-time">{formatTime(e.timestamp)}</span>
              <div>
                <strong>{e.label}</strong>
                {e.detail && <div className="risk-evidence">{e.detail}</div>}
              </div>
            </div>
          ))
        )}
      </div>
    </details>
  );
}
