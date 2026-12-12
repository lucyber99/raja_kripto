import { bytesEqual } from '../../core/bytes';
import { PSNR_THRESHOLD_DB } from '../../core/constants';
import { CapacityError } from '../../core/errors';
import { formatBytes, formatDb, formatDecimal, MARK, mark } from '../format';
import { loadImageData, toPngBlob } from '../imageIO';
import { embedMessage, extractMessage, messageCapacityOf } from '../stegoService';
import { sampleMessage, type TestCase, type TestContext } from './common';

const MSE_DIGITS = 6;

async function survivesPngRoundTrip(context: TestContext, image: ImageData, message: Uint8Array) {
  const outcome = embedMessage(image, message, context.password, context.iv);
  try {
    const reloaded = await loadImageData(await toPngBlob(outcome.stego));
    return bytesEqual(extractMessage(reloaded, context.password).plain, message);
  } catch {
    return false;
  }
}

/** Uji 2: sisip, simpan PNG, baca ulang, ekstrak, untuk tiap gambar × panjang pesan. */
export const embedExtractCase: TestCase = {
  count: (context) => context.images.length * context.lengths.length,
  async run(context) {
    const rows: string[][] = [];
    let ran = 0;
    let intact = 0;
    for (const { name, image } of context.images) {
      for (const length of context.lengths) {
        if (length > messageCapacityOf(image)) {
          rows.push([name, formatBytes(length), 'Tidak muat di gambar ini', MARK.warn]);
        } else {
          ran++;
          const ok = await survivesPngRoundTrip(context, image, sampleMessage(length));
          if (ok) intact++;
          rows.push([name, formatBytes(length), ok ? 'Ya' : 'Tidak', mark(ok)]);
        }
        await context.tick(`Sisip-ekstrak ${name}, pesan ${formatBytes(length)}`);
      }
    }
    const skipped = rows.length - ran;
    return {
      rows,
      passed: ran > 0 && intact === ran,
      summary:
        `Pesan utuh pada ${intact} dari ${ran} kombinasi.` +
        (skipped > 0 ? ` ${skipped} kombinasi dilewati karena melebihi kapasitas.` : ''),
    };
  },
};

/** Uji 3: MSE dan PSNR tiap kombinasi, dibandingkan dengan ambang 40 dB. */
export const qualityCase: TestCase = {
  count: (context) => context.images.length * context.lengths.length,
  async run(context) {
    const rows: string[][] = [];
    const values: number[] = [];
    for (const { name, image } of context.images) {
      for (const length of context.lengths) {
        if (length > messageCapacityOf(image)) {
          rows.push([name, formatBytes(length), 'Tidak muat', 'Tidak muat']);
        } else {
          const outcome = embedMessage(image, sampleMessage(length), context.password, context.iv);
          values.push(outcome.psnr);
          rows.push([
            name,
            formatBytes(length),
            formatDecimal(outcome.mse, MSE_DIGITS),
            formatDb(outcome.psnr),
          ]);
        }
        await context.tick(`MSE dan PSNR ${name}, pesan ${formatBytes(length)}`);
      }
    }
    const lowest = Math.min(...values);
    return {
      rows,
      passed: values.length > 0 && values.every((value) => value > PSNR_THRESHOLD_DB),
      summary: `PSNR terendah ${formatDb(lowest)} dB, ambang ${PSNR_THRESHOLD_DB} dB.`,
    };
  },
};

/** Uji 7: pesan sepanjang kapasitas + 1 byte harus ditolak dengan CapacityError. */
export const capacityCase: TestCase = {
  count: (context) => context.images.length,
  async run(context) {
    const rows: string[][] = [];
    let rejected = 0;
    for (const { name, image } of context.images) {
      const capacity = messageCapacityOf(image);
      const message = sampleMessage(capacity + 1);
      let result = 'Diterima, seharusnya ditolak';
      try {
        embedMessage(image, message, context.password, context.iv);
      } catch (error) {
        if (!(error instanceof CapacityError)) throw error;
        rejected++;
        result = `Ditolak (CapacityError): butuh ${formatBytes(error.needed)}, kapasitas ${formatBytes(error.capacity)}`;
      }
      rows.push([`${formatBytes(capacity)} (${name})`, formatBytes(message.length), result]);
      await context.tick(`Kapasitas ${name}`);
    }
    return {
      rows,
      passed: rejected === context.images.length,
      summary: `${rejected} dari ${context.images.length} pesan di atas kapasitas ditolak.`,
    };
  },
};
