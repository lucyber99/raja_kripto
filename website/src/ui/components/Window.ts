import { h, uniqueId } from '../dom';

export interface WindowParts {
  root: HTMLElement;
  body: HTMLElement;
  heading: HTMLHeadingElement;
}

/** Panel bergaya jendela desktop lama: bingkai tebal, bilah judul bergaris, bayangan keras. */
export function createWindow(title: string, className = ''): WindowParts {
  const headingId = uniqueId('window-title');
  const heading = h('h2', { class: 'window__title', id: headingId, tabindex: -1 }, title);
  const body = h('div', { class: 'window__body' });
  const root = h(
    'section',
    { class: `window ${className}`.trim(), 'aria-labelledby': headingId },
    h('div', { class: 'window__titlebar' }, heading),
    body,
  );
  return { root, body, heading };
}
