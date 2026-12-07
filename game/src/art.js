// Warung Senja — every pixel is drawn in code on a canvas.
// Warm palette on purpose: orange lamp light, teal night, string lights.
// This is the visual opposite of a cold blue-night lighthouse game.
const W = 1280, H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color.replace('A', String(alpha)));
  g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function woodPlank(ctx, x, y, w, h, base, dark) {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x, y + (h / 4) * i);
    ctx.lineTo(x + w, y + (h / 4) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 6; i++) {
    const yy = y + 8 + Math.random() * (h - 16);
    ctx.beginPath(); ctx.moveTo(x + 6, yy); ctx.lineTo(x + w - 6, yy + 3); ctx.stroke();
  }
}

function steam(ctx, x, y, t, n = 4) {
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#f5e6c8';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.35 + i / n) % 1;
    const yy = y - ph * 70;
    const xx = x + Math.sin(ph * 9 + i * 2.1) * 9;
    ctx.globalAlpha = 0.35 * (1 - ph);
    ctx.beginPath();
    ctx.moveTo(xx, yy + 18);
    ctx.quadraticCurveTo(xx + 8, yy + 8, xx, yy);
    ctx.stroke();
  }
  ctx.restore();
}

function stringLights(ctx, x0, y0, x1, y1, t, bulbs = 14) {
  const sag = 46;
  const pts = [];
  for (let i = 0; i <= bulbs; i++) {
    const u = i / bulbs;
    const x = x0 + (x1 - x0) * u;
    const y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag;
    pts.push([x, y]);
  }
  ctx.strokeStyle = '#3a2415';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const [x, y] of pts.slice(1)) ctx.lineTo(x, y);
  ctx.stroke();
  for (let i = 1; i < bulbs; i++) {
    const [x, y] = pts[i];
    const warm = i % 3 === 0 ? '#ffd27a' : (i % 3 === 1 ? '#ff9d5c' : '#ffe9b0');
    const fl = 0.75 + 0.25 * Math.sin(t * 2 + i * 1.7);
    glow(ctx, x, y + 8, 26, 'rgba(255,190,90,A)', 0.35 * fl);
    ctx.fillStyle = warm;
    ctx.beginPath(); ctx.arc(x, y + 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a10';
    ctx.fillRect(x - 3, y + 1, 6, 5);
  }
}

function drawStars(ctx, t, count = 60, ymax = 300) {
  for (let i = 0; i < count; i++) {
    const x = (i * 197.3) % W;
    const y = (i * 89.7) % ymax;
    const a = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.8 + i));
    ctx.fillStyle = `rgba(255,240,200,${a})`;
    const s = i % 5 === 0 ? 2.4 : 1.4;
    ctx.fillRect(x, y, s, s);
  }
}

