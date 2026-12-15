(() => {
  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('.top h1 .row > span', { yPercent: 105, duration: 1.3, stagger: .1 })
    .from('.top .kind, .top .lead, .facts > div', { y: 16, opacity: 0, duration: 1, stagger: .05 }, .3)
    .from('.cover .kv', { y: 80, opacity: 0, duration: 1.4 }, .4)
    .from('.kv .ph, .kv .win', { y: 160, opacity: 0, duration: 1.6, stagger: .08 }, .6);
  // each screen opens from the bottom edge as it arrives
  gsap.utils.toArray('.blk .frame').forEach(f => {
    gsap.fromTo(f, { clipPath: 'inset(18% 0 0 0 round 18px)', y: 40 }, {
      clipPath: 'inset(0% 0 0 0 round 18px)', y: 0, duration: 1.3, ease: 'expo.out',
      scrollTrigger: { trigger: f, start: 'top 88%' }
    });
  });
  gsap.utils.toArray('.nums b').forEach(b => {
    const end = parseFloat(b.dataset.n); if (isNaN(end)) return;
    const o = { v: 0 }, fmt = v => Math.round(v).toLocaleString('ko-KR') + (b.dataset.s || '');
    b.textContent = fmt(0);
    gsap.to(o, { v: end, duration: 1.6, ease: 'power3.out', onUpdate: () => b.textContent = fmt(o.v), scrollTrigger: { trigger: b, start: 'top 85%' } });
  });
})();
