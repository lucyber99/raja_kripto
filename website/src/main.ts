import '@fontsource/vt323/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './ui/styles/tokens.css';
import './ui/styles/base.css';
import './ui/styles/components.css';
import './ui/styles/forms.css';
import './ui/styles/readouts.css';
import './ui/styles/layout.css';
import { startRouter } from './ui/router';

const main = document.querySelector<HTMLElement>('main');
if (main) startRouter(main);
