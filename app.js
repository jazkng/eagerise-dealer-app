const dealers=window.EXCEDIO_DEALERS||[];
const $=id=>document.getElementById(id);
const search=$('search'),state=$('state'),city=$('city'),results=$('results');
const size=9;let page=1,filtered=[];
let interest='';
let vehicle=null;
let autoArea = false;
function enquiryMessage(d) {
  return [
    'Hi ' + d.name + '! I found your store on the Excedio Malaysia website (www.excedio.com.my).',
    interest ? 'I’m interested in ' + (/^(Excedio |Clif Designs |Car Audio$)/i.test(interest) ? interest : 'Excedio ' + interest) + '.' : 'Could you recommend an Excedio upgrade for my car?',
    vehicle && 'Car: ' + vehicle.year + ' ' + vehicle.make + ' ' + vehicle.model,
    vehicle?.notes && 'Notes: ' + vehicle.notes,
    'Could you confirm compatibility, stock and the total price including installation? Thank you!'
  ].filter(Boolean).join('\n\n');
}

function restoreFilters(){const q=new URLSearchParams(location.search);search.value=q.get('q')||'';state.value=q.get('state')||'';cities();city.value=q.get('city')||'';page=Math.max(1,parseInt(q.get('page'),10)||1);interest=q.get('interest')||'';}
function saveFilters(){const u=new URL(location.href);for(const [key,value] of Object.entries({q:search.value,state:autoArea?'':state.value,city:autoArea?'':city.value,page:page>1?String(page):'',interest})){if(value)u.searchParams.set(key,value);else u.searchParams.delete(key);}try{history.replaceState(null,'',u);}catch{}}

const normalize=s=>s.toLowerCase().replace(/kuala lumpur|\bk\.?l\.?\b/g,'kl').replace(/pulau pinang|penang|pinang/g,'penang').replace(/n\.?\s?s\.?\b|negeri sembilan/g,'negeri sembilan').replace(/[^a-z0-9]+/g,' ').trim();
function options(select,values,label){select.replaceChildren(new Option(label,''),...values.map(v=>new Option(v,v)));}
options(state,[...new Set(dealers.map(d=>d.state).filter(Boolean))].sort(),'All states');
function cities(){options(city,[...new Set(dealers.filter(d=>!state.value||d.state===state.value).map(d=>d.city).filter(Boolean))].sort(),'All cities');}
cities();
function el(tag,text,className){const e=document.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;return e;}
// Render one direct link per number so visitors never need a second picker.
function contactLink(type, label, href, description) {
  const paths = {
    whatsapp: 'M4 17a9.5 9.5 0 1 1 3 3L2 22z M8 7c-3 3 6 12 9 9l.5-1.6-3-1.5-1.2 1.2a10 10 0 0 1-3.4-3.4l1.2-1.2-1.5-3z',
    call: 'M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4q0 2-3 2C10 20 4 14 3 6q0-3 2-3z',
    'map-link': 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
  };
  const link = el('a', null, type);
  link.href = href;
  link.setAttribute('aria-label', description);
  if (type !== 'call') {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[type]);
  icon.append(path);
  link.append(icon, label);
  return link;
}

// A long registered business name can pull unrelated matches from other states.
// Search for the premises and keep the directory name on the card.
function mapAddress({address, postcode, city, state}) {
  const street = address.trim()
    .replace(/^NO\.\s*(?=\d)/i, '')
    .replace(/[.,\s]+$/, '')
    .replace(/\b(?:K\.\s*L|N\.\s*S|SEL|(?:Pulau )?Pinang)$/i, state);
  const parts = [street];
  if (!street.includes(postcode)) parts.push(postcode);
  if (city && !street.toLowerCase().includes(city.toLowerCase())) parts.push(city);
  if (!parts.at(-1).toLowerCase().endsWith(state.toLowerCase())) parts.push(state);
  parts.push('Malaysia');
  return parts.join(', ');
}

