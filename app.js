const language = document.getElementById('language');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Start with visible content. No animation support or a blocked observer must never hide a section.
function revealItem(item, delay = 0) {
  if (!item.animate || reducedMotion.matches) return;
  item.animate([{opacity:.45, translate:'0 8px'}, {opacity:1, translate:'0 0'}],
    {duration:280, delay, fill:'backwards', easing:'ease-out'});
}

// The language in a shared URL takes priority over a previous visit.
const homes = window.EXCEDIO_HOMES;
const sourceLabels = JSON.parse(document.getElementById('source-labels')?.textContent || '{}');
const assetPath = homes ? '/assets/' : 'assets/';
if (homes) {
  language.value = language.querySelector('option[selected]').value;
} else {
  try {
    const saved = localStorage.getItem('excedio-language');
    if (['en', 'zh', 'ms'].includes(saved)) language.value = saved;
  } catch { /* Storage can be unavailable in private browsing. */ }
}

function t(key, params = {}) {
  const locale = language.value;
  const text = locale === 'en' ? key : translations[key]?.[locale === 'zh' ? 0 : 1] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? '');
}

// Capture only original interface labels. Never translate user input or dealer records.
const labels = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  const source = node.data;
  const key = sourceLabels['text:' + source.trim()] || source.trim();
  if (Object.hasOwn(translations, key)) {
    const parent = node.parentNode;
    const slot = Array.prototype.indexOf.call(parent.childNodes, node);
    labels.push(() => {
      // 👑 Some translators replace the original text with nested font tags. Restore just
      // that label on a language change, preserving adjacent icons, links and form state.
      if (node.parentNode !== parent && parent.isConnected) {
        const current = parent.childNodes[slot];
        if (current?.nodeType === Node.TEXT_NODE || current?.nodeName === 'FONT') {
          current.replaceWith(node);
        }
      }
      node.data = source.replace(source.trim(), () => t(key));
    });
  }
}
for (const attribute of ['aria-label','alt','label','placeholder']) {
  document.querySelectorAll('[' + attribute + ']').forEach(node => {
    const value = node.getAttribute(attribute);
    const key = sourceLabels[attribute + ':' + value] || value;
    if (Object.hasOwn(translations, key)) labels.push(() => node.setAttribute(attribute, t(key)));
  });
}
function productPath(id) {
  const path = homes ? new URL(homes[language.value].canonical).pathname : '';
  return path + id + '.html';
}

// Preserve filters, the active section and unsent enquiries across the in-place transition.
function syncHome() {
  if (!homes) {
    document.title = t('EXCEDIO — Smart Technology in Motion');
    return;
  }
  const meta = homes[language.value];
  const path = new URL(meta.canonical).pathname;
  history.replaceState(history.state, '', path + location.search + location.hash);
  document.title = meta.title;
  document.querySelector('link[rel=canonical]').href = meta.canonical;
  document.querySelectorAll('link[hreflang]').forEach(link => {
    link.href = (homes[link.hreflang.split('-')[0]] || homes.en).canonical;
  });
  document.querySelector('meta[name=description]').content = meta.description;
  const fields = {title:meta.title,description:meta.description,url:meta.canonical,image:meta.image,locale:language.value + '_MY'};
  for (const [key,value] of Object.entries(fields)) {
    document.querySelector('meta[property="og:' + key + '"]').content = value;
  }
  document.querySelector('script[type="application/ld+json"]').textContent = JSON.stringify(meta.schema);
}

function localizePage() {
  // The switcher's native names must survive translation of the surrounding document.
  const names = {en:'EN', zh:'中文', ms:'BM'};
  for (const option of language.options) {
    if (option.text !== names[option.value]) option.text = names[option.value];
  }
  document.getElementById('language-code').textContent = names[language.value];
  document.documentElement.lang = language.value === 'zh' ? 'zh-Hans' : language.value;
  for (const link of document.querySelectorAll('a[data-model]')) link.href = productPath(link.dataset.model);
  labels.forEach(update => update());
}
localizePage();

const dealers=window.EXCEDIO_DEALERS||[];
const $=id=>document.getElementById(id);
const search=$('search'),state=$('state'),city=$('city'),results=$('results');
const size=9;let page=1,filtered=[];
let interest='';
let vehicle=null;
let distances = null;
// Only fixed event names and catalogue IDs can be reported. Never send form values.
function track(name, product) {
  window.va?.('event', {name, data:{model:product?.id || 'general'}});
}
function priorityLabel() {
  return vehicle?.goal ? [...$('goal').options].find(option => option.value === vehicle.goal)?.text || '' : '';
}
function enquiryMessage(d) {
  return [
    t('Hi {name}! I found your store on the Excedio Malaysia website (www.excedio.com.my).', {name:d.name}),
    interest ? t('I’m interested in') + ' ' + (/^(Excedio |Clif Designs |Car Audio$)/i.test(interest) ? '' : 'Excedio ') + displayInterest(interest) : t('Could you recommend an Excedio upgrade for my car?'),
    vehicle && t('Car') + ': ' + vehicle.year + ' ' + vehicle.make + ' ' + vehicle.model,
    vehicle?.goal && t('Upgrade priority') + ': ' + priorityLabel(),
    vehicle?.notes && t('Notes') + ': ' + vehicle.notes,
    t('Could you confirm compatibility, stock and the total price including installation? Thank you!')
  ].filter(Boolean).join('\n\n');
}

// Hash navigation changes sections, not the enquiry or locally detected area.
let savedSearch = location.search;
function restoreFilters() {
  const q = new URLSearchParams(location.search);
  search.value = q.get('q') || '';
  state.value = q.get('state') || '';
  cities();
  city.value = q.get('city') || '';
  page = Math.max(1, parseInt(q.get('page'),10) || 1);
  interest = q.get('interest') || '';
}
function saveFilters() {
  const u = new URL(location.href);
  const filters = {
    q:search.value, state:state.value, city:city.value,
    page:page > 1 ? String(page) : '', interest
  };
  for (const [key,value] of Object.entries(filters)) {
    if (value) u.searchParams.set(key,value);
    else u.searchParams.delete(key);
  }
  try {
    if (u.search !== location.search) history.replaceState(null,'',u);
    savedSearch = location.search;
  } catch {}
}

const normalize=s=>s.toLowerCase().replace(/kuala lumpur|\bk\.?l\.?\b/g,'kl').replace(/pulau pinang|penang|pinang/g,'penang').replace(/n\.?\s?s\.?\b|negeri sembilan/g,'negeri sembilan').replace(/[^a-z0-9]+/g,' ').trim();
function options(select,values,label){select.replaceChildren(new Option(t(label),''),...values.map(v=>new Option(v,v)));}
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
  link.title = label;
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
  link.append(icon);
  if (type === 'map-link') link.append(el('span', t('Maps')));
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

