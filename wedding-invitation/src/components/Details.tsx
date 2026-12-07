import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {orderedNames, WeddingConfig} from '../config';
import {C, F} from '../theme';
import {Flourish, IconCalendar, IconClock, IconPin, Lotus, ThinRule} from './Ornaments';

/** Rough Pinyon Script width estimate (em per char) to auto-size long names. */
const scriptWidth = (s: string) =>
  [...s].reduce((w, ch) => w + (/[A-Z]/.test(ch) ? 0.66 : /[a-z]/.test(ch) ? 0.42 : ch === ' ' ? 0.25 : 0.45), 0);
const fit = (s: string, max: number, maxWidth: number) => Math.min(max, maxWidth / Math.max(1, scriptWidth(s)));

export const Details: React.FC<{config: WeddingConfig; start: number; step: number; centerX: number; top: number; width: number}> = ({
  config, start, step, centerX, top, width,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  let idx = 0;
  const reveal = (extra: React.CSSProperties = {}): React.CSSProperties => {
    const s = start + idx++ * step;
    const p = interpolate(t, [s, s + 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
    return {opacity: p, transform: `translateY(${(1 - p) * 16}px)`, filter: `blur(${(1 - p) * 3}px)`, ...extra};
  };
  const [n1, n2] = orderedNames(config);
  const {wording: w, event: e, couple} = config;
  const caps: React.CSSProperties = {fontFamily: F.caps, color: C.ink, letterSpacing: '0.16em', textTransform: 'uppercase'};
  const nameSize = Math.min(fit(n1, 150, width), fit(n2, 150, width));
  const gap = (h: number) => <div style={{height: h}} />;
  const tag = w.tagline.split('•').map((s) => s.trim());

  return (
    <div style={{position: 'absolute', left: centerX - width / 2, top, width, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}}>
      <div style={reveal({...caps, fontSize: 44, letterSpacing: '0.25em', color: C.inkSoft})}>
        {w.monogramLine || `${couple.initials[0]} | ${couple.initials[1]}`}
      </div>
      {gap(14)}
      <div style={reveal()}><Lotus width={92} /></div>
      {gap(18)}
      <div style={reveal({...caps, fontSize: 25, letterSpacing: '0.13em', lineHeight: 1.6, whiteSpace: 'nowrap'})}>
        {w.headline.map((l, i) => <div key={i}>{l}</div>)}
      </div>
      {gap(10)}
      <div style={reveal({fontFamily: F.script, fontSize: nameSize, color: C.ink, lineHeight: 1.15, whiteSpace: 'nowrap'})}>{n1}</div>
      <div style={reveal({fontFamily: F.script, fontSize: nameSize * 0.78, color: C.gold, lineHeight: 0.9, marginTop: -nameSize * 0.1})}>&amp;</div>
      <div style={reveal({fontFamily: F.script, fontSize: nameSize, color: C.ink, lineHeight: 1.15, whiteSpace: 'nowrap', marginTop: -nameSize * 0.08})}>{n2}</div>
      {gap(16)}
      <div style={reveal({...caps, fontSize: 17, letterSpacing: '0.13em', color: C.inkSoft, whiteSpace: 'nowrap'})}>
        {tag.length === 2 ? (<>{tag[0]}<span style={{color: C.gold, margin: '0 0.7em'}}>♥</span>{tag[1]}</>) : w.tagline}
      </div>
      {gap(14)}
      <div style={reveal()}><ThinRule width={150} /></div>
      {gap(24)}
      <div style={reveal()}><IconCalendar size={46} /></div>
      <div style={reveal({...caps, fontSize: 31, lineHeight: 1.4, marginTop: 8})}>
        {e.dayOfWeek && <div>{e.dayOfWeek}</div>}
        <div>{e.date}</div>
      </div>
      {gap(20)}
      <div style={reveal()}><IconClock size={46} /></div>
      <div style={reveal({...caps, fontSize: 31, marginTop: 8})}>{e.time}</div>
      {gap(20)}
      <div style={reveal()}><IconPin size={46} /></div>
      <div style={reveal({...caps, fontSize: 31, marginTop: 8, lineHeight: 1.3})}>{e.venueName}</div>
      {e.address.filter(Boolean).length > 0 && (
        <div style={reveal({fontFamily: F.serif, fontWeight: 500, fontSize: 32, color: C.inkSoft, lineHeight: 1.25, marginTop: 4})}>
          {e.address.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      )}
      {gap(26)}
      <div style={reveal()}><Flourish width={200} /></div>
      {gap(10)}
      <div style={reveal({...caps, fontSize: 19, letterSpacing: '0.2em', color: C.inkSoft})}>{w.footer}</div>
    </div>
  );
};
