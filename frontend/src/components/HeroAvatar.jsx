import { getHeroPortraitUrl } from '../constants/heroImages.js';

export function HeroAvatar({ hero, size = 'md', selected, title }) {
  const url = getHeroPortraitUrl(hero);
  const cls = [
    'hero-avatar',
    `hero-avatar--${size}`,
    selected ? 'hero-avatar--selected' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={cls} title={title ?? hero}>
      {url ? (
        <img src={url} alt={hero} loading="lazy" draggable={false} />
      ) : (
        <span className="hero-avatar-fallback" aria-hidden>
          {hero?.charAt(0) ?? '?'}
        </span>
      )}
    </span>
  );
}
