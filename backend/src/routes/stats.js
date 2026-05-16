import { Router } from 'express';
import { HEROES, isHero } from '../constants.js';

export function statsRouter({ getDb }) {
  const router = Router();

  router.get('/', (req, res) => {
    const heroParam = typeof req.query.hero === 'string' ? req.query.hero : '';
    const isAll = heroParam.toLowerCase() === 'all';

    if (!isAll && !isHero(heroParam)) {
      return res.status(400).json({ error: 'Invalid hero query param' });
    }

    const db = getDb();

    const cells = isAll
      ? db
          .prepare(
            `
        SELECT
          f.day AS day,
          f.enemy_hero AS enemyHero,
          COUNT(*) AS fights,
          SUM(CASE WHEN f.result = 'win' THEN 1 ELSE 0 END) AS wins
        FROM fights f
        INNER JOIN runs r ON r.id = f.run_id
        GROUP BY f.day, f.enemy_hero
      `,
          )
          .all()
      : db
          .prepare(
            `
        SELECT
          f.day AS day,
          f.enemy_hero AS enemyHero,
          COUNT(*) AS fights,
          SUM(CASE WHEN f.result = 'win' THEN 1 ELSE 0 END) AS wins
        FROM fights f
        INNER JOIN runs r ON r.id = f.run_id
        WHERE r.my_hero = ?
        GROUP BY f.day, f.enemy_hero
      `,
          )
          .all(heroParam);

    const cellsMapped = cells.map((row) => ({
      day: row.day,
      enemyHero: row.enemyHero,
      fights: row.fights,
      wins: row.wins,
      winPct: row.fights > 0 ? (row.wins / row.fights) * 100 : null,
    }));

    const dayTotalsRaw = isAll
      ? db
          .prepare(
            `
        SELECT
          f.day AS day,
          COUNT(*) AS fights,
          SUM(CASE WHEN f.result = 'win' THEN 1 ELSE 0 END) AS wins
        FROM fights f
        INNER JOIN runs r ON r.id = f.run_id
        GROUP BY f.day
      `,
          )
          .all()
      : db
          .prepare(
            `
        SELECT
          f.day AS day,
          COUNT(*) AS fights,
          SUM(CASE WHEN f.result = 'win' THEN 1 ELSE 0 END) AS wins
        FROM fights f
        INNER JOIN runs r ON r.id = f.run_id
        WHERE r.my_hero = ?
        GROUP BY f.day
      `,
          )
          .all(heroParam);

    const dayTotals = dayTotalsRaw.map((row) => ({
      day: row.day,
      fights: row.fights,
      wins: row.wins,
      winPct: row.fights > 0 ? (row.wins / row.fights) * 100 : null,
    }));

    return res.json({
      hero: isAll ? 'all' : heroParam,
      heroes: [...HEROES],
      cells: cellsMapped,
      dayTotals,
    });
  });

  return router;
}
