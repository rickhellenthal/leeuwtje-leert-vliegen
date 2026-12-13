// Eén vlucht: schans, natuurkunde in de lucht, landen, oppakken en obstakels.
(function () {
  const C = KH.config;
  const rand = (a, b) => a + Math.random() * (b - a);
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // De schans is een kwadratische bezier van de top van de Leeuwenrots naar het uiteinde (x=0).
  // H = schanshoogte, L = schanslengte (horizontaal), beide uit de meters.
  function buildRamp(H, L) {
    const a = (C.rampAngle * Math.PI) / 180;
    const p0 = { x: -L, y: H };
    const p2 = { x: 0, y: C.rampLip };
    const d = L * 0.5;
    const p1 = { x: p2.x - d * Math.cos(a), y: p2.y - d * Math.sin(a) };
    const points = [];
    let length = 0;
    const N = 240;
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = 1 - t;
      const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
      const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
      if (i > 0) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y);
      points.push({ x, y, s: length });
    }
    return { points, length, height: H, angle: a, startX: -L };
  }

  class Flight {
    constructor(save, phase = 'ramp') {
      this.save = save;
      this.ramp = buildRamp(KH.meterValue(save, 'height'), KH.meterValue(save, 'length'));
      this.sled = KH.gear(save, 'sled');
      this.wings = KH.gear(save, 'wings');
      this.rocket = KH.gear(save, 'rocket');
      this.looks = KH.looks(save);
      this.fuelMax = KH.meterValue(save, 'fuel');
      this.fuel = this.fuelMax;
      this.phase = phase; // idle | ramp | air | done
      this.rampS = 0;
      const top = this.ramp.points[0];
      this.x = top.x; this.y = top.y;
      this.vx = 0; this.vy = 0;
      this.angle = -0.6;
      this.onGround = false;
      this.boosting = false;
      this.crashed = false;
      this.time = 0;
      this.groundTime = 0;
      this.stats = { maxX: 0, maxY: 0, maxSpeed: 0, coins: 0, balloons: 0, birds: 0, broken: [] };
      this.pickups = [];
      this.generatedTo = 30;
      this.particles = [];
      this.messages = []; // korte teksten in beeld, bijv. "Baobab gesloopt!"
    }

    get speed() { return Math.hypot(this.vx, this.vy); }

    step(dt, input) {
      this.time += dt;
      if (this.phase === 'ramp') this.stepRamp(dt);
      else if (this.phase === 'air') this.stepAir(dt, input);
      this.stepParticles(dt);
      for (const m of this.messages) m.life -= dt;
      this.messages = this.messages.filter((m) => m.life > 0);
    }

    stepRamp(dt) {
      const pts = this.ramp.points;
      // Snelheid uit valhoogte (iets afgeremd door wrijving, slee helpt) plus aanloop over de lengte.
      const eff = 1 - this.sled.friction * 0.12;
      const drop = Math.max(0, this.ramp.height - this.y);
      const v = Math.sqrt(2 * C.gravity * drop * eff * eff + 2 * C.rampRunAccel * this.rampS) + 2;
      this.rampS += v * dt;
      if (this.rampS >= this.ramp.length) {
        const a = this.ramp.angle;
        const end = pts[pts.length - 1];
        this.x = end.x; this.y = end.y;
        this.vx = v * Math.cos(a); this.vy = v * Math.sin(a);
        this.angle = a;
        this.phase = 'air';
        return;
      }
      // Zoek het punt op de schans bij afgelegde afstand rampS.
      let i = 1;
      while (i < pts.length - 1 && pts[i].s < this.rampS) i++;
      const p = pts[i - 1], q = pts[i];
      const f = (this.rampS - p.s) / Math.max(1e-6, q.s - p.s);
      this.x = p.x + (q.x - p.x) * f;
      this.y = p.y + (q.y - p.y) * f;
      this.angle = Math.atan2(q.y - p.y, q.x - p.x);
      this.vx = v * Math.cos(this.angle); this.vy = v * Math.sin(this.angle);
      this.stats.maxSpeed = Math.max(this.stats.maxSpeed, v);
    }

    stepAir(dt, input) {
      const g = C.gravity;
      let speed = this.speed;
      const phi = Math.atan2(this.vy, this.vx);
      const canControl = !this.crashed;

      // Kantelen
      if (canControl && input.noseUp) this.angle += C.rotateSpeed * dt;
      else if (canControl && input.noseDown) this.angle -= C.rotateSpeed * dt;
      else if (speed > 1) this.angle += wrapAngle(phi - this.angle) * C.weathervane * dt;
      if (this.onGround && !this.boosting) this.angle += wrapAngle(0 - this.angle) * 6 * dt;
      this.angle = wrapAngle(this.angle);

      let ax = 0, ay = -g;

      // Lift loodrecht op de bewegingsrichting
      const aoa = wrapAngle(this.angle - phi);
      if (speed > 0.5) {
        const abs = Math.abs(aoa);
        let cl;
        if (abs < C.stallAngle) cl = Math.sin(2 * aoa);
        else cl = Math.sign(aoa) * Math.sin(2 * C.stallAngle) * Math.max(0, 1 - (abs - C.stallAngle) / 0.7);
        const lift = this.wings.lift * speed * speed * cl;
        ax += (-this.vy / speed) * lift;
        ay += (this.vx / speed) * lift;

        // Luchtweerstand tegen de bewegingsrichting in
        const sinA = Math.sin(aoa);
        const cd = this.sled.drag + this.wings.drag + C.inducedDrag * sinA * sinA * (0.3 + this.wings.lift * 25);
        const drag = cd * speed * speed;
        ax -= (this.vx / speed) * drag;
        ay -= (this.vy / speed) * drag;
      }

      // Raket
      this.boosting = canControl && input.boost && this.rocket.thrust > 0 && this.fuel > 0;
      if (this.boosting) {
        this.fuel = Math.max(0, this.fuel - dt * this.rocket.burn);
        ax += Math.cos(this.angle) * this.rocket.thrust;
        ay += Math.sin(this.angle) * this.rocket.thrust;
        if (Math.random() < 0.7) this.spawnFlame();
      }

      const prevX = this.x;
      this.vx += ax * dt;
      this.vy += ay * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      // Grond
      this.onGround = false;
      if (this.y <= 0) {
        this.y = 0;
        if (this.vy < -4) {
          this.vy = -this.vy * this.sled.bounce;
          this.vx *= 0.9;
          this.spawnDust(8);
        } else {
          this.vy = Math.max(0, this.vy);
          this.onGround = true;
          const decel = this.sled.friction * g * dt;
          if (Math.abs(this.vx) <= decel) this.vx = 0;
          else this.vx -= Math.sign(this.vx) * decel;
          if (Math.abs(this.vx) > 3 && Math.random() < 0.3) this.spawnDust(1);
        }
      }

      this.checkObstacles(prevX);
      this.generatePickups();
      this.collectPickups();
      this.trackStats();

      // Klaar als Kibo stil ligt
      speed = this.speed;
      if (this.onGround && speed < C.stopSpeed && !this.boosting) {
        this.groundTime += dt;
        if (this.groundTime > 0.6) this.phase = 'done';
      } else {
        this.groundTime = 0;
      }
    }

    trackStats() {
      const s = this.stats;
      s.maxX = Math.max(s.maxX, this.x);
      s.maxY = Math.max(s.maxY, this.y);
      s.maxSpeed = Math.max(s.maxSpeed, this.speed);
    }

    isBroken(ob) {
      return this.save.broken[ob.id] || this.stats.broken.includes(ob.id);
    }

    checkObstacles(prevX) {
      for (const ob of KH.obstacles) {
        if (this.isBroken(ob)) continue;
        const front = ob.x - ob.width / 2;
        if (prevX < front && this.x >= front && this.y < ob.height) {
          const speed = this.speed;
          if (!this.crashed && speed >= ob.breakSpeed) {
            this.stats.broken.push(ob.id);
            this.vx *= 0.7; this.vy *= 0.7;
            this.spawnDebris(ob);
            this.messages.push({ text: `${ob.name} gesloopt! +${ob.bonus}`, life: 3, big: true });
          } else {
            this.x = front - 0.5;
            this.vx = -Math.abs(this.vx) * 0.15;
            this.vy = Math.max(this.vy, 0) * 0.3;
            if (!this.crashed) {
              this.crashed = true;
              this.messages.push({
                text: `Boem! Te langzaam voor de ${ob.name} (nodig: ${Math.round(ob.breakSpeed * 3.6)} km/u)`,
                life: 4, big: true,
              });
              this.spawnDust(20, front);
            }
          }
        }
      }
    }

    // Muntjes, ballonnen en vogels worden per stuk van 60 m vóór Kibo neergezet.
    generatePickups() {
      const ahead = this.x + 500 + this.speed * 4;
      while (this.generatedTo < ahead) {
        const x0 = this.generatedTo;
        const chunk = 60;
        const maxH = Math.min(450, 14 + x0 * 0.12);
        if (Math.random() < 0.65) {
          // Boogje van muntjes
          const h = rand(3, maxH);
          const n = 5 + Math.floor(Math.random() * 4);
          const cx = x0 + rand(10, 40);
          for (let i = 0; i < n; i++) {
            const t = i / (n - 1) - 0.5;
            this.pickups.push({ type: 'coin', x: cx + t * 22, y: h + (0.25 - t * t) * 12, taken: false });
          }
        }
        if (Math.random() < 0.18) this.pickups.push({ type: 'balloon', x: x0 + rand(0, chunk), y: rand(4, maxH), taken: false, hue: Math.floor(rand(0, 360)) });
        if (x0 > 80 && Math.random() < 0.12) this.pickups.push({ type: 'birds', x: x0 + rand(0, chunk), y: rand(6, maxH), taken: false });
        this.generatedTo += chunk;
      }
      // Oude dingen ver achter Kibo opruimen
      if (this.pickups.length > 400) this.pickups = this.pickups.filter((p) => p.x > this.x - 200);
    }

    collectPickups() {
      for (const p of this.pickups) {
        if (p.taken) continue;
        // Kibo is ± 3 m lang; zijn midden zit ± 1,2 m boven zijn buik.
        const r = p.type === 'coin' ? 2.6 : 3.8;
        const cy = this.y + 1.2;
        if (Math.abs(p.x - this.x) > r + 1 || Math.abs(p.y - cy) > r + 1) continue;
        if (Math.hypot(p.x - this.x, p.y - cy) > r) continue;
        p.taken = true;
        if (p.type === 'coin') {
          this.stats.coins++;
          this.spawnSparkle(p.x, p.y, '#ffd23f', 6);
        } else if (p.type === 'balloon') {
          this.stats.balloons++;
          this.vy = Math.max(this.vy, 0) + 16;
          this.spawnSparkle(p.x, p.y, `hsl(${p.hue},80%,60%)`, 12);
          this.messages.push({ text: 'Plop! Omhoog!', life: 1.2 });
        } else if (p.type === 'birds') {
          this.stats.birds++;
          const sp = this.speed || 1;
          this.vx += (this.vx / sp) * 12;
          this.vy += (this.vy / sp) * 12 + 3;
          this.spawnSparkle(p.x, p.y, '#ffffff', 10);
          this.messages.push({ text: 'Vogelzetje!', life: 1.2 });
        }
      }
    }

    // ---- deeltjes ----
    stepParticles(dt) {
      for (const p of this.particles) {
        p.vy -= (p.g ?? 9.8) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < 0 && p.ground) { p.y = 0; p.vy *= -0.3; p.vx *= 0.7; }
        p.life -= dt;
      }
      this.particles = this.particles.filter((p) => p.life > 0);
    }
    spawnFlame() {
      const back = this.angle + Math.PI;
      // achterkant van de raket op Kibo's rug (Kibo is ± 3 m lang)
      const ox = Math.cos(this.angle) * -1.6 + Math.cos(this.angle + Math.PI / 2) * 1.7;
      const oy = Math.sin(this.angle) * -1.6 + Math.sin(this.angle + Math.PI / 2) * 1.7;
      this.particles.push({
        x: this.x + ox, y: this.y + oy,
        vx: this.vx * 0.5 + Math.cos(back + rand(-0.3, 0.3)) * 12,
        vy: this.vy * 0.5 + Math.sin(back + rand(-0.3, 0.3)) * 12,
        life: rand(0.2, 0.45), maxLife: 0.45, size: rand(0.25, 0.5), color: Math.random() < 0.5 ? '#ffb02e' : '#ff5a1f', g: -2,
      });
    }
    spawnDust(n, atX = this.x) {
      for (let i = 0; i < n; i++) {
        this.particles.push({
          x: atX + rand(-0.5, 0.5), y: 0.2, vx: this.vx * 0.2 + rand(-3, 3), vy: rand(1, 5),
          life: rand(0.4, 0.9), maxLife: 0.9, size: rand(0.3, 0.7), color: '#d9c08a', g: 6,
        });
      }
    }
    spawnSparkle(x, y, color, n) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2), v = rand(2, 7);
        this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, 0.6), maxLife: 0.6, size: rand(0.15, 0.35), color, g: 0 });
      }
    }
    spawnDebris(ob) {
      const color = ob.id === 'baobab' ? ['#8a5a35', '#6d8f3a', '#a7774e'] : ['#8e8a83', '#6f6b65', '#a9a49b'];
      for (let i = 0; i < 40; i++) {
        this.particles.push({
          x: ob.x + rand(-ob.width / 2, ob.width / 2), y: rand(0, ob.height),
          vx: this.vx * rand(0.3, 0.9) + rand(-4, 4), vy: rand(-2, 10),
          life: rand(1.5, 3), maxLife: 3, size: rand(0.6, 2), color: color[i % 3], g: 9.8, ground: true, square: true,
        });
      }
    }

    // Uitbetaling na de vlucht
    results() {
      const s = this.stats;
      const P = C.pay;
      const distance = Math.max(0, Math.floor(s.maxX));
      const height = Math.floor(s.maxY);
      const kmh = Math.floor(s.maxSpeed * 3.6);
      const lines = [
        { label: `Afstand: ${distance} m`, amount: Math.floor(distance * P.distance) },
        { label: `Hoogste punt: ${height} m`, amount: Math.floor(height * P.height) },
        { label: `Topsnelheid: ${kmh} km/u`, amount: Math.floor(kmh * P.speed) },
        { label: `Muntjes gepakt: ${s.coins}`, amount: s.coins * C.coinValue },
      ];
      for (const id of s.broken) {
        const ob = KH.obstacles.find((o) => o.id === id);
        lines.push({ label: `${ob.name} gesloopt!`, amount: ob.bonus });
      }
      const total = lines.reduce((t, l) => t + l.amount, 0);
      return { lines, total, distance, height, kmh, crashed: this.crashed };
    }
  }

  KH.Flight = Flight;
})();
