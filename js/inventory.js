// Inventory list (filters, sort, pagination) and vehicle detail page
const PER=12,$=s=>document.querySelector(s),money=n=>'$'+Number(n||0).toLocaleString('en-US'),nm=v=>`${v.year} ${v.make} ${v.model}${v.trim?' '+v.trim:''}`;
const PHONE='0703 394 6148',TEL='07033946148',WA='2347033946148',num=n=>Number(n||0).toLocaleString();
const ph=t=>`<div class="ph"><span>${t}</span><small>Photo coming soon</small></div>`;
const cover=v=>{const p=(v.after&&v.after[0])||(v.before&&v.before[0]);return p?`<img src="${cl(p,700)}" alt="${nm(v)}" loading="lazy">`:ph(v.make)};
loadCars().then(CARS=>{
const grid=$('#vehicle-grid');
if(grid){
  const q=new URLSearchParams(location.search),f=$('#inventory-search');let page=1;
  for(const [k,v] of q)if(f&&f.elements[k])f.elements[k].value=v;
  const render=()=>{
    const d=Object.fromEntries(new FormData(f)),mod=(d.model||'').toLowerCase().trim();
    let r=CARS.filter(v=>(!d.make||v.make===d.make)&&(!mod||nm(v).toLowerCase().includes(mod))&&(!d.price||v.price<=+d.price)&&(!d.year||v.year>=+d.year));
    const s=$('#sort').value;if(s==='price-low')r.sort((a,b)=>a.price-b.price);if(s==='price-high')r.sort((a,b)=>b.price-a.price);if(s==='year')r.sort((a,b)=>b.year-a.year);
    const pages=Math.max(1,Math.ceil(r.length/PER));page=Math.min(page,pages);const sl=r.slice((page-1)*PER,page*PER);
    $('#result-count').textContent=r.length?`Showing ${(page-1)*PER+1} – ${(page-1)*PER+sl.length} of ${r.length} results`:'';
    $('#empty-inventory').hidden=r.length>0;
    grid.innerHTML=sl.map(v=>`<article class="vcard"><div class="vimg">${cover(v)}<span class="vbadge">Rebuilt</span><button class="ka-save-car" type="button" data-save-car="${v.id}" aria-label="Save ${nm(v)}">♡</button>${v.sample?'<span class="vsample">Sample</span>':''}</div><div class="vinfo"><h3>${nm(v)}</h3><ul><li>⏱ ${num(v.odometer)} Miles</li><li>⛽ ${v.fuel}</li><li>⚙ ${v.transmission}</li></ul><div class="vfoot"><b>${money(v.price)}</b><a href="vehicle.html?id=${v.id}">View Details ↗</a></div></div></article>`).join('');
    grid.querySelectorAll('[data-save-car]').forEach(btn=>{const ids=JSON.parse(localStorage.getItem('kenzoraSavedCars')||'[]').map(String);const saved=ids.includes(String(btn.dataset.saveCar));btn.classList.toggle('saved',saved);btn.textContent=saved?'♥':'♡';btn.addEventListener('click',()=>{let list=JSON.parse(localStorage.getItem('kenzoraSavedCars')||'[]').map(String);const id=String(btn.dataset.saveCar);list=list.includes(id)?list.filter(x=>x!==id):[...list,id];localStorage.setItem('kenzoraSavedCars',JSON.stringify(list));btn.classList.toggle('saved',list.includes(id));btn.textContent=list.includes(id)?'♥':'♡';});});$('#pager').innerHTML=pages<2?'':`<button ${page==1?'disabled':''} data-p="${page-1}">← Previous</button>`+Array.from({length:pages},(_,i)=>`<button class="${i+1==page?'on':''}" data-p="${i+1}">${i+1}</button>`).join('')+`<button ${page==pages?'disabled':''} data-p="${page+1}">Next →</button>`;
  };
  $('#pager').addEventListener('click',e=>{const p=e.target.dataset.p;if(p){page=+p;render();scrollTo({top:$('#result-count').offsetTop-120,behavior:'smooth'})}});
  f.addEventListener('submit',e=>{e.preventDefault();page=1;render()});$('#sort').addEventListener('change',()=>{page=1;render()});render();
}
const det=$('#vehicle-detail');
if(det){
  const v=CARS.find(c=>String(c.id)===new URLSearchParams(location.search).get('id'));
  if(!v)det.innerHTML='<div class="wrap" style="padding:80px 0"><h1>Vehicle not found</h1><p>It may have been sold.</p><p><a class="btn" href="inventory.html">Back to inventory</a></p></div>';
  else{
    document.title=nm(v)+' | Kenzora Auto';
    const sets={After:v.after||[],Before:v.before||[]},first=sets.After.length?'After':'Before';
    const rows=[['Stock #',v.stock],['VIN',v.vin||'Provided on request'],['Odometer',num(v.odometer)+' mi'],['Primary damage',v.primaryDamage],['Secondary damage',v.secondaryDamage],['Estimated retail value',v.estRetail?money(v.estRetail)+' (clean title)':''],['Cylinders',v.cylinders],['Color',v.color],['Interior color',v.interiorColor],['Has key',v.hasKey],['Engine type',v.engine],['Transmission',v.transmission],['Vehicle type',v.vehicleType],['Drivetrain',v.drivetrain],['Fuel',v.fuel],['Body style',v.body],['Doors',v.doors],['Title',v.title||'Rebuilt'],['Location',v.location]].filter(r=>r[1]);
    const subj=encodeURIComponent('Offer / enquiry: '+nm(v));
    det.innerHTML=`<div class="wrap"><p class="crumb"><a href="index.html">Home</a> / <a href="inventory.html">Inventory</a> / ${nm(v)}</p>
    ${v.sample?'<p class="sample-notice"><strong>Sample listing:</strong> details, price and photos are illustrative and not a confirmed vehicle for sale.</p>':''}
    <div class="dhead"><div><h1>${nm(v)}</h1><div class="chips2"><span>📅 ${v.year}</span><span>⏱ ${num(v.odometer)} miles</span><span>⚙ ${v.transmission}</span><span>⛽ ${v.fuel}</span></div></div><div class="dprice"><b>${money(v.price)}</b><a href="mailto:hello@kenzoraauto.com?subject=${subj}">🏷 Make an offer</a><button class="ka-save-car ka-detail-save" type="button" data-save-car="${v.id}">♡ Save vehicle</button><a class="btn" href="contact.html?vehicle=${encodeURIComponent(nm(v))}#book-viewing">Book a Viewing</a></div></div>
    <div class="dlayout"><div><div class="tabs"><button class="chip ${first=='After'?'on':''}" data-t="After">After restoration (${sets.After.length})</button><button class="chip ${first=='Before'?'on':''}" data-t="Before">Before: at auction (${sets.Before.length})</button></div>
    <div class="gmain" id="gmain"></div><p class="ka-expand-hint">Click to Expand ↗</p><div class="gthumbs" id="gthumbs"></div><div class="ka-lightbox" id="ka-lightbox" hidden><button type="button" class="ka-lightbox-close" aria-label="Close expanded photo">×</button><img alt="Expanded vehicle photo"></div>
    <h2>Vehicle Details</h2><div class="ov">${rows.map(([k,x])=>`<div><span>${k}</span><b>${x}</b></div>`).join('')}</div>
    ${v.highlights?`<h2>Highlights</h2><p>${v.highlights}</p>`:''}${v.notes?`<h2>Notes</h2><p>${v.notes}</p>`:''}
    <h2>Repair History</h2><div class="card"><p><b>Original damage:</b> ${v.primaryDamage}</p>${v.repair?`<p><b>Work done:</b> ${v.repair}</p>`:''}<p style="margin-top:8px">Every Kenzora vehicle gets a multi-stage inspection, road test and diagnostic scan, with a 3–6 month limited warranty on engine, transmission and electricals.</p></div></div>
    <aside class="dside"><h3>Kenzora Auto</h3><p>Horvion Enterprise</p><a class="btn" href="tel:${TEL}">📞 ${PHONE}</a><a class="btn out" href="https://wa.me/${WA}?text=${subj}">Chat via WhatsApp ↗</a><a class="btn out" href="contact.html">Send a message</a></aside></div></div>`;
    let cur=first,idx=0;const show=()=>{const a=sets[cur];$('#gmain').innerHTML=a.length?`<button type="button" class="ka-gallery-expand" data-expand-photo="${cl(a[idx],1800)}" aria-label="Click to expand ${nm(v)} photo"><img src="${cl(a[idx],1400)}" alt="${nm(v)} ${cur}"><span>Click to Expand ↗</span></button>${a.length>1?'<button class="gn gp">‹</button><button class="gn gx">›</button>':''}`:ph(cur);$('#gthumbs').innerHTML=a.map((p,i)=>`<img class="${i==idx?'on':''}" data-i="${i}" src="${cl(p,200)}" alt="">`).join('')};
    det.addEventListener('click',e=>{const t=e.target.closest('button')||e.target;if(t.dataset.expandPhoto){const box=$('#ka-lightbox');box.querySelector('img').src=t.dataset.expandPhoto;box.hidden=false;document.body.classList.add('ka-lightbox-open');return;}if(t.classList.contains('ka-lightbox-close')||t.id==='ka-lightbox'){const box=$('#ka-lightbox');box.hidden=true;document.body.classList.remove('ka-lightbox-open');return;}if(t.dataset.saveCar){let list=JSON.parse(localStorage.getItem('kenzoraSavedCars')||'[]').map(String);const id=String(t.dataset.saveCar);list=list.includes(id)?list.filter(x=>x!==id):[...list,id];localStorage.setItem('kenzoraSavedCars',JSON.stringify(list));t.classList.toggle('saved',list.includes(id));t.textContent=list.includes(id)?'♥ Saved':'♡ Save vehicle';return;}if(t.dataset.t){cur=t.dataset.t;idx=0;det.querySelectorAll('.tabs .chip').forEach(c=>c.classList.toggle('on',c===t));show()}
      if(t.dataset.i){idx=+t.dataset.i;show()}if(t.classList.contains('gx')){idx=(idx+1)%sets[cur].length;show()}if(t.classList.contains('gp')){idx=(idx-1+sets[cur].length)%sets[cur].length;show()}});show();
  }
}});
