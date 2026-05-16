import { Router } from 'express';
import { isHero } from '../constants.js';
import { maybeAutoEndOnWins } from '../runLifecycle.js';

export function fightsRouter({ getDb }) {
  const router = Router();

  router.patch('/:id', (req, res) => {
    const fightId = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(fightId))
      return res.status(400).json({ error: 'Invalid fight id' });

    const { enemyHero, result } = req.body ?? {};

    const db = getDb();
    const fight = db
      .prepare(
        `
        SELECT f.id AS id, f.run_id AS runId, r.is_active AS runActive
        FROM fights f
        INNER JOIN runs r ON r.id = f.run_id
        WHERE f.id = ?
      `,
      )
      .get(fightId);

    if (!fight) return res.status(404).json({ error: 'Fight not found' });
    if (!fight.runActive) {
      return res.status(409).json({ error: 'Cannot edit fights on ended run' });
    }

    let nextEnemy = undefined;
    if (enemyHero !== undefined) {
      if (!isHero(enemyHero))
        return res.status(400).json({ error: 'Invalid enemyHero' });
      nextEnemy = enemyHero;
    }

    let nextResult = undefined;
    if (result !== undefined) {
      if (result !== 'win' && result !== 'loss') {
        return res.status(400).json({ error: 'Invalid result (win|loss)' });
      }
      nextResult = result;
    }

    if (nextEnemy === undefined && nextResult === undefined) {
      return res.status(400).json({ error: 'Provide enemyHero and/or result' });
    }

    const current = db
      .prepare(
        `
        SELECT enemy_hero AS enemyHero, result
        FROM fights
        WHERE id = ?
      `,
      )
      .get(fightId);

    db.prepare(
      `
      UPDATE fights
      SET enemy_hero = ?, result = ?, fought_at = datetime('now')
      WHERE id = ?
    `,
    ).run(
      nextEnemy ?? current.enemyHero,
      nextResult ?? current.result,
      fightId,
    );

    const row = db
      .prepare(
        `
        SELECT id, day, fought_at AS foughtAt, enemy_hero AS enemyHero, result
        FROM fights
        WHERE id = ?
      `,
      )
      .get(fightId);

    const endedRun = maybeAutoEndOnWins(db, fight.runId);

    return res.json({
      fight: row,
      runEnded: Boolean(endedRun),
      run: endedRun ?? undefined,
    });
  });

  return router;
}
