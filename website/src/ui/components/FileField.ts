import { h, uniqueId } from '../dom';

export interface FileFieldOptions {
  label: string;
  hint: string;
  accept: string;
  multiple?: boolean;
  /** false untuk unggahan banyak berkas yang pratinjaunya ditampilkan di tempat lain. */
  preview?: boolean;
  onFiles: (files: File[]) => void;
}

export interface FileField {
  root: HTMLElement;
  input: HTMLInputElement;
  showPreview(file: Blob, width: number, height: number, alt: string): void;
  setMeta(text: string): void;
  reset(): void;
}

const emptyPreview = () => h('span', { class: 'dropzone__empty' }, 'Belum ada gambar');

function createInput(options: FileFieldOptions, id: string, hintId: string): HTMLInputElement {
  const input = h('input', {
    type: 'file',
    id,
    class: 'dropzone__input',
    accept: options.accept,
    multiple: options.multiple ?? false,
    'aria-describedby': hintId,
  });
  input.addEventListener('change', () => {
    if (input.files?.length) options.onFiles(Array.from(input.files));
  });
  return input;
}

/** Input file transparan menutupi seluruh area, jadi klik dan seret-lepas bekerja secara native. */
function createZone(
  options: FileFieldOptions,
  input: HTMLInputElement,
  preview: HTMLElement,
  meta: HTMLElement,
): HTMLElement {
  const compact = options.preview === false;
  const text = h(
    'span',
    { class: 'dropzone__text' },
    h('span', { class: 'dropzone__cta' }, 'Pilih atau seret gambar ke sini'),
    h(
      'span',
      { class: 'dropzone__hint', id: input.getAttribute('aria-describedby') ?? '' },
      options.hint,
    ),
    meta,
  );
  return h(
    'div',
    { class: `dropzone${compact ? ' dropzone--compact' : ''}` },
    input,
    compact ? null : preview,
    text,
  );
}

export function createFileField(options: FileFieldOptions): FileField {
  const id = uniqueId('file');
  const input = createInput(options, id, `${id}-hint`);
  const preview = h('span', { class: 'dropzone__preview' }, emptyPreview());
  const meta = h('span', { class: 'dropzone__meta' });
  const label = h('label', { class: 'field__label', for: id }, options.label);
  const root = h('div', { class: 'field' }, label, createZone(options, input, preview, meta));
  let url: string | null = null;
  const revoke = () => {
    if (url) URL.revokeObjectURL(url);
    url = null;
  };

  return {
    root,
    input,
    showPreview(file, width, height, alt) {
      revoke();
      url = URL.createObjectURL(file);
      preview.replaceChildren(h('img', { src: url, width, height, alt }));
    },
    setMeta(text) {
      meta.textContent = text;
    },
    reset() {
      revoke();
      input.value = '';
      meta.textContent = '';
      preview.replaceChildren(emptyPreview());
    },
  };
}
