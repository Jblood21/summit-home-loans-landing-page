const field=document.querySelector('#roster-search');
const cards=[...document.querySelectorAll('.roster-item')];
const empty=document.querySelector('.roster-empty');
if(field&&empty&&cards.length){
  field.closest('.roster-search').hidden=false;
  field.addEventListener('input',()=>{
    const query=field.value.trim().toLowerCase().replaceAll("’","'");
    for(const card of cards) card.hidden=!card.dataset.name.replaceAll("’","'").includes(query);
    for(const g of document.querySelectorAll('.roster-group')) g.hidden=![...g.querySelectorAll('.roster-item')].some(c=>!c.hidden);
    empty.hidden=cards.some(card=>!card.hidden);
  });
}
