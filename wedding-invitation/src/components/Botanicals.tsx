import React from 'react';
import {random, useCurrentFrame, useVideoConfig} from 'remotion';
import {useSvgId} from './util';

/* ---------- Rose: layered petals with soft radial shading ---------- */
const petal = 'M0,0 C-24,-6 -30,-36 -2,-46 C2,-47 4,-47 6,-45 C30,-36 24,-6 0,0Z';

export const Rose: React.FC<{size: number; tone?: 'white' | 'cream' | 'blush'; seed?: number}> = ({
  size,
  tone = 'white',
  seed = 1,
}) => {
  const id = useSvgId('rose');
  const pal =
    tone === 'cream'
      ? ['#E4D1AE', '#F4E8D1', '#FBF4E6', '#C9B084']
      : tone === 'blush'
        ? ['#E7CDBE', '#F5E5DA', '#FCF4EE', '#CDA894']
        : ['#E6DCC8', '#F8F3E8', '#FFFDF8', '#CFC0A0'];
  const rot = random(`r${seed}`) * 60;
  const ring = (n: number, scale: number, off: number, grad: string, op = 1) =>
    Array.from({length: n}, (_, i) => (
      <g key={`${scale}-${i}`} transform={`rotate(${rot + off + (i * 360) / n + random(`p${seed}${scale}${i}`) * 14}) scale(${scale})`}>
        <path d={petal} fill={`url(#${grad})`} stroke={pal[3]} strokeWidth={0.7 / scale} opacity={op} />
        <path d="M-1,-6 C-10,-16 -10,-30 -2,-38" fill="none" stroke={pal[3]} strokeWidth={0.5 / scale} opacity={0.35} />
      </g>
    ));
  return (
    <svg width={size} height={size} viewBox="-55 -55 110 110" style={{overflow: 'visible'}}>
      <defs>
        <radialGradient id={`${id}-o`} cx="0" cy="0" r="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal[0]} />
          <stop offset="0.45" stopColor={pal[1]} />
          <stop offset="1" stopColor={pal[2]} />
        </radialGradient>
        <radialGradient id={`${id}-m`} cx="0" cy="0" r="36" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal[0]} />
          <stop offset="0.6" stopColor={pal[1]} />
          <stop offset="1" stopColor={pal[2]} />
        </radialGradient>
        <radialGradient id={`${id}-c`} cx="0" cy="0" r="16" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal[3]} />
          <stop offset="1" stopColor={pal[1]} />
        </radialGradient>
        <filter id={`${id}-s`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <circle cx="3" cy="6" r="44" fill="rgba(70,50,20,0.22)" filter={`url(#${id}-s)`} />
      {ring(6, 1, 0, `${id}-o`)}
      {ring(5, 0.74, 30, `${id}-m`)}
      {ring(5, 0.52, 12, `${id}-m`)}
      <circle r="13" fill={`url(#${id}-c)`} />
      <path d="M-9,-3 C-9,-13 9,-13 9,-3 M-6,3 C-11,-6 2,-12 6,-6 M0,-1 c4,0 5,4 2,6 c-4,3 -9,-1 -7,-5 c3,-6 12,-5 13,2"
        fill="none" stroke={pal[3]} strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
};

/* ---------- Leaf (sage or gold) ---------- */
export const Leaf: React.FC<{length: number; gold?: boolean; rotate?: number}> = ({length, gold, rotate = 0}) => {
  const id = useSvgId('leaf');
  return (
    <svg width={length} height={length * 0.42} viewBox="0 -21 100 42"
      style={{overflow: 'visible', transform: `rotate(${rotate}deg)`, transformOrigin: '0 50%'}}>
      <defs>
        <linearGradient id={id} x1="0" y1="-1" x2="0" y2="1" gradientUnits="objectBoundingBox">
          {gold ? (
            <>
              <stop offset="0" stopColor="#F2DDA0" />
              <stop offset="0.5" stopColor="#C9A257" />
              <stop offset="1" stopColor="#8E6D2F" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="#97A27E" />
              <stop offset="0.55" stopColor="#6F7B57" />
              <stop offset="1" stopColor="#4C5638" />
            </>
          )}
        </linearGradient>
      </defs>
      <path d="M0,0 C18,-18 62,-22 100,0 C62,22 18,18 0,0Z" fill={`url(#${id})`} />
      <path d="M2,0 C40,-2 70,-1 96,0" stroke={gold ? '#F7E7B8' : '#A9B48E'} strokeWidth="1.4" fill="none" opacity="0.8" />
    </svg>
  );
};

