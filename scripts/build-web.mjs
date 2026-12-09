// Copies the web app (repository root) into www/ for the native builds.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
const files = ['index.html', 'worker.js', 'manifest.webmanifest', 'privacidad.html'];
const dirs = ['vendor', 'fonts', 'icons', 'demo'];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of files) if (existsSync(f)) cpSync(f, `www/${f}`);
for (const d of dirs) if (existsSync(d)) cpSync(d, `www/${d}`, { recursive: true });
console.log('www ready');
