import CryptoJS from 'crypto-js/core';
import 'crypto-js/aes';
import 'crypto-js/mode-ecb';
import 'crypto-js/pad-nopadding';
import { AES_BLOCK_LEN, AES_KEY_LEN } from './constants';
import { bytesToWords, toWordArray, wordsToBytes } from './wordArray';

// encryptBlock ada di CryptoJS tetapi tidak dideklarasikan di @types/crypto-js.
interface RawBlockCipher {
  encryptBlock(words: number[], offset: number): void;
}

/**
 * Fungsi blok E_K(X) AES-256: 16 byte masuk, 16 byte keluar.
 * CryptoJS AES dipakai dalam mode ECB tanpa padding dan hanya encryptBlock yang dipanggil.
 */
export function createBlockEncryptor(key: Uint8Array): (block: Uint8Array) => Uint8Array {
  if (key.length !== AES_KEY_LEN) {
    throw new RangeError(`Kunci AES-256 harus ${AES_KEY_LEN} byte.`);
  }
  const cipher = CryptoJS.algo.AES.createEncryptor(toWordArray(key), {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.NoPadding,
  }) as unknown as RawBlockCipher;

  return (block) => {
    if (block.length !== AES_BLOCK_LEN) {
      throw new RangeError(`Blok AES harus ${AES_BLOCK_LEN} byte.`);
    }
    const words = bytesToWords(block);
    cipher.encryptBlock(words, 0);
    return wordsToBytes(words, AES_BLOCK_LEN);
  };
}
