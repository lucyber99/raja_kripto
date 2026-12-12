export interface TableColumn {
  label: string;
  numeric?: boolean;
}

export interface TableData {
  columns: readonly TableColumn[];
  rows: readonly (readonly string[])[];
}

const cleanCell = (cell: string) => cell.replace(/[\t\r\n]+/g, ' ');

function allRows(table: TableData): string[][] {
  return [table.columns.map((column) => column.label), ...table.rows.map((row) => [...row])];
}

/** TSV: kolom dipisah tab, baris dipisah CRLF. Excel langsung memecahnya per sel. */
export function toTsv(table: TableData): string {
  return allRows(table)
    .map((row) => row.map(cleanCell).join('\t'))
    .join('\r\n');
}

/** CSV sesuai RFC 4180: sel berisi koma, kutip, atau baris baru diapit tanda kutip. */
export function toCsv(table: TableData): string {
  const quote = (cell: string) => (/[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);
  return allRows(table)
    .map((row) => row.map(quote).join(','))
    .join('\r\n');
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Tabel HTML sederhana; Word mengubahnya menjadi tabel saat ditempel. */
export function toHtmlTable(table: TableData): string {
  const cellStyle = (numeric?: boolean) =>
    `border:1px solid #000;padding:4px 6px;text-align:${numeric ? 'right' : 'left'}`;
  const head = table.columns
    .map((column) => `<th style="${cellStyle(column.numeric)}">${escapeHtml(column.label)}</th>`)
    .join('');
  const body = table.rows
    .map((row) => {
      const cells = row.map(
        (cell, i) => `<td style="${cellStyle(table.columns[i]?.numeric)}">${escapeHtml(cell)}</td>`,
      );
      return `<tr>${cells.join('')}</tr>`;
    })
    .join('');
  return `<table style="border-collapse:collapse"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}
