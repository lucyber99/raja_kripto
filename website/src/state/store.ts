import type { EmbedResult, ExtractResult } from '../services/stegoService';
import type { TestId } from '../services/testDefinitions';
import type { TestProgress, TestTable } from '../services/testRunner';

export interface LoadedImage {
  name: string;
  image: ImageData;
}

export interface AppState {
  cover: LoadedImage | null;
  /** Hasil langkah 1. Langkah 2 hanya aktif bila ini terisi. */
  embedResult: EmbedResult | null;
  embedCoverName: string | null;
  embedBusy: boolean;
  /** PNG yang diunggah di langkah 2. */
  stegoUpload: LoadedImage | null;
  extractResult: ExtractResult | null;
  /** null berarti laman Metrik memakai gambar uji bawaan. */
  customTestImages: LoadedImage[] | null;
  testTables: Partial<Record<TestId, TestTable>>;
  testProgress: TestProgress | null;
  testRunning: boolean;
}

type Listener = (state: AppState) => void;

let state: AppState = {
  cover: null,
  embedResult: null,
  embedCoverName: null,
  embedBusy: false,
  stegoUpload: null,
  extractResult: null,
  customTestImages: null,
  testTables: {},
  testProgress: null,
  testRunning: false,
};

const listeners = new Set<Listener>();

export function getState(): AppState {
  return state;
}

/** Satu-satunya jalan mengubah state; semua pendengar diberi tahu. */
export function update(patch: Partial<AppState>): void {
  state = { ...state, ...patch };
  for (const listener of listeners) listener(state);
}

/** Mendaftarkan pendengar dan langsung memanggilnya sekali dengan state sekarang. */
export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}
