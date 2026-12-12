import { describe, expect, it } from 'vitest';
import { createBlockEncryptor } from '../../src/core/aesBlock';
import { fromHex, toHex } from '../../src/core/bytes';

describe('createBlockEncryptor', () => {
  it('sesuai FIPS-197 lampiran C.3 (AES-256)', () => {
    const encrypt = createBlockEncryptor(
      fromHex('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'),
    );
    expect(toHex(encrypt(fromHex('00112233445566778899aabbccddeeff')))).toBe(
      '8ea2b7ca516745bfeafc49904b496089',
    );
  });

  it('tidak mengubah blok masukan', () => {
    const block = fromHex('00112233445566778899aabbccddeeff');
    createBlockEncryptor(new Uint8Array(32))(block);
    expect(toHex(block)).toBe('00112233445566778899aabbccddeeff');
  });

  it('menolak kunci selain 32 byte dan blok selain 16 byte', () => {
    expect(() => createBlockEncryptor(new Uint8Array(16))).toThrow(RangeError);
    expect(() => createBlockEncryptor(new Uint8Array(32))(new Uint8Array(15))).toThrow(RangeError);
  });
});
