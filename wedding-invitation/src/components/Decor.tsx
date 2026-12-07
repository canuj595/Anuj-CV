import React from 'react';
import {interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, H, W} from '../theme';
import {Blossom, Leaf} from './Botanicals';
import {useSvgId} from './util';

/* ---------- Mughal cusped arch outline ---------- */
export const archPath = (L: number, R: number, S: number, A: number, bottom: number, cusps = 6) => {
  const cx = (L + R) / 2;
  const hw = (R - L) / 2;
  const h = S - A;
  const d = (h * h - hw * hw) / (2 * hw);
  const rr = hw + d;
  const a0 = Math.PI;
  const a1 = Math.atan2(-h, -d) + (d < 0 ? 0 : 0);
  const end = a1 < 0 ? a1 + Math.PI * 2 : a1; // angle going from PI towards ~1.5PI
  const pts: [number, number][] = [];
  for (let i = 0; i <= cusps; i++) {
    const a = a0 + ((end - a0) * i) / cusps;
    pts.push([cx + d + Math.cos(a) * rr, S + Math.sin(a) * rr]);
  }
  const lobes = (p: [number, number][], sweep: 0 | 1) =>
    p.slice(1).map((q, i) => {
      const prev = p[i];
      const chord = Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      return `A${(chord * 0.6).toFixed(1)},${(chord * 0.6).toFixed(1)} 0 0 ${sweep} ${q[0].toFixed(1)},${q[1].toFixed(1)}`;
    });
  const right = [...pts].reverse().map(([x, y]) => [2 * cx - x, y] as [number, number]);
  return [
    `M${L},${bottom}`,
    `L${L},${S}`,
    ...lobes(pts, 1),
    ...lobes(right, 1),
    `L${R},${bottom}`,
    'Z',
  ].join(' ');
};

export const ArchPanel: React.FC<{L: number; R: number; S: number; A: number; bottom: number}> = ({L, R, S, A, bottom}) => {
  const id = useSvgId('arch');
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EBD39A" />
          <stop offset="0.5" stopColor="#B99147" />
          <stop offset="1" stopColor="#DCC07E" />
        </linearGradient>
        <radialGradient id={`${id}-f`} cx="0.55" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#FFFCF5" />
          <stop offset="0.6" stopColor="#FAF3E5" />
          <stop offset="1" stopColor="#F1E5CF" />
        </radialGradient>
        <filter id={`${id}-sh`} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="-6" dy="8" stdDeviation="14" floodColor="#6b4e1f" floodOpacity="0.18" />
        </filter>
      </defs>
      <path d={archPath(L, R, S, A, bottom)} fill={`url(#${id}-f)`} filter={`url(#${id}-sh)`} />
      <path d={archPath(L, R, S, A, bottom)} fill="none" stroke={`url(#${id}-g)`} strokeWidth="5" />
      <path d={archPath(L + 18, R - 18, S + 8, A + 22, bottom)} fill="none" stroke={`url(#${id}-g)`} strokeWidth="1.6" opacity="0.85" />
    </svg>
  );
};

