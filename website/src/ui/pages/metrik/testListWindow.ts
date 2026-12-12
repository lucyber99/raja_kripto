import { mark } from '../../../services/format';
import {
  TEST_DEFINITIONS,
  type TestDefinition,
  type TestId,
} from '../../../services/testDefinitions';
import { subscribe, type AppState } from '../../../state/store';
import { createButton } from '../../components/Button';
import { createMeter, type Meter } from '../../components/Meter';
import { createStatusLine, type StatusLine } from '../../components/StatusLine';
import { createWindow } from '../../components/Window';
import { h } from '../../dom';

export interface TestListActions {
  runAll(): void;
  runOne(id: TestId): void;
}

function itemState(state: AppState, id: TestId): string {
  if (state.testRunning && state.testProgress?.currentId === id) return 'Berjalan…';
  const table = state.testTables[id];
  if (!table) return 'Belum dijalankan';
  return table.error ? `${mark(false)} Galat` : mark(table.passed);
}

function createItem(definition: TestDefinition, actions: TestListActions) {
  const stateText = h('span', { class: 'testlist__state' });
  const button = createButton('Jalankan', () => actions.runOne(definition.id), 'secondary', {
    'aria-label': `Jalankan uji ${definition.id}: ${definition.name}`,
  });
  const text = h(
    'div',
    { class: 'testlist__text' },
    h('span', { class: 'testlist__name' }, `${definition.id}. ${definition.name}`),
    h(
      'span',
      { class: 'testlist__meta' },
      `Tabel ${definition.reportTable}. Kriteria: ${definition.criterion}`,
    ),
    stateText,
  );
  return {
    root: h('li', { class: 'testlist__item' }, text, button),
    stateText,
    button,
    id: definition.id,
  };
}

function renderProgress(state: AppState, meter: Meter, text: HTMLElement): void {
  const progress = state.testProgress;
  const ratio = progress && progress.total > 0 ? progress.done / progress.total : 0;
  meter.set(ratio, progress ? `${progress.done} dari ${progress.total} kasus` : 'Belum berjalan');
  if (!progress) text.textContent = 'Belum ada uji yang dijalankan.';
  else if (state.testRunning)
    text.textContent = `${progress.label} (${progress.done} dari ${progress.total} kasus)`;
  else text.textContent = `Selesai: ${progress.total} kasus dijalankan.`;
}

/** Pembaca layar hanya diberi tahu saat pengujian mulai dan selesai, bukan setiap kasus. */
function announce(state: AppState, wasRunning: boolean, status: StatusLine): void {
  if (state.testRunning && !wasRunning) status.show('info', 'Pengujian berjalan…');
  if (!state.testRunning && wasRunning) {
    const tables = Object.values(state.testTables);
    const passed = tables.filter((table) => table?.passed).length;
    status.show(
      passed === tables.length ? 'ok' : 'fail',
      `${passed} dari ${tables.length} uji memenuhi kriteria.`,
    );
  }
}

export function createTestListWindow(actions: TestListActions): HTMLElement {
  const win = createWindow('Daftar Uji');
  const runAll = createButton('Jalankan semua uji', actions.runAll, 'primary');
  const meter = createMeter({ label: 'Progres pengujian', role: 'progressbar', animated: true });
  const progressText = h('p', { class: 'field__hint' });
  const finished = createStatusLine();
  const items = TEST_DEFINITIONS.map((definition) => createItem(definition, actions));
  let wasRunning = false;

  subscribe((state) => {
    runAll.disabled = state.testRunning;
    renderProgress(state, meter, progressText);
    for (const item of items) {
      item.button.disabled = state.testRunning;
      item.stateText.textContent = itemState(state, item.id);
    }
    announce(state, wasRunning, finished);
    wasRunning = state.testRunning;
  });

  const list = h('ol', { class: 'testlist' }, ...items.map((item) => item.root));
  win.body.append(
    h('div', { class: 'actions' }, runAll),
    meter.root,
    progressText,
    finished.root,
    list,
  );
  return win.root;
}
