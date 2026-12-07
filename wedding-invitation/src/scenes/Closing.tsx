import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WeddingConfig} from '../config';
import {C, F} from '../theme';
import {FallingPetals} from '../components/Decor';
import {Flourish} from '../components/Ornaments';
import {WaxSeal} from '../components/WaxSeal';
import {timeline} from '../timeline';

export const Closing: React.FC<{config: WeddingConfig}> = ({config}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const tl = timeline(config.video.durationSeconds);
  const ease = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const, easing: Easing.inOut(Easing.sin)};
  const glow = interpolate(t, tl.glow, [0, 1], ease);
  const veil = interpolate(t, tl.tagline, [0, 1], ease);
  const txt = interpolate(t, [tl.tagline[0] + 0.4, tl.tagline[1] + 0.5], [0, 1], ease);
  const out = interpolate(t, tl.fadeOut, [0, 1], ease);
  const parts = config.wording.tagline.split('•').map((s) => s.trim()).filter(Boolean);

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{mixBlendMode: 'screen', opacity: glow * 0.55,
        background: 'radial-gradient(ellipse at 35% 55%, rgba(255,214,140,0.8), rgba(255,214,140,0) 60%)'}} />
      <FallingPetals start={Math.round(tl.petals * fps)} />
      <AbsoluteFill style={{opacity: veil,
        background: `radial-gradient(ellipse at 50% 50%, ${C.ivory} 0%, rgba(251,246,236,0.98) 55%, rgba(240,228,206,0.9) 100%)`}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', opacity: txt,
        transform: `translateY(${(1 - txt) * 20}px)`}}>
        <WaxSeal size={170} initials={config.couple.initials} />
        <div style={{height: 50}} />
        {parts.length === 2 ? (
          <>
            <div style={{fontFamily: F.script, fontSize: 132, color: C.ink, lineHeight: 1.1}}>{parts[0]}</div>
            <div style={{fontFamily: F.caps, fontSize: 40, color: C.gold, margin: '6px 0 2px'}}>•</div>
            <div style={{fontFamily: F.script, fontSize: 104, color: C.ink, lineHeight: 1.1}}>{parts[1]}</div>
          </>
        ) : (
          <div style={{fontFamily: F.script, fontSize: 110, color: C.ink, textAlign: 'center', padding: '0 80px'}}>{config.wording.tagline}</div>
        )}
        <div style={{height: 40}} />
        <Flourish width={300} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: '#000', opacity: out}} />
    </AbsoluteFill>
  );
};
