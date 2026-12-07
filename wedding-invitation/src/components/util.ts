import {useId} from 'react';

/** SVG-safe unique id (React ids contain ':' which breaks url(#id)). */
export const useSvgId = (prefix: string) => `${prefix}-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
