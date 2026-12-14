function openLinkedAnswer() {
  const hash = window.location.hash.slice(1);
  const entry = document.getElementById(hash);
  if (entry instanceof HTMLDetailsElement) {
    entry.open = true;
    entry.scrollIntoView({block:"start"});
  }
}
openLinkedAnswer();
window.addEventListener("hashchange", openLinkedAnswer);
