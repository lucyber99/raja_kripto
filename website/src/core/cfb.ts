import { createBlockEncryptor } from './aesBlock';
import { AES_BLOCK_LEN, IV_LEN } from './constants';

function assertIv(iv: Uint8Array): void {
  if (iv.length !== IV_LEN) throw new RangeError(`IV harus ${IV_LEN} byte.`);
}

/**
 * AES-256 mode CFB-128 tanpa padding: C_i = P_i ⊕ E_K(C_{i−1}), dengan C_0 = IV.
 * Blok terakhir yang tidak penuh di-XOR dengan sebagian keystream, jadi |C| = |P|.
 */
export function cfbEncrypt(key: Uint8Array, iv: Uint8Array, plain: Uint8Array): Uint8Array {
  assertIv(iv);
  const encryptBlock = createBlockEncryptor(key);
  const cipher = new Uint8Array(plain.length);
  let previous = iv;
  for (let start = 0; start < plain.length; start += AES_BLOCK_LEN) {
    const keystream = encryptBlock(previous);
    const end = Math.min(start + AES_BLOCK_LEN, plain.length);
    for (let j = start; j < end; j++) cipher[j] = plain[j] ^ keystream[j - start];
    previous = cipher.subarray(start, end);
  }
  return cipher;
}

/** P_i = C_i ⊕ E_K(C_{i−1}). Dekripsi juga hanya memakai fungsi enkripsi blok E. */
export function cfbDecrypt(key: Uint8Array, iv: Uint8Array, cipher: Uint8Array): Uint8Array {
  assertIv(iv);
  const encryptBlock = createBlockEncryptor(key);
  const plain = new Uint8Array(cipher.length);
  let previous = iv;
  for (let start = 0; start < cipher.length; start += AES_BLOCK_LEN) {
    const keystream = encryptBlock(previous);
    const end = Math.min(start + AES_BLOCK_LEN, cipher.length);
    for (let j = start; j < end; j++) plain[j] = cipher[j] ^ keystream[j - start];
    previous = cipher.subarray(start, end);
  }
  return plain;
}
