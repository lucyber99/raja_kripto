const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: false });

/** UTF-8(teks). */
export function utf8Encode(text: string): Uint8Array {
  return encoder.encode(text);
}

/** Kebalikan UTF-8. Urutan byte tidak sah menjadi U+FFFD, tidak melempar galat. */
export function utf8Decode(bytes: Uint8Array): string {
  return decoder.decode(bytes);
}

/** Setiap byte menjadi dua digit hex huruf kecil, misalnya 0x0f menjadi "0f". */
export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Kebalikan toHex; menolak panjang ganjil atau karakter selain 0-9 dan a-f. */
export function fromHex(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || /[^0-9a-f]/i.test(hex)) {
    throw new RangeError('Teks hex harus berisi pasangan digit 0-9 atau a-f.');
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/** A ‖ B ‖ …: menyambung beberapa deret byte sesuai urutan. */
export function concatBytes(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Sama jika panjangnya sama dan setiap byte pada posisi yang sama bernilai sama. */
export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

/** Pola beda bit: a ⊕ b, byte demi byte. */
export function bitDiff(a: Uint8Array, b: Uint8Array): Uint8Array {
  if (a.length !== b.length) throw new RangeError('Panjang kedua data harus sama.');
  return a.map((byte, i) => byte ^ b[i]);
}

/** Jumlah bit 1 dalam satu byte. */
export function popcount(byte: number): number {
  let count = 0;
  for (let value = byte & 0xff; value !== 0; value &= value - 1) count++;
  return count;
}

/** Bilangan 32-bit tak bertanda sebagai 4 byte big-endian (byte paling signifikan lebih dulu). */
export function writeUint32BE(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, false);
  return bytes;
}

/** Kebalikan writeUint32BE, dibaca mulai dari byte ke-offset. */
export function readUint32BE(bytes: Uint8Array, offset = 0): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, false);
}
