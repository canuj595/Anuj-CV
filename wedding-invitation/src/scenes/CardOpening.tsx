import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WeddingConfig} from '../config';
import {C, H, W} from '../theme';
import {FloralCorner} from '../components/Botanicals';
import {GoldDust, LightSweep} from '../components/Decor';
import {OrnateBorder, PaperGrain} from '../components/Ornaments';
import {WaxSeal} from '../components/WaxSeal';
import {timeline} from '../timeline';

/** The closed gatefold card: full-frame artwork drawn once and shown through two door windows. */
const CardFace: React.FC<{config: WeddingConfig; glint: number; sealScale: number}> = ({config, glint, sealScale}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H,
    background: `radial-gradient(ellipse at 50% 42%, ${C.ivory} 0%, ${C.paper} 60%, #EBDDC2 100%)`}}>
    <PaperGrain opacity={0.22} />
    <OrnateBorder w={W} h={H} inset={46} />
    <FloralCorner corner="tl" scale={1.05} seed="cardA" />
    <FloralCorner corner="br" x={W} y={H} scale={1.15} seed="cardB" />
    <div style={{position: 'absolute', left: W / 2, top: H * 0.47, transform: `translate(-50%,-50%) scale(${sealScale})`}}>
      <WaxSeal size={340} initials={config.couple.initials} glint={glint} />
    </div>
  </div>
);

export const CardOpening: React.FC<{config: WeddingConfig}> = ({config}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const tl = timeline(config.video.durationSeconds);
  if (t > tl.doors[1] + 0.1) return null;

  const push = interpolate(t, [0, tl.doors[0]], [1.0, 1.045], {extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  const glint = interpolate(t, tl.sealGlint, [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const sealScale = 1 + 0.03 * Math.sin(interpolate(t, [tl.sealGlint[1], tl.doors[0]], [0, Math.PI], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const p = interpolate(t, tl.doors, [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const angle = p * 96;
  const doorOpacity = interpolate(p, [0.75, 1], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const shade = Math.sin((angle * Math.PI) / 180) * 0.45;
  const fade = interpolate(t, tl.fadeFromBlack, [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const door = (side: 'left' | 'right') => (
    <div style={{position: 'absolute', top: 0, height: H, width: W / 2, left: side === 'left' ? 0 : W / 2, overflow: 'hidden',
      transformOrigin: side === 'left' ? 'left center' : 'right center',
      transform: `rotateY(${side === 'left' ? -angle : angle}deg)`, opacity: doorOpacity,
      boxShadow: p > 0 ? `${side === 'left' ? 18 : -18}px 0 40px rgba(60,40,10,${0.35 * p})` : undefined}}>
      <div style={{position: 'absolute', top: 0, left: side === 'left' ? 0 : -W / 2}}>
        <CardFace config={config} glint={glint} sealScale={sealScale} />
      </div>
      {/* seam crease */}
      <div style={{position: 'absolute', top: 0, bottom: 0, width: 3, [side === 'left' ? 'right' : 'left']: 0,
        background: side === 'left' ? 'linear-gradient(90deg, rgba(0,0,0,0), rgba(110,80,30,0.25))' : 'linear-gradient(90deg, rgba(255,250,235,0.7), rgba(0,0,0,0))'}} />
      <div style={{position: 'absolute', inset: 0, background: '#3a2a10', opacity: shade}} />
    </div>
  );

  return (
    <AbsoluteFill style={{perspective: 2400, perspectiveOrigin: '50% 47%'}}>
      <AbsoluteFill style={{transform: `scale(${push})`, transformStyle: 'preserve-3d'}}>
        {door('left')}
        {door('right')}
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: 1 - p}}>
        <LightSweep progress={interpolate(t, [0.2, 1.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} strength={0.55} />
        <GoldDust count={40} seed="card" opacity={0.9} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: '#000', opacity: fade}} />
    </AbsoluteFill>
  );
};
