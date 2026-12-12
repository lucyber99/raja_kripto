import type { TestId } from '../testDefinitions';
import { bitFlipCase, compressionCase, wrongPasswordCase } from './attackCases';
import { avalancheCase, encryptDecryptCase } from './cipherCases';
import type { TestCase } from './common';
import { capacityCase, embedExtractCase, qualityCase } from './stegoCases';

/** Pemetaan nomor uji di spesifikasi 2.3 ke implementasinya. */
export const TEST_CASES: Record<TestId, TestCase> = {
  1: encryptDecryptCase,
  2: embedExtractCase,
  3: qualityCase,
  4: avalancheCase,
  5: wrongPasswordCase,
  6: bitFlipCase,
  7: capacityCase,
  8: compressionCase,
};
