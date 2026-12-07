(()=>{
 const all=[...document.querySelectorAll('[data-option]')], frame=document.querySelector('#design-frame'), title=document.querySelector('#design-name'), open=document.querySelector('#open-design');
 if(!frame||!title||!open||!all.length)return;
 function select(link){
  const label=link.querySelector('strong').textContent;
  for(const one of all){if(one===link)one.setAttribute('aria-current','true');else one.removeAttribute('aria-current');}
  if(frame.getAttribute('src')!==link.getAttribute('href'))frame.setAttribute('src',link.getAttribute('href'));
  frame.title=label+' homepage preview';open.href=link.href;title.textContent=label;
 }
 for(const link of all)link.addEventListener('click',e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();select(link);});
 for(const button of document.querySelectorAll('[data-width]'))button.addEventListener('click',()=>{
  document.querySelector('.viewer').classList.toggle('phone',button.dataset.width==='phone');
  for(const peer of document.querySelectorAll('[data-width]'))peer.setAttribute('aria-pressed',String(peer===button));
 });
 select(all[0]);
})();
