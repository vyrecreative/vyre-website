import { copyFile, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../', import.meta.url));
const output = join(source, 'dist');
const markets = ['en-au', 'en-ca', 'en-gb', 'en-ie', 'en-nz', 'en-sg'];
const pages = [
  'index.html', ...markets.map(market => market + '/index.html'),
  'blueprint/index.html', 'website-demo/before/index.html', 'website-demo/after/index.html',
];
const styles = ['studio.css', 'blueprint/book.css', 'website-demo/demo.css'];
const scripts = ['studio.js', 'market.js'];
const files = new Set([
  ...pages, ...styles, ...scripts, 'robots.txt', 'sitemap.xml', 'site.webmanifest',
  'favicon.ico', 'vyre-og.jpg', 'blueprint/book-proof.jpg', 'googledff1d52557a0eff1.html',
]);

// Resolve images and font files explicitly referenced by the public website.
for (const file of [...pages, ...styles, ...scripts]) {
  const text = await readFile(join(source, file), 'utf8');
  for (const match of text.matchAll(/\/assets\/((?:fonts\/)?[\w-]+\.(?:webp|png|jpe?g|ico|woff2))/gi)) {
    files.add('assets/' + match[1]);
  }
}
const manifest = JSON.parse(await readFile(join(source, 'site.webmanifest'), 'utf8'));
for (const icon of manifest.icons) {
  if (!/^[\w-]+\.png$/.test(icon.src)) throw new Error('Unexpected manifest icon path');
  files.add(icon.src);
}
for (const name of await readdir(join(source, 'assets/fonts'))) {
  if (/^[\w-]+-OFL\.txt$/i.test(name)) files.add('assets/fonts/' + name);
}

// Vercel serves this directory. Build, review and API source files stay outside it.
await rm(output, { recursive: true, force: true });
for (const file of files) {
  const target = join(output, file);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(join(source, file), target);
}
console.log('Prepared ' + files.size + ' public VYRE files.');
