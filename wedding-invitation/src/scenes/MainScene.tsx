import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {WeddingConfig} from '../config';
import {H, W} from '../theme';
import {FloralCorner} from '../components/Botanicals';
import {ArchPanel, FloorPetals, GoldDust, JasmineStrand, Lantern, Urli, Wall} from '../components/Decor';
import {Couple} from '../components/Couple';
import {Details} from '../components/Details';
import {timeline} from '../timeline';

const FLOOR_Y = 1650;
const STRANDS: [number, number, number][] = [
  [18, 640, 0.1], [58, 820, 1.3], [100, 560, 2.2], [145, 700, 0.7], [192, 480, 1.9], [238, 600, 2.8], [284, 420, 0.4], [330, 360, 1.6], [372, 300, 2.5],
];

export const MainScene: React.FC<{config: WeddingConfig}> = ({config}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const tl = timeline(config.video.durationSeconds);

  // Camera: settle from a close framing as the doors open, then a slow push during the closing.
  const settle = interpolate(t, tl.camera, [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const closePush = interpolate(t, [tl.glow[0], config.video.durationSeconds], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.sin)});
  const scale = 1.12 - 0.12 * settle + 0.025 * closePush;
  // Parallax: layers drift by different amounts as the camera settles.
  const par = (depth: number) => `translate(${(1 - settle) * 30 * depth}px, ${(1 - settle) * 20 * depth}px)`;

  return (
    <AbsoluteFill style={{overflow: 'hidden', background: '#EADBBE'}}>
      <AbsoluteFill style={{transform: `scale(${scale})`, transformOrigin: '50% 45%'}}>
        <AbsoluteFill style={{transform: par(0.3)}}>
          <Wall floorY={FLOOR_Y} />
          <ArchPanel L={405} R={1205} S={470} A={70} bottom={FLOOR_Y} />
        </AbsoluteFill>

        {/* right side greenery + brass */}
        <AbsoluteFill style={{transform: par(0.6)}}>
          <FloralCorner corner="br" x={W + 60} y={1640} scale={0.48} seed="sideR" />
          <Urli x={890} y={1505} w={230} />
          <FloorPetals floorY={FLOOR_Y} />
        </AbsoluteFill>

        <Details config={config} start={tl.detailsIn} step={tl.detailsStep} centerX={792} top={145} width={560} />

        {/* hanging jasmine, lanterns, top garland */}
        <AbsoluteFill style={{transform: par(0.9)}}>
          {STRANDS.map(([x, len, ph]) => <JasmineStrand key={x} x={x} length={len} phase={ph} />)}
          <Lantern x={175} chain={170} size={95} phase={0.4} />
          <Lantern x={92} chain={330} size={82} phase={1.7} />
          <FloralCorner corner="tl" x={-40} y={-50} scale={0.85} seed="garland" />
        </AbsoluteFill>

        <AbsoluteFill style={{transform: par(1.2)}}>
          <Couple config={config} enter={tl.coupleIn as [number, number]} />
        </AbsoluteFill>

        {/* foreground flowers, bottom-left */}
        <AbsoluteFill style={{transform: par(1.8)}}>
          <FloralCorner corner="bl" x={-30} y={H + 30} scale={0.95} seed="front" />
        </AbsoluteFill>
      </AbsoluteFill>
      <GoldDust count={55} seed="main" opacity={0.85} />
      {/* soft vignette */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(70,45,10,0.22) 100%)'}} />
    </AbsoluteFill>
  );
};
