export const HEROES = [
  'Vanessa',
  'Pygmalien',
  'Dooley',
  'Mak',
  'Stelle',
  'Jules',
  'Karnok',
];

export function isHero(name) {
  return typeof name === 'string' && HEROES.includes(name);
}