/* ---------- Wall with faint jaali lattice, warm light and marble floor ---------- */
export const Wall: React.FC<{floorY: number}> = ({floorY}) => {
  const id = useSvgId('wall');
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F1E5CE" />
          <stop offset="1" stopColor="#EADBBE" />
        </linearGradient>
        <radialGradient id={`${id}-l`} cx="0.62" cy="0.28" r="0.75">
          <stop offset="0" stopColor="#FFF7E6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFF7E6" stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}-j`} width="72" height="72" patternUnits="userSpaceOnUse">
          <path d="M36,6 C46,18 46,26 36,36 C26,26 26,18 36,6Z M36,66 C46,54 46,46 36,36 C26,46 26,54 36,66Z M6,36 C18,26 26,26 36,36 C26,46 18,46 6,36Z M66,36 C54,26 46,26 36,36 C46,46 54,46 66,36Z"
            fill="none" stroke={C.gold} strokeWidth="1.2" />
        </pattern>
        <linearGradient id={`${id}-fl`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E8DAC0" />
          <stop offset="0.15" stopColor="#F2E8D6" />
          <stop offset="1" stopColor="#E6D6BA" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-w)`} />
      <rect width={W} height={floorY} fill={`url(#${id}-j)`} opacity="0.13" />
      {/* faint wall panels on the left */}
      {[40, 230].map((x) => (
        <rect key={x} x={x} y={700} width={160} height={floorY - 760} fill="none" stroke={C.gold} strokeOpacity="0.16" strokeWidth="2" />
      ))}
      <rect width={W} height={H} fill={`url(#${id}-l)`} />
      <rect y={floorY} width={W} height={H - floorY} fill={`url(#${id}-fl)`} />
      <rect y={floorY - 4} width={W} height="10" fill="#D6C29C" opacity="0.6" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i}
          d={`M${-50 + i * 260},${floorY + 40 + i * 30} C${100 + i * 240},${floorY + 90} ${200 + i * 200},${floorY + 20 + i * 40} ${420 + i * 210},${floorY + 120 + i * 20}`}
          stroke="#CDBB98" strokeWidth="1.5" fill="none" opacity="0.35" />
      ))}
    </svg>
  );
};

