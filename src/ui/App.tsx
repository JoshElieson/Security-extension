import { useScan } from './hooks/useScan';
import { EmptyState, LoadingState, ErrorState } from './components/StatePanels';
import {
  StatusCard,
  isNoScanYetError,
  isRestrictedPageError,
  type DisplayStatus,
} from './components/StatusCard';
import { PrimaryResultCard } from './components/PrimaryResultCard';
import { SiteSummaryCard } from './components/SiteSummaryCard';
import { LoadingSpinnerIcon, RefreshIcon, SettingsIcon } from './components/HeaderIcons';

function resolveDisplayStatus(
  loading: boolean,
  scan: ReturnType<typeof useScan>['scan'],
  error: string | undefined,
  isInternalPage: boolean,
): DisplayStatus {
  if (isInternalPage) return 'blocked';
  if (loading) return 'scanning';
  if (scan) return 'complete';
  if (error && !isNoScanYetError(error)) return 'error';
  return 'not-scanned';
}

export default function App() {
  const { scan, loading, error, tabUrl, startScan, scanning } = useScan();

  const isInternalPage = Boolean(
    tabUrl?.startsWith('chrome://') || tabUrl?.startsWith('chrome-extension://'),
  );

  const displayStatus = resolveDisplayStatus(loading || scanning, scan, error, isInternalPage);
  const hasRealError = Boolean(error && !isNoScanYetError(error) && !scan && !loading && !scanning);
  const showEmptyState = !loading && !scanning && !scan && !isInternalPage && !hasRealError;

  return (
    <div className="dashboard">
      <header className="dashboard-header dashboard-header--compact">
        <div className="header-copy">
          <h1 className="brand-name">
            <span className="brand-name-bold">Web</span>
            <span className="brand-name-regular">Guard</span>
          </h1>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            title="settings"
            aria-label="Settings"
          >
            <SettingsIcon />
          </button>
          <button
            type="button"
            className="icon-btn scan-btn"
            onClick={() => void startScan()}
            disabled={loading || scanning || isInternalPage}
            aria-busy={loading || scanning}
            title={loading || scanning ? 'Scanning' : 'Rescan'}
            aria-label={loading || scanning ? 'Scanning' : 'Rescan'}
          >
            {loading || scanning ? (
              <LoadingSpinnerIcon className="icon-btn-spinner" />
            ) : (
              <RefreshIcon />
            )}
          </button>
        </div>
      </header>

      <StatusCard status={displayStatus} scan={scan} error={error} tabUrl={tabUrl} />

      <section className="results-area" aria-label="Scan results">
        {loading || scanning ? <LoadingState /> : null}

        {hasRealError ? (
          <ErrorState
            message={error ?? ''}
            restricted={isRestrictedPageError(error)}
            onRetry={() => void startScan()}
          />
        ) : null}

        {showEmptyState ? <EmptyState onScan={() => void startScan()} /> : null}

        {!loading && !scanning && scan ? (
          <div className="scan-results-compact">
            <PrimaryResultCard scan={scan} />
            <SiteSummaryCard scan={scan} />
          </div>
        ) : null}
      </section>
    </div>
  );
}
