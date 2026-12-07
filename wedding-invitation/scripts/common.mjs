import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {selectComposition} from '@remotion/renderer';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** wedding.config.local.json (git-ignored, your real details) wins over wedding.config.json (template). */
export const loadConfig = () => {
  const local = path.join(root, 'wedding.config.local.json');
  const file = fs.existsSync(local) ? local : path.join(root, 'wedding.config.json');
  const cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
  return {cfg, file: path.relative(root, file)};
};

export const placeholders = (cfg) => {
  const out = [];
  const walk = (v, p) => {
    if (typeof v === 'string' && /\[[A-Z][A-Z ]+\]/.test(v)) out.push(`${p} = ${v}`);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${p}[${i}]`));
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => k !== '_readme' && walk(x, p ? `${p}.${k}` : k));
  };
  walk(cfg, '');
  return out;
};

/** Use a locally installed Chrome/Chromium if one is known; otherwise Remotion downloads its own. */
export const browserExecutable = () => {
  const candidates = [
    process.env.REMOTION_BROWSER,
    ...['/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell', '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'],
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) ?? null;
};

export const prepare = async () => {
  const {cfg, file} = loadConfig();
  const inputProps = {config: cfg};
  const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public')});
  const composition = await selectComposition({serveUrl, id: 'Invitation', inputProps, browserExecutable: browserExecutable()});
  return {cfg, file, inputProps, serveUrl, composition};
};
