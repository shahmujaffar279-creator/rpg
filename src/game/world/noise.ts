// Deterministic PRNG, coordinate hashing, and multi-octave value noise for open-world generation

export function normalizeSeed(input: string | number): number {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return (Math.floor(input) >>> 0) || 1337901;
  }
  const s = String(input || '').trim();
  if (!s) return 1337901;
  if (/^\d+$/.test(s)) {
    return (Number(s) >>> 0) || 1337901;
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1337901;
}

export function randomSeedString(): string {
  const words = ['EMBER', 'AETHER', 'FROST', 'LOTUS', 'SOLAR', 'MIST', 'RUNE', 'DAWN'];
  const w = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(100 + Math.random() * 899);
  return `${w}-${n}`;
}

export function hash2i(seed: number, x: number, y: number): number {
  let h = seed >>> 0;
  h ^= Math.imul(x | 0, 374761393) >>> 0;
  h ^= Math.imul(y | 0, 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export function hashFloat(seed: number, x: number, y: number): number {
  return hash2i(seed, x, y) / 4294967296;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function valueNoise2D(seed: number, x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const u = fade(xf);
  const v = fade(yf);

  const aa = hashFloat(seed, xi, yi);
  const ba = hashFloat(seed, xi + 1, yi);
  const ab = hashFloat(seed, xi, yi + 1);
  const bb = hashFloat(seed, xi + 1, yi + 1);

  return lerp(lerp(aa, ba, u), lerp(ab, bb, u), v);
}

export function fbm2D(
  seed: number,
  x: number,
  y: number,
  octaves = 4,
  lacunarity = 2.0,
  gain = 0.5
): number {
  let amp = 0.5;
  let freq = 1;
  let total = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    total += valueNoise2D(seed + i * 1013, x * freq, y * freq) * amp;
    norm += amp;
    amp *= gain;
    freq *= lacunarity;
  }
  return norm > 0 ? total / norm : 0.5;
}

export function warpedFbm2D(seed: number, x: number, y: number, scale: number): number {
  const wx = fbm2D(seed + 17, x * scale * 0.6, y * scale * 0.6, 2) - 0.5;
  const wy = fbm2D(seed + 53, x * scale * 0.6, y * scale * 0.6, 2) - 0.5;
  return fbm2D(seed + 97, x * scale + wx * 1.4, y * scale + wy * 1.4, 3);
}
