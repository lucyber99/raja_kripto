import type { TestId } from '../../../services/testDefinitions';
import { runTests } from '../../../services/testRunner';
import { getState, update } from '../../../state/store';
import { afterPaint } from '../../dom';

/** Menjalankan uji terpilih; hasil tiap uji masuk ke store begitu uji itu selesai. */
export async function runTestIds(ids: readonly TestId[]): Promise<void> {
  const state = getState();
  if (state.testRunning) return;
  const tables = { ...state.testTables };
  for (const id of ids) delete tables[id];
  update({
    testRunning: true,
    testTables: tables,
    testProgress: { done: 0, total: 0, label: 'Menyiapkan data uji…', currentId: ids[0] ?? null },
  });
  await afterPaint();

  const custom = state.customTestImages;
  try {
    await runTests({
      only: ids,
      images: custom?.map((item) => item.image),
      imageLabels: custom?.map((item) => `${item.name} (${item.image.width}×${item.image.height})`),
      onProgress: (progress) => update({ testProgress: progress }),
      onTable: (table) => update({ testTables: { ...getState().testTables, [table.id]: table } }),
    });
  } finally {
    update({ testRunning: false });
  }
}