function dealerActions(d, forQuote) {
  const actions = el('div', null, 'dealer-actions');
  for (const number of d.mobiles || []) {
    const href = 'https://wa.me/' + number.replace(/\D/g,'') + '?text=' + encodeURIComponent(enquiryMessage(d));
    const wa = contactLink('whatsapp', 'WhatsApp', href, 'WhatsApp ' + d.name + ' · ' + number);
    const local = number.replace('+60','0').replace(/^(\d{3})(\d+)(\d{4})$/, '$1 $2 $3');
    wa.append(el('strong', forQuote ? t('Ask on WhatsApp') : 'WhatsApp'), el('span', local));
    actions.append(wa);
  }
  if (/^\+60[3-9]\d{7,9}$/.test(d.phone)) {
    const call = contactLink('call', t('Call'), 'tel:' + d.phone, t('Call') + ' ' + d.name + ' · ' + d.phone);
    const local = d.phone.replace('+60','0').replace(/^(0[3-9])(\d{3,4})(\d{4})$/, '$1 $2 $3');
    call.append(el('strong', t(forQuote ? 'Call for a quote' : 'Call')), el('span', local));
    actions.append(call);
  }
  if (!forQuote && d.postcode && d.address && d.state) {
    const query = encodeURIComponent(mapAddress(d));
    actions.append(contactLink('map-link', 'Google Maps', 'https://www.google.com/maps/search/?api=1&query=' + query, 'Google Maps · ' + d.name));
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

// Close the tablet menu when rotating into a layout with its own navigation.
matchMedia('(850px < width <= 1050px)').addEventListener('change', event => {
  if (!event.matches && $('nav').classList.contains('open')) $('menu').click();
});

function showResults() {
  $('count').focus({preventScroll:true});
  document.querySelector('.results-bar').scrollIntoView({block:'start'});
}

// Keep registered names, analytics and outbound links intact. Only soften all-caps display text.
const initials = new Set('BKK KLG YHL KRS VIP RNB TNL XRX LLL TTH HQ HKIM BBN AWF III KLC MTD OUG PSB PUJ TRP UDA GF PT DG CB RS BA'.split(' '));
function displayText(text) {
  return text.replace(/\b[A-Z]{2,}\b/g, word => {
    if (initials.has(word) || (word.length === 2 && !['NO','IN','ON','LO','SG','GR'].includes(word))) return word;
    return word[0] + word.slice(1).toLowerCase();
  })
    .replace(/\bNo\.\s*(?=\d)/g, 'No. ').replace(/,(?=\S)/g, ', ').replace(/,$/, '');
}

function dealerOrder(a, b) {
  if (distances) {
    // Missing locations follow every measurable dealer, including across page boundaries.
    const first = distances.get(a)?.km ?? Infinity;
    const second = distances.get(b)?.km ?? Infinity;
    if (first !== second) return first - second;
  }
  return Number(Boolean(b.postcode && b.state && b.city)) - Number(Boolean(a.postcode && a.state && a.city))
    || a.name.localeCompare(b.name);
}

// Only load the map service for a deliberate address lookup. Never use area centroids.
function hideMap() {
  $('map-panel').hidden = true;
  $('map-frame').replaceChildren();
  results.querySelector('.mapped')?.classList.remove('mapped');
}
$('close-map').onclick = () => {
  const trigger = results.querySelector('.mapped .view-map');
  hideMap();
  trigger?.focus();
};
function showMap(d, card) {
  hideMap();
  const query = encodeURIComponent(mapAddress(d));
  const frame = el('iframe');
  frame.title = 'Google Maps · ' + d.name;
  frame.referrerPolicy = 'no-referrer';
  frame.src = 'https://www.google.com/maps?q=' + query + '&output=embed';
  $('map-name').textContent = displayText(d.name);
  $('map-address').textContent = displayText(mapAddress(d));
  $('external-map').href = card.querySelector('.map-link').href;
  $('waze').href = 'https://waze.com/ul?q=' + query;
  $('map-frame').replaceChildren(frame);
  card.classList.add('mapped');
  $('map-panel').hidden = false;
  $('close-map').focus({preventScroll:true});
  if (!matchMedia('(min-width:1100px)').matches) $('map-panel').scrollIntoView({block:'start'});
}

function dealerCard(d, {forQuote = false} = {}) {
  const card = el('article', null, 'dealer');
  const region = [d.city,d.state].filter(Boolean);
  card.dataset.name = d.name;
  card.dataset.region = region.join(' / ') || t('Location details coming soon');
  card.append(el('h3', displayText(d.name)));
  if (distances) {
    const distance = distances.get(d);
    if (distance) {
      const {km, estimated} = distance;
      const value = estimated ? (km < 1 ? '< 1' : '≈ ' + Math.round(km)) : km.toFixed(1);
      const badge = el('span', value + ' km', 'distance');
      badge.title = t(estimated ? 'Estimated distance to the area' : 'Straight-line distance to the dealer');
      card.append(badge);
    } else {
      card.append(el('span', t('Distance unavailable'), 'no-distance'));
    }
  }
  // The address already includes the area. Expand abbreviations for display only.
  const address = displayText(d.address || '')
    .replace(/\bK\.L\.?$/i, 'Kuala Lumpur')
    .replace(/\bN\.S\.?$/i, 'Negeri Sembilan');
  const lines = [address, !region.length && t('Location details coming soon')].filter(Boolean);
  card.append(el('address', lines.join(' · ') || t('Contact the store for its address.')), dealerActions(d, forQuote));
  if (forQuote && !d.mobiles?.length) {
    card.querySelector('address').append(el('small',t('Call this dealer to ask about fit and price.')));
  }
  if (card.querySelector('.map-link')) {
    const button = el('button', t('View map'), 'view-map');
    button.setAttribute('aria-label', t('View map') + ' · ' + d.name);
    button.onclick = () => showMap(d, card);
    card.querySelector('address').append(' ', button);
  }
  return card;
}

const toggle = $('filter-toggle');
toggle.onclick = () => toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
function matchingDealers(query, selectedState = '', selectedCity = '') {
  const area = query.replace(/吉隆坡/g,'KL').replace(/八打灵再也|八打靈再也|\bpj\b/gi,'Petaling Jaya');
  const terms = normalize(area).split(' ').filter(Boolean);
  if (query.trim() && !terms.length) return [];
  return dealers.filter(d => {
    if ((selectedState && d.state !== selectedState) || (selectedCity && d.city !== selectedCity)) return false;
    const text = normalize([d.name,d.address,d.state,d.city,d.postcode].join(' '));
    // KL is a city alias. Substring matching also returns Klang and Kluang.
    return terms.every(term => term === 'kl' ? /\bkl\b/.test(text) : text.includes(term));
  }).sort(dealerOrder);
}
function render() {
  hideMap();
  const area = [city.value,state.value].filter(Boolean).join(', ');
  toggle.textContent = area ? t('Filters') + ' •' : t('Filters');
  toggle.setAttribute('aria-label', [t('Filters'),area].filter(Boolean).join(' · '));
  filtered = matchingDealers(search.value, state.value, city.value);
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  page = Math.max(1, Math.min(page, pages));
  results.replaceChildren(...filtered.slice((page-1)*size, page*size).map(d => dealerCard(d)));
  $('count').textContent=language.value==='en' && filtered.length===1 ? '1 dealer found' : t('{n} dealers found',{n:filtered.length});$('empty').hidden=filtered.length>0;$('previous').disabled=page===1;$('next').disabled=page>=pages;$('page').textContent=filtered.length?t('Page {n} of {total}',{n:page,total:pages}):'';document.querySelector('.pagination').hidden=pages<=1;saveFilters();$('enquiry-context').hidden=!interest;$('enquiry-label').textContent=interest?t('Enquiring about')+' · '+displayInterest(interest):'';}
search.addEventListener('input',()=>{page=1;render()});state.addEventListener('change',()=>{cities();page=1;render()});city.addEventListener('change',()=>{page=1;render()});$('filters').addEventListener('submit',e=>{e.preventDefault();search.blur();showResults()});function clear(){search.value='';state.value='';cities();page=1;render();} $('filters').addEventListener('reset',e=>{e.preventDefault();clear()});$('clear-empty').onclick=clear;for(const [id,n]of[['previous',-1],['next',1]])$(id).onclick=()=>{page+=n;render();showResults();};$('menu').onclick=()=>{const open=$('menu').getAttribute('aria-expanded')!=='true';$('menu').setAttribute('aria-expanded',String(open));$('nav').classList.toggle('open',open);};document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false');}));
const categories={multimedia:['Smart Multimedia','Explore multimedia options for your dashboard and your daily journey.'],vision:['360° Vision','Explore camera systems and ask your dealer about the view, fitment and installation options for your car.'],safety:['Driving Safety','Explore driving cameras and discuss recording features and installation with your dealer.'],audio:['Car Audio','Explore your in-car audio options, from listening preferences to system compatibility.']};const dialog=$('product-dialog');
let activeCard;
$('close-dialog').onclick=()=>dialog.close();
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
});
dialog.addEventListener('close', () => {
  if (!dialog.open && !comparison.open) activeCard?.focus({preventScroll:true});
});
function setInterest(value) {
  interest = value;
  page = 1;
  syncOptions();
  render();
}
$('product-dealer').onclick = () => {
  track('Price Request', lineup.find(p => p.id === dialog.dataset.product));
  setInterest(dialog.dataset.enquiry);
  dialog.close();
};
$('clear-interest').onclick = () => setInterest('');
window.addEventListener('popstate', () => {
  if (location.search === savedSearch) return;
  restoreFilters();
  syncOptions();
  render();
});
$('year').textContent = new Date().getFullYear();
restoreFilters();

