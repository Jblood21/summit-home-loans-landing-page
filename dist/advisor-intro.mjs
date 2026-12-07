const player = document.querySelector('.advisor-player[data-video-id]');
const button = player?.querySelector('.advisor-play');
const video = player?.dataset.videoId;
if (button && /^[a-zA-Z0-9_-]{11}$/.test(video)) {
  button.hidden = false;
  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + video + '?autoplay=1&rel=0';
    frame.title = 'Alan Blood’s introduction';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    player.replaceChildren(frame);
    frame.focus();
  }, {once:true});
}

for (const details of document.querySelectorAll('.expert-video[data-video-id]')) {
  const videoId = details.dataset.videoId;
  const mount = details.querySelector('.expert-video-frame');
  if (!mount || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) continue;
  details.addEventListener('toggle', () => {
    if (!details.open) {
      mount.replaceChildren();
      return;
    }
    if (mount.firstChild) return;
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + videoId + '?rel=0';
    frame.title = details.dataset.videoTitle;
    frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    mount.append(frame);
  });
}
