import type { TimelineEvent } from '../../shared/types';
import { RISK_COPY } from '../../shared/risk-copy';
import { CollapsibleSection } from './CollapsibleSection';

interface TimelineProps {
  events: TimelineEvent[];
}

export function Timeline({ events }: TimelineProps) {
  return (
    <CollapsibleSection title={RISK_COPY.timelineTitle} count={events.length}>
      {events.length === 0 ? (
        <p className="empty">No timeline events recorded.</p>
      ) : (
        <div className="timeline-list">
          {events.map((event) => (
            <div key={event.id} className="timeline-item">
              <span className="timeline-time">{new Date(event.timestamp).toLocaleTimeString()}</span>
              <div>
                <div>{event.label}</div>
                {event.detail && (
                  <div className="timeline-detail">{event.detail}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </CollapsibleSection>
  );
}