const vehicleForm=$('vehicle-form');$('car-year').max=String(new Date().getFullYear()+1);
for(const id of ['car-make','car-model'])$(id).addEventListener('input',()=>$(id).setCustomValidity($(id).value.trim()?'':t('Please enter your car details.')));
const carDialog = $('vehicle-enquiry');
// One catalogue feeds the editable inputs and the touch-friendly chooser.
const catalogue = window.EXCEDIO_VEHICLES || {};
const makes = Object.keys(catalogue);
const makeField = $('car-make');
const modelField = $('car-model');
const makeButton = $('browse-makes');
const modelButton = $('browse-models');
const optionsPanel = $('vehicle-options');
const optionGrid = $('option-grid');
const makeKey = name => name.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'');
const makeIndex = new Map(makes.map(name => [makeKey(name), name]));
for (const [alias, make] of [['vw','Volkswagen'],['merc','Mercedes-Benz'],['mercedes','Mercedes-Benz'],['benz','Mercedes-Benz']]) {
  if (catalogue[make]) makeIndex.set(alias, make);
}
$('car-makes').replaceChildren(...makes.map(name => new Option(name,name)));
let previousMake;

function closeOptions() {
  optionsPanel.hidden = true;
  makeButton.setAttribute('aria-expanded','false');
  modelButton.setAttribute('aria-expanded','false');
}

function browseVehicles(trigger) {
  const wasOpen = trigger.getAttribute('aria-expanded') === 'true';
  closeOptions();
  if (wasOpen) return;
  const choosingMake = trigger === makeButton;
  const field = choosingMake ? makeField : modelField;
  const make = makeIndex.get(makeKey(makeField.value));
  const values = choosingMake ? makes : catalogue[make];
  if (!values?.length) return;
  $('option-title').textContent = choosingMake ? t('Car makes') : t('{make} models', {make});
  optionGrid.replaceChildren(...values.map(value => {
    const button = el('button',value);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(choosingMake ? value === make : value === field.value));
    button.onclick = () => {
      field.value = value;
      field.dispatchEvent(new Event('input', {bubbles:true}));
      if (choosingMake) browseVehicles(modelButton);
      else modelButton.focus();
    };
    return button;
  }));
  trigger.setAttribute('aria-expanded','true');
  optionsPanel.hidden = false;
  optionGrid.scrollTop = 0;
  optionsPanel.scrollIntoView({block:'nearest',behavior:'instant'});
  const selected = optionGrid.querySelector('[aria-pressed=true]') || optionGrid.firstElementChild;
  selected.focus({preventScroll:true});
  selected.scrollIntoView({block:'nearest',behavior:'instant'});
}

makeButton.onclick = () => browseVehicles(makeButton);
modelButton.onclick = () => browseVehicles(modelButton);
carDialog.addEventListener('cancel', event => {
  if (optionsPanel.hidden) return;
  event.preventDefault();
  const trigger = makeButton.getAttribute('aria-expanded') === 'true' ? makeButton : modelButton;
  closeOptions();
  trigger.focus();
});
vehicleForm.addEventListener('focusin', event => {
  if (!event.target.closest('#vehicle-options, #browse-makes, #browse-models')) closeOptions();
});
modelField.addEventListener('input', closeOptions);

