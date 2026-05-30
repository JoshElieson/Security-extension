import type { FormFinding } from '../../shared/types';
import { truncateUrl } from './shared';
import { CollapsibleSection } from './CollapsibleSection';

interface FormsPanelProps {
  forms: FormFinding[];
  score?: number;
}

export function FormsPanel({ forms, score }: FormsPanelProps) {
  const hint = forms.length === 0 ? 'None on page' : undefined;

  return (
    <CollapsibleSection title="Form risk" score={score} hint={hint} count={forms.length}>
      {forms.length === 0 ? (
        <p className="empty">No HTML forms detected on this page.</p>
      ) : (
        forms.map((form, i) => (
          <article key={`${form.action}-${i}`} className="risk-item">
            <div className="risk-title-row">
              <span className={`severity ${form.riskLevel ?? 'low'}`}>{form.riskLevel ?? 'low'}</span>
              <span className="risk-title">{form.formType ?? 'Form'}</span>
            </div>
            <p className="risk-desc">
              Fields: {form.fieldTypes.join(', ') || 'none'} · Method: {form.method}
            </p>
            <p className="risk-evidence">
              Submit: {truncateUrl(form.action, 52)} · HTTPS: {form.isSecureAction ? 'yes' : 'no'} · Hidden: {form.hiddenInputCount ?? 0} · Third-party: {form.submitsToThirdParty ? 'yes' : 'no'}
            </p>
          </article>
        ))
      )}
    </CollapsibleSection>
  );
}
