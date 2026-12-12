import { describe, expect, it } from 'vitest';
import { fromHex, toHex } from '../../src/core/bytes';
import { buildPayload, isValidCipherLen, parseHeader } from '../../src/core/payload';

const IV = fromHex('000102030405060708090a0b0c0d0e0f');

describe('format payload', () => {
  it('menyusun panjang big-endian, IV, lalu cipherteks', () => {
    const payload = buildPayload(IV, fromHex('aabbcc'));
    expect(toHex(payload)).toBe('00000003' + '000102030405060708090a0b0c0d0e0f' + 'aabbcc');
  });

  it('parseHeader membaca kembali panjang dan IV', () => {
    const cipher = new Uint8Array(300);
    const header = parseHeader(buildPayload(IV, cipher));
    expect(header.cipherLen).toBe(300);
    expect(toHex(header.iv)).toBe(toHex(IV));
  });

  it('memvalidasi n > 0 dan 20 + n ≤ kapasitas', () => {
    expect(isValidCipherLen(0, 100)).toBe(false);
    expect(isValidCipherLen(80, 100)).toBe(true);
    expect(isValidCipherLen(81, 100)).toBe(false);
  });

  it('menolak IV yang panjangnya salah', () => {
    expect(() => buildPayload(new Uint8Array(4), new Uint8Array(1))).toThrow(RangeError);
  });
});
