import { createPageHeader } from '../components/Readouts';
import { h } from '../dom';
import { createDetailsWindow } from './uji/detailsWindow';
import { createEncryptWindow } from './uji/encryptWindow';
import { createExtractWindow } from './uji/extractWindow';

export function renderUjiPage(container: HTMLElement): void {
  container.append(
    createPageHeader(
      'Uji Algoritma',
      'Enkripsi pesan dengan AES-256 mode CFB, sisipkan ke bit terakhir piksel cover image, lalu ekstrak kembali dengan password yang sama.',
    ),
    h(
      'div',
      { class: 'uji-grid' },
      createEncryptWindow(),
      createExtractWindow(),
      createDetailsWindow(),
    ),
  );
}
