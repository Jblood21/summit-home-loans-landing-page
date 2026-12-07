const advisors = new Map(Object.entries({
  "alan-blood": "Alan Blood",
  "brandt-bennett": "Brandt Bennett",
  "brayden-chilcote": "Brayden Chilcote",
  "carol-roth": "Carol Roth",
  "christian-hall": "Christian Hall",
  "colleen-ford": "Colleen Ford",
  "dane-langpap": "Dane Langpap",
  "daniel-bui": "Daniel Bui",
  "david-boyd": "David Boyd",
  "david-luna": "David Luna",
  "dillan-lewis": "Dillan Lewis",
  "hunter-roybal": "Hunter Roybal",
  "jill-hardman": "Jill Hardman",
  "kelly-sansom": "Kelly Sansom",
  "levi-oconnor": "Levi O’Connor",
  "lynette-blood": "Lynette Blood",
  "marissa-dansie": "Marissa Dansie",
  "mckenzie-fredrickson": "McKenzie Fredrickson",
  "natalia-rose": "Natalia Rose",
  "ridge-lewis": "Ridge Lewis",
  "tonya-allen": "Tonya Allen"
}));
const slug = new URLSearchParams(location.search).get('advisor');
const advisor = advisors.get(slug);
if (advisor) {
  document.querySelector('#title').textContent = `Meet with ${advisor}`;
  const back = document.querySelector('#return-link');
  back.textContent = `Back to ${advisor}`;
  back.setAttribute('href', `/team_member/${slug}/`);
}
const slots = new Map([
  ['Tuesday', ['9:20 a.m.', '11:40 a.m.', '2:00 p.m.']],
  ['Wednesday', ['10:00 a.m.', '1:20 p.m.', '3:40 p.m.']],
  ['Thursday', ['9:40 a.m.', '12:20 p.m.', '4:00 p.m.']],
]);
const controls = document.querySelector('#interaction');
const times = document.querySelector('#times');
const button = document.querySelector('#preview-selection');
const result = document.querySelector('#selection');
const selected = (name) => controls.querySelector(`input[name="${name}"]:checked`)?.value;
function refresh() {
  times.replaceChildren(...slots.get(selected('day')).map((time) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'time';
    input.value = time;
    label.append(input, ` ${time}`);
    return label;
  }));
}
controls.addEventListener('change', (event) => {
  if (event.target.name === 'day') refresh();
  result.textContent = '';
  button.disabled = !selected('time');
});
button.addEventListener('click', () => {
  const when = selected('time');
  if (!when) return;
  const place = selected('format') === 'office' ? 'at the Summit office' : 'by phone';
  result.textContent = `${selected('day')} at ${when} Mountain Time ${place}. This is a preview. Nothing was booked.`;
});
refresh();
controls.hidden = false;