// Suggestions are based on catalogue features, not an assertion of vehicle fit.
const goals = {
  daily:['core-t100','wide-t133'], mobile:['vision-t9'],
  wireless:['elite-7865','apex-7870'], parking:['3d-360-camera','6-way-360-camera'],
  sound:['clif-audio']
};
function suggestCars() {
  closeOptions();
  const make = makeIndex.get(makeKey(makeField.value));
  const models = catalogue[make] || [];
  // Only clear a previous catalogue choice on a confirmed make change. Keep custom trims.
  if (make && previousMake && make !== previousMake && catalogue[previousMake].includes(modelField.value)
      && !models.includes(modelField.value)) modelField.value = '';
  if (make) previousMake = make;
  makeButton.hidden = !makes.length;
  makeButton.textContent = t('Browse ({n})', {n:makes.length});
  modelButton.hidden = !models.length;
  modelButton.textContent = t('Browse ({n})', {n:models.length});
  $('car-models').replaceChildren(...models.map(name => new Option(name,name)));
}
function suggestProducts() {
  // The supplier names three makes for 12.3″ trim. A design is not a fitment guarantee.
  const make = makeIndex.get(makeKey(makeField.value));
  const trim = ['BMW','Audi','Mercedes-Benz'].includes(make) && !$('goal').value;
  const ids = trim ? lineup.filter(p => p.specs.some(([key]) => key === '12.3″ designs')).map(p => p.id)
    : goals[$('goal').value] || [];
  $('suggestion-note').textContent = t(trim
    ? '12.3″ designs for this make. Ask a dealer to check the model, year and dashboard.'
    : 'Options to discuss with a dealer. Fit depends on your vehicle.');
  $('suggestions').hidden = !ids.length;
  $('suggestions').querySelector('div').replaceChildren(...ids.map(id => {
    const product = lineup.find(item => item.id === id);
    const value = trim ? sizeName(product,12.3) : modelName(product);
    const button = el('button', (trim ? displayInterest(value) : product.series) + ' · ' + t(product.tagline));
    button.type = 'button';
    const selected = trim ? $('car-product').value === value : variants.get($('car-product').value)?.product === product;
    button.setAttribute('aria-pressed', String(selected));
    button.onclick = () => {
      if (!selected) {
        $('car-product').value = value;
        carMemory();
      }
      suggestProducts();
      $('car-product').focus();
    };
    return button;
  }));
}
$('car-make').addEventListener('input', () => { suggestCars(); suggestProducts(); });
$('goal').onchange = suggestProducts;
$('car-product').addEventListener('change', suggestProducts);
// Both steps stay in one modal so returning to the form preserves the draft.
const quote = $('quote');
const quoteArea = $('quote-area');
const quoteList = $('quote-list');
let quoteLimit = 3;
let browsing = false;
let locationRequest = 0;

function showStep(choosing) {
  closeOptions();
  vehicleForm.hidden = $('vehicle-title').hidden = choosing;
  quote.hidden = !choosing;
  const heading = choosing ? $('quote-title') : $('vehicle-title');
  carDialog.setAttribute('aria-labelledby', heading.id);
  $('step-car').setAttribute('aria-current', choosing ? 'false' : 'step');
  $('step-dealer').setAttribute('aria-current', choosing ? 'step' : 'false');
  if (carDialog.open) heading.focus({preventScroll:true});
  carDialog.scrollTop = 0;
}

function cancelLookup() {
  locationRequest++;
  $('quote-near').disabled = false;
  $('quote-feedback').textContent = '';
}

function updateQuotes() {
  const query = quoteArea.value.trim();
  const active = Boolean(query || browsing || distances);
  const matches = active ? matchingDealers(query) : [];
  // Without a location prefer stores with a prefilled WhatsApp link. Keep phone-only stores available.
  if (!distances) matches.sort((a,b) => Number(!!b.mobiles?.length) - Number(!!a.mobiles?.length));
  const status = !active ? '' : !matches.length ? t('No matches. Try a nearby town or a different postcode.')
    : language.value === 'en' && matches.length === 1 ? '1 dealer found' : t('{n} dealers found',{n:matches.length});
  $('quote-count').textContent = distances && matches.length ? t('Nearest first') + ' · ' + status : status;
  $('quote-estimate').hidden = !distances || !matches.length;
  $('quote-near').hidden = !!distances && !query;
  $('quote-browse').hidden = !!matches.length;
  $('quote-more').hidden = matches.length <= quoteLimit;
  quoteList.replaceChildren(...matches.slice(0, quoteLimit).map(d => dealerCard(d,{forQuote:true})));
}

function showQuotes() {
  $('quote-car').textContent = [vehicle.year,vehicle.make,vehicle.model].join(' ');
  $('quote-product').textContent = interest ? displayInterest(interest) : priorityLabel() || t('Dealer suggestions');
  $('quote-message').textContent = enquiryMessage({name:t('Dealer')});
  $('quote-preview').open = false;
  quoteLimit = 3;
  updateQuotes();
  showStep(true);
}

function focusQuotes() {
  $('quote-count').focus({preventScroll:true});
  $('quote-search').scrollIntoView({block:'start',behavior:'instant'});
}
function filterQuotes() {
  cancelLookup();
  quoteLimit = 3;
  updateQuotes();
}
quoteArea.oninput = filterQuotes;
$('quote-search').onsubmit = event => {
  event.preventDefault();
  browsing = true;
  filterQuotes();
  focusQuotes();
};
$('quote-browse').onclick = () => {
  quoteArea.value = '';
  $('quote-search').requestSubmit();
};
$('quote-more').onclick = () => {
  const firstNew = quoteLimit;
  quoteLimit += 3;
  updateQuotes();
  quoteList.children[firstNew]?.querySelector('a')?.focus();
};
$('quote-near').onclick = () => {
  const request = ++locationRequest;
  $('quote-near').disabled = true;
  $('quote-feedback').textContent = t('Finding your location…');
  function complete(message, sorted) {
    if (request !== locationRequest || !carDialog.open || quote.hidden) return;
    $('quote-near').disabled = false;
    $('quote-feedback').textContent = t(message);
    if (message) return;
    if (sorted) {
      distances = sorted;
      setArea('');
      render();
    }
    quoteArea.value = '';
    quoteLimit = 3;
    updateQuotes();
    focusQuotes();
  }
  if (distances) complete('');
  else requestDistances(complete);
};
$('quote-edit').onclick = () => {
  cancelLookup();
  showStep(false);
};
carDialog.addEventListener('close', () => {
  cancelLookup();
  quoteList.replaceChildren();
  $('quote-message').textContent = $('quote-car').textContent = '';
  showStep(false);
});

