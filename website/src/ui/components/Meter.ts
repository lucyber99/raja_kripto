import { h } from '../dom';

const DEFAULT_SEGMENTS = 20;

export interface MeterOptions {
  label: string;
  role: 'meter' | 'progressbar';
  /** Hanya bar progres yang beranimasi; ini satu-satunya animasi di situs (spesifikasi 5.6). */
  animated?: boolean;
}

export interface Meter {
  root: HTMLElement;
  set(ratio: number, valueText: string): void;
}

/** Bar bersegmen: kotak kecil yang terisi tinta sesuai rasio. */
export function createMeter(options: MeterOptions): Meter {
  const segments = Array.from({ length: DEFAULT_SEGMENTS }, () =>
    h('span', { class: 'meter__segment' }),
  );
  const root = h(
    'div',
    {
      class: `meter${options.animated ? ' meter--animated' : ''}`,
      role: options.role,
      'aria-label': options.label,
      'aria-valuemin': 0,
      'aria-valuemax': 100,
      'aria-valuenow': 0,
    },
    ...segments,
  );
  return {
    root,
    set(ratio, valueText) {
      const clamped = Math.min(Math.max(Number.isFinite(ratio) ? ratio : 0, 0), 1);
      const filled = Math.ceil(clamped * DEFAULT_SEGMENTS);
      segments.forEach((segment, i) => segment.classList.toggle('is-filled', i < filled));
      root.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
      root.setAttribute('aria-valuetext', valueText);
    },
  };
}
