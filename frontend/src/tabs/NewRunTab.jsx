import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { HeroAvatar } from '../components/HeroAvatar.jsx';
import { HeroPicker } from '../components/HeroPicker.jsx';
import { WinLossButtons } from '../components/WinLossButtons.jsx';
import { HEROES } from '../constants/heroes.js';

const WINS_TO_COMPLETE = 10;

async function unwrapActive(fetcher) {
  try {
    return await fetcher();
  } catch (e) {
    if (String(e?.message)?.includes('No active run')) {
      return null;
    }
    throw e;
  }
}

export function NewRunTab() {
  const [heroes, setHeroes] = useState(HEROES);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pickHint, setPickHint] = useState(null);

  const [idleHero, setIdleHero] = useState(null);
  const [enemyHero, setEnemyHero] = useState(null);
  const [busy, setBusy] = useState(false);

  const reloadActive = useCallback(async () => {
    try {
      setError(null);
      const resp = await unwrapActive(() => api.getActiveRun());
      setActive(resp);
      return resp;
    } catch (e) {
      setError(String(e.message ?? e));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const handleRunEnded = useCallback((auto = false) => {
    setActive(null);
    setEnemyHero(null);
    setPickHint(null);
    setNotice(
      auto
        ? `Run complete — ${WINS_TO_COMPLETE} wins reached.`
        : 'Run ended.',
    );
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const hResp = await api.getHeroes();
        if (!cancelled && Array.isArray(hResp?.heroes) && hResp.heroes.length) {
          setHeroes(hResp.heroes);
        }
      } catch {
        /* fallback to bundled list */
      }
      if (!cancelled) await reloadActive();
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [reloadActive]);

  const run = active?.run;
  const fights = active?.fights ?? [];
  const nextDay = active?.nextDay ?? 1;
  const winCount = active?.winCount ?? fights.filter((f) => f.result === 'win').length;
  const winsToComplete = active?.winsToComplete ?? WINS_TO_COMPLETE;

  const selectEnemy = (hero) => {
    setEnemyHero(hero);
    setPickHint(null);
  };

  const startRun = async () => {
    if (!idleHero) {
      setPickHint('Select your character before starting a run.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    setPickHint(null);
    try {
      await api.startRun(idleHero);
      await reloadActive();
      setEnemyHero(null);
    } catch (e) {
      setError(String(e.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const submitFight = async (result) => {
    if (!run) return;
    if (!enemyHero) {
      setPickHint('Select an enemy hero first, then choose Win or Loss.');
      return;
    }
    setBusy(true);
    setError(null);
    setPickHint(null);
    try {
      const resp = await api.addFight(run.id, {
        day: nextDay,
        enemyHero,
        result,
      });
      if (resp?.runEnded) {
        handleRunEnded(true);
      } else {
        setEnemyHero(null);
        await reloadActive();
      }
    } catch (e) {
      setError(String(e.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const endRun = async () => {
    if (!run) return;
    setBusy(true);
    setError(null);
    try {
      await api.endRun(run.id);
      handleRunEnded(false);
    } catch (e) {
      setError(String(e.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const onPatchFightEnemy = async (fightId, value) => {
    setBusy(true);
    setError(null);
    try {
      const resp = await api.patchFight(fightId, { enemyHero: value });
      if (resp?.runEnded) {
        handleRunEnded(true);
      } else {
        await reloadActive();
      }
    } catch (e) {
      setError(String(e.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  const onPatchFightResult = async (fightId, result) => {
    setBusy(true);
    setError(null);
    try {
      const resp = await api.patchFight(fightId, { result });
      if (resp?.runEnded) {
        handleRunEnded(true);
      } else {
        await reloadActive();
      }
    } catch (e) {
      setError(String(e.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <p className="muted">Loading…</p>;
  }

  if (!run) {
    return (
      <section className="panel stack">
        <h2>Start a new run</h2>
        <p className="muted">Click your hero, then start the run.</p>
        {notice ? <p className="banner success">{notice}</p> : null}
        {error ? <p className="banner error">{error}</p> : null}
        {pickHint ? <p className="banner warn">{pickHint}</p> : null}
        <HeroPicker
          heroes={heroes}
          value={idleHero}
          onChange={setIdleHero}
          label="Your character"
          disabled={busy}
          ariaLabel="Choose your character"
        />
        <div>
          <button
            type="button"
            className="btn primary"
            disabled={busy || !idleHero}
            onClick={startRun}
          >
            Start run
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel stack">
      <header className="run-header">
        <div className="run-title-row">
          <HeroAvatar hero={run.myHero} size="lg" />
          <div>
            <h2>Active run</h2>
            <p className="muted hero-run-name">{run.myHero}</p>
            <p className="muted">
              Started {new Date(run.startedAt).toLocaleString()} · Day{' '}
              <strong>{nextDay}</strong> · Wins{' '}
              <strong>
                {winCount}/{winsToComplete}
              </strong>
            </p>
            {nextDay > 17 ? (
              <p className="banner warn">
                This run exceeds the usual Bazaar cap of 17 days — you can continue logging if you want.
              </p>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          className="btn ghost"
          disabled={busy}
          onClick={endRun}
          title="End early if you abandon the run or want to stop before 10 wins"
        >
          Abandon run
        </button>
      </header>

      {error ? <p className="banner error">{error}</p> : null}

      <section className="card stack">
        <h3>Log today&apos;s fight</h3>
        <p className="muted">Pick an enemy, then Win or Loss.</p>
        {pickHint ? <p className="banner warn">{pickHint}</p> : null}
        <HeroPicker
          heroes={heroes}
          value={enemyHero}
          onChange={selectEnemy}
          label="Enemy"
          size="sm"
          disabled={busy}
          ariaLabel="Choose enemy hero"
        />
        <WinLossButtons disabled={busy} onPick={(r) => submitFight(r)} />
      </section>

      <section className="card">
        <h3>Fight history (editable)</h3>
        {fights.length === 0 ? (
          <p className="muted">No fights yet.</p>
        ) : (
          <div className="fight-history">
            {fights.map((fight) => (
              <div key={fight.id} className="fight-history-row">
                <div className="fight-history-meta">
                  <strong>Day {fight.day}</strong>
                  <span className="muted">{new Date(fight.foughtAt).toLocaleString()}</span>
                </div>
                <HeroPicker
                  heroes={heroes}
                  value={fight.enemyHero}
                  onChange={(next) => onPatchFightEnemy(fight.id, next)}
                  size="xs"
                  disabled={busy}
                  ariaLabel={`Enemy for day ${fight.day}`}
                />
                <WinLossButtons
                  size="sm"
                  disabled={busy}
                  value={fight.result}
                  onPick={(r) => onPatchFightResult(fight.id, r)}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