/* ---------- Small five-petal filler flower (jasmine / gypsophila) ---------- */
export const Blossom: React.FC<{size: number; center?: string}> = ({size, center = '#E3C77E'}) => (
  <svg width={size} height={size} viewBox="-12 -12 24 24" style={{overflow: 'visible'}}>
    {Array.from({length: 5}, (_, i) => (
      <ellipse key={i} cx="0" cy="-5.5" rx="3.6" ry="5.6" fill="#FFFDF7" stroke="#DCCFB4" strokeWidth="0.5"
        transform={`rotate(${i * 72})`} />
    ))}
    <circle r="2.2" fill={center} />
  </svg>
);

type Item = {kind: 'rose' | 'leaf' | 'gold' | 'blossom'; x: number; y: number; s: number; r: number; tone?: 'white' | 'cream' | 'blush'; seed: number};

/** A corner arrangement anchored at (0,0) growing towards +x/+y. Deterministic. */
const buildCorner = (seed: string, scale: number): Item[] => {
  const items: Item[] = [];
  // leaves radiating behind
  for (let i = 0; i < 20; i++) {
    const a = (-8 + i * 5.5 + random(`${seed}a${i}`) * 8) * (Math.PI / 180);
    const d = 120 + random(`${seed}d${i}`) * 230;
    const gold = i % 3 === 1;
    items.push({kind: gold ? 'gold' : 'leaf', x: Math.cos(a) * d * 0.55, y: Math.sin(a) * d * 0.55,
      s: (gold ? 90 : 140) + random(`${seed}s${i}`) * 80, r: (a * 180) / Math.PI + (random(`${seed}r${i}`) - 0.5) * 30, seed: i});
  }
  // blossoms scattered
  for (let i = 0; i < 26; i++) {
    const a = random(`${seed}ba${i}`) * Math.PI * 0.55 - 0.05;
    const d = 140 + random(`${seed}bd${i}`) * 300;
    items.push({kind: 'blossom', x: Math.cos(a) * d, y: Math.sin(a) * d, s: 18 + random(`${seed}bs${i}`) * 18, r: 0, seed: i});
  }
  const roses: [number, number, number, 'white' | 'cream' | 'blush'][] = [
    [120, 95, 250, 'white'], [330, 40, 165, 'cream'], [55, 320, 185, 'white'], [270, 215, 130, 'blush'],
    [445, 75, 85, 'white'], [95, 470, 90, 'cream'], [395, 175, 70, 'white'], [205, 350, 80, 'white'],
  ];
  roses.forEach(([x, y, s, tone], i) => items.push({kind: 'rose', x, y, s, r: 0, tone, seed: i + 3}));
  return items.map((it) => ({...it, x: it.x * scale, y: it.y * scale, s: it.s * scale}));
};

/**
 * Floral corner cluster. `corner` picks the frame corner it grows out of.
 * Each element sways very slightly (restrained floral movement).
 */
export const FloralCorner: React.FC<{corner: 'tl' | 'tr' | 'bl' | 'br'; scale?: number; seed?: string; sway?: number; x?: number; y?: number}> = ({
  corner, scale = 1, seed = corner, sway = 1, x = 0, y = 0,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const items = buildCorner(seed, scale);
  const fx = corner === 'tr' || corner === 'br' ? -1 : 1;
  const fy = corner === 'bl' || corner === 'br' ? -1 : 1;
  return (
    <div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, transform: `scale(${fx},${fy})`}}>
      {items.map((it, i) => {
        const wob = Math.sin(t * 1.1 + i * 0.7) * 1.4 * sway;
        const common: React.CSSProperties = {position: 'absolute', left: it.x, top: it.y};
        if (it.kind === 'leaf' || it.kind === 'gold')
          return (
            <div key={i} style={{...common, transform: `rotate(${wob}deg)`, transformOrigin: '0 0'}}>
              <div style={{position: 'absolute', top: -(it.s * 0.21)}}>
                <Leaf length={it.s} gold={it.kind === 'gold'} rotate={it.r} />
              </div>
            </div>
          );
        // counter-flip so roses/blossoms keep their light direction
        return (
          <div key={i} style={{...common, transform: `translate(-50%,-50%) scale(${fx},${fy}) rotate(${wob * 0.6}deg)`}}>
            {it.kind === 'rose' ? <Rose size={it.s} tone={it.tone} seed={it.seed + seed.length * 7} /> : <Blossom size={it.s} />}
          </div>
        );
      })}
    </div>
  );
};
