// Mobile menu
const burger=document.querySelector('.burger'),menu=document.querySelector('nav ul');
if(burger)burger.addEventListener('click',()=>{const open=menu.classList.toggle('open');burger.setAttribute('aria-expanded',String(open));});
// Scroll reveal
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.rv').forEach(el=>io.observe(el));
// Inventory brand filter
document.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{
  document.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));c.classList.add('on');
  document.querySelectorAll('[data-brand]').forEach(card=>card.classList.toggle('hide',c.dataset.f!=='all'&&card.dataset.brand!==c.dataset.f));
}));
// Forms: validate, then open the visitor's email app addressed to Kenzora Auto
document.querySelectorAll('form[data-mail]').forEach(f=>f.addEventListener('submit',e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(f)),m=f.querySelector('.msg');
  if(!/^\S+@\S+\.\S+$/.test(d.email||'')){m.textContent='Please enter a valid email address.';return}
  const body=Object.entries(d).map(([k,v])=>k+': '+v).join('\n');
  location.href='mailto:'+f.dataset.mail+'?subject='+encodeURIComponent(d.subject||'Website enquiry')+'&body='+encodeURIComponent(body);
  m.textContent='Thanks! Your email app should open so you can send this to us.';
}));

const sf=document.querySelector('#sell-form');if(sf)sf.addEventListener('submit',e=>{e.preventDefault();const fields=[...new FormData(sf).entries()].map(([k,v])=>k+': '+v).join('\n');const photo=document.querySelector('#photos');const msg='Please attach your vehicle photos to this email before sending.\n\n'+fields+(photo.files.length?'\n\nSelected photos to attach: '+[...photo.files].map(x=>x.name).join(', '):'');sf.querySelector('.msg').textContent='Your email app should open. Please attach your photos and send the email.';location.href='mailto:hello@kenzoraauto.com?subject='+encodeURIComponent('Vehicle offer to Kenzora Auto')+'&body='+encodeURIComponent(msg)});

// Contact page: topic selection, message length and copy email.
const contactForm=document.querySelector('#modern-contact-form');if(contactForm){const topics=document.querySelectorAll('.contact-topics button');topics.forEach(button=>button.addEventListener('click',()=>{topics.forEach(item=>{item.classList.remove('selected');item.setAttribute('aria-pressed','false')});button.classList.add('selected');button.setAttribute('aria-pressed','true');contactForm.elements.subject.value=button.dataset.topic}));const message=document.querySelector('#contact-message'),counter=document.querySelector('#message-count');message.addEventListener('input',()=>{counter.textContent=message.value.length});const copy=document.querySelector('#copy-email'),status=document.querySelector('#copy-status');copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText('hello@kenzoraauto.com');status.textContent='Copied!'}catch(e){status.textContent='Select the email address above to copy it.'}})}

const kcCopy=document.querySelector('#kc-copy');if(kcCopy)kcCopy.addEventListener('click',async()=>{const status=document.querySelector('#kc-copy-status');try{await navigator.clipboard.writeText('hello@kenzoraauto.com');status.textContent='Email copied.'}catch(e){status.textContent='Select the email address above to copy it.'}});
