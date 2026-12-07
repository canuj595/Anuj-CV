import React from 'react';
import {getStaticFiles, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {WeddingConfig} from '../config';
import {C, F, H} from '../theme';

const exists = (p: string) => !!p && getStaticFiles().some((f) => f.name === p.replace(/^\/+/, ''));

/**
 * The couple layer.
 *  - media.coupleVideo (transparent .webm, e.g. from an AI image-to-video tool + scripts/matte_video.py)
 *    is used when present: this is where real character motion comes from.
 *  - otherwise media.couplePhoto (transparent PNG from scripts/cutout.py) is shown as a still.
 */
export const Couple: React.FC<{config: WeddingConfig; enter: [number, number]}> = ({config, enter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const {coupleHeight: h, coupleLeft: left, coupleBottomOverflow: over} = config.layout;
  const top = H + over - h;
  const p = interpolate(t, enter, [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const box: React.CSSProperties = {position: 'absolute', left, top: top + (1 - p) * 40, height: h, opacity: p, filter: `blur(${(1 - p) * 6}px)`};
  const grade = 'saturate(0.88) sepia(0.2) brightness(0.99) contrast(0.96)';

  if (exists(config.media.coupleVideo)) {
    return (
      <Sequence from={Math.round(config.media.coupleVideoStartSeconds * fps)} layout="none">
        <div style={box}>
          <OffthreadVideo src={staticFile(config.media.coupleVideo)} transparent muted style={{height: h, filter: grade}} />
        </div>
      </Sequence>
    );
  }
  if (exists(config.media.couplePhoto)) {
    const src = staticFile(config.media.couplePhoto);
    const mask: React.CSSProperties = {WebkitMaskImage: `url(${src})`, WebkitMaskSize: '100% 100%', maskImage: `url(${src})`, maskSize: '100% 100%'};
    return (
      <div style={box}>
        <Img src={src} style={{height: h, display: 'block', filter: `${grade} drop-shadow(-8px 10px 18px rgba(80,55,20,0.25))`}} />
        {/* warm key light from the lanterns / upper right, clipped to the figures */}
        <div style={{position: 'absolute', inset: 0, ...mask, mixBlendMode: 'soft-light',
          background: `radial-gradient(ellipse at ${70 + Math.sin(t * 0.4) * 4}% 18%, rgba(255,226,160,0.75), rgba(255,226,160,0) 60%)`}} />
      </div>
    );
  }
  // Nothing supplied yet: an elegant empty frame so the layout can still be previewed.
  return (
    <div style={{...box, width: h * 0.7, border: `2px dashed ${C.gold}`, borderRadius: 24, display: 'flex', alignItems: 'center',
      justifyContent: 'center', textAlign: 'center', color: C.inkSoft, fontFamily: F.serif, fontSize: 38, padding: 40, boxSizing: 'border-box'}}>
      Couple photo or video goes here
      <br />(see README)
    </div>
  );
};
