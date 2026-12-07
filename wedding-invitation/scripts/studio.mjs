// Opens Remotion Studio with your local details (wedding.config.local.json) if present.
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {loadConfig, root} from './common.mjs';

const {cfg, file} = loadConfig();
fs.mkdirSync(path.join(root, 'out'), {recursive: true});
const props = path.join(root, 'out', 'studio-props.json');
fs.writeFileSync(props, JSON.stringify({config: cfg}));
console.log(`Studio using ${file}`);
spawn('npx', ['remotion', 'studio', 'src/index.ts', `--props=${props}`], {cwd: root, stdio: 'inherit'});
