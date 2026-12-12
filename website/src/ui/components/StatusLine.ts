import { MARK } from '../../services/format';
import { h } from '../dom';

export type StatusKind = 'ok' | 'fail' | 'warn' | 'info';

const PREFIX: Record<StatusKind, string> = {
  ok: `${MARK.ok} `,
  fail: `${MARK.fail} `,
  warn: `${MARK.warn} `,
  info: '',
};

export interface StatusLine {
  root: HTMLElement;
  show(kind: StatusKind, text: string): void;
  clear(): void;
}

/** Baris status yang dibacakan pembaca layar; jenisnya ditandai teks, bukan warna. */
export function createStatusLine(): StatusLine {
  const root = h('p', { class: 'status', role: 'status' });
  return {
    root,
    show(kind, text) {
      root.dataset.kind = kind;
      root.textContent = PREFIX[kind] + text;
    },
    clear() {
      delete root.dataset.kind;
      root.textContent = '';
    },
  };
}

export function stateMessage(text: string): HTMLElement {
  return h('p', { class: 'state-message' }, text);
}
