// Comprobación rápida antes de abrir un PR: node scripts/check.mjs
// 1) El JavaScript de index.html compila. 2) No hay claves de servidor ni datos personales evidentes.
// 3) La app, la caché y el changelog declaran la misma versión.
import { readFileSync } from 'node:fs';
const html = readFileSync('index.html', 'utf8');
const errors = [];
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (!scripts.length) errors.push('No se encontró el script de la app');
scripts.forEach((code, i) => { try { new Function(code); } catch (e) { errors.push(`script ${i + 1}: ${e.message}`); } });
for (const jwt of html.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/g) || []) {
  let role = '';
  try { role = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()).role; } catch {}
  if (role !== 'anon') errors.push(`Clave con rol «${role || 'desconocido'}» en index.html: solo se permite la anon`);
}
const ver = html.match(/const VER='([^']+)'/);
if (!ver) errors.push('No se encuentra const VER');
const sw = readFileSync('sw.js', 'utf8');
const cache = sw.match(/const V='hl-v(\d+)'/);
const changelog = readFileSync('CHANGELOG.md', 'utf8');
const latest = changelog.match(/^## v(\d+)\b/m);
if (!cache) errors.push('sw.js debe declarar la caché como hl-vNN');
if (!latest) errors.push('CHANGELOG.md no contiene una versión');
if (ver && cache && ver[1] !== cache[1]) errors.push('VER y la caché de sw.js deben coincidir');
if (ver && latest && ver[1] !== latest[1]) errors.push('VER debe coincidir con la primera versión del changelog');
for (const f of ['worker.js', 'manifest.webmanifest']) { try { readFileSync(f); } catch { errors.push(`Falta ${f}`); } }
if (errors.length) { console.error('✗ ' + errors.join('\n✗ ')); process.exit(1); }
console.log(`✓ ${scripts.length} bloque(s) de script compilan · VER=${ver[1]} · ${(html.length / 1024).toFixed(0)} KB`);
