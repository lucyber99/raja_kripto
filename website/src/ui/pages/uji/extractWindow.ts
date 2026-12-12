import { imageSizeLabel, MARK } from '../../../services/format';
import { loadImageData } from '../../../services/imageIO';
import { extractAndDecrypt, type EmbedResult } from '../../../services/stegoService';
import { getState, subscribe, update } from '../../../state/store';
import { createButton } from '../../components/Button';
import { createFileField, type FileField } from '../../components/FileField';
import { createPasswordField, type PasswordField } from '../../components/PasswordField';
import { createStatusLine, type StatusLine } from '../../components/StatusLine';
import { createWindow } from '../../components/Window';
import { afterPaint, h, uniqueId } from '../../dom';
import { errorMessage, MESSAGES } from '../../messages';
import { createExtractOutput } from './extractOutput';

interface ExtractParts {
  status: StatusLine;
  fromUpload: HTMLInputElement;
  upload: FileField;
  password: PasswordField;
  submit: HTMLButtonElement;
}

function radioOption(name: string, value: string, label: string, checked: boolean) {
  const id = uniqueId('source');
  const input = h('input', { type: 'radio', name, value, id, checked });
  return { option: h('label', { class: 'choice__option', for: id }, input, label), input };
}

async function chooseUpload(parts: ExtractParts, file: File): Promise<void> {
  parts.status.show('info', 'Membaca gambar…');
  try {
    const image = await loadImageData(file);
    update({ stegoUpload: { name: file.name, image } });
    parts.upload.showPreview(file, image.width, image.height, `Pratinjau stego-image ${file.name}`);
    parts.upload.setMeta(`${file.name} · ${imageSizeLabel(image.width, image.height)}`);
    parts.status.clear();
  } catch (error) {
    update({ stegoUpload: null });
    parts.upload.reset();
    parts.status.show('fail', errorMessage(error));
  }
}

async function submitExtract(parts: ExtractParts): Promise<void> {
  const state = getState();
  const image = parts.fromUpload.checked ? state.stegoUpload?.image : state.embedResult?.stego;
  if (!image) return parts.status.show('fail', MESSAGES.noStegoFile);
  if (parts.password.input.value === '') return parts.status.show('fail', MESSAGES.noPassword);

  parts.submit.disabled = true;
  parts.status.show('info', 'Memproses…');
  await afterPaint();
  try {
    update({ extractResult: extractAndDecrypt(image, parts.password.input.value) });
    parts.status.show('ok', 'Ekstraksi selesai. Hasilnya ada di bawah.');
  } catch (error) {
    update({ extractResult: null });
    parts.status.show('fail', errorMessage(error));
  } finally {
    parts.submit.disabled = false;
  }
}

function createFieldset(parts: ExtractParts, options: HTMLElement[]): HTMLFieldSetElement {
  const fieldset = h(
    'fieldset',
    { class: 'fieldset' },
    h('legend', { class: 'visually-hidden' }, 'Masukan langkah 2'),
    h(
      'fieldset',
      { class: 'choice' },
      h('legend', { class: 'field__label' }, 'Sumber stego-image'),
      ...options,
    ),
    parts.upload.root,
    parts.password.root,
    h('div', { class: 'actions' }, parts.submit),
  );
  fieldset.addEventListener('change', () => {
    parts.upload.root.hidden = !parts.fromUpload.checked;
  });
  return fieldset;
}

/** Langkah 2 terkunci sampai langkah 1 berhasil membuat stego-image (spesifikasi 2.2). */
function bindLock(fieldset: HTMLFieldSetElement, lockNote: HTMLElement, status: StatusLine): void {
  let lastEmbed: EmbedResult | null | undefined;
  subscribe((state) => {
    if (state.embedResult === lastEmbed) return;
    lastEmbed = state.embedResult;
    fieldset.disabled = state.embedResult === null;
    lockNote.hidden = state.embedResult !== null;
    status.clear();
  });
}

export function createExtractWindow(): HTMLElement {
  const win = createWindow('Langkah 2: Ekstrak & Dekripsi');
  const group = uniqueId('stego-source');
  const fromStep1 = radioOption(group, 'step1', 'Hasil langkah 1', true);
  const fromUpload = radioOption(group, 'upload', 'Unggah PNG lain', false);
  const parts: ExtractParts = {
    status: createStatusLine(),
    fromUpload: fromUpload.input,
    upload: createFileField({
      label: 'Stego-image (PNG)',
      hint: 'File PNG hasil langkah 1 yang sudah diunduh.',
      accept: 'image/png',
      onFiles: ([file]) => void chooseUpload(parts, file),
    }),
    password: createPasswordField('Password'),
    submit: createButton('Ekstrak & Dekripsi', () => void submitExtract(parts), 'primary'),
  };
  parts.upload.root.hidden = true;
  const lockNote = h(
    'p',
    { class: 'notice' },
    `${MARK.warn} Langkah ini aktif setelah langkah 1 berhasil membuat stego-image.`,
  );
  const fieldset = createFieldset(parts, [fromStep1.option, fromUpload.option]);
  bindLock(fieldset, lockNote, parts.status);
  win.body.append(lockNote, fieldset, parts.status.root, createExtractOutput());
  return win.root;
}
