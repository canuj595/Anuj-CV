// Usage: npm run render              → out/invitation.mp4 (refuses if placeholders remain)
//        npm run render -- --draft   → out/draft.mp4 (placeholders allowed)
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {renderMedia} from '@remotion/renderer';
import {browserExecutable, loadConfig, placeholders, prepare, root} from './common.mjs';

const draft = process.argv.includes('--draft');
const {cfg, file} = loadConfig();
const missing = placeholders(cfg);
console.log(`Using ${file}`);
if (missing.length && !draft) {
  console.error('\nThese details are still placeholders. Fill them in (or use --draft):\n  ' + missing.join('\n  '));
  process.exit(1);
}

const {inputProps, serveUrl, composition} = await prepare();
fs.mkdirSync(path.join(root, 'out'), {recursive: true});
const raw = path.join(root, 'out', draft ? 'draft.raw.mp4' : 'invitation.raw.mp4');
const final = path.join(root, 'out', draft ? 'draft.mp4' : 'invitation.mp4');
let last = -1;
await renderMedia({
  serveUrl, composition, inputProps, codec: 'h264', outputLocation: raw,
  crf: 10, pixelFormat: 'yuv420p', x264Preset: 'slow', jpegQuality: 95, imageFormat: 'jpeg',
  audioCodec: 'aac', audioBitrate: '192k', browserExecutable: browserExecutable(),
  concurrency: Math.max(1, Math.min(8, (await import('node:os')).cpus().length)),
  onProgress: ({progress}) => {
    const p = Math.floor(progress * 20);
    if (p !== last) { last = p; process.stdout.write(`\rRendering ${Math.round(progress * 100)}%   `); }
  },
});
// Final delivery encode: standard (TV) range yuv420p H.264 High, index at the front so it
// starts instantly on WhatsApp/Instagram. Falls back to the raw render if ffmpeg is missing.
try {
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', raw,
    '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
    '-profile:v', 'high', '-level', '4.2', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'copy', '-movflags', '+faststart', final]);
  fs.rmSync(raw);
} catch {
  fs.renameSync(raw, final);
}
console.log(`\nDone → ${path.relative(root, final)}`);
