import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });
for (const file of ['index.html', 'style.css', 'app.js', 'dealers.js', 'products.js', 'assets']) {
  cpSync(file, `dist/${file}`, { recursive: true });
}
console.log('Built Excedio static site in dist/');

// Use the same catalogue for share metadata, static fallback and the interactive product view.
globalThis.window = {};
await import('../products.js');
const template = readFileSync('index.html','utf8');
const escapeHTML = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for (const product of window.EXCEDIO_PRODUCTS) {
  const file = product.id + '.html';
  const name = escapeHTML(product.series + ' ' + product.code.replace(/^Model /,''));
  const title = name + ' | EXCEDIO Malaysia';
  const description = escapeHTML(product.tagline + ' ' + product.description);
  const url = 'https://www.excedio.com.my/' + file;
  const image = 'https://www.excedio.com.my/assets/catalogue/' + product.id + '.webp';
  const html = template
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>
<meta property="og:title" content="${title}"><meta property="og:url" content="${url}">
<meta property="og:description" content="${description}"><meta property="og:image" content="${image}">`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${description}">`)
    .replace('rel="canonical" href="https://www.excedio.com.my/"', `rel="canonical" href="${url}"`)
    .replace('<body>', `<body data-model="${product.id}"><noscript><article class="section">
<h1>${name}</h1><p>${description}</p><a href="assets/products/${product.images[0]}">View poster</a>
</article></noscript>`);
  writeFileSync('dist/' + file, html);
}
