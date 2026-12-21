import crypto from 'node:crypto';

// Unambiguous alphabet excluding 0/O and 1/I (RN-10)
const UNAMBIGUOUS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomFromAlphabet(length) {
  const bytes = crypto.randomBytes(length);
  let output = '';
  for (let i = 0; i < length; i += 1) {
    output += UNAMBIGUOUS_ALPHABET[bytes[i] % UNAMBIGUOUS_ALPHABET.length];
  }
  return output;
}

export function generatePublicOrderCode() {
  return `MC-${randomFromAlphabet(8)}`;
}

export function generatePickupCode() {
  return randomFromAlphabet(8);
}

export function generateAccessToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashAccessToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function verifyAccessTokenHash(token, expectedHash) {
  if (!token || !expectedHash || expectedHash.length !== 64) {
    return false;
  }
  const actualHash = hashAccessToken(token);
  try {
    return crypto.timingSafeEqual(Buffer.from(actualHash, 'hex'), Buffer.from(expectedHash, 'hex'));
  } catch {
    return false;
  }
}
