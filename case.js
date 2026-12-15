(() => {
  // section heads: letters in spans for the hover tremble; screen readers keep the plain word
  document.querySelectorAll('.head h2').forEach(h => {
    if (h.querySelector('.ch')) return;
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = [...h.textContent].map((c, i) => c.trim() ? `<span class="ch" aria-hidden="true" style="--i:${i}">${c}</span>` : c).join('');
  });
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  // title letters drop in one by one, then the rest settles
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('.top h1 .ch', { yPercent: 110, rotate: 8, duration: 1.2, stagger: .035 })
    .from('.top .sec-top, .lead, .facts > div', { y: 18, opacity: 0, duration: 1, stagger: .05 }, .35)
    .from('.cover .slot', { y: 80, opacity: 0, duration: 1.3 }, .5);
  // the cover grows to the full width as you scroll past it
  gsap.fromTo('.cover', { paddingLeft: () => getComputedStyle(document.documentElement).getPropertyValue('--pad'), paddingRight: () => getComputedStyle(document.documentElement).getPropertyValue('--pad') },
    { paddingLeft: 0, paddingRight: 0, ease: 'none', scrollTrigger: { trigger: '.cover', start: 'top 70%', end: 'bottom 60%', scrub: true } });
  // frames open up as they arrive
  gsap.utils.toArray('.blk .slot').forEach(f => gsap.fromTo(f, { clipPath: 'inset(20% 6% 0 6%)' }, { clipPath: 'inset(0% 0% 0 0%)', ease: 'none', scrollTrigger: { trigger: f, start: 'top 95%', end: 'top 45%', scrub: true } }));
  // screens slide sideways while the section is pinned (wide screens only)
  ScrollTrigger.matchMedia({ '(min-width: 861px)': () => {
    const track = document.querySelector('.track'); if (!track) return;
    const dist = () => track.scrollWidth - innerWidth;
    gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.gal', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .6, invalidateOnRefresh: true } });
  } });
})();
