// Homepage: quote upload preview (sends nothing) and click-to-load videos.

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp', 'application/pdf'];
const EXTENSIONS = /\.(jpe?g|png|heic|heif|webp|pdf)$/i;

export function checkQuoteFile(file) {
  if (!file) return 'Choose a photo or PDF of your quote.';
  const typeOk = TYPES.includes(file.type) || ((!file.type || file.type === 'application/octet-stream') && EXTENSIONS.test(file.name));
  if (!typeOk) return 'That file type won’t work. Use a photo (JPG, PNG, HEIC or WebP) or a PDF.';
  if (file.size > MAX_BYTES) return 'That file is larger than 10 MB. Try a smaller photo or a PDF of just the quote pages.';
  if (file.size === 0) return 'That file looks empty. Try choosing it again.';
  return '';
}

const sizeText = (bytes) => bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';

function initQuoteUpload() {
  const form = document.getElementById('quote-upload-form');
  const input = document.getElementById('quote-file');
  const drop = document.getElementById('quote-drop');
  const status = document.getElementById('quote-file-status');
  const error = document.getElementById('quote-upload-error');
  const result = document.getElementById('quote-upload-result');
  if (!form || !input || !drop || !status || !error || !result) return;

  // The chosen file lives only in this variable, in memory. It is never stored or sent.
  let held = null;

  const showError = (message) => {
    error.textContent = message;
    error.hidden = !message;
  };
  const clearFile = () => {
    held = null;
    input.value = '';
    status.textContent = 'No file chosen.';
    drop.classList.remove('has-file');
  };
  const take = (file) => {
    result.hidden = true;
    const problem = checkQuoteFile(file);
    if (problem) {
      clearFile();
      showError(problem);
      return;
    }
    held = file;
    showError('');
    status.textContent = 'Ready: ' + file.name + ' (' + sizeText(file.size) + ').';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'home-file-remove';
    remove.textContent = 'Remove';
    remove.addEventListener('click', () => { clearFile(); input.focus(); });
    status.append(' ', remove);
    drop.classList.add('has-file');
  };

  input.addEventListener('change', () => take(input.files && input.files[0]));
  for (const type of ['dragenter', 'dragover']) {
    drop.addEventListener(type, (event) => { event.preventDefault(); drop.classList.add('is-over'); });
  }
  for (const type of ['dragleave', 'dragend']) {
    drop.addEventListener(type, () => drop.classList.remove('is-over'));
  }
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    drop.classList.remove('is-over');
    const files = event.dataTransfer && event.dataTransfer.files;
    if (files && files.length > 1) { showError('Send one file at a time. A PDF can hold several pages.'); return; }
    take(files && files[0]);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = form.elements.namedItem('name');
    const phone = form.elements.namedItem('phone');
    const consent = form.elements.namedItem('consent:upload_review') || {checked: false}; // text from lead-consent.mjs
    const problem = checkQuoteFile(held)
      || (!name.value.trim() ? 'Add your name so we know who to call.' : '')
      || (phone.value.replace(/\D/g, '').length < 10 ? 'Add a 10-digit phone number.' : '')
      || (!consent.checked ? 'Check the box to confirm you want us to review the quote.' : '');
    if (problem) {
      showError(problem);
      return;
    }
    showError('');
    // UPLOAD DESTINATION: not connected in this preview.
    // When Alan approves a Summit-owned destination (likely a HighLevel form with a file field,
    // or Summit's own secure upload service), send `held` plus name, phone and the consent text
    // here, then show a confirmation. Update the page CSP and the privacy policy at the same time.
    // Until then, nothing leaves the browser.
    result.hidden = false;
    result.focus();
  });
  form.addEventListener('reset', () => { clearFile(); showError(''); result.hidden = true; });
}

function initVideos() {
  for (const box of document.querySelectorAll('.home-video[data-video-id]')) {
    const id = box.dataset.videoId;
    const thumb = box.querySelector('.home-video-thumb');
    if (!thumb || !/^[a-zA-Z0-9_-]{11}$/.test(id)) continue;
    thumb.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      const frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      frame.title = box.dataset.videoTitle || 'Summit video';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      const wrap = document.createElement('div');
      wrap.className = 'home-video-frame';
      wrap.append(frame);
      thumb.replaceWith(wrap);
      frame.focus();
    });
  }
}

if (typeof document !== 'undefined') {
  initQuoteUpload();
  initVideos();
}
