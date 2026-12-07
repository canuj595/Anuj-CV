import {Composition} from 'remotion';
import {Invitation} from './Invitation';
import {defaultConfig, WeddingConfig} from './config';
import {H, W} from './theme';
import './fonts';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Invitation"
    component={Invitation}
    width={W}
    height={H}
    fps={defaultConfig.video.fps}
    durationInFrames={Math.round(defaultConfig.video.durationSeconds * defaultConfig.video.fps)}
    defaultProps={{config: defaultConfig as WeddingConfig}}
    calculateMetadata={({props}) => ({
      fps: props.config.video.fps,
      durationInFrames: Math.round(props.config.video.durationSeconds * props.config.video.fps),
    })}
  />
);
