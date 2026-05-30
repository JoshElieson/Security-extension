import type { ScanResult } from '../../shared/types';
import { truncateUrl } from './shared';

interface ScriptsPanelProps {
  scan: ScanResult;
}

export function ScriptsPanel({ scan }: ScriptsPanelProps) {
  const { scripts, forms } = scan;

  if (scripts.length === 0 && forms.length === 0) {
    return <p className="empty">No scripts or forms detected on this page.</p>;
  }

  return (
    <>
      <h3 className="section-subtitle">Scripts ({scripts.length})</h3>
      {scripts.length === 0 ? (
        <p className="muted">No script tags detected.</p>
      ) : (
        <ul className="detail-list">
          {scripts.map((script, i) => (
            <li key={`${script.src ?? 'inline'}-${i}`} className="detail-list-item">
              <span className="mono detail-list-primary">
                {script.src ? truncateUrl(script.src, 48) : 'Inline script'}
              </span>
              <span className="detail-list-meta">
                {script.isThirdParty ? 'Third-party' : 'First-party'}
                {script.async ? ' · async' : ''}
              </span>
            </li>
          ))}
        </ul>
      )}

      <h3 className="section-subtitle">Forms ({forms.length})</h3>
      {forms.length === 0 ? (
        <p className="muted">No HTML forms detected.</p>
      ) : (
        <ul className="detail-list">
          {forms.map((form, i) => (
            <li key={`${form.action}-${i}`} className="detail-list-item">
              <span className="detail-list-primary">{form.formType ?? 'Form'}</span>
              <span className="detail-list-meta">
                {form.method.toUpperCase()} · {form.fieldTypes.join(', ') || 'no fields'}
                {form.submitsToThirdParty ? ' · third-party submit' : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