function dealerActions(d) {
  const actions = el('div', null, 'dealer-actions');
  for (const number of d.mobiles || []) {
    const href = 'https://wa.me/' + number.replace(/\D/g,'') + '?text=' + encodeURIComponent(enquiryMessage(d));
    const wa = contactLink('whatsapp', 'WhatsApp', href, 'WhatsApp ' + d.name + ' at ' + number);
    const local = number.replace('+60','0').replace(/^(\d{3})(\d+)(\d{4})$/, '$1 $2 $3');
    wa.append(el('span', local));
    actions.append(wa);
  }
  if (/^\+60[3-9]\d{7,9}$/.test(d.phone)) {
    const call = contactLink('call', 'Call', 'tel:' + d.phone, 'Call ' + d.name + ' at ' + d.phone);
    call.append(el('span', d.phone.replace('+60','0')));
    actions.append(call);
  }
  if (d.postcode && d.address && d.state) {
    const query = encodeURIComponent(mapAddress(d));
    actions.append(contactLink('map-link', 'Google Maps', 'https://www.google.com/maps/search/?api=1&query=' + query, 'Find ' + d.name + ' on Google Maps'));
  }
  return actions;
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('nav').classList.contains('open')) {
    $('menu').click();
    $('menu').focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('header') && $('nav').classList.contains('open')) $('menu').click();
});

function showResults() {
  $('count').focus({preventScroll:true});
  document.querySelector('.results-bar').scrollIntoView({block:'start'});
}

function render(){const terms=normalize(search.value).split(' ').filter(Boolean);filtered=dealers.filter(d=>(!state.value||d.state===state.value)&&(!city.value||d.city===city.value)&&terms.every(t=>normalize([d.name,d.address,d.state,d.city,d.postcode].join(' ')).includes(t))).sort((a,b)=>Number(Boolean(b.postcode&&b.state&&b.city))-Number(Boolean(a.postcode&&a.state&&a.city))||a.name.localeCompare(b.name));const pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.max(1,Math.min(page,pages));results.replaceChildren();for(const d of filtered.slice((page-1)*size,page*size)){const card=el('article',null,'dealer');card.append(el('p',[d.city,d.state].filter(Boolean).join(' / ')||'Location details coming soon','location'),el('h3',d.name),el('address',d.address||'Contact the store for its address.'));const actions=dealerActions(d);card.append(actions);results.append(card);} $('count').textContent=filtered.length+' '+(filtered.length===1?'dealer':'dealers')+' found';$('empty').hidden=filtered.length>0;$('previous').disabled=page===1;$('next').disabled=page>=pages;$('page').textContent=filtered.length?'Page '+page+' of '+pages:'';document.querySelector('.pagination').hidden=pages<=1;saveFilters();$('enquiry-context').hidden=!interest;$('enquiry-label').textContent=interest?'Enquiring about: '+interest:'';}
search.addEventListener('input',()=>{page=1;render()});state.addEventListener('change',()=>{cities();page=1;render()});city.addEventListener('change',()=>{page=1;render()});$('filters').addEventListener('submit',e=>{e.preventDefault();search.blur();showResults()});function clear(){search.value='';state.value='';cities();page=1;render();} $('filters').addEventListener('reset',e=>{e.preventDefault();clear()});$('clear-empty').onclick=clear;for(const [id,n]of[['previous',-1],['next',1]])$(id).onclick=()=>{page+=n;render();showResults();};$('menu').onclick=()=>{const open=$('menu').getAttribute('aria-expanded')!=='true';$('menu').setAttribute('aria-expanded',String(open));$('nav').classList.toggle('open',open);};document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false');}));
const categories={multimedia:['Smart Multimedia','Explore multimedia options for your dashboard and your daily journey.'],vision:['360° Vision','Explore camera systems and ask your dealer about the view, fitment and installation options for your car.'],safety:['Driving Safety','Explore driving cameras and discuss recording features and installation with your dealer.'],audio:['Car Audio','Explore your in-car audio options, from listening preferences to system compatibility.']};const dialog=$('product-dialog');let activeCard=null;document.querySelectorAll('.product-card').forEach(a=>a.onclick=e=>{e.preventDefault();activeCard=a;const key=a.hash.replace('#product-','');$('product-name').textContent=categories[key][0];$('product-description').textContent=categories[key][1];dialog.showModal();});$('close-dialog').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener('close',()=>activeCard?.focus());$('product-dealer').onclick=()=>{interest=dialog.dataset.enquiry || $('product-name').textContent;page=1;render();dialog.close();};$('clear-interest').onclick=()=>{interest='';render();};window.addEventListener('popstate',()=>{restoreFilters();render();});$('year').textContent=new Date().getFullYear();restoreFilters();render();