function askCar() {
  showStep(false);
  browsing = false;
  quoteArea.value = search.value || city.value || state.value;
  suggestCars();
  suggestProducts();
  carDialog.showModal();
  carDialog.scrollTop = 0;
}
for (const id of ['hero-car','install-car','ask-car']) $(id).onclick = askCar;

$('preview').onclick = () => {
  $('draft-message').textContent = enquiryMessage({name:t('Dealer')});
  $('draft').showModal();
};
$('close-draft').onclick = () => $('draft').close();
$('edit-draft').onclick = () => {
  $('draft').close();
  askCar();
};
$('close-car').onclick = () => carDialog.close();
vehicleForm.addEventListener('submit', e => {
  e.preventDefault();
  if (!vehicleForm.reportValidity()) return;
  vehicle = {
    make: $('car-make').value.trim(), model: $('car-model').value.trim(),
    year: $('car-year').value, goal: $('goal').value, notes: $('car-notes').value.trim()
  };
  const product = $('car-product').value;
  const memory = $('car-memory').value;
  setInterest(memory ? product + ' · ' + memory : product);
  const variant = variants.get(product);
  track('Car Enquiry', variant?.product);
  if (variant) choices.set(variant.product.id, {screen:variant.screen, memory});
  $('vehicle-status').textContent = vehicle.year + ' ' + vehicle.make + ' ' + vehicle.model + ' · ' + t('Choose a dealer and tap WhatsApp.');
  showQuotes();
});
vehicleForm.addEventListener('reset', () => {
  previousMake = undefined;
  vehicle = null;
  setInterest('');
  choices.clear();
  for (const id of ['car-make','car-model']) $(id).setCustomValidity('');
  $('vehicle-status').textContent = t('Car details cleared.');
  carDialog.close();
});
// Model lineup: cards open the shared product dialog with posters and specs; "Find a dealer" then
// carries the model name (e.g. "APEX 7870") into the WhatsApp enquiry like a category does.
const lineup=window.EXCEDIO_PRODUCTS||[];
const modelName=p=>p.series+(p.code.startsWith('Model ')?' '+p.code.slice(6):' '+p.code);
function showImage(p,i){$('zoom').href=assetPath+'products/'+p.images[i];$('product-image').src=assetPath+'products/'+p.images[i];$('product-image').alt=displayInterest(modelName(p))+' · '+(i+1)+'/'+p.images.length;[...$('product-thumbs').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));}
function sizeName(product, size) {
  return modelName(product) + ' · ' + size + '″';
}

// A memory pair is one orderable configuration. Never combine separate RAM and storage lists.
function memoryOptions(product, screen) {
  const groups = (product.configurations || []).filter(group => !screen || group.sizes.includes(screen));
  return [...new Set(groups.flatMap(group => group.pairs.map(([ram, storage]) =>
    ram + 'GB RAM + ' + storage + 'GB Storage')))];
}

function specsFor(product) {
  const memory = (product.configurations || []).map(group => [
    group.sizes.map(n => n + '″').join(' / ') + ' · ' + t('RAM + Storage'),
    group.pairs.map(([ram, storage]) => ram + 'GB + ' + storage + 'GB').join(' · ')
  ]);
  return [...product.specs.map(([key,value]) => [t(key),t(value)]), ...memory];
}

const choices = new Map();
function setupSizes(product) {
  const sizes = product.sizes || [];
  const previous = choices.get(product.id);
  let screen = sizes.includes(activeSize) ? activeSize : previous?.screen ?? null;
  let memory = previous?.memory || '';
  $('size-guide').hidden = !sizes.length;
  $('memory-guide').hidden = !product.configurations;

  function update() {
    const available = memoryOptions(product, screen);
    const invalid = memory && !available.includes(memory);
    if (invalid) memory = '';
    choices.set(product.id, {screen, memory});
    const base = screen ? sizeName(product, screen) : modelName(product);
    dialog.dataset.enquiry = memory ? base + ' · ' + memory : base;
    const selected = [screen && screen + '″', memory && displayInterest(memory)].filter(Boolean);
    $('fit-note').textContent = selected.join(' · ') || t('Check fit & price with a dealer');
    $('memory-note').textContent = invalid ? t('Options updated for this size.')
      : !screen && product.configurations?.length > 1 ? t('Choose a size to see matching options.') : '';
    [...$('sizes').children].forEach((button,i) => button.setAttribute('aria-pressed', String(sizes[i] === screen)));
    $('memory').replaceChildren(...available.map(option => {
      const button = el('button', displayInterest(option));
      button.setAttribute('aria-pressed', String(memory === option));
      button.onclick = () => {
        track('Storage Choice', product);
        memory = memory === option ? '' : option;
        update();
        $('memory').children[available.indexOf(option)].focus({preventScroll:true});
      };
      return button;
    }));
  }

  $('sizes').replaceChildren(...sizes.map((size, i) => {
    const button = el('button', size + '″');
    if (product.sizeLabels) button.append(el('small', t(product.sizeLabels[i])));
    button.onclick = () => {
      track('Screen Choice', product);
      screen = screen === size ? null : size;
      update();
      showImage(product, posterIndex(product, screen));
    };
    return button;
  }));
  update();
  showImage(product, posterIndex(product, screen));
}

// Keep the URL and form values language-independent, including previously shared links.
function displayInterest(value) {
  const [name, ...options] = value.split(' · ');
  const localized = t(name).replace(/Android Players & Accessories|Car Audio & Accessories|Camera System/g, part => t(part));
  return [localized, ...options].join(' · ').replace('GB Storage', 'GB ' + t('Storage'));
}

// Index stable product names so the car form and shared links use the same
// screen restrictions as the product dialog.
const variants = new Map();
for (const product of lineup) {
  variants.set(modelName(product), {product, screen:null});
  for (const screen of product.sizes || []) variants.set(sizeName(product,screen), {product,screen});
}

function carMemory(selected = '') {
  const variant = variants.get($('car-product').value);
  const options = variant ? memoryOptions(variant.product,variant.screen) : [];
  $('car-config').hidden = !options.length;
  $('car-memory').replaceChildren(new Option(t('Optional'), ''),
    ...options.map(option => new Option(displayInterest(option), option)));
  $('car-memory').value = options.includes(selected) ? selected : '';
}
$('car-product').onchange = () => carMemory($('car-memory').value);

