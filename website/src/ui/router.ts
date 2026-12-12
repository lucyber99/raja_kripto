import { h } from './dom';
import { renderMetrikPage } from './pages/MetrikPage';
import { renderUjiPage } from './pages/UjiPage';

interface Route {
  title: string;
  render(container: HTMLElement): void;
}

const ROUTES: Record<string, Route> = {
  '/uji': { title: 'Uji Algoritma', render: renderUjiPage },
  '/metrik': { title: 'Metrik Pengujian', render: renderMetrikPage },
};
const DEFAULT_PATH = '/uji';
const SITE_NAME = 'Demo AES-256 CFB dan LSB';

/**
 * Hash routing (#/uji, #/metrik) supaya situs jalan di hosting statis mana pun.
 * Laman dibuat saat pertama dibuka lalu hanya disembunyikan, jadi isian form tidak hilang.
 */
export function startRouter(main: HTMLElement): void {
  const views = new Map<string, HTMLElement>();

  function show(moveFocus: boolean): void {
    let path = location.hash.slice(1);
    if (!Object.hasOwn(ROUTES, path)) {
      path = DEFAULT_PATH;
      history.replaceState(null, '', `#${path}`);
    }
    let view = views.get(path);
    if (!view) {
      view = h('div', { class: 'view' });
      ROUTES[path].render(view);
      main.append(view);
      views.set(path, view);
    }
    for (const [key, element] of views) element.hidden = key !== path;
    document.title = `${ROUTES[path].title} | ${SITE_NAME}`;
    for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-route]')) {
      if (link.dataset.route === path) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    if (moveFocus) view.querySelector<HTMLElement>('h1')?.focus();
  }

  window.addEventListener('hashchange', () => show(true));
  show(false);
}
