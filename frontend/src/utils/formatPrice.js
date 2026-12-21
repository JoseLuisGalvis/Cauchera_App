const arsFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
});

export function formatPrice(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) {
    return arsFormatter.format(0);
  }
  return arsFormatter.format(num);
}