const vehicleForm=$('vehicle-form');$('car-year').max=String(new Date().getFullYear()+1);
for(const id of ['car-make','car-model'])$(id).addEventListener('input',()=>$(id).setCustomValidity($(id).value.trim()?'':'Please enter your car details.'));
const carDialog = $('vehicle-enquiry');
$('ask-car').onclick = () => carDialog.showModal();
$('close-car').onclick = () => carDialog.close();
vehicleForm.addEventListener('submit', e => {
  e.preventDefault();
  if (!vehicleForm.reportValidity()) return;
  vehicle = {
    make: $('car-make').value.trim(), model: $('car-model').value.trim(),
    year: $('car-year').value, notes: $('car-notes').value.trim()
  };
  interest = $('car-product').value;
  page = 1;
  render();
  $('vehicle-status').textContent = vehicle.year + ' ' + vehicle.make + ' ' + vehicle.model + ' · Choose a dealer and tap WhatsApp.';
  carDialog.close();
  showResults();
});
vehicleForm.addEventListener('reset', () => {
  vehicle = null;
  interest = '';
  for (const id of ['car-make','car-model']) $(id).setCustomValidity('');
  render();
  $('vehicle-status').textContent = 'Car details cleared.';
  carDialog.close();
});
$('car-product').value=[...$('car-product').options].some(o=>o.value===interest)?interest:'';
const selectProduct=$('product-dealer').onclick;$('product-dealer').onclick=()=>{selectProduct();$('car-product').value=interest;};
const clearProduct=$('clear-interest').onclick;$('clear-interest').onclick=()=>{clearProduct();$('car-product').value='';};

// Model lineup: cards open the shared product dialog with posters and specs; "Find a dealer" then
// carries the model name (e.g. "APEX 7870") into the WhatsApp enquiry like a category does.
const lineup=window.EXCEDIO_PRODUCTS||[];
const modelName=p=>p.series+(p.code.startsWith('Model ')?' '+p.code.slice(6):' '+p.code);
function showImage(p,i){$('product-image').src='assets/products/'+p.images[i];$('product-image').alt=modelName(p)+' image '+(i+1)+' of '+p.images.length;[...$('product-thumbs').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));}
function sizeName(product, size) {
  return modelName(product) + ' · ' + size + '″';
}

function setupSizes(product) {
  const sizes = product.sizes || [];
  $('size-guide').hidden = !sizes.length;
  function select(size) {
    dialog.dataset.enquiry = size ? sizeName(product, size) : modelName(product);
    $('fit-note').textContent = size ? size + '″ selected · Check fit & price' : 'Check fit & price with a dealer';
    [...$('sizes').children].forEach((button, i) => {
      button.setAttribute('aria-pressed', String(sizes[i] === size));
    });
    showImage(product, posterIndex(product, size));
  }
  $('sizes').replaceChildren(...sizes.map((size, i) => {
    const button = el('button', size + '″');
    if (product.sizeLabels) button.append(el('small', product.sizeLabels[i]));
    button.onclick = () => select(button.getAttribute('aria-pressed') === 'true' ? null : size);
    return button;
  }));
  select(activeSize);
}

