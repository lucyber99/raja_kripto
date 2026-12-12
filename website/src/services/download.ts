// Safari membutuhkan URL objek tetap hidup sampai unduhan dimulai.
const REVOKE_DELAY_MS = 60_000;

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

/** "foto liburan.jpg" menjadi "stego-foto-liburan.png". */
export function stegoFileName(coverName: string | null): string {
  const base = (coverName ?? 'gambar').replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '-');
  return `stego-${base || 'gambar'}.png`;
}
