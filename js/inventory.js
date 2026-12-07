// Kenzora inventory search, filters, saved vehicles and customer-facing vehicle profiles.
const PER=12,$=s=>document.querySelector(s),money=n=>'$'+Number(n||0).toLocaleString('en-US'),num=n=>Number(n||0).toLocaleString('en-US');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nm=v=>[`${v.year||''} ${v.make||''} ${v.model||''}`,v.trim].filter(Boolean).join(' ').trim();
const PHONE='0703 394 6148',TEL='07033946148',WA='2347033946148',EMAIL='horeoluwahorlaiya@gmail.com',DEALER_AREA='Williamstown, New Jersey';
const ph=t=>`<div class="ph vehicle-photo-placeholder"><span>${esc(t||'Vehicle')}</span><small>Photos will be added when available</small></div>`;
const cover=v=>{const p=(v.after&&v.after[0])||(v.before&&v.before[0]);return p?`<img src="${esc(cl(p,700))}" alt="${esc(nm(v))}" loading="lazy">`:ph(v.make)};
const readSaved=()=>{try{return JSON.parse(localStorage.getItem('kenzoraSavedCars')||'[]').map(String)}catch(e){return[]}};
const writeSaved=ids=>localStorage.setItem('kenzoraSavedCars',JSON.stringify(ids));
loadCars().then(CARS=>{
 const grid=$('#vehicle-grid');
 if(grid){
  const form=$('#inventory-search'),q=new URLSearchParams(location.search),make=form?.elements.make,model=form?.elements.model,price=form?.elements.price,minPrice=form?.elements.minPrice,year=form?.elements.year,body=form?.elements.body,fuel=form?.elements.fuel,transmission=form?.elements.transmission,sort=$('#sort'),count=$('#result-count'),empty=$('#empty-inventory'),pager=$('#pager'),clear=$('#clear-inventory');
  let page=1;
  const clean=s=>String(s??'').toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const unique=key=>[...new Set(CARS.map(v=>v[key]).filter(Boolean).map(String))].sort((a,b)=>a.localeCompare(b));
  if(make){
   const selected=q.get('make')||'';
   const makes=unique('make');
   make.innerHTML='<option value="">Any make</option>'+makes.map(m=>'<option value="'+esc(m)+'">'+esc(m)+'</option>').join('');
   if(selected&&!makes.some(m=>clean(m)===clean(selected)))make.insertAdjacentHTML('beforeend','<option value="'+esc(selected)+'">'+esc(selected)+'</option>');
  }
  for(const [k,val] of q)if(form&&form.elements[k])form.elements[k].value=val;
  if(model)model.placeholder='e.g. Camry, X5, AMG GT';
  const clearForm=()=>{
   form.reset();page=1;
   if(sort)sort.value='default';
   history.replaceState({},'',location.pathname);
   render();
  };
  const render=()=>{
   const d=Object.fromEntries(new FormData(form));
   const tokens=clean(d.model).split(/\s+/).filter(Boolean);
   let results=CARS.filter(v=>{
    const searchable=clean([v.year,v.make,v.model,v.trim,v.body,v.fuel,v.title,v.stock,v.engine,v.transmission,v.drivetrain].join(' '));
    return (!d.make||clean(v.make)===clean(d.make))
     &&(!tokens.length||tokens.every(token=>searchable.includes(token)))
     &&(!d.price||Number(v.price||0)<=Number(d.price))
     &&(!d.minPrice||Number(v.price||0)>=Number(d.minPrice))
     &&(!d.year||Number(v.year||0)>=Number(d.year))
     &&(!d.body||clean(v.body)===clean(d.body))
     &&(!d.fuel||clean(v.fuel)===clean(d.fuel))
     &&(!d.transmission||clean(v.transmission||v.trans)===clean(d.transmission));
   });
   const sortValue=sort?.value||'default';
   if(sortValue==='price-low')results.sort((a,b)=>Number(a.price||0)-Number(b.price||0));
   if(sortValue==='price-high')results.sort((a,b)=>Number(b.price||0)-Number(a.price||0));
   if(sortValue==='year')results.sort((a,b)=>Number(b.year||0)-Number(a.year||0));
   const pages=Math.max(1,Math.ceil(results.length/PER));page=Math.min(page,pages);
   const shown=results.slice((page-1)*PER,page*PER);
   if(count)count.textContent=CARS.length?(results.length?`Showing ${(page-1)*PER+1}–${(page-1)*PER+shown.length} of ${results.length} vehicles`:`No vehicles match your search. ${CARS.length} vehicle(s) currently listed.`):'';
   if(empty){
    empty.hidden=results.length>0;
    const h=empty.querySelector('h3'),p=empty.querySelector('p'),cta=empty.querySelector('a');
    if(!CARS.length){
     if(h)h.textContent=window.KENZORA_INVENTORY_ERROR?'Inventory temporarily unavailable':'No vehicles currently listed';
     if(p)p.textContent=window.KENZORA_INVENTORY_ERROR?'We are having trouble loading the inventory. Please contact our team for assistance.':'Our available vehicle listings will appear here. Contact us and tell us what you are looking for.';
     if(cta){cta.textContent='Contact Kenzora Auto';cta.href='contact.html';cta.onclick=null;}
    }else{
     if(h)h.textContent='No vehicles match those filters';
     if(p)p.textContent='Try another search or reset the filters to see all available vehicles.';
     if(cta){cta.textContent='Reset filters';cta.href='#inventory-search';cta.onclick=e=>{e.preventDefault();clearForm()};}
    }
   }
   grid.innerHTML=shown.map(v=>`<article class="vcard"><div class="vimg">${cover(v)}<span class="vbadge">${esc(v.title||'Rebuilt title')}</span><button class="ka-save-car ${readSaved().includes(String(v.id))?'saved':''}" type="button" data-save-car="${esc(v.id)}" aria-label="Save ${esc(nm(v))}">${readSaved().includes(String(v.id))?'♥':'♡'}</button>${v.sample?'<span class="vsample">Illustrative listing</span>':''}</div><div class="vinfo"><p class="vehicle-card-kicker">${esc(v.year)} · ${esc(v.body||'Vehicle')}</p><h3>${esc(nm(v))}</h3><ul><li>◷ ${num(v.odometer)} miles</li><li>⛽ ${esc(v.fuel||'Not specified')}</li><li>⚙ ${esc(v.transmission||'Not specified')}</li></ul><div class="vfoot"><b>${money(v.price)}</b><a href="vehicle.html?id=${encodeURIComponent(v.id)}">View vehicle details →</a></div></div></article>`).join('');
   pager.innerHTML=pages<2?'':`<button ${page===1?'disabled':''} data-p="${page-1}">← Previous</button>`+Array.from({length:pages},(_,i)=>`<button class="${i+1===page?'on':''}" data-p="${i+1}">${i+1}</button>`).join('')+`<button ${page===pages?'disabled':''} data-p="${page+1}">Next →</button>`;
  };
  pager.addEventListener('click',e=>{const p=e.target.closest('[data-p]')?.dataset.p;if(p){page=Number(p);render();scrollTo({top:count.offsetTop-120,behavior:'smooth'})}});
  form.addEventListener('submit',e=>{e.preventDefault();page=1;render()});
  [make,price,minPrice,year,body,fuel,transmission,sort].filter(Boolean).forEach(el=>el.addEventListener('change',()=>{page=1;render()}));
  model?.addEventListener('input',()=>{page=1;render()});
  clear?.addEventListener('click',clearForm);
  grid.addEventListener('click',e=>{const btn=e.target.closest('[data-save-car]');if(!btn)return;const id=String(btn.dataset.saveCar),ids=readSaved(),next=ids.includes(id)?ids.filter(x=>x!==id):[...ids,id];writeSaved(next);btn.classList.toggle('saved',next.includes(id));btn.textContent=next.includes(id)?'♥':'♡';});
  render();
 }
 const det=$('#vehicle-detail');
 if(det){
  const id=new URLSearchParams(location.search).get('id'),v=CARS.find(c=>String(c.id)===id);
  if(!v){det.innerHTML='<section class="wrap vehicle-not-found"><p class="eyebrow">KENZORA AUTO INVENTORY</p><h1>Vehicle not found</h1><p>This listing may have been removed or is no longer available.</p><a class="btn" href="inventory.html">Browse inventory</a></section>';return;}
  const title=nm(v),titleStatus=v.title||'Rebuilt title',sets={'After restoration':v.after||[],'Before restoration':v.before||[]},first=sets['After restoration'].length?'After restoration':'Before restoration';
  const specs=[['Year',v.year],['Make',v.make],['Model',v.model],['Trim',v.trim],['Mileage',v.odometer?num(v.odometer)+' miles':''],['Engine',v.engine],['Transmission',v.transmission],['Drivetrain',v.drivetrain],['Fuel type',v.fuel],['Body style',v.body],['Exterior colour',v.color],['Interior colour',v.interiorColor],['Doors',v.doors],['Cylinders',v.cylinders],['VIN',v.vin],['Stock number',v.stock],['Title status',titleStatus]].filter(x=>x[1]!==undefined&&x[1]!==null&&x[1]!=='');
  const inquiry=encodeURIComponent(title),price=v.price?money(v.price):'Contact for price';
  document.title=`${title} | ${titleStatus} | Kenzora Auto`;
  const desc=`Explore the ${title} at Kenzora Auto in Williamstown, New Jersey. View available vehicle photos, specifications, title information and restoration details.`;
  const photoList=[...(v.after||[]),...(v.before||[])].filter(Boolean);
  const ogImage=photoList.length?cl(photoList[0],1200):'https://oreoluwa-samuel.github.io/kenzora_auto/assets/logo.png';
  const ogImg=document.querySelector('meta[property="og:image"]');if(ogImg)ogImg.content=ogImage;
  const twitterImg=document.querySelector('meta[name="twitter:image"]');if(twitterImg)twitterImg.content=ogImage;
  const oldLd=document.querySelector('#kenzora-vehicle-jsonld');if(oldLd)oldLd.remove();
  if(!v.sample&&Number(v.price)>0&&photoList.length){
   const ldData={"@context":"https://schema.org","@type":["Product","Car"],"name":title,"description":desc,"image":photoList.map(p=>cl(p,1200)),"brand":{"@type":"Brand","name":v.make},"model":v.model,"vehicleModelDate":String(v.year),"vehicleTransmission":v.transmission||undefined,"fuelType":v.fuel||undefined,"mileageFromOdometer":v.odometer?{"@type":"QuantitativeValue","value":Number(v.odometer),"unitCode":"SMI"}:undefined,"vehicleIdentificationNumber":v.vin||undefined,"offers":{"@type":"Offer","url":location.href,"price":Number(v.price),"priceCurrency":"USD","availability":"https://schema.org/InStock","itemCondition":"https://schema.org/UsedCondition"}};
   const ld=document.createElement('script');ld.type='application/ld+json';ld.id='kenzora-vehicle-jsonld';ld.textContent=JSON.stringify(ldData);document.head.appendChild(ld);
  }
  let md=document.querySelector('meta[name="description"]');if(md)md.content=desc;
  let og=document.querySelector('meta[property="og:title"]');if(og)og.content=document.title;
  let ogd=document.querySelector('meta[property="og:description"]');if(ogd)ogd.content=desc;
  let canonical=document.querySelector('link[rel="canonical"]');const canonicalUrl=location.origin+location.pathname+'?id='+encodeURIComponent(v.id);if(canonical)canonical.href=canonicalUrl;let robots=document.querySelector('meta[name="robots"]');if(!robots){robots=document.createElement('meta');robots.name='robots';document.head.appendChild(robots)}robots.content=v.sample?'noindex,follow':'index,follow';
  det.innerHTML=`<div class="vehicle-detail-wrap">
   <nav class="vehicle-breadcrumb" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="inventory.html">Inventory</a><span>/</span><span>${esc(title)}</span></nav>
   ${v.sample?'<div class="sample-notice"><strong>Illustrative listing:</strong> this vehicle, price and specification are an example, not a confirmed vehicle currently offered for sale.</div>':''}
   <section class="vehicle-profile-heading"><div><p class="eyebrow">A CLOSER LOOK AT THIS VEHICLE</p><h1>${esc(title)}</h1><div class="vehicle-profile-chips"><span>${esc(v.year)}</span><span>${num(v.odometer)} miles</span><span>${esc(v.transmission||'Transmission not specified')}</span><span>${esc(titleStatus)}</span></div></div><button class="ka-save-car vehicle-save" type="button" data-save-car="${esc(v.id)}">♡ Save vehicle</button></section>
   <div class="vehicle-profile-layout">
    <div class="vehicle-profile-main">
     <section class="vehicle-gallery-card"><div class="vehicle-gallery-heading"><div><p class="eyebrow">PHOTO GALLERY</p><h2>Vehicle photos</h2></div><span>Photos supplied for this listing</span></div>
      <div class="tabs vehicle-gallery-tabs"><button class="chip ${first==='After restoration'?'on':''}" type="button" data-t="After restoration">After restoration (${sets['After restoration'].length})</button><button class="chip ${first==='Before restoration'?'on':''}" type="button" data-t="Before restoration">Before restoration (${sets['Before restoration'].length})</button></div>
      <div class="gmain vehicle-gallery-main" id="gmain"></div><div class="gthumbs" id="gthumbs"></div>
      <div class="ka-lightbox" id="ka-lightbox" hidden role="dialog" aria-modal="true" aria-label="Expanded vehicle photos"><button class="ka-lightbox-close" type="button" data-lightbox-close aria-label="Close expanded photo">×</button><button class="ka-lightbox-nav prev" type="button" data-lightbox-prev aria-label="Previous photo">‹</button><img id="ka-lightbox-image" alt="Expanded vehicle photo"><button class="ka-lightbox-nav next" type="button" data-lightbox-next aria-label="Next photo">›</button></div>
     </section>
     <section class="vehicle-content-panel"><p class="eyebrow">AT A GLANCE</p><h2>Vehicle overview</h2><div class="vehicle-spec-grid">${specs.slice(0,8).map(([k,val])=>`<div><span>${esc(k)}</span><strong>${esc(val)}</strong></div>`).join('')}</div></section>
     <section class="vehicle-content-panel"><p class="eyebrow">TRANSPARENCY MATTERS</p><h2>Condition &amp; restoration</h2><div class="vehicle-history-grid"><article><span class="vehicle-history-icon">01</span><h3>Condition history</h3><p>${esc(v.primaryDamage||'Contact our team for the vehicle-specific damage information.')}${v.secondaryDamage?'<br>'+esc(v.secondaryDamage):''}</p></article><article><span class="vehicle-history-icon">02</span><h3>Restoration work</h3><p>${esc(v.repair||'Ask our team for the available repair records and supporting documentation for this vehicle.')}</p></article></div>${v.highlights?'<p class="vehicle-extra-note"><strong>Highlights:</strong> '+esc(v.highlights)+'</p>':''}${v.notes?'<p class="vehicle-extra-note">'+esc(v.notes)+'</p>':''}</section>
     <section class="vehicle-content-panel"><p class="eyebrow">FULL SPECIFICATION</p><h2>Vehicle details</h2><div class="vehicle-spec-list">${specs.map(([k,val])=>`<div><span>${esc(k)}</span><strong>${esc(val)}</strong></div>`).join('')}</div></section>
     <section class="vehicle-transparency-note"><h2>Before you decide</h2><p>Review the title status and available records for this specific vehicle. You may also arrange an independent inspection and ask us to clarify any detail before making a purchase decision. Availability, viewing arrangements and purchase terms should be confirmed directly with Kenzora Auto.</p></section>
    </div>
    <aside class="vehicle-enquiry-card"><p class="eyebrow">YOUR NEXT STEP</p><span class="vehicle-status-label">${esc(titleStatus)}</span><div class="vehicle-price">${esc(price)} <small>USD</small></div><p>Interested in this vehicle? Contact our team to confirm current availability, ask questions or arrange a viewing.</p><a class="btn vehicle-primary-cta" href="contact.html?vehicle=${encodeURIComponent(title)}#book-viewing">Enquire about this vehicle →</a><a class="btn out" href="https://wa.me/${WA}?text=${encodeURIComponent('Hello Kenzora Auto, I would like to enquire about '+title+'.')}">Chat on WhatsApp</a><a class="vehicle-phone" href="tel:${TEL}">${PHONE}</a><div class="vehicle-dealer-location"><span>General business location</span><strong>${DEALER_AREA}</strong><small>Viewings are strictly by appointment. The exact meeting location will be confirmed with you.</small></div><a class="vehicle-back-link" href="inventory.html">← Back to inventory</a></aside>
   </div>
  </div>`;
  const lightbox=$('#ka-lightbox');let current=first,index=0;
  const updateLightbox=()=>{if(!lightbox.hidden){$('#ka-lightbox-image').src=cl(sets[current][index],1800);$('#ka-lightbox-image').alt=title+' '+current+' photo '+(index+1)}};
  const closeLightbox=()=>{lightbox.hidden=true;document.body.classList.remove('ka-lightbox-open')};
  let galleryRenderToken=0;
  const show=()=>{
   const photos=sets[current],main=$('#gmain'),thumbs=$('#gthumbs');
   if(!photos.length){main.innerHTML=ph('Vehicle photos');thumbs.innerHTML='';updateLightbox();return;}
   const selectedIndex=Math.max(0,Math.min(index,photos.length-1)),photoUrl=cl(photos[selectedIndex],1400),token=++galleryRenderToken;
   // Keep the currently visible image in place until the next image has loaded.
   const preload=new Image();preload.decoding='async';
   preload.onload=()=>{
    if(token!==galleryRenderToken)return;
    main.innerHTML=`<button type="button" class="ka-gallery-open" data-gallery-open aria-label="Expand vehicle photo"><img class="ka-gallery-main-image" src="${esc(photoUrl)}" alt="${esc(title)} — ${esc(current)} photo ${selectedIndex+1}" decoding="async"><span>View full image ↗</span></button>${photos.length>1?'<button class="gn gp" type="button" aria-label="Previous photo">‹</button><button class="gn gx" type="button" aria-label="Next photo">›</button>':''}`;
    thumbs.innerHTML=photos.map((p,i)=>`<button type="button" class="vehicle-thumb ${i===selectedIndex?'on':''}" data-i="${i}" aria-label="Show photo ${i+1}"><img src="${esc(cl(p,220))}" alt="" loading="lazy" decoding="async"></button>`).join('');
    updateLightbox();
   };
   preload.onerror=()=>{
    if(token!==galleryRenderToken)return;
    main.innerHTML=`<div class="vehicle-photo-load-error"><p>This photo could not be loaded.</p><button type="button" class="btn out" data-photo-retry>Try again</button></div>`;
    thumbs.innerHTML=photos.map((p,i)=>`<button type="button" class="vehicle-thumb ${i===selectedIndex?'on':''}" data-i="${i}" aria-label="Show photo ${i+1}"><img src="${esc(cl(p,220))}" alt="" loading="lazy" decoding="async"></button>`).join('');
   };
   preload.src=photoUrl;
   if(preload.complete&&preload.naturalWidth)preload.onload();
  };
  det.addEventListener('click',e=>{const t=e.target.closest('button')||e.target;if(t.dataset.saveCar!==undefined){const ids=readSaved(),key=String(t.dataset.saveCar),next=ids.includes(key)?ids.filter(x=>x!==key):[...ids,key];writeSaved(next);t.classList.toggle('saved',next.includes(key));t.textContent=next.includes(key)?'♥ Saved':'♡ Save vehicle';return;}if(t.dataset.t){current=t.dataset.t;index=0;det.querySelectorAll('.vehicle-gallery-tabs .chip').forEach(b=>b.classList.toggle('on',b===t));show();return;}if(t.hasAttribute('data-gallery-open')){lightbox.hidden=false;document.body.classList.add('ka-lightbox-open');updateLightbox();return;}if(t.hasAttribute('data-lightbox-close')||t===lightbox){closeLightbox();return;}if(t.hasAttribute('data-lightbox-prev')&&sets[current].length){index=(index-1+sets[current].length)%sets[current].length;show();return;}if(t.hasAttribute('data-lightbox-next')&&sets[current].length){index=(index+1)%sets[current].length;show();return;}if(t.hasAttribute('data-photo-retry')){show();return;}if(t.dataset.i!==undefined){index=Number(t.dataset.i);show();return;}if(t.classList.contains('gx')&&sets[current].length){index=(index+1)%sets[current].length;show();return;}if(t.classList.contains('gp')&&sets[current].length){index=(index-1+sets[current].length)%sets[current].length;show();return;}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!lightbox.hidden)closeLightbox();if(!lightbox.hidden&&e.key==='ArrowRight'&&sets[current].length){index=(index+1)%sets[current].length;show()}if(!lightbox.hidden&&e.key==='ArrowLeft'&&sets[current].length){index=(index-1+sets[current].length)%sets[current].length;show()}});
  show();
  if(!v.sample){
   const ld={ '@context':'https://schema.org','@type':'Vehicle',name:title,brand:{'@type':'Brand',name:v.make},model:v.model,modelDate:String(v.year),vehicleTransmission:v.transmission,fuelType:v.fuel,vehicleIdentificationNumber:v.vin||undefined,mileageFromOdometer:v.odometer?{'@type':'QuantitativeValue',value:v.odometer,unitCode:'SMI'}:undefined,offers:v.price?{'@type':'Offer',price:v.price,priceCurrency:'USD',availability:'https://schema.org/InStock',url:canonicalUrl}:undefined};
   const script=document.createElement('script');script.type='application/ld+json';script.textContent=JSON.stringify(ld);document.head.appendChild(script);
  }
 }
});
