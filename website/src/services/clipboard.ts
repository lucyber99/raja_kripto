/** Cadangan untuk konteks tidak aman (misalnya http lewat alamat IP), tempat navigator.clipboard tidak ada. */
function copyViaEvent(plain: string, html?: string): void {
  const onCopy = (event: ClipboardEvent) => {
    event.clipboardData?.setData('text/plain', plain);
    if (html) event.clipboardData?.setData('text/html', html);
    event.preventDefault();
  };
  document.addEventListener('copy', onCopy);
  try {
    if (!document.execCommand('copy')) throw new Error('Browser menolak perintah salin.');
  } finally {
    document.removeEventListener('copy', onCopy);
  }
}

/** Menyalin teks biasa, dan HTML bila diberikan, ke clipboard dalam satu langkah. */
export async function copyToClipboard(plain: string, html?: string): Promise<void> {
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (html && clipboard?.write && typeof ClipboardItem !== 'undefined') {
    await clipboard.write([
      new ClipboardItem({
        'text/plain': new Blob([plain], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      }),
    ]);
    return;
  }
  if (!html && clipboard?.writeText) {
    await clipboard.writeText(plain);
    return;
  }
  copyViaEvent(plain, html);
}
