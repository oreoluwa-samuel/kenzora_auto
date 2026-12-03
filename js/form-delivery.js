/* Background form delivery to Kenzora Auto. FormSubmit requires one-time inbox activation. */
(()=> {
 const endpoint='https://formsubmit.co/ajax/horeoluwahorlaiya@gmail.com';
 async function send(payload){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),20000);
  let response;
  try{
   response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),signal:controller.signal});
  }catch(error){
   if(error.name==='AbortError') throw new Error('The email service took too long to respond. Please try again, or email horeoluwahorlaiya@gmail.com directly.');
   throw new Error('Could not connect to the email service. Please check your connection and try again, or email horeoluwahorlaiya@gmail.com directly.');
  }finally{clearTimeout(timeout)}
  let result={};try{result=await response.json()}catch(_){}
  if(!response.ok||String(result.success)!=='true') throw new Error(result.message||'The message could not be submitted. Please try again or email horeoluwahorlaiya@gmail.com.');
  return result;
 }
 function statusNode(form){return form.querySelector('.msg')||form.querySelector('[aria-live="polite"]')}
 function setBusy(form,busy,label){
  const button=form.querySelector('button[type="submit"]');if(!button)return;
  if(busy){button.dataset.originalLabel=button.textContent;button.disabled=true;button.textContent=label||'Sending…'}
  else{button.disabled=false;button.textContent=button.dataset.originalLabel||'Send'}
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
  if(message)message.textContent='Sending your message securely…';
  setBusy(form,true,'Sending…');
  try{
   const subject=data.subject||'Website enquiry';
   await send({...data,_subject:'Kenzora Auto — '+subject,_replyto:data.email||''});
   if(message)message.textContent='Thank you — your message has been sent to Kenzora Auto. Our team will get back to you.';
   form.reset();
  }catch(error){console.error('Kenzora form delivery:',error);if(message)message.textContent=activationMessage(error)}
  finally{setBusy(form,false)}
 }));
 const sell=document.querySelector('#sell-form');
 if(sell)sell.addEventListener('submit',async event=>{
  event.preventDefault();
  const message=statusNode(sell),data=Object.fromEntries(new FormData(sell).entries()),files=[...(sell.querySelector('#photos')?.files||[])];
  if(message)message.textContent='Preparing your vehicle enquiry…';
  setBusy(sell,true,'Sending…');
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
   if(message)message.textContent='Thank you — your vehicle enquiry has been sent to Kenzora Auto.'+(links.length?' Your photos were attached as secure links.':'');
   sell.reset();
  }catch(error){console.error('Kenzora vehicle sale form:',error);if(message)message.textContent=activationMessage(error)}
  finally{setBusy(sell,false)}
 });
})();