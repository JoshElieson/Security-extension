import type { NetworkRequestRecord } from '../../shared/types';

interface Props {
  requests: NetworkRequestRecord[];
  limit?: number;
}

export function NetworkTable({ requests, limit = 12 }: Props) {
  const shown = requests.slice(-limit).reverse();

  return (
    <details className="section collapsible">
      <summary className="section-header">
        <span>Network Requests</span>
        <span className="section-count">{requests.length}</span>
      </summary>
      <div className="section-body">
        {shown.length === 0 ? (
          <p className="empty">No requests captured yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Type</th>
                <th>URL</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.requestId}>
                  <td>
                    <span className="tag">{r.resourceType}</span>
                    {r.isThirdParty && <span className="tag third-party">3rd</span>}
                    {!r.isSecure && <span className="tag tracker">http</span>}
                  </td>
                  <td className="mono">{r.url}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </details>
  );
}
