// Deterministic 2D noise and terrain heightfield utilities

function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;

  // Quintic smoothstep for C2 continuity
  const ux = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0);
  const uz = fz * fz * fz * (fz * (fz * 6.0 - 15.0) + 10.0);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbm2D(x, z, octaves = 4, lacunarity = 2.05, gain = 0.5) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1.0;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    value += amplitude * (noise2D(x * frequency, z * frequency) * 2.0 - 1.0);
    norm += amplitude;
    frequency *= lacunarity;
    amplitude *= gain;
  }

  return value / norm;
}

/**
 * Computes exact terrain height at world (x, z).
 * Foreground hill crests near (0, 2.5), slopes into a moonlit valley,
 * and rises gently on the flanks.
 */
export function getTerrainHeight(x, z) {
  // Primary foreground hill (Gaussian mound around x=0, z=2.5)
  const dx = x * 0.055;
  const dz = (z - 2.5) * 0.075;
  const hill = 4.2 * Math.exp(-(dx * dx + dz * dz));

  // Secondary gentle rolling hills on left/right flanks
  const flx = (x + 26) * 0.045;
  const flz = (z + 18) * 0.045;
  const flankLeft = 2.6 * Math.exp(-(flx * flx + flz * flz));

  const frx = (x - 28) * 0.045;
  const frz = (z + 22) * 0.04;
  const flankRight = 2.2 * Math.exp(-(frx * frx + frz * frz));

  // Broad organic terrain undulation
  const broad = fbm2D(x * 0.025 + 4.1, z * 0.025 - 2.3, 4) * 2.1;

  // Fine micro-relief for natural grass grounding (suppressed right under characters)
  const charDist = Math.hypot(x, z - 2.2);
  const microWeight = Math.min(1.0, Math.max(0.15, (charDist - 1.2) / 3.5));
  const micro = fbm2D(x * 0.14, z * 0.14, 2) * 0.35 * microWeight;

  // Valley dip in the midground (-Z)
  const vz = (z + 32) * 0.038;
  const valley = -1.6 * Math.exp(-(vz * vz));

  return hill + flankLeft + flankRight + broad + micro + valley - 0.6;
}

/**
 * Computes approximate terrain surface normal at (x, z).
 */
export function getTerrainNormal(x, z, eps = 0.25) {
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);

  const nx = hL - hR;
  const ny = 2.0 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;

  return { x: nx / len, y: ny / len, z: nz / len };
}

/**
 * Deterministic PRNG for repeatable star/grass/firefly placement.
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
