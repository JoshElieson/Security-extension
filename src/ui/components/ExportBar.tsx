import type { ScanResult } from '../../shared/types';
import {
  downloadFile,
  exportFilename,
  exportReportAsHtml,
  exportReportAsJson,
  exportReportAsMarkdown,
} from '../../shared/export-report';

interface Props {
  scan: ScanResult;
}

export function ExportBar({ scan }: Props) {
  const exportJson = () => {
    downloadFile(exportReportAsJson(scan), exportFilename(scan, 'json'), 'application/json');
  };

  const exportHtml = () => {
    downloadFile(exportReportAsHtml(scan), exportFilename(scan, 'html'), 'text/html');
  };

  const exportMarkdown = () => {
    downloadFile(exportReportAsMarkdown(scan), exportFilename(scan, 'md'), 'text/markdown');
  };

  return (
    <div className="export-bar">
      <button type="button" onClick={exportJson}>
        Export JSON
      </button>
      <button type="button" onClick={exportHtml}>
        Export HTML
      </button>
      <button type="button" onClick={exportMarkdown}>
        Export Markdown
      </button>
    </div>
  );
}
