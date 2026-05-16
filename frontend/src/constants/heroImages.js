/** Portrait files in src/assets/images named after heroes (e.g. Vanessa.jpg). */
const modules = import.meta.glob('../assets/images/*.{jpg,jpeg,JPG,JPEG}', {
  eager: true,
  import: 'default',
});

const urlByHeroLower = new Map();

for (const [path, url] of Object.entries(modules)) {
  const file = path.split('/').pop() ?? '';
  const stem = file.replace(/\.[^.]+$/, '');
  urlByHeroLower.set(stem.toLowerCase(), url);
}

export function getHeroPortraitUrl(heroName) {
  if (!heroName) return null;
  return urlByHeroLower.get(heroName.toLowerCase()) ?? null;
}
