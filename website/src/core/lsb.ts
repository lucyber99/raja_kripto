import {
  ALPHA_OFFSET,
  BITS_PER_BYTE,
  CHANNELS_USED,
  LSB_CLEAR_MASK,
  OPAQUE_ALPHA,
  PAYLOAD_OVERHEAD,
  RGBA_STRIDE,
} from './constants';
import { CapacityError } from './errors';

/** Kapasitas total = floor(lebar × tinggi × 3 / 8) byte, termasuk header 20 byte. */
export function capacityBytes(width: number, height: number): number {
  return Math.floor((width * height * CHANNELS_USED) / BITS_PER_BYTE);
}

/** Kapasitas pesan = kapasitas total − 20 byte header, minimal 0. */
export function messageCapacity(width: number, height: number): number {
  return Math.max(0, capacityBytes(width, height) - PAYLOAD_OVERHEAD);
}

function pixelCapacity(pixels: Uint8ClampedArray): number {
  return capacityBytes(pixels.length / RGBA_STRIDE, 1);
}

/** Indeks data RGBA untuk bit ke-k: piksel floor(k / 3), kanal k mod 3 (0 = R, 1 = G, 2 = B). */
export function lsbIndex(k: number): number {
  return Math.floor(k / CHANNELS_USED) * RGBA_STRIDE + (k % CHANNELS_USED);
}

/** Salinan piksel dengan alfa 255. Piksel transparan bisa mengubah nilai RGB saat disimpan. */
export function forceOpaque(pixels: Uint8ClampedArray): Uint8ClampedArray<ArrayBuffer> {
  const copy = new Uint8ClampedArray(pixels);
  for (let i = ALPHA_OFFSET; i < copy.length; i += RGBA_STRIDE) copy[i] = OPAQUE_ALPHA;
  return copy;
}

/**
 * Bit ke-k payload (MSB lebih dulu) masuk ke lsbIndex(k): nilai_baru = (nilai_lama AND 0xFE) OR bit.
 * Array yang diberikan diubah langsung, jadi pemanggil memberikan salinan cover.
 */
export function embedBits(pixels: Uint8ClampedArray, payload: Uint8Array): void {
  const capacity = pixelCapacity(pixels);
  if (payload.length > capacity) throw new CapacityError(payload.length, capacity);
  const totalBits = payload.length * BITS_PER_BYTE;
  for (let k = 0; k < totalBits; k++) {
    const byte = payload[Math.floor(k / BITS_PER_BYTE)];
    const bit = (byte >>> (BITS_PER_BYTE - 1 - (k % BITS_PER_BYTE))) & 1;
    const index = lsbIndex(k);
    pixels[index] = (pixels[index] & LSB_CLEAR_MASK) | bit;
  }
}

/** Kebalikan embedBits: membaca count byte payload mulai dari byte ke-startByte. */
export function readBytes(pixels: Uint8ClampedArray, startByte: number, count: number): Uint8Array {
  if (startByte < 0 || count < 0 || startByte + count > pixelCapacity(pixels)) {
    throw new RangeError('Rentang byte di luar kapasitas gambar.');
  }
  const bytes = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    let value = 0;
    for (let b = 0; b < BITS_PER_BYTE; b++) {
      const k = (startByte + i) * BITS_PER_BYTE + b;
      value = (value << 1) | (pixels[lsbIndex(k)] & 1);
    }
    bytes[i] = value;
  }
  return bytes;
}

/** Piksel terpakai = ceil(8 × |payload| / 3), karena setiap piksel menampung 3 bit. */
export function pixelsUsed(payloadLength: number): number {
  return Math.ceil((payloadLength * BITS_PER_BYTE) / CHANNELS_USED);
}
