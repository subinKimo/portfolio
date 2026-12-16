// big-screen viewer: the picture opens fitted to the window; − / + / Fit buttons, ctrl+wheel and double-click zoom; drag to move a zoomed picture
// all controls sit in one floating bar at the bottom centre: ← prev · − Fit + · next →
window.fitZoom = (box, img, prev, next) => {
  const ctl = document.createElement('div'); ctl.className = 'zm';
  ctl.innerHTML = '<span class="zm__z"><button type="button" class="zm__out" aria-label="축소">−</button><button type="button" class="zm__fit" aria-label="창에 맞추기">Fit</button><button type="button" class="zm__in" aria-label="확대">+</button></span>';
  if (prev) ctl.prepend(prev); if (next) ctl.append(next);
  box.parentElement.append(ctl);
  const [bOut, bFit, bIn] = ['.zm__out', '.zm__fit', '.zm__in'].map(q => ctl.querySelector(q));
  let fit = 1, s = 1, fitted = true;
  const pad = () => { const c = getComputedStyle(box); return [parseFloat(c.paddingLeft) + parseFloat(c.paddingRight), parseFloat(c.paddingTop) + parseFloat(c.paddingBottom)]; };
  const apply = (ns, cx, cy) => {
    if (!img.naturalWidth) return;
    const r = box.getBoundingClientRect();
    cx ??= r.width / 2; cy ??= r.height / 2;
    const fx = (box.scrollLeft + cx) / Math.max(1, box.scrollWidth), fy = (box.scrollTop + cy) / Math.max(1, box.scrollHeight);
    s = Math.min(Math.max(ns, Math.min(fit, .1)), 4);
    img.style.width = Math.round(img.naturalWidth * s) + 'px';
    img.style.maxWidth = 'none';
    box.classList.toggle('zm-big', s > fit + .001);
    box.scrollLeft = fx * box.scrollWidth - cx; box.scrollTop = fy * box.scrollHeight - cy;
    bFit.textContent = fitted ? 'Fit' : Math.round(s * 100) + '%';
  };
  const refit = () => {
    if (!img.naturalWidth) return;
    const [px, py] = pad();
    fit = Math.min((box.clientWidth - px) / img.naturalWidth, (box.clientHeight - py) / img.naturalHeight, 1);
    if (fitted) { apply(fit); box.scrollTop = box.scrollLeft = 0; }
  };
  const zoomTo = (ns, cx, cy) => { fitted = false; apply(ns, cx, cy); };
  // from fitted, + first shows the picture at its own size (100%), then steps up
  bIn.addEventListener('click', () => zoomTo(fitted && fit < 1 ? 1 : s * 1.5));
  bOut.addEventListener('click', () => { if (s / 1.5 <= fit) { fitted = true; refit(); } else zoomTo(s / 1.5); });
  bFit.addEventListener('click', () => { fitted = true; refit(); });
  img.addEventListener('load', () => { fitted = true; refit(); });
  addEventListener('resize', refit);
  box.addEventListener('wheel', e => {
    if (!e.ctrlKey) return; e.preventDefault();
    const r = box.getBoundingClientRect(), ns = s * (e.deltaY < 0 ? 1.15 : 1 / 1.15);
    if (ns <= fit) { fitted = true; refit(); } else zoomTo(ns, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  img.addEventListener('dblclick', e => {
    const r = box.getBoundingClientRect();
    if (fitted) zoomTo(Math.max(1, fit * 2), e.clientX - r.left, e.clientY - r.top); else { fitted = true; refit(); }
  });
  // drag to move
  let drag = null;
  box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || !box.classList.contains('zm-big')) return; drag = { x: e.clientX, y: e.clientY, l: box.scrollLeft, t: box.scrollTop }; box.classList.add('zm-drag'); box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (!drag) return; box.scrollLeft = drag.l - (e.clientX - drag.x); box.scrollTop = drag.t - (e.clientY - drag.y); });
  const end = () => { drag = null; box.classList.remove('zm-drag'); };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  img.draggable = false;
  return { refit: () => { fitted = true; requestAnimationFrame(refit); } };
};

// slide rows: drag with the mouse to move sideways; a drag never counts as a click on a screen
window.dragScroll = row => {
  let d = null, moved = false;
  row.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button) return;
    d = { x: e.clientX, l: row.scrollLeft }; moved = false;
  });
  addEventListener('pointermove', e => {
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!moved && Math.abs(dx) > 5) { moved = true; row.classList.add('dragging'); }
    if (moved) { e.preventDefault(); row.scrollLeft = d.l - dx; }
  });
  addEventListener('pointerup', () => {
    if (!d) return; d = null;
    if (!moved) return;
    // let snapping settle on the nearest screen after the drag
    const l = row.scrollLeft; row.classList.remove('dragging'); row.scrollLeft = l;
    const eat = e => { e.stopPropagation(); e.preventDefault(); };
    row.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => { moved = false; row.removeEventListener('click', eat, { capture: true }); }, 50);
  });
  row.addEventListener('dragstart', e => e.preventDefault());
};
