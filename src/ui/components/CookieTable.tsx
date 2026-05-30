import type { CookieRecord } from '../../shared/types';

interface Props {
  cookies: CookieRecord[];
}

function flagClass(ok: boolean): string {
  return ok ? 'flag ok' : 'flag bad';
}

export function CookieTable({ cookies }: Props) {
  return (
    <section className="section">
      <div className="section-header">
        <span>Cookies</span>
        <span className="section-count">{cookies.length}</span>
      </div>
      <div className="section-body">
        {cookies.length === 0 ? (
          <p className="empty">No cookies found for this origin.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Flags</th>
              </tr>
            </thead>
            <tbody>
              {cookies.map((c) => (
                <tr key={`${c.name}-${c.domain}`}>
                  <td className="mono">{c.name}</td>
                  <td>
                    <span className={flagClass(c.secure)} title="Secure" />
                    <span className={flagClass(c.httpOnly)} title="HttpOnly" />
                    <span
                      className={c.sameSite === 'strict' || c.sameSite === 'lax' ? 'flag ok' : 'flag warn'}
                      title={`SameSite: ${c.sameSite}`}
                    />
                    <span className="tag">{c.sameSite}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
