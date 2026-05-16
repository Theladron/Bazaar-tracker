import { Router } from 'express';
import { isHero } from '../constants.js';
import {
  countWins,
  finalizeRun,
  getRunById,
  maybeAutoEndOnWins,
  WINS_TO_COMPLETE,
} from '../runLifecycle.js';

export function runsRouter(deps = {}) {
  const { getDb } = deps;

  const router = Router();

  router.get('/active', (req, res) => {
    const db = getDb();
    const run = db
      .prepare(
        `
        SELECT *
        FROM runs
        WHERE is_active = 1
        LIMIT 1
      `,
      )
      .get();
    if (!run) return res.status(404).json({ error: 'No active run' });

    const fights = db
      .prepare(
        `
        SELECT id, day, fought_at AS foughtAt, enemy_hero AS enemyHero, result
        FROM fights
        WHERE run_id = ?
        ORDER BY day ASC, id ASC
      `,
      )
      .all(run.id);

    const { maxDay } = db
      .prepare(`SELECT COALESCE(MAX(day), 0) AS maxDay FROM fights WHERE run_id = ?`)
      .get(run.id);

    const winCount = countWins(db, run.id);

    return res.json({
      run: {
        id: run.id,
        myHero: run.my_hero,
        startedAt: run.started_at,
        endedAt: run.ended_at,
      },
      fights,
      nextDay: Number(maxDay) + 1,
      winCount,
      winsToComplete: WINS_TO_COMPLETE,
    });
  });

  router.post('/', (req, res) => {
    const { myHero } = req.body ?? {};
    if (!isHero(myHero)) {
      return res.status(400).json({ error: 'Invalid myHero' });
    }

    const db = getDb();
    const existing = db
      .prepare(`SELECT id FROM runs WHERE is_active = 1 LIMIT 1`)
      .get();
    if (existing) {
      return res.status(409).json({ error: 'An active run already exists' });
    }

    const info = db
      .prepare(`INSERT INTO runs (my_hero) VALUES (?)`)
      .run(myHero);

    const row = db
      .prepare(
        `SELECT id, my_hero AS myHero, started_at AS startedAt FROM runs WHERE id = ?`,
      )
      .get(info.lastInsertRowid);

    return res.status(201).json(row);
  });

  router.get('/', (req, res) => {
    const limit = Math.min(
      Number.parseInt(String(req.query.limit ?? '10'), 10) || 10,
      100,
    );
    const offset = Math.max(
      Number.parseInt(String(req.query.offset ?? '0'), 10) || 0,
      0,
    );

    const db = getDb();
    const rows = db
      .prepare(
        `
        SELECT
          r.id AS id,
          r.my_hero AS myHero,
          r.started_at AS startedAt,
          r.ended_at AS endedAt,
          r.overall_result AS overallResult,
          COUNT(f.id) AS fightCount
        FROM runs r
        LEFT JOIN fights f ON f.run_id = r.id
        WHERE r.is_active = 0
        GROUP BY r.id
        ORDER BY datetime(r.ended_at) DESC, r.id DESC
        LIMIT ? OFFSET ?
      `,
      )
      .all(limit, offset);

    const sanitized = rows.map((r) => ({
      id: r.id,
      myHero: r.myHero,
      startedAt: r.startedAt,
      endedAt: r.endedAt,
      overallResult: r.overallResult,
      fightCount: r.fightCount,
    }));

    return res.json({ runs: sanitized, limit, offset });
  });

  router.get('/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid id' });

    const db = getDb();
    const run = getRunById(db, id);
    if (!run) return res.status(404).json({ error: 'Run not found' });

    const fights = db
      .prepare(
        `
        SELECT id, day, fought_at AS foughtAt, enemy_hero AS enemyHero, result
        FROM fights
        WHERE run_id = ?
        ORDER BY day ASC, id ASC
      `,
      )
      .all(id);

    return res.json({ run, fights });
  });

  router.post('/:id/fights', (req, res) => {
    const runId = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(runId)) return res.status(400).json({ error: 'Invalid run id' });

    const { day, enemyHero, result } = req.body ?? {};
    const dayNum = Number.parseInt(String(day), 10);

    if (!Number.isFinite(dayNum) || dayNum < 1) {
      return res.status(400).json({ error: 'Invalid day' });
    }
    if (!isHero(enemyHero)) {
      return res.status(400).json({ error: 'Invalid enemyHero' });
    }
    if (result !== 'win' && result !== 'loss') {
      return res.status(400).json({ error: 'Invalid result (win|loss)' });
    }

    const db = getDb();
    const run = db.prepare(`SELECT id, is_active FROM runs WHERE id = ?`).get(runId);
    if (!run) return res.status(404).json({ error: 'Run not found' });
    if (!run.is_active) return res.status(409).json({ error: 'Run is finished' });

    db.prepare(
      `
      INSERT INTO fights (run_id, day, enemy_hero, result)
      VALUES (@run_id, @day, @enemy_hero, @result)
      ON CONFLICT(run_id, day) DO UPDATE SET
        enemy_hero = excluded.enemy_hero,
        result = excluded.result,
        fought_at = datetime('now')
    `,
    ).run({
      run_id: runId,
      day: dayNum,
      enemy_hero: enemyHero,
      result,
    });

    const fight = db
      .prepare(
        `
        SELECT id, day, fought_at AS foughtAt, enemy_hero AS enemyHero, result
        FROM fights
        WHERE run_id = ? AND day = ?
      `,
      )
      .get(runId, dayNum);

    const endedRun = maybeAutoEndOnWins(db, runId);

    return res.status(201).json({
      fight,
      runEnded: Boolean(endedRun),
      run: endedRun ?? undefined,
    });
  });

  router.post('/:id/end', (req, res) => {
    const runId = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(runId)) return res.status(400).json({ error: 'Invalid run id' });

    const db = getDb();

    try {
      const run = finalizeRun(db, runId, { overallResult: 'loss' });
      return res.json({ run });
    } catch (e) {
      if (e?.code === 'not_found')
        return res.status(404).json({ error: 'Run not found' });
      if (e?.code === 'already_ended')
        return res.status(409).json({ error: 'Run already ended' });
      throw e;
    }
  });

  return router;
}
