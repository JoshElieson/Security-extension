import type { StorageSummary } from '../../shared/types';

interface Props {
  storage: StorageSummary;
}

export function StorageTable({ storage }: Props) {
  return (
    <section className="section">
      <div className="section-header">
        <span>Storage</span>
        <span className="section-count">
          {storage.localStorageKeys.length + storage.sessionStorageKeys.length} keys
        </span>
      </div>
      <div className="section-body">
        <p style={{ fontSize: '0.78rem', marginBottom: '0.5rem' }}>
          <strong>localStorage</strong> ({storage.localStorageKeys.length})
          {storage.estimatedLocalStorageBytes != null && (
            <span className="tag">~{storage.estimatedLocalStorageBytes} B</span>
          )}
        </p>
        {storage.localStorageKeys.length > 0 ? (
          <p className="mono" style={{ marginBottom: '0.65rem' }}>
            {storage.localStorageKeys.join(', ')}
          </p>
        ) : (
          <p className="empty" />
        )}
        <p style={{ fontSize: '0.78rem', marginBottom: '0.35rem' }}>
          <strong>sessionStorage</strong> ({storage.sessionStorageKeys.length})
        </p>
        {storage.sessionStorageKeys.length > 0 ? (
          <p className="mono">{storage.sessionStorageKeys.join(', ')}</p>
        ) : (
          <p className="empty">No sessionStorage keys.</p>
        )}
      </div>
    </section>
  );
}
