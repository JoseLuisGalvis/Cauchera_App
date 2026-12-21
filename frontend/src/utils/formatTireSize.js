export function formatTireSize({
  width,
  profile,
  rimDiameter,
  construction = 'R',
  loadIndex = '',
  speedIndex = '',
}) {
  const base = `${width}/${profile} ${construction}${rimDiameter}`;
  const rating = `${loadIndex || ''}${speedIndex || ''}`.trim();
  return rating ? `${base} ${rating}` : base;
}
