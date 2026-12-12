import SHA256 from 'crypto-js/sha256';
import { utf8Encode } from './bytes';
import { fromWordArray, toWordArray } from './wordArray';

/** K = SHA-256(UTF-8(password)): 32 byte, dipakai langsung sebagai kunci AES-256. */
export function generateKey(password: string): Uint8Array {
  return fromWordArray(SHA256(toWordArray(utf8Encode(password))));
}
