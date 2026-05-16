export const HEROES = [
  'Vanessa',
  'Pygmalien',
  'Dooley',
  'Mak',
  'Stelle',
  'Jules',
  'Karnok',
];

/** Statistics grid: keep default order but show Pygmalien in the last column. */
export function orderHeroesForStatistics(heroes) {
  const rest = heroes.filter((h) => h !== 'Pygmalien');
  return heroes.includes('Pygmalien') ? [...rest, 'Pygmalien'] : rest;
}
