/* Background form delivery to Kenzora Auto. FormSubmit requires one-time inbox activation. */
(()=> {
 const endpoint='https://formsubmit.co/ajax/horeoluwahorlaiya@gmail.com';
 async function send(payload){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),60000);
  let response;
  try{
   response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
  }catch(error){
   if(error.name==='AbortError') throw new Error('We could not confirm whether your message was received. Please avoid submitting again immediately. If you need help, contact horeoluwahorlaiya@gmail.com.');
   throw new Error('Could not connect to the email service. Please check your connection and try again, or email horeoluwahorlaiya@gmail.com directly.');
  }finally{clearTimeout(timeout)}
  let result={};try{result=await response.json()}catch(_){}
  if(!response.ok||String(result.success)!=='true') throw new Error(result.message||'The message could not be submitted. Please try again or email horeoluwahorlaiya@gmail.com.');
  return result;
 }
 function statusNode(form){return form.querySelector('.msg')||form.querySelector('[aria-live="polite"]')}
 function setBusy(form,busy,label){
  const button=form.querySelector('button[type="submit"]');if(!button)return;
  if(busy){if(!button.disabled)button.dataset.originalLabel=button.textContent;button.disabled=true;button.classList.add('is-submitting');button.setAttribute('aria-busy','true')}
  else{button.disabled=false;button.classList.remove('is-submitting');button.removeAttribute('aria-busy');if(button.dataset.originalLabel)button.textContent=button.dataset.originalLabel}
 }
 function activationMessage(error){
  const m=String(error.message||error);
  if(/activat|confirm/i.test(m)) return 'One-time setup: check horeoluwahorlaiya@gmail.com for FormSubmit’s activation email and confirm the form. No enquiry has been marked as sent yet.';
  return m;
 }
 document.querySelectorAll('form[data-mail]').forEach(form=>form.addEventListener('submit',async event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(form).entries());
  const message=statusNode(form);
  if(message)message.textContent='';
  setBusy(form,true);
  try{
   const subject=data.subject||'Website enquiry';
   await send({...data,_subject:'Kenzora Auto — '+subject,_replyto:data.email||''});
   if(message)message.textContent='Your message has been successfully submitted. Thank you for contacting Kenzora Auto. We’ll get back to you soon.';
   form.reset();
  }catch(error){console.error('Kenzora form delivery:',error);if(message)message.textContent=activationMessage(error)}
  finally{setBusy(form,false)}
 }));
 const sell=document.querySelector('#sell-form');
 if(sell)sell.addEventListener('submit',async event=>{
  event.preventDefault();
  const message=statusNode(sell),data=Object.fromEntries(new FormData(sell).entries()),files=[...(sell.querySelector('#photos')?.files||[])];
  if(message)message.textContent='';
  setBusy(sell,true);
  try{
   const links=[];
   if(files.length){
    if(typeof CLOUDINARY==='undefined'||!CLOUDINARY.cloudName||!CLOUDINARY.preset) throw new Error('Photo upload is not configured. Please remove the selected photos and email them separately to horeoluwahorlaiya@gmail.com.');
    for(const file of files){
     const fd=new FormData();fd.append('file',file);fd.append('upload_preset',CLOUDINARY.preset);
     const up=await fetch('https://api.cloudinary.com/v1_1/'+CLOUDINARY.cloudName+'/image/upload',{method:'POST',body:fd});
     const result=await up.json();if(!up.ok||!result.secure_url)throw new Error('A vehicle photo could not be uploaded. Please try again.');
     links.push(result.secure_url);
    }
   }
   await send({...data,photos:links.join('\n'),_subject:'Kenzora Auto — Vehicle sale enquiry',_replyto:data.Email||''});
   if(message)message.textContent='Your message has been successfully submitted. Thank you for contacting Kenzora Auto. We’ll get back to you soon.'+(links.length?' Your photos were attached as secure links.':'');
   sell.reset();
  }catch(error){console.error('Kenzora vehicle sale form:',error);if(message)message.textContent=activationMessage(error)}
  finally{setBusy(sell,false)}
 });
})();