/* ---------- Hanging jasmine strands ---------- */
export const JasmineStrand: React.FC<{x: number; length: number; phase: number; top?: number}> = ({x, length, phase, top = -10}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rot = Math.sin((frame / fps) * 0.9 + phase) * 1.1;
  const n = Math.floor(length / 24);
  return (
    <div style={{position: 'absolute', left: x, top, width: 0, height: length, transform: `rotate(${rot}deg)`, transformOrigin: '0 0'}}>
      <div style={{position: 'absolute', left: -0.75, width: 1.5, height: length, background: '#7F8A63'}} />
      {Array.from({length: n}, (_, i) => {
        const jitter = (random(`js${x}${i}`) - 0.5) * 10;
        const s = 16 + random(`jz${x}${i}`) * 10;
        return (
          <React.Fragment key={i}>
            {i % 4 === 2 && (
              <div style={{position: 'absolute', top: i * 24, left: 0}}>
                <div style={{position: 'absolute', top: -8}}>
                  <Leaf length={34} rotate={i % 8 === 2 ? 30 : 150} />
                </div>
              </div>
            )}
            <div style={{position: 'absolute', top: i * 24 + 12, left: jitter, transform: 'translate(-50%,-50%)'}}>
              <Blossom size={s} center="#EED9A0" />
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/* ---------- Brass lantern with warm flickering glow ---------- */
export const Lantern: React.FC<{x: number; chain: number; size: number; phase: number}> = ({x, chain, size, phase}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const id = useSvgId('lantern');
  const rot = Math.sin(t * 0.8 + phase) * 1.6;
  const flicker = 0.85 + 0.15 * Math.sin(t * 7 + phase * 3) * Math.sin(t * 3.3 + phase);
  const s = size / 100;
  return (
    <div style={{position: 'absolute', left: x, top: -10, transform: `rotate(${rot}deg)`, transformOrigin: '0 0'}}>
      <div style={{position: 'absolute', left: -1, width: 2, height: chain, background: 'linear-gradient(#9C7A3A,#C9A55C)'}} />
      <div style={{position: 'absolute', left: -110 * s, top: chain - 20 * s, width: 220 * s, height: 220 * s, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,214,130,0.55) 0%, rgba(255,214,130,0) 65%)', opacity: flicker}} />
      <svg width={100 * s} height={170 * s} viewBox="-50 0 100 170" style={{position: 'absolute', left: -50 * s, top: chain}}>
        <defs>
          <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7A5A22" />
            <stop offset="0.35" stopColor="#E3C27A" />
            <stop offset="0.6" stopColor="#B88E40" />
            <stop offset="1" stopColor="#6E5020" />
          </linearGradient>
          <radialGradient id={`${id}-g`} cx="0.5" cy="0.5" r="0.6">
            <stop offset="0" stopColor="#FFF4CF" />
            <stop offset="0.5" stopColor="#FFD98A" />
            <stop offset="1" stopColor="#E7A84B" />
          </radialGradient>
        </defs>
        <circle cx="0" cy="6" r="6" fill="none" stroke={`url(#${id}-b)`} strokeWidth="3" />
        <path d="M-6,12 L6,12 L4,22 L-4,22Z" fill={`url(#${id}-b)`} />
        <path d="M-30,46 C-30,30 -14,22 0,22 C14,22 30,30 30,46Z" fill={`url(#${id}-b)`} />
        <rect x="-34" y="44" width="68" height="7" rx="2" fill={`url(#${id}-b)`} />
        <rect x="-26" y="51" width="52" height="72" fill={`url(#${id}-g)`} opacity={0.75 + 0.25 * flicker} />
        {[-26, -9, 9, 26].map((bx) => (
          <rect key={bx} x={bx - 2} y="51" width="4" height="72" fill={`url(#${id}-b)`} />
        ))}
        <path d="M-26,62 C-14,56 14,56 26,62 M-26,112 C-14,118 14,118 26,112" stroke={`url(#${id}-b)`} strokeWidth="2.5" fill="none" />
        <ellipse cx="0" cy="98" rx="6" ry="10" fill="#FFFBEA" opacity={flicker} />
        <rect x="-34" y="122" width="68" height="7" rx="2" fill={`url(#${id}-b)`} />
        <path d="M-24,129 C-18,146 18,146 24,129Z" fill={`url(#${id}-b)`} />
        <path d="M0,142 L5,152 L0,168 L-5,152Z" fill={`url(#${id}-b)`} />
      </svg>
    </div>
  );
};

/* ---------- Brass urli bowl with floating flowers ---------- */
export const Urli: React.FC<{x: number; y: number; w: number}> = ({x, y, w}) => {
  const id = useSvgId('urli');
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: w * 0.9}}>
      <svg width={w} height={w * 0.9} viewBox="-100 -40 200 180" style={{overflow: 'visible'}}>
        <defs>
          <linearGradient id={`${id}-b`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6E4F1C" />
            <stop offset="0.3" stopColor="#E6C57C" />
            <stop offset="0.55" stopColor="#BD9244" />
            <stop offset="1" stopColor="#5E4316" />
          </linearGradient>
        </defs>
        <ellipse cx="0" cy="134" rx="80" ry="10" fill="rgba(80,55,20,0.25)" />
        <path d="M-30,96 L30,96 L44,130 L-44,130Z" fill={`url(#${id}-b)`} />
        <rect x="-14" y="70" width="28" height="28" fill={`url(#${id}-b)`} />
        <path d="M-96,0 C-90,60 -40,80 0,80 C40,80 90,60 96,0Z" fill={`url(#${id}-b)`} />
        <ellipse cx="0" cy="0" rx="96" ry="18" fill="#C9A253" />
        <ellipse cx="0" cy="1" rx="88" ry="14" fill="#E9DCC2" />
        <path d="M-90,30 C-50,46 50,46 90,30" stroke="#F3DDA3" strokeWidth="2" fill="none" opacity="0.7" />
      </svg>
      {[[-50, -8, 34], [-12, -4, 40], [28, -9, 32], [58, -2, 26]].map(([dx, dy, s], i) => (
        <div key={i} style={{position: 'absolute', left: w / 2 + (dx * w) / 200, top: (40 + dy) * (w / 200), transform: 'translate(-50%,-50%) scaleY(0.6)'}}>
          <Blossom size={(s * w) / 200} />
        </div>
      ))}
    </div>
  );
};

/* ---------- A loose petal (used on floor and falling) ---------- */
export const Petal: React.FC<{size: number; tint?: number}> = ({size, tint = 0}) => (
  <svg width={size} height={size * 0.75} viewBox="-20 -15 40 30">
    <path d="M-17,3 C-17,-11 6,-15 17,-4 C14,9 -4,15 -17,3Z" fill={tint > 0.6 ? '#F4E1D6' : '#FFFBF3'} stroke="#DCCDB0" strokeWidth="0.8" />
    <path d="M-14,2 C-4,-2 6,-3 14,-2" stroke="#E6D8BC" strokeWidth="0.8" fill="none" />
  </svg>
);

export const FloorPetals: React.FC<{floorY: number; seed?: string}> = ({floorY, seed = 'floor'}) => (
  <>
    {Array.from({length: 22}, (_, i) => {
      const x = 560 + random(`${seed}x${i}`) * 520;
      const y = floorY + 40 + random(`${seed}y${i}`) * (H - floorY - 60);
      return (
        <div key={i} style={{position: 'absolute', left: x, top: y, transform: `rotate(${random(`${seed}r${i}`) * 360}deg) scaleY(0.8)`}}>
          <Petal size={30 + random(`${seed}s${i}`) * 22} tint={random(`${seed}t${i}`)} />
        </div>
      );
    })}
  </>
);

/* ---------- Floating gold dust + soft bokeh ---------- */
export const GoldDust: React.FC<{count?: number; seed?: string; opacity?: number}> = ({count = 60, seed = 'dust', opacity = 1}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <div style={{position: 'absolute', inset: 0, opacity, pointerEvents: 'none'}}>
      {Array.from({length: count}, (_, i) => {
        const speed = 18 + random(`${seed}v${i}`) * 40;
        const x0 = random(`${seed}x${i}`) * W;
        const y = ((random(`${seed}y${i}`) * (H + 200) - t * speed) % (H + 200) + H + 200) % (H + 200) - 100;
        const x = x0 + Math.sin(t * 0.6 + i) * 14;
        const size = 2 + random(`${seed}s${i}`) * 5;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1 + random(`${seed}f${i}`) * 2) + i));
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: '50%',
            background: 'radial-gradient(circle, #FFF6D8 0%, #E8C77A 55%, rgba(232,199,122,0) 100%)',
            boxShadow: `0 0 ${size * 2.5}px rgba(240,205,130,0.8)`, opacity: tw}} />
        );
      })}
      {Array.from({length: 7}, (_, i) => {
        const x = random(`${seed}bx${i}`) * W;
        const y = random(`${seed}by${i}`) * H * 0.8;
        const s = 60 + random(`${seed}bs${i}`) * 90;
        const o = 0.08 + 0.08 * Math.sin(t * 0.7 + i * 2);
        return <div key={`b${i}`} style={{position: 'absolute', left: x, top: y + Math.sin(t * 0.3 + i) * 20, width: s, height: s, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,231,170,0.9), rgba(255,231,170,0) 70%)', opacity: o, filter: 'blur(4px)'}} />;
      })}
    </div>
  );
};