function syncOptions() {
  const memory = interest.match(/ · (\d+GB RAM \+ \d+GB Storage)$/)?.[1] || '';
  const base = memory ? interest.slice(0, -(memory.length + ' · '.length)) : interest;
  $('model-options').replaceChildren(...Array.from(variants.keys(), name => new Option(displayInterest(name), name)));
  $('car-product').value = variants.has(base) || categoryNames.includes(base) ? base : '';
  carMemory(memory);
  // Ignore unknown options in shared URLs instead of quoting invalid combinations.
  interest = $('car-product').value + ($('car-memory').value ? ' · ' + $('car-memory').value : '');
}

function openModel(p, card) {
  activeCard = card;
  dialog.dataset.product = p.id;
  $('permalink').href = productPath(p.id);
  $('spec-sheet').open = matchMedia('(min-width: 900px)').matches;
  track('Product View', p);
  $('compare-model').onclick = () => {
    comparisonTrigger = card;
    dialog.close();
    openComparison(p);
  };
  $('product-name').textContent = displayInterest(modelName(p));
  $("product-tier").hidden = false;
  $('product-tier').textContent = t(p.tier);
  $('detail-lead').textContent = t(p.tagline);
  $('product-description').textContent = t(p.description);
 $('product-thumbs').replaceChildren(...(p.images.length>1?p.images.map((src,i)=>{const b=el('button',null,'thumb');b.type='button';b.setAttribute('aria-label',t('Show poster')+' '+(i+1));const img=el('img');img.src=assetPath+'products/'+src;img.alt='';b.append(img);b.onclick=()=>showImage(p,i);return b;}):[]));
 setupSizes(p);$('product-media').hidden=false;
 $('product-specs').replaceChildren(...specsFor(p).flatMap(([k,v])=>[el('dt',k),el('dd',v)]));$('product-specs').hidden=false;
 dialog.showModal();
 dialog.querySelector('.detail-body').scrollTop = 0;
}
function modelCard(p) {
  const card = el('a',null,'model-card');
  card.href = productPath(p.id);
  card.setAttribute('aria-haspopup','dialog');
  const photo = el('div',null,'model-photo');
  const img = el('img');
  img.src = assetPath + 'catalogue/' + p.id + '.webp';
  img.alt = displayInterest(modelName(p));
  img.loading = 'lazy';
  img.decoding = 'async';
  img.width = 512;
  img.height = 341;
  photo.append(img);
  card.append(photo, el('h4',p.series,'model-series'),
    el('p',t(p.code).replace('Model ', t('Model') + ' '),'model-code'));
  card.append(el('p', t(p.tagline), 'selling-point'));
  if (p.sizes) {
    const sizes = el('div', null, 'card-sizes');
    sizes.append(...p.sizes.map(size => el('span', size + '″', size === activeSize ? 'matched' : '')));
    card.append(sizes);
  }
  card.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openModel(p,card);
  };
  return card;
}
// Categories double as filters. Categories without listings
// show an "ask a dealer" card instead of an empty grid.
const categoryNames=Object.values(categories).map(c=>c[0]);let activeCategory='';
function soonCard(name){const card=el('div',null,'model-card soon');card.append(el('p',t('Coming soon'),'model-tier'),el('h4',t(name),'model-series'),el('p',t(categories[Object.keys(categories).find(k=>categories[k][0]===name)][1]),'model-tagline'));const ask=el('button',t('Ask a dealer'),'button lime');ask.type='button';ask.onclick=()=>{setInterest(name);$('dealers').scrollIntoView({block:'start'});};card.append(ask);return card;}
let activeSize = null;
const screenSizes = [...new Set(lineup.flatMap(p => p.sizes || []))].sort((a,b) => a-b);

function posterIndex(product, size) {
  if (!size || product.images.length === 1) return 0;
  const suffix = '-' + String(size).replace('.', '-') + '.webp';
  return Math.max(0, product.images.findIndex(src => src.endsWith(suffix)));
}

const compactCategories = {
  'All': ['All', 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
  'Smart Multimedia': ['Media', 'M4 4h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Z M10 8l5 3.5-5 3.5Z M8 22h8'],
  '360° Vision': ['360°', 'M8 17C4.4 16.2 1.5 14.5 1.5 12c0-3 4.7-5.5 10.5-5.5S22.5 9 22.5 12c0 2.7-3.4 4.9-8.5 5.4 M17 14l-3.5 3.5L17 21 M15 11.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'],
  'Driving Safety': ['Safety', 'M12 2 3.5 5v6c0 5.5 4 9 8.5 11 4.5-2 8.5-5.5 8.5-11V5Z M8 11.5l3 3 5-6'],
  'Car Audio': ['Audio', 'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2Z M16.5 14.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0Z M13.5 6a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z']
};

function localizeFilter(button) {
  const label = button.dataset.label;
  const category = compactCategories[label];
  const caption = el('span', t(category ? category[0] : label), 'filter-name');
  button.replaceChildren(...button.querySelectorAll('svg'), caption);
  if (category) button.title = t(label);
}

function addFilter(group, label, onSelect) {
  const button = el('button', null, 'chip');
  button.dataset.label = label;
  button.type = 'button';
  button.setAttribute('aria-controls', 'lineup-grid');
  if (compactCategories[label]) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', compactCategories[label][1]);
    svg.append(path);
    button.append(svg);
  }
  localizeFilter(button);
  button.onclick = () => {
    onSelect();
    renderLineup();
    [...$('lineup-grid').children].slice(0,4).forEach((card,i) => revealItem(card, i * 30));
  };
  group.append(button);
  return button;
}

