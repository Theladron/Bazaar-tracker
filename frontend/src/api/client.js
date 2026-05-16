async function fetchJson(url, opts) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    const err =
      body && typeof body === 'object' && body.error
        ? body.error
        : `HTTP ${res.status}`;
    throw new Error(err);
  }
  return body;
}

export const api = {
  getHeroes: () => fetchJson('/api/heroes'),
  getActiveRun: () => fetchJson('/api/runs/active'),
  startRun: (myHero) =>
    fetchJson('/api/runs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ myHero }),
    }),
  endRun: (runId) =>
    fetchJson(`/api/runs/${runId}/end`, { method: 'POST' }),
  addFight: (runId, payload) =>
    fetchJson(`/api/runs/${runId}/fights`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  patchFight: (fightId, payload) =>
    fetchJson(`/api/fights/${fightId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getRunsPage: ({ limit = 10, offset = 0 }) =>
    fetchJson(`/api/runs?limit=${limit}&offset=${offset}`),
  getRunDetail: (id) => fetchJson(`/api/runs/${id}`),
  getStats: (hero) => fetchJson(`/api/stats?hero=${encodeURIComponent(hero)}`),
};
