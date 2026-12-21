const TIRE_SYNONYMS = new Set([
  'caucho',
  'cauchos',
  'neumatico',
  'neumaticos',
  'cubierta',
  'cubiertas',
  'goma',
  'gomas',
  'tire',
  'tires',
  'tyre',
  'tyres',
]);

function stripAccents(str) {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Normalizes flexible tire size patterns ("205/55R16", "205 55 16", "205/55 R16")
 * and strips domain synonyms ("cauchos", "neumáticos", "cubiertas") so queries match consistently.
 */
export function parseTireSearchQuery(rawQuery) {
  if (!rawQuery || typeof rawQuery !== 'string') {
    return { size: null, terms: [] };
  }

  let normalized = stripAccents(rawQuery.trim().toLowerCase());
  let size = null;

  const sizePattern =
    /\b(1\d{2}|2\d{2}|3\d{2})\s*[/\-\s]\s*(\d{2})\s*(?:[/\-\s]?\s*r\s*|[/\-\s]+)\s*(\d{2})\b/i;
  const match = normalized.match(sizePattern);

  if (match) {
    size = {
      width: Number(match[1]),
      profile: Number(match[2]),
      rim: Number(match[3]),
    };
    normalized = normalized.replace(match[0], ' ');
  }

  const terms = normalized
    .split(/[^a-z0-9/.-]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0 && !TIRE_SYNONYMS.has(token));

  return { size, terms };
}
