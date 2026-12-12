type AttrValue = string | number | boolean | null | undefined;
type Listener = (event: Event) => void;
export type Attrs = Record<string, AttrValue | Listener>;
export type Child = Node | string | null | undefined | false;

/** Membuat elemen. Atribut "on…" bernilai fungsi menjadi event listener, nilai false dilewati. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (typeof value === 'function') element.addEventListener(name.slice(2), value);
    else if (value === true) element.setAttribute(name, '');
    else if (value !== false && value !== null && value !== undefined) {
      element.setAttribute(name, String(value));
    }
  }
  element.append(
    ...children.filter(
      (child): child is Node | string => child !== null && child !== undefined && child !== false,
    ),
  );
  return element;
}

let idCounter = 0;

export function uniqueId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

/** Menunggu satu frame tergambar supaya status "Memproses…" terlihat sebelum kerja berat. */
export function afterPaint(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

export function imageCanvas(image: ImageData, label: string, className: string): HTMLCanvasElement {
  const canvas = h('canvas', {
    class: className,
    width: image.width,
    height: image.height,
    role: 'img',
    'aria-label': label,
  });
  canvas.getContext('2d')?.putImageData(image, 0, 0);
  return canvas;
}
