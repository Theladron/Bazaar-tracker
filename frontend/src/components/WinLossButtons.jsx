export function WinLossButtons({ onPick, disabled, size, value }) {
  const cn = size === 'sm' ? 'btn-group tight' : 'btn-group';

  return (
    <span className={cn}>
      <button
        type="button"
        className={value === 'win' ? 'btn win selected' : 'btn win'}
        disabled={disabled}
        aria-pressed={value === 'win'}
        onClick={() => onPick?.('win')}
      >
        Win
      </button>
      <button
        type="button"
        className={value === 'loss' ? 'btn loss selected' : 'btn loss'}
        disabled={disabled}
        aria-pressed={value === 'loss'}
        onClick={() => onPick?.('loss')}
      >
        Loss
      </button>
    </span>
  );
}
