import { TEST_DEFINITIONS, TEST_IDS, type TestId } from '../../services/testDefinitions';
import { createPageHeader } from '../components/Readouts';
import { h } from '../dom';
import { createResultWindow } from './metrik/resultWindow';
import { runTestIds } from './metrik/runController';
import { createTestDataWindow } from './metrik/testDataWindow';
import { createTestListWindow } from './metrik/testListWindow';

export function renderMetrikPage(container: HTMLElement): void {
  const results = new Map(
    TEST_DEFINITIONS.map((definition) => [definition.id, createResultWindow(definition)]),
  );

  async function runOne(id: TestId): Promise<void> {
    await runTestIds([id]);
    const result = results.get(id);
    result?.heading.focus({ preventScroll: true });
    result?.root.scrollIntoView({ block: 'start' });
  }

  container.append(
    createPageHeader(
      'Metrik Pengujian',
      'Delapan uji otomatis untuk subbab 4.3 laporan. Setiap tabel bisa disalin langsung ke Word atau Excel.',
    ),
    h(
      'div',
      { class: 'metrik-grid' },
      h(
        'div',
        { class: 'metrik-aside' },
        createTestListWindow({
          runAll: () => void runTestIds(TEST_IDS),
          runOne: (id) => void runOne(id),
        }),
        createTestDataWindow(),
      ),
      h('div', { class: 'metrik-results' }, ...[...results.values()].map((result) => result.root)),
    ),
  );
}
