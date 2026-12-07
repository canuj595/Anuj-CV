import React from 'react';
import {AbsoluteFill, Audio, getStaticFiles, interpolate, staticFile, useVideoConfig} from 'remotion';
import {WeddingConfig} from './config';
import {CardOpening} from './scenes/CardOpening';
import {Closing} from './scenes/Closing';
import {MainScene} from './scenes/MainScene';

const Music: React.FC<{config: WeddingConfig}> = ({config}) => {
  const {fps, durationInFrames} = useVideoConfig();
  const file = config.media.music;
  if (!file || !getStaticFiles().some((f) => f.name === file)) return null;
  return (
    <Audio
      src={staticFile(file)}
      startFrom={Math.round(config.media.musicStartSeconds * fps)}
      volume={(f) =>
        config.media.musicVolume *
        interpolate(f, [0, fps, durationInFrames - 1.8 * fps, durationInFrames - 1], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      }
    />
  );
};

export const Invitation: React.FC<{config: WeddingConfig}> = ({config}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <MainScene config={config} />
    <Closing config={config} />
    <CardOpening config={config} />
    <Music config={config} />
  </AbsoluteFill>
);