const categoryButtons = ['', ...categoryNames].map(name => {
  const items = lineup.filter(p => !name || p.category === name);
  return addFilter($('category-filter'), name || 'All', () => {
    activeCategory = name;
    if (!name || !items.some(p => p.sizes?.includes(activeSize))) activeSize = null;
  });
});
const sizeButtons = [null, ...screenSizes].map(size =>
  addFilter($('size-filter'), size ? size + '″' : 'All sizes', () => {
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
  $('match-count').textContent = language.value === 'en' && shown.length === 1 ? '1 product' : t('{n} products',{n:shown.length});
}
renderLineup();
syncOptions();
render();

const comparison = $('comparison');
const pickers = [$('compare-a'), $('compare-b')];
let pair = [];
function openComparison(first) {
  if ($('nav').classList.contains('open')) $('menu').click();
  const candidates = lineup.filter(p => (!activeSize || p.sizes?.includes(activeSize)) &&
    (!activeCategory || p.category === activeCategory));
  const compatible = pair.filter(p => candidates.includes(p));
  const left = first || compatible[0] || candidates[0] || lineup[0];
  const right = [...compatible, ...candidates, ...pair, ...lineup].find(p => p !== left);
  pair = [left, right];
  track('Product Comparison', left);
  renderComparison();
  comparison.showModal();
}

function renderComparison() {
  const table = $('comparison-table');
  const head = el('thead');
  const titles = el('tr');
  const body = el('tbody');
  head.append(titles);
  pair.forEach((product, i) => {
    pickers[i].replaceChildren(...lineup.map(item => {
      const option = new Option(displayInterest(modelName(item)), item.id);
      option.disabled = item === pair[1-i];
      return option;
    }));
    pickers[i].value = product.id;
    const cell = el('th');
    cell.scope = 'col';
    const photo = el('img');
    photo.src = assetPath + 'catalogue/' + product.id + '.webp';
    photo.alt = '';
    cell.append(photo, displayInterest(modelName(product)));
    titles.append(cell);
    const choose = i ? $('choose-b') : $('choose-a');
    choose.textContent = t('View {model}', {model:product.series});
    choose.onclick = () => {
      comparison.close();
      openModel(product, comparisonTrigger);
    };
  });

  function row(label, values) {
    const different = values[0] !== values[1];
    if (!different && $('differences').checked) return;
    const title = el('tr');
    if (different) title.className = 'different';
    const heading = el('th', label);
    heading.colSpan = 2;
    heading.scope = 'row';
    title.append(heading);
    const cells = el('tr');
    cells.append(...values.map(value => el('td', value || '—')));
    body.append(title, cells);
  }
  row(t('Highlights'), pair.map(p => t(p.tagline)));
  if (pair.some(p => p.sizes)) row(t('Screen size'), pair.map(p => p.sizes?.map(n => n+'″').join(' / ')));
  if (pair.some(p => p.configurations)) row(t('RAM + Storage'), pair.map(p =>
    (p.configurations || []).map(group => group.sizes.map(n => n+'″').join(' / ') + '\n' + group.pairs.map(([ram, storage]) => ram+'GB + '+storage+'GB').join('\n')).join('\n\n')));
  const keys = new Set(pair.flatMap(p => p.specs.map(([key]) => key)));
  for (const key of keys) {
    row(t(key), pair.map(p => {
      const entry = p.specs.find(([k]) => k === key);
      return entry && t(entry[1]);
    }));
  }
  table.replaceChildren(head,body);
  comparison.querySelector('.compare-scroll').scrollTop = 0;
}

$('differences').onchange = renderComparison;
let comparisonTrigger;
for (const id of ['compare-open','dock-compare']) {
  $(id).onclick = () => {
    comparisonTrigger = $(id);
    openComparison();
  };
}
pickers.forEach((picker,i) => {
  picker.onchange = () => {
    pair[i] = lineup.find(p => p.id === picker.value);
    renderComparison();
  };
});
$('compare-close').onclick = () => comparison.close();

// Manual carousel keeps the selected model in view.
const carousel = $('hero-slides');
const slides = [...carousel.querySelectorAll('.slide')];
for (const link of carousel.querySelectorAll('[data-model]')) {
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openModel(lineup.find(item => item.id === link.dataset.model), link);
  };
}
let current = 0;
function changeSlide(direction) {
  current = (current + direction + slides.length) % slides.length;
  slides.forEach((slide, i) => slide.hidden = i !== current);
  carousel.querySelector('output').textContent = String(current + 1).padStart(2, '0');
  carousel.querySelector('.track').style.setProperty('--position', current);
}
carousel.querySelectorAll('.controls button').forEach((button, index) => {
  button.onclick = () => changeSlide(index ? 1 : -1);
});

// Preserve normal page scrolling and pinch zoom when a gesture starts on the image.
let swipe = null;
carousel.addEventListener('touchstart', event => {
  swipe = event.touches.length === 1 && event.target.closest('.slide') ? event.touches[0] : null;
}, {passive:true});
carousel.addEventListener('touchend', event => {
  if (!swipe) return;
  const dx = event.changedTouches[0].clientX - swipe.clientX;
  const dy = event.changedTouches[0].clientY - swipe.clientY;
  swipe = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) changeSlide(dx < 0 ? 1 : -1);
});
carousel.addEventListener('touchcancel', () => { swipe = null; });

const sceneChoices = [...document.querySelectorAll('.cabin-choices button')];
const sceneImages = document.querySelectorAll('.cabin-view img');
sceneChoices.forEach(choice => {
  choice.onclick = () => sceneChoices.forEach((button, i) => {
    const selected = choice === button;
    button.setAttribute('aria-pressed', String(selected));
    $(button.getAttribute('aria-controls')).hidden = !selected;
    sceneImages[i].hidden = !selected;
  });
});
for (const link of document.querySelectorAll('#about [data-category]')) {
  // The scene promises the whole category, including sizes outside the last search.
  link.addEventListener('click', () => {
    activeSize = null;
    activeCategory = link.dataset.category;
    renderLineup();
  });
}

