/*
 * Cross-check parity web (Vite/TS) <-> referensi Python (alur/stego_aes_cfb.py).
 *
 * Dijalankan dari folder website:
 *   npm run test:parity
 *
 * Tiga langkah penuh:
 *   1. `npm run test:parity`       -> menghasilkan artefak web di xcheck/
 *   2. `xcheck/.venv/Scripts/python.exe xcheck/run_xcheck.py` -> artefak Python
 *   3. `npm run test:parity`       -> memverifikasi kedua arah
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { fromHex, toHex, utf8Encode } from '../src/core/bytes';
import { embedMessage, extractMessage } from '../src/services/stegoService';

const DIR = dirname(fileURLToPath(import.meta.url));
const W = 128;
const H = 128;
const PASSWORD = 'rahasia123';
const MSG = 'Pesan uji lintas implementasi: AES-256-CFB + LSB. 1234567890 — é✓';
const IV_HEX = '000102030405060708090a0b0c0d0e0f';

// Node tidak punya ImageData; polyfill minimal supaya stegoService bisa jalan.
class FakeImageData {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  colorSpace = 'srgb';
  constructor(data: Uint8ClampedArray, width: number, height: number) {
    this.data = data;
    this.width = width;
    this.height = height;
  }
}
(globalThis as unknown as { ImageData: unknown }).ImageData = FakeImageData;

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0);
}

function makeCover(): Uint8ClampedArray {
  const rnd = lcg(2026);
  const data = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < data.length; i++) data[i] = rnd() & 0xff;
  return data;
}

interface WebResult {
  key_hex: string;
  iv_hex: string;
  cipher_hex: string;
  payload_len: number;
  pixels_used: number;
  mse: number;
  psnr: number;
  msg: string;
  password: string;
  width: number;
  height: number;
  hashed_at: string;
}

interface PyResult {
  key_hex: string;
  iv_hex: string;
  cipher_hex: string;
  cipher_matches_web: boolean;
  stego_matches_web: boolean;
  python_extract_of_web_stego: string;
  python_extract_matches: boolean;
}

test('A: web embed -> artefak untuk Python', () => {
  mkdirSync(DIR, { recursive: true });
  const cover = { data: makeCover(), width: W, height: H } as unknown as ImageData;
  const iv = fromHex(IV_HEX);
  const outcome = embedMessage(cover, utf8Encode(MSG), PASSWORD, iv);

  writeFileSync(join(DIR, 'web_cover_rgba.bin'), Buffer.from(outcome.cover.data.buffer));
  writeFileSync(join(DIR, 'web_stego_rgba.bin'), Buffer.from(outcome.stego.data.buffer));

  const meta: WebResult = {
    key_hex: toHex(outcome.key),
    iv_hex: toHex(outcome.iv),
    cipher_hex: toHex(outcome.cipher),
    payload_len: outcome.payloadLen,
    pixels_used: outcome.pixelsUsed,
    mse: outcome.mse,
    psnr: outcome.psnr,
    msg: MSG,
    password: PASSWORD,
    width: W,
    height: H,
    hashed_at: new Date().toISOString(),
  };
  writeFileSync(join(DIR, 'web_result.json'), JSON.stringify(meta, null, 2));

  // Sanity: ekstraksi internal web harus mengembalikan pesan asli.
  const back = extractMessage(outcome.stego, PASSWORD);
  expect(Buffer.from(back.plain).toString('utf8')).toBe(MSG);
  console.log(
    '[A] payload=',
    meta.payload_len,
    'PSNR=',
    meta.psnr.toFixed(2),
    'cipher=',
    meta.cipher_hex,
  );
});

test('B: verifikasi keluaran Python', () => {
  const pyPath = join(DIR, 'py_result.json');
  if (!existsSync(pyPath)) {
    console.log('[B] py_result.json belum ada; jalankan xcheck/run_xcheck.py lebih dulu.');
    return;
  }
  const web = JSON.parse(readFileSync(join(DIR, 'web_result.json'), 'utf8')) as WebResult;
  const py = JSON.parse(readFileSync(pyPath, 'utf8')) as PyResult;

  console.log('[B] key_match =', py.key_hex === web.key_hex);
  console.log('[B] cipher_match =', py.cipher_hex === web.cipher_hex);
  console.log('[B] stego_byte_equal =', py.stego_matches_web);
  console.log('[B] python_extract_of_web_stego =', JSON.stringify(py.python_extract_of_web_stego));
  console.log('[B] python_extract_matches =', py.python_extract_matches);

  expect(py.key_hex).toBe(web.key_hex);
  expect(py.cipher_hex).toBe(web.cipher_hex);
  expect(py.stego_matches_web).toBe(true);
  expect(py.python_extract_matches).toBe(true);
  expect(py.cipher_matches_web).toBe(true);

  // Arah sebaliknya: stego buatan Python diekstrak oleh web.
  const rgb = readFileSync(join(DIR, 'py_stego_rgb.bin'));
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    rgba[i * 4] = rgb[i * 3];
    rgba[i * 4 + 1] = rgb[i * 3 + 1];
    rgba[i * 4 + 2] = rgb[i * 3 + 2];
    rgba[i * 4 + 3] = 255;
  }
  const stegoPy = { data: rgba, width: W, height: H } as unknown as ImageData;
  const webExtractOfPy = Buffer.from(extractMessage(stegoPy, PASSWORD).plain).toString('utf8');
  console.log('[B] web_extract_of_py_stego =', JSON.stringify(webExtractOfPy));
  expect(webExtractOfPy).toBe(MSG);
});
