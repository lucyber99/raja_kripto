import { TEST_IMAGE_SEED, TEST_IMAGE_SIZES } from '../core/constants';

export interface NamedImage {
  name: string;
  image: ImageData;
}

/** PRNG mulberry32: seed yang sama selalu menghasilkan deret yang sama. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smoothstep = (t: number) => t * t * (3 - 2 * t);

/** Value noise: grid acak kasar yang diinterpolasi halus, mirip tekstur foto. */
function smoothField(
  random: () => number,
  width: number,
  height: number,
  cell: number,
): Float32Array {
  const cols = Math.ceil(width / cell) + 2;
  const rows = Math.ceil(height / cell) + 2;
  const grid = Float32Array.from({ length: cols * rows }, random);
  const field = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    const gy = Math.floor(y / cell);
    const ty = smoothstep(y / cell - gy);
    for (let x = 0; x < width; x++) {
      const gx = Math.floor(x / cell);
      const tx = smoothstep(x / cell - gx);
      const top = grid[gy * cols + gx] * (1 - tx) + grid[gy * cols + gx + 1] * tx;
      const bottom = grid[(gy + 1) * cols + gx] * (1 - tx) + grid[(gy + 1) * cols + gx + 1] * tx;
      field[y * width + x] = top * (1 - ty) + bottom * ty;
    }
  }
  return field;
}

export function createSampleImage(width: number, height: number, seed: number): ImageData {
  const random = mulberry32(seed);
  const light = smoothField(random, width, height, 96);
  const detail = smoothField(random, width, height, 20);
  const tints = [0, 1, 2].map(() => smoothField(random, width, height, 160));
  const data = new Uint8ClampedArray(width * height * 4);
  for (let p = 0; p < width * height; p++) {
    const base = 0.65 * light[p] + 0.35 * detail[p];
    for (let c = 0; c < 3; c++) {
      const grain = (random() - 0.5) * 12;
      data[p * 4 + c] = 30 + 190 * (0.6 * base + 0.4 * tints[c][p]) + grain;
    }
    data[p * 4 + 3] = 255;
  }
  return new ImageData(data, width, height);
}

let cached: NamedImage[] | null = null;

/** Gambar uji bawaan 256×256, 512×512, 1024×768 dengan seed tetap; dibuat sekali lalu dipakai ulang. */
export function defaultTestImages(): NamedImage[] {
  cached ??= TEST_IMAGE_SIZES.map(({ width, height }, index) => ({
    name: `${width}×${height}`,
    image: createSampleImage(width, height, TEST_IMAGE_SEED + index),
  }));
  return cached;
}