function drawCat(ctx, x, y, s, t, awake) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // curled orange tabby
  ctx.fillStyle = '#e8913a';
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7b267';
  ctx.beginPath(); ctx.ellipse(4, 4, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
  // stripes
  ctx.strokeStyle = '#c96f1e'; ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(-18 + i * 8, -14); ctx.lineTo(-16 + i * 8, -4); ctx.stroke();
  }
  // head
  ctx.fillStyle = '#e8913a';
  ctx.beginPath(); ctx.arc(26, -14, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(16, -24); ctx.lineTo(20, -34); ctx.lineTo(26, -25); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(28, -26); ctx.lineTo(34, -35); ctx.lineTo(38, -25); ctx.closePath(); ctx.fill();
  // tail, slow sway
  const wag = Math.sin(t * 1.2) * 6;
  ctx.strokeStyle = '#e8913a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-30, 6); ctx.quadraticCurveTo(-48, -6 + wag, -40, -20 + wag); ctx.stroke();
  if (awake) {
    ctx.fillStyle = '#2a1a10';
    ctx.beginPath(); ctx.arc(30, -16, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d96a6a';
    ctx.beginPath(); ctx.arc(38, -10, 2.4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(30, -16, 3, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  ctx.restore();
}

function drawWoman(ctx, x, y, s, opts) {
  // opts: {skin, hair, hairStyle ('bun'|'long'|'scarf'), top, skirt, apron}
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // skirt / sarong
  ctx.fillStyle = opts.skirt;
  ctx.beginPath();
  ctx.moveTo(-26, 10); ctx.lineTo(26, 10); ctx.lineTo(34, 86); ctx.lineTo(-34, 86); ctx.closePath(); ctx.fill();
  if (opts.apron) {
    ctx.fillStyle = opts.apron;
    ctx.beginPath(); ctx.moveTo(-20, 12); ctx.lineTo(20, 12); ctx.lineTo(26, 80); ctx.lineTo(-26, 80); ctx.closePath(); ctx.fill();
  }
  // torso (kebaya)
  ctx.fillStyle = opts.top;
  rr(ctx, -24, -38, 48, 52, 14); ctx.fill();
  // arms
  ctx.fillStyle = opts.top;
  rr(ctx, -32, -34, 11, 44, 5); ctx.fill();
  rr(ctx, 21, -34, 11, 44, 5); ctx.fill();
  ctx.fillStyle = opts.skin;
  ctx.beginPath(); ctx.arc(-27, 12, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(27, 12, 6, 0, Math.PI * 2); ctx.fill();
  // head
  ctx.fillStyle = opts.skin;
  ctx.beginPath(); ctx.arc(0, -56, 19, 0, Math.PI * 2); ctx.fill();
  if (opts.hairStyle === 'bun') {
    ctx.fillStyle = opts.hair;
    ctx.beginPath(); ctx.arc(0, -60, 20, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -76, 8, 0, Math.PI * 2); ctx.fill();
  } else if (opts.hairStyle === 'long') {
    ctx.fillStyle = opts.hair;
    ctx.beginPath(); ctx.arc(0, -58, 20, Math.PI, Math.PI * 2); ctx.fill();
    rr(ctx, -21, -60, 9, 46, 4); ctx.fill();
    rr(ctx, 12, -60, 9, 46, 4); ctx.fill();
  } else if (opts.hairStyle === 'scarf') {
    ctx.fillStyle = opts.hair;
    ctx.beginPath(); ctx.arc(0, -57, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = opts.skin;
    ctx.beginPath(); ctx.arc(0, -55, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = opts.hair;
    ctx.beginPath(); ctx.arc(0, -60, 16, Math.PI, Math.PI * 2); ctx.fill();
  }
  // eyes + smile
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath(); ctx.arc(-7, -56, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(7, -56, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a3b1e'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -50, 5, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.restore();
}

function drawMan(ctx, x, y, s, opts) {
  // opts: {skin, shirt, pants, helmet (bool), jacket}
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = opts.pants;
  rr(ctx, -20, 20, 17, 62, 6); ctx.fill();
  rr(ctx, 3, 20, 17, 62, 6); ctx.fill();
  ctx.fillStyle = opts.shirt;
  rr(ctx, -26, -36, 52, 58, 12); ctx.fill();
  if (opts.jacket) {
    ctx.fillStyle = opts.jacket;
    rr(ctx, -26, -36, 52, 30, 10); ctx.fill();
  }
  ctx.fillStyle = opts.shirt;
  rr(ctx, -34, -32, 11, 42, 5); ctx.fill();
  rr(ctx, 23, -32, 11, 42, 5); ctx.fill();
  ctx.fillStyle = opts.skin;
  ctx.beginPath(); ctx.arc(-29, 12, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(29, 12, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = opts.skin;
  ctx.beginPath(); ctx.arc(0, -54, 18, 0, Math.PI * 2); ctx.fill();
  if (opts.helmet) {
    ctx.fillStyle = '#2f6f6a';
    ctx.beginPath(); ctx.arc(0, -56, 20, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-20, -58, 40, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-14, -72, 10, 12);
  } else {
    ctx.fillStyle = '#2a1a10';
    ctx.beginPath(); ctx.arc(0, -58, 18, Math.PI, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath(); ctx.arc(-6, -54, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -54, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a3b1e'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -48, 5, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.restore();
}

function drawMotorbike(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#2f6f6a';
  rr(ctx, -52, -26, 104, 20, 9); ctx.fill();
  ctx.fillStyle = '#e8913a';
  rr(ctx, -30, -34, 34, 12, 5); ctx.fill();
  ctx.strokeStyle = '#1c1c1c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(44, -22); ctx.lineTo(58, -34); ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(-42, 8, 17, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(46, 8, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#888';
  ctx.beginPath(); ctx.arc(-42, 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(46, 8, 7, 0, Math.PI * 2); ctx.fill();
  // headlamp glow
  glow(ctx, 62, -28, 30, 'rgba(255,220,140,A)', 0.5);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(58, -30, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGerobak(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // canopy
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.moveTo(-110, -86); ctx.lineTo(110, -86); ctx.lineTo(96, -58); ctx.lineTo(-96, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f5d9a8';
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(i * 30 - 12, -86, 24, 8);
  }
  // body
  woodPlank(ctx, -100, -58, 200, 84, '#8a5a2b', '#5d3a17');
  // glass display
  ctx.fillStyle = 'rgba(255,240,200,0.28)';
  rr(ctx, -88, -50, 176, 40, 6); ctx.fill();
  ctx.fillStyle = '#f7b267';
  ctx.beginPath(); ctx.arc(-60, -30, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-30, -30, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -30, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8913a';
  ctx.fillRect(-88, -6, 176, 6);
  // wheels
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath(); ctx.arc(-64, 40, 22, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(64, 40, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#888';
  ctx.beginPath(); ctx.arc(-64, 40, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(64, 40, 9, 0, Math.PI * 2); ctx.fill();
  // hanging lantern
  const sway = Math.sin(t * 1.4) * 4;
  ctx.strokeStyle = '#3a2415'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(sway, -34); ctx.stroke();
  glow(ctx, sway, -22, 34, 'rgba(255,190,90,A)', 0.55);
  ctx.fillStyle = '#ffb347';
  rr(ctx, sway - 9, -32, 18, 22, 5); ctx.fill();
  ctx.fillStyle = '#7a3b1e';
  ctx.fillRect(sway - 11, -36, 22, 5);
  ctx.restore();
}

export const Art = {
  drawTitle(ctx, t) {
    this.drawWarung(ctx, { dim: 0.55 }, t);
    ctx.fillStyle = 'rgba(20,8,2,0.55)';
    ctx.fillRect(0, 0, W, H);
    // warm sun disc behind the title
    glow(ctx, 640, 300, 320, 'rgba(255,170,80,A)', 0.5);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdf9e';
    ctx.font = 'bold 92px Georgia, serif';
    ctx.fillText('WARUNG SENJA', 640, 260);
    ctx.fillStyle = '#f7b267';
    ctx.font = 'italic 40px Georgia, serif';
    ctx.fillText('— Buku Resep yang Hilang —', 640, 322);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('Warung Bu Siti sudah berdiri 40 tahun. Malam ini, buku resepnya hilang.', 640, 400);
    ctx.fillText('Kamu Rani, cucunya. Temukan buku itu sebelum fajar, atau festival tanpa soto.', 640, 432);
    // start button
    const pulse = 1 + 0.03 * Math.sin(t * 3);
    ctx.save();
    ctx.translate(640, 540); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#c0392b';
    rr(ctx, -150, -34, 300, 68, 34); ctx.fill();
    ctx.strokeStyle = '#ffdf9e'; ctx.lineWidth = 2.5;
    rr(ctx, -150, -34, 300, 68, 34); ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('Mulai Mencari', 0, 11);
    ctx.restore();
    ctx.textAlign = 'left';
  },

  drawWarung(ctx, state, t) {
    const dim = state.dim || 0;
    // wall — warm terracotta
    const wall = ctx.createLinearGradient(0, 0, 0, 520);
    wall.addColorStop(0, '#8a4a22');
    wall.addColorStop(1, '#a85f2c');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, 520);
    // floor — wooden planks
    woodPlank(ctx, 0, 520, W, 200, '#6b4423', '#4a2c14');
    // window: teal night + stars
    ctx.fillStyle = '#0e3a3a';
    rr(ctx, 48, 80, 240, 220, 10); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.rect(48, 80, 240, 220); ctx.clip();
    drawStars(ctx, t, 40, 220);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(240, 130, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0e3a3a';
    ctx.beginPath(); ctx.arc(252, 122, 20, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#5d3a17'; ctx.lineWidth = 8;
    ctx.strokeRect(48, 80, 240, 220);
    ctx.beginPath(); ctx.moveTo(168, 80); ctx.lineTo(168, 300); ctx.stroke();
    // recipe shelf
    ctx.fillStyle = '#5d3a17';
    rr(ctx, 330, 110, 230, 200, 8); ctx.fill();
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = '#7a4a22';
      ctx.fillRect(340, 168 + r * 62, 210, 10);
      for (let i = 0; i < 5; i++) {
        const bx = 350 + i * 42;
        const by = 132 + r * 62;
        ctx.fillStyle = ['#c0392b', '#2f6f6a', '#e8913a', '#7a4a22', '#a85f2c'][i];
        ctx.fillRect(bx, by, 30, 36);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(bx, by, 30, 5);
      }
    }
    // one book glowing when it matters
    if (state.bookHint) {
      glow(ctx, 470, 200, 40, 'rgba(255,220,140,A)', 0.5);
    }
    // storage door (GUDANG)
    ctx.fillStyle = '#5d3a17';
    rr(ctx, 590, 150, 110, 280, 8); ctx.fill();
    woodPlank(ctx, 598, 158, 94, 264, '#7a4a22', '#5d3a17');
    ctx.fillStyle = '#f5d9a8';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('GUDANG', 645, 185);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.arc(684, 300, 6, 0, Math.PI * 2); ctx.fill();
    // hanging lamp
    ctx.strokeStyle = '#3a2415'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(760, 0); ctx.lineTo(760, 96); ctx.stroke();
    const flick = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1);
    glow(ctx, 760, 150, 190, 'rgba(255,180,80,A)', 0.45 * flick);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(760, 118, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a3b1e';
    ctx.beginPath(); ctx.moveTo(736, 118); ctx.lineTo(784, 118); ctx.lineTo(772, 84); ctx.lineTo(748, 84); ctx.closePath(); ctx.fill();
    // counter
    woodPlank(ctx, 730, 400, 360, 130, '#8a5a2b', '#5d3a17');
    ctx.fillStyle = '#a8703a';
    ctx.fillRect(730, 400, 360, 14);
    // jars on the counter
    const jars = [[790, '#e8913a', 'KERUPUK'], [850, '#4a2c14', 'KOPI'], [910, '#f5e6c8', 'GULA']];
    for (const [jx, col, label] of jars) {
      ctx.fillStyle = 'rgba(255,245,220,0.85)';
      rr(ctx, jx - 24, 330, 48, 70, 8); ctx.fill();
      ctx.fillStyle = col;
      rr(ctx, jx - 24, 352, 48, 48, 6); ctx.fill();
      ctx.fillStyle = '#7a3b1e';
      rr(ctx, jx - 26, 322, 52, 12, 5); ctx.fill();
      ctx.fillStyle = '#5d3a17';
      ctx.font = 'bold 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, jx, 418);
      ctx.textAlign = 'left';
    }
    // stove with steaming pot (left)
    ctx.fillStyle = '#3a3a3a';
    rr(ctx, 70, 420, 230, 110, 10); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(90, 400, 190, 22);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(185, 380, 62, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7a3b1e';
    ctx.beginPath(); ctx.arc(185, 380, 62, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#e8913a';
    ctx.beginPath(); ctx.arc(185, 378, 52, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(120, 368, 14, 8); ctx.fillRect(236, 368, 14, 8);
    steam(ctx, 185, 340, t, 5);
    // fire glow under the pot
    glow(ctx, 185, 430, 60, 'rgba(255,120,40,A)', 0.35 + 0.1 * Math.sin(t * 5));
    // rice sacks
    ctx.fillStyle = '#d9c49a';
    for (let i = 0; i < 3; i++) {
      const sx = 350 + i * 62;
      rr(ctx, sx, 520, 66, 84, 22); ctx.fill();
      ctx.strokeStyle = '#a8895a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx + 8, 545); ctx.lineTo(sx + 58, 545); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx + 8, 575); ctx.lineTo(sx + 58, 575); ctx.stroke();
    }
    ctx.fillStyle = '#5d3a17';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('BERAS', 368, 565);
    // door to the street (right) — teal night glow
    ctx.fillStyle = '#0e3a3a';
    rr(ctx, 1110, 120, 140, 400, 10); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.rect(1110, 120, 140, 400); ctx.clip();
    drawStars(ctx, t, 25, 400);
    glow(ctx, 1180, 470, 90, 'rgba(255,190,90,A)', 0.4);
    ctx.restore();
    ctx.strokeStyle = '#5d3a17'; ctx.lineWidth = 8;
    ctx.strokeRect(1110, 120, 140, 400);
    ctx.fillStyle = '#f5d9a8';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('JALAN', 1180, 145);
    ctx.textAlign = 'left';
    // characters
    drawWoman(ctx, 905, 380, 1.15, { skin: '#c98d5f', hair: '#d9d9d9', hairStyle: 'bun', top: '#2f6f6a', skirt: '#5d3a17', apron: '#f5e6c8' });
    drawCat(ctx, 430, 505, 1.0, t, state.catAwake);
    drawWoman(ctx, 545, 470, 1.0, { skin: '#e8b88a', hair: '#2a1a10', hairStyle: 'long', top: '#e8a13a', skirt: '#7a4a22' });
    if (dim) {
      ctx.fillStyle = `rgba(20,8,2,${dim})`;
      ctx.fillRect(0, 0, W, H);
    }
  },

  drawStreet(ctx, state, t) {
    // teal night sky
    const sky = ctx.createLinearGradient(0, 0, 0, 520);
    sky.addColorStop(0, '#0a2e2e');
    sky.addColorStop(0.7, '#123f3f');
    sky.addColorStop(1, '#1a4a3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 520);
    drawStars(ctx, t, 70, 320);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(1080, 90, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a2e2e';
    ctx.beginPath(); ctx.arc(1096, 80, 27, 0, Math.PI * 2); ctx.fill();
    // mosque silhouette
    ctx.fillStyle = '#081f1f';
    ctx.fillRect(1020, 300, 220, 220);
    ctx.beginPath(); ctx.arc(1130, 300, 62, Math.PI, 0); ctx.fill();
    ctx.fillRect(1240, 180, 26, 340);
    ctx.beginPath(); ctx.arc(1253, 180, 18, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(1130, 252, 8, 0, Math.PI * 2); ctx.fill();
    // festival stage in the distance
    ctx.fillStyle = '#0d2a24';
    ctx.fillRect(90, 380, 300, 140);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(90, 380); ctx.lineTo(390, 380); ctx.lineTo(370, 350); ctx.lineTo(110, 350); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('PANGGUNG FESTIVAL', 240, 402);
    ctx.textAlign = 'left';
    // string lights
    stringLights(ctx, 0, 40, 640, 90, t, 16);
    stringLights(ctx, 640, 90, 1280, 30, t, 16);
    // street ground
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(0, 520, W, 200);
    ctx.fillStyle = '#3a2f22';
    ctx.fillRect(0, 520, W, 10);
    // warm light pools
    glow(ctx, 400, 600, 130, 'rgba(255,190,90,A)', 0.25);
    glow(ctx, 850, 600, 150, 'rgba(255,190,90,A)', 0.3);
    // gerobak + Ibu Marni
    drawGerobak(ctx, 850, 470, 1.05, t);
    drawWoman(ctx, 1050, 470, 1.0, { skin: '#d9a06a', hair: '#c0392b', hairStyle: 'scarf', top: '#8e44ad', skirt: '#5d3a17' });
    // Pak Dedi + motorbike
    drawMotorbike(ctx, 400, 560, 1.0);
    drawMan(ctx, 330, 480, 1.05, { skin: '#c98d5f', shirt: '#2f6f6a', pants: '#2a2a2a', helmet: true, jacket: '#e8913a' });
    // the cat guarding under the gerobak
    drawCat(ctx, 800, 610, 0.95, t, state.catAwake);
    // Rani
    drawWoman(ctx, 160, 500, 1.0, { skin: '#e8b88a', hair: '#2a1a10', hairStyle: 'long', top: '#e8a13a', skirt: '#7a4a22' });
  },

  drawEnding(ctx, state, t) {
    // dawn sky — pink and orange
    const sky = ctx.createLinearGradient(0, 0, 0, 520);
    sky.addColorStop(0, '#f7b267');
    sky.addColorStop(0.55, '#f4845f');
    sky.addColorStop(1, '#ffd6a5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 520);
    glow(ctx, 640, 420, 260, 'rgba(255,240,180,A)', 0.8);
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath(); ctx.arc(640, 420, 70, 0, Math.PI * 2); ctx.fill();
    // festival flags
    ctx.strokeStyle = '#7a3b1e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(1280, 80); ctx.stroke();
    const cols = ['#c0392b', '#e8913a', '#2f6f6a', '#f5d9a8'];
    for (let i = 0; i < 24; i++) {
      const x = 30 + i * 54;
      const y = 120 - (i / 24) * 40 + Math.sin(t * 2 + i) * 4;
      ctx.fillStyle = cols[i % 4];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22, y + 2); ctx.lineTo(x + 11, y + 26); ctx.closePath(); ctx.fill();
    }
    // warung front with BUKA sign
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, 520, W, 200);
    woodPlank(ctx, 380, 380, 520, 140, '#a85f2c', '#5d3a17');
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(360, 380); ctx.lineTo(920, 380); ctx.lineTo(890, 330); ctx.lineTo(390, 330); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('WARUNG BU SITI — BUKA', 640, 372);
    ctx.textAlign = 'left';
    steam(ctx, 560, 380, t, 4);
    steam(ctx, 720, 380, t, 4);
    // people
    drawWoman(ctx, 520, 500, 1.05, { skin: '#c98d5f', hair: '#d9d9d9', hairStyle: 'bun', top: '#2f6f6a', skirt: '#5d3a17', apron: '#f5e6c8' });
    drawWoman(ctx, 640, 500, 1.0, { skin: '#e8b88a', hair: '#2a1a10', hairStyle: 'long', top: '#e8a13a', skirt: '#7a4a22' });
    drawMan(ctx, 760, 500, 1.0, { skin: '#c98d5f', shirt: '#2f6f6a', pants: '#2a2a2a', helmet: false });
    drawCat(ctx, 830, 640, 0.9, t, true);
    // ending panel
    ctx.fillStyle = 'rgba(30,12,4,0.82)';
    rr(ctx, 240, 560, 800, 130, 16); ctx.fill();
    ctx.strokeStyle = '#ffdf9e'; ctx.lineWidth = 2;
    rr(ctx, 240, 560, 800, 130, 16); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffdf9e';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText('Selamat pagi. Warung sudah buka.', 640, 606);
    ctx.fillStyle = '#f5e6c8';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Soto Ayam Bu Siti tersaji di festival — selesai dalam ${state.timeText}.`, 640, 640);
    ctx.fillStyle = '#f7b267';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('Klik untuk Main Lagi', 640, 672);
    ctx.textAlign = 'left';
  },
};
