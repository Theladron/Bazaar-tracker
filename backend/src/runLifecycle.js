export const WINS_TO_COMPLETE = 10;

export function countWins(db, runId) {
  const row = db
    .prepare(
      `
      SELECT COUNT(*) AS wins
      FROM fights
      WHERE run_id = ? AND result = 'win'
    `,
    )
    .get(runId);
  return row?.wins ?? 0;
}

export function getRunById(db, runId) {
  return db
    .prepare(
      `
      SELECT
        id,
        my_hero AS myHero,
        started_at AS startedAt,
        ended_at AS endedAt,
        overall_result AS overallResult,
        is_active AS isActive
      FROM runs
      WHERE id = ?
    `,
    )
    .get(runId);
}

/** End run. Pass overallResult explicitly (auto-win at 10 wins, manual abandon = loss). */
export function finalizeRun(db, runId, { overallResult } = {}) {
  const run = db.prepare(`SELECT id, is_active FROM runs WHERE id = ?`).get(runId);
  if (!run) {
    throw Object.assign(new Error('not_found'), { code: 'not_found' });
  }
  if (!run.is_active) {
    throw Object.assign(new Error('already_ended'), { code: 'already_ended' });
  }

  let overall = overallResult;
  if (overall === undefined) {
    const last = db
      .prepare(
        `
        SELECT result
        FROM fights
        WHERE run_id = ?
        ORDER BY day DESC, id DESC
        LIMIT 1
      `,
      )
      .get(runId);
    overall = last?.result ?? null;
  }

  db.prepare(
    `
    UPDATE runs
    SET ended_at = datetime('now'), is_active = 0, overall_result = ?
    WHERE id = ?
  `,
  ).run(overall ?? null, runId);

  return getRunById(db, runId);
}

/** If the run has 10+ wins, end it as a victory. Returns ended run row or null. */
export function maybeAutoEndOnWins(db, runId) {
  if (countWins(db, runId) < WINS_TO_COMPLETE) return null;
  return finalizeRun(db, runId, { overallResult: 'win' });
}
