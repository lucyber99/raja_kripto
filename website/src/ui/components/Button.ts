import { h, type Attrs } from '../dom';

export type ButtonVariant = 'primary' | 'secondary';

export function createButton(
  label: string,
  onClick: () => void,
  variant: ButtonVariant = 'secondary',
  attrs: Attrs = {},
): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: `button button--${variant}`, onclick: () => onClick(), ...attrs },
    label,
  );
}
