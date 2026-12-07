import React from 'react';
import {C} from '../theme';
import {useSvgId} from './util';

const stroke = {fill: 'none', stroke: C.gold, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};

export const Lotus: React.FC<{width: number}> = ({width}) => (
  <svg width={width} height={width * 0.7} viewBox="-50 -40 100 70">
    <g {...stroke} strokeWidth={1.8}>
      <path d="M0,22 C-9,8 -9,-14 0,-32 C9,-14 9,8 0,22Z" />
      <path d="M-3,22 C-20,14 -26,-4 -22,-20 C-10,-12 -4,4 -1,18" />
      <path d="M3,22 C20,14 26,-4 22,-20 C10,-12 4,4 1,18" />
      <path d="M-6,23 C-28,22 -42,8 -44,-6 C-30,-6 -16,6 -8,18" />
      <path d="M6,23 C28,22 42,8 44,-6 C30,-6 16,6 8,18" />
      <path d="M-30,27 C-10,24 10,24 30,27" />
    </g>
  </svg>
);

export const IconCalendar: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <g {...stroke}>
      <rect x="5" y="8" width="30" height="27" rx="3" />
      <path d="M5,15 H35 M12,4 V11 M28,4 V11" />
      {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => <circle key={`${c}${r}`} cx={11 + c * 6} cy={20 + r * 5} r="0.9" fill={C.gold} />))}
    </g>
  </svg>
);

export const IconClock: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <g {...stroke}>
      <circle cx="20" cy="20" r="15" />
      <path d="M20,11 V20 L26,24" />
    </g>
  </svg>
);

export const IconPin: React.FC<{size: number}> = ({size}) => (
  <svg width={size} height={size} viewBox="0 0 40 40">
    <path d="M20,37 C20,37 8,24 8,15 A12,12 0 0 1 32,15 C32,24 20,37 20,37Z" fill={C.gold} />
    <circle cx="20" cy="15" r="4.5" fill="#FBF5E9" />
  </svg>
);

export const Flourish: React.FC<{width: number}> = ({width}) => (
  <svg width={width} height={width * 0.16} viewBox="-100 -16 200 32">
    <g {...stroke} strokeWidth={1.4}>
      <path d="M-95,0 H-26 M26,0 H95" />
      <path d="M-26,0 C-20,-10 -8,-10 -6,-2 C-5,4 -12,5 -14,0 M26,0 C20,-10 8,-10 6,-2 C5,4 12,5 14,0" />
      <path d="M0,-9 L7,0 L0,9 L-7,0Z" fill={C.goldPale} />
      <path d="M-26,0 C-20,10 -8,10 -6,2 M26,0 C20,10 8,10 6,2" />
    </g>
  </svg>
);

export const ThinRule: React.FC<{width: number}> = ({width}) => (
  <svg width={width} height="8" viewBox={`0 0 ${width} 8`}>
    <line x1="0" y1="4" x2={width} y2="4" stroke={C.gold} strokeWidth="1.2" />
    <circle cx={width / 2} cy="4" r="2.4" fill={C.gold} />
  </svg>
);

/** Ornate double-rule frame with corner flourishes, sized to its container. */
export const OrnateBorder: React.FC<{w: number; h: number; inset?: number}> = ({w, h, inset = 44}) => {
  const id = useSvgId('border');
  const corner = (
    <g fill="none" stroke={`url(#${id})`} strokeWidth="2" strokeLinecap="round">
      <path d="M0,70 C0,30 30,0 70,0" />
      <path d="M18,62 C18,36 36,18 62,18" />
      <path d="M30,30 C50,26 58,8 48,2 C40,-2 34,10 42,14" />
      <path d="M30,30 C26,50 8,58 2,48 C-2,40 10,34 14,42" />
      <circle cx="30" cy="30" r="5" fill={C.goldPale} />
      <path d="M70,0 C90,6 100,-2 112,6 M0,70 C6,90 -2,100 6,112" />
    </g>
  );
  const i = inset;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E7CC8E" />
          <stop offset="0.5" stopColor="#B58E45" />
          <stop offset="1" stopColor="#D9BB76" />
        </linearGradient>
      </defs>
      <rect x={i} y={i} width={w - 2 * i} height={h - 2 * i} fill="none" stroke={`url(#${id})`} strokeWidth="3" />
      <rect x={i + 16} y={i + 16} width={w - 2 * i - 32} height={h - 2 * i - 32} fill="none" stroke={`url(#${id})`} strokeWidth="1.2" />
      <g transform={`translate(${i + 6},${i + 6})`}>{corner}</g>
      <g transform={`translate(${w - i - 6},${i + 6}) scale(-1,1)`}>{corner}</g>
      <g transform={`translate(${i + 6},${h - i - 6}) scale(1,-1)`}>{corner}</g>
      <g transform={`translate(${w - i - 6},${h - i - 6}) scale(-1,-1)`}>{corner}</g>
    </svg>
  );
};

/** Subtle paper grain. */
export const PaperGrain: React.FC<{opacity?: number}> = ({opacity = 0.18}) => {
  const id = useSvgId('grain');
  return (
    <svg width="100%" height="100%" style={{position: 'absolute', inset: 0, opacity, mixBlendMode: 'multiply'}}>
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" />
        <feColorMatrix values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0.5 0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
};
