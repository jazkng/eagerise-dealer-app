import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import translations from '../assets/languages.js';

globalThis.window = {};
await import('../products.js');
const products = window.EXCEDIO_PRODUCTS;
const origin = 'https://www.excedio.com.my';
const locales = [
  {code:'en', lang:'en', region:'en-MY', path:'/'},
  {code:'zh', lang:'zh-Hans', region:'zh-Hans-MY', path:'/zh/', column:0},
  {code:'ms', lang:'ms', region:'ms-MY', path:'/ms/', column:1}
];
const template = readFileSync('index.html','utf8');
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const json = value => JSON.stringify(value).replaceAll('<','\\u003c');
const write = (path, value) => writeFileSync('dist/' + path, value);
const page = (locale, product) => locale.path + (product ? product.id + '.html' : '');
const url = (locale, product) => origin + page(locale,product);
const translate = (key, locale) => translations[key]?.[locale.column] ?? key;
const name = (p, locale) => p.series + ' ' + translate(p.code.replace(/^Model /,''),locale);
const brand = { '@type':'Organization', '@id':origin + '/#organization', name:'Excedio', url:origin + '/',
  logo:origin + '/assets/logo.png', areaServed:'MY' };
const site = { '@type':'WebSite', '@id':origin + '/#website', name:'Excedio Malaysia', url:origin + '/',
  publisher:{'@id':brand['@id']}, inLanguage:locales.map(l => l.region) };

function metadata(locale, product) {
  const t = key => translate(key,locale);
  const canonical = url(locale,product);
  const title = product
    ? name(product,locale) + (product.code.startsWith('Model ') ? ' ' + t('Android Car Player') : '') + ' | Excedio Malaysia'
    : t('Android Car Players & 360° Cameras | Excedio Malaysia');
  const description = product
    ? t(product.tagline) + ' ' + t('Ask a dealer in Malaysia about fitment and installation.')
    : t('Compare Android players, 360° cameras and car audio. Ask a Malaysian dealer about stock and installation.');
  const image = origin + (product ? '/assets/products/' + product.images[0] : '/assets/hero/cockpit.webp');
  const webPage = { '@type':'WebPage', url:canonical, name:title, description, inLanguage:locale.region,
    isPartOf:{'@id':site['@id']} };
  const graph = [brand, site, webPage];
  if (product) {
    const label = name(product,locale);
    graph.push({'@type':'BreadcrumbList', itemListElement:[
      { '@type':'ListItem',position:1,name:t('Home'),item:url(locale) },
      { '@type':'ListItem',position:2,name:label,item:canonical }
    ]});
    // The range and audio posters cover multiple products. Do not advertise a single SKU or invent offers.
    const range = ['excedio-range','clif-audio'].includes(product.id);
    if (range) webPage['@type'] = 'CollectionPage';
    else {
      webPage.mainEntity = {'@id': canonical + '#product'};
      graph.push({'@type':'Product','@id':webPage.mainEntity['@id'], name:label, url:canonical,
        description:t(product.tagline) + ' ' + t(product.description),
        image:product.images.map(file => origin + '/assets/products/' + file),
        brand:{'@type':'Brand',name:'Excedio'}});
    }
  } else {
    webPage.mainEntity = {'@type':'ItemList',itemListElement:products.map((p,i) => ({
      '@type':'ListItem',position:i+1,url:url(locale,p),name:name(p,locale)
    }))};
  }
  return {title,description,image,canonical,schema:{'@context':'https://schema.org','@graph':graph}};
}

function head(locale, product, meta) {
  const alternatives = locales.map(l => [l.region,url(l,product)]);
  alternatives.push(['x-default',url(locales[0],product)]);
  return `<title>${escape(meta.title)}</title>
<meta name="description" content="${escape(meta.description)}">
<link rel="canonical" href="${meta.canonical}">
${alternatives.map(([lang,href]) => `<link rel="alternate" hreflang="${lang}" href="${href}">`).join('\n')}
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(meta.title)}">
<meta property="og:description" content="${escape(meta.description)}">
<meta property="og:image" content="${meta.image}">
<meta property="og:url" content="${meta.canonical}">
<meta property="og:locale" content="${locale.code}_MY">
<script type="application/ld+json">${json(meta.schema)}</script>`;
}

// Translate the template's text and UI attributes only. Retain English keys for live language changes.
function localize(locale) {
  const keys = {};
  function label(value, kind) {
    const key = value.trim().replaceAll('&amp;', '&');
    if (!Object.hasOwn(translations,key)) return value;
    const text = translate(key,locale);
    const id = kind + ':' + text;
    // 👑 Ambiguous reverse lookups would silently change the wrong label on the second switch.
    if (keys[id] && keys[id] !== key) throw Error('Ambiguous UI label ' + id);
    if (locale.code !== 'en') keys[id] = key;
    return value.replace(value.trim(), () => escape(text));
  }
  const body = template.slice(template.indexOf('<body>'))
    .replace(/>([^<>]+)</g, (_,text) => '>' + label(text,'text') + '<')
    .replace(/ (aria-label|alt|label|placeholder)="([^"]*)"/g, (_,attr,value) => ` ${attr}="${label(value,attr)}"`)
    .replace('id="language-code" aria-hidden="true">EN', 'id="language-code" aria-hidden="true">' + {en:'EN',zh:'中文',ms:'BM'}[locale.code])
    .replace(`<option value="${locale.code}">`, `<option value="${locale.code}" selected>`)
    .replace(/href="([\w-]+\.html)"/g, `href="${locale.path}$1"`);
  return {body,keys};
}

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const file of ['style.css','app.js','dealers.js','products.js','assets']) cpSync(file, 'dist/' + file, {recursive:true});
const homes = {};
const links = [];
for (const locale of locales) {
  const {body,keys} = localize(locale);
  const t = key => translate(key,locale);
  const cards = products.map(p => `<a class="model-card" href="${page(locale,p)}"><strong>${escape(name(p,locale))}</strong><p>${escape(t(p.tagline))}</p></a>`).join('\n');
  mkdirSync('dist' + locale.path,{recursive:true});
  for (const product of [null,...products]) {
    const meta = metadata(locale,product);
    if (!product) homes[locale.code] = meta;
    const opening = product ? `<body data-model="${product.id}"><noscript><article class="section">
<a href="${locale.path}">${escape(t('Home'))}</a>
<h1>${escape(name(product,locale))}</h1><p>${escape(t(product.tagline))} ${escape(t(product.description))}</p>
<a href="/assets/products/${product.images[0]}">${escape(t('View poster'))}</a></article></noscript>` : '<body>';
    const html = template.slice(0,template.indexOf('<body>'))
      .replace('lang="en"', `lang="${locale.lang}"`)
      .replace(/<!-- search:start -->[\s\S]*?<!-- search:end -->/, () => head(locale,product,meta))
      .replace('<script defer src="app.js">', () => `<script type="application/json" id="source-labels">${json(keys)}</script>
<script defer src="assets/search.js"></script><script defer src="app.js">`)
      + body.replace('<body>',opening).replace('id="lineup-grid" class="lineup-grid">','$&' + cards);
    write(page(locale,product).slice(1) + (product ? '' : 'index.html'),
      html.replace(/(src|href)="(assets\/|[\w-]+\.(?:css|js)")/g,'$1="/$2'));
    links.push(`  <url><loc>${meta.canonical}</loc></url>`);
  }
}
write('assets/search.js', `window.EXCEDIO_HOMES = ${json(homes)};\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${links.join('\n')}\n</urlset>\n`);
console.log(`Built ${links.length} pages and sitemap in dist/`);
