const form=document.querySelector('#summit-newsletter-form');
if(form){
  const status=document.querySelector('#newsletter-status');
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    form.reset();
    status.textContent='Preview complete. No address was saved and no subscription was created.';
  });
  form.querySelector('button').disabled=false;
}
