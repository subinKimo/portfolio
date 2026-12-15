// Page moves: the click point gets a lime reticle, a black iris closes over the page from there,
// and the next page opens the iris again from the centre. Same-site .html links only.
(() => {
  const KEY = 'pt-in';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = document.createElement('style');
  css.textContent = `
    html.pt-in::after { content: ""; position: fixed; inset: 0; z-index: 9998; background: #000; pointer-events: none;
      animation: pt-open .75s .05s cubic-bezier(.7,0,.2,1) both }
    html.pt-in::before { content: ""; position: fixed; left: 50%; top: 50%; z-index: 9999; width: 64px; height: 64px; margin: -32px 0 0 -32px;
      border: 2px solid #D4FF2A; border-radius: 50%; pointer-events: none; animation: pt-ring .6s cubic-bezier(.3,0,.2,1) both }
    @keyframes pt-open { from { clip-path: circle(150% at 50% 50%) } to { clip-path: circle(0% at 50% 50%) } }
    @keyframes pt-ring { from { transform: scale(.6); opacity: 1 } to { transform: scale(3); opacity: 0 } }
    .pt-out { position: fixed; inset: 0; z-index: 9998; background: #000; pointer-events: none; clip-path: circle(0px at var(--x) var(--y));
      transition: clip-path .55s cubic-bezier(.7,0,.3,1) }
    .pt-out.go { clip-path: circle(150% at var(--x) var(--y)) }
    .pt-aim { position: fixed; z-index: 9999; left: var(--x); top: var(--y); width: 90px; height: 90px; margin: -45px 0 0 -45px; pointer-events: none;
      animation: pt-aim .45s cubic-bezier(.2,1.6,.4,1) both }
    .pt-aim::before, .pt-aim::after { content: ""; position: absolute; background: #D4FF2A }
    .pt-aim::before { left: 50%; top: 0; bottom: 0; width: 2px; margin-left: -1px }
    .pt-aim::after { top: 50%; left: 0; right: 0; height: 2px; margin-top: -1px }
    .pt-aim i { position: absolute; inset: 14px; border: 2px solid #D4FF2A; border-radius: 50% }
    @keyframes pt-aim { from { transform: scale(2.2) rotate(-45deg); opacity: 0 } to { transform: none; opacity: 1 } }
  `;
  document.head.append(css);

  // arriving from one of our own links: open the iris
  if (!still && sessionStorage.getItem(KEY)) {
    sessionStorage.removeItem(KEY);
    document.documentElement.classList.add('pt-in');
    setTimeout(() => document.documentElement.classList.remove('pt-in'), 900);
  }
  // back/forward cache brings the page back with the cover still on
  addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('.pt-out, .pt-aim').forEach(n => n.remove()); });

  if (still) return;
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html?$|\/$/.test(url.pathname) || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    const x = e.clientX || innerWidth / 2, y = e.clientY || innerHeight / 2;
    const out = document.createElement('div'), aim = document.createElement('div');
    out.className = 'pt-out'; aim.className = 'pt-aim'; aim.innerHTML = '<i></i>';
    for (const n of [out, aim]) { n.style.setProperty('--x', x + 'px'); n.style.setProperty('--y', y + 'px'); }
    (document.querySelector('dialog[open]') || document.body).append(out, aim);
    requestAnimationFrame(() => requestAnimationFrame(() => out.classList.add('go')));
    sessionStorage.setItem(KEY, '1');
    setTimeout(() => { location.href = url.href; }, 600);
  });
})();