function openModel(p, card) {
  activeCard = card;
  $('product-name').textContent = modelName(p);
  $("product-tier").hidden = false;
  $('product-tier').textContent = p.tier;
  $('detail-lead').textContent = p.tagline;
  $('product-description').textContent = p.description;
 $('product-thumbs').replaceChildren(...(p.images.length>1?p.images.map((src,i)=>{const b=el('button',null,'thumb');b.type='button';b.setAttribute('aria-label','Show poster '+(i+1));const img=el('img');img.src='assets/products/'+src;img.alt='';b.append(img);b.onclick=()=>showImage(p,i);return b;}):[]));
 setupSizes(p);$('product-media').hidden=false;
 $('product-specs').replaceChildren(...p.specs.flatMap(([k,v])=>[el('dt',k),el('dd',v)]));$('product-specs').hidden=false;
 dialog.showModal();
 dialog.querySelector('.detail-body').scrollTop = 0;
}
function modelCard(p){const card=el('button',null,'model-card');card.type='button';const photo=el('div',null,'model-photo');const img=el('img');img.src='assets/products/'+p.images[posterIndex(p, activeSize)];img.alt=modelName(p);img.loading='lazy';img.decoding='async';img.width=1000;img.height=1000;photo.append(img);card.append(photo,el('p',p.tier,'model-tier'),el('h4',p.series,'model-series'),el('p',p.code,'model-code'),el('p',p.tagline,'model-tagline'));if (p.sizes) {
    const sizes = el('div', null, 'card-sizes');
    sizes.append(...p.sizes.map(size => el('span', size + '″', size === activeSize ? 'matched' : '')));
    card.querySelector('.model-tagline').before(sizes);
  }
  card.onclick=()=>openModel(p,card);
  return card;}
// Categories double as filters. Categories without listings
// show an "ask a dealer" card instead of an empty grid.
const categoryNames=Object.values(categories).map(c=>c[0]);let activeCategory='';
function soonCard(name){const card=el('div',null,'model-card soon');card.append(el('p','Coming soon','model-tier'),el('h4',name,'model-series'),el('p',categories[Object.keys(categories).find(k=>categories[k][0]===name)][1],'model-tagline'));const ask=el('button','Ask a dealer ↗','button lime');ask.type='button';ask.onclick=()=>{interest=name;page=1;render();$('car-product').value=name;$('dealers').scrollIntoView({block:'start'});};card.append(ask);return card;}
let activeSize = null;
const screenSizes = [...new Set(lineup.flatMap(p => p.sizes || []))].sort((a,b) => a-b);

function posterIndex(product, size) {
  if (!size || product.images.length === 1) return 0;
  const suffix = '-' + String(size).replace('.', '-') + '.webp';
  return Math.max(0, product.images.findIndex(src => src.endsWith(suffix)));
}

function addFilter(group, label, count, onSelect) {
  const button = el('button', label, 'chip');
  button.type = 'button';
  button.setAttribute('aria-controls', 'lineup-grid');
  if (count) button.append(el('span', String(count), 'chip-count'));
  button.onclick = () => { onSelect(); renderLineup(); };
  group.append(button);
  return button;
}

const categoryButtons = ['', ...categoryNames].map(name => {
  const items = lineup.filter(p => !name || p.category === name);
  return addFilter($('category-filter'), name || 'All', items.length, () => {
    activeCategory = name;
    if (!name || !items.some(p => p.sizes?.includes(activeSize))) activeSize = null;
  });
});
const sizeButtons = [null, ...screenSizes].map(size =>
  addFilter($('size-filter'), size ? size + '″' : 'All sizes', 0, () => {
    activeSize = activeSize === size ? null : size;
    // A screen choice from a non-screen category should still return products.
    if (activeSize && !lineup.some(p => p.category === activeCategory && p.sizes?.includes(activeSize))) {
      activeCategory = '';
    }
  })
);

