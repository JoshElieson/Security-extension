import { RISK_COPY } from '../../shared/risk-copy';

interface EmptyStateProps {
  onScan: () => void;
}

export function EmptyState({ onScan }: EmptyStateProps) {
  return (
    <div className="state-panel state-panel--empty">
      <h2>{RISK_COPY.emptyTitle}</h2>
      <p>{RISK_COPY.emptyDescription}</p>
      <button type="button" className="btn-primary" onClick={onScan}>
        {RISK_COPY.emptyCta}
      </button>
    </div>
  );
}

export function LoadingState() {
  return (
    <div className="state-panel state-panel--loading">
      <h2>{RISK_COPY.loadingTitle}</h2>
      <p>{RISK_COPY.loadingDescription}</p>
      <div className="skeleton skeleton-lg" />
      <div className="skeleton skeleton-sm" />
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  restricted?: boolean;
  onRetry: () => void;
}

export function ErrorState({ message, restricted, onRetry }: ErrorStateProps) {
  const description = restricted
    ? RISK_COPY.errorRestrictedDescription
    : message || RISK_COPY.errorGenericDescription;

  return (
    <div className="state-panel state-panel--error">
      <h2>{RISK_COPY.errorTitle}</h2>
      <p>{description}</p>
      <button type="button" className="btn-primary" onClick={onRetry}>
        {restricted ? RISK_COPY.errorCta : RISK_COPY.errorRetryCta}
      </button>
    </div>
  );
}
