// Builds the GitHub Pages folder _site/: index.html, its icon, share card and CV, and only the files the page loads
// (followed through <link>/<script> tags, CSS url() and @import, and JS import statements, transitively).
// Run after `npm run build:css`. Usage: node scripts/build-site.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const out = path.join(root, '_site');
const seen = new Set();
const queue = ['index.html', 'favicon.svg', 'share.jpg', 'documents/jorge-escudero-cv.pdf'];

const local = (ref) => ref && !/^(?:[a-z]+:|\/\/|#|data:)/i.test(ref);
const clean = (ref) => ref.split(/[?#]/)[0];

function refsOf(file, text) {
  const ext = path.extname(file);
  const refs = [];
  if (ext === '.html') {
    for (const m of text.matchAll(/<(?:link|script|img|source)\b[^>]*?\b(?:href|src)="([^"]+)"/gi)) refs.push(m[1]);
    for (const m of text.matchAll(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/gi)) refs.push(m[1]);
  }
  if (ext === '.css' || ext === '.html') {
    for (const m of text.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) refs.push(m[1]);
    for (const m of text.matchAll(/@import\s+['"]([^'"]+)['"]/g)) refs.push(m[1]);
  }
  if (ext === '.js' || ext === '.mjs') {
    for (const m of text.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]/g)) refs.push(m[1]);
    for (const m of text.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)) refs.push(m[1]);
    for (const m of text.matchAll(/new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g)) refs.push(m[1]);
  }
  return refs.filter(local).map((r) => path.posix.normalize(path.posix.join(path.posix.dirname(file), clean(r))));
}

fs.rmSync(out, { recursive: true, force: true });
while (queue.length) {
  const rel = queue.shift();
  if (seen.has(rel)) continue;
  seen.add(rel);
  const src = path.join(root, rel);
  if (!fs.existsSync(src) || fs.statSync(src).isDirectory()) { console.warn('missing:', rel); continue; }
  const dest = path.join(out, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  if (/\.(html|css|js|mjs)$/.test(rel)) queue.push(...refsOf(rel, fs.readFileSync(src, 'utf8')));
}
fs.writeFileSync(path.join(out, '.nojekyll'), '');
const bytes = [...seen].reduce((n, r) => n + (fs.existsSync(path.join(root, r)) ? fs.statSync(path.join(root, r)).size : 0), 0);
console.log(`_site: ${seen.size} files, ${(bytes / 1024).toFixed(0)} KB`);
