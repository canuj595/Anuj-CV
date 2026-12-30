export const ROSTER = [
  { id: 'arashi', name: 'Arashi', tag: 'Storm blade', bulk: 1, skin: '#f3c7a6', hairC: '#b9c9e2', hair: 'spiky', eye: '#5fe8ff', eyeD: '#0f5fa8', brow: '#aebfd8', metal: '#a9bdd6', metal2: '#3d4a66', trim: '#f0c469', cloth: '#16213f', sash: '#1f6fd0', cape: '#1b62c4', glow: '#48dcff', rim: '#7fd8ff', gear: 'band', mark: 'stripe', tail: 0, scarf: 1 },
  { id: 'enka', name: 'Enka', tag: 'Crimson flare', fem: 1, bulk: .84, skin: '#f7c5a4', hairC: '#ff4a2e', hair: 'pony', eye: '#ffc24a', eyeD: '#a8330c', brow: '#a82413', metal: '#c22a22', metal2: '#5a1614', trim: '#ffcf70', cloth: '#1d1420', sash: '#c9b48e', cape: '#ff7a2a', glow: '#ff9a2e', rim: '#ffb070', gear: 'crown', mark: 'dot', tail: 1, scarf: 0 },
  { id: 'dairoku', name: 'Dairoku', tag: 'Iron oni', bulk: 1.17, skin: '#d99c74', hairC: '#1c1a26', hair: 'knot', eye: '#d58bff', eyeD: '#4a1391', brow: '#15131d', metal: '#4b4a5c', metal2: '#2a2934', trim: '#d9a441', cloth: '#1a1220', sash: '#7b2bd0', cape: '#5a1ea0', glow: '#c06bff', rim: '#c9a0ff', gear: 'horns', mark: 'scar', tail: 0, scarf: 0, pad: 1.16, horn: 1 },
  { id: 'yukine', name: 'Yukine', tag: 'Winter petal', fem: 1, bulk: .82, skin: '#f8cdb8', hairC: '#ea6fa3', hair: 'long', eye: '#7dffc9', eyeD: '#0c7a6c', brow: '#c45f88', metal: '#c3ccd8', metal2: '#7f93a8', trim: '#ff86ae', cloth: '#27314f', sash: '#ff86ae', cape: '#a99bd6', glow: '#7dffd2', rim: '#ffc4dd', gear: 'clip', mark: '', tail: 0, scarf: 1, sleeve: 1 }
];
// start/active/total in seconds; reach in metres
export const MOVES = {
  p1: { st: .075, ac: .15, dur: .27, dmg: 4, reach: 1.0, kb: 1.6, stun: .3, step: 1.2, next: 'p2', from: .13, snd: 0 },
  p2: { st: .085, ac: .17, dur: .31, dmg: 5, reach: 1.06, kb: 1.8, stun: .34, step: 1.6, next: 'p3', from: .15, snd: 0 },
  p3: { st: .14, ac: .24, dur: .55, dmg: 9, reach: 1.05, kb: 2.4, stun: .5, step: 2.2, up: 4.3, heavy: 1 },
  kick: { st: .17, ac: .28, dur: .52, dmg: 9, reach: 1.24, kb: 4.4, stun: .42, step: 1.8, heavy: 1 },
  air: { st: .06, ac: .4, dur: .5, dmg: 8, reach: 1.12, kb: 3.2, stun: .42, step: 0, heavy: 1 },
  sp: { st: .42, ac: .5, dur: .9, dmg: 20, reach: 0, kb: 4, stun: .5, step: 0, up: 3.6, heavy: 2 }
};
