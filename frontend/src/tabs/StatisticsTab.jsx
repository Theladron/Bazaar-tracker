import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { HeroAvatar } from '../components/HeroAvatar.jsx';
import { HeroPicker } from '../components/HeroPicker.jsx';
import { StatCell } from '../components/StatCell.jsx';
import { HEROES, orderHeroesForStatistics } from '../constants/heroes.js';

const ALL_HEROES = 'all';

export function StatisticsTab() {
  const [heroFilter, setHeroFilter] = useState(HEROES[0]);
  const [heroes, setHeroes] = useState(HEROES);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cells, setCells] = useState([]);
  const [dayTotals, setDayTotals] = useState([]);

  const isAll = heroFilter === ALL_HEROES;

  useEffect(() => {
    let cancelled = false;
    api
      .getHeroes()
      .then((h) => {
        if (!cancelled && Array.isArray(h?.heroes) && h.heroes.length) {
          setHeroes(h.heroes);
          setHeroFilter((current) => {
            if (current === ALL_HEROES) return ALL_HEROES;
            return h.heroes.includes(current) ? current : h.heroes[0];
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getStats(heroFilter)
      .then((res) => {
        if (!cancelled) {
          setCells(res.cells ?? []);
          setDayTotals(res.dayTotals ?? []);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(String(e.message ?? e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [heroFilter]);

  const cellMap = useMemo(() => {
    const map = new Map();
    for (const row of cells) {
      map.set(`${row.day}::${row.enemyHero}`, row);
    }
    return map;
  }, [cells]);

  const dayTotalMap = useMemo(() => {
    const map = new Map();
    for (const d of dayTotals) {
      map.set(d.day, d);
    }
    return map;
  }, [dayTotals]);

  const DAYS = Array.from({ length: 17 }, (_, i) => i + 1);
  const statHeroes = useMemo(() => orderHeroesForStatistics(heroes), [heroes]);

  const selectHero = (hero) => {
    setHeroFilter(hero);
  };

  return (
    <section className="panel stack">
      <h2>Statistics</h2>
      <p className="muted">
        {isAll
          ? 'Combined stats across all your characters · rows are days · columns are enemy heroes.'
          : 'Rows are days · columns are enemy heroes · totals include wins across matchups per day.'}
      </p>

      <div className="stats-filter">
        <span className="field-label">Your hero</span>
        <div className="stats-filter-row">
          <button
            type="button"
            className={isAll ? 'stats-all-btn selected' : 'stats-all-btn'}
            disabled={loading}
            onClick={() => setHeroFilter(ALL_HEROES)}
            aria-pressed={isAll}
          >
            All
          </button>
          <HeroPicker
            heroes={statHeroes}
            value={isAll ? null : heroFilter}
            onChange={selectHero}
            size="sm"
            disabled={loading}
            ariaLabel="Filter statistics by your hero"
          />
        </div>
      </div>

      {loading ? <span className="muted">Updating…</span> : null}
      {error ? <p className="banner error">{error}</p> : null}

      <div className="table-scroll wide">
        <table className="nice-table pivot stats-pivot">
          <thead>
            <tr>
              <th className="day-col">Day</th>
              {statHeroes.map((h) => (
                <th key={h} className="hero-col" title={h}>
                  <HeroAvatar hero={h} size="xs" />
                </th>
              ))}
              <th className="total-col">Day total</th>
            </tr>
          </thead>
          <tbody>
            {DAYS.map((day) => (
              <tr key={day}>
                <td className="day-col">
                  <strong>{day}</strong>
                </td>
                {statHeroes.map((enemy) => {
                  const row = cellMap.get(`${day}::${enemy}`);
                  const fights = row?.fights ?? 0;
                  const wins = row?.wins ?? 0;
                  const winPct = row?.winPct ?? (fights ? (wins / fights) * 100 : null);
                  return (
                    <td key={enemy}>
                      <StatCell fights={fights} winPct={winPct} />
                    </td>
                  );
                })}
                {(() => {
                  const totals = dayTotalMap.get(day);
                  const fights = totals?.fights ?? 0;
                  const wins = totals?.wins ?? 0;
                  const winPct =
                    totals?.winPct ?? (fights ? (wins / fights) * 100 : null);
                  return (
                    <td>
                      <StatCell fights={fights} winPct={winPct} />
                    </td>
                  );
                })()}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
