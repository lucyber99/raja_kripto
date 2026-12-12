import { utf8Encode } from '../../core/bytes';
import { SINGLE_CASE_LENGTH, TEST_MESSAGE_BASE } from '../../core/constants';
import type { NamedImage } from '../sampleImages';
import { embedMessage, messageCapacityOf, type EmbedOutcome } from '../stegoService';

export interface TestContext {
  images: readonly NamedImage[];
  lengths: readonly number[];
  password: string;
  iv: Uint8Array;
  /** Menandai satu kasus selesai dan memberi browser kesempatan menggambar progres. */
  tick(label: string): Promise<void>;
}

export interface CaseOutcome {
  rows: string[][];
  passed: boolean;
  summary: string;
}

export interface TestCase {
  count(context: Omit<TestContext, 'tick'>): number;
  run(context: TestContext): Promise<CaseOutcome>;
}

/** Pesan uji ASCII deterministik, jadi panjang karakter = panjang byte. */
export function sampleMessage(length: number): Uint8Array {
  const repeats = Math.ceil(length / TEST_MESSAGE_BASE.length);
  return utf8Encode(TEST_MESSAGE_BASE.repeat(repeats).slice(0, length));
}

export interface SingleCase {
  target: NamedImage;
  message: Uint8Array;
  outcome: EmbedOutcome;
}

/** Uji 5, 6, dan 8 memakai gambar uji pertama dan pesan SINGLE_CASE_LENGTH byte. */
export function prepareSingleCase(context: TestContext): SingleCase | null {
  const target = context.images[0];
  const message = sampleMessage(SINGLE_CASE_LENGTH);
  if (!target || message.length > messageCapacityOf(target.image)) return null;
  return {
    target,
    message,
    outcome: embedMessage(target.image, message, context.password, context.iv),
  };
}

export const SINGLE_CASE_SKIPPED: CaseOutcome = {
  rows: [],
  passed: false,
  summary: `Gambar uji pertama terlalu kecil untuk pesan ${SINGLE_CASE_LENGTH} byte.`,
};
