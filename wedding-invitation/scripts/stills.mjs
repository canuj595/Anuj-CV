// Usage: npm run stills -- 0.3 2.2 6 12 17.5   → out/stills/t-<sec>.jpg
import fs from 'node:fs';
import path from 'node:path';
import {renderStill} from '@remotion/renderer';
import {browserExecutable, prepare, root} from './common.mjs';

const times = process.argv.slice(2).map(Number).filter((n) => !Number.isNaN(n));
const {inputProps, serveUrl, composition} = await prepare();
const dir = path.join(root, 'out', 'stills');
fs.mkdirSync(dir, {recursive: true});
for (const s of times.length ? times : [0.4, 2.3, 6, 12, 17.6]) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(s * composition.fps));
  const output = path.join(dir, `t-${s}.jpg`);
  await renderStill({serveUrl, composition, inputProps, frame, output, imageFormat: 'jpeg', jpegQuality: 90, browserExecutable: browserExecutable()});
  console.log(output);
}
