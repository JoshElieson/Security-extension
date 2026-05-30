import type { DomainSummary } from '../../shared/types';

interface Props {
  domains: DomainSummary[];
}

export function DomainSummaryPanel({ domains }: Props) {
  const thirdParty = domains.filter((d) => d.isThirdParty);

  return (
    <section className="section">
      <div className="section-header">
        <span>Third-Party Domains</span>
        <span className="section-count">{thirdParty.length}</span>
      </div>
      <div className="section-body">
        {thirdParty.length === 0 ? (
          <p className="empty">No third-party domains detected.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Host</th>
                <th>Req</th>
              </tr>
            </thead>
            <tbody>
              {thirdParty.map((d) => (
                <tr key={d.host}>
                  <td className="mono">
                    {d.host}
                    {d.isTrackerLike && <span className="tag tracker">tracker</span>}
                  </td>
                  <td>{d.requestCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
