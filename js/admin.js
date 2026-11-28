// Kenzora admin: Firebase login + add / edit / sold / delete cars, photos via Cloudinary
const FB_VER='10.12.2',FB=m=>import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${m}.js`);
const $=s=>document.querySelector(s),root=$('#app');
const F=[['year','Year','number'],['make','Make'],['model','Model'],['trim','Trim'],['price','Our price (USD)','number'],['estRetail','Estimated retail value (USD)','number'],['odometer','Odometer (miles)','number'],['primaryDamage','Primary damage'],['secondaryDamage','Secondary damage'],['cylinders','Cylinders','number'],['engine','Engine type (e.g. 4.4L V8)'],['color','Color'],['interiorColor','Interior color'],['transmission','Transmission',['Automatic','Manual']],['vehicleType','Vehicle type',['Automobile','SUV','Truck','Van']],['drivetrain','Drivetrain',['FWD','RWD','AWD','4WD']],['fuel','Fuel',['Gasoline','Hybrid','Diesel','Electric']],['body','Body style'],['doors','Doors','number'],['hasKey','Has key',['Yes','No']],['title','Title status',['Rebuilt','Salvage']],['stock','Stock #'],['vin','VIN'],['location','Location'],['status','Status',['available','sold','draft']],['highlights','Highlights (e.g. Run and Drive)','text','w'],['repair','Repair work done','textarea','w'],['notes','Notes','textarea','w']];
if(!FIREBASE_CONFIG){root.innerHTML='<div class="adm-login"><h2>Setup needed</h2><p>Open <code>js/firebase-config.js</code> and paste your Firebase config. See README-ADMIN.txt.</p></div>'}
else(async()=>{
  const {initializeApp}=await FB('app'),A=await FB('auth'),S=await FB('firestore');
  const app=initializeApp(FIREBASE_CONFIG),auth=A.getAuth(app),db=S.getFirestore(app),col=S.collection(db,'cars');
  let cars=[],edit=null,ph={before:[],after:[]};
  A.onAuthStateChanged(auth,u=>u?list():login());
  const login=()=>{root.innerHTML=`<form class="adm-login" id="lf"><h2>Admin login</h2><input name="e" type="email" placeholder="Email" required><input name="p" type="password" placeholder="Password" required><button class="btn">Log in</button><p class="msg" id="lm"></p></form>`;
    $('#lf').onsubmit=async e=>{e.preventDefault();try{await A.signInWithEmailAndPassword(auth,e.target.e.value,e.target.p.value)}catch{$('#lm').textContent='Wrong email or password.'}}};
  const list=async()=>{
    const s=await S.getDocs(col);cars=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    root.innerHTML=`<div class="adm"><div class="adm-bar"><h2>Inventory (${cars.length})</h2><div><button class="btn" id="add">+ Add car</button> <button class="btn out" id="out">Log out</button></div></div><div class="tw"><table><tr><th></th><th>Car</th><th>Price</th><th>Status</th><th></th></tr>${cars.map(c=>`<tr><td>${(c.after||c.before||[])[0]?`<img src="${cl((c.after&&c.after[0])||c.before[0],200)}">`:''}</td><td>${c.year} ${c.make} ${c.model} ${c.trim||''}<br><small>${c.stock||''}</small></td><td>$${Number(c.price||0).toLocaleString()}</td><td>${c.status}</td><td class="act"><button data-a="edit" data-i="${c.id}">Edit</button><button data-a="sold" data-i="${c.id}">${c.status=='sold'?'Relist':'Mark sold'}</button><button class="del" data-a="del" data-i="${c.id}">Delete</button></td></tr>`).join('')}</table></div></div>`;
    $('#add').onclick=()=>form(null);$('#out').onclick=()=>A.signOut(auth);
    root.querySelector('table').onclick=async e=>{const a=e.target.dataset.a,c=cars.find(x=>x.id===e.target.dataset.i);if(!a)return;
      if(a=='edit')form(c);if(a=='sold'){await S.updateDoc(S.doc(db,'cars',c.id),{status:c.status=='sold'?'available':'sold'});list()}
      if(a=='del'&&confirm('Delete this car permanently? Use "Mark sold" to keep a record.')){await S.deleteDoc(S.doc(db,'cars',c.id));list()}};
  };
  const thumbs=k=>`<div class="thumbs" id="t-${k}">${ph[k].map((u,i)=>`<div><img src="${cl(u,200)}"><b data-k="${k}" data-i="${i}">×</b></div>`).join('')}</div>`;
  const form=c=>{edit=c;ph={before:[...(c?.before||[])],after:[...(c?.after||[])]};const v=c||{status:'available',title:'Rebuilt',transmission:'Automatic',fuel:'Gasoline',hasKey:'Yes',vehicleType:'Automobile'};
    const m=document.createElement('div');m.className='modal';
    m.innerHTML=`<div><h2>${c?'Edit car':'Add car'}</h2><form id="cf"><div class="adm-form">${F.map(([k,l,t,w])=>Array.isArray(t)?`<label>${l}<select name="${k}">${t.map(o=>`<option ${v[k]==o?'selected':''}>${o}</option>`).join('')}</select></label>`:t=='textarea'?`<label class="w">${l}<textarea name="${k}" rows="2">${v[k]||''}</textarea></label>`:`<label class="${w||''}">${l}<input name="${k}" type="${t||'text'}" value="${v[k]??''}" ${['year','make','model','price','odometer'].includes(k)?'required':''}></label>`).join('')}
    <label class="w">After-repair photos (select several)<input type="file" id="fa" accept="image/*" multiple></label><div class="w">${thumbs('after')}</div>
    <label class="w">Before / auction photos (select several)<input type="file" id="fb" accept="image/*" multiple></label><div class="w">${thumbs('before')}</div></div>
    <p class="msg" id="fm"></p><p><button class="btn">Save car</button> <button type="button" class="btn out" id="cx">Cancel</button></p></form></div>`;
    document.body.appendChild(m);$('#cx').onclick=()=>m.remove();
    m.addEventListener('click',e=>{const k=e.target.dataset.k;if(k){ph[k].splice(+e.target.dataset.i,1);$('#t-'+k).outerHTML=thumbs(k)}});
    const up=async(inp,k)=>{for(const f of inp.files){$('#fm').textContent='Uploading '+f.name+'…';const d=new FormData();d.append('file',f);d.append('upload_preset',CLOUDINARY.preset);
      const r=await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY.cloudName}/image/upload`,{method:'POST',body:d}).then(r=>r.json());if(!r.secure_url)throw new Error(r.error?.message||'Upload failed');ph[k].push(r.secure_url)}inp.value='';$('#t-'+k).outerHTML=thumbs(k)};
    $('#cf').onsubmit=async e=>{e.preventDefault();try{await up($('#fa'),'after');await up($('#fb'),'before');
      const o=Object.fromEntries(new FormData(e.target));['year','price','estRetail','odometer','cylinders','doors'].forEach(k=>o[k]=o[k]===''?null:Number(o[k]));delete o['']; 
      const data={...o,before:ph.before,after:ph.after,sample:false};
      if(edit)await S.updateDoc(S.doc(db,'cars',edit.id),data);else await S.addDoc(col,{...data,createdAt:Date.now()});
      m.remove();list()}catch(err){$('#fm').textContent='Error: '+err.message}};
  };
})();
