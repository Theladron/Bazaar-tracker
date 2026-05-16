import { HeroAvatar } from './HeroAvatar.jsx';

export function HeroPicker({
  heroes,
  value,
  onChange,
  label,
  disabled,
  size = 'md',
  showNames = false,
  ariaLabel,
}) {
  return (
    <div className="hero-picker-field">
      {label ? <span className="field-label">{label}</span> : null}
      <div
        className={`hero-picker hero-picker--${size}`}
        role="listbox"
        aria-label={ariaLabel ?? label ?? 'Choose hero'}
      >
        {heroes.map((hero) => {
          const selected = value === hero;
          return (
            <button
              key={hero}
              type="button"
              role="option"
              aria-selected={selected}
              aria-label={hero}
              disabled={disabled}
              className={selected ? 'hero-picker-btn selected' : 'hero-picker-btn'}
              onClick={() => onChange(hero)}
            >
              <HeroAvatar hero={hero} size={size} selected={selected} />
              {showNames ? <span className="hero-picker-name">{hero}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
