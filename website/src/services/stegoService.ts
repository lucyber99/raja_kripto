import { utf8Decode, utf8Encode } from '../core/bytes';
import { cfbDecrypt, cfbEncrypt } from '../core/cfb';
import { IV_LEN, PAYLOAD_OVERHEAD } from '../core/constants';
import { CapacityError, MissingInputError, NoPayloadError } from '../core/errors';
import { generateKey } from '../core/keygen';
import {
  capacityBytes,
  embedBits,
  forceOpaque,
  messageCapacity,
  pixelsUsed,
  readBytes,
} from '../core/lsb';
import { mse, psnr } from '../core/metrics';
import { buildPayload, isValidCipherLen, parseHeader } from '../core/payload';
import { toPngBlob } from './imageIO';

export interface EmbedOutcome {
  stego: ImageData;
  /** Cover dengan alfa 255: acuan MSE dan PSNR. */
  cover: ImageData;
  key: Uint8Array;
  iv: Uint8Array;
  cipher: Uint8Array;
  payloadLen: number;
  pixelsUsed: number;
  mse: number;
  psnr: number;
  /** Waktu pembangkitan kunci, enkripsi, dan penyisipan; tanpa penyimpanan PNG. */
  ms: number;
}

export interface EmbedResult extends EmbedOutcome {
  stegoPng: Blob;
}

export interface ExtractResult {
  plaintext: string;
  iv: Uint8Array;
  cipherLen: number;
}

export interface ExtractedBytes {
  plain: Uint8Array;
  iv: Uint8Array;
  cipher: Uint8Array;
}

export function messageByteLength(text: string): number {
  return utf8Encode(text).length;
}

export function messageCapacityOf(image: { width: number; height: number }): number {
  return messageCapacity(image.width, image.height);
}

export function randomIv(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(IV_LEN));
}

/** Langkah 1 dengan IV yang ditentukan pemanggil; laman Metrik memakai IV tetap. */
export function embedMessage(
  cover: ImageData,
  message: Uint8Array,
  password: string,
  iv: Uint8Array,
): EmbedOutcome {
  const capacity = messageCapacity(cover.width, cover.height);
  if (message.length > capacity) throw new CapacityError(message.length, capacity);

  const started = performance.now();
  const key = generateKey(password);
  const cipher = cfbEncrypt(key, iv, message);
  const payload = buildPayload(iv, cipher);
  const coverPixels = forceOpaque(cover.data);
  const stegoPixels = coverPixels.slice();
  embedBits(stegoPixels, payload);
  const ms = performance.now() - started;

  const error = mse(coverPixels, stegoPixels);
  return {
    stego: new ImageData(stegoPixels, cover.width, cover.height),
    cover: new ImageData(coverPixels, cover.width, cover.height),
    key,
    iv,
    cipher,
    payloadLen: payload.length,
    pixelsUsed: pixelsUsed(payload.length),
    mse: error,
    psnr: psnr(error),
    ms,
  };
}

/** K = SHA-256(password), IV acak, C = AES-256-CFB(P), payload disisipkan, hasil disimpan PNG. */
export async function encryptAndEmbed(
  cover: ImageData,
  plaintext: string,
  password: string,
): Promise<EmbedResult> {
  if (plaintext === '') throw new MissingInputError('plaintext');
  if (password === '') throw new MissingInputError('password');
  const outcome = embedMessage(cover, utf8Encode(plaintext), password, randomIv());
  return { ...outcome, stegoPng: await toPngBlob(outcome.stego) };
}

/** Membaca n dan IV dari header, membaca C, lalu P = C ⊕ keystream CFB dengan K = SHA-256(password). */
export function extractMessage(stego: ImageData, password: string): ExtractedBytes {
  const capacity = capacityBytes(stego.width, stego.height);
  if (capacity < PAYLOAD_OVERHEAD) throw new NoPayloadError();
  const { cipherLen, iv } = parseHeader(readBytes(stego.data, 0, PAYLOAD_OVERHEAD));
  if (!isValidCipherLen(cipherLen, capacity)) throw new NoPayloadError();
  const cipher = readBytes(stego.data, PAYLOAD_OVERHEAD, cipherLen);
  return { plain: cfbDecrypt(generateKey(password), iv, cipher), iv, cipher };
}

export function extractAndDecrypt(stego: ImageData, password: string): ExtractResult {
  if (password === '') throw new MissingInputError('password');
  const { plain, iv, cipher } = extractMessage(stego, password);
  return { plaintext: utf8Decode(plain), iv, cipherLen: cipher.length };
}
