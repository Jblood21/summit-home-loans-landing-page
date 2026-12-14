import '/spa/affordability/affordability.mjs';

const costs=document.querySelector('.home-aff-property');
if (costs) {
  const open=()=>{costs.open=true;};
  document.querySelector('#budget-jump')?.addEventListener('click',open);
  const fromLink=()=>{if(location.hash==='#budget')open();};
  fromLink();
  window.addEventListener('hashchange',fromLink);
}
