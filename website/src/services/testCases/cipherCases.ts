import { bytesEqual } from '../../core/bytes';
import { cfbDecrypt, cfbEncrypt } from '../../core/cfb';
import {
  ALTERED_PASSWORD,
  AVALANCHE_IDEAL_PERCENT,
  AVALANCHE_TOLERANCE_PERCENT,
  BITS_PER_BYTE,
} from '../../core/constants';
import { generateKey } from '../../core/keygen';
import { avalanche, changedBits } from '../../core/metrics';
import { formatBytes, formatInteger, formatPercent, mark } from '../format';
import { sampleMessage, type TestCase } from './common';

/** Uji 1: P → C → P' untuk tiap panjang pesan. */
export const encryptDecryptCase: TestCase = {
  count: (context) => context.lengths.length,
  async run(context) {
    const key = generateKey(context.password);
    const rows: string[][] = [];
    let identical = 0;
    for (const length of context.lengths) {
      const message = sampleMessage(length);
      const decrypted = cfbDecrypt(key, context.iv, cfbEncrypt(key, context.iv, message));
      const same = bytesEqual(decrypted, message);
      if (same) identical++;
      rows.push([formatBytes(length), same ? 'Ya' : 'Tidak', mark(same)]);
      await context.tick(`Enkripsi-dekripsi pesan ${formatBytes(length)}`);
    }
    return {
      rows,
      passed: identical === context.lengths.length,
      summary: `${identical} dari ${context.lengths.length} plainteks hasil dekripsi identik.`,
    };
  },
};

function avalancheRow(label: string, c1: Uint8Array, c2: Uint8Array): string[] {
  return [
    label,
    formatInteger(changedBits(c1, c2)),
    formatInteger(c1.length * BITS_PER_BYTE),
    formatPercent(avalanche(c1, c2)),
  ];
}

/** Uji 4: plainteks dibalik 1 bit, lalu password diubah 1 karakter, dengan IV yang sama. */
export const avalancheCase: TestCase = {
  count: (context) => context.lengths.length * 2,
  async run(context) {
    const key = generateKey(context.password);
    const alteredKey = generateKey(ALTERED_PASSWORD);
    const rows: string[][] = [];
    for (const length of context.lengths) {
      const message = sampleMessage(length);
      const flipped = message.slice();
      flipped[0] ^= 0b0000_0001;
      const label = `Plainteks 1 bit (pesan ${formatBytes(length)})`;
      rows.push(
        avalancheRow(
          label,
          cfbEncrypt(key, context.iv, message),
          cfbEncrypt(key, context.iv, flipped),
        ),
      );
      await context.tick(`Avalanche plainteks, pesan ${formatBytes(length)}`);
    }
    const passwordPercents: number[] = [];
    for (const length of context.lengths) {
      const message = sampleMessage(length);
      const original = cfbEncrypt(key, context.iv, message);
      const altered = cfbEncrypt(alteredKey, context.iv, message);
      passwordPercents.push(avalanche(original, altered));
      rows.push(
        avalancheRow(`Password 1 karakter (pesan ${formatBytes(length)})`, original, altered),
      );
      await context.tick(`Avalanche password, pesan ${formatBytes(length)}`);
    }
    const near = (percent: number) =>
      Math.abs(percent - AVALANCHE_IDEAL_PERCENT) <= AVALANCHE_TOLERANCE_PERCENT;
    return {
      rows,
      passed: passwordPercents.every(near),
      summary: `Perubahan password menghasilkan ${passwordPercents.map(formatPercent).join(', ')} bit berubah.`,
    };
  },
};