const links = [...$('nav').querySelectorAll('a')];
const sections = [...document.querySelectorAll('main > section[id]')];
function highlightSection() {
  const active = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
    ? $('support') : sections.filter(section => section.getBoundingClientRect().top <= 120).at(-1);
  [...links,...document.querySelectorAll('#dock a')].forEach(link => {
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

  document.addEventListener('click', event => {
    const link = event.target.closest('#results .dealer-actions a, #quote-list .dealer-actions a');
    if (!link) return;
    const card = link.closest('.dealer');
    const action = link.matches('.whatsapp') ? 'WhatsApp' : link.matches('.map-link') ? 'Maps' : 'Call';
    window.va('event', {
      name: 'Dealer Click',
      data: { dealer: card.dataset.name, region: card.dataset.region, action }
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

// Selected GeoNames MY postal centroids (CC BY 4.0, source in PROJECT_MEMORY.md).
// Exclude mismatched or distant centroids. These points must never be used as map pins.
const postcodeCentres = {
  '10400':[5.4172,100.3233],'11900':[5.3294,100.2907],'11950':[5.3271,100.2851],
  '14000':[5.3344,100.4673],'14200':[5.2156,100.5045],'31350':[4.5723,101.1157],
  '40150':[3.11,101.5538],'41050':[3.0645,101.4786],'41200':[3.0232,101.4621],
  '41400':[3.0557,101.4611],'42000':[3.0186,101.4286],'43000':[3.0094,101.7755],
  '43100':[3.0719,101.8347],'43200':[3.0643,101.7543],'43300':[3.0383,101.7094],
  '43650':[2.9918,101.7455],'47000':[3.1618,101.598],'47130':[2.9881,101.6053],
  '47140':[3.0034,101.6115],'47810':[3.144,101.5875],'50470':[3.134,101.6873],
  '52100':[3.1833,101.6584],'53300':[3.1698,101.706],'55100':[3.1331,101.7503],
  '56100':[3.1105,101.7389],'57000':[3.1013,101.6915],'57100':[3.1093,101.6995],
  '58200':[3.0934,101.6794],'68000':[3.1549,101.7412],'68100':[3.2251,101.6803],
  '70100':[2.7107,101.9513],'70300':[2.7313,101.9307],'70450':[2.7724,101.9402],
  '71300':[2.5798,102.1108],'71700':[2.8078,101.9088],'75200':[2.2115,102.241],
  '76100':[2.3013,102.2842],'76300':[2.2867,102.1406],'77000':[2.2933,102.4146],
  '80250':[1.5035,103.7404],'81200':[1.5249,103.6874],'81300':[1.5427,103.6487],
  '86400':[1.8605,103.1004]
};

function validPoint(lat, lng) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

function dealerDistances({latitude, longitude}) {
  const radians = Math.PI / 180;
  const byDealer = new Map();
  for (const dealer of dealers) {
    const {lat,lng,postcode,city} = dealer;
    // 👑 Never coerce missing coordinates to zero or use an area estimate as a store coordinate.
    const exact = validPoint(lat, lng) && !(lat === 0 && lng === 0);
    const point = exact ? [lat,lng] : postcodeCentres[postcode] ?? townCentres[city];
    if (!point) continue;
    const [y,x] = point;
    const h = Math.sin((y-latitude)*radians/2)**2 +
      Math.cos(latitude*radians)*Math.cos(y*radians)*Math.sin((x-longitude)*radians/2)**2;
    const km = 2 * 6371.0088 * Math.asin(Math.sqrt(Math.min(1,h)));
    byDealer.set(dealer, {km, estimated:!exact});
  }
  return byDealer;
}

const locate = $('locate');
let areaMessage = '';
function setArea(message) {
  areaMessage = message;
  $('area-status').textContent = t(message);
  $('distance-note').hidden = $('geo-credit').hidden = !distances;
  locate.lastChild.data = t(distances ? 'Hide distances' : 'Use my location');
}

function requestDistances(finish) {
  if (!navigator.geolocation) return finish('Location unavailable. Search by town or postcode.');
  navigator.geolocation.getCurrentPosition(({coords}) => {
    // 👑 A coarse network fix can put someone in another town.
    if (!validPoint(coords.latitude,coords.longitude) || coords.accuracy > 25000) {
      return finish('Location too imprecise. Try again or search by town or postcode.');
    }
    // Keep only computed distances in memory. Filters may have changed during the permission prompt.
    finish('', dealerDistances(coords));
  }, error => finish(error.code === 1
    ? 'Location is off. Search manually or allow location in your browser and try again.'
    : 'Location unavailable. Try again or search by town or postcode.'),
  {timeout:10000, maximumAge:0, enableHighAccuracy:true});
}
function locateDealers() {
  if (locate.disabled) return;
  locate.disabled = true;
  setArea('Finding your location…');
  requestDistances((message, sorted) => {
    locate.disabled = false;
    if (sorted) distances = sorted;
    setArea(message);
    if (!sorted) return;
    page = 1;
    render();
    if (!carDialog.open) showResults();
  });
}
locate.onclick = () => {
  if (!distances) return locateDealers();
  distances = null;
  page = 1;
  setArea('');
  render();
};
// Only explicit location buttons may request browser permission.

// Translation rebuilds the cards and changes line breaks above the viewport.
// Anchor by position in the unchanged catalogue or dealer order, not by DOM identity.
function readingPosition() {
  const blocks = 'main > section, .model-card, #filters, .dealer, .faq details, footer';
  const edge = document.querySelector('header').getBoundingClientRect().bottom + 4;
  const items = [...document.querySelectorAll(blocks)];
  const index = items.findLastIndex(item => item.getBoundingClientRect().top <= edge);
  if (index <= 0) return;
  const top = items[index].getBoundingClientRect().top;
  return () => {
    const current = document.querySelectorAll(blocks)[index];
    if (!current) return;
    const shift = current.getBoundingClientRect().top - top;
    if (Math.abs(shift) > 1) window.scrollBy({top:shift, behavior:'instant'});
  };
}

function updateLanguage() {
  const restorePosition = readingPosition();
  try { localStorage.setItem('excedio-language', language.value); } catch {}
  localizePage();
  if (!document.body.dataset.model) syncHome();
  for (const button of [...categoryButtons, ...sizeButtons]) {
    localizeFilter(button);
  }
  state.options[0].text = t('All states');
  city.options[0].text = t('All cities');
  setArea(areaMessage);
  if (vehicle) {
    $('vehicle-status').textContent = vehicle.year + ' ' + vehicle.make + ' ' + vehicle.model + ' · ' + t('Choose a dealer and tap WhatsApp.');
  } else {
    $('vehicle-status').textContent = '';
  }
  syncOptions();
  renderLineup();
  render();
  restorePosition?.();
  highlightSection();
}

let localeTransition;
language.onchange = () => {
  if (localeTransition) {
    localeTransition.skipTransition();
    localeTransition = null;
  }
  const header = document.querySelector('header');
  header.classList.remove('locale-updated');
  if (reducedMotion.matches) return updateLanguage();

  if (document.startViewTransition) {
    const transition = document.startViewTransition(updateLanguage);
    // 👑 A rapid re-selection rejects ready even though the language update still runs.
    transition.ready.catch(() => {});
    localeTransition = transition;
    transition.finished.then(() => {
      if (localeTransition === transition) {
        localeTransition = null;
        header.classList.add('locale-updated');
      }
    });
  } else {
    updateLanguage();
    revealItem(document.querySelector('main'));
    header.classList.add('locale-updated');
  }
};

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entrance.unobserve(entry.target);
      revealItem(entry.target);
    }
  }, {rootMargin:'0px 0px -4% 0px'});
  document.querySelectorAll('.section-heading, .cabin-view, .install figure, .support .faq')
    .forEach(item => entrance.observe(item));
}

// Static product URLs open the same accessible configuration dialog.
const landing = lineup.find(product => product.id === document.body.dataset.model);
if (landing && location.hash) {
  // A link to an in-page section bypasses the product dialog and uses the home metadata.
  delete document.body.dataset.model;
  syncHome();
} else if (landing) {
  openModel(landing, $('products'));
  dialog.addEventListener('close', () => {
    const url = new URL('./', location.href);
    url.search = location.search;
    url.hash = location.hash || '#products';
    history.replaceState(null, '', url);
    delete document.body.dataset.model;
    syncHome();
    if (url.hash === '#products') $('products').scrollIntoView();
  }, {once:true});
}
