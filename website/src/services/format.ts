import { toHex } from '../core/bytes';

export const MARK = { ok: '[ OK ]', fail: '[ GAGAL ]', warn: '[ ! ]' } as const;

export function mark(passed: boolean): string {
  return passed ? MARK.ok : MARK.fail;
}

const integerFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

export function formatInteger(value: number): string {
  return integerFormat.format(value);
}

export function formatDecimal(value: number, digits: number): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatBytes(value: number): string {
  return `${formatInteger(value)} byte`;
}

/** PSNR dalam dB dengan 2 desimal; "∞" bila MSE = 0. */
export function formatDb(value: number): string {
  return Number.isFinite(value) ? formatDecimal(value, 2) : '∞';
}

export function formatPercent(value: number): string {
  return `${formatDecimal(value, 2)}%`;
}

/** Hex lengkap, atau hanya maxBytes pertama diikuti "…" bila data lebih panjang. */
export function formatHex(bytes: Uint8Array, maxBytes = Infinity): string {
  return bytes.length <= maxBytes ? toHex(bytes) : `${toHex(bytes.subarray(0, maxBytes))}…`;
}

export function imageSizeLabel(width: number, height: number): string {
  return `${width} × ${height} px`;
}

/** Karakter kontrol C0 (U+0000 sampai U+001F), DEL, dan C1 (U+0080 sampai U+009F). */
function isControl(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return code < 0x20 || (code >= 0x7f && code <= 0x9f);
}

/** Pratinjau teks hasil dekripsi untuk sel tabel: karakter kontrol menjadi "·", lalu dipotong. */
export function previewText(text: string, maxChars = 24): string {
  const chars = Array.from(text, (char) => (isControl(char) ? '·' : char));
  return chars.length <= maxChars ? chars.join('') : `${chars.slice(0, maxChars).join('')}…`;
}
