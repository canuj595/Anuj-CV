export const W = 1080;
export const H = 1920;

export const C = {
  ivory: '#FBF6EC',
  paper: '#F7EFE0',
  cream: '#F2E7D3',
  champagne: '#E6D3AE',
  gold: '#B8924A',
  goldLight: '#E8CF94',
  goldPale: '#F3E3B8',
  goldDark: '#86672C',
  ink: '#6E5129',
  inkSoft: '#8F7449',
  sage: '#7E8A68',
  sageDark: '#55603F',
};

export const F = {
  script: '"Pinyon Script", cursive',
  caps: '"Cinzel", serif',
  serif: '"Cormorant Garamond", serif',
};

/** Seconds → frames helper bound to the composition fps. */
export const sec = (s: number, fps: number) => Math.round(s * fps);
