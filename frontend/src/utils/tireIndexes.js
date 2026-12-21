// Standard ETRTO / ISO tire load index (kg per tire) and speed symbol (km/h) lookup tables.
export const LOAD_INDEX_KG = {
  75: 387,
  76: 400,
  77: 412,
  78: 425,
  79: 437,
  80: 450,
  81: 462,
  82: 475,
  83: 487,
  84: 500,
  85: 515,
  86: 530,
  87: 545,
  88: 560,
  89: 580,
  90: 600,
  91: 615,
  92: 630,
  93: 650,
  94: 670,
  95: 690,
  96: 710,
  97: 730,
  98: 750,
  99: 775,
  100: 800,
  101: 825,
  102: 850,
  103: 875,
  104: 900,
  105: 925,
  106: 950,
  107: 975,
  108: 1000,
  109: 1030,
  110: 1060,
  111: 1090,
  112: 1120,
  113: 1150,
  114: 1180,
  115: 1215,
  116: 1250,
};

export const SPEED_INDEX_KMH = {
  N: 140,
  P: 150,
  Q: 160,
  R: 170,
  S: 180,
  T: 190,
  U: 200,
  H: 210,
  V: 240,
  W: 270,
  Y: 300,
  ZR: 240,
};

export function getLoadIndexKg(loadIndex) {
  if (!loadIndex) return null;
  const primary = Number(String(loadIndex).split('/')[0].trim());
  return LOAD_INDEX_KG[primary] ?? null;
}

export function getSpeedIndexKmh(speedIndex) {
  if (!speedIndex) return null;
  const key = String(speedIndex).trim().toUpperCase();
  return SPEED_INDEX_KMH[key] ?? null;
}
