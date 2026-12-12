import { describe, expect, it } from 'vitest';
import {
  avalanche,
  changedBits,
  changedBlocks,
  changedBytes,
  mse,
  psnr,
} from '../../src/core/metrics';

describe('MSE dan PSNR', () => {
  it('MSE dihitung atas R, G, B saja', () => {
    const a = Uint8ClampedArray.of(10, 20, 30, 255, 0, 0, 0, 255);
    const b = Uint8ClampedArray.of(11, 20, 28, 0, 0, 0, 0, 255);
    expect(mse(a, b)).toBeCloseTo(5 / 6, 10);
  });

  it('PSNR = 10 × log10(255² / MSE), tak hingga bila MSE = 0', () => {
    expect(psnr(1)).toBeCloseTo(48.1308, 4);
    expect(psnr(0)).toBe(Infinity);
    const same = Uint8ClampedArray.of(1, 2, 3, 4);
    expect(mse(same, same.slice())).toBe(0);
  });
});

describe('perbandingan bit dan blok', () => {
  it('menghitung bit berubah dan persentase avalanche', () => {
    const c1 = Uint8Array.of(0x00, 0xff);
    const c2 = Uint8Array.of(0x01, 0x00);
    expect(changedBits(c1, c2)).toBe(9);
    expect(avalanche(c1, c2)).toBeCloseTo(56.25, 10);
    expect(changedBytes(c1, c2)).toBe(2);
  });

  it('melaporkan blok yang berubah dengan nomor mulai dari 1', () => {
    const a = new Uint8Array(40);
    const b = a.slice();
    b[0] = 0x80;
    b[20] = 0x0f;
    expect(changedBlocks(a, b)).toEqual([
      { block: 1, bits: 1 },
      { block: 2, bits: 4 },
    ]);
  });
});
