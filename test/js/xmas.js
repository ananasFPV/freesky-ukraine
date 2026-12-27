// Новорічне оформлення (з 1 грудня по 14 січня; ?xmas=1 вмикає будь-коли, ?xmas=0 вимикає).
// Гірлянда-траса під верхньою панеллю: лампочки біжать хвилею, по кліку чи тапу лопаються,
// приходить кіт і міняє їх. Сніг падає й накопичується внизу, його можна змести пальцем чи мишею.
(function () {
  'use strict';

  var q = location.search.match(/[?&]xmas=([01])/);
  var now = new Date(), m = now.getMonth(), d = now.getDate();
  var on = q ? q[1] === '1' : (m === 11 || (m === 0 && d <= 14));
  if (!on) return;
  document.documentElement.classList.add('xmas');

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var COLORS = ['#2fd9ff', '#ff3b8d', '#c3ff3a', '#ffb547'];

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // ---------- гірлянда ----------

  var topbar = document.querySelector('.topbar');
  var garland = document.createElement('div');
  garland.className = 'garland';
  garland.setAttribute('aria-hidden', 'true');
  topbar.appendChild(garland);

  var bulbs = [], builtW = 0, gen = 0, S = 1, STEP = 40, SAG = 6;

  function build() {
    var w = topbar.clientWidth;
    if (w === builtW) return;
    builtW = w; gen++;
    garland.innerHTML = '';
    bulbs = [];
    if (cat) cat.remove();
    cat = null; catBusy = false;

    S = w >= 1000 ? 1.9 : w >= 600 ? 1.5 : 1.15;
    var step = 37 * S;
    var n = Math.max(6, Math.floor(w / step));
    step = w / n;
    STEP = step; SAG = 6 * S;
    garland.style.height = Math.round(SAG + 17 * S) + 'px';
    var svg = el('svg', { viewBox: '0 0 ' + w + ' ' + Math.round(SAG + 17 * S), preserveAspectRatio: 'none' }, garland);
    var defs = el('defs', {}, svg);
    COLORS.forEach(function (c, i) {
      var g = el('radialGradient', { id: 'gh' + i }, defs);
      el('stop', { offset: '0', 'stop-color': c, 'stop-opacity': '.85' }, g);
      el('stop', { offset: '1', 'stop-color': c, 'stop-opacity': '0' }, g);
    });

    var dPath = 'M0 0';
    for (var i = 0; i < n; i++) {
      var x0 = i * step, x1 = x0 + step;
      dPath += ' Q' + (x0 + step / 2) + ' ' + (2 * SAG) + ' ' + x1 + ' 0';
    }
    el('path', { d: dPath, class: 'garland__wire', 'stroke-width': (0.9 * S).toFixed(2) }, svg);
    garland.style.setProperty('--gp', Math.max(2.4, n * 0.09 + 1.2).toFixed(2) + 's');

    for (var j = 0; j < n; j++) {
      var x = j * step + step / 2, ci = j % COLORS.length;
      var g = el('g', { class: 'bulb', transform: 'translate(' + x.toFixed(1) + ' ' + SAG.toFixed(1) + ') scale(' + S + ')', style: '--i:' + j }, svg);
      el('circle', { class: 'bulb__halo', cx: 0, cy: 10, r: 11, fill: 'url(#gh' + ci + ')' }, g);
      el('path', { class: 'bulb__glass', d: 'M-2.6 4.4 C-5.2 7.5 -4.6 13 0 15 C4.6 13 5.2 7.5 2.6 4.4 Z', fill: COLORS[ci] }, g);
      el('path', { class: 'bulb__shine', d: 'M-1.9 7 C-2.8 9 -2.6 11 -1.6 12.2', fill: 'none' }, g);
      el('path', { class: 'bulb__shard', d: 'M-2.6 4.4 L-2.9 7.6 L-1.3 6.2 L0.2 8.8 L1.4 6.4 L2.9 7.4 L2.6 4.4 Z' }, g);
      el('rect', { class: 'bulb__cap', x: -2.7, y: 0, width: 5.4, height: 5, rx: 0.9 }, g);
      el('path', { class: 'bulb__ring', d: 'M-2.7 1.8 H2.7 M-2.7 3.4 H2.7' }, g);
      el('circle', { class: 'bulb__hit', cx: 0, cy: 8, r: 13 }, g);
      bulbs.push({ g: g, x: x, y: SAG + 10 * S, color: COLORS[ci], broken: false });
    }
  }

  // висота дроту в точці x (для лап кота)
  function wireY(x) {
    var t = x / STEP; t -= Math.floor(t);
    return 2 * t * (1 - t) * 2 * SAG;
  }

  function burst(b) {
    var pop = document.createElement('i');
    pop.className = 'garland__pop';
    pop.style.left = b.x + 'px'; pop.style.top = b.y + 'px';
    pop.style.background = 'radial-gradient(' + b.color + ', transparent 65%)';
    garland.appendChild(pop);
    setTimeout(function () { pop.remove(); }, 400);
    if (calm) return;
    for (var k = 0; k < 6; k++) {
      var s = document.createElement('i');
      s.className = 'garland__bit';
      s.style.left = b.x + 'px'; s.style.top = b.y + 'px';
      s.style.background = b.color;
      garland.appendChild(s);
      var dx = (Math.random() - 0.5) * 70, dy = 40 + Math.random() * 70, rot = (Math.random() - 0.5) * 720;
      s.animate([
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: 'translate(' + dx * 0.6 + 'px,' + (-8 - Math.random() * 10) + 'px) rotate(' + rot / 3 + 'deg)', opacity: 1, offset: 0.25 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg)', opacity: 0 }
      ], { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.3,0,.7,1)', fill: 'forwards' })
        .onfinish = (function (n) { return function () { n.remove(); }; })(s);
    }
  }

  garland.addEventListener('click', function (e) {
    var g = e.target.closest && e.target.closest('.bulb');
    if (!g) return;
    var b = bulbs.filter(function (x) { return x.g === g; })[0];
    if (!b || b.broken) return;
    b.broken = true;
    g.classList.remove('is-fixed');
    g.classList.add('is-broken');
    burst(b);
    callCat();
  });

  // ---------- кіт-електрик ----------
  // Мальований кіт у комбінезоні й касці. Ноги рахуються як дволанкові (IK):
  // лапа в опорі стоїть на дроті нерухомо, у переносі — піднімається дугою.

  var cat = null, catBusy = false;
  var FUR = '#f2a541', FUR_D = '#c9761f', LINE = '#4a2a0e', SUIT = '#2f6fe0', SUIT_D = '#1f4aa3', BOOT = '#1b1f2a';
  var HIP = [-11, -15], SHO = [11, -15], L1 = 8.2, L2 = 8.2, STRIDE = 12, STANCE = 0.62;
  // ліва задня, ліва передня, права задня, права передня (кроковий хід кота)
  var LEGS = [
    { hip: HIP, ph: 0, front: false, far: true },
    { hip: SHO, ph: 0.25, front: true, far: true },
    { hip: HIP, ph: 0.5, front: false, far: false },
    { hip: SHO, ph: 0.75, front: true, far: false }
  ];
  var BULB_D = 'M-2.6 4.4 C-5.2 7.5 -4.6 13 0 15 C4.6 13 5.2 7.5 2.6 4.4 Z';

  function Cat() {
    var svg = el('svg', { class: 'cat', 'aria-hidden': 'true', width: 1, height: 1 }, garland);
    this.root = el('g', {}, svg);
    var r = this.root, self = this;
    this.legs = LEGS.map(function (L) {
      if (!L.far) return null;
      return self.leg(r, L);
    });
    this.tail = el('g', {}, r);
    el('path', { d: 'M-14 -20 C-22 -21 -26 -29 -22 -36', fill: 'none', stroke: LINE, 'stroke-width': 5, 'stroke-linecap': 'round' }, this.tail);
    el('path', { d: 'M-14 -20 C-22 -21 -26 -29 -22 -36', fill: 'none', stroke: FUR, 'stroke-width': 3.6, 'stroke-linecap': 'round' }, this.tail);
    el('path', { d: 'M-21.5 -23.6 l1 -1.8 M-24.3 -28.5 l1.9 -.7 M-23.7 -33.2 l1.8 .3', stroke: FUR_D, 'stroke-width': 1.2, 'stroke-linecap': 'round' }, this.tail);
    this.body = el('g', {}, r);
    var b = this.body;
    el('ellipse', { cx: 0, cy: -19, rx: 16, ry: 8, fill: FUR, stroke: LINE, 'stroke-width': 0.8 }, b);
    el('path', { d: 'M-6 -26.5 q2 2 0 3.5 M-1 -27 q2 2 0 3.5', fill: 'none', stroke: FUR_D, 'stroke-width': 1.2, 'stroke-linecap': 'round' }, b);
    // комбінезон: штани, нагрудник, лямка, ґудзики, кишеня з ключем
    el('path', { d: 'M-15.6 -21 Q0 -18 15.6 -21 Q16 -11 0 -11 Q-16 -11 -15.6 -21 Z', fill: SUIT, stroke: LINE, 'stroke-width': 0.8 }, b);
    el('path', { d: 'M6.5 -20 L7.5 -26.5 L14.5 -25.5 L15.6 -20.5 Z', fill: SUIT, stroke: LINE, 'stroke-width': 0.8 }, b);
    el('path', { d: 'M8 -26.3 Q-1 -30 -10 -24', fill: 'none', stroke: SUIT_D, 'stroke-width': 1.8, 'stroke-linecap': 'round' }, b);
    el('circle', { cx: 8.6, cy: -25.4, r: 0.9, fill: '#ffd23f' }, b);
    el('circle', { cx: 13.6, cy: -24.8, r: 0.9, fill: '#ffd23f' }, b);
    el('path', { d: 'M-13 -14.5 h6 v-4.5 h-6 Z', fill: SUIT_D }, b);
    el('path', { d: 'M-10.6 -18.8 v-6.4 m-1.6 -1 a1.8 1.8 0 1 0 3.2 0', fill: 'none', stroke: '#aab4c4', 'stroke-width': 1.3, 'stroke-linecap': 'round' }, b);
    el('path', { d: 'M-2 -11.6 v-6 M4 -11.4 v-6', stroke: '#ffb547', 'stroke-width': 0.8, 'stroke-dasharray': '1 1' }, b);

    this.near = LEGS.map(function (L) { return L.far ? null : self.leg(r, L); });

    this.head = el('g', {}, r);
    var h = this.head;
    el('circle', { cx: 19, cy: -27, r: 8, fill: FUR, stroke: LINE, 'stroke-width': 0.8 }, h);
    el('path', { d: 'M14.5 -25 q2 -.6 3 .8 M15 -28 q2 -.6 3 .8', fill: 'none', stroke: FUR_D, 'stroke-width': 1, 'stroke-linecap': 'round' }, h);
    el('ellipse', { cx: 25, cy: -24, rx: 3.8, ry: 2.8, fill: '#fff3e0', stroke: LINE, 'stroke-width': 0.6 }, h);
    el('path', { d: 'M27.3 -26 l1.8 -.2 -.8 1.4 Z', fill: '#ff7aa8' }, h);
    el('path', { d: 'M28.2 -24.6 q-.8 1.4 -2.2 .8', fill: 'none', stroke: LINE, 'stroke-width': 0.6 }, h);
    el('ellipse', { cx: 22.4, cy: -28.2, rx: 1.5, ry: 2, fill: '#1b1f2a' }, h);
    el('circle', { cx: 22.9, cy: -28.9, r: 0.55, fill: '#fff' }, h);
    el('ellipse', { cx: 20.5, cy: -24.2, rx: 1.6, ry: 1, fill: '#ff7aa8', opacity: 0.5 }, h);
    el('path', { d: 'M27 -23.8 l6 -1.2 M27 -22.8 l6 .6', stroke: '#e8edf5', 'stroke-width': 0.4, 'stroke-linecap': 'round' }, h);
    // каска з ліхтариком, вуха стирчать крізь неї
    el('path', { d: 'M11 -30.5 Q11.5 -39 19 -39.5 Q26.5 -39 27 -30.5 Z', fill: '#ffcf33', stroke: '#7a5a00', 'stroke-width': 0.7 }, h);
    el('path', { d: 'M18.5 -39.3 v8.6', stroke: '#e0ac10', 'stroke-width': 1.4 }, h);
    el('rect', { x: 9.6, y: -31.4, width: 21, height: 2.2, rx: 1.1, fill: '#ffcf33', stroke: '#7a5a00', 'stroke-width': 0.7 }, h);
    el('circle', { cx: 25.6, cy: -34.4, r: 4.5, fill: '#2fd9ff', opacity: 0.25 }, h);
    el('circle', { cx: 25.6, cy: -34.4, r: 1.7, fill: '#bff4ff', stroke: '#7a5a00', 'stroke-width': 0.5 }, h);
    el('path', { d: 'M13 -37 L13.4 -43 L17 -38.6 Z', fill: FUR_D, stroke: LINE, 'stroke-width': 0.7, 'stroke-linejoin': 'round' }, h);
    el('path', { d: 'M20.5 -39.3 L23.6 -44.5 L25.4 -37.6 Z', fill: FUR, stroke: LINE, 'stroke-width': 0.7, 'stroke-linejoin': 'round' }, h);
    el('path', { d: 'M21.8 -39.2 L23.4 -42.4 L24.3 -38.4 Z', fill: '#ff9cbf' }, h);
    // нова лампочка в зубах
    this.carry = el('path', { d: BULB_D, transform: 'translate(29.5 -23.5) rotate(-70) scale(.75)', stroke: LINE, 'stroke-width': 0.6 }, h);

    this.x = 0; this.dir = 1; this.amp = 0; this.p = 0; this.t = 0;
    this.target = null; this.reach = 0; this.reachTo = 0;
    this.K = S * 0.7;
    this.v = 125;
    this.T = STRIDE * this.K / (STANCE * this.v);
    this.tick = this.tick.bind(this);
    this.raf = requestAnimationFrame(this.tick);
  }

  Cat.prototype.leg = function (parent, L) {
    var g = el('g', {}, parent);
    var col = L.far ? SUIT_D : SUIT;
    return {
      L: L,
      path: el('path', { fill: 'none', stroke: col, 'stroke-width': 4.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g),
      cuff: el('path', { fill: 'none', stroke: L.far ? '#c98a1a' : '#ffb547', 'stroke-width': 1.1 }, g),
      boot: el('ellipse', { rx: 3.4, ry: 2.1, fill: L.far ? '#11141c' : BOOT }, g)
    };
  };

  Cat.prototype.walkTo = function (x) {
    var self = this;
    return new Promise(function (res) { self.target = x; self.done = res; });
  };

  Cat.prototype.tick = function (now) {
    var dt = Math.min(0.05, (now - (this.t || now)) / 1000);
    this.t = now;
    var K = this.K, moving = this.target !== null;
    if (moving) {
      var dx = this.target - this.x;
      if (Math.abs(dx) < 1.5) { moving = false; this.x = this.target; this.target = null; var d = this.done; this.done = null; d && d(); }
      else this.dir = dx > 0 ? 1 : -1;
    }
    this.amp += ((moving ? 1 : 0) - this.amp) * Math.min(1, dt * 9);
    if (moving) {
      var step = Math.min(Math.abs(this.target - this.x), this.v * this.amp * dt + 0.2);
      this.x += this.dir * step;
    }
    this.p = (this.p + (dt / this.T) * this.amp) % 1;
    this.reach += (this.reachTo - this.reach) * Math.min(1, dt * 10);

    var dir = this.dir, x0 = this.x, self = this;
    function gnd(lx) { return wireY(x0 + dir * K * lx) / K; }
    var bodyY = (gnd(HIP[0]) + gnd(SHO[0])) / 2;
    var bob = -0.9 * Math.abs(Math.sin(this.p * Math.PI * 2)) * this.amp;
    var tilt = Math.atan2(gnd(SHO[0]) - gnd(HIP[0]), SHO[0] - HIP[0]) * 57.3;
    this.root.setAttribute('transform', 'translate(' + x0.toFixed(1) + ' 0) scale(' + (dir * K).toFixed(3) + ' ' + K.toFixed(3) + ')');
    var bt = 'translate(0 ' + (bodyY + bob).toFixed(2) + ') rotate(' + tilt.toFixed(1) + ')';
    this.body.setAttribute('transform', bt);
    this.tail.setAttribute('transform', bt + ' rotate(' + (Math.sin(now / 420) * 9).toFixed(1) + ' -14 -20)');
    this.head.setAttribute('transform', bt + ' translate(0 ' + (-bob * 0.4).toFixed(2) + ') rotate(' + (this.reach * 26).toFixed(1) + ' 14 -23)');

    [this.legs, this.near].forEach(function (set) {
      set.forEach(function (lg) {
        if (!lg) return;
        var L = lg.L, ph = (self.p + L.ph) % 1, fx, lift;
        if (ph < STANCE) { fx = STRIDE * (0.5 - ph / STANCE); lift = 0; }
        else { var u = (ph - STANCE) / (1 - STANCE), e = u * u * (3 - 2 * u); fx = STRIDE * (-0.5 + e); lift = 4.5 * Math.sin(Math.PI * u); }
        fx = L.hip[0] + (L.front ? 1 : 0) + fx * self.amp;
        var fy = gnd(fx) - lift * self.amp - 1.6;
        var hx = L.hip[0], hy = L.hip[1] + bodyY + bob;
        var vx = fx - hx, vy = fy - hy, dd = Math.sqrt(vx * vx + vy * vy);
        dd = Math.max(2, Math.min(L1 + L2 - 0.05, dd));
        var a = Math.acos((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd)), base = Math.atan2(vy, vx);
        var ang = L.front ? base - a * 0.6 : base + a;
        var kx = hx + L1 * Math.cos(ang), ky = hy + L1 * Math.sin(ang);
        var fx2 = kx + L2 * ((fx - kx) / Math.hypot(fx - kx, fy - ky)), fy2 = ky + L2 * ((fy - ky) / Math.hypot(fx - kx, fy - ky));
        lg.path.setAttribute('d', 'M' + hx.toFixed(2) + ' ' + hy.toFixed(2) + ' L' + kx.toFixed(2) + ' ' + ky.toFixed(2) + ' L' + fx2.toFixed(2) + ' ' + fy2.toFixed(2));
        var cx = kx + (fx2 - kx) * 0.72, cy = ky + (fy2 - ky) * 0.72;
        lg.cuff.setAttribute('d', 'M' + (cx - 2.6).toFixed(2) + ' ' + cy.toFixed(2) + ' h5.2');
        lg.boot.setAttribute('cx', (fx2 + 1.4).toFixed(2));
        lg.boot.setAttribute('cy', (fy2 + 0.4).toFixed(2));
      });
    });
    this.raf = requestAnimationFrame(this.tick);
  };

  Cat.prototype.remove = function () {
    cancelAnimationFrame(this.raf);
    this.root.ownerSVGElement.remove();
  };

  // рот кота (у світових px) ≈ x + dir * 30K; ставимо його над лампочкою
  function standAt(b, dir) { return b.x - dir * 27 * cat.K; }

  function callCat() {
    if (catBusy) return;
    catBusy = true;
    var g0 = gen;
    if (calm) {
      wait(1500).then(function () {
        if (g0 !== gen) return;
        bulbs.forEach(fix);
        catBusy = false;
      });
      return;
    }
    var first = bulbs.filter(function (b) { return b.broken; })[0];
    var fromLeft = first.x < builtW / 2;
    wait(900).then(function () {
      if (g0 !== gen) throw new Error('rebuilt');
      cat = new Cat();
      cat.x = fromLeft ? -40 * cat.K : builtW + 40 * cat.K;
      cat.dir = fromLeft ? 1 : -1;
      return loop(g0);
    }).catch(function () {}).then(function () {
      if (g0 === gen) { if (cat) cat.remove(); cat = null; catBusy = false; }
    });
  }

  function loop(g0) {
    if (g0 !== gen) return Promise.reject(new Error('rebuilt'));
    var todo = bulbs.filter(function (b) { return b.broken; });
    if (!todo.length) {
      var exitLeft = cat.x < builtW / 2;
      return cat.walkTo(exitLeft ? -45 * cat.K : builtW + 45 * cat.K);
    }
    todo.sort(function (a, b) { return Math.abs(a.x - cat.x) - Math.abs(b.x - cat.x); });
    var b = todo[0];
    var dir = b.x >= cat.x ? 1 : -1;
    cat.carry.setAttribute('fill', b.color);
    cat.carry.style.opacity = 1;
    return cat.walkTo(standAt(b, dir))
      .then(function () { cat.reachTo = 1; return wait(420); })
      .then(function () {
        if (g0 !== gen) throw new Error('rebuilt');
        fix(b);
        cat.carry.style.opacity = 0;
        return wait(300);
      })
      .then(function () { cat.reachTo = 0; return wait(300); })
      .then(function () { return loop(g0); });
  }

  function fix(b) {
    if (!b.broken) return;
    b.broken = false;
    b.g.classList.remove('is-broken');
    b.g.classList.add('is-fixed');
    setTimeout(function () { b.g.classList.remove('is-fixed'); }, 800);
  }

  build();
  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(build, 200);
  });

  // ---------- подарунок для дрона ----------
  window.FS_GIFT =
    '<svg viewBox="0 0 30 52" aria-hidden="true">' +
      '<line x1="15" y1="0" x2="15" y2="21" stroke="#8c97aa" stroke-width="1"/>' +
      '<rect x="3.5" y="26" width="23" height="21" rx="2" fill="#ff3b8d"/>' +
      '<rect x="1.5" y="21" width="27" height="7" rx="1.5" fill="#ff5fa3"/>' +
      '<rect x="13" y="21" width="4" height="26" fill="#c3ff3a"/>' +
      '<path d="M15 21 C10 14 5 18 9 21 Z M15 21 C20 14 25 18 21 21 Z" fill="none" stroke="#c3ff3a" stroke-width="2" stroke-linejoin="round"/>' +
    '</svg>';

  // ---------- сніг ----------

  if (calm) return;

  var cv = document.createElement('canvas');
  cv.className = 'snow';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1, CW = 4, cols = 0, h, cap, MAXH = 30, flakes = [], puffs = [], peak = 0;

  function resize() {
    var nw = window.innerWidth, nh = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(nw * DPR); cv.height = Math.round(nh * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (nw !== W) {
      var old = h, oldCols = cols;
      cols = Math.ceil(nw / CW) + 2;
      h = new Float32Array(cols); cap = new Float32Array(cols);
      MAXH = nw < 600 ? 22 : 32;
      for (var i = 0; i < cols; i++) {
        cap[i] = MAXH * (0.72 + 0.18 * Math.sin(i * 0.045) + 0.1 * Math.sin(i * 0.13 + 1));
        if (old && oldCols) h[i] = Math.min(cap[i], old[Math.min(oldCols - 1, Math.round(i * oldCols / cols))]);
      }
    }
    W = nw; H = nh;
    var want = Math.max(24, Math.min(90, Math.round(W * H / 16000)));
    while (flakes.length < want) flakes.push(flake(true));
    flakes.length = want;
  }

  function flake(anyY) {
    var r = 0.7 + Math.random() * 1.8;
    return {
      x: Math.random() * W, y: anyY ? Math.random() * H : -5,
      r: r, vy: 16 + r * 13 + Math.random() * 8,
      a: 0.35 + Math.random() * 0.5, ph: Math.random() * 6.3, sw: 0.6 + Math.random() * 1.2
    };
  }

  var dep = 0;
  function land(x) {
    var c = Math.round(x / CW);
    for (var k = -4; k <= 4; k++) {
      var i = c + k;
      if (i < 0 || i >= cols) continue;
      h[i] = Math.min(cap[i], h[i] + dep * (1 - Math.abs(k) / 5));
    }
  }

  function relax() {
    peak = 0;
    for (var i = 0; i < cols - 1; i++) {
      var diff = h[i] - h[i + 1];
      if (diff > 1.1 || diff < -1.1) {
        var mv = (diff - (diff > 0 ? 1.1 : -1.1)) * 0.3;
        h[i] -= mv; h[i + 1] += mv;
      }
      if (h[i] > peak) peak = h[i];
    }
  }

  // змітання: прибирає сніг біля пальця чи курсора й підкидає трохи пластівців
  var last = {};
  function sweep(id, x, y, rad) {
    var p = last[id], vx = p ? x - p.x : 0;
    last[id] = { x: x, y: y };
    if (y < H - peak - 26) return;
    var c0 = Math.max(0, Math.floor((x - rad) / CW)), c1 = Math.min(cols - 1, Math.ceil((x + rad) / CW));
    var took = 0;
    for (var i = c0; i <= c1; i++) {
      if (y < H - h[i] - 20) continue;
      var f = 1 - Math.abs(i * CW - x) / rad;
      if (f <= 0) continue;
      var dh = h[i] * Math.min(1, f * 1.4);
      h[i] -= dh; took += dh;
    }
    var n = Math.min(10, Math.floor(took / 6));
    for (var k = 0; k < n; k++) {
      puffs.push({
        x: x + (Math.random() - 0.5) * rad, y: H - Math.random() * 8,
        vx: vx * 4 + (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 140,
        r: 0.8 + Math.random() * 1.6, t: 0
      });
    }
    if (puffs.length > 120) puffs.splice(0, puffs.length - 120);
  }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse') sweep('m', e.clientX, e.clientY, 30);
  }, { passive: true });
  function touches(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      sweep(t.identifier, t.clientX, t.clientY, 34);
    }
  }
  window.addEventListener('touchstart', touches, { passive: true });
  window.addEventListener('touchmove', touches, { passive: true });
  window.addEventListener('touchend', function (e) {
    for (var i = 0; i < e.changedTouches.length; i++) delete last[e.changedTouches[i].identifier];
  }, { passive: true });

  // свайп по снігу внизу не повинен відкривати меню
  window.FS_SNOW_ZONE = function (y) { return y > H - peak - 30 && peak > 3; };

  var prev = 0, t0 = 0;
  function frame(t) {
    var dt = Math.min(0.05, (t - (prev || t)) / 1000);
    prev = t; t0 += dt;
    dep = Math.max(1.6, Math.min(3.4, W / 420));
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#fff';
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += Math.sin(t0 * f.sw + f.ph) * 12 * dt;
      var c = Math.round(f.x / CW);
      var ground = H - (c >= 0 && c < cols ? h[c] : 0);
      if (f.y + f.r >= ground) {
        if (f.x > 0 && f.x < W) land(f.x);
        flakes[i] = flake(false);
        continue;
      }
      if (f.x < -5) f.x = W + 4; else if (f.x > W + 5) f.x = -4;
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
    }

    relax();
    if (peak > 0.4) {
      ctx.globalAlpha = 1;
      var grad = ctx.createLinearGradient(0, H - MAXH, 0, H);
      grad.addColorStop(0, 'rgba(244,249,255,.96)');
      grad.addColorStop(1, 'rgba(190,214,240,.9)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, H - h[0]);
      for (var j = 1; j < cols - 1; j++) {
        var x0 = j * CW, x1 = (j + 1) * CW;
        ctx.quadraticCurveTo(x0, H - h[j], (x0 + x1) / 2, H - (h[j] + h[j + 1]) / 2);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(47,217,255,.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fff';
    }

    for (var k = puffs.length - 1; k >= 0; k--) {
      var p = puffs[k];
      p.t += dt;
      if (p.t > 0.9) { puffs.splice(k, 1); continue; }
      p.vy += 420 * dt; p.vx *= 0.96;
      p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = 0.9 * (1 - p.t / 0.9);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);

})();
