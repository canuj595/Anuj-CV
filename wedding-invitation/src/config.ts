import raw from '../wedding.config.json';

export type WeddingConfig = {
  couple: {
    brideName: string;
    groomName: string;
    firstName: 'bride' | 'groom';
    initials: [string, string];
  };
  wording: {
    monogramLine: string;
    headline: string[];
    tagline: string;
    footer: string;
  };
  event: {
    dayOfWeek: string;
    date: string;
    time: string;
    venueName: string;
    address: string[];
  };
  media: {
    couplePhoto: string;
    coupleVideo: string;
    coupleVideoStartSeconds: number;
    music: string;
    musicVolume: number;
    musicStartSeconds: number;
  };
  layout: {
    coupleHeight: number;
    coupleLeft: number;
    coupleBottomOverflow: number;
  };
  video: {
    durationSeconds: number;
    fps: number;
  };
};

export const defaultConfig = raw as unknown as WeddingConfig;

/** Names in the order they appear on the invitation. */
export const orderedNames = (c: WeddingConfig): [string, string] =>
  c.couple.firstName === 'groom'
    ? [c.couple.groomName, c.couple.brideName]
    : [c.couple.brideName, c.couple.groomName];

/** Finds placeholder values such as "[DATE]" that still need replacing. */
export const findPlaceholders = (c: WeddingConfig): string[] => {
  const out: string[] = [];
  const walk = (v: unknown, path: string) => {
    if (typeof v === 'string' && /\[[A-Z][A-Z ]+\]/.test(v)) out.push(`${path} = ${v}`);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === 'object')
      Object.entries(v).forEach(([k, x]) => walk(x, path ? `${path}.${k}` : k));
  };
  walk(c, '');
  return out;
};
