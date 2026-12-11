// Use the clean project root for every homepage link across the site.
// Remove .html from the address bar when a visitor opens an older page URL.
if (/\.html$/i.test(location.pathname) && !/\/(?:index|admin)\.html$/i.test(location.pathname)) {
  history.replaceState(null, '', location.pathname.replace(/\.html$/i, '') + location.search + location.hash);
}

const KENZORA_HOME_URL='/kenzora_auto/';
document.querySelectorAll('a[href]').forEach(link=>{
  const href=link.getAttribute('href');
  if(href==='index.html'||href==='./index.html'||href==='/kenzora_auto/index.html'){
    link.setAttribute('href',KENZORA_HOME_URL);
  } else if(href && !/^(?:[a-z]+:|#|\/\/)/i.test(href) && /^[a-z0-9-]+\.html(?:[?#].*)?$/i.test(href)) {
    link.setAttribute('href',href.replace(/\.html(?=([?#]|$))/i,''));
  }
});

// Responsive shared navigation
const burger=document.querySelector('.burger'),menu=document.querySelector('#main-menu');
if(burger&&menu)burger.addEventListener('click',()=>{
  const open=menu.classList.toggle('open');
  burger.setAttribute('aria-expanded',String(open));
});
document.addEventListener('click',event=>{
  const header=event.target.closest('header');
  if(!header){
    document.querySelectorAll('header nav details[open]').forEach(item=>item.removeAttribute('open'));
    if(menu&&menu.classList.contains('open'))menu.classList.remove('open');
    if(burger)burger.setAttribute('aria-expanded','false');
  }
});
document.querySelectorAll('header nav a').forEach(link=>link.addEventListener('click',()=>{
  if(menu&&menu.classList.contains('open')){
    menu.classList.remove('open');
    if(burger)burger.setAttribute('aria-expanded','false');
  }
}));

// Scroll reveal
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.rv').forEach(el=>io.observe(el));
// Inventory brand filter
document.querySelectorAll('.chip').forEach(c=>c.addEventListener('click',()=>{
  document.querySelectorAll('.chip').forEach(x=>x.classList.remove('on'));c.classList.add('on');
  document.querySelectorAll('[data-brand]').forEach(card=>card.classList.toggle('hide',c.dataset.f!=='all'&&card.dataset.brand!==c.dataset.f));
}));
// Contact page: topic selection, message length and copy email.
const contactForm=document.querySelector('#modern-contact-form');if(contactForm){const topics=document.querySelectorAll('.contact-topics button');topics.forEach(button=>button.addEventListener('click',()=>{topics.forEach(item=>{item.classList.remove('selected');item.setAttribute('aria-pressed','false')});button.classList.add('selected');button.setAttribute('aria-pressed','true');contactForm.elements.subject.value=button.dataset.topic}));const message=document.querySelector('#contact-message'),counter=document.querySelector('#message-count');message.addEventListener('input',()=>{counter.textContent=message.value.length});const copy=document.querySelector('#copy-email'),status=document.querySelector('#copy-status');copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText('horeoluwahorlaiya@gmail.com');status.textContent='Copied!'}catch(e){status.textContent='Select the email address above to copy it.'}})}

const kcCopy=document.querySelector('#kc-copy');if(kcCopy)kcCopy.addEventListener('click',async()=>{const status=document.querySelector('#kc-copy-status');try{await navigator.clipboard.writeText('horeoluwahorlaiya@gmail.com');status.textContent='Email copied.'}catch(e){status.textContent='Select the email address above to copy it.'}});


// Keep the published contact address consistent across every page.
const KENZORA_CONTACT_EMAIL='horeoluwahorlaiya@gmail.com';
document.querySelectorAll('a[href^="mailto:"]').forEach(link=>{
  link.href='mailto:'+KENZORA_CONTACT_EMAIL;
  if(link.textContent.includes('hello@kenzoraauto.com')) link.textContent=KENZORA_CONTACT_EMAIL;
});
document.querySelectorAll('form[data-mail]').forEach(form=>form.dataset.mail=KENZORA_CONTACT_EMAIL);
const emailWalker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
let emailNode;
while((emailNode=emailWalker.nextNode())){
  const tag=emailNode.parentElement?.tagName;
  if(tag!=='SCRIPT'&&tag!=='STYLE') emailNode.nodeValue=emailNode.nodeValue.replace(/hello@kenzoraauto\.com/gi,KENZORA_CONTACT_EMAIL);
}

// FAQ accordion: the entire question row is a button, matching Cedar Bloom Wellness.
document.querySelectorAll('.faq-q').forEach(button=>{
  button.setAttribute('aria-expanded','false');
  button.addEventListener('click',()=>{
    const item=button.closest('.faq-item');
    const isOpen=item.classList.toggle('open');
    button.setAttribute('aria-expanded',String(isOpen));
    const icon=button.querySelector('.chev');
    if(icon)icon.textContent=isOpen?'−':'+';
  });
});
