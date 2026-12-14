import { NativeModules, Platform } from 'react-native';

type NativeTrackifySecurity = {
  isDeviceAuthAvailable(): Promise<boolean>;
  authenticateWithDevice(title: string, description: string): Promise<boolean>;
  hashPin(pin: string, salt: string): Promise<string>;
};

const nativeSecurity = NativeModules.TrackifySecurity as
  | NativeTrackifySecurity
  | undefined;

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(value: number, shift: number): number {
  return (value >>> shift) | (value << (32 - shift));
}

function encodeUtf8Bytes(input: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i++) {
    let code = input.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < input.length) {
      const next = input.charCodeAt(++i);
      code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return bytes;
}

/**
 * Pure TypeScript FIPS 180-4 SHA-256 hash so PIN verification works across Android, Web, and Jest.
 */
export function sha256HexSync(input: string): string {
  const msg = encodeUtf8Bytes(input);
  const bitLen = msg.length * 8;
  msg.push(0x80);
  while (msg.length % 64 !== 56) {
    msg.push(0);
  }
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  for (let i = 3; i >= 0; i--) msg.push((highBits >>> (i * 8)) & 0xff);
  for (let i = 3; i >= 0; i--) msg.push((lowBits >>> (i * 8)) & 0xff);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
    0x1f83d9ab, 0x5be0cd19,
  ]);
  const W = new Uint32Array(64);

  for (let chunk = 0; chunk < msg.length; chunk += 64) {
    for (let i = 0; i < 16; i++) {
      const off = chunk + i * 4;
      W[i] =
        ((msg[off] << 24) |
          (msg[off + 1] << 16) |
          (msg[off + 2] << 8) |
          msg[off + 3]) >>>
        0;
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map(word => word.toString(16).padStart(8, '0'))
    .join('');
}

const B64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function sha256Base64UrlSync(input: string): string {
  const hex = sha256HexSync(input);
  const bytes: number[] = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(parseInt(hex.slice(i, i + 2), 16));
  }
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += B64_CHARS[(triplet >> 18) & 0x3f];
    out += B64_CHARS[(triplet >> 12) & 0x3f];
    out += i + 1 < bytes.length ? B64_CHARS[(triplet >> 6) & 0x3f] : '=';
    out += i + 2 < bytes.length ? B64_CHARS[triplet & 0x3f] : '=';
  }
  return out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function isDeviceAuthAvailable(): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeSecurity?.isDeviceAuthAvailable) {
    return false;
  }
  try {
    return await nativeSecurity.isDeviceAuthAvailable();
  } catch {
    return false;
  }
}

let deviceAuthInFlight = false;

export function isDeviceAuthInProgress(): boolean {
  return deviceAuthInFlight;
}

export async function authenticateWithDeviceCredentials(): Promise<boolean> {
  if (Platform.OS !== 'android' || !nativeSecurity?.authenticateWithDevice) {
    return false;
  }
  if (deviceAuthInFlight) {
    return false;
  }
  deviceAuthInFlight = true;
  try {
    return await nativeSecurity.authenticateWithDevice(
      'Unlock Avora',
      'Verify your identity to access your financial records.',
    );
  } catch {
    return false;
  } finally {
    setTimeout(() => {
      deviceAuthInFlight = false;
    }, 350);
  }
}

export async function createPinHash(
  pin: string,
): Promise<{ salt: string; hash: string }> {
  const salt = `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
  if (Platform.OS === 'android' && nativeSecurity?.hashPin) {
    try {
      const hash = await nativeSecurity.hashPin(pin, salt);
      return { salt, hash };
    } catch {
      // Fall back to deterministic TS SHA-256
    }
  }
  return { salt, hash: sha256HexSync(`${salt}:${pin}`) };
}

export async function verifyPinHash(
  pin: string,
  salt: string | null,
  expectedHash: string | null,
): Promise<boolean> {
  if (!salt || !expectedHash || pin.length < 4) {
    return false;
  }
  if (Platform.OS === 'android' && nativeSecurity?.hashPin) {
    try {
      const actual = await nativeSecurity.hashPin(pin, salt);
      return actual === expectedHash;
    } catch {
      // Fall through to pure TS hash check
    }
  }
  return sha256HexSync(`${salt}:${pin}`) === expectedHash;
}
