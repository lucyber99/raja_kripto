import { copyToClipboard } from '../../../services/clipboard';
import { toCsv, toHtmlTable, toTsv } from '../../../services/exporter';
import { mark } from '../../../services/format';
import type { TestDefinition } from '../../../services/testDefinitions';
import type { TestTable } from '../../../services/testRunner';
import { subscribe } from '../../../state/store';
import { createButton } from '../../components/Button';
import { createDataTable } from '../../components/DataTable';
import { createStatusLine, stateMessage, type StatusLine } from '../../components/StatusLine';
import { createWindow, type WindowParts } from '../../components/Window';
import { h } from '../../dom';

type CopyFormat = 'table' | 'csv';

/** "Salin sebagai tabel" menyalin HTML (jadi tabel di Word) sekaligus TSV (Excel, teks biasa). */
async function copyTable(table: TestTable, format: CopyFormat, status: StatusLine): Promise<void> {
  try {
    if (format === 'table') await copyToClipboard(toTsv(table), toHtmlTable(table));
    else await copyToClipboard(toCsv(table));
    status.show(
      'ok',
      format === 'table' ? 'Tabel disalin. Tempel di Word atau Excel.' : 'CSV disalin.',
    );
  } catch {
    status.show('fail', 'Browser menolak akses clipboard. Coba lagi lewat tombol yang sama.');
  }
}

function renderContent(
  content: HTMLElement,
  definition: TestDefinition,
  table: TestTable | undefined,
  running: boolean,
): void {
  if (running) return content.replaceChildren(stateMessage('Sedang berjalan…'));
  if (!table)
    return content.replaceChildren(
      stateMessage('Belum dijalankan. Tekan Jalankan pada Daftar Uji.'),
    );
  const caption = `Hasil uji ${definition.id}: ${definition.name}`;
  content.replaceChildren(
    ...(table.rows.length > 0 ? [createDataTable(definition.columns, table.rows, caption)] : []),
    h('p', { class: 'result__summary' }, `${mark(table.passed)} ${table.summary}`),
  );
}

export function createResultWindow(definition: TestDefinition): WindowParts {
  const win = createWindow(`Uji ${definition.id}: ${definition.name}`);
  const content = h('div', { class: 'result__content' });
  const copyStatus = createStatusLine();
  let current: TestTable | undefined;
  let running = false;
  let rendered = false;
  const copyButton = (label: string, format: CopyFormat) =>
    createButton(label, () => {
      if (current) void copyTable(current, format, copyStatus);
    });
  const copyButtons = [copyButton('Salin sebagai tabel', 'table'), copyButton('Salin CSV', 'csv')];

  subscribe((state) => {
    const next = state.testTables[definition.id];
    const nextRunning = state.testRunning && state.testProgress?.currentId === definition.id;
    if (rendered && next === current && nextRunning === running) return;
    rendered = true;
    current = next;
    running = nextRunning;
    for (const button of copyButtons) button.disabled = !current || current.rows.length === 0;
    copyStatus.clear();
    renderContent(content, definition, current, running);
  });

  const meta = `Tabel laporan ${definition.reportTable}. ${definition.procedure} Kriteria berhasil: ${definition.criterion}`;
  win.body.append(
    h('p', { class: 'result__meta' }, meta),
    content,
    h('div', { class: 'actions' }, ...copyButtons),
    copyStatus.root,
    h(
      'div',
      { class: 'notes' },
      ...definition.notes.map((note) => h('p', { class: 'notes__item' }, note)),
    ),
  );
  return win;
}
