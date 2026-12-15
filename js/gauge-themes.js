// Uiterlijk van de meters rechtsonder: het paneel en de wijzers passen bij je vlieger,
// de brandstoftank past bij je raket.
(function () {
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const TAU = Math.PI * 2;
  const line = (ctx, x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const dot = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };

  // ---------- versiering op het paneel: deco(ctx, x, y, w, h, t), al geknipt binnen het paneel ----------
  const DECO = {
    wood(ctx, x, y, w, h) { // houtnerf (het oude paneel)
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
      for (let i = 1; i < 5; i++) line(ctx, x + 10, y + i * h / 5, x + w - 10, y + i * h / 5 + 3);
    },
    veins(ctx, x, y, w, h) { // bladnerven: een middennerf met zijtakjes
      ctx.strokeStyle = 'rgba(230,255,190,0.22)'; ctx.lineWidth = 3;
      line(ctx, x, y + h * 0.55, x + w, y + h * 0.45);
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 8; i++) {
        const bx = x + (i + 0.5) * w / 8, by = y + h * (0.55 - 0.1 * (i + 0.5) / 8);
        line(ctx, bx, by, bx + w * 0.07, y + 4); line(ctx, bx, by, bx + w * 0.07, y + h - 4);
      }
    },
    palm(ctx, x, y, w, h) { // schuine palmbladeren
      ctx.strokeStyle = 'rgba(200,240,140,0.18)'; ctx.lineWidth = 5;
      for (let i = -3; i < w / 14; i++) line(ctx, x + i * 14, y + h, x + i * 14 + h * 0.6, y);
    },
    news(ctx, x, y, w, h) { // krantenkolommen met regeltjes tekst
      ctx.fillStyle = 'rgba(40,40,40,0.13)';
      const cols = Math.max(3, Math.round(w / 55)), cw = w / cols;
      for (let c = 0; c < cols; c++) for (let r = 0; r < h / 6; r++) {
        const len = (0.55 + hash(c * 31 + r) * 0.35) * (cw - 10);
        ctx.fillRect(x + c * cw + 5, y + 6 + r * 6, len, 2);
      }
      ctx.fillStyle = 'rgba(40,40,40,0.2)';
      for (let c = 1; c < cols; c++) ctx.fillRect(x + c * cw - 1, y + 4, 1, h - 8);
    },
    spots(ctx, x, y, w, h) { // vlinderstippen langs de rand
      ctx.fillStyle = 'rgba(255,250,235,0.75)';
      for (let i = 0; i < w / 22; i++) { dot(ctx, x + 11 + i * 22, y + 5, 3.2); dot(ctx, x + 11 + i * 22, y + h - 5, 3.2); }
      ctx.fillStyle = 'rgba(58,42,26,0.35)';
      for (let i = 0; i < w / 44; i++) dot(ctx, x + 22 + i * 44, y + h / 2, 6);
    },
    rain(ctx, x, y, w, h, t) { // vallende regendruppels
      ctx.strokeStyle = 'rgba(230,245,255,0.45)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      for (let i = 0; i < 18; i++) {
        const dx = x + hash(i) * w, dy = y + ((hash(i + 50) + t * 0.6) % 1) * (h + 10) - 5;
        line(ctx, dx, dy, dx - 2, dy + 6);
      }
    },
    stripes(ctx, x, y, w, h, t, th) { // zeildoek: brede strepen
      ctx.fillStyle = th.alt;
      for (let i = 0; i < w / 24; i += 2) ctx.fillRect(x + i * 24, y, 24, h);
    },
    sheen(ctx, x, y, w, h, t) { // glanzende zijde: een schuivend glimlicht
      const sx = x + ((t * 0.15) % 1.6 - 0.3) * w;
      const g = ctx.createLinearGradient(sx - 60, 0, sx + 60, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(255,230,255,0.12)'; ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x, y + h * i / 6); ctx.bezierCurveTo(x + w * 0.3, y + h * i / 6 + 10, x + w * 0.6, y + h * i / 6 - 10, x + w, y + h * i / 6 + 4); ctx.stroke(); }
    },
    clouds(ctx, x, y, w, h, t) { // drijvende wolkjes
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 5; i++) {
        const cx = x + ((hash(i) + t * 0.02) % 1) * (w + 60) - 30, cy = y + (0.2 + hash(i + 9) * 0.6) * h, s = 8 + hash(i + 3) * 8;
        dot(ctx, cx, cy, s); dot(ctx, cx + s, cy - s * 0.4, s * 0.8); dot(ctx, cx + s * 1.8, cy, s * 0.7);
      }
    },
    carpet(ctx, x, y, w, h, t, th) { // tapijtrand met ruitjes en kwastjes
      ctx.fillStyle = th.alt; ctx.fillRect(x, y + 5, w, 4); ctx.fillRect(x, y + h - 9, w, 4);
      ctx.fillStyle = '#f5c03b';
      for (let i = 0; i < w / 16; i++) for (const yy of [y + 7, y + h - 7]) {
        const cx = x + 8 + i * 16; ctx.beginPath(); ctx.moveTo(cx, yy - 4); ctx.lineTo(cx + 4, yy); ctx.lineTo(cx, yy + 4); ctx.lineTo(cx - 4, yy); ctx.fill();
      }
    },
    rivets(ctx, x, y, w, h) { // metalen platen met klinknagels
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1.5;
      for (let i = 1; i < w / 60; i++) line(ctx, x + i * 60, y, x + i * 60, y + h);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < w / 15; i++) { dot(ctx, x + 7 + i * 15, y + 6, 1.6); dot(ctx, x + 7 + i * 15, y + h - 6, 1.6); }
    },
    weave(ctx, x, y, w, h) { // gevlochten riet
      ctx.fillStyle = 'rgba(90,70,30,0.18)';
      for (let i = 0; i < w / 12; i++) for (let j = 0; j < h / 12; j++) if ((i + j) % 2) ctx.fillRect(x + i * 12, y + j * 12, 12, 12);
    },
    bamboo(ctx, x, y, w, h) { // liggende bamboestengels met knopen
      const n = 5, sh = h / n;
      for (let j = 0; j < n; j++) {
        ctx.fillStyle = j % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'; ctx.fillRect(x, y + j * sh, w, sh);
        ctx.fillStyle = 'rgba(60,80,20,0.35)'; ctx.fillRect(x, y + j * sh, w, 1.5);
        for (let i = 0; i < w / 50 + 1; i++) ctx.fillRect(x + ((i + (j % 2) * 0.5) * 50), y + j * sh, 3, sh);
      }
    },
    feather(ctx, x, y, w, h) { // veerschacht met baardjes
      ctx.strokeStyle = 'rgba(150,140,125,0.45)'; ctx.lineWidth = 2.5;
      line(ctx, x, y + h / 2, x + w, y + h / 2);
      ctx.lineWidth = 1;
      for (let i = 0; i < w / 6; i++) { const bx = x + i * 6; line(ctx, bx, y + h / 2, bx - 14, y + 2); line(ctx, bx, y + h / 2, bx - 14, y + h - 2); }
    },
    waves(ctx, x, y, w, h, t) { // golfjes (haai)
      ctx.strokeStyle = 'rgba(238,242,244,0.25)'; ctx.lineWidth = 2;
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        for (let i = 0; i <= w; i += 4) { const yy = y + h * (j + 0.6) / 4 + Math.sin(i / 14 + t * 2 + j) * 3; i ? ctx.lineTo(x + i, yy) : ctx.moveTo(x, yy); }
        ctx.stroke();
      }
    },
    chevrons(ctx, x, y, w, h, t, th) { // zwaluwstaartjes: pijltjes naar achteren
      ctx.strokeStyle = th.alt; ctx.lineWidth = 3;
      for (let i = 0; i < w / 26 + 1; i++) {
        const bx = x + i * 26 - ((t * 30) % 26);
        ctx.beginPath(); ctx.moveTo(bx + 10, y + 4); ctx.lineTo(bx, y + h / 2); ctx.lineTo(bx + 10, y + h - 4); ctx.stroke();
      }
    },
    bolts(ctx, x, y, w, h, t) { // bliksemschichtjes die af en toe flitsen
      for (let i = 0; i < w / 40; i++) {
        const on = Math.sin(t * 3 + i * 2.1) > 0.2;
        ctx.strokeStyle = on ? 'rgba(255,210,63,0.75)' : 'rgba(255,210,63,0.25)'; ctx.lineWidth = 2.5;
        const bx = x + 20 + i * 40;
        ctx.beginPath(); ctx.moveTo(bx + 4, y + 4); ctx.lineTo(bx - 4, y + h * 0.45); ctx.lineTo(bx + 4, y + h * 0.55); ctx.lineTo(bx - 4, y + h - 4); ctx.stroke();
      }
    },
    ruler(ctx, x, y, w, h) { // potlood: liniaalstreepjes langs de rand
      ctx.fillStyle = 'rgba(60,40,0,0.45)';
      for (let i = 0; i < w / 5; i++) { const l = i % 10 === 0 ? 9 : i % 5 === 0 ? 6 : 3.5; ctx.fillRect(x + i * 5, y, 1, l); ctx.fillRect(x + i * 5, y + h - l, 1, l); }
    },
    brushed(ctx, x, y, w, h) { // geborsteld staal
      for (let i = 0; i < h; i += 2) { ctx.fillStyle = `rgba(255,255,255,${0.04 + hash(i) * 0.08})`; ctx.fillRect(x, y + i, w, 1); }
    },
    flames(ctx, x, y, w, h, t) { // flakkerende vlammenstreep onderlangs
      for (let i = 0; i < w / 14 + 1; i++) {
        const fx = x + i * 14, fh = h * (0.25 + 0.15 * Math.sin(t * 8 + i * 1.7));
        ctx.fillStyle = 'rgba(255,122,26,0.55)';
        ctx.beginPath(); ctx.moveTo(fx - 7, y + h); ctx.quadraticCurveTo(fx - 3, y + h - fh * 0.6, fx, y + h - fh); ctx.quadraticCurveTo(fx + 3, y + h - fh * 0.6, fx + 7, y + h); ctx.fill();
      }
    },
    hazard(ctx, x, y, w, h) { // straaljager: geel-zwarte waarschuwingsrand en klinknagels
      ctx.save(); ctx.beginPath(); ctx.rect(x, y + h - 7, w, 7); ctx.clip();
      ctx.fillStyle = '#f5c03b'; ctx.fillRect(x, y + h - 7, w, 7);
      ctx.fillStyle = '#1a1a1a';
      for (let i = 0; i < w / 10 + 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 10, y + h); ctx.lineTo(x + i * 10 + 5, y + h); ctx.lineTo(x + i * 10 + 12, y + h - 7); ctx.lineTo(x + i * 10 + 7, y + h - 7); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      for (let i = 0; i < w / 15; i++) dot(ctx, x + 7 + i * 15, y + 5, 1.5);
    },
    neon(ctx, x, y, w, h, t) { // Omega: gloeiend raster met een lichtpuls
      ctx.strokeStyle = 'rgba(110,243,255,0.12)'; ctx.lineWidth = 1;
      for (let i = 0; i < w / 16; i++) line(ctx, x + i * 16, y, x + i * 16, y + h);
      for (let j = 0; j < h / 16; j++) line(ctx, x, y + j * 16, x + w, y + j * 16);
      const px = x + ((t * 0.35) % 1) * w;
      ctx.strokeStyle = 'rgba(255,61,240,0.6)'; ctx.lineWidth = 2; ctx.shadowColor = '#ff3df0'; ctx.shadowBlur = 8;
      line(ctx, px, y + 3, px + 30, y + 3); line(ctx, x + w - (px - x), y + h - 3, x + w - (px - x) - 30, y + h - 3);
      ctx.shadowBlur = 0;
    },
  };

  // ---------- thema per vlieger (op skin) ----------
  // panel/edge = paneel en rand, rim = rand van de meters, face = wijzerplaat, ink = cijfers, needle = naald, red = rode zone
  const BASE = { panel: '#6b4424', edge: '#4a2c14', rim: '#c9a14a', face: '#fff6e0', ink: '#3d2814', needle: '#d7362b', red: 'rgba(224,72,47,0.55)', deco: 'wood', label: '#fff6e0',
    // indeling: speedo = 'dial' | 'semi' | 'square' | 'bar' | 'digital', alt = 'tape' | 'odo' | 'column',
    // shape = 'round' | 'pill' | 'chamfer' | 'cloud' | 'scallop', swap = hoogtemeter links van de snelheidsmeter
    speedo: 'dial', alt: 'tape', shape: 'round', swap: false };
  const WING = {
    leaf:      { panel: '#4f7a2a', edge: '#2f4f18', rim: '#8bbf4a', face: '#f4f8e4', ink: '#2a3d14', deco: 'veins', speedo: 'semi' },
    palm:      { panel: '#3f7f2f', edge: '#234d18', rim: '#c9a14a', face: '#f6f2dc', ink: '#2a3d14', deco: 'palm', alt: 'column' },
    paper:     { panel: '#e6e0cf', edge: '#8a8578', rim: '#3a3a3a', face: '#fffdf5', ink: '#222222', deco: 'news', label: '#222222', speedo: 'square', alt: 'odo' },
    butterfly: { panel: '#f28c28', edge: '#3a2a1a', rim: '#3a2a1a', face: '#fff3e0', ink: '#3a2a1a', deco: 'spots', label: '#3a2a1a', speedo: 'semi', alt: 'column', shape: 'pill', swap: true },
    umbrella:  { panel: '#5ab0d8', edge: '#1f3a5a', rim: '#8a5a3a', face: '#f4eefc', ink: '#1f3a5a', deco: 'rain', shape: 'scallop' },
    stripes:   { panel: '#e0482f', alt: '#f5c03b', edge: '#a8321f', rim: '#8d99a6', face: '#fff6e0', ink: '#6a1f12', deco: 'stripes', label: '#3a140c', speedo: 'semi', shape: 'pill' },
    silk:      { panel: '#8a5ac8', edge: '#5a3a8a', rim: '#e7c6ff', face: '#f8f2ff', ink: '#3a2260', needle: '#c03ab0', deco: 'sheen', alt: 'odo', shape: 'chamfer' },
    cloud:     { panel: '#cfe0f0', edge: '#9fb0c2', rim: '#ffffff', face: '#ffffff', ink: '#4a5a6a', needle: '#3a8ad0', deco: 'clouds', label: '#4a5a6a', speedo: 'semi', alt: 'column', shape: 'cloud' },
    carpet:    { panel: '#b23a48', alt: '#2a6f8a', edge: '#6a1f2a', rim: '#f5c03b', face: '#fff6e0', ink: '#6a1f2a', deco: 'carpet', speedo: 'square', swap: true },
    zeppelin:  { panel: '#9aa2ac', edge: '#5e6670', rim: '#d7362b', face: '#f2f2ee', ink: '#2a3038', deco: 'rivets', label: '#1e2228', speedo: 'square', alt: 'odo', shape: 'pill' },
    reed:      { panel: '#cdb56a', edge: '#9c8442', rim: '#9c8442', face: '#fbf6e0', ink: '#4a3a14', deco: 'weave', label: '#3a2c0c', speedo: 'semi', shape: 'chamfer' },
    bamboo:    { panel: '#a8b84e', edge: '#5d7f2a', rim: '#6d8f3a', face: '#f8f8e0', ink: '#34481a', deco: 'bamboo', label: '#26341a', alt: 'column', swap: true },
    feather:   { panel: '#f4f0e6', edge: '#bdb4a6', rim: '#bdb4a6', face: '#ffffff', ink: '#5a5046', deco: 'feather', label: '#5a5046', speedo: 'semi', alt: 'odo', shape: 'pill' },
    shark:     { panel: '#4f6a86', edge: '#2e3e50', rim: '#eef2f4', face: '#eef2f4', ink: '#2e3e50', deco: 'waves', speedo: 'bar', shape: 'chamfer' },
    swallow:   { panel: '#27407a', alt: 'rgba(243,226,207,0.22)', edge: '#152548', rim: '#f3e2cf', face: '#f3e2cf', ink: '#152548', deco: 'chevrons', speedo: 'semi', shape: 'chamfer', swap: true },
    bolt:      { panel: '#2a2a38', edge: '#ffd23f', rim: '#ffd23f', face: '#fffbe6', ink: '#3a2a00', needle: '#3a7ad9', deco: 'bolts', label: '#ffd23f', speedo: 'digital', alt: 'column', shape: 'chamfer' },
    pencil:    { panel: '#ffd23f', edge: '#c98a10', rim: '#c9ced4', face: '#fffdf5', ink: '#3a3a3a', needle: '#f08ba0', red: 'rgba(240,139,160,0.6)', deco: 'ruler', label: '#3a2a00', speedo: 'square', shape: 'chamfer' },
    sword:     { panel: '#8d99a6', edge: '#4e5660', rim: '#f5c03b', face: '#f2f4f6', ink: '#2a3038', deco: 'brushed', label: '#1e2228', alt: 'odo', shape: 'chamfer' },
    boomerang: { panel: '#1a1a20', edge: '#ff7a1a', rim: '#ff7a1a', face: '#2a2a30', ink: '#ffd23f', needle: '#ff7a1a', red: 'rgba(255,60,20,0.7)', deco: 'flames', label: '#ffd23f', speedo: 'bar', alt: 'column', shape: 'chamfer', swap: true },
    jet:       { panel: '#4a5a78', edge: '#26304a', rim: '#26304a', face: '#121a24', ink: '#7dffa0', needle: '#f2efe6', red: 'rgba(255,80,60,0.7)', deco: 'hazard', label: '#f2efe6', speedo: 'digital', alt: 'odo', shape: 'chamfer' },
    apollo:    { panel: '#dfe3e8', edge: '#5e6670', rim: '#e8b43a', face: '#1d2230', ink: '#f4f4f0', needle: '#e8781f', red: 'rgba(215,54,43,0.7)', deco: 'rivets', label: '#1d2230', speedo: 'digital', alt: 'odo', shape: 'chamfer' }, // maanspullen
    omega:     { panel: '#0d1020', edge: '#3a4366', rim: '#3a4366', face: '#060914', ink: '#6ef3ff', needle: '#ff3df0', red: 'rgba(255,61,240,0.55)', deco: 'neon', glow: true, label: '#6ef3ff', speedo: 'bar', alt: 'odo', shape: 'chamfer', swap: true },
  };
  KH.gaugeTheme = (wing) => {
    const th = { ...BASE, ...(WING[wing && wing.look && wing.look.skin] || {}) };
    th.drawDeco = DECO[th.deco] || DECO.wood;
    return th;
  };

  // ---------- brandstoftank per raket (op id) ----------
  // body = 4 kleuren van links naar rechts (metaal met glans), liquid = brandstof, top = randje bovenop,
  // boost = brandstof als hij brandt, fizz = altijd belletjes, glow = gloeit, cells = kleur van de knallervakjes
  const TANK0 = { body: ['#9a2a20', '#e0574a', '#c93a2e', '#7a1e16'], line: '#3a1410', rivet: '#f0b0a0', cap: '#3a3a40', liquid: '#ff8a1f', top: '#ffd27a', boost: '#ffb02e', cells: '#c084ff' };
  const TANK = {
    limo:      { body: ['#2a6a32', '#6fc07a', '#3f9a4a', '#1f4f26'], line: '#10301a', rivet: '#c8f0c8', cap: '#d7362b', liquid: '#d8e85a', top: '#f6ffc0', boost: '#eaf57a', fizz: true },
    kokosnoot: { body: ['#4a2e18', '#8a5a34', '#6b4424', '#3a2210'], line: '#22140a', rivet: '#c9a070', cap: '#3a2210', liquid: '#f4efe2', top: '#ffffff', boost: '#fffaf0', fizz: true },
    bamboe:    { body: ['#5d7f2a', '#c8d47a', '#a8b84e', '#4a6a1e'], line: '#2a3a10', rivet: '#e8f0b0', cap: '#5d7f2a', liquid: '#e0a040', top: '#ffd890', boost: '#f0b850' },
    ketel:     { body: ['#9a2a20', '#f07a6a', '#d7362b', '#7a1e16'], line: '#3a1410', rivet: '#ffffff', cap: '#1a1a1a', liquid: '#8fd0f0', top: '#e0f6ff', boost: '#c0ecff', fizz: true },
    stoom:     { body: ['#8a5320', '#f0b878', '#c9823a', '#6a3a14'], line: '#3a2008', rivet: '#ffe0b0', cap: '#6a3a14', liquid: '#7ac0e8', top: '#e0f6ff', boost: '#b0e0ff' },
    straal:    { body: ['#6e7680', '#eef2f4', '#c9ced4', '#4e5660'], line: '#26303a', rivet: '#ffffff', cap: '#26303a', liquid: '#f0e070', top: '#fffbd0', boost: '#fff090' },
    komeet:    { body: ['#3a7ab0', '#d8f0ff', '#8ac8f0', '#2a5a8a'], line: '#10304a', rivet: '#ffffff', cap: '#2a5a8a', liquid: '#5ae8ff', top: '#e0ffff', boost: '#a0f4ff', glow: true },
    ballon:    { body: ['#a8321f', '#ff8a7a', '#e0482f', '#8a2414'], line: '#4a140a', rivet: '#ffd0c8', cap: '#e0482f', liquid: '#ffb0c0', top: '#ffe0e8', boost: '#ffc8d4', round: true },
    bruis:     { body: ['#9a2a20', '#f07a6a', '#d7362b', '#7a1e16'], line: '#3a1410', rivet: '#ffffff', cap: '#1a1a1a', liquid: '#f8f8f8', top: '#ffffff', boost: '#ffffff', fizz: true },
    vuurpijl:  { body: ['#8a1e16', '#f5c03b', '#d7362b', '#6a1610'], line: '#3a0a08', rivet: '#ffe090', cap: '#3a3a40', liquid: '#ff6a1a', top: '#ffd23f', boost: '#ffd23f', sparks: true },
    vuurwerk:  { body: ['#2a3a8a', '#f5c03b', '#3a4fb8', '#1a2460'], line: '#0a1030', rivet: '#ffe090', cap: '#d7362b', liquid: '#ff6a1a', top: '#ffd23f', boost: '#ffd23f', sparks: true },
    vulkaan:   { body: ['#2a2420', '#6a5a50', '#4a3e36', '#1a1612'], line: '#0a0806', rivet: '#ff7a1a', cap: '#1a1612', liquid: '#ff4a10', top: '#ffd23f', boost: '#ff8a1a', glow: true },
    zon:       { body: ['#c98a10', '#fff0a0', '#f5c03b', '#a86a08'], line: '#5a3a00', rivet: '#ffffff', cap: '#a86a08', liquid: '#fff6c0', top: '#ffffff', boost: '#ffffff', glow: true },
    klapper:   { body: ['#c45b85', '#ffc8dc', '#f08bb0', '#9a3a64'], line: '#4a1a30', rivet: '#ffffff', cap: '#f5c03b', cells: '#ffd23f' },
    erwt:      { body: ['#3e7a2a', '#9ad86a', '#5aa83f', '#2a5a1a'], line: '#14300a', rivet: '#e0ffd0', cap: '#3e7a2a', cells: '#8ae04a' },
    popcorn:   { body: ['#b8221a', '#ffffff', '#e0482f', '#8a1a12'], line: '#3a0a08', rivet: '#ffffff', cap: '#f5c03b', cells: '#fff2b0', stripes: true },
    donder:    { body: ['#26508a', '#8ab8f0', '#3a7ad9', '#1a3a6a'], line: '#0a1a30', rivet: '#ffffff', cap: '#d7362b', cells: '#ff5a4a' },
    kogel:     { body: ['#1a1a1a', '#6a6a72', '#3a3a40', '#101010'], line: '#000000', rivet: '#c9a14a', cap: '#c9a14a', cells: '#8a8a92' },
    onweer:    { body: ['#2a2a50', '#8a8ad8', '#4a4a90', '#1a1a3a'], line: '#0a0a20', rivet: '#c0f0ff', cap: '#c9a14a', cells: '#7ae8ff', glow: true },
    landermotor:  { body: ['#b07a14', '#ffe08a', '#e8b43a', '#8a5a08'], line: '#4a3000', rivet: '#ffffff', cap: '#3a3f48', liquid: '#ffc8b0', top: '#fff0e8', boost: '#ffe0d0' },
    saturnus:     { body: ['#c9ced4', '#ffffff', '#f4f4f0', '#8d99a6'], line: '#1d1d22', rivet: '#1d1d22', cap: '#1d1d22', liquid: '#ff8a1f', top: '#ffd23f', boost: '#ffd23f' },
    redtoren:     { body: ['#c9ced4', '#ffffff', '#f4f4f0', '#8d99a6'], line: '#1d1d22', rivet: '#e8781f', cap: '#e8781f', cells: '#ffb02e' },
    omegareactor: { body: ['#0d1020', '#3a4366', '#1a2038', '#060914'], line: '#6ef3ff', rivet: '#6ef3ff', cap: '#3a4366', liquid: '#3a8aff', top: '#b0f0ff', boost: '#6ef3ff', glow: true },
    omeganova:    { body: ['#0d1020', '#3a4366', '#1a2038', '#060914'], line: '#ff3df0', rivet: '#ff3df0', cap: '#3a4366', liquid: '#fff0a0', top: '#ffffff', boost: '#ffffff', glow: true },
    omegapuls:    { body: ['#0d1020', '#3a4366', '#1a2038', '#060914'], line: '#7dffa0', rivet: '#7dffa0', cap: '#3a4366', cells: '#7dffa0', glow: true },
  };
  KH.tankTheme = (rocket) => ({ ...TANK0, ...(TANK[rocket && rocket.id] || {}) });
})();
