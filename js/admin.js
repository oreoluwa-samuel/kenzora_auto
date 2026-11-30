/* KENZORA AUTO — PREMIUM ADMIN DASHBOARD
   Firebase Auth + Firestore + Cloudinary
   Existing collection and vehicle fields are preserved.
*/
(() => {
  'use strict';
  const VERSION = '10.12.2';
  const loadFirebase = name => import(`https://www.gstatic.com/firebasejs/${VERSION}/firebase-${name}.js`);
  const $ = selector => document.querySelector(selector);
  const root = $('#app');
  if (!root) return;

  const config = typeof FIREBASE_CONFIG !== 'undefined' ? FIREBASE_CONFIG :
    (typeof firebaseConfig !== 'undefined' ? firebaseConfig : null);
  const fields = [
    ['year','Year','number'],['make','Make'],['model','Model'],['trim','Trim'],
    ['price','Our price (USD)','number'],['estRetail','Estimated retail value (USD)','number'],
    ['odometer','Odometer (miles)','number'],['primaryDamage','Primary damage'],
    ['secondaryDamage','Secondary damage'],['cylinders','Cylinders','number'],
    ['engine','Engine type (e.g. 4.4L V8)'],['color','Color'],['interiorColor','Interior color'],
    ['transmission','Transmission',['Automatic','Manual']],
    ['vehicleType','Vehicle type',['Automobile','SUV','Truck','Van']],
    ['drivetrain','Drivetrain',['FWD','RWD','AWD','4WD']],
    ['fuel','Fuel',['Gasoline','Hybrid','Diesel','Electric']],
    ['body','Body style'],['doors','Doors','number'],['hasKey','Has key',['Yes','No']],
    ['title','Title status',['Rebuilt','Salvage']],['stock','Stock #'],['vin','VIN'],
    ['location','Location'],['status','Status',['available','sold','draft']],
    ['highlights','Highlights (e.g. Run and Drive)','text','wide'],
    ['repair','Repair work done','textarea','wide'],['notes','Notes','textarea','wide']
  ];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = value => Number(value || 0).toLocaleString('en-US',{maximumFractionDigits:0});
  const imageUrl = (url,width=320) => typeof cl === 'function' ? cl(url,width) : url;
  const firstPhoto = car => car.after?.[0] || car.before?.[0] || '';

  if (!config) {
    root.innerHTML = '<div class="ka-setup"><h2>Firebase setup needed</h2><p>Configure FIREBASE_CONFIG in js/firebase-config.js.</p></div>';
    return;
  }

  (async () => {
    try {
      const [App,Auth,Store] = await Promise.all([loadFirebase('app'),loadFirebase('auth'),loadFirebase('firestore')]);
      const app = App.getApps().length ? App.getApp() : App.initializeApp(config);
      const auth = Auth.getAuth(app);
      const db = Store.getFirestore(app);
      const collection = Store.collection(db,'cars');
      let cars = [], activeFilter = 'all', searchTerm = '', editingCar = null;
      let photos = {before:[],after:[]};

      Auth.onAuthStateChanged(auth,user => user ? renderDashboard() : renderLogin());

      function renderLogin() {
        root.innerHTML = `
          <main class="ka-login-wrap"><form class="ka-login" id="ka-login-form">
            <div class="ka-login-mark">K</div><span class="ka-eyebrow">KENZORA AUTO • SECURE ACCESS</span>
            <h1>Welcome back</h1><p>Sign in to manage your vehicle inventory.</p>
            <label>Email address<input name="email" type="email" autocomplete="username" placeholder="you@example.com" required></label>
            <label>Password<input name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required></label>
            <button class="ka-primary ka-full" type="submit">Sign in <span>→</span></button><p class="ka-login-error" id="ka-login-error" aria-live="polite"></p>
          </form></main>`;
        $('#ka-login-form').onsubmit = async event => {
          event.preventDefault();
          const button = event.currentTarget.querySelector('button');
          button.disabled = true; button.textContent = 'Signing in…';
          try { await Auth.signInWithEmailAndPassword(auth,event.currentTarget.email.value,event.currentTarget.password.value); }
          catch(error) {
            $('#ka-login-error').textContent = 'Unable to sign in. Check your email and password.';
            button.disabled = false; button.innerHTML = 'Sign in <span>→</span>'; console.error(error);
          }
        };
      }

      async function loadCars() {
        const snapshot = await Store.getDocs(collection);
        cars = snapshot.docs.map(doc => ({...doc.data(),id:doc.id})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
      }

      function renderDashboard() {
        root.innerHTML = `
          <div class="ka-shell">
            <aside class="ka-sidebar" id="ka-sidebar">
              <a class="ka-brand" href="index.html"><img src="assets/logo.png" alt="Kenzora Auto"><span><b>KENZORA</b><small>DEALER PORTAL</small></span></a>
              <div class="ka-side-label">WORKSPACE</div>
              <nav class="ka-nav">
                <button class="ka-nav-item active" data-filter="all"><i>▦</i> Overview</button>
                <button class="ka-nav-item" data-filter="available"><i>▣</i> Available vehicles</button>
                <button class="ka-nav-item" data-filter="sold"><i>✓</i> Sold vehicles</button>
                <button class="ka-nav-item" data-filter="draft"><i>◷</i> Draft listings</button>
              </nav>
              <div class="ka-side-bottom"><div class="ka-help-card"><span class="ka-help-icon">✦</span><b>Need a hand?</b><p>Manage your listings and keep your inventory up to date.</p></div><button class="ka-logout" id="ka-logout"><span>↪</span> Log out</button></div>
            </aside>
            <main class="ka-main">
              <header class="ka-topbar"><button class="ka-menu-toggle" id="ka-menu" aria-label="Open navigation">☰</button><div><span class="ka-top-kicker">KENZORA AUTO / ADMIN</span><b>Inventory management</b></div><div class="ka-admin-profile"><span class="ka-avatar">K</span><span><b>Administrator</b><small>Management portal</small></span></div></header>
              <section class="ka-content">
                <div class="ka-welcome"><div><span class="ka-eyebrow">YOUR DEALERSHIP AT A GLANCE</span><h1>Dashboard</h1><p>Manage your vehicles, listings and sales from one place.</p></div><button class="ka-primary" id="ka-add">＋ Add a vehicle</button></div>
                <div class="ka-stats" id="ka-stats"></div><section class="ka-inventory-health" id="ka-inventory-health" aria-label="Inventory status overview"></section>
                <section class="ka-checks" id="ka-checks" aria-label="Inventory data checks"></section>
                <section class="ka-inventory-panel">
                  <div class="ka-panel-heading"><div><span class="ka-eyebrow">VEHICLE MANAGEMENT</span><h2 id="ka-list-title">All vehicles</h2><p id="ka-list-count">Your current inventory</p></div><div class="ka-list-tools"><label class="ka-search"><span>⌕</span><input id="ka-search" type="search" placeholder="Search vehicles…"></label><button class="ka-secondary" id="ka-refresh" title="Refresh inventory">↻ <span>Refresh</span></button></div></div>
                  <div class="ka-filter-row">
                    <button class="ka-filter active" data-filter="all">All vehicles <span id="count-all">0</span></button>
                    <button class="ka-filter" data-filter="available">Available <span id="count-available">0</span></button>
                    <button class="ka-filter" data-filter="sold">Sold <span id="count-sold">0</span></button>
                    <button class="ka-filter" data-filter="draft">Drafts <span id="count-draft">0</span></button>
                  </div>
                  <div id="ka-table-wrap"><div class="ka-loading"><span></span> Loading inventory…</div></div>
                </section>
                <footer class="ka-footer"><span>© ${new Date().getFullYear()} Kenzora Auto</span><span>Inventory management system</span></footer>
              </section>
            </main>
          </div>`;
        $('#ka-add').onclick = () => openVehicleForm(null);
        $('#ka-logout').onclick = () => Auth.signOut(auth);
        $('#ka-refresh').onclick = refresh;
        $('#ka-search').addEventListener('input',event=>{searchTerm=event.target.value.trim().toLowerCase();renderRows();});
        $('#ka-menu').onclick = () => $('#ka-sidebar').classList.toggle('open');
        root.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
          activeFilter=button.dataset.filter;
          root.querySelectorAll('[data-filter]').forEach(item=>item.classList.toggle('active',item.dataset.filter===activeFilter));
          $('#ka-sidebar').classList.remove('open'); renderRows();
        }));
        refresh();
      }

      async function refresh() {
        const target=$('#ka-table-wrap');
        if(target) target.innerHTML='<div class="ka-loading"><span></span> Updating inventory…</div>';
        try { await loadCars(); renderStats(); renderChecks(); renderRows(); }
        catch(error) {
          console.error(error);
          if(target) target.innerHTML=`<div class="ka-empty"><b>We couldn't load your inventory</b><p>${esc(error.message)}</p><button class="ka-secondary" id="ka-try-again">Try again</button></div>`;
          $('#ka-try-again')?.addEventListener('click',refresh);
        }
      }

      function renderStats() {
        const available=cars.filter(car=>(car.status||'available')==='available').length;
        const sold=cars.filter(car=>car.status==='sold').length;
        const drafts=cars.filter(car=>car.status==='draft').length;
        const value=cars.filter(car=>(car.status||'available')==='available').reduce((sum,car)=>sum+Number(car.price||0),0);
        $('#ka-stats').innerHTML=`
          <article class="ka-stat"><div class="ka-stat-icon blue">▣</div><div><span>Total vehicles</span><b>${cars.length}</b><small>All inventory records</small></div></article>
          <article class="ka-stat"><div class="ka-stat-icon green">✓</div><div><span>Available</span><b>${available}</b><small>Ready for enquiries</small></div></article>
          <article class="ka-stat"><div class="ka-stat-icon amber">◷</div><div><span>Sold vehicles</span><b>${sold}</b><small>Completed sales</small></div></article>
          <article class="ka-stat"><div class="ka-stat-icon violet">$</div><div><span>Available listing value</span><b class="ka-stat-money">$ ${money(value)}</b><small>${drafts} draft listing${drafts===1?'':'s'}</small></div></article>`;
        $('#count-all').textContent=cars.length; $('#count-available').textContent=available;
        $('#count-sold').textContent=sold; $('#count-draft').textContent=drafts;
        const total=cars.length||1;
        const pct=value=>Math.round((value/total)*100);
        $('#ka-inventory-health').innerHTML=`
          <div class="ka-health-copy"><span class="ka-eyebrow">INVENTORY SNAPSHOT</span><h2>Vehicle status overview</h2><p>A quick view of how your current inventory is distributed.</p></div>
          <div class="ka-health-visual">
            <div class="ka-health-bar" role="img" aria-label="${available} available, ${sold} sold, ${drafts} draft vehicles">
              <span class="available" style="width:${pct(available)}%"></span><span class="sold" style="width:${pct(sold)}%"></span><span class="draft" style="width:${pct(drafts)}%"></span>
            </div>
            <div class="ka-health-legend">
              <span><i class="available"></i>Available <b>${available}</b></span>
              <span><i class="sold"></i>Sold <b>${sold}</b></span>
              <span><i class="draft"></i>Drafts <b>${drafts}</b></span>
            </div>
          </div>`;
        if(typeof window.KA_REFRESH_METRICS==='function')window.KA_REFRESH_METRICS();
      }

      function renderChecks() {
        const total=cars.length;
        const withPhotos=cars.filter(car=>firstPhoto(car)).length;
        const missingPhotos=total-withPhotos;
        const missingVin=cars.filter(car=>!String(car.vin||'').trim()).length;
        const missingPrice=cars.filter(car=>!(Number(car.price)>0)).length;
        const photoPct=total?Math.round(withPhotos/total*100):0;
        $('#ka-checks').innerHTML=`
          <div class="ka-checks-heading">
            <div><span class="ka-eyebrow">LISTING READINESS</span><h2>Inventory checks</h2><p>Quick checks to help keep vehicle listings complete and useful to buyers.</p></div>
            <span class="ka-checks-total">${total} record${total===1?'':'s'} reviewed</span>
          </div>
          <div class="ka-checks-grid">
            <article class="ka-check-card">
              <div class="ka-check-top"><span class="ka-check-icon photo">▧</span><span class="ka-check-label">Photo coverage</span></div>
              <div class="ka-check-value">${photoPct}%</div>
              <div class="ka-check-track"><span style="width:${photoPct}%"></span></div>
              <p>${withPhotos} of ${total} vehicles have at least one photo.</p>
            </article>
            <article class="ka-check-card">
              <div class="ka-check-top"><span class="ka-check-icon vin">⌕</span><span class="ka-check-label">VIN details missing</span></div>
              <div class="ka-check-value">${missingVin}</div>
              <p>Vehicle records without a VIN entered.</p>
            </article>
            <article class="ka-check-card">
              <div class="ka-check-top"><span class="ka-check-icon price">$</span><span class="ka-check-label">Price not entered</span></div>
              <div class="ka-check-value">${missingPrice}</div>
              <p>Vehicle records with no positive listing price.</p>
            </article>
            <article class="ka-check-card">
              <div class="ka-check-top"><span class="ka-check-icon review">!</span><span class="ka-check-label">Needs attention</span></div>
              <div class="ka-check-value">${missingPhotos+missingVin+missingPrice}</div>
              <p>Missing-field counts above. A vehicle may appear in more than one check.</p>
            </article>
          </div>`;
      }

      function renderRows() {
        $('#ka-list-title').textContent={all:'All vehicles',available:'Available vehicles',sold:'Sold vehicles',draft:'Draft listings'}[activeFilter];
        const filtered=cars.filter(car=>{
          const status=car.status||'available';
          const matchesStatus=activeFilter==='all'||status===activeFilter;
          const haystack=[car.year,car.make,car.model,car.trim,car.stock,car.vin].join(' ').toLowerCase();
          return matchesStatus&&(!searchTerm||haystack.includes(searchTerm));
        });
        $('#ka-list-count').textContent=`${filtered.length} vehicle${filtered.length===1?'':'s'} shown`;
        if(!filtered.length) {
          $('#ka-table-wrap').innerHTML=`<div class="ka-empty"><div class="ka-empty-icon">⌕</div><b>${searchTerm?'No matching vehicles':'Nothing here yet'}</b><p>${searchTerm?'Try a different search term.':'Add your first vehicle to start building your inventory.'}</p>${!searchTerm&&activeFilter==='all'?'<button class="ka-primary" id="ka-empty-add">＋ Add a vehicle</button>':''}</div>`;
          $('#ka-empty-add')?.addEventListener('click',()=>openVehicleForm(null)); return;
        }
        $('#ka-table-wrap').innerHTML=`
          <div class="ka-table-scroll"><table class="ka-table"><thead><tr><th>VEHICLE</th><th>LISTING PRICE</th><th>STATUS</th><th>ADDED</th><th class="ka-actions-head">ACTIONS</th></tr></thead><tbody>
          ${filtered.map(car=>{
            const status=car.status||'available',image=firstPhoto(car);
            const added=car.createdAt?new Date(car.createdAt).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'—';
            return `<tr><td><div class="ka-vehicle-cell"><div class="ka-car-thumb">${image?`<img src="${esc(imageUrl(image,240))}" alt="${esc([car.year,car.make,car.model].join(' '))}" loading="lazy">`:'<span>🚘</span>'}</div><div class="ka-car-name"><b>${esc([car.year,car.make,car.model].filter(Boolean).join(' ')||'Untitled vehicle')}</b><small>${esc([car.trim,car.stock?'Stock #'+car.stock:''].filter(Boolean).join(' • ')||'Vehicle listing')}</small></div></div></td><td><b class="ka-price">${car.price?'$'+money(car.price):'Not set'}</b></td><td><span class="ka-status ${esc(status)}"><i></i>${esc(status)}</span></td><td class="ka-date">${added}</td><td><div class="ka-row-actions"><button class="ka-action-edit" data-action="edit" data-id="${esc(car.id)}">Edit</button><button class="ka-action-more" data-action="toggle" data-id="${esc(car.id)}" aria-label="More actions">•••</button><div class="ka-action-menu" data-menu="${esc(car.id)}"><button data-action="sold" data-id="${esc(car.id)}">${status==='sold'?'Relist vehicle':'Mark as sold'}</button><button class="danger" data-action="delete" data-id="${esc(car.id)}">Delete vehicle</button></div></div></td></tr>`;
          }).join('')}
          </tbody></table></div>`;
        $('#ka-table-wrap').onclick=async event=>{
          const button=event.target.closest('[data-action]'); if(!button)return;
          const action=button.dataset.action,car=cars.find(item=>item.id===button.dataset.id);
          if(action==='toggle'){
            const menu=root.querySelector('[data-menu="'+CSS.escape(button.dataset.id)+'"]');
            root.querySelectorAll('.ka-action-menu.show').forEach(item=>{if(item!==menu)item.classList.remove('show');});
            menu?.classList.toggle('show'); return;
          }
          if(!car)return;
          if(action==='edit'){openVehicleForm(car);return;}
          if(action==='sold'){
            if(car.status==='sold'){
              if(!confirm('Relist this vehicle and remove its completed-sale record?'))return;
              try{await Store.updateDoc(Store.doc(db,'cars',car.id),{status:'available',salePrice:Store.deleteField(),soldAt:Store.deleteField()});await refresh();window.dispatchEvent(new Event('ka-admin-data-changed'));}
              catch(error){alert('Could not relist vehicle: '+error.message);}
            }else{
              const raw=prompt('Enter the final sale amount in USD:');
              if(raw===null)return;
              const amount=Number(raw);
              if(!Number.isFinite(amount)||amount<=0){alert('Enter a valid sale amount greater than zero.');return;}
              try{
                await Store.updateDoc(Store.doc(db,'cars',car.id),{status:'sold',salePrice:amount,soldAt:Date.now()});
                try{
                  await Store.addDoc(Store.collection(db,'activityLogs'),{action:'Completed vehicle sale',detail:[car.year,car.make,car.model].filter(Boolean).join(' ')+' sold for $'+money(amount),actor:Auth.getAuth(app).currentUser?.email||'Administrator',createdAt:Date.now()});
                }catch(logError){console.warn('Activity log not saved:',logError);}
                await refresh();
                window.dispatchEvent(new Event('ka-admin-data-changed'));
              }catch(error){alert('Could not mark vehicle as sold. Check your Firebase administrator UID and Firestore cars write rule. Details: '+error.message);}
            }
            return;
          }
          if(action==='delete'&&confirm('Delete this vehicle permanently? This cannot be undone.')){
            try{await Store.deleteDoc(Store.doc(db,'cars',car.id));try{await Store.addDoc(Store.collection(db,'activityLogs'),{action:'Deleted vehicle',detail:[car.year,car.make,car.model].filter(Boolean).join(' '),actor:Auth.getAuth(app).currentUser?.email||'Administrator',createdAt:Date.now()});}catch(logError){console.warn('Activity log not saved:',logError);}await refresh();}
            catch(error){alert('Could not delete vehicle: '+error.message);}
          }
        };
      }

      function thumbnails(key) {
        return `<div class="ka-photo-grid" id="photos-${key}">${photos[key].map((url,index)=>`<div class="ka-photo-thumb"><img src="${esc(imageUrl(url,220))}" alt="Vehicle photo"><span class="ka-photo-order">${index+1}</span><div class="ka-photo-controls"><button type="button" data-move-photo="${key}" data-index="${index}" data-dir="-1" aria-label="Move photo left" ${index===0?'disabled':''}>←</button><button type="button" data-move-photo="${key}" data-index="${index}" data-dir="1" aria-label="Move photo right" ${index===photos[key].length-1?'disabled':''}>→</button><button type="button" data-remove-photo="${key}" data-index="${index}" aria-label="Remove photo">×</button></div></div>`).join('')}</div>`;
      }

      function openVehicleForm(car) {
        editingCar=car; photos={before:[...(car?.before||[])],after:[...(car?.after||[])]};
        const value=car||{status:'available',title:'Rebuilt',transmission:'Automatic',fuel:'Gasoline',hasKey:'Yes',vehicleType:'Automobile'};
        const modal=document.createElement('div'); modal.className='ka-modal';
        modal.innerHTML=`
          <section class="ka-modal-card" role="dialog" aria-modal="true" aria-labelledby="ka-form-title">
            <header class="ka-modal-head"><div><span class="ka-eyebrow">VEHICLE DETAILS</span><h2 id="ka-form-title">${car?'Edit vehicle':'Add a vehicle'}</h2><p>Enter the details customers will see in your inventory.</p></div><button type="button" class="ka-close" id="ka-close" aria-label="Close">×</button></header>
            <form id="ka-vehicle-form">
              <div class="ka-form-section"><h3><span>01</span> Basic information</h3><div class="ka-form-grid">
                ${fields.map(([key,label,type,width])=>{
                  const current=value[key]??'';
                  if(Array.isArray(type))return `<label class="ka-field"><span>${label}</span><select name="${key}">${type.map(option=>`<option value="${esc(option)}" ${current===option?'selected':''}>${esc(option)}</option>`).join('')}</select></label>`;
                  if(type==='textarea')return `<label class="ka-field ka-wide"><span>${label}</span><textarea name="${key}" rows="3" placeholder="Add details…">${esc(current)}</textarea></label>`;
                  return `<label class="ka-field ${width==='wide'?'ka-wide':''}"><span>${label}</span><input name="${key}" type="${type||'text'}" value="${esc(current)}" ${['year','make','model','price','odometer'].includes(key)?'required':''}></label>`;
                }).join('')}
              </div></div>
              <div class="ka-form-section"><h3><span>02</span> Vehicle photos</h3><p class="ka-form-hint">Add auction photos and restored vehicle photos. You can select multiple images at once.</p>
                <div class="ka-upload-block"><label class="ka-upload-label" for="ka-after"><span class="ka-upload-icon">＋</span><span><b>After-repair photos</b><small>Current / restored vehicle condition</small></span><input type="file" id="ka-after" accept="image/*" multiple></label>${thumbnails('after')}</div>
                <div class="ka-upload-block"><label class="ka-upload-label" for="ka-before"><span class="ka-upload-icon">＋</span><span><b>Before / auction photos</b><small>Original auction condition</small></span><input type="file" id="ka-before" accept="image/*" multiple></label>${thumbnails('before')}</div>
              </div>
              <p class="ka-form-message" id="ka-form-message" aria-live="polite"></p>
              <footer class="ka-modal-actions"><button type="button" class="ka-secondary" id="ka-cancel">Cancel</button><button type="submit" class="ka-primary" id="ka-save">Save vehicle</button></footer>
            </form>
          </section>`;
        document.body.appendChild(modal);
        const close=()=>modal.remove();
        $('#ka-close').onclick=close; $('#ka-cancel').onclick=close;
        modal.addEventListener('click',event=>{
          if(event.target===modal)close();
          const remove=event.target.closest('[data-remove-photo]');
          if(remove){const key=remove.dataset.removePhoto;photos[key].splice(Number(remove.dataset.index),1);modal.querySelector('#photos-'+key).outerHTML=thumbnails(key);return;}const move=event.target.closest('[data-move-photo]');if(move){const key=move.dataset.movePhoto,index=Number(move.dataset.index),next=index+Number(move.dataset.dir);if(next>=0&&next<photos[key].length){[photos[key][index],photos[key][next]]=[photos[key][next],photos[key][index]];modal.querySelector('#photos-'+key).outerHTML=thumbnails(key);}}
        });
        async function upload(input,key){
          if(!input.files.length)return;
          if(typeof CLOUDINARY==='undefined'||!CLOUDINARY.cloudName||!CLOUDINARY.preset)throw new Error('Cloudinary configuration is missing. Check js/firebase-config.js.');
          for(const file of input.files){
            $('#ka-form-message').textContent='Uploading '+file.name+'…';
            const body=new FormData();body.append('file',file);body.append('upload_preset',CLOUDINARY.preset);
            const response=await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`,{method:'POST',body});
            const result=await response.json();
            if(!response.ok||!result.secure_url)throw new Error(result.error?.message||'Photo upload failed.');
            photos[key].push(result.secure_url);
          }
          input.value='';modal.querySelector('#photos-'+key).outerHTML=thumbnails(key);
        }
        $('#ka-vehicle-form').onsubmit=async event=>{
          event.preventDefault();const save=$('#ka-save');save.disabled=true;save.textContent='Saving…';
          try{
            await upload($('#ka-after'),'after');await upload($('#ka-before'),'before');
            const data=Object.fromEntries(new FormData(event.currentTarget));
            ['year','price','estRetail','odometer','cylinders','doors'].forEach(key=>{data[key]=data[key]===''?null:Number(data[key]);});
            const vehicle={...data,before:photos.before,after:photos.after,sample:false};
            if(editingCar){await Store.updateDoc(Store.doc(db,'cars',editingCar.id),vehicle);try{await Store.addDoc(Store.collection(db,'activityLogs'),{action:'Edited vehicle',detail:[vehicle.year,vehicle.make,vehicle.model].filter(Boolean).join(' '),actor:Auth.getAuth(app).currentUser?.email||'Administrator',createdAt:Date.now()});}catch(logError){console.warn('Activity log not saved:',logError);}}
            else {await Store.addDoc(collection,{...vehicle,createdAt:Date.now()});try{await Store.addDoc(Store.collection(db,'activityLogs'),{action:'Added vehicle',detail:[vehicle.year,vehicle.make,vehicle.model].filter(Boolean).join(' '),actor:Auth.getAuth(app).currentUser?.email||'Administrator',createdAt:Date.now()});}catch(logError){console.warn('Activity log not saved:',logError);}}
            close();await refresh();
          }catch(error){$('#ka-form-message').textContent='Could not save vehicle: '+error.message;console.error(error);save.disabled=false;save.textContent='Save vehicle';}
        };
        document.addEventListener('keydown',function closeOnEscape(event){if(event.key==='Escape'&&document.body.contains(modal)){close();document.removeEventListener('keydown',closeOnEscape);}});
      }
    }catch(error){
      console.error('Kenzora admin initialization failed:',error);
      root.innerHTML=`<div class="ka-setup"><h2>Dashboard could not start</h2><p>${esc(error.message||error)}</p><button class="ka-primary" onclick="location.reload()">Reload dashboard</button></div>`;
    }
  })();
})();+money(amount),actor:Auth.getAuth(app).currentUser?.email||'Administrator',createdAt:Date.now()});}catch(logError){console.warn('Activity log not saved:',logError);}
                await refresh();window.dispatchEvent(new Event('ka-admin-data-changed'));
              }catch(error){alert('Could not mark vehicle as sold. Check your Firebase administrator UID and Firestore cars write rule. Details: '+error.message);}
            }
            return;
          }
          if(action==='delete'&&confirm('Delete this vehicle permanently? This cannot be undone.')){
            try{await Store.deleteDoc(Store.doc(db,'cars',car.id));try{await Store.addDoc(Store.collection(db,'activityLogs'),{action:'Deleted vehicle',detail:[car.year,car.make,car.model].filter(Boolean).join(' '),actor:Auth.getAuth(app).currentUser?.email||'Administrator',createdAt:Date.now()});}catch(logError){console.warn('Activity log not saved:',logError);}await refresh();}
            catch(error){alert('Could not delete vehicle: '+error.message);}
          }
        };
      }

      function thumbnails(key) {
        return `<div class="ka-photo-grid" id="photos-${key}">${photos[key].map((url,index)=>`<div class="ka-photo-thumb"><img src="${esc(imageUrl(url,220))}" alt="Vehicle photo"><span class="ka-photo-order">${index+1}</span><div class="ka-photo-controls"><button type="button" data-move-photo="${key}" data-index="${index}" data-dir="-1" aria-label="Move photo left" ${index===0?'disabled':''}>←</button><button type="button" data-move-photo="${key}" data-index="${index}" data-dir="1" aria-label="Move photo right" ${index===photos[key].length-1?'disabled':''}>→</button><button type="button" data-remove-photo="${key}" data-index="${index}" aria-label="Remove photo">×</button></div></div>`).join('')}</div>`;
      }

      function openVehicleForm(car) {
        editingCar=car; photos={before:[...(car?.before||[])],after:[...(car?.after||[])]};
        const value=car||{status:'available',title:'Rebuilt',transmission:'Automatic',fuel:'Gasoline',hasKey:'Yes',vehicleType:'Automobile'};
        const modal=document.createElement('div'); modal.className='ka-modal';
        modal.innerHTML=`
          <section class="ka-modal-card" role="dialog" aria-modal="true" aria-labelledby="ka-form-title">
            <header class="ka-modal-head"><div><span class="ka-eyebrow">VEHICLE DETAILS</span><h2 id="ka-form-title">${car?'Edit vehicle':'Add a vehicle'}</h2><p>Enter the details customers will see in your inventory.</p></div><button type="button" class="ka-close" id="ka-close" aria-label="Close">×</button></header>
            <form id="ka-vehicle-form">
              <div class="ka-form-section"><h3><span>01</span> Basic information</h3><div class="ka-form-grid">
                ${fields.map(([key,label,type,width])=>{
                  const current=value[key]??'';
                  if(Array.isArray(type))return `<label class="ka-field"><span>${label}</span><select name="${key}">${type.map(option=>`<option value="${esc(option)}" ${current===option?'selected':''}>${esc(option)}</option>`).join('')}</select></label>`;
                  if(type==='textarea')return `<label class="ka-field ka-wide"><span>${label}</span><textarea name="${key}" rows="3" placeholder="Add details…">${esc(current)}</textarea></label>`;
                  return `<label class="ka-field ${width==='wide'?'ka-wide':''}"><span>${label}</span><input name="${key}" type="${type||'text'}" value="${esc(current)}" ${['year','make','model','price','odometer'].includes(key)?'required':''}></label>`;
                }).join('')}
              </div></div>
              <div class="ka-form-section"><h3><span>02</span> Vehicle photos</h3><p class="ka-form-hint">Add auction photos and restored vehicle photos. You can select multiple images at once.</p>
                <div class="ka-upload-block"><label class="ka-upload-label" for="ka-after"><span class="ka-upload-icon">＋</span><span><b>After-repair photos</b><small>Current / restored vehicle condition</small></span><input type="file" id="ka-after" accept="image/*" multiple></label>${thumbnails('after')}</div>
                <div class="ka-upload-block"><label class="ka-upload-label" for="ka-before"><span class="ka-upload-icon">＋</span><span><b>Before / auction photos</b><small>Original auction condition</small></span><input type="file" id="ka-before" accept="image/*" multiple></label>${thumbnails('before')}</div>
              </div>
              <p class="ka-form-message" id="ka-form-message" aria-live="polite"></p>
              <footer class="ka-modal-actions"><button type="button" class="ka-secondary" id="ka-cancel">Cancel</button><button type="submit" class="ka-primary" id="ka-save">Save vehicle</button></footer>
            </form>
          </section>`;
        document.body.appendChild(modal);
        const close=()=>modal.remove();
        $('#ka-close').onclick=close; $('#ka-cancel').onclick=close;
        modal.addEventListener('click',event=>{
          if(event.target===modal)close();
          const remove=event.target.closest('[data-remove-photo]');
          if(remove){const key=remove.dataset.removePhoto;photos[key].splice(Number(remove.dataset.index),1);modal.querySelector('#photos-'+key).outerHTML=thumbnails(key);return;}const move=event.target.closest('[data-move-photo]');if(move){const key=move.dataset.movePhoto,index=Number(move.dataset.index),next=index+Number(move.dataset.dir);if(next>=0&&next<photos[key].length){[photos[key][index],photos[key][next]]=[photos[key][next],photos[key][index]];modal.querySelector('#photos-'+key).outerHTML=thumbnails(key);}}
        });
        async function upload(input,key){
          if(!input.files.length)return;
          if(typeof CLOUDINARY==='undefined'||!CLOUDINARY.cloudName||!CLOUDINARY.preset)throw new Error('Cloudinary configuration is missing. Check js/firebase-config.js.');
          for(const file of input.files){
            $('#ka-form-message').textContent='Uploading '+file.name+'…';
            const body=new FormData();body.append('file',file);body.append('upload_preset',CLOUDINARY.preset);
            const response=await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`,{method:'POST',body});
            const result=await response.json();
            if(!response.ok||!result.secure_url)throw new Error(result.error?.message||'Photo upload failed.');
            photos[key].push(result.secure_url);
          }
          input.value='';modal.querySelector('#photos-'+key).outerHTML=thumbnails(key);
        }
        $('#ka-vehicle-form').onsubmit=async event=>{
          event.preventDefault();const save=$('#ka-save');save.disabled=true;save.textContent='Saving…';
          try{
            await upload($('#ka-after'),'after');await upload($('#ka-before'),'before');
            const data=Object.fromEntries(new FormData(event.currentTarget));
            ['year','price','estRetail','odometer','cylinders','doors'].forEach(key=>{data[key]=data[key]===''?null:Number(data[key]);});
            const vehicle={...data,before:photos.before,after:photos.after,sample:false};
            if(editingCar){await Store.updateDoc(Store.doc(db,'cars',editingCar.id),vehicle);try{await Store.addDoc(Store.collection(db,'activityLogs'),{action:'Edited vehicle',detail:[vehicle.year,vehicle.make,vehicle.model].filter(Boolean).join(' '),actor:Auth.getAuth(app).currentUser?.email||'Administrator',createdAt:Date.now()});}catch(logError){console.warn('Activity log not saved:',logError);}}
            else {await Store.addDoc(collection,{...vehicle,createdAt:Date.now()});try{await Store.addDoc(Store.collection(db,'activityLogs'),{action:'Added vehicle',detail:[vehicle.year,vehicle.make,vehicle.model].filter(Boolean).join(' '),actor:Auth.getAuth(app).currentUser?.email||'Administrator',createdAt:Date.now()});}catch(logError){console.warn('Activity log not saved:',logError);}}
            close();await refresh();
          }catch(error){$('#ka-form-message').textContent='Could not save vehicle: '+error.message;console.error(error);save.disabled=false;save.textContent='Save vehicle';}
        };
        document.addEventListener('keydown',function closeOnEscape(event){if(event.key==='Escape'&&document.body.contains(modal)){close();document.removeEventListener('keydown',closeOnEscape);}});
      }
    }catch(error){
      console.error('Kenzora admin initialization failed:',error);
      root.innerHTML=`<div class="ka-setup"><h2>Dashboard could not start</h2><p>${esc(error.message||error)}</p><button class="ka-primary" onclick="location.reload()">Reload dashboard</button></div>`;
    }
  })();
})();