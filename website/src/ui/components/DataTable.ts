import type { TableColumn } from '../../services/exporter';
import { h } from '../dom';

/** Tabel bergaris 1 px dengan header abu-abu; kolom angka rata kanan; bisa digeser di layar sempit. */
export function createDataTable(
  columns: readonly TableColumn[],
  rows: readonly (readonly string[])[],
  caption: string,
): HTMLElement {
  const numeric = (i: number) => (columns[i]?.numeric ? 'num' : null);
  const table = h(
    'table',
    { class: 'table' },
    h('caption', { class: 'visually-hidden' }, caption),
    h(
      'thead',
      {},
      h(
        'tr',
        {},
        ...columns.map((column, i) => h('th', { scope: 'col', class: numeric(i) }, column.label)),
      ),
    ),
    h(
      'tbody',
      {},
      ...rows.map((row) =>
        h('tr', {}, ...row.map((cell, i) => h('td', { class: numeric(i) }, cell))),
      ),
    ),
  );
  return h(
    'div',
    { class: 'table-scroll', role: 'region', 'aria-label': caption, tabindex: 0 },
    table,
  );
}
