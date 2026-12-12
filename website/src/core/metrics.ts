import { bitDiff, popcount } from './bytes';
import {
  AES_BLOCK_LEN,
  BITS_PER_BYTE,
  CHANNELS_USED,
  MAX_PIXEL_VALUE,
  RGBA_STRIDE,
} from './constants';

export interface BlockChange {
  /** Nomor blok, dimulai dari 1. */
  block: number;
  bits: number;
}

/** MSE = Σ (I − I')² / (lebar × tinggi × 3), dihitung atas kanal R, G, B. */
export function mse(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  if (a.length !== b.length) throw new RangeError('Ukuran kedua gambar harus sama.');
  let sum = 0;
  for (let i = 0; i < a.length; i += RGBA_STRIDE) {
    for (let c = 0; c < CHANNELS_USED; c++) {
      const diff = a[i + c] - b[i + c];
      sum += diff * diff;
    }
  }
  return sum / ((a.length / RGBA_STRIDE) * CHANNELS_USED);
}

/** PSNR = 10 × log10(255² / MSE) dalam dB; tak hingga jika MSE = 0. */
export function psnr(mseValue: number): number {
  return mseValue === 0 ? Infinity : 10 * Math.log10(MAX_PIXEL_VALUE ** 2 / mseValue);
}

/** Jumlah bit berbeda = popcount(c1 ⊕ c2). */
export function changedBits(c1: Uint8Array, c2: Uint8Array): number {
  return bitDiff(c1, c2).reduce((sum, byte) => sum + popcount(byte), 0);
}

/** Avalanche effect = (bit cipherteks berubah / total bit cipherteks) × 100%. */
export function avalanche(c1: Uint8Array, c2: Uint8Array): number {
  if (c1.length === 0) return 0;
  return (changedBits(c1, c2) / (c1.length * BITS_PER_BYTE)) * 100;
}

/** Jumlah posisi byte yang nilainya berbeda. */
export function changedBytes(a: Uint8Array, b: Uint8Array): number {
  return bitDiff(a, b).reduce((count, byte) => count + (byte === 0 ? 0 : 1), 0);
}

/** Blok yang berubah beserta jumlah bit berubahnya; dipakai untuk melihat pola kerusakan CFB. */
export function changedBlocks(
  a: Uint8Array,
  b: Uint8Array,
  blockLen = AES_BLOCK_LEN,
): BlockChange[] {
  const diff = bitDiff(a, b);
  const changes: BlockChange[] = [];
  for (let start = 0; start < diff.length; start += blockLen) {
    const bits = diff
      .subarray(start, start + blockLen)
      .reduce((sum, byte) => sum + popcount(byte), 0);
    if (bits > 0) changes.push({ block: start / blockLen + 1, bits });
  }
  return changes;
}
