import { bytesEqual, utf8Decode } from '../../core/bytes';
import {
  AES_BLOCK_LEN,
  BIT_FLIP_POSITIONS,
  BITS_PER_BYTE,
  CHANNELS_USED,
  JPEG_QUALITY,
  PAYLOAD_OVERHEAD,
  WRONG_PASSWORDS,
} from '../../core/constants';
import { NoPayloadError } from '../../core/errors';
import { lsbIndex } from '../../core/lsb';
import { changedBlocks, changedBytes, type BlockChange } from '../../core/metrics';
import { formatDecimal, mark, previewText } from '../format';
import { loadImageData, toJpegBlob, toPngBlob } from '../imageIO';
import { extractMessage } from '../stegoService';
import { prepareSingleCase, SINGLE_CASE_SKIPPED, type TestCase, type TestContext } from './common';

/** Uji 5: stego-image yang sama diekstrak dengan password lain. */
export const wrongPasswordCase: TestCase = {
  count: () => WRONG_PASSWORDS.length,
  async run(context) {
    const prepared = prepareSingleCase(context);
    if (!prepared) return SINGLE_CASE_SKIPPED;
    const rows: string[][] = [];
    let unreadable = 0;
    for (const password of WRONG_PASSWORDS) {
      const { plain } = extractMessage(prepared.outcome.stego, password);
      const hidden = !bytesEqual(plain, prepared.message);
      if (hidden) unreadable++;
      rows.push([password, previewText(utf8Decode(plain)), mark(hidden)]);
      await context.tick(`Password salah: ${password}`);
    }
    return {
      rows,
      passed: unreadable === WRONG_PASSWORDS.length,
      summary: `${unreadable} dari ${WRONG_PASSWORDS.length} password salah menghasilkan teks acak tanpa galat.`,
    };
  },
};

function matchesCfbPattern(blocks: BlockChange[], flipped: number, totalBlocks: number): boolean {
  const expected = flipped < totalBlocks ? [flipped, flipped + 1] : [flipped];
  return (
    blocks.length === expected.length &&
    blocks.every((change, i) => change.block === expected[i]) &&
    blocks[0].bits === 1
  );
}

/** Uji 6: satu bit cipherteks dibalik pada LSB piksel yang menyimpannya, lalu diekstrak. */
export const bitFlipCase: TestCase = {
  count: () => BIT_FLIP_POSITIONS.length,
  async run(context) {
    const prepared = prepareSingleCase(context);
    if (!prepared) return SINGLE_CASE_SKIPPED;
    const { width, height } = prepared.target.image;
    const totalBlocks = Math.ceil(prepared.message.length / AES_BLOCK_LEN);
    const rows: string[][] = [];
    let observed = 0;
    for (const bit of BIT_FLIP_POSITIONS) {
      const k = PAYLOAD_OVERHEAD * BITS_PER_BYTE + bit;
      const pixels = prepared.outcome.stego.data.slice();
      pixels[lsbIndex(k)] ^= 1;
      const { plain } = extractMessage(new ImageData(pixels, width, height), context.password);
      const blocks = changedBlocks(prepared.message, plain);
      const block = Math.floor(bit / (AES_BLOCK_LEN * BITS_PER_BYTE)) + 1;
      if (matchesCfbPattern(blocks, block, totalBlocks)) observed++;
      const pixel = Math.floor(k / CHANNELS_USED);
      rows.push([
        `Bit ke-${bit}, blok ${block}; piksel (${pixel % width}, ${Math.floor(pixel / width)}) kanal ${'RGB'[k % CHANNELS_USED]}`,
        `${changedBytes(prepared.message, plain)} dari ${prepared.message.length}`,
        blocks.map((change) => `blok ${change.block}: ${change.bits} bit`).join('; ') ||
          'tidak ada',
      ]);
      await context.tick(`Bit-flipping bit ke-${bit}`);
    }
    return {
      rows,
      passed: observed === BIT_FLIP_POSITIONS.length,
      summary: `Pola CFB teramati pada ${observed} dari ${BIT_FLIP_POSITIONS.length} posisi bit.`,
    };
  },
};

function describeExtraction(context: TestContext, image: ImageData, message: Uint8Array) {
  try {
    const { plain } = extractMessage(image, context.password);
    if (bytesEqual(plain, message))
      return { intact: true, text: 'Pesan utuh, identik dengan aslinya' };
    const detail =
      plain.length === message.length
        ? `${changedBytes(plain, message)} dari ${message.length} byte berbeda`
        : `panjang terbaca ${plain.length} byte, seharusnya ${message.length} byte`;
    return { intact: false, text: `Pesan rusak: ${detail}` };
  } catch (error) {
    if (!(error instanceof NoPayloadError)) throw error;
    return { intact: false, text: 'Ditolak (NoPayloadError): header rusak, pesan tidak ditemukan' };
  }
}

/** Uji 8: stego-image disimpan ulang sebagai PNG (pembanding) dan JPEG, lalu diekstrak. */
export const compressionCase: TestCase = {
  count: () => 2,
  async run(context) {
    const prepared = prepareSingleCase(context);
    if (!prepared) return SINGLE_CASE_SKIPPED;
    const { stego } = prepared.outcome;
    const png = describeExtraction(
      context,
      await loadImageData(await toPngBlob(stego)),
      prepared.message,
    );
    await context.tick('Kompresi: PNG');
    const jpeg = describeExtraction(
      context,
      await loadImageData(await toJpegBlob(stego, JPEG_QUALITY)),
      prepared.message,
    );
    await context.tick('Kompresi: JPEG');
    return {
      rows: [
        ['PNG (lossless)', png.text],
        [`JPEG (kualitas ${formatDecimal(JPEG_QUALITY, 2)})`, jpeg.text],
      ],
      passed: png.intact && !jpeg.intact,
      summary: jpeg.intact
        ? 'Pesan masih utuh setelah JPEG; batasan tidak terbukti.'
        : 'Kompresi JPEG merusak bit LSB, jadi pesan tidak bisa dipulihkan.',
    };
  },
};
