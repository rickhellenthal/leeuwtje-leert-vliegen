// Alles tekenen: lucht, savanne, schans, obstakels, dingen in de lucht, Leeuwtje, HUD en meters.
(function () {
  const C = KH.config;
  const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // Inktlijnen (zoals Leeuwtje): voor de schans en de muntjes
  const INK = '#2a1d14';

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.cam = { x: 0, y: 10, s: C.basePxPerMeter };
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      const dpr = window.devicePixelRatio || 1;
      this.W = window.innerWidth; this.H = window.innerHeight;
      this.canvas.width = this.W * dpr; this.canvas.height = this.H * dpr;
      this.canvas.style.width = this.W + 'px'; this.canvas.style.height = this.H + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Camera volgt Leeuwtje en zoomt uit bij hoogte en snelheid.
    updateCamera(f, dt, snap = false) {
      // Laag en langzaam: flink ingezoomd. Hoog of snel: uitzoomen zodat je iets ziet aankomen.
      const zoom = 1 / (1 + Math.max(0, f.y - 6) / 22 + f.speed / 40);
      const targetS = C.basePxPerMeter * clamp(zoom, C.minZoom, 1);
      const k = snap ? 1 : 1 - Math.exp(-dt * 2.5);
      this.cam.s = lerp(this.cam.s, targetS, k);
      const s = this.cam.s;
      const targetX = f.x + (this.W * 0.12) / s;
      const targetY = Math.max(f.y + 1.5, (this.H * 0.3) / s);
      const kp = snap ? 1 : 1 - Math.exp(-dt * 8);
      this.cam.x = lerp(this.cam.x, targetX, kp);
      this.cam.y = lerp(this.cam.y, targetY, kp);
    }

    sx(x) { return (x - this.cam.x) * this.cam.s + this.W / 2; }
    sy(y) { return this.H / 2 - (y - this.cam.y) * this.cam.s; }

    render(f, save, showHud) {
      const ctx = this.ctx;
      this.drawSky();
      this.drawFarHills();
      this.drawClouds();
      this.drawNearHills();
      this.drawGround();
      this.drawTrees(f);
      this.drawSigns();
      this.drawRock(f);
      this.drawRamp(f);
      for (const ob of KH.obstacles) { this.drawObstacle(ob, f); this.drawCracks(ob, f); }
      this.drawPickups(f);
      this.drawParticles(f);
      this.drawLooseSled(f);
      this.drawLion(f);
      if (showHud) { this.drawHud(f); this.drawGauges(f); }
      ctx.globalAlpha = 1;
    }

    // ---------- achtergrond ----------
    drawSky() {
      const ctx = this.ctx;
      const alt = clamp(this.cam.y / 600, 0, 1);
      const g = ctx.createLinearGradient(0, 0, 0, this.H);
      g.addColorStop(0, `rgb(${lerp(84, 30, alt)},${lerp(170, 60, alt)},${lerp(230, 140, alt)})`);
      g.addColorStop(1, `rgb(${lerp(255, 120, alt)},${lerp(214, 170, alt)},${lerp(150, 230, alt)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.W, this.H);
      // zon
      const sunY = this.H * 0.22 + this.cam.y * 0.05;
      ctx.fillStyle = 'rgba(255,240,180,0.35)';
      ctx.beginPath(); ctx.arc(this.W * 0.78, sunY, 70, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(this.W * 0.78, sunY, 42, 0, Math.PI * 2); ctx.fill();
    }

    // Heuvels met parallax: f = hoe snel ze meebewegen (0 = stil, 1 = grond).
    drawHillLayer(f, spacing, maxH, color, seed, snowy) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const ls = Math.pow(s / C.basePxPerMeter, 0.35);
      const base = this.H / 2 + this.cam.y * s * f * 0.6 + 2;
      const off = this.cam.x * s * f;
      const sp = spacing * ls;
      const i0 = Math.floor((off - sp) / sp), i1 = Math.ceil((off + this.W + sp) / sp);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(i0 * sp - off, this.H + 10);
      for (let i = i0; i <= i1; i++) {
        const x = i * sp - off;
        const h = (0.35 + hash(i + seed) * 0.65) * maxH * ls;
        ctx.lineTo(x - sp * 0.5, base - h * 0.35);
        ctx.lineTo(x, base - h);
      }
      ctx.lineTo(i1 * sp - off, this.H + 10);
      ctx.closePath();
      ctx.fill();
      if (snowy) {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (let i = i0; i <= i1; i++) {
          const h = (0.35 + hash(i + seed) * 0.65) * maxH * ls;
          if (h < maxH * ls * 0.85) continue;
          const x = i * sp - off;
          ctx.beginPath();
          ctx.moveTo(x, base - h);
          ctx.lineTo(x - sp * 0.12, base - h + h * 0.18);
          ctx.lineTo(x + sp * 0.12, base - h + h * 0.18);
          ctx.fill();
        }
      }
    }
    drawFarHills() { this.drawHillLayer(0.05, 520, 260, 'rgba(150,120,170,0.55)', 10, true); }
    drawNearHills() { this.drawHillLayer(0.2, 260, 120, 'rgba(190,150,90,0.75)', 50, false); }

    drawClouds() {
      const ctx = this.ctx;
      const s = this.cam.s;
      const spacing = 140;
      const xMin = this.cam.x - this.W / 2 / s - 100, xMax = this.cam.x + this.W / 2 / s + 100;
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = Math.floor(xMin / spacing); i <= Math.ceil(xMax / spacing); i++) {
        for (let layer = 0; layer < 3; layer++) {
          const r = hash(i * 3 + layer);
          if (r < 0.45) continue;
          const wx = i * spacing + hash(i + layer * 7) * spacing;
          const wy = 60 + layer * 180 + hash(i * 5 + layer) * 140;
          const size = (16 + r * 24) * s;
          const x = this.sx(wx), y = this.sy(wy);
          if (y < -size || y > this.H + size) continue;
          ctx.beginPath();
          ctx.ellipse(x, y, size, size * 0.4, 0, 0, Math.PI * 2);
          ctx.ellipse(x - size * 0.45, y + size * 0.05, size * 0.5, size * 0.3, 0, 0, Math.PI * 2);
          ctx.ellipse(x + size * 0.4, y - size * 0.12, size * 0.55, size * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    drawGround() {
      const ctx = this.ctx;
      const gy = this.sy(0);
      if (gy > this.H) return;
      const g = ctx.createLinearGradient(0, gy, 0, this.H);
      g.addColorStop(0, '#d4b65a');
      g.addColorStop(0.05, '#b8963f');
      g.addColorStop(1, '#8a6a2c');
      ctx.fillStyle = g;
      ctx.fillRect(0, gy, this.W, this.H - gy);
      ctx.fillStyle = '#e3c86e';
      ctx.fillRect(0, gy, this.W, Math.max(2, 0.3 * this.cam.s));
      // grasplukjes
      const s = this.cam.s;
      if (s > 3) {
        ctx.strokeStyle = '#9c7d2c';
        ctx.lineWidth = 1.5;
        const step = 1.2;
        const x0 = Math.floor((this.cam.x - this.W / 2 / s) / step);
        const x1 = Math.ceil((this.cam.x + this.W / 2 / s) / step);
        ctx.beginPath();
        for (let i = x0; i <= x1; i++) {
          if (hash(i) < 0.5) continue;
          const x = this.sx(i * step + hash(i + 3) * step);
          const h = (0.3 + hash(i + 9) * 0.5) * s;
          ctx.moveTo(x, gy); ctx.lineTo(x - h * 0.3, gy - h);
          ctx.moveTo(x, gy); ctx.lineTo(x + h * 0.25, gy - h * 0.9);
        }
        ctx.stroke();
      }
    }

    // Acacia's zijn reuzen: hoger dan het scherm als je ingezoomd bent.
    drawTrees(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const spacing = 80;
      const xMin = this.cam.x - this.W / 2 / s - 30, xMax = this.cam.x + this.W / 2 / s + 30;
      for (let i = Math.floor(xMin / spacing); i <= Math.ceil(xMax / spacing); i++) {
        if (hash(i * 13) < 0.45) continue;
        const wx = i * spacing + hash(i * 17) * spacing * 0.6;
        if (wx > f.ramp.startX - 50 && wx < 20) continue; // niet door de schans heen
        if (KH.obstacles.some((o) => Math.abs(o.x - wx) < o.width + 20)) continue;
        const h = 20 + hash(i * 19) * 12;
        this.drawAcacia(this.sx(wx), this.sy(0), h * s);
      }
    }

    drawAcacia(x, y, h) {
      const ctx = this.ctx;
      ctx.strokeStyle = '#5b3d22';
      ctx.lineWidth = Math.max(2, h * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x - h * 0.05, y - h * 0.5, x + h * 0.05, y - h * 0.8);
      ctx.moveTo(x, y - h * 0.45);
      ctx.lineTo(x - h * 0.3, y - h * 0.8);
      ctx.moveTo(x + h * 0.02, y - h * 0.55);
      ctx.lineTo(x + h * 0.35, y - h * 0.82);
      ctx.stroke();
      ctx.fillStyle = '#5f7f2f';
      ctx.beginPath();
      ctx.ellipse(x, y - h * 0.88, h * 0.6, h * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#76983a';
      ctx.beginPath();
      ctx.ellipse(x - h * 0.1, y - h * 0.93, h * 0.4, h * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Afstandsbordjes elke 100 m
    drawSigns() {
      const ctx = this.ctx;
      const s = this.cam.s;
      const step = s < 2 ? 500 : 100;
      const xMin = this.cam.x - this.W / 2 / s, xMax = this.cam.x + this.W / 2 / s;
      const u = clamp(s / C.basePxPerMeter, 0.4, 1); // bordgrootte schaalt mee met zoom
      const fs = Math.round(26 * u);
      ctx.font = `bold ${fs}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      for (let i = Math.max(1, Math.floor(xMin / step)); i <= Math.ceil(xMax / step); i++) {
        const x = this.sx(i * step), y = this.sy(0);
        const ph = 110 * u;
        ctx.fillStyle = '#6b4a2b';
        ctx.fillRect(x - 4 * u, y - ph, 8 * u, ph);
        const label = `${i * step} m`;
        const w = ctx.measureText(label).width + 20 * u;
        ctx.fillStyle = '#c99a5b';
        ctx.fillRect(x - w / 2, y - ph - fs * 1.5, w, fs * 1.6);
        ctx.fillStyle = '#3d2814';
        ctx.fillText(label, x, y - ph - fs * 0.35);
      }
    }

    // ---------- Leeuwenrots en schans ----------
    // De Leeuwenrots is één groot blok: een hoge toren met de loodrechte wand,
    // en daarvoor een lager plateau waar het vlakke lengte-deel overheen loopt.
    drawRock(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const rp = f.ramp.points;
      const top = f.ramp.top, base = f.ramp.base;
      const wx = rp[0].x;                       // x van de loodrechte wand
      const end = rp[rp.length - 1];
      const outline = [
        [wx - 22, 0], [wx - 21, top * 0.45], [wx - 17, top * 0.8], [wx - 11, top + 1.2], [wx - 4, top + 1.6], [wx - 0.6, top + 0.6],
      ];
      // langs de wand en het plateau, net onder de baan
      for (let i = 0; i < rp.length; i += 4) outline.push([rp[i].x - (i <= f.ramp.dropEndIndex ? 0.6 : 0), rp[i].y - 0.7]);
      outline.push([end.x - 0.3, end.y - 0.7], [end.x + 0.4, base * 0.5], [end.x - 0.6, 0]);
      const path = () => { ctx.beginPath(); outline.forEach(([x, y], i) => (i ? ctx.lineTo(this.sx(x), this.sy(y)) : ctx.moveTo(this.sx(x), this.sy(y)))); ctx.closePath(); };
      ctx.fillStyle = '#8c7a66';
      path(); ctx.fill();
      ctx.save(); path(); ctx.clip();
      // lichte kant en wat lagen in de rots
      ctx.fillStyle = '#a39079';
      ctx.fillRect(this.sx(wx - 22), this.sy(top + 2), (16) * s, (top + 2) * s);
      ctx.strokeStyle = 'rgba(60,40,25,0.35)'; ctx.lineWidth = Math.max(1, 0.15 * s);
      ctx.beginPath();
      for (let k = 1; k < 6; k++) {
        const y = (top * k) / 6;
        ctx.moveTo(this.sx(wx - 22), this.sy(y)); ctx.lineTo(this.sx(wx - 2), this.sy(y + 1.5));
      }
      ctx.moveTo(this.sx(wx + 3), this.sy(base * 0.5)); ctx.lineTo(this.sx(end.x - 2), this.sy(base * 0.45));
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = this.inkW; ctx.lineJoin = 'round';
      path(); ctx.stroke();
      // bordje
      if (s > 4) {
        ctx.fillStyle = '#3d2814';
        ctx.font = `bold ${clamp(s * 0.8, 10, 34)}px 'Segoe Print', 'Comic Sans MS', cursive`;
        ctx.textAlign = 'center';
        ctx.fillText('Leeuwenrots', this.sx(wx - 11), this.sy(Math.min(top * 0.45, 8)));
      }
    }

    // dikte van de inktlijn: groeit iets mee met de zoom
    get inkW() { return clamp(this.cam.s * 0.07, 1.6, 3.2); }

    // Lijn met inktrand: eerst dik in inkt, dan smaller in de kleur
    inkLine(draw, width, color) {
      const ctx = this.ctx;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = width + this.inkW * 2; draw(); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = width; draw(); ctx.stroke();
    }

    drawRamp(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const pts = f.ramp.points;
      // baan: inkt, hout, lichte bovenkant
      const path = (dy = 0.4) => {
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(this.sx(p.x), this.sy(p.y - dy)) : ctx.moveTo(this.sx(p.x), this.sy(p.y - dy))));
      };
      this.inkLine(() => path(), Math.max(3, 0.9 * s), '#a06a3a');
      ctx.strokeStyle = '#d29d62';
      ctx.lineWidth = Math.max(1.2, 0.25 * s);
      path(0.15); ctx.stroke();
      // plankjes
      if (s > 5) {
        ctx.strokeStyle = 'rgba(42,29,20,0.6)'; ctx.lineWidth = Math.max(1, this.inkW * 0.5);
        ctx.beginPath();
        for (let i = 4; i < pts.length; i += 5) {
          const p = pts[i];
          ctx.moveTo(this.sx(p.x), this.sy(p.y - 0.85)); ctx.lineTo(this.sx(p.x), this.sy(p.y + 0.05));
        }
        ctx.stroke();
      }
    }

    // ---------- obstakels ----------
    drawObstacle(ob, f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const broken = f.isBroken(ob);
      const x = this.sx(ob.x), gy = this.sy(0);
      const w = ob.width * s, h = ob.height * s;
      if (x + w < -50 || x - w > this.W + 400) return;

      if (!broken) {
        // Schadebalk boven de top
        const hp = f.obstacleHp(ob);
        const u = clamp(s / C.basePxPerMeter, 0.35, 1);
        const bw = Math.max(80, 220 * u), bh = Math.max(10, 22 * u);
        const by = this.sy(ob.height) - bh - 18 * u;
        ctx.fillStyle = 'rgba(40,20,5,0.75)';
        ctx.beginPath(); ctx.roundRect(x - bw / 2 - 4, by - 4, bw + 8, bh + 8, 8); ctx.fill();
        ctx.fillStyle = '#5a2a1a';
        ctx.fillRect(x - bw / 2, by, bw, bh);
        const frac = hp / ob.hp;
        ctx.fillStyle = frac > 0.5 ? '#7cc443' : frac > 0.25 ? '#f5c03b' : '#e0482f';
        ctx.fillRect(x - bw / 2, by, bw * frac, bh);
      }

      if (ob.id === 'baobab') {
        if (broken) {
          ctx.fillStyle = '#8a5a35';
          ctx.fillRect(x - w * 0.3, gy - 2.5 * s, w * 0.6, 2.5 * s);
          ctx.fillStyle = '#a7774e';
          ctx.beginPath(); ctx.ellipse(x, gy - 2.5 * s, w * 0.3, 0.6 * s, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#7a4d2c';
          ctx.save(); ctx.translate(x + w * 1.4, gy - 1.6 * s); ctx.rotate(0.05);
          ctx.fillRect(-w * 0.9, -1.6 * s, w * 1.8, 3.2 * s); ctx.restore();
          return;
        }
        // dikke flessenstam
        ctx.fillStyle = '#8a5a35';
        ctx.beginPath();
        ctx.moveTo(x - w * 0.5, gy);
        ctx.bezierCurveTo(x - w * 0.62, gy - h * 0.35, x - w * 0.3, gy - h * 0.6, x - w * 0.22, gy - h * 0.72);
        ctx.lineTo(x + w * 0.22, gy - h * 0.72);
        ctx.bezierCurveTo(x + w * 0.3, gy - h * 0.6, x + w * 0.62, gy - h * 0.35, x + w * 0.5, gy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#6d4427'; ctx.lineWidth = Math.max(1, 0.25 * s);
        ctx.beginPath();
        for (let k = -2; k <= 2; k++) { ctx.moveTo(x + k * w * 0.12, gy - 1); ctx.lineTo(x + k * w * 0.07, gy - h * 0.6); }
        ctx.stroke();
        // takken
        ctx.strokeStyle = '#7a4d2c'; ctx.lineWidth = Math.max(2, 0.8 * s); ctx.lineCap = 'round';
        ctx.beginPath();
        const tips = [[-0.7, 0.95], [-0.35, 1.0], [0, 0.98], [0.35, 1.0], [0.7, 0.93]];
        for (const [tx, ty] of tips) { ctx.moveTo(x + tx * w * 0.3, gy - h * 0.72); ctx.lineTo(x + tx * w, gy - h * ty); }
        ctx.stroke();
        ctx.fillStyle = '#6d8f3a';
        for (const [tx, ty] of tips) { ctx.beginPath(); ctx.ellipse(x + tx * w, gy - h * ty, 2.6 * s, 1.4 * s, 0, 0, Math.PI * 2); ctx.fill(); }
      } else {
        if (broken) {
          ctx.fillStyle = '#8e8a83';
          for (let k = 0; k < 9; k++) {
            const rx = x + (hash(k) - 0.5) * w * 2.2, rs = (1.5 + hash(k + 4) * 3) * s;
            ctx.beginPath(); ctx.ellipse(rx, gy - rs * 0.4, rs, rs * 0.6, 0, Math.PI, 0); ctx.fill();
          }
          return;
        }
        // Hoge klif van rotsblokken; alleen het stuk dat in beeld is wordt getekend.
        const rowM = 8; // hoogte van één rij blokken in meters
        const top = Math.min(ob.height, this.cam.y + this.H / 2 / s + rowM);
        const bottom = Math.max(0, this.cam.y - this.H / 2 / s - rowM);
        for (let r = Math.floor(bottom / rowM); r * rowM < top; r++) {
          const y0 = this.sy(r * rowM);
          const rh = rowM * s;
          const jag = (hash(r) - 0.5) * w * 0.25;
          for (let c = 0; c < 3; c++) {
            const bw = w / 3;
            const bx = x - w / 2 + jag + c * bw + (r % 2 ? bw * 0.3 : 0);
            ctx.fillStyle = (r + c) % 2 ? '#8e8a83' : '#a29d94';
            ctx.beginPath();
            ctx.roundRect(bx + 1, y0 - rh + 1, bw - 2, rh - 2, Math.min(rh, bw) * 0.25);
            ctx.fill();
          }
        }
      }
    }

    // ---------- dingen in de lucht ----------
    drawPickups(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      const t = f.time;
      for (const p of f.pickups) {
        if (p.taken) continue;
        const x = this.sx(p.x), y = this.sy(p.y);
        if (x < -40 || x > this.W + 40 || y < -60 || y > this.H + 40) continue;
        if (p.type === 'coin') {
          const r = Math.max(4, 1.1 * s);
          const sq = Math.abs(Math.cos(t * 3 + p.x));
          ctx.fillStyle = '#e0a800';
          ctx.beginPath(); ctx.ellipse(x, y, r * (0.3 + 0.7 * sq), r, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, this.inkW * 0.8); ctx.stroke();
          ctx.fillStyle = '#ffd23f';
          ctx.beginPath(); ctx.ellipse(x, y, r * (0.3 + 0.7 * sq) * 0.7, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === 'balloon') {
          const r = Math.max(7, 1.8 * s);
          const bob = Math.sin(t * 2 + p.x) * r * 0.15;
          ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, y + r * 1.2 + bob); ctx.quadraticCurveTo(x + r * 0.3, y + r * 2, x, y + r * 2.8); ctx.stroke();
          ctx.fillStyle = `hsl(${p.hue},80%,58%)`;
          ctx.beginPath(); ctx.ellipse(x, y + bob, r, r * 1.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.4 + bob, r * 0.2, r * 0.35, -0.4, 0, Math.PI * 2); ctx.fill();
        } else if (p.type === 'birds') {
          const r = Math.max(5, 1.2 * s);
          ctx.strokeStyle = '#2d2d2d'; ctx.lineWidth = Math.max(1.5, r * 0.25); ctx.lineCap = 'round';
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const bx = x + (k - 2) * r * 1.6 + Math.sin(k * 7) * r * 0.5;
            const by = y + Math.abs(k - 2) * r * 0.8;
            const flap = Math.sin(t * 10 + k) * r * 0.5;
            ctx.moveTo(bx - r, by - flap); ctx.quadraticCurveTo(bx - r * 0.4, by - r * 0.5, bx, by);
            ctx.quadraticCurveTo(bx + r * 0.4, by - r * 0.5, bx + r, by - flap);
          }
          ctx.stroke();
        }
      }
    }

    drawParticles(f) {
      const ctx = this.ctx;
      const s = this.cam.s;
      for (const p of f.particles) {
        ctx.globalAlpha = clamp(p.life / (p.maxLife || 1), 0, 1);
        ctx.fillStyle = p.color;
        const r = Math.max(1.5, p.size * s);
        const x = this.sx(p.x), y = this.sy(p.y);
        if (p.square) ctx.fillRect(x - r / 2, y - r / 2, r, r);
        else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    }

    // Scheuren in een obstakel naarmate het meer schade heeft
    drawCracks(ob, f) {
      if (f.isBroken(ob)) return;
      const frac = 1 - f.obstacleHp(ob) / ob.hp;
      if (frac <= 0) return;
      const ctx = this.ctx;
      const s = this.cam.s;
      const n = Math.ceil(frac * 8);
      ctx.strokeStyle = 'rgba(30,15,5,0.7)';
      ctx.lineWidth = Math.max(1.2, 0.18 * s);
      ctx.lineCap = 'round';
      // Scheuren aan de voorkant, in het onderste deel (daar raakt Leeuwtje hem)
      for (let i = 0; i < n; i++) {
        let cx = ob.x - ob.width * 0.45;
        let cy = 2 + hash(i * 7 + 1) * ob.height * 0.35;
        ctx.beginPath();
        ctx.moveTo(this.sx(cx), this.sy(cy));
        for (let k = 0; k < 4; k++) {
          cx += ob.width * (0.04 + hash(i * 11 + k) * 0.06);
          cy += (hash(i * 13 + k) - 0.5) * ob.width * 0.15;
          ctx.lineTo(this.sx(cx), this.sy(cy));
        }
        ctx.stroke();
      }
    }

    // ---------- Leeuwtje ----------
    // De slee die na de schans wegvliegt (zelfde schaal als Leeuwtje)
    drawLooseSled(f) {
      const sl = f.looseSled;
      if (!sl) return;
      const ctx = this.ctx;
      const k = Math.max((this.cam.s * C.lionMeters) / 56, 1.1);
      ctx.save();
      ctx.translate(this.sx(sl.x), this.sy(sl.y));
      ctx.rotate(-sl.angle);
      ctx.scale(k, k);
      ctx.translate(-4, 18); // zelfde middelpunt als Leeuwtje (CX, CY)
      KH.lionParts.drawSled(ctx, sl.look);
      ctx.restore();
    }

    drawLion(f) {
      const ctx = this.ctx;
      // ontwerp-eenheden → pixels: Leeuwtje is ± 56 eenheden = lionMeters lang, maar nooit kleiner dan ± 60 px
      const k = Math.max((this.cam.s * C.lionMeters) / 56, 1.1);
      ctx.save();
      ctx.translate(this.sx(f.x), this.sy(f.y)); // (x, y) = middelpunt = draaipunt
      ctx.rotate(-f.angle);
      ctx.scale(k, k);
      KH.drawLionCentered(ctx, {
        t: f.time,
        ...f.looks,
        boosting: f.boosting,
        fast: f.speed > 30,
        crashed: f.crashed,
      });
      ctx.restore();
    }

    // ---------- snelheidsmeter en hoogtemeter (rechtsonder) ----------
    drawGauges(f) {
      const ctx = this.ctx;
      const size = clamp(Math.min(this.W, this.H) * 0.26, 130, 210);
      const r = size / 2;
      const altW = size * 0.42;
      const panelW = size + altW + 36, panelH = size + 24;
      const px = this.W - panelW - 14, py = this.H - panelH - 14;

      // houten paneel
      ctx.fillStyle = '#6b4424';
      ctx.beginPath(); ctx.roundRect(px, py, panelW, panelH, 18); ctx.fill();
      ctx.strokeStyle = '#4a2c14'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(px + 10, py + i * panelH / 5); ctx.lineTo(px + panelW - 10, py + i * panelH / 5 + 3); ctx.stroke(); }

      // --- snelheidsmeter: schaal groeit mee (100, 200, 400, 800 km/u) ---
      const kmh = f.speed * 3.6;
      let max = 100; while (kmh > max * 0.95 && max < 1600) max *= 2;
      const cx = px + 12 + r, cy = py + 12 + r;
      const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25; // van linksonder naar rechtsonder
      ctx.fillStyle = '#c9a14a'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();   // koperen rand
      ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2); ctx.fill();
      // rode zone (laatste kwart)
      ctx.strokeStyle = 'rgba(224,72,47,0.55)'; ctx.lineWidth = r * 0.12;
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.74, a0 + (a1 - a0) * 0.8, a1); ctx.stroke();
      // streepjes en getallen
      ctx.strokeStyle = '#3d2814'; ctx.fillStyle = '#3d2814';
      ctx.font = `bold ${Math.round(r * 0.16)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let i = 0; i <= 20; i++) {
        const a = a0 + (a1 - a0) * (i / 20);
        const major = i % 4 === 0;
        ctx.lineWidth = major ? 2.5 : 1.2;
        const r1 = r * (major ? 0.7 : 0.76), r2 = r * 0.84;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
        if (major) ctx.fillText(String(Math.round((max * i) / 20)), cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55);
      }
      ctx.font = `bold ${Math.round(r * 0.13)}px system-ui, sans-serif`;
      ctx.fillText('km/u', cx, cy + r * 0.3);
      ctx.font = `bold ${Math.round(r * 0.2)}px system-ui, sans-serif`;
      ctx.fillText(String(Math.round(kmh)), cx, cy + r * 0.56);
      // naald
      const na = a0 + (a1 - a0) * clamp(kmh / max, 0, 1);
      ctx.strokeStyle = '#d7362b'; ctx.lineWidth = Math.max(3, r * 0.04); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - Math.cos(na) * r * 0.12, cy - Math.sin(na) * r * 0.12); ctx.lineTo(cx + Math.cos(na) * r * 0.78, cy + Math.sin(na) * r * 0.78); ctx.stroke();
      ctx.fillStyle = '#3d2814'; ctx.beginPath(); ctx.arc(cx, cy, r * 0.08, 0, Math.PI * 2); ctx.fill();

      // --- hoogtemeter: verschuivende strook ---
      const ax = px + size + 22, ay = py + 12, ah = size;
      const h = f.height;
      ctx.fillStyle = '#c9a14a'; ctx.beginPath(); ctx.roundRect(ax - 4, ay - 4, altW + 8, ah + 8, 10); ctx.fill();
      ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.roundRect(ax, ay, altW, ah, 7); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(ax, ay, altW, ah, 7); ctx.clip();
      // schaal: per streepje 'step' meter, groeit mee met de hoogte
      let step = 5; while (h > step * 12 && step < 1000) step *= 2;
      const pxPerM = ah / (step * 6);
      const mid = ay + ah / 2;
      ctx.font = `bold ${Math.round(altW * 0.22)}px system-ui, sans-serif`;
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const first = Math.floor((h - ah / 2 / pxPerM) / step) - 1;
      for (let i = first; i < first + 9; i++) {
        const m = i * step;
        if (m < 0) continue;
        const yy = mid - (m - h) * pxPerM;
        ctx.fillStyle = '#3d2814';
        ctx.fillRect(ax, yy - 1, altW * 0.25, 2);
        ctx.fillRect(ax, yy - pxPerM * step / 2 - 0.5, altW * 0.12, 1);
        ctx.fillText(String(m), ax + altW - 6, yy);
      }
      // grond
      const gyy = mid + h * pxPerM;
      if (gyy < ay + ah) { ctx.fillStyle = '#b8963f'; ctx.fillRect(ax, gyy, altW, ay + ah - gyy); }
      ctx.restore();
      // aanwijzer
      ctx.fillStyle = '#d7362b';
      ctx.beginPath(); ctx.moveTo(ax - 10, mid - 8); ctx.lineTo(ax + 6, mid); ctx.lineTo(ax - 10, mid + 8); ctx.fill();
      ctx.fillStyle = '#fff6e0'; ctx.font = `bold ${Math.round(altW * 0.2)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(`${Math.round(h)} m`, ax + altW / 2, py + panelH - 1);
      ctx.textBaseline = 'alphabetic';
    }

    // ---------- HUD ----------
    drawHud(f) {
      const ctx = this.ctx;
      const pad = 16;
      ctx.fillStyle = 'rgba(40,25,10,0.55)';
      ctx.beginPath(); ctx.roundRect(pad, pad, 230, f.rocket.thrust > 0 ? 98 : 72, 12); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'left';
      const rows = [
        ['📏 Afstand', `${Math.max(0, Math.floor(f.x))} m`],
        ['🪙 Muntjes', `${f.stats.coins}`],
      ];
      rows.forEach(([a, b], i) => {
        ctx.fillText(a, pad + 12, pad + 28 + i * 26);
        ctx.textAlign = 'right';
        ctx.fillText(b, pad + 218, pad + 28 + i * 26);
        ctx.textAlign = 'left';
      });
      if (f.rocket.thrust > 0) {
        const y = pad + 74;
        ctx.fillText('🔥', pad + 12, y + 12);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(pad + 40, y, 178, 14);
        ctx.fillStyle = f.fuel > 0 ? '#ff8a1f' : '#888';
        ctx.fillRect(pad + 40, y, 178 * (f.fuel / f.fuelMax), 14);
      }

      // Volgend obstakel
      const next = KH.obstacles.find((o) => !f.isBroken(o) && o.x > f.x);
      if (next && next.x - f.x < 400 && f.phase === 'air') {
        ctx.textAlign = 'center';
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.fillStyle = '#fff6d0';
        const text = `${next.name} over ${Math.floor(next.x - f.x)} m`;
        // In een smal venster onder het HUD-paneel, anders bovenaan in het midden.
        const narrow = this.W / 2 - ctx.measureText(text).width / 2 < 270;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.strokeText(text, this.W / 2, narrow ? 200 : 36);
        ctx.fillText(text, this.W / 2, narrow ? 200 : 36);
      }

      // Berichten
      ctx.textAlign = 'center';
      f.messages.forEach((m, i) => {
        ctx.globalAlpha = clamp(m.life, 0, 1);
        let size = m.big ? 30 : 22;
        ctx.font = `bold ${size}px system-ui, sans-serif`;
        const w = ctx.measureText(m.text).width;
        if (w > this.W - 30) { size = Math.floor(size * (this.W - 30) / w); ctx.font = `bold ${size}px system-ui, sans-serif`; }
        ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(60,30,0,0.7)';
        const y = this.H * 0.3 + i * 40;
        ctx.strokeText(m.text, this.W / 2, y);
        ctx.fillStyle = '#fff6d0';
        ctx.fillText(m.text, this.W / 2, y);
      });
      ctx.globalAlpha = 1;

      // Uitleg in de eerste seconden
      if (f.time < 6) {
        ctx.globalAlpha = clamp(6 - f.time, 0, 1);
        ctx.font = '16px system-ui, sans-serif';
        ctx.fillStyle = '#fff';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        const tip = f.rocket.thrust > 0 ? '← → kantelen   ·   spatie = raket' : '← → kantelen (neus iets omhoog = zweven)';
        ctx.strokeText(tip, this.W / 2, this.H - 30);
        ctx.fillText(tip, this.W / 2, this.H - 30);
        ctx.globalAlpha = 1;
      }
    }
  }

  KH.Renderer = Renderer;
})();
