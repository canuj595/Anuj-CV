import '@fontsource/pinyon-script/400.css';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/500.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/600.css';
import {continueRender, delayRender} from 'remotion';

if (typeof document !== 'undefined') {
  const handle = delayRender('Loading fonts');
  Promise.all([
    document.fonts.load('400 80px "Pinyon Script"'),
    document.fonts.load('400 40px "Cinzel"'),
    document.fonts.load('500 40px "Cinzel"'),
    document.fonts.load('400 40px "Cormorant Garamond"'),
    document.fonts.load('500 40px "Cormorant Garamond"'),
    document.fonts.load('600 40px "Cormorant Garamond"'),
  ])
    .then(() => continueRender(handle))
    .catch(() => continueRender(handle));
}