function renderLineup() {
  const shown = lineup.filter(p => (!activeCategory || p.category === activeCategory)
    && (!activeSize || p.sizes?.includes(activeSize)));
  $('lineup-grid').replaceChildren(...(shown.length ? shown.map(modelCard) : [soonCard(activeCategory)]));
  categoryButtons.forEach((b,i) => b.setAttribute('aria-pressed', String(activeCategory === (categoryNames[i-1] || ''))));
  sizeButtons.forEach((b,i) => b.setAttribute('aria-pressed', String(activeSize === (screenSizes[i-1] || null))));
  $('match-count').textContent = shown.length + (shown.length === 1 ? ' product' : ' products');
}
renderLineup();
$('model-options').replaceChildren(...lineup.flatMap(p => [
  new Option(modelName(p),modelName(p)),
  ...(p.sizes || []).map(size => new Option(sizeName(p,size), sizeName(p,size)))
]));
$('car-product').value=[...$('car-product').options].some(o=>o.value===interest)?interest:'';
// 👑 Category cards reuse this dialog without posters/specs, so reset model-only parts on every close.
dialog.addEventListener('close',()=>{$('product-media').hidden=true;$('product-specs').hidden=true;$('product-tier').hidden=true;$('product-image').removeAttribute('src');});

// Manual carousel keeps the selected model in view.
const carousel = $('hero-slides');
const slides = [...carousel.querySelectorAll('.slide')];
let current = 0;
carousel.querySelectorAll('button').forEach((button, index) => {
  button.onclick = () => {
    current = (current + (index ? 1 : -1) + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.hidden = i !== current);
    carousel.querySelector('output').textContent = String(current + 1).padStart(2, '0');
    carousel.querySelector('.track').style.setProperty('--position', current);
  };
});

