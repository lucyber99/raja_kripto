import CryptoJS from 'crypto-js/core';

export type WordArray = CryptoJS.lib.WordArray;

/** CryptoJS menyimpan data sebagai word 32-bit big-endian: byte ke-i ada di word floor(i / 4). */
export function bytesToWords(bytes: Uint8Array): number[] {
  const words = new Array<number>(Math.ceil(bytes.length / 4)).fill(0);
  for (let i = 0; i < bytes.length; i++) {
    words[i >>> 2] |= bytes[i] << (24 - (i % 4) * 8);
  }
  return words;
}

/** Byte ke-i = (word[floor(i / 4)] >>> (24 − 8 × (i mod 4))) AND 0xFF. */
export function wordsToBytes(words: number[], length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    bytes[i] = (words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
  }
  return bytes;
}

/** Uint8Array menjadi WordArray CryptoJS dengan sigBytes = panjang data. */
export function toWordArray(bytes: Uint8Array): WordArray {
  return CryptoJS.lib.WordArray.create(bytesToWords(bytes), bytes.length);
}

/** WordArray CryptoJS menjadi Uint8Array sepanjang sigBytes. */
export function fromWordArray(wordArray: WordArray): Uint8Array {
  return wordsToBytes(wordArray.words, wordArray.sigBytes);
}
