import { describe, expect, it } from 'vitest';
import { bytesEqual, fromHex } from '../../src/core/bytes';
import { cfbDecrypt, cfbEncrypt } from '../../src/core/cfb';
import { generateKey } from '../../src/core/keygen';

const KEY = generateKey('kripto2026');
const IV = fromHex('000102030405060708090a0b0c0d0e0f');

function sampleBytes(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => (i * 37 + 11) & 0xff);
}

describe('cfbEncrypt dan cfbDecrypt', () => {
  it.each([1, 15, 16, 17, 33, 1000])('round-trip %i byte tanpa padding', (length) => {
    const plain = sampleBytes(length);
    const cipher = cfbEncrypt(KEY, IV, plain);
    expect(cipher.length).toBe(length);
    expect(bytesEqual(cipher, plain)).toBe(false);
    expect(bytesEqual(cfbDecrypt(KEY, IV, cipher), plain)).toBe(true);
  });

  it('cipherteks pesan yang lebih pendek adalah awalan cipherteks pesan panjang', () => {
    const long = cfbEncrypt(KEY, IV, sampleBytes(40));
    const short = cfbEncrypt(KEY, IV, sampleBytes(21));
    expect(bytesEqual(long.subarray(0, 21), short)).toBe(true);
  });

  it('kunci lain menghasilkan plainteks berbeda tanpa galat', () => {
    const plain = sampleBytes(64);
    const cipher = cfbEncrypt(KEY, IV, plain);
    const wrong = cfbDecrypt(generateKey('kripto2027'), IV, cipher);
    expect(wrong.length).toBe(64);
    expect(bytesEqual(wrong, plain)).toBe(false);
  });

  it('pesan kosong menghasilkan cipherteks kosong', () => {
    expect(cfbEncrypt(KEY, IV, new Uint8Array(0)).length).toBe(0);
  });

  it('menolak IV selain 16 byte', () => {
    expect(() => cfbEncrypt(KEY, new Uint8Array(8), sampleBytes(4))).toThrow(RangeError);
  });
});
