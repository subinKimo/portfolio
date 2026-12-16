(() => {
  // section heads: letters in spans for the hover tremble; screen readers keep the plain word
  document.querySelectorAll('.head h2').forEach(h => {
    if (h.querySelector('.ch')) return;
    h.setAttribute('aria-label', h.textContent.trim());
    // letters sit inside a span per word, so a long title breaks between words, never inside one
    let i = 0;
    h.innerHTML = h.textContent.trim().split(/\s+/).map(w => `<span class="w" style="white-space:nowrap">${[...w].map(c => `<span class="ch" aria-hidden="true" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' ');
  });
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  // one quiet rise for the title block, nothing else on load
  gsap.from('.top h1, .top .sec-top, .lead, .facts', { y: 24, opacity: 0, duration: .9, stagger: .06, ease: 'expo.out' });
  // frames rise once as they arrive
  gsap.utils.toArray('.blk .slot').forEach(f => gsap.from(f, { y: 30, opacity: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 90%' } }));
  // images above the pinned gallery load late and push it down: measure the page again whenever one arrives
  let t; const again = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 120); };
  document.querySelectorAll('img').forEach(i => { if (!i.complete) i.addEventListener('load', again, { once: true }); });
  addEventListener('load', again);
  // screens slide sideways while the section is pinned (wide screens only)
  ScrollTrigger.matchMedia({ '(min-width: 861px)': () => {
    const track = document.querySelector('.track'); if (!track) return;
    const dist = () => track.scrollWidth - innerWidth;
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.gal', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true } });
  } });
})();

// screens: click a thumbnail to see it large, arrows to move between screens of the same block
(() => {
  const lb = document.querySelector('.lb'); if (!lb) return;
  const img = lb.querySelector('.lb__img img'), no = lb.querySelector('.lb__no');
  let set = [], i = 0, opener = null;
  const show = k => { i = (k + set.length) % set.length; const s = set[i].querySelector('img'); img.src = s.dataset.full || s.currentSrc || s.src; img.alt = s.alt; no.textContent = `${i + 1} / ${set.length}`; lb.querySelector('.lb__img').scrollTop = 0; };
  document.querySelectorAll('.shots').forEach(g => {
    const btns = [...g.querySelectorAll('.zoom')];
    btns.forEach((b, k) => b.addEventListener('click', () => { opener = b; set = btns; show(k); lb.showModal(); document.documentElement.style.overflow = 'hidden'; lb.append(...document.querySelectorAll('body > .cur, body > .cur-lock')); }));
  });
  lb.addEventListener('close', () => { document.documentElement.style.overflow = ''; document.body.append(...lb.querySelectorAll(':scope > .cur, :scope > .cur-lock')); opener?.focus({ preventScroll: true }); });
  lb.querySelector('.lb__x').addEventListener('click', () => lb.close());
  lb.querySelector('.lb__prev').addEventListener('click', () => show(i - 1));
  lb.querySelector('.lb__next').addEventListener('click', () => show(i + 1));
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); });
})();
