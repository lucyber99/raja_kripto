import { describe, expect, it } from 'vitest';
import {
  bitDiff,
  concatBytes,
  fromHex,
  popcount,
  readUint32BE,
  toHex,
  utf8Decode,
  utf8Encode,
  writeUint32BE,
} from '../../src/core/bytes';

describe('konversi byte', () => {
  it('hex bolak-balik dan menolak hex tidak sah', () => {
    expect(toHex(fromHex('00ff10ab'))).toBe('00ff10ab');
    expect(() => fromHex('abc')).toThrow(RangeError);
    expect(() => fromHex('zz')).toThrow(RangeError);
  });

  it('UTF-8: emoji 4 byte, byte tidak sah menjadi U+FFFD tanpa galat', () => {
    expect(utf8Encode('👋').length).toBe(4);
    expect(utf8Decode(utf8Encode('ruang 3 ✓'))).toBe('ruang 3 ✓');
    expect(utf8Decode(Uint8Array.of(0xff, 0x41))).toBe('�A');
  });

  it('uint32 big-endian', () => {
    expect(toHex(writeUint32BE(0x01020304))).toBe('01020304');
    expect(readUint32BE(fromHex('aa01020304'), 1)).toBe(0x01020304);
  });

  it('bitDiff, popcount, dan concatBytes', () => {
    expect(Array.from(bitDiff(Uint8Array.of(0x0f), Uint8Array.of(0xff)))).toEqual([0xf0]);
    expect(popcount(0xf0)).toBe(4);
    expect(toHex(concatBytes(Uint8Array.of(1), Uint8Array.of(2, 3)))).toBe('010203');
  });
});
