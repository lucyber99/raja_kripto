import { describe, expect, it } from 'vitest';
import { fromHex, utf8Decode, utf8Encode } from '../../src/core/bytes';
import { cfbDecrypt, cfbEncrypt } from '../../src/core/cfb';
import { PAYLOAD_OVERHEAD } from '../../src/core/constants';
import { CapacityError } from '../../src/core/errors';
import { generateKey } from '../../src/core/keygen';
import {
  capacityBytes,
  embedBits,
  forceOpaque,
  lsbIndex,
  messageCapacity,
  readBytes,
} from '../../src/core/lsb';
import { buildPayload, parseHeader } from '../../src/core/payload';

function samplePixels(width: number, height: number): Uint8ClampedArray {
  return Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => (i * 53 + 7) & 0xff);
}

describe('kapasitas', () => {
  it('floor(lebar × tinggi × 3 / 8) byte, pesan dikurangi 20 byte header', () => {
    expect(capacityBytes(256, 256)).toBe(24576);
    expect(messageCapacity(256, 256)).toBe(24556);
    expect(capacityBytes(3, 3)).toBe(3);
    expect(messageCapacity(3, 3)).toBe(0);
  });
});

describe('penyisipan dan pembacaan LSB', () => {
  it('bit ke-k masuk ke piksel floor(k / 3), kanal k mod 3', () => {
    expect([0, 1, 2, 3, 4, 5].map(lsbIndex)).toEqual([0, 1, 2, 4, 5, 6]);
  });

  it('menyisipkan MSB lebih dulu dan tidak menyentuh alfa', () => {
    const pixels = new Uint8ClampedArray(4 * 4).fill(0);
    for (let i = 3; i < pixels.length; i += 4) pixels[i] = 77;
    embedBits(pixels, Uint8Array.of(0b10110001));
    const lsb = [0, 1, 2, 4, 5, 6, 8, 9].map((i) => pixels[i] & 1);
    expect(lsb).toEqual([1, 0, 1, 1, 0, 0, 0, 1]);
    expect([3, 7, 11, 15].map((i) => pixels[i])).toEqual([77, 77, 77, 77]);
  });

  it('hanya mengubah LSB: selisih setiap nilai paling besar 1', () => {
    const cover = samplePixels(16, 16);
    const stego = cover.slice();
    embedBits(
      stego,
      Uint8Array.from({ length: 50 }, (_, i) => i * 5),
    );
    expect(stego.every((value, i) => Math.abs(value - cover[i]) <= 1)).toBe(true);
  });

  it('round-trip: byte yang dibaca sama dengan payload', () => {
    const pixels = samplePixels(32, 32);
    const payload = Uint8Array.from({ length: 300 }, (_, i) => (i * 91) & 0xff);
    embedBits(pixels, payload);
    expect(readBytes(pixels, 0, payload.length)).toEqual(payload);
    expect(readBytes(pixels, 10, 5)).toEqual(payload.slice(10, 15));
  });

  it('melempar CapacityError bila payload melebihi kapasitas', () => {
    const pixels = samplePixels(8, 8);
    const capacity = capacityBytes(8, 8);
    expect(() => embedBits(pixels, new Uint8Array(capacity + 1))).toThrow(CapacityError);
    try {
      embedBits(pixels, new Uint8Array(capacity + 1));
    } catch (error) {
      expect(error).toMatchObject({ needed: capacity + 1, capacity });
    }
  });

  it('forceOpaque menyalin piksel dengan alfa 255 tanpa mengubah aslinya', () => {
    const pixels = Uint8ClampedArray.of(10, 20, 30, 0, 40, 50, 60, 128);
    const opaque = forceOpaque(pixels);
    expect(Array.from(opaque)).toEqual([10, 20, 30, 255, 40, 50, 60, 255]);
    expect(pixels[3]).toBe(0);
  });
});

describe('alur lengkap di core', () => {
  it('pesan non-ASCII (emoji) kembali utuh setelah enkripsi, sisip, ekstrak, dekripsi', () => {
    const message = 'Halo 👋 rapat di GK1, ruang 3 ✓';
    const key = generateKey('kripto2026');
    const iv = fromHex('0f0e0d0c0b0a09080706050403020100');
    const cover = forceOpaque(samplePixels(40, 30));
    embedBits(cover, buildPayload(iv, cfbEncrypt(key, iv, utf8Encode(message))));

    const header = parseHeader(readBytes(cover, 0, PAYLOAD_OVERHEAD));
    const cipher = readBytes(cover, PAYLOAD_OVERHEAD, header.cipherLen);
    expect(utf8Decode(cfbDecrypt(key, header.iv, cipher))).toBe(message);
  });
});
