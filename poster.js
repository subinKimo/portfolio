// The hero poster, drawn with real type: the name set bigger than the sheet so it
// runs off the edges, a filled line and an outlined line in turn, two small lines.
export async function drawPoster(F = { family: 'Panchang', weight: 800 }, land = false, LV = 'A') {
  await Promise.all([
    document.fonts.load(`${F.weight} 200px "${F.family}"`),
    document.fonts.load('700 30px "Space Mono"'),
  ]).catch(() => {});
  const W = land ? 2000 : 1500, H = land ? 1500 : 2000, c = document.createElement('canvas');
  const fw = 1;   // landscape: lines a bit narrower than the sheet so more of them fit
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#D4FF2A'; g.fillRect(0, 0, W, H);
  // paper grain
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
  // ── old paper, under the ink: uneven tone, fibres ──
  {
    let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) {            // mottled tone: big soft patches a shade yellower or duller
      const x = r() * W, y = r() * H, rad = 120 + r() * 380, gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const tone = r() < .6 ? '200,215,40' : '236,255,120';
      gr.addColorStop(0, `rgba(${tone},${.06 + r() * .08})`); gr.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {          // paper fibres
      const x = r() * W, y = r() * H, l = 4 + r() * 16, a = r() * 6.3;
      g.globalAlpha = .08 + r() * .12; g.strokeStyle = r() < .5 ? '#9FB81A' : '#F2FFB0'; g.lineWidth = .6 + r() * .8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    g.globalAlpha = 1;
  }

  const ink = '#0C0C0C', M = 70;
  g.fillStyle = ink; g.strokeStyle = ink; g.textBaseline = 'alphabetic';

  if (land) {
    // landscape: the same stacked lines as the portrait sheet, each line stretched wide to fill
    // the sheet (letters pulled sideways), small lines kept at their true shape
    g.font = '700 30px "Space Mono"';
    g.fillText('(PORTFOLIO 2026)', M, 100);
    g.textAlign = 'right'; g.fillText('SEOUL', W - M, 100); g.textAlign = 'left';
    g.fillText('UX/UI DESIGNER — 10 YEARS', M, H - 52);
    g.textAlign = 'right'; g.fillText('APP / WEB / PUBLISHING', W - M, H - 52); g.textAlign = 'left';
    const L = [['KIM', 1.32, -.1, 'fill'], ['SUBIN', 1.18, -.02, 'fill'], ['UX/UI', .98, .07, 'line'],
               ['DESIGN', 1.3, -.2, 'fill'], ['KIM SUBIN', 1.55, -.12, 'line'], ['SUBIN', 1.18, -.02, 'fill']];
    const PW0 = 1500, sx = W / PW0;          // lay out as if 1500 wide, then pull sideways
    const top = 130, bottom = H - 105, gap = 14, sy = .76;
    let y = top;
    g.save(); g.beginPath(); g.rect(0, top - 8, W, bottom - top + 8); g.clip();
    for (let i = 0; y < bottom; i++) {
      const [txt, wide, shift, mode] = L[i % L.length];
      g.font = `${F.weight} 100px "${F.family}"`;
      const size = 100 * PW0 * wide / g.measureText(txt).width;
      g.font = `${F.weight} ${size}px "${F.family}"`;
      const m = g.measureText(txt), h = (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * sy;
      g.save(); g.translate(PW0 * shift * sx, y); g.scale(sx, sy);
      if (mode === 'fill') g.fillText(txt, 0, m.actualBoundingBoxAscent);
      else { g.lineWidth = Math.max(3, size * .012) / Math.sqrt(sx * sy); g.strokeText(txt, 0, m.actualBoundingBoxAscent); }
      g.restore();
      y += h + gap;
    }
    g.restore();
  } else {
  // small lines, top and bottom
    g.font = '700 30px "Space Mono"';
    g.fillText('(PORTFOLIO 2026)', M, 110);
    g.textAlign = 'right'; g.fillText('SEOUL', W - M, 110); g.textAlign = 'left';
    g.fillText('UX/UI DESIGNER — 10 YEARS', M, H - 70);
    g.textAlign = 'right'; g.fillText('APP / WEB / PUBLISHING', W - M, H - 70); g.textAlign = 'left';

    // the name: each line wider than the sheet, nudged left or right so it is cut at the edges
    const lines = [
      ['KIM', 1.32, -.1, 'fill'],
      ['SUBIN', 1.18, -.02, 'fill'],
      ['UX/UI', .98, .07, 'line'],
      ['DESIGN', 1.3, -.2, 'fill'],
      ['KIM SUBIN', 1.55, -.12, 'line'],
      ['SUBIN', 1.18, -.02, 'fill'],
    ];
    const top = 160, bottom = H - 130, gap = 18;
    let y = top;
    g.save();
    g.beginPath(); g.rect(0, top - 10, W, bottom - top + 10); g.clip();
    for (let i = 0; y < bottom; i++) {
      const [txt, wide, shift, mode] = lines[i % lines.length];
      g.font = `${F.weight} 100px "${F.family}"`;
      const size = 100 * W * wide * fw / g.measureText(txt).width;
      g.font = `${F.weight} ${size}px "${F.family}"`;
      const m = g.measureText(txt), h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const x = W * shift * fw;
      if (mode === 'fill') g.fillText(txt, x, y + m.actualBoundingBoxAscent);
      else { g.lineWidth = Math.max(3, size * .012); g.strokeText(txt, x, y + m.actualBoundingBoxAscent); }
      y += h + gap;
    }
    g.restore();
  }
  // ── wear: faded ink, scuffs, two fold lines, darker grubby edges ──
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.save();
  // ink worn off in patches: little paper-coloured blobs over the type
  g.fillStyle = '#D4FF2A';
  for (let i = 0; i < 3200; i++) {            // tiny specks where the ink flaked
    const x = rnd() * W, y = rnd() * H, r = .8 + Math.pow(rnd(), 2) * 3.2;
    g.globalAlpha = .35 + rnd() * .5; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // fine scratches
  g.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W, y = rnd() * H, l = 20 + rnd() * 160, a = rnd() * Math.PI;
    g.globalAlpha = .15 + rnd() * .25; g.strokeStyle = rnd() < .5 ? '#F4FFB8' : '#0C0C0C'; g.lineWidth = .6 + rnd() * 1.4;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + (rnd() - .5) * 20, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // fold lines: a dark crease with a light edge beside it
  const fold = (x1, y1, x2, y2) => {
    g.globalAlpha = .22; g.strokeStyle = '#000'; g.lineWidth = 3; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.globalAlpha = .35; g.strokeStyle = '#F6FFC8'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1 + 3, y1 + 3); g.lineTo(x2 + 3, y2 + 3); g.stroke();
  };
  fold(0, H * .5, W, H * .5 + 6); fold(W * .5, 0, W * .5 - 5, H);
  // grubby edges: soft dark blots along the border
  for (let i = 0; i < 260; i++) {
    const side = Math.floor(rnd() * 4), t = rnd(), r = 10 + rnd() * 40, inset = rnd() * 22;
    const x = side === 0 ? inset : side === 1 ? W - inset : t * W, y = side === 2 ? inset : side === 3 ? H - inset : t * H;
    g.globalAlpha = .02 + rnd() * .035; g.fillStyle = '#5A5A1A';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // one faint ring from a cup set down on it
  g.globalAlpha = .07; g.strokeStyle = '#6B6420'; g.lineWidth = 10;
  g.beginPath(); g.arc(W * .74, H * .82, 150, .3, 5.6); g.stroke();
  g.restore();
  // ── old paper, over everything: faded overall, grubby worn edges, dog-eared corner, extra creases ──
  {
    let sd = 23; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.globalAlpha = .07; g.fillStyle = '#E9EE9A'; g.fillRect(0, 0, W, H);          // sun-faded
    for (let i = 0; i < 900; i++) {           // worn edges: dirt and pale scuffs hugging the border
      const side = Math.floor(r() * 4), t = r(), inset = Math.pow(r(), 2) * 34, rad = 3 + r() * 14;
      const x = side === 0 ? inset : side === 1 ? W - inset : t * W, y = side === 2 ? inset : side === 3 ? H - inset : t * H;
      g.globalAlpha = .05 + r() * .12; g.fillStyle = r() < .55 ? '#4A4A18' : '#F4FFC4';
      g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    // a corner folded over once and flattened: a pale triangle with a dark crease
    g.globalAlpha = .28; g.fillStyle = '#F2FFB8';
    g.beginPath(); g.moveTo(W, H - 170); g.lineTo(W, H); g.lineTo(W - 170, H); g.closePath(); g.fill();
    g.globalAlpha = .35; g.strokeStyle = '#2A2A10'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(W, H - 170); g.lineTo(W - 170, H); g.stroke();
    // a few soft creases at odd angles
    for (let i = 0; i < 5; i++) {
      const x1 = r() * W, y1 = r() * H, a = r() * 3.14, l = 300 + r() * 700;
      const x2 = x1 + Math.cos(a) * l, y2 = y1 + Math.sin(a) * l;
      g.globalAlpha = .12; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.globalAlpha = .22; g.strokeStyle = '#F6FFD0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x1 + 2, y1 + 2); g.lineTo(x2 + 2, y2 + 2); g.stroke();
    }
    g.globalAlpha = 1;
  }
  return c;
}
