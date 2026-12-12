import { h } from '../dom';

/** Kotak angka metrik: angka besar dengan label kecil di bawahnya. */
export function createMetricList(items: readonly [label: string, value: string][]): HTMLElement {
  return h(
    'dl',
    { class: 'metrics' },
    ...items.map(([label, value]) =>
      h(
        'div',
        { class: 'metric' },
        h('dt', { class: 'metric__label' }, label),
        h('dd', { class: 'metric__value' }, value),
      ),
    ),
  );
}

/** Daftar nilai teknis seperti kunci, IV, dan cipherteks dalam hex. */
export function createValueList(items: readonly [term: string, value: string][]): HTMLElement {
  return h(
    'dl',
    { class: 'values' },
    ...items.flatMap(([term, value]) => [
      h('dt', { class: 'values__term' }, term),
      h('dd', { class: 'values__value' }, value),
    ]),
  );
}

export function createPageHeader(title: string, lead: string): HTMLElement {
  return h(
    'header',
    { class: 'page-header' },
    h('h1', { class: 'page-header__title', tabindex: -1 }, title),
    h('p', { class: 'page-header__lead' }, lead),
  );
}
