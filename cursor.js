// Custom cursor: a targeting reticle (ring, four ticks crossing it, a dot at the exact pointer),
// drawn with difference blending so it reads on black and on lime alike.
// Over links and buttons it turns 45° and tightens to lock on, and a small disc at its centre
// inverts what is under it. A click fires a ring that bursts out from the spot. Over a project row
// the brackets close round the whole project with a VIEW tag on the corner. Sizes follow the window, so it stays big on 2K and 4K.
// Mouse and trackpad only; touch screens keep their own behaviour.
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = document.createElement('style');
  css.textContent = `
    :root { --cur: clamp(56px, 3.6vw, 120px); --curv: clamp(90px, 5.6vw, 180px) }
    html.has-cur, html.has-cur * { cursor: none !important }
    html.has-cur input, html.has-cur textarea { cursor: text !important }
    .cur { position: fixed; left: 0; top: 0; z-index: 9999; pointer-events: none; mix-blend-mode: difference; opacity: 0; transition: opacity .2s }
    .cur.on { opacity: 1 }
    .cur svg { position: absolute; left: calc(var(--cur) / -2); top: calc(var(--cur) / -2); width: var(--cur); height: var(--cur); overflow: visible;
      transition: transform .35s cubic-bezier(.2,.7,.2,1) }
    .cur .fill { transform-origin: 50px 50px; transform: scale(0); transition: transform .3s cubic-bezier(.2,.7,.2,1) }
    .cur.link svg { transform: rotate(45deg) scale(.55) }
    .cur.link .fill { transform: scale(1) }
    .cur.aim { mix-blend-mode: normal }
    .cur.aim svg { transform: rotate(45deg) scale(.9); transition: transform .32s cubic-bezier(.3,1.7,.5,1);
      filter: drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000) drop-shadow(0 0 3px rgba(0,0,0,.8)) }
    .cur svg * { transition: stroke .2s, fill .2s }
    .cur.aim svg [stroke] { stroke: #D4FF2A; stroke-width: 4 } .cur.aim svg circle:last-child { fill: #D4FF2A; r: 5 }
    .cur.down svg { transform: scale(.86) }
    .cur.link.down svg { transform: rotate(45deg) scale(.46) }
    .cur-shot { position: fixed; left: 0; top: 0; z-index: 9998; pointer-events: none; mix-blend-mode: difference;
      width: var(--cur); height: var(--cur); margin: calc(var(--cur) / -2) 0 0 calc(var(--cur) / -2); border-radius: 50%;
      border: max(2px, .12vw) solid #fff; animation: cur-shot .45s cubic-bezier(.2,.7,.2,1) forwards }
    @keyframes cur-shot { from { scale: .3; opacity: 1 } to { scale: 1.3; opacity: 0 } }
    .cur-bullet { position: fixed; left: 0; top: 0; z-index: 9998; pointer-events: none; width: max(3px, .18vw); height: max(18px, 1.1vw);
      margin-left: calc(max(3px, .18vw) / -2); background: #D4FF2A; border-radius: 2px; box-shadow: 0 0 10px rgba(212,255,42,.6);
      animation: cur-fly .55s cubic-bezier(.3,0,.9,.6) forwards }
    @keyframes cur-fly { from { transform: translateY(-10px) } to { transform: translateY(-110vh) } }
    .cur-lock { position: fixed; left: 0; top: 0; z-index: 9998; pointer-events: none; opacity: 0;
      transition: opacity .15s, transform .28s cubic-bezier(.2,.8,.2,1), width .28s cubic-bezier(.2,.8,.2,1), height .28s cubic-bezier(.2,.8,.2,1) }
    .cur-lock.on { opacity: 1 }
    .cur-lock b { position: absolute; width: 10px; height: 10px; border: 0 solid #D4FF2A }
    .cur-lock b:nth-child(1) { left: 0; top: 0; border-width: 2px 0 0 2px }
    .cur-lock b:nth-child(2) { right: 0; top: 0; border-width: 2px 2px 0 0 }
    .cur-lock b:nth-child(3) { left: 0; bottom: 0; border-width: 0 0 2px 2px }
    .cur-lock b:nth-child(4) { right: 0; bottom: 0; border-width: 0 2px 2px 0 }
    .contact .cur-lock b, .cur-lock.dark b { border-color: #000 }
    .cur-lock.big b { width: 22px; height: 22px }
    .cur-lock i { position: absolute; right: -2px; top: -26px; font: 700 12px "Space Mono", monospace; letter-spacing: .08em; font-style: normal;
      background: #D4FF2A; color: #000; padding: 3px 7px 2px; opacity: 0; transform: translateY(4px); transition: opacity .2s .12s, transform .25s .12s }
    .cur-lock.big i { opacity: 1; transform: none }
    @media (min-width: 1800px) { .cur-lock i { font-size: 14px; top: -30px } }`;
  document.head.appendChild(css);

  // reticle in a 100x100 box: ring r=38, ticks crossing the ring from r=26 to r=50, dot at the centre
  const sw = 2.4;
  const dot = document.createElement('div');
  dot.className = 'cur'; dot.setAttribute('aria-hidden', 'true');
  dot.innerHTML = `<svg viewBox="0 0 100 100">
    <circle class="fill" cx="50" cy="50" r="38" fill="#fff"/>
    <circle cx="50" cy="50" r="38" fill="none" stroke="#fff" stroke-width="${sw}"/>
    <g stroke="#fff" stroke-width="${sw}" stroke-linecap="square">
      <line x1="50" y1="0" x2="50" y2="24"/><line x1="50" y1="76" x2="50" y2="100"/>
      <line x1="0" y1="50" x2="24" y2="50"/><line x1="76" y1="50" x2="100" y2="50"/>
    </g>
    <circle cx="50" cy="50" r="3.2" fill="#fff"/></svg>`;
  // lock-on brackets that snap round the link under the reticle
  const lock = document.createElement('div');
  lock.className = 'cur-lock'; lock.setAttribute('aria-hidden', 'true'); lock.innerHTML = '<b></b><b></b><b></b><b></b><i>VIEW →</i>';
  let target = null;
  const place = snap => {
    if (!target) return;
    // titles: frame the letters themselves, not the full-width block
    let r = target.getBoundingClientRect();
    if (target.matches('.h2')) {
      // union of the letters, trimmed to the cap height (Panchang's boxes run well above and below the caps)
      let l = 1e9, t = 1e9, rr = -1e9, b = -1e9;
      target.querySelectorAll('.ch').forEach(c => { const q = c.getBoundingClientRect(); l = Math.min(l, q.left); rr = Math.max(rr, q.right); t = Math.min(t, q.top); b = Math.max(b, q.bottom); });
      const fs = parseFloat(getComputedStyle(target).fontSize), trim = fs * .14;
      if (l < 1e9) r = { left: l, top: t + trim, width: rr - l, height: b - t - trim * 2 };
    }
    const pad = target.matches('.proj') ? 0 : target.matches('.h2') ? 14 : 8;
    const w = r.width + pad * 2, h = r.height + pad * 2;
    // start wide, then tighten onto the link
    const grow = snap ? (target.matches('.proj') ? 40 : 18) : 0;
    lock.style.width = `${w + grow * 2}px`; lock.style.height = `${h + grow * 2}px`;
    lock.style.transform = `translate(${r.left - pad - grow}px, ${r.top - pad - grow}px)`;
  };
  addEventListener('scroll', () => place(false), { passive: true });
  document.body.append(dot, lock);
  document.documentElement.classList.add('has-cur');

  let mx = -999, my = -999;
  addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    dot.classList.add('on');
    const proj = e.target.closest?.('.proj');
    const btn = proj || e.target.closest?.('a, button, [role="button"], label, summary');
    // easter egg: the trembling section titles get aimed at too (lock-on without the inverting disc)
    const aim = !btn && e.target.closest?.('.h2');
    const link = btn || aim;
    dot.classList.toggle('link', !!btn);
    dot.classList.toggle('aim', !!aim);
    lock.classList.toggle('big', !!proj);
    lock.classList.toggle('dark', !!link?.closest('.contact, .next'));
    if (link !== target) {
      target = link || null;
      lock.classList.toggle('on', !!target);
      if (target) {
        lock.style.transition = 'none'; place(true); lock.offsetWidth;   // jump to the wide frame
        lock.style.transition = ''; place(false);                        // then close in
      }
    }
  }, { passive: true });
  document.addEventListener('mouseleave', () => { dot.classList.remove('on'); lock.classList.remove('on'); target = null; });
  addEventListener('mousedown', () => {
    dot.classList.add('down');
    if (still) return;
    const s = document.createElement('div');
    s.className = 'cur-shot'; s.style.translate = `${mx}px ${my}px`;
    (document.querySelector('dialog[open]') || document.body).appendChild(s); s.addEventListener('animationend', () => s.remove());
    // three shots, pang pang pang, straight up from the reticle
    const fx = mx, fy = my;
    for (let k = 0; k < 3; k++) setTimeout(() => {
      const b = document.createElement('div');
      b.className = 'cur-bullet'; b.style.translate = `${fx + (k - 1) * 4}px ${fy}px`;
      (document.querySelector('dialog[open]') || document.body).appendChild(b); b.addEventListener('animationend', () => b.remove());
    }, k * 75);
  });
  addEventListener('mouseup', () => dot.classList.remove('down'));
})();
