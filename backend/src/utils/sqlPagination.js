export function toSqlInt(value) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new Error(`Invalid pagination value: ${value}`);
  }
  return n;
}
