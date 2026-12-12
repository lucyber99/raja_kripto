import { downloadBlob, stegoFileName } from '../../../services/download';
import type { EmbedResult } from '../../../services/stegoService';
import { subscribe } from '../../../state/store';
import { createButton } from '../../components/Button';
import { h } from '../../dom';

/** Pratinjau stego-image dan tombol unduh di bawah form langkah 1. */
export function createStegoOutput(): HTMLElement {
  const root = h('div', { class: 'output', hidden: true });
  let shown: EmbedResult | null = null;
  let url: string | null = null;

  subscribe((state) => {
    if (state.embedResult === shown) return;
    shown = state.embedResult;
    if (url) URL.revokeObjectURL(url);
    url = null;
    root.replaceChildren();
    root.hidden = shown === null;
    if (!shown) return;

    const result = shown;
    const filename = stegoFileName(state.embedCoverName);
    url = URL.createObjectURL(result.stegoPng);
    root.append(
      h('h3', { class: 'output__title' }, 'Stego-image'),
      h('img', {
        class: 'output__image',
        src: url,
        width: result.stego.width,
        height: result.stego.height,
        alt: 'Pratinjau stego-image hasil penyisipan',
      }),
      h(
        'div',
        { class: 'actions' },
        createButton('Unduh stego-image (.png)', () => downloadBlob(result.stegoPng, filename)),
      ),
    );
  });
  return root;
}
