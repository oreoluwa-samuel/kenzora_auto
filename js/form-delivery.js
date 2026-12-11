/* Kenzora Auto public forms: save customer records to Firestore first, then notify by email. */
(()=> {
 const cfg=typeof FIREBASE_CONFIG!=='undefined'?FIREBASE_CONFIG:null;
 const V='10.12.2',fb=n=>import('https://www.gstatic.com/firebasejs/'+V+'/firebase-'+n+'.js');
 let dbPromise;
 async function getDb(){
  if(!cfg)throw new Error('The customer enquiry service is not configured. Please contact Kenzora Auto directly.');
  if(!dbPromise)dbPromise=Promise.all([fb('app'),fb('firestore')]).then(([A,F])=>{
   const app=A.getApps().length?A.getApp():A.initializeApp(cfg);
   return {db:F.getFirestore(app),F};
  });
  return dbPromise;
 }
 async function saveRecord(record){
  const {db,F}=await getDb();
  await F.addDoc(F.collection(db,'enquiries'),record);
 }
 async function notify(payload){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{
   const response=await fetch('https://formsubmit.co/ajax/horeoluwahorlaiya@gmail.com',{
    method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify(payload),signal:controller.signal
   });
   let result={};try{result=await response.json()}catch(_){}
   if(!response.ok||String(result.success)!=='true')throw new Error(result.message||'Email notification was not confirmed.');
  }finally{clearTimeout(timer)}
 }
 const statusNode=form=>form.querySelector('.msg')||form.querySelector('[aria-live="polite"]');
 function setBusy(form,busy){
  const button=form.querySelector('button[type="submit"]');if(!button)return;
  if(busy){if(!button.disabled)button.dataset.originalLabel=button.textContent;button.disabled=true;button.classList.add('is-submitting');button.setAttribute('aria-busy','true')}
  else{button.disabled=false;button.classList.remove('is-submitting');button.removeAttribute('aria-busy');if(button.dataset.originalLabel)button.textContent=button.dataset.originalLabel}
 }
 function common(data,source,details,message){
  return {name:String(data.name||''),email:String(data.email||''),phone:String(data.phone||''),message:String(message||data.message||'Customer enquiry'),vehicleId:String(data.vehicleId||''),vehicleName:String(data.vehicleName||''),vehiclePrice:data.vehiclePrice==null||data.vehiclePrice===''?null:Number(data.vehiclePrice)||null,status:'pending',createdAt:Date.now(),source,details:details||{}};
 }
 async function sendNotification(payload){
  return notify(payload);
 }
 function success(form,notice){
  const node=statusNode(form);
  if(node)node.textContent='Your message has been successfully submitted. Thank you for contacting Kenzora Auto. We’ll get back to you soon.'+(notice?' '+notice:'');
  form.reset();
 }
 function error(form,error){
  const node=statusNode(form);if(node)node.textContent=error?.message||'We could not save your request. Please try again or contact horeoluwahorlaiya@gmail.com.';
 }
 document.querySelectorAll('form[data-mail]').forEach(form=>form.addEventListener('submit',async event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(form).entries()),node=statusNode(form);
  if(node)node.textContent='';
  setBusy(form,true);
  try{
   const isSignup=form.closest('body')&&(location.pathname.toLowerCase().endsWith('/signup.html')||location.pathname.toLowerCase().endsWith('/signup'));
   const isBooking=form.closest('#book-viewing');
   const isInvestment=form.id==='investment-interest-form';
   const isVehicleSpec=form.id==='vehicle-spec-form';
   const source=isSignup?'signup':isBooking?'book-viewing':'contact';
   const details={};
   if(isSignup){
    details.consent=form.querySelector('[name="consent"]')?.checked===true;
    if(!details.consent)throw new Error('Please confirm that you would like to receive updates.');
   }
   if(isBooking){
    details.preferredDate=String(data['preferred date']||'');
    details.preferredTime=String(data['preferred time']||'');
    details.vehicle=String(data.vehicle||'');
   }else if(isInvestment){
    details.subject='Investment enquiry';
   }else if(isVehicleSpec){
    details.subject='Vehicle specification request';
    details.make=String(data.make||'');details.model=String(data.model||'');details.trim=String(data.trim||'');
    details.colour=String(data.colour||'');details.budgetUSD=Number(data.budget)||null;
    details.additionalNotes=String(data.message||'');
   }else if(!isSignup){
    details.subject=String(data.subject||'General enquiry');
   }
   const message=isSignup?'Customer requested Kenzora Auto updates.':isBooking?(data.message||'Customer requested a vehicle viewing.'):isInvestment?('Proposed investment amount (USD): '+String(data.investmentAmount||'Not provided')+'\n\nQuestions: '+String(data.message||'No additional questions provided.')):isVehicleSpec?('Vehicle request: '+[data.make,data.model,data.trim,data.colour].filter(Boolean).join(' ')+'\nBudget (USD): '+String(data.budget||'Not provided')+'\nAdditional details: '+String(data.message||'None provided.')):data.message;
   const record=common(data,source,details,message);
   await saveRecord(record);
   const subject=isSignup?'New Kenzora Auto signup':isBooking?'New Book a Viewing request':isInvestment?'New Kenzora Auto investment enquiry':isVehicleSpec?'New Kenzora Auto vehicle specification request':'New Kenzora Auto website enquiry';
   try{
    await sendNotification({...data,_subject:subject,_replyto:data.email||''});
    success(form);
   }catch(emailError){
    console.error('Kenzora email notification failed after Firebase save:',emailError);
    success(form,'Your request is saved in our system, but the email notification could not be confirmed. Our team can still see it.');
   }
  }catch(err){console.error('Kenzora form submission:',err);error(form,err)}
  finally{setBusy(form,false)}
 }));
 const sell=document.querySelector('#sell-form');
 if(sell)sell.addEventListener('submit',async event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(sell).entries()),files=[...(sell.querySelector('#photos')?.files||[])];
  const node=statusNode(sell);if(node)node.textContent='';
  setBusy(sell,true);
  try{
   const links=[];
   if(files.length){
    if(typeof CLOUDINARY==='undefined'||!CLOUDINARY.cloudName||!CLOUDINARY.preset)throw new Error('Photo upload is not configured. Please try again without photos or contact our team.');
    for(const file of files){
     const fd=new FormData();fd.append('file',file);fd.append('upload_preset',CLOUDINARY.preset);
     const up=await fetch('https://api.cloudinary.com/v1_1/'+CLOUDINARY.cloudName+'/image/upload',{method:'POST',body:fd});
     const result=await up.json();if(!up.ok||!result.secure_url)throw new Error('A vehicle photo could not be uploaded. Please try again.');
     links.push(result.secure_url);
    }
   }
   const details={
    address:String(data.Address||''),city:String(data.City||''),state:String(data['State or region']||''),
    postalCode:String(data['Postal code']||''),country:String(data.Country||''),year:String(data.Year||''),
    make:String(data.Make||''),model:String(data.Model||''),trim:String(data.Trim||''),
    mileage:String(data.Mileage||''),vin:String(data.VIN||''),titleStatus:String(data['Title status']||''),
    askingPrice:String(data['Asking price USD']||''),photos:links
   };
   const message=[data['Damage and problems'],data['Additional details']].filter(Boolean).join('\n\n');
   const record=common({name:data['Full name'],email:data.Email,phone:data.Phone},'sell-your-car',details,message||'Vehicle sale enquiry');
   await saveRecord(record);
   try{
    await sendNotification({...data,photos:links.join('\n'),_subject:'Kenzora Auto — Vehicle sale enquiry',_replyto:data.Email||''});
    success(sell,'',links.length?' Your vehicle photos were uploaded and attached to your enquiry.':'');
   }catch(emailError){
    console.error('Kenzora sell-your-car email notification failed after Firebase save:',emailError);
    success(sell,'Your vehicle details are saved, but the email notification could not be confirmed. Our team can still see your enquiry.');
   }
  }catch(err){console.error('Kenzora vehicle sale submission:',err);error(sell,err)}
  finally{setBusy(sell,false)}
 });
})();