(() => {
  // section heads: letters in spans for the hover tremble; screen readers keep the plain word
  document.querySelectorAll('.head h2').forEach(h => {
    if (h.querySelector('.ch')) return;
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = [...h.textContent].map((c, i) => c.trim() ? `<span class="ch" aria-hidden="true" style="--i:${i}">${c}</span>` : c).join('');
  });
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  // one quiet rise for the title block, nothing else on load
  gsap.from('.top h1, .top .sec-top, .lead, .facts', { y: 24, opacity: 0, duration: .9, stagger: .06, ease: 'expo.out' });
  // frames rise once as they arrive
  gsap.utils.toArray('.blk .slot').forEach(f => gsap.from(f, { y: 30, opacity: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 90%' } }));
  // screens slide sideways while the section is pinned (wide screens only)
  ScrollTrigger.matchMedia({ '(min-width: 861px)': () => {
    const track = document.querySelector('.track'); if (!track) return;
    const dist = () => track.scrollWidth - innerWidth;
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.gal', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true } });
  } });
})();
