import {
  AES_BLOCK_LEN,
  ALTERED_PASSWORD,
  AVALANCHE_IDEAL_PERCENT,
  AVALANCHE_TOLERANCE_PERCENT,
  JPEG_QUALITY,
  PSNR_THRESHOLD_DB,
  SINGLE_CASE_LENGTH,
  TEST_IV_HEX,
  TEST_MESSAGE_BASE,
  TEST_PASSWORD,
} from '../core/constants';
import type { TableColumn } from './exporter';
import { formatDecimal } from './format';

export type TestId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const TEST_IDS: readonly TestId[] = [1, 2, 3, 4, 5, 6, 7, 8];

export interface TestDefinition {
  id: TestId;
  name: string;
  procedure: string;
  criterion: string;
  reportTable: string;
  columns: readonly TableColumn[];
  /** Rincian data uji, rumus, dan catatan interpretasi yang tampil di bawah tabel. */
  notes: readonly string[];
}

const singleCaseBlocks = Math.ceil(SINGLE_CASE_LENGTH / AES_BLOCK_LEN);
const lastBlockBytes = SINGLE_CASE_LENGTH - (singleCaseBlocks - 1) * AES_BLOCK_LEN;

export const TEST_DEFINITIONS: readonly TestDefinition[] = [
  {
    id: 1,
    name: 'Enkripsi-dekripsi',
    procedure: 'Enkripsi lalu dekripsi tiap panjang pesan.',
    criterion: 'Plainteks identik.',
    reportTable: '4.3.1',
    columns: [
      { label: 'Panjang pesan', numeric: true },
      { label: 'Hasil dekripsi identik' },
      { label: 'Status' },
    ],
    notes: [
      `Pesan uji berisi kalimat "${TEST_MESSAGE_BASE.trim()}" yang diulang lalu dipotong sesuai panjangnya. Password ${TEST_PASSWORD}, IV tetap ${TEST_IV_HEX}.`,
    ],
  },
  {
    id: 2,
    name: 'Embedding-extraction',
    procedure: 'Sisip lalu ekstrak tiap kombinasi gambar × pesan.',
    criterion: 'Pesan utuh.',
    reportTable: '4.3.1',
    columns: [
      { label: 'Gambar' },
      { label: 'Panjang pesan', numeric: true },
      { label: 'Pesan utuh' },
      { label: 'Status' },
    ],
    notes: [
      'Setiap stego-image disimpan sebagai PNG lalu dibaca ulang sebelum diekstrak, sama seperti berkas yang diunduh pengguna.',
    ],
  },
  {
    id: 3,
    name: 'Kualitas stego-image',
    procedure: 'Hitung MSE dan PSNR tiap kombinasi.',
    criterion: `PSNR > ${PSNR_THRESHOLD_DB} dB.`,
    reportTable: '4.3.2',
    columns: [
      { label: 'Gambar' },
      { label: 'Ukuran pesan', numeric: true },
      { label: 'MSE', numeric: true },
      { label: 'PSNR (dB)', numeric: true },
    ],
    notes: [
      "MSE = Σ (I − I')² / (lebar × tinggi × 3), dihitung atas kanal R, G, B.",
      'PSNR = 10 × log10(255² / MSE), ditulis ∞ jika MSE = 0.',
      'MSE dihitung terhadap cover image yang alfanya sudah diset 255.',
    ],
  },
  {
    id: 4,
    name: 'Avalanche effect',
    procedure: 'Ubah 1 bit plainteks; ubah 1 karakter password; IV sama.',
    criterion: `Perubahan password mendekati 50% (rentang ${AVALANCHE_IDEAL_PERCENT - AVALANCHE_TOLERANCE_PERCENT} sampai ${AVALANCHE_IDEAL_PERCENT + AVALANCHE_TOLERANCE_PERCENT}%).`,
    reportTable: '4.3.3',
    columns: [
      { label: 'Perubahan' },
      { label: 'Bit berubah', numeric: true },
      { label: 'Total bit', numeric: true },
      { label: 'Persentase', numeric: true },
    ],
    notes: [
      'Avalanche effect = (jumlah bit cipherteks yang berubah / total bit cipherteks) × 100%.',
      `Plainteks: bit terakhir byte pertama dibalik (huruf R menjadi S). Password: ${TEST_PASSWORD} menjadi ${ALTERED_PASSWORD}. Kedua enkripsi memakai IV ${TEST_IV_HEX}.`,
      'Pada CFB, perubahan 1 bit plainteks hanya membalik 1 bit pada blok yang sama, tetapi mengacak seluruh blok sesudahnya karena cipherteks diumpanbalikkan. Akibatnya avalanche untuk perubahan plainteks rendah pada pesan pendek dan naik pada pesan panjang, sedangkan perubahan password selalu mendekati 50%.',
    ],
  },
  {
    id: 5,
    name: 'Password salah',
    procedure: 'Ekstrak dengan password berbeda.',
    criterion: 'Pesan tidak terbaca.',
    reportTable: '4.3.4',
    columns: [{ label: 'Password uji' }, { label: 'Hasil' }, { label: 'Status' }],
    notes: [
      `Pesan ${SINGLE_CASE_LENGTH} byte disisipkan ke gambar uji pertama dengan password ${TEST_PASSWORD}. Kolom Hasil memuat 24 karakter pertama hasil dekripsi; karakter kontrol ditulis "·".`,
    ],
  },
  {
    id: 6,
    name: 'Bit-flipping',
    procedure: 'Balik 1 bit cipherteks di dalam stego-image, lalu ekstrak.',
    criterion: 'Pola kerusakan teramati.',
    reportTable: '4.3.4',
    columns: [
      { label: 'Posisi bit' },
      { label: 'Byte plainteks berubah', numeric: true },
      { label: 'Blok rusak' },
    ],
    notes: [
      `Pesan ${SINGLE_CASE_LENGTH} byte (${singleCaseBlocks} blok, blok terakhir ${lastBlockBytes} byte) di gambar uji pertama. Bit dibalik langsung pada LSB piksel yang menyimpannya; koordinat piksel dihitung dari kiri atas.`,
      'Pada CFB, bit cipherteks yang dibalik di blok i membalik bit yang sama pada plainteks blok i dan mengacak seluruh plainteks blok i + 1. Blok sesudahnya kembali normal karena hanya C_i yang masuk ke E_K untuk blok berikutnya.',
      'Pola dianggap teramati bila blok i berubah tepat 1 bit, blok i + 1 berubah (jika ada), dan blok lain utuh.',
    ],
  },
  {
    id: 7,
    name: 'Kapasitas',
    procedure: 'Sisipkan pesan 1 byte di atas kapasitas.',
    criterion: 'Ditolak dengan pesan galat.',
    reportTable: '4.3.5',
    columns: [
      { label: 'Kapasitas', numeric: true },
      { label: 'Ukuran pesan', numeric: true },
      { label: 'Hasil' },
    ],
    notes: [
      'Kapasitas pesan = floor(lebar × tinggi × 3 / 8) − 20 byte. Setiap gambar uji diberi pesan sepanjang kapasitas + 1 byte.',
    ],
  },
  {
    id: 8,
    name: 'Ketahanan kompresi',
    procedure: `Ekspor stego-image ke JPEG (kualitas ${formatDecimal(JPEG_QUALITY, 2)}), lalu ekstrak.`,
    criterion: 'Pesan rusak (membuktikan batasan).',
    reportTable: '4.3.5',
    columns: [{ label: 'Format' }, { label: 'Hasil ekstraksi' }],
    notes: [
      `Stego-image dari gambar uji pertama dengan pesan ${SINGLE_CASE_LENGTH} byte. Baris PNG menjadi pembanding: format lossless tidak mengubah bit LSB.`,
    ],
  },
];

export function testDefinition(id: TestId): TestDefinition {
  const definition = TEST_DEFINITIONS.find((item) => item.id === id);
  if (!definition) throw new RangeError(`Uji ${id} tidak dikenal.`);
  return definition;
}
