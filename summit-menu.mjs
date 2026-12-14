// Phone menu: label reads "Close" while open; Escape, a tap outside or choosing a link closes it
// (design review 2026-12-08, motion MOT-04 and UX m1). The menu still works without this script.
const menu = document.querySelector('.masthead .mobile-links');
if (menu) {
  const summary = menu.querySelector('summary');
  const label = summary.querySelector('.menu-label') || summary;
  const sync = () => { label.textContent = menu.open ? 'Close' : 'Menu'; };
  menu.addEventListener('toggle', sync);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) { menu.open = false; summary.focus(); }
  });
  document.addEventListener('click', (e) => {
    // The dimmed area is the menu element’s own ::after, so a tap on it reports the menu itself.
    if (menu.open && (e.target === menu || !menu.contains(e.target))) menu.open = false;
  });
  // Tabbing past the last link closes it, so focus never lands behind the open panel.
  menu.addEventListener('focusout', (e) => {
    if (menu.open && e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
  });
  menu.querySelector('nav')?.addEventListener('click', (e) => {
    if (e.target.closest('a')) menu.open = false;
  });
  sync();
}
