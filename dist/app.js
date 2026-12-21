const dealers=window.EXCEDIO_DEALERS||[];
const $=id=>document.getElementById(id);
const search=$('search'),state=$('state'),city=$('city'),results=$('results');
const size=9;let page=1,filtered=[];
let interest='';
let vehicle=null;
function enquiryMessage(d){return 'Hi '+d.name+', I am interested in Excedio'+(interest?' '+interest:' products')+'.\nCould you help me with availability, pricing and compatibility?'+(vehicle?'\nCar make: '+vehicle.make+'\nModel / variant: '+vehicle.model+'\nModel year: '+vehicle.year+(vehicle.notes?'\nNotes: '+vehicle.notes:''):'\nMy car make / model / year: ');}

function restoreFilters(){const q=new URLSearchParams(location.search);search.value=q.get('q')||'';state.value=q.get('state')||'';cities();city.value=q.get('city')||'';page=Math.max(1,parseInt(q.get('page'),10)||1);interest=q.get('interest')||'';}
function saveFilters(){const u=new URL(location.href);for(const [key,value] of Object.entries({q:search.value,state:state.value,city:city.value,page:page>1?String(page):'',interest})){if(value)u.searchParams.set(key,value);else u.searchParams.delete(key);}try{history.replaceState(null,'',u);}catch{}}

const normalize=s=>s.toLowerCase().replace(/kuala lumpur|\bk\.?l\.?\b/g,'kl').replace(/pulau pinang|penang|pinang/g,'penang').replace(/n\.?\s?s\.?\b|negeri sembilan/g,'negeri sembilan').replace(/[^a-z0-9]+/g,' ').trim();
function options(select,values,label){select.replaceChildren(new Option(label,''),...values.map(v=>new Option(v,v)));}
options(state,[...new Set(dealers.map(d=>d.state).filter(Boolean))].sort(),'All states');
function cities(){options(city,[...new Set(dealers.filter(d=>!state.value||d.state===state.value).map(d=>d.city).filter(Boolean))].sort(),'All cities');}
cities();
function el(tag,text,className){const e=document.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;return e;}
function render(){const terms=normalize(search.value).split(' ').filter(Boolean);filtered=dealers.filter(d=>(!state.value||d.state===state.value)&&(!city.value||d.city===city.value)&&terms.every(t=>normalize([d.name,d.address,d.state,d.city,d.postcode].join(' ')).includes(t))).sort((a,b)=>Number(Boolean(b.postcode&&b.state&&b.city))-Number(Boolean(a.postcode&&a.state&&a.city))||a.name.localeCompare(b.name));const pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.max(1,Math.min(page,pages));results.replaceChildren();for(const d of filtered.slice((page-1)*size,page*size)){const card=el('article',null,'dealer');card.append(el('p',[d.city,d.state].filter(Boolean).join(' / ')||'Location details coming soon','location'),el('h3',d.name),el('address',d.address||'Contact the store for its address.'));const actions=el('div',null,'dealer-actions');if(/^\+60[3-9]\d{7,9}$/.test(d.phone)){const call=el('a','Call '+d.phone.replace('+60','0'),'call');call.href='tel:'+d.phone;call.setAttribute('aria-label','Call '+d.name+' at '+d.phone);actions.append(call);}for(const number of d.mobiles||[]){const wa=el('a','WhatsApp '+number.replace('+60','0'),'call whatsapp');const message=enquiryMessage(d);wa.href='https://wa.me/'+number.replace(/\D/g,'')+'?text='+encodeURIComponent(message);wa.target='_blank';wa.rel='noopener noreferrer';wa.setAttribute('aria-label','WhatsApp '+d.name+' at '+number);actions.append(wa);}if(d.postcode&&d.address&&d.state){const map=el('a','Search on Maps ↗','map-link');map.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(d.name+' '+d.address+' Malaysia');map.target='_blank';map.rel='noopener noreferrer';map.setAttribute('aria-label','Search for '+d.name+' on Google Maps');actions.append(map);}card.append(actions);results.append(card);} $('count').textContent=filtered.length+' '+(filtered.length===1?'dealer':'dealers')+' found';$('empty').hidden=filtered.length>0;$('previous').disabled=page===1;$('next').disabled=page>=pages;$('page').textContent=filtered.length?'Page '+page+' of '+pages:'';document.querySelector('.pagination').hidden=filtered.length===0;saveFilters();$('enquiry-context').hidden=!interest;$('enquiry-label').textContent=interest?'Enquiring about: '+interest:'';}
search.addEventListener('input',()=>{page=1;render()});state.addEventListener('change',()=>{cities();page=1;render()});city.addEventListener('change',()=>{page=1;render()});$('filters').addEventListener('submit',e=>e.preventDefault());function clear(){search.value='';state.value='';cities();page=1;render();} $('filters').addEventListener('reset',e=>{e.preventDefault();clear()});$('clear-empty').onclick=clear;for(const [id,n]of[['previous',-1],['next',1]])$(id).onclick=()=>{page+=n;render();$('filters').scrollIntoView({block:'start'});};$('menu').onclick=()=>{const open=$('menu').getAttribute('aria-expanded')!=='true';$('menu').setAttribute('aria-expanded',String(open));$('nav').classList.toggle('open',open);};document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false');}));
const categories={multimedia:['Smart Multimedia','Explore multimedia options for your dashboard and your daily journey.'],vision:['360° Vision','Explore camera systems and ask your dealer about the view, fitment and installation options for your car.'],safety:['Driving Safety','Explore driving cameras and discuss recording features and installation with your dealer.'],audio:['Car Audio','Explore your in-car audio options, from listening preferences to system compatibility.']};const dialog=$('product-dialog');let activeCard=null;document.querySelectorAll('.product-card').forEach(a=>a.onclick=e=>{e.preventDefault();activeCard=a;const key=a.hash.replace('#product-','');$('product-name').textContent=categories[key][0];$('product-description').textContent=categories[key][1];dialog.showModal();});$('close-dialog').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener('close',()=>activeCard?.focus());$('product-dealer').onclick=()=>{interest=$('product-name').textContent;page=1;render();dialog.close();};$('clear-interest').onclick=()=>{interest='';render();};window.addEventListener('popstate',()=>{restoreFilters();render();});$('year').textContent=new Date().getFullYear();restoreFilters();render();

