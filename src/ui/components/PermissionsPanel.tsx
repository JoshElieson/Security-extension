import type { PermissionFinding } from '../../shared/types';
import { CollapsibleSection } from './CollapsibleSection';

interface PermissionsPanelProps {
  permissions: PermissionFinding[];
  score?: number;
  embedded?: boolean;
}

export function PermissionsPanel({
  permissions,
  score,
  embedded = false,
}: PermissionsPanelProps) {
  const high = permissions.filter((p) => p.riskLevel === 'high' || p.riskLevel === 'critical').length;
  const hint =
    permissions.length === 0
      ? 'None detected'
      : high > 0
        ? `${high} high-risk`
        : undefined;

  const content =
    permissions.length === 0 ? (
      <p className="empty">No sensitive browser permissions or APIs detected.</p>
    ) : (
      permissions.map((perm) => (
        <article key={perm.name} className="risk-item">
          <div className="risk-title-row">
            <span className={`severity ${perm.riskLevel}`}>{perm.riskLevel}</span>
            <span className="risk-title">{perm.name}</span>
          </div>
          <p className="risk-desc">{perm.whyItMatters}</p>
          <p className="risk-evidence">
            State: {perm.state ?? 'detected'} · {perm.source}
          </p>
        </article>
      ))
    );

  if (embedded) {
    return content;
  }

  return (
    <CollapsibleSection title="Permission audit" score={score} hint={hint} count={permissions.length}>
      {content}
    </CollapsibleSection>
  );
}
