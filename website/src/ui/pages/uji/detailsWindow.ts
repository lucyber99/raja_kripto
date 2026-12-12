import {
  formatBytes,
  formatDb,
  formatDecimal,
  formatHex,
  formatInteger,
} from '../../../services/format';
import type { EmbedResult } from '../../../services/stegoService';
import { subscribe } from '../../../state/store';
import { createMetricList, createValueList } from '../../components/Readouts';
import { stateMessage } from '../../components/StatusLine';
import { createWindow } from '../../components/Window';
import { h, imageCanvas } from '../../dom';

/** Cipherteks panjang dipotong supaya panel tetap terbaca. */
const CIPHER_PREVIEW_BYTES = 64;
const MSE_DIGITS = 6;

function metricsSection(result: EmbedResult): Node[] {
  return [
    createMetricList([
      ['PSNR (dB)', formatDb(result.psnr)],
      ['MSE', formatDecimal(result.mse, MSE_DIGITS)],
      ['Ukuran payload (byte)', formatInteger(result.payloadLen)],
      ['Piksel terpakai', formatInteger(result.pixelsUsed)],
      ['Waktu proses (ms)', formatDecimal(result.ms, 1)],
    ]),
    h(
      'p',
      { class: 'field__hint' },
      'Payload = 4 byte panjang cipherteks + 16 byte IV + n byte cipherteks. Waktu proses mencakup pembangkitan kunci, enkripsi, dan penyisipan, tanpa penyimpanan PNG.',
    ),
  ];
}

function valuesSection(result: EmbedResult): HTMLElement {
  const truncated = result.cipher.length > CIPHER_PREVIEW_BYTES;
  const suffix = truncated ? `, ${CIPHER_PREVIEW_BYTES} byte pertama` : '';
  return h(
    'section',
    { class: 'details-grid__part' },
    h('h3', { class: 'output__title' }, 'Kunci, IV, dan cipherteks'),
    createValueList([
      ['Kunci K = SHA-256(password)', formatHex(result.key)],
      ['IV (16 byte acak)', formatHex(result.iv)],
      [
        `Cipherteks C (${formatBytes(result.cipher.length)}${suffix})`,
        formatHex(result.cipher, CIPHER_PREVIEW_BYTES),
      ],
    ]),
  );
}

function figure(image: ImageData, label: string, caption: string): HTMLElement {
  return h(
    'figure',
    { class: 'compare__item' },
    imageCanvas(image, label, 'compare__image'),
    h('figcaption', {}, caption),
  );
}

function compareSection(result: EmbedResult): HTMLElement {
  return h(
    'section',
    { class: 'details-grid__part' },
    h('h3', { class: 'output__title' }, 'Cover image dan stego-image'),
    h(
      'div',
      { class: 'compare' },
      figure(result.cover, 'Cover image dengan alfa 255', 'Cover image (alfa 255)'),
      figure(result.stego, 'Stego-image', 'Stego-image'),
    ),
    h(
      'p',
      { class: 'field__hint' },
      'Setiap nilai R, G, B berubah paling banyak 1 tingkat, jadi perbedaannya tidak terlihat mata.',
    ),
  );
}

export function createDetailsWindow(): HTMLElement {
  const win = createWindow('Rincian Proses', 'span-full');
  let shown: EmbedResult | null | undefined;
  let busyShown: boolean | undefined;

  subscribe((state) => {
    if (state.embedResult === shown && state.embedBusy === busyShown) return;
    shown = state.embedResult;
    busyShown = state.embedBusy;
    if (state.embedBusy)
      win.body.replaceChildren(stateMessage('Memproses enkripsi dan penyisipan…'));
    else if (!shown)
      win.body.replaceChildren(
        stateMessage('Belum ada proses. Rincian muncul setelah langkah 1 berhasil.'),
      );
    else {
      const grid = h('div', { class: 'details-grid' }, valuesSection(shown), compareSection(shown));
      win.body.replaceChildren(...metricsSection(shown), grid);
    }
  });
  return win.root;
}
