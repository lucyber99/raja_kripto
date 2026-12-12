import {
  TEST_IMAGE_SEED,
  TEST_IV_HEX,
  TEST_MESSAGE_LENGTHS,
  TEST_PASSWORD,
} from '../../../core/constants';
import { formatInteger, imageSizeLabel } from '../../../services/format';
import { loadImageData } from '../../../services/imageIO';
import { defaultTestImages } from '../../../services/sampleImages';
import { subscribe, update, type LoadedImage } from '../../../state/store';
import { createButton } from '../../components/Button';
import { createFileField } from '../../components/FileField';
import { createValueList } from '../../components/Readouts';
import { createStatusLine, type StatusLine } from '../../components/StatusLine';
import { createWindow } from '../../components/Window';
import { h, imageCanvas } from '../../dom';
import { errorMessage } from '../../messages';

const IMAGE_TYPES = 'image/png,image/jpeg,image/bmp,image/webp';

/** Nama gambar bawaan sudah berupa ukurannya, jadi baris ukuran hanya untuk unggahan. */
function thumbnail({ name, image }: LoadedImage, showSize: boolean): HTMLElement {
  return h(
    'li',
    { class: 'thumbs__item' },
    imageCanvas(image, `Gambar uji ${name}`, 'thumbs__image'),
    h('span', { class: 'thumbs__name' }, name),
    showSize
      ? h('span', { class: 'thumbs__size' }, imageSizeLabel(image.width, image.height))
      : null,
  );
}

function describeImages(custom: boolean): string {
  return custom
    ? 'Uji memakai gambar unggahan di bawah. Uji 5, 6, dan 8 memakai gambar pertama.'
    : `Gambar bawaan dibangkitkan dengan seed tetap (${TEST_IMAGE_SEED}), jadi hasil uji sama setiap kali dijalankan.`;
}

async function useCustomImages(
  files: File[],
  status: StatusLine,
  input: HTMLInputElement,
): Promise<void> {
  status.show('info', 'Membaca gambar…');
  try {
    const images: LoadedImage[] = [];
    for (const file of files) images.push({ name: file.name, image: await loadImageData(file) });
    update({ customTestImages: images, testTables: {}, testProgress: null });
    status.show('ok', `${images.length} gambar unggahan dipakai untuk semua uji.`);
  } catch (error) {
    status.show('fail', errorMessage(error));
  } finally {
    input.value = '';
  }
}

function createControls(status: StatusLine): {
  root: HTMLFieldSetElement;
  reset: HTMLButtonElement;
} {
  const upload = createFileField({
    label: 'Gambar uji sendiri (opsional)',
    hint: 'Boleh lebih dari satu file. Hasil uji yang sudah ada dihapus saat gambar diganti.',
    accept: IMAGE_TYPES,
    multiple: true,
    preview: false,
    onFiles: (files) => void useCustomImages(files, status, upload.input),
  });
  const reset = createButton('Kembali ke gambar bawaan', () =>
    update({ customTestImages: null, testTables: {}, testProgress: null }),
  );
  const root = h(
    'fieldset',
    { class: 'fieldset' },
    h('legend', { class: 'visually-hidden' }, 'Pilihan gambar uji'),
    upload.root,
    h('div', { class: 'actions' }, reset),
  );
  return { root, reset };
}

export function createTestDataWindow(): HTMLElement {
  const win = createWindow('Data Uji');
  const status = createStatusLine();
  const description = h('p', {});
  const thumbs = h('ul', { class: 'thumbs' });
  const controls = createControls(status);
  let shown: LoadedImage[] | null | undefined;

  subscribe((state) => {
    controls.root.disabled = state.testRunning;
    if (state.customTestImages === shown) return;
    shown = state.customTestImages;
    const custom = shown !== null;
    controls.reset.hidden = !custom;
    description.textContent = describeImages(custom);
    thumbs.replaceChildren(
      ...(shown ?? defaultTestImages()).map((item) => thumbnail(item, custom)),
    );
  });

  const values = createValueList([
    ['Panjang pesan', `${TEST_MESSAGE_LENGTHS.map(formatInteger).join(', ')} byte`],
    ['Password', TEST_PASSWORD],
    ['IV uji (tetap)', TEST_IV_HEX],
  ]);
  win.body.append(description, thumbs, values, controls.root, status.root);
  return win.root;
}