const vehicleForm=$('vehicle-form');$('car-year').max=String(new Date().getFullYear()+1);
for(const id of ['car-make','car-model'])$(id).addEventListener('input',()=>$(id).setCustomValidity($(id).value.trim()?'':'Please enter your car details.'));
vehicleForm.addEventListener('submit',e=>{e.preventDefault();for(const id of ['car-make','car-model'])$(id).setCustomValidity($(id).value.trim()?'':'Please enter your car details.');if(!vehicleForm.reportValidity())return;vehicle={make:$('car-make').value.trim(),model:$('car-model').value.trim(),year:$('car-year').value,notes:$('car-notes').value.trim()};interest=$('car-product').value;page=1;render();$('vehicle-status').textContent='Ready: '+vehicle.make+' '+vehicle.model+' ('+vehicle.year+'). Choose a dealer and tap WhatsApp below. You can review the message before sending.';$('filters').scrollIntoView({block:'start'});search.focus({preventScroll:true});});
vehicleForm.addEventListener('input',()=>{if(vehicle){vehicle=null;render();$('vehicle-status').textContent='Details changed. Tap “Use details & choose a dealer” to apply your changes.';}});
vehicleForm.addEventListener('reset',()=>{vehicle=null;interest='';for(const id of ['car-make','car-model'])$(id).setCustomValidity('');render();$('vehicle-status').textContent='Car details cleared. You can still contact a dealer directly.';});
$('car-product').value=[...$('car-product').options].some(o=>o.value===interest)?interest:'';
const selectProduct=$('product-dealer').onclick;$('product-dealer').onclick=()=>{selectProduct();$('car-product').value=interest;};
const clearProduct=$('clear-interest').onclick;$('clear-interest').onclick=()=>{clearProduct();$('car-product').value='';};

// Model lineup: cards open the shared product dialog with posters and specs; "Find a dealer" then
// carries the model name (e.g. "APEX 7870") into the WhatsApp enquiry like a category does.
const lineup=window.EXCEDIO_PRODUCTS||[];
const modelName=p=>p.series+(p.code.startsWith('Model ')?' '+p.code.slice(6):' '+p.code);
function showImage(p,i){$('product-image').src='assets/products/'+p.images[i];$('product-image').alt=modelName(p)+' poster '+(i+1)+' of '+p.images.length;[...$('product-thumbs').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));}
function openModel(p,card){activeCard=card;$('product-name').textContent=modelName(p);$('product-tier').textContent=p.tier+' — '+p.tagline;$('product-tier').hidden=false;$('product-description').textContent=p.description;
 $('product-thumbs').replaceChildren(...(p.images.length>1?p.images.map((src,i)=>{const b=el('button',null,'thumb');b.type='button';b.setAttribute('aria-label','Show poster '+(i+1));const img=el('img');img.src='assets/products/'+src;img.alt='';b.append(img);b.onclick=()=>showImage(p,i);return b;}):[]));
 showImage(p,0);$('product-media').hidden=false;
 $('product-specs').replaceChildren(...p.specs.flatMap(([k,v])=>[el('dt',k),el('dd',v)]));$('product-specs').hidden=false;
 dialog.showModal();}
function modelCard(p){const card=el('button',null,'model-card');card.type='button';const photo=el('div',null,'model-photo');const img=el('img');img.src='assets/products/'+p.images[0];img.alt=modelName(p)+' product poster';img.loading='lazy';img.decoding='async';img.width=1000;img.height=1000;photo.append(img);card.append(photo,el('p',p.tier,'model-tier'),el('h4',p.series,'model-series'),el('p',p.code,'model-code'),el('p',p.tagline,'model-tagline'));card.onclick=()=>openModel(p,card);return card;}
// Categories double as filters. Driving Safety and Car Audio have no supplied models yet, so they
// show an "ask a dealer" card instead of an empty grid.
const categoryNames=Object.values(categories).map(c=>c[0]);let activeCategory='';
function soonCard(name){const card=el('div',null,'model-card soon');card.append(el('p','Coming soon','model-tier'),el('h4',name,'model-series'),el('p',categories[Object.keys(categories).find(k=>categories[k][0]===name)][1],'model-tagline'));const ask=el('button','Ask a dealer ↗','button lime');ask.type='button';ask.onclick=()=>{interest=name;page=1;render();$('car-product').value=name;$('dealers').scrollIntoView({block:'start'});};card.append(ask);return card;}
function renderLineup(){const shown=lineup.filter(p=>!activeCategory||p.category===activeCategory);
 $('lineup-grid').replaceChildren(...shown.map(modelCard),...(activeCategory&&!shown.length?[soonCard(activeCategory)]:[]));
 $('category-filter').replaceChildren(...['',...categoryNames].map(name=>{const n=lineup.filter(p=>!name||p.category===name).length;const b=el('button',null,'chip');b.type='button';b.append(name||'All');if(n)b.append(el('span',String(n),'chip-count'));b.setAttribute('aria-pressed',String(name===activeCategory));b.onclick=()=>{activeCategory=name;renderLineup();};return b;}));}
renderLineup();
$('model-options').replaceChildren(...lineup.map(p=>new Option(modelName(p),modelName(p))));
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
