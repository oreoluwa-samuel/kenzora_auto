/* Customer enquiries from individual vehicle pages: save to Firestore first, then notify by email. */
(()=> {
 const cfg=typeof FIREBASE_CONFIG!=='undefined'?FIREBASE_CONFIG:null;
 const V='10.12.2',fb=n=>import('https://www.gstatic.com/firebasejs/'+V+'/firebase-'+n+'.js');
 const root=document.querySelector('#vehicle-detail');if(!root)return;
 let dbPromise;
 async function saveRecord(record){
  if(!cfg)throw new Error('The customer enquiry service is not configured. Please contact Kenzora Auto directly.');
  if(!dbPromise)dbPromise=Promise.all([fb('app'),fb('firestore')]).then(([A,F])=>{
   const app=A.getApps().length?A.getApp():A.initializeApp(cfg);
   return {db:F.getFirestore(app),F};
  });
  const {db,F}=await dbPromise;
  await F.addDoc(F.collection(db,'enquiries'),record);
 }
 async function notify(payload){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{
   const response=await fetch('https://formsubmit.co/ajax/horeoluwahorlaiya@gmail.com',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
   let result={};try{result=await response.json()}catch(_){}
   if(!response.ok||String(result.success)!=='true')throw new Error(result.message||'Email notification was not confirmed.');
   return result;
  }finally{clearTimeout(timer)}
 }
 function mount(){
  const side=root.querySelector('.dside');if(!side||side.querySelector('#ka-public-enquiry'))return;
  const vehicle=root.querySelector('.dhead h1')?.textContent?.trim()||'Vehicle enquiry';
  const price=root.querySelector('.dprice b')?.textContent?.replace(/[^0-9.]/g,'')||'';
  const id=new URLSearchParams(location.search).get('id')||'';
  const form=document.createElement('form');form.id='ka-public-enquiry';form.className='ka-public-enquiry';
  form.innerHTML='<h3>Enquire about this vehicle</h3><p>Leave your details and our team will follow up with you.</p><label>Full name<input name="name" autocomplete="name" required></label><label>Email address<input name="email" type="email" autocomplete="email" required></label><label>Phone number<input name="phone" type="tel" autocomplete="tel"></label><label>Message<textarea name="message" rows="4" required placeholder="I am interested in this vehicle…"></textarea></label><button type="submit">Send enquiry</button><small class="ka-public-status" aria-live="polite"></small>';
  side.appendChild(form);
  form.onsubmit=async e=>{
   e.preventDefault();
   const button=form.querySelector('button'),status=form.querySelector('.ka-public-status'),data=Object.fromEntries(new FormData(form));
   button.disabled=true;button.classList.add('is-submitting');button.setAttribute('aria-busy','true');status.textContent='';
   try{
    const record={name:String(data.name||''),email:String(data.email||''),phone:String(data.phone||''),message:String(data.message||''),vehicleId:String(id),vehicleName:String(vehicle),vehiclePrice:Number(price)||null,status:'pending',createdAt:Date.now(),source:'vehicle-detail',details:{}};
    await saveRecord(record);
    let emailNote='';
    try{
     await notify({...data,vehicleName:vehicle,vehicleId:id,vehiclePrice:Number(price)||'',_subject:'Kenzora Auto — Vehicle enquiry: '+vehicle,_replyto:data.email});
    }catch(emailError){
     console.error('Kenzora vehicle email notification failed after Firebase save:',emailError);
     emailNote=' Your enquiry is saved, but the email notification could not be sent right now. Our team can still see your request.';
    }
    status.textContent='Your message has been successfully submitted. Thank you for contacting Kenzora Auto. We’ll get back to you soon.'+emailNote;
    form.reset();
   }catch(err){console.error('Kenzora vehicle enquiry:',err);status.textContent=err.message||'We could not save your enquiry. Please try again or email horeoluwahorlaiya@gmail.com.';}
   finally{button.disabled=false;button.classList.remove('is-submitting');button.removeAttribute('aria-busy');button.textContent='Send enquiry';}
  };
 }
 new MutationObserver(mount).observe(root,{childList:true,subtree:true});mount();
})();