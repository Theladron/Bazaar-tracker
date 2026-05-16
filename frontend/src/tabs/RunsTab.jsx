import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

function Badge({ outcome }) {
  if (outcome === 'win') return <span className="badge win">Win</span>;
  if (outcome === 'loss') return <span className="badge loss">Loss</span>;
  return <span className="badge neutral">Incomplete</span>;
}

export function RunsTab() {
  const limit = 10;

  const [runs, setRuns] = useState([]);
  const [nextOffset, setNextOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [selectedId, setSelectedId] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState(null);

  const fetchRuns = useCallback(
    async ({ offsetToUse, append }) => {
      const data = await api.getRunsPage({ limit, offset: offsetToUse });
      const rows = Array.isArray(data?.runs) ? data.runs : [];

      if (append) {
        setRuns((prev) => [...prev, ...rows]);
      } else {
        setRuns(rows);
      }

      setNextOffset(offsetToUse + rows.length);
      setHasMore(rows.length === limit);

      return rows.length;
    },
    [limit],
  );

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setLoadingInitial(true);
      setError(null);
      try {
        await fetchRuns({ offsetToUse: 0, append: false });
      } catch (e) {
        if (!cancelled) setError(String(e.message ?? e));
      } finally {
        if (!cancelled) setLoadingInitial(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [fetchRuns]);

  async function handleLoadMore() {
    setLoadingMore(true);
    setError(null);
    try {
      await fetchRuns({ offsetToUse: nextOffset, append: true });
    } catch (e) {
      setError(String(e.message ?? e));
    } finally {
      setLoadingMore(false);
    }
  }

  async function openDetail(runId) {
    setSelectedId(runId);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const d = await api.getRunDetail(runId);
      setDetail(d);
    } catch (e) {
      setDetailError(String(e.message ?? e));
    } finally {
      setDetailLoading(false);
    }
  }

  function closeDetail() {
    setSelectedId(null);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(false);
  }

  return (
    <section className="panel stack">
      <h2>Runs</h2>
      <p className="muted">
        Finished runs newest first · click any row for the full fight breakdown.
      </p>

      {error ? <p className="banner error">{error}</p> : null}

      {loadingInitial ? (
        <p className="muted">Loading…</p>
      ) : runs.length === 0 ? (
        <p className="muted">No ended runs yet. End a run to see it listed here.</p>
      ) : (
        <>
          <div className="table-scroll wide">
            <table className="nice-table clickable">
              <thead>
                <tr>
                  <th>Hero</th>
                  <th>Started</th>
                  <th>Ended</th>
                  <th>Overall</th>
                  <th># Fights</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((run) => (
                  <tr key={run.id} onClick={() => openDetail(run.id)}>
                    <td>
                      <strong>{run.myHero}</strong>
                    </td>
                    <td>{new Date(run.startedAt).toLocaleString()}</td>
                    <td>{run.endedAt ? new Date(run.endedAt).toLocaleString() : '–'}</td>
                    <td>
                      <Badge outcome={run.overallResult} />
                    </td>
                    <td>{run.fightCount ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button
            type="button"
            className="btn ghost"
            disabled={!hasMore || loadingMore}
            onClick={handleLoadMore}
          >
            {loadingMore ? 'Loading…' : hasMore ? 'Load next 10' : 'No more runs'}
          </button>
        </>
      )}

      {selectedId ? (
        <div className="modal-backdrop" role="presentation" onClick={closeDetail}>
          <dialog className="modal" open aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <header className="modal-header">
              <h3>{detail?.run?.myHero ?? 'Run detail'}</h3>
              <button type="button" className="btn ghost tiny" onClick={closeDetail}>
                Close
              </button>
            </header>

            {detailLoading ? (
              <p className="muted">Loading detailed run…</p>
            ) : detailError ? (
              <p className="banner error">{detailError}</p>
            ) : detail ? (
              <>
                <div className="meta-grid">
                  <div>
                    <div className="muted">Overall result</div>
                    <Badge outcome={detail.run.overallResult} />
                  </div>
                  <div>
                    <div className="muted">Started</div>
                    <div>{new Date(detail.run.startedAt).toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="muted">Ended</div>
                    <div>
                      {detail.run.endedAt
                        ? new Date(detail.run.endedAt).toLocaleString()
                        : '–'}
                    </div>
                  </div>
                  <div>
                    <div className="muted">Fights logged</div>
                    <div>{detail.fights?.length ?? 0}</div>
                  </div>
                </div>

                {detail.fights?.length === 0 ? (
                  <p className="muted pad-top-sm">No fights were recorded.</p>
                ) : (
                  <div className="table-scroll">
                    <table className="nice-table tight pad-top-sm">
                      <thead>
                        <tr>
                          <th>Day</th>
                          <th>Recorded</th>
                          <th>Enemy</th>
                          <th>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.fights.map((f) => (
                          <tr key={f.id}>
                            <td>{f.day}</td>
                            <td className="muted">
                              {new Date(f.foughtAt).toLocaleString()}
                            </td>
                            <td>{f.enemyHero}</td>
                            <td className={f.result === 'win' ? 'text-win' : 'text-loss'}>
                              {f.result}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : null}
          </dialog>
        </div>
      ) : null}
    </section>
  );
}