/* ---------- Falling petals (closing) ---------- */
export const FallingPetals: React.FC<{start: number; count?: number}> = ({start, count = 34}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = (frame - start) / fps;
  if (local < 0) return null;
  const fadeIn = interpolate(local, [0, 0.8], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', inset: 0, opacity: fadeIn, pointerEvents: 'none'}}>
      {Array.from({length: count}, (_, i) => {
        const delay = random(`fp-d${i}`) * 3.2;
        const tt = local - delay;
        if (tt < 0) return null;
        const speed = 170 + random(`fp-v${i}`) * 160;
        const y = -60 + tt * speed;
        const x = random(`fp-x${i}`) * (W + 100) - 50 + Math.sin(tt * 1.6 + i) * 50;
        const rot = tt * (60 + random(`fp-r${i}`) * 90) * (i % 2 ? 1 : -1);
        const flip = Math.cos(tt * 2.2 + i);
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg) scaleY(${0.35 + 0.65 * Math.abs(flip)})`,
            filter: 'drop-shadow(0 4px 4px rgba(90,60,20,0.18))'}}>
            <Petal size={30 + random(`fp-s${i}`) * 24} tint={random(`fp-t${i}`)} />
          </div>
        );
      })}
    </div>
  );
};

/** Diagonal light sweep across the frame. progress 0–1. */
export const LightSweep: React.FC<{progress: number; strength?: number}> = ({progress, strength = 0.45}) => {
  if (progress <= 0 || progress >= 1) return null;
  const x = -60 + progress * 220;
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'soft-light',
      background: `linear-gradient(115deg, rgba(255,255,255,0) ${x - 18}%, rgba(255,248,225,${strength}) ${x}%, rgba(255,255,255,0) ${x + 18}%)`}} />
  );
};
