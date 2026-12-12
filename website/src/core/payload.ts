import { concatBytes, readUint32BE, writeUint32BE } from './bytes';
import { HEADER_LEN, IV_LEN, PAYLOAD_OVERHEAD } from './constants';

export interface PayloadHeader {
  cipherLen: number;
  iv: Uint8Array;
}

/** Payload = n (uint32 big-endian, 4 byte) ‖ IV (16 byte) ‖ C (n byte). */
export function buildPayload(iv: Uint8Array, cipher: Uint8Array): Uint8Array {
  if (iv.length !== IV_LEN) throw new RangeError(`IV harus ${IV_LEN} byte.`);
  return concatBytes(writeUint32BE(cipher.length), iv, cipher);
}

/** Membaca 20 byte pertama payload: panjang cipherteks n, lalu IV. */
export function parseHeader(header: Uint8Array): PayloadHeader {
  if (header.length < PAYLOAD_OVERHEAD) {
    throw new RangeError(`Header payload harus ${PAYLOAD_OVERHEAD} byte.`);
  }
  return {
    cipherLen: readUint32BE(header, 0),
    iv: header.slice(HEADER_LEN, PAYLOAD_OVERHEAD),
  };
}

/** Header sah jika n > 0 dan 20 + n ≤ kapasitas total gambar. */
export function isValidCipherLen(cipherLen: number, capacity: number): boolean {
  return cipherLen > 0 && PAYLOAD_OVERHEAD + cipherLen <= capacity;
}
