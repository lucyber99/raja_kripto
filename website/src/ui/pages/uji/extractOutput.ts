import { formatBytes, formatHex, MARK } from '../../../services/format';
import type { ExtractResult } from '../../../services/stegoService';
import { subscribe } from '../../../state/store';
import { createValueList } from '../../components/Readouts';
import { h } from '../../dom';

/** Plainteks hasil dekripsi beserta IV dan panjang cipherteks yang terbaca dari header. */
export function createExtractOutput(): HTMLElement {
  const root = h('div', { class: 'output', hidden: true });
  let shown: ExtractResult | null = null;

  subscribe((state) => {
    if (state.extractResult === shown) return;
    shown = state.extractResult;
    root.replaceChildren();
    root.hidden = shown === null;
    if (!shown) return;
    root.append(
      h('h3', { class: 'output__title' }, 'Plainteks hasil dekripsi'),
      h('p', { class: 'readout' }, shown.plaintext),
      createValueList([
        ['IV terbaca', formatHex(shown.iv)],
        ['Panjang cipherteks terbaca', formatBytes(shown.cipherLen)],
      ]),
      h(
        'p',
        { class: 'notice' },
        `${MARK.warn} CFB tidak memiliki pemeriksaan integritas, jadi password yang salah tidak memunculkan galat. Jika hasilnya berupa karakter acak, password yang dipakai salah.`,
      ),
    );
  });
  return root;
}
