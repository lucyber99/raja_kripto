import { formatInteger, imageSizeLabel } from '../../../services/format';
import { loadImageData } from '../../../services/imageIO';
import {
  encryptAndEmbed,
  messageByteLength,
  messageCapacityOf,
} from '../../../services/stegoService';
import { getState, update } from '../../../state/store';
import { createButton } from '../../components/Button';
import { createFileField, type FileField } from '../../components/FileField';
import { createMeter, type Meter } from '../../components/Meter';
import { createPasswordField, type PasswordField } from '../../components/PasswordField';
import { createStatusLine, type StatusLine } from '../../components/StatusLine';
import { createWindow } from '../../components/Window';
import { afterPaint, h, uniqueId } from '../../dom';
import { errorMessage, MESSAGES, tooLongMessage } from '../../messages';
import { createStegoOutput } from './stegoOutput';

const COVER_TYPES = 'image/png,image/jpeg,image/bmp,image/webp';

interface EncryptParts {
  status: StatusLine;
  cover: FileField;
  plaintext: HTMLTextAreaElement;
  byteCount: HTMLElement;
  meter: Meter;
  capacityText: HTMLElement;
  password: PasswordField;
  submit: HTMLButtonElement;
  flags: { overCapacity: boolean; busy: boolean };
}

function syncButton(parts: EncryptParts): void {
  parts.submit.disabled = parts.flags.overCapacity || parts.flags.busy;
}

/** Jumlah byte, meter kapasitas, dan galat "pesan terlalu panjang" diperbarui setiap ketikan. */
function refreshCapacity(parts: EncryptParts): void {
  const bytes = messageByteLength(parts.plaintext.value);
  parts.byteCount.textContent = `${formatInteger(bytes)} byte (UTF-8)`;
  const image = getState().cover?.image;
  const capacity = image ? messageCapacityOf(image) : 0;
  if (image) {
    const usage = `${formatInteger(bytes)} dari ${formatInteger(capacity)} byte`;
    parts.meter.set(capacity > 0 ? bytes / capacity : 1, usage);
    parts.capacityText.textContent = `Terpakai ${usage}.`;
  } else {
    parts.meter.set(0, 'Belum ada cover image');
    parts.capacityText.textContent = 'Pilih cover image untuk melihat kapasitas.';
  }
  const over = image !== undefined && bytes > capacity;
  if (over) parts.status.show('fail', tooLongMessage(bytes, capacity));
  else if (parts.flags.overCapacity) parts.status.clear();
  parts.flags.overCapacity = over;
  syncButton(parts);
}

async function chooseCover(parts: EncryptParts, file: File): Promise<void> {
  parts.status.show('info', 'Membaca gambar…');
  parts.flags.overCapacity = false;
  try {
    const image = await loadImageData(file);
    update({ cover: { name: file.name, image } });
    parts.cover.showPreview(file, image.width, image.height, `Pratinjau cover image ${file.name}`);
    parts.cover.setMeta(`${file.name} · ${imageSizeLabel(image.width, image.height)}`);
    parts.status.clear();
  } catch (error) {
    update({ cover: null });
    parts.cover.reset();
    parts.status.show('fail', errorMessage(error));
  }
  refreshCapacity(parts);
}

function missingInput(parts: EncryptParts): string | null {
  if (!getState().cover) return MESSAGES.noCover;
  if (parts.plaintext.value === '') return MESSAGES.noPlaintext;
  if (parts.password.input.value === '') return MESSAGES.noPassword;
  return null;
}

async function submitForm(parts: EncryptParts): Promise<void> {
  const chosen = getState().cover;
  const missing = missingInput(parts);
  if (missing || !chosen) return parts.status.show('fail', missing ?? MESSAGES.noCover);

  parts.flags.busy = true;
  syncButton(parts);
  parts.status.show('info', 'Memproses…');
  update({ embedBusy: true, embedResult: null, extractResult: null });
  await afterPaint();
  try {
    const result = await encryptAndEmbed(
      chosen.image,
      parts.plaintext.value,
      parts.password.input.value,
    );
    update({ embedResult: result, embedCoverName: chosen.name, embedBusy: false });
    parts.status.show('ok', 'Pesan tersisip. Rinciannya ada di jendela Rincian Proses.');
  } catch (error) {
    update({ embedBusy: false });
    parts.status.show('fail', errorMessage(error));
  } finally {
    parts.flags.busy = false;
    syncButton(parts);
  }
}

function createParts(): EncryptParts {
  const textId = uniqueId('plaintext');
  const parts: EncryptParts = {
    status: createStatusLine(),
    cover: createFileField({
      label: 'Cover image',
      hint: 'PNG, JPEG, BMP, atau WebP.',
      accept: COVER_TYPES,
      onFiles: ([file]) => void chooseCover(parts, file),
    }),
    plaintext: h('textarea', {
      id: textId,
      class: 'input input--area',
      rows: 5,
      'aria-describedby': `${textId}-bytes`,
      placeholder: 'Contoh: Rapat jam 09.00 di GK1 ruang 3',
    }),
    byteCount: h('p', { class: 'field__hint', id: `${textId}-bytes` }),
    meter: createMeter({ label: 'Pemakaian kapasitas pesan', role: 'meter' }),
    capacityText: h('p', { class: 'field__hint' }),
    password: createPasswordField('Password'),
    submit: createButton('Enkripsi & Sisipkan', () => void submitForm(parts), 'primary'),
    flags: { overCapacity: false, busy: false },
  };
  parts.plaintext.addEventListener('input', () => refreshCapacity(parts));
  return parts;
}

export function createEncryptWindow(): HTMLElement {
  const win = createWindow('Langkah 1: Enkripsi & Sisipkan');
  const parts = createParts();
  const plaintextLabel = h(
    'label',
    { class: 'field__label', for: parts.plaintext.id },
    'Plainteks',
  );
  const formula = 'Kapasitas = floor(lebar × tinggi × 3 / 8) − 20 byte header.';
  win.body.append(
    parts.cover.root,
    h('div', { class: 'field' }, plaintextLabel, parts.plaintext, parts.byteCount),
    h(
      'div',
      { class: 'field' },
      h('p', { class: 'field__label' }, 'Kapasitas pesan'),
      parts.meter.root,
      parts.capacityText,
      h('p', { class: 'field__hint' }, formula),
    ),
    parts.password.root,
    h('div', { class: 'actions' }, parts.submit),
    parts.status.root,
    createStegoOutput(),
  );
  refreshCapacity(parts);
  return win.root;
}
