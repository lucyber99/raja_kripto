import { h, uniqueId } from '../dom';

export interface PasswordField {
  root: HTMLElement;
  input: HTMLInputElement;
}

export function createPasswordField(label: string): PasswordField {
  const id = uniqueId('password');
  const input = h('input', {
    type: 'password',
    id,
    class: 'input',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
  });
  const toggle = h(
    'button',
    { type: 'button', class: 'button button--secondary password__toggle', 'aria-controls': id },
    'Lihat',
  );
  toggle.addEventListener('click', () => {
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    toggle.textContent = reveal ? 'Sembunyikan' : 'Lihat';
  });
  const root = h(
    'div',
    { class: 'field' },
    h('label', { class: 'field__label', for: id }, label),
    h('div', { class: 'password' }, input, toggle),
  );
  return { root, input };
}
