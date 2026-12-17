// Process section background: a grainy, soft-edged planet with a crisp turning ring,
// "+" stars, all under a print grain. Flat 2D, kept dim so the copy reads over it.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIME = '212,255,42';
const MAXPX = 3840 * 2160;   // never more than a 4K screen's worth of pixels

// host: the element to paint behind; place(W, H, wide) gives the planet {x, y, r};
// dots: plain dot stars too (off where WebGL already draws stars); alpha: planet strength;
// drift(P, W, H): optional per-frame nudge (the hero's planet sinks as you scroll)
function mount(host, place, { dots = true, alpha = .3, drift = null, cls = 'space2', blur = .14, planet = true } = {}) {
  const cv = document.createElement('canvas');
  cv.className = cls; cv.setAttribute('aria-hidden', 'true');
  host.prepend(cv);
  const g = cv.getContext('2d');

  let W = 0, H = 0, pr = 1, stars = [], P = {}, planetImg = null, grainImg = null, U = null;
  const TAU = Math.PI * 2;
  // ellipse angle a -> even position u along the ring (both 0..2pi), and back
  const uOf = a => { a = ((a % TAU) + TAU) % TAU; const f = a / TAU * (U.length - 1), i = Math.floor(f); return U[i] + (U[Math.min(i + 1, U.length - 1)] - U[i]) * (f - i); };
  const aOf = u => { u = ((u % TAU) + TAU) % TAU; let lo = 0, hi = U.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; U[m] < u ? lo = m : hi = m; } const k = (u - U[lo]) / ((U[hi] - U[lo]) || 1); return (lo + k) / (U.length - 1) * TAU; };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // the planet: a blurred lime disc broken up into grain, drawn once per size
  function makePlanet(r) {
    const pad = r * .6, s = Math.ceil((r + pad) * 2 * pr);
    const c = document.createElement('canvas'); c.width = c.height = s;
    const x = c.getContext('2d'), m = s / 2;
    x.filter = `blur(${r * blur * pr}px)`;
    x.fillStyle = `rgb(${LIME})`;
    x.beginPath(); x.arc(m, m, r * pr, 0, Math.PI * 2); x.fill();
    x.filter = 'none';
    // shade: darker toward the upper right
    const sh = x.createLinearGradient(m + r * pr, m - r * pr, m - r * pr, m + r * pr);
    sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(.6, 'rgba(0,0,0,0)');
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = sh; x.fillRect(0, 0, s, s);
    // grain: knock random pixels' alpha down so the disc reads as sprayed, not smooth
    x.globalCompositeOperation = 'source-over';
    const im = x.getImageData(0, 0, s, s), d = im.data;
    for (let i = 3; i < d.length; i += 4) d[i] *= Math.random() < .5 ? Math.random() * .9 + .1 : 1;
    x.putImageData(im, 0, 0);
    return c;
  }

  function makeGrain() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), im = x.createImageData(256, 256), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 18; }
    x.putImageData(im, 0, 0);
    return c;
  }

  function size() {
    W = host.clientWidth; H = host.clientHeight;
    pr = Math.min(devicePixelRatio, 2, Math.sqrt(MAXPX / Math.max(1, W * H)));
    cv.width = Math.round(W * pr); cv.height = Math.round(H * pr);
    const wide = W > 860;
    P = place(W, H, wide);
    P.rx = P.r * 1.6; P.ry = P.r * .3; P.tilt = .1;
    // the ring is a flat ellipse: moving evenly in its angle looked like stop-and-go (slow at the ends,
    // fast across the middle), so the glow travels by distance along the ring instead
    const N = 720; U = new Float32Array(N + 1); let len = 0;
    for (let i = 1; i <= N; i++) { const a0 = (i - 1) / N * Math.PI * 2, a1 = i / N * Math.PI * 2; len += Math.hypot(P.rx * (Math.cos(a1) - Math.cos(a0)), P.ry * (Math.sin(a1) - Math.sin(a0))); U[i] = len; }
    for (let i = 0; i <= N; i++) U[i] = U[i] / len * Math.PI * 2;
    planetImg = planet ? makePlanet(P.r) : null;
    grainImg = grainImg || makeGrain();
    const n = Math.round(W * H / (dots ? 26000 : 40000));
    stars = Array.from({ length: n }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(3, 6), cross: !dots || Math.random() < .55, p: rnd(0, 6.3), f: rnd(.5, 1.4) }));
    draw(performance.now() / 1000);
  }

  // the ring is one stroke with a conic gradient, so no seams: three bright clumps travel round it,
  // and the back half fades out softly as it goes behind the (blurred) planet
  const sm = (e0, e1, x) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
  function ringArc(front, w, t) {
    g.save(); g.translate(P.x, P.y); g.rotate(P.tilt); g.lineWidth = w;
    const base = front ? .22 : .1, peak = front ? .75 : .32;
    const cg = g.createConicGradient(0, 0, 0), N = 180;
    for (let i = 0; i <= N; i++) {
      const phi = i / N * Math.PI * 2;
      const a = Math.atan2(Math.sin(phi) / P.ry, Math.cos(phi) / P.rx);          // ellipse parameter at this angle
      const k = Math.pow(.5 + .5 * Math.cos(3 * (uOf(a) - t * .45)), 4);
      let al = base + (peak - base) * k;
      if (!front) {                                                                // behind the planet: soft fade
        const x = Math.cos(a) * P.rx, y = Math.sin(a) * P.ry;
        al *= sm(P.r * .55, P.r * 1.12, Math.hypot(x, y));
      }
      cg.addColorStop(i / N, `rgba(${LIME},${al.toFixed(3)})`);
    }
    g.strokeStyle = cg;
    g.beginPath(); g.ellipse(0, 0, P.rx, P.ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.stroke();
    g.restore();
  }

  function draw(t) {
    g.setTransform(pr, 0, 0, pr, 0, 0);
    if (drift) drift(P, W, H);
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);

    // stars: small "+" crosses and dots
    g.fillStyle = '#fff';
    for (const s of stars) {
      g.globalAlpha = .2 + .5 * (.5 + .5 * Math.sin(t * s.f + s.p));
      if (s.cross) { const k = s.s, b = 1.4; g.fillRect(s.x - k / 2, s.y - b / 2, k, b); g.fillRect(s.x - b / 2, s.y - k / 2, b, k); }
      else g.fillRect(s.x, s.y, 1.4, 1.4);
    }
    g.globalAlpha = 1;

    if (planet) {
      const rw = Math.max(2, P.r * .045);
      ringArc(false, rw, t);
      g.globalAlpha = alpha;
      g.drawImage(planetImg, P.x - planetImg.width / pr / 2, P.y - planetImg.height / pr / 2, planetImg.width / pr, planetImg.height / pr);
      g.globalAlpha = 1;
      ringArc(true, rw, t);

      // a bright spot running round the ring, hidden behind the planet
      const a = aOf(t * .45), ex = Math.cos(a) * P.rx, ey = Math.sin(a) * P.ry;
      if (!(Math.sin(a) < 0 && Math.abs(ex) < P.r * .9)) {
        g.save(); g.translate(P.x, P.y); g.rotate(P.tilt);
        g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(ex, ey, rw * .9, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }

    // print grain over everything, fixed in place
    g.fillStyle = g.createPattern(grainImg, 'repeat');
    g.fillRect(0, 0, W, H);   // still: moving grain read as black specks crawling over the planet
  }

  size();
  let rq; new ResizeObserver(() => { cancelAnimationFrame(rq); rq = requestAnimationFrame(size); }).observe(host);

  let on = false;
  new IntersectionObserver(e => { on = e[0].isIntersecting; }, { rootMargin: '100px' }).observe(host);
  let last = 0;
  if (!still) (function loop(ms) { if (on && ms - last > 33) { last = ms; draw(ms / 1000); } requestAnimationFrame(loop); })(0);

}

// Archive: planet at the top right
const how = document.getElementById('more');
if (how) mount(how, (W, H, wide) => wide ? { x: W * .93, y: H * .3, r: Math.min(W, H * 1.5) * .17 } : { x: W * .98, y: W * .62, r: W * .24 });

// Hero: only "+" sparkles and grain over the WebGL stars; no planet, so the poster keeps all the attention
const fx = document.querySelector('.hero .bgfx');
if (fx) mount(fx, (W, H) => ({ x: -W, y: -H, r: 10 }), { dots: false, planet: false, cls: 'space-hero' });

// Case pages: stars and grain behind the title block, no planet
const top = document.querySelector('body > .top, main > .top, .top');
if (top && !document.querySelector('.hero')) mount(top, (W, H) => ({ x: -W, y: -H, r: 10 }), { planet: false, cls: 'space-top' });
