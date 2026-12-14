// Training library: shows the download links after the short form is sent.
// While leads are off (lead-config.mjs), a valid form shows the links without sending anything,
// so the library can be tested. This is a soft gate: the files are reachable by URL.
import {enhanceForm} from '/spa/lead-capture.mjs';
import {LEADS_ENABLED} from '/spa/lead-config.mjs';

function reveal(files) {
  if (!files || !files.hidden) return;
  files.hidden = false;
  if (!LEADS_ENABLED) {
    const note = document.createElement('p');
    note.className = 'rev-note';
    note.textContent = 'Preview: the links show without sending anything so the library can be tested. Once forms are switched on, they show after the form is sent.';
    files.append(note);
  }
  const heading = files.querySelector('h3');
  if (heading) { heading.tabIndex = -1; heading.focus(); }
}

for (const form of document.querySelectorAll('form[data-lead-form="training_download"]')) {
  const files = document.getElementById(form.dataset.files || '');
  enhanceForm(form, {success: form.dataset.leadSuccess, onSuccess: () => reveal(files), onPreview: () => reveal(files)});
}
