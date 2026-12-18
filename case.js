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
  const show = k => { i = (k + set.length) % set.length; const s = set[i].querySelector('img'); img.src = s.dataset.full || s.src; img.alt = s.alt; no.textContent = `${i + 1} / ${set.length}`; lb.querySelector('.lb__img').scrollTop = 0; zm?.refit(); };
  const zm = window.fitZoom?.(lb.querySelector('.lb__img'), img, lb.querySelector('.lb__prev'), lb.querySelector('.lb__next'));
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

// slide rows of screens: arrows scroll by most of a view, a count shows where you are, arrows dim at the ends
(() => {
  document.querySelectorAll('.shots.slide').forEach(row => {
    const items = [...row.querySelectorAll('.zoom')];
    const nav = document.createElement('div'); nav.className = 'slide-nav';
    nav.innerHTML = `<span aria-live="polite"></span><button type="button" aria-label="이전 화면들">←</button><button type="button" aria-label="다음 화면들">→</button>`;
    row.before(nav);
    const [count, prev, next] = [nav.querySelector('span'), ...nav.querySelectorAll('button')];
    const step = () => Math.max(items[0].offsetWidth, row.clientWidth * .8);
    prev.addEventListener('click', () => row.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => row.scrollBy({ left: step(), behavior: 'smooth' }));
    const update = () => {
      const max = row.scrollWidth - row.clientWidth;
      prev.disabled = row.scrollLeft <= 2; next.disabled = row.scrollLeft >= max - 2;
      const box = row.getBoundingClientRect();
      const seen = items.filter(it => { const r = it.getBoundingClientRect(); return r.right > box.left + 8 && r.left < box.right - 8; });
      const a = items.indexOf(seen[0]) + 1, b = items.indexOf(seen[seen.length - 1]) + 1;
      count.textContent = seen.length ? (a === b ? `${a} / ${items.length}` : `${a}–${b} / ${items.length}`) : '';
      nav.hidden = max <= 2;
    };
    window.dragScroll?.(row);
    row.addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
    row.querySelectorAll('img').forEach(i => i.complete || i.addEventListener('load', update, { once: true }));
    update();
  });
})();

// next project: a name too long for a small screen slides slowly to show its end, then back
(() => {
  const a = document.querySelector('.next'), s = a && a.querySelector('strong');
  if (!s) return;
  const fit = () => {
    s.classList.remove('slide'); s.style.removeProperty('--over');
    const cs = getComputedStyle(a), room = a.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const over = s.scrollWidth - room;
    if (over > 2) { s.style.setProperty('--over', -(over + 8) + 'px'); s.style.setProperty('--dur', Math.max(4, over / 30) + 's'); s.classList.add('slide'); }
  };
  addEventListener('resize', fit); document.fonts.ready.then(fit); fit();
})();

// foundations: each guide sheet sits under a title row that opens and closes it; the first starts open
(() => {
  document.querySelectorAll('.dsstack').forEach(st => {
    st.classList.add('has-acc');
    [...st.querySelectorAll(':scope > .dsimg')].forEach((pic, k) => {
      const img = pic.querySelector('img');
      const title = (img?.alt || '').replace(/\s*[가-힣][가-힣,\s]*$/, '').trim();
      const d = document.createElement('details'); d.className = 'acc'; if (k === 0) d.open = true;
      const s = document.createElement('summary');
      s.innerHTML = '<span></span><i aria-hidden="true"></i>'; s.firstChild.textContent = title;
      st.insertBefore(d, pic); d.append(s, pic);
    });
  });
})();

// components: the first six show, the rest open from a button under the grid
(() => {
  document.querySelectorAll('.dsgrid').forEach(g => {
    const rest = [...g.children].slice(6);
    if (!rest.length) return;
    const label = `+ ${rest.length} more components`;
    rest.forEach(x => { x.hidden = true; });
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ds-more'; b.textContent = label; b.setAttribute('aria-expanded', 'false');
    g.after(b);
    b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') === 'true';
      rest.forEach(x => { x.hidden = open; });
      b.setAttribute('aria-expanded', String(!open));
      b.textContent = open ? label : '− Show fewer';
      if (open) g.scrollIntoView({ block: 'nearest' });
    });
  });
})();
