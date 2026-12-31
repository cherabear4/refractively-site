'use strict';
const $ = selector => document.querySelector(selector);
const video = $('#product-film');
const film = $('meta[name="product-film"]').content.trim();
if (film) {
  const src = new URL(film, location.href);
  if (src.origin === location.origin && src.pathname.startsWith(new URL('media/', location.href).pathname)) {
    const frame = video.parentElement;
    const poster = $('#film-poster');
    const label = $('#still-label');
    const caption = $('#film-caption');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let ready = false, visible = false, attempted = false;
    const playOnce = () => {
      if (!ready || !visible || attempted || motion.matches) return;
      attempted = true;
      video.muted = true;
      video.play().catch(() => { /* Native play control remains available. */ });
    };
    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= .5);
      playOnce();
    }, { threshold: .5 });
    observer.observe(frame);
    motion.addEventListener('change', () => {
      if (motion.matches) video.pause();
    });
    video.addEventListener('loadedmetadata', () => {
      ready = true;
      poster.hidden = true;
      video.hidden = false;
      label.hidden = true;
      caption.textContent = 'Product film';
      playOnce();
    });
    video.addEventListener('error', () => {
      ready = false;
      observer.disconnect();
      video.hidden = true;
      poster.hidden = false;
      label.hidden = false;
      label.textContent = 'Film still';
      caption.textContent = 'Product film still';
    });
    frame.classList.add('has-film');
    video.src = src.href;
  }
}
