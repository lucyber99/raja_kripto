import { fromHex } from '../core/bytes';
import { TEST_IV_HEX, TEST_MESSAGE_LENGTHS, TEST_PASSWORD } from '../core/constants';
import type { TableData } from './exporter';
import { defaultTestImages, type NamedImage } from './sampleImages';
import { TEST_CASES } from './testCases';
import type { TestContext } from './testCases/common';
import { TEST_IDS, testDefinition, type TestId } from './testDefinitions';

export interface TestTable extends TableData {
  id: TestId;
  passed: boolean;
  summary: string;
  /** Terisi bila uji berhenti karena galat tak terduga. */
  error?: string;
}

export interface TestReport {
  tables: TestTable[];
  ms: number;
}

export interface TestProgress {
  done: number;
  total: number;
  label: string;
  currentId: TestId | null;
}

export interface RunOptions {
  images?: ImageData[];
  imageLabels?: string[];
  lengths?: number[];
  only?: readonly TestId[];
  onProgress?: (progress: TestProgress) => void;
  onTable?: (table: TestTable) => void;
}

const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function resolveImages(options: RunOptions): NamedImage[] {
  if (!options.images?.length) return defaultTestImages();
  return options.images.map((image, i) => ({
    name: options.imageLabels?.[i] ?? `${image.width}×${image.height}`,
    image,
  }));
}

async function runSingle(id: TestId, context: TestContext): Promise<TestTable> {
  const { columns } = testDefinition(id);
  try {
    return { id, columns, ...(await TEST_CASES[id].run(context)) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      id,
      columns,
      rows: [],
      passed: false,
      summary: `Uji berhenti karena galat: ${message}`,
      error: message,
    };
  }
}

/** Menjalankan uji 1–8 (atau sebagian lewat options.only) dan mengembalikan data tabelnya. */
export async function runTests(options: RunOptions = {}): Promise<TestReport> {
  const started = performance.now();
  const ids = options.only ?? TEST_IDS;
  const base = {
    images: resolveImages(options),
    lengths: options.lengths ?? TEST_MESSAGE_LENGTHS,
    password: TEST_PASSWORD,
    iv: fromHex(TEST_IV_HEX),
  };
  const counts = ids.map((id) => TEST_CASES[id].count(base));
  const total = counts.reduce((sum, count) => sum + count, 0);
  const report = (done: number, label: string, currentId: TestId | null) =>
    options.onProgress?.({ done, total, label, currentId });

  let done = 0;
  const tables: TestTable[] = [];
  for (const [index, id] of ids.entries()) {
    const ceiling = done + counts[index];
    const context: TestContext = {
      ...base,
      tick: async (label) => {
        done = Math.min(done + 1, ceiling);
        report(done, label, id);
        await yieldToBrowser();
      },
    };
    report(done, `Uji ${id}: ${testDefinition(id).name}`, id);
    await yieldToBrowser();
    const table = await runSingle(id, context);
    done = ceiling;
    tables.push(table);
    options.onTable?.(table);
  }
  report(total, 'Selesai', null);
  return { tables, ms: performance.now() - started };
}
