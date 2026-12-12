/** Panjang medan "panjang cipherteks" di awal payload (uint32 big-endian). */
export const HEADER_LEN = 4;
/** Panjang IV AES, sama dengan satu blok. */
export const IV_LEN = 16;
/** Header payload lengkap: panjang cipherteks + IV = 20 byte. */
export const PAYLOAD_OVERHEAD = HEADER_LEN + IV_LEN;

export const AES_BLOCK_LEN = 16;
export const AES_KEY_LEN = 32;
export const BITS_PER_BYTE = 8;

/** LSB hanya memakai kanal R, G, B; kanal alfa tidak dipakai. */
export const CHANNELS_USED = 3;
export const RGBA_STRIDE = 4;
export const ALPHA_OFFSET = 3;
export const OPAQUE_ALPHA = 255;
export const LSB_CLEAR_MASK = 0xfe;
export const MAX_PIXEL_VALUE = 255;

export const PSNR_THRESHOLD_DB = 40;
/** Batas "mendekati 50%" untuk avalanche akibat perubahan password: 50 ± 10 poin persen. */
export const AVALANCHE_IDEAL_PERCENT = 50;
export const AVALANCHE_TOLERANCE_PERCENT = 10;

// Data uji default laman Metrik (spesifikasi 2.3).
export const TEST_PASSWORD = 'kripto2026';
export const TEST_MESSAGE_LENGTHS: readonly number[] = [16, 100, 1000];
export const TEST_IMAGE_SIZES: readonly { width: number; height: number }[] = [
  { width: 256, height: 256 },
  { width: 512, height: 512 },
  { width: 1024, height: 768 },
];
export const TEST_IMAGE_SEED = 2026;
/** IV tetap untuk pengujian supaya MSE, PSNR, dan avalanche bisa direproduksi. */
export const TEST_IV_HEX = '000102030405060708090a0b0c0d0e0f';
/** Kalimat dasar pesan uji, diulang lalu dipotong sesuai panjang yang diminta. */
export const TEST_MESSAGE_BASE = 'Rapat jam 09.00 di GK1 ruang 3. ';
/** Password uji 4 dan 5: satu karakter, huruf kapital, dan panjang berbeda dari kripto2026. */
export const ALTERED_PASSWORD = 'kripto2027';
export const WRONG_PASSWORDS: readonly string[] = ['kripto2027', 'Kripto2026', 'kripto202'];
/** Panjang pesan untuk uji yang memakai satu kasus (uji 5, 6, 8). */
export const SINGLE_CASE_LENGTH = 100;
/** Posisi bit cipherteks yang dibalik pada uji 6: bit pertama, tengah blok 3, bit terakhir. */
export const BIT_FLIP_POSITIONS: readonly number[] = [0, 320, 799];
export const JPEG_QUALITY = 0.92;
