function winPctTone(winPct, fights) {
  if (!fights || winPct === null || winPct === undefined) return 'muted';

  if (winPct < 45) return 'bad';
  if (winPct > 55) return 'good';
  return 'neutral';
}

export function StatCell({ fights, winPct }) {
  if (!fights) {
    return <span className="stat-muted">–</span>;
  }

  const tone = winPctTone(winPct, fights);
  const rounded = Number.isFinite(winPct) ? Math.round(winPct) : winPct;

  let cls = `stat-cell ${tone}`;
  if (tone === 'good') cls += ' stat-strong-good';
  if (tone === 'bad') cls += ' stat-strong-bad';

  return (
    <span className={cls}>
      {fights} ({rounded}%)
    </span>
  );
}