const links = [...$('nav').querySelectorAll('a')];
const sections = links.map(link => document.querySelector(link.hash));
function highlightSection() {
  const active = sections.filter(section => section.getBoundingClientRect().top <= 120).at(-1);
  links.forEach(link => {
    if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', highlightSection, {passive:true});
highlightSection();

// One view per page load. Filter changes use replaceState and aren't new visits.
function initInsights() {
  if (location.protocol !== 'https:' || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  window.vaq = window.vaq || [];
  window.va = window.va || ((...args) => window.vaq.push(args));
  window.va('beforeSend', event => ({ ...event, url: location.origin + '/' }));
  window.va('pageview', { route: '/', path: '/' });
  const script = document.createElement('script');
  script.src = '/_vercel/insights/script.js';
  script.dataset.disableAutoTrack = '1';
  script.referrerPolicy = 'no-referrer';
  script.onerror = () => { window.vaq.length = 0; window.va = () => {}; };
  document.head.append(script);

  results.addEventListener('click', event => {
    const link = event.target.closest('.dealer-actions a');
    if (!link) return;
    const card = link.closest('.dealer');
    const action = link.matches('.whatsapp') ? 'WhatsApp' : link.matches('.map-link') ? 'Maps' : 'Call';
    window.va('event', {
      name: 'Dealer Click',
      data: { dealer: card.querySelector('h3').textContent, region: card.querySelector('.location').textContent, action }
    });
  });
}
initInsights();

// Approximate town centres, never dealer coordinates. Match only towns in this directory.
const townCentres = {
  'Batu Pahat':[1.85,102.93],'Johor Bahru':[1.46,103.76],Kluang:[2.03,103.32],
  Labis:[2.39,103.02],Ledang:[2.26,102.55],Muar:[2.05,102.57],
  'Parit Raja':[1.87,103.11],'Pasir Gudang':[1.47,103.90],Segamat:[2.51,102.82],
  Skudai:[1.54,103.66],'Ulu Tiram':[1.60,103.82],
  'Alor Setar':[6.12,100.37],Karangan:[5.40,100.67],Kulim:[5.37,100.56],
  'Kuala Lumpur':[3.15,101.70],Bemban:[2.25,102.38],Cheng:[2.27,102.21],
  'Durian Tunggal':[2.31,102.28],Jasin:[2.31,102.43],Melaka:[2.19,102.25],
  'Sungai Udang':[2.27,102.14],Gemas:[2.58,102.61],Gemenchen:[2.53,102.40],
  Mantin:[2.82,101.89],Rembau:[2.59,102.09],Seremban:[2.73,101.94],
  Ipoh:[4.60,101.09],Lumut:[4.23,100.63],Menglembu:[4.56,101.05],
  'Seri Manjung':[4.20,100.67],'Bayan Baru':[5.33,100.29],'Bayan Lepas':[5.30,100.26],
  'Bukit Mertajam':[5.36,100.46],Butterworth:[5.40,100.37],Georgetown:[5.42,100.33],
  'Sg Jawi':[5.20,100.50],'Sungai Bakap':[5.22,100.50],Sibu:[2.29,111.83],
  Ampang:[3.15,101.76],'Bandar Baru Bangi':[2.96,101.75],'Bandar Puncak Alam':[3.23,101.42],
  Banting:[2.81,101.50],'Batang Kali':[3.46,101.66],'Batu Caves':[3.24,101.68],
  Cheras:[3.05,101.77],'Hulu Langat':[3.11,101.81],Jenjarom:[2.88,101.50],
  Kajang:[2.99,101.79],Klang:[3.04,101.45],'Kuala Selangor':[3.34,101.25],
  'Pelabuhan Klang':[3.00,101.39],'Petaling Jaya':[3.11,101.61],Puchong:[3.03,101.62],
  Rawang:[3.32,101.58],Salak:[2.80,101.74],Sepang:[2.69,101.75],
  'Seri Kembangan':[3.03,101.71],'Shah Alam':[3.07,101.52],'Sungai Besar':[3.67,100.99],
  'Sungai Buloh':[3.21,101.57],'Telok Panglima Garang':[2.91,101.46]
};

function nearbyTown({latitude, longitude, accuracy}) {
  if (accuracy > 25000) return null;
  let nearest = null, limit = 25;
  for (const dealer of dealers) {
    const point = townCentres[dealer.city];
    if (!point) continue;
    const km = 111.2 * Math.hypot(point[0]-latitude,
      (point[1]-longitude) * Math.cos(latitude * Math.PI / 180));
    if (km < limit) {
      nearest = dealer;
      limit = km;
    }
  }
  return nearest;
}

const areaStatus = $('area-status');
const locate = $('locate');
let requestId = 0;
function stopLocating() {
  requestId++;
  locate.disabled = false;
  areaStatus.textContent = '';
}
function manualArea() {
  stopLocating();
  autoArea = false;
}
search.addEventListener('input', () => {
  stopLocating();
  if (autoArea) {
    autoArea = false;
    state.value = '';
    cities();
  }
}, true);
for (const select of [state,city]) select.addEventListener('change', manualArea, true);
$('filters').addEventListener('reset', manualArea, true);
$('clear-empty').addEventListener('click', manualArea, true);
window.addEventListener('popstate', manualArea, true);
for (const id of ['previous','next']) $(id).addEventListener('click', stopLocating, true);

function locateDealers(manual = false) {
  const id = ++requestId;
  locate.disabled = true;
  areaStatus.textContent = 'Finding a nearby dealer area on this device…';
  function finish(message) {
    if (id !== requestId) return;
    locate.disabled = false;
    areaStatus.textContent = message;
  }
  if (!navigator.geolocation) return finish('Location unavailable. Search by town or postcode.');
  navigator.geolocation.getCurrentPosition(({coords}) => {
    if (id !== requestId) return;
    const area = nearbyTown(coords);
    if (!area) return finish('No reliable area match. Search by town or postcode.');
    autoArea = true;
    search.value = '';
    state.value = area.state;
    cities();
    city.value = area.city;
    page = 1;
    render();
    if (manual) $('filters').scrollIntoView({block:'start'});
    finish('Showing dealers around ' + area.city + ' based on your approximate location. Clear filters to see all.');
  }, error => finish(error.code === 1
    ? 'Location is off. Search manually or allow location in your browser and try again.'
    : 'Location unavailable. Try again or search by town or postcode.'),
  {timeout:10000, maximumAge:0, enableHighAccuracy:false});
}
locate.onclick = () => locateDealers(true);
if (!search.value && !state.value && !city.value && page === 1) locateDealers();
