const preview=document.querySelector('#google-reviews .summit-review-slot');
if (preview) {
  const samples=[...preview.querySelectorAll('.summit-review-sample')];
  const controls=preview.querySelector('.summit-review-controls');
  const counter=preview.querySelector('[data-review-counter]');
  if (samples.length>1 && controls && counter) {
    let current=0;
    const move=(delta)=>{
      current=(current+delta+samples.length)%samples.length;
      samples.forEach((sample,i)=>{sample.hidden=i!==current});
      counter.textContent=`${current+1} of ${samples.length}`;
    };
    controls.querySelector('[data-review-prev]')?.addEventListener('click',()=>move(-1));
    controls.querySelector('[data-review-next]')?.addEventListener('click',()=>move(1));
    controls.hidden=false;
  }
}
