const places = document.querySelector('.city-places');
const dialog = places?.querySelector('.city-place-dialog');
if (typeof dialog?.showModal === 'function') {
  const title = dialog.querySelector('#city-place-dialog-title');
  const kind = dialog.querySelector('[data-place-kind]');
  const description = dialog.querySelector('#city-place-dialog-note');
  const official = dialog.querySelector('[data-place-source]');
  const close = dialog.querySelector('.city-place-close');
  let trigger;
  for (const item of places.querySelectorAll('.city-place')) {
    const summary = item.querySelector('summary');
    summary.setAttribute('aria-haspopup','dialog');
    summary.addEventListener('click', event => {
      if (event.defaultPrevented || dialog.open) return;
      const source = item.querySelector('.city-place-source');
      title.textContent = summary.querySelector('span').textContent;
      kind.textContent = item.querySelector('.city-place-kind')?.textContent || '';
      kind.hidden = !kind.textContent;
      description.textContent = item.querySelector('.city-place-detail').textContent;
      if (source) official.setAttribute('href', source.getAttribute('href'));
      else official.removeAttribute('href');
      official.hidden = !source;
      trigger = summary;
      dialog.showModal();
      event.preventDefault();
      close.focus();
    });
  }
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (trigger?.isConnected) trigger.focus();
    trigger = undefined;
  });
}
