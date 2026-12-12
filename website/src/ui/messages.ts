import { CapacityError, ImageLoadError, MissingInputError, NoPayloadError } from '../core/errors';
import { formatInteger } from '../services/format';

/** Teks status dan galat; empat yang pertama persis tabel "Status dan galat" di spesifikasi 2.2. */
export const MESSAGES = {
  noCover: 'Pilih cover image terlebih dahulu.',
  noPayload:
    'Tidak ditemukan pesan di gambar ini, atau gambar sudah berubah (misalnya dikompresi JPEG).',
  unreadable: 'Gambar tidak bisa dibaca. Coba file PNG lain.',
  noPlaintext: 'Tulis plainteks terlebih dahulu.',
  noPassword: 'Isi password terlebih dahulu.',
  noStegoFile: 'Pilih file PNG stego-image terlebih dahulu.',
} as const;

export function tooLongMessage(needed: number, capacity: number): string {
  return `Pesan terlalu panjang: butuh ${formatInteger(needed)} byte, kapasitas ${formatInteger(capacity)} byte.`;
}

/** Menerjemahkan galat bertipe dari lapisan bawah menjadi kalimat untuk pengguna. */
export function errorMessage(error: unknown): string {
  if (error instanceof CapacityError) return tooLongMessage(error.needed, error.capacity);
  if (error instanceof NoPayloadError) return MESSAGES.noPayload;
  if (error instanceof ImageLoadError) return MESSAGES.unreadable;
  if (error instanceof MissingInputError) {
    return error.field === 'plaintext' ? MESSAGES.noPlaintext : MESSAGES.noPassword;
  }
  const detail = error instanceof Error ? error.message : String(error);
  return `Terjadi galat yang tidak terduga: ${detail}`;
}
