// Новорічне оформлення (з 1 грудня по 14 січня; ?xmas=1 вмикає будь-коли, ?xmas=0 вимикає).
// Гірлянда-траса під верхньою панеллю: лампочки біжать хвилею, по кліку чи тапу лопаються,
// прилітає кіт-будівельник на дроні й міняє їх. Сніг падає й накопичується внизу, його можна змести пальцем чи мишею.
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

  // ---------- кіт-будівельник на дроні ----------
  // Справжній кіт у касці й жилеті (img/drone/cat.webp) сидить на нашому дроні з Blender.
  // Прилітає, підносить у лапі нову лампочку точно на місце розбитої, і летить далі.

  var cat = null, catBusy = false;
  var BULB_D = 'M-2.6 4.4 C-5.2 7.5 -4.6 13 0 15 C4.6 13 5.2 7.5 2.6 4.4 Z';
  // точки на фото кота (частки ширини й висоти): цоколь лампочки в лапі, лікоть лапи, центр тулуба
  var GLASS = [0.821, 0.109], ELBOW = [0.841, 0.361], MID = 0.463, ASPECT = 1130 / 1511;

  function Flyer() {
    var k = S / 1.9, Hc = 120 * k, catW = Hc * ASPECT, box = Hc * 1.23;
    var cl = -GLASS[0] * catW, ct = -GLASS[1] * Hc;
    var wrap = document.createElement('div');
    wrap.className = 'flycat';
    wrap.innerHTML =
      '<div class="flycat__in">' +
        '<i class="flycat__drone" style="left:' + (cl + catW * MID - box / 2).toFixed(1) + 'px;top:' + (ct + Hc - box * 0.43).toFixed(1) + 'px;width:' + box.toFixed(1) + 'px;height:' + box.toFixed(1) + 'px"></i>' +
        '<div class="flycat__body" style="left:' + cl.toFixed(1) + 'px;top:' + ct.toFixed(1) + 'px;width:' + catW.toFixed(1) + 'px;height:' + Hc.toFixed(1) + 'px;transform-origin:' + (MID * 100) + '% 96%">' +
          '<img src="img/drone/cat-base.webp" alt="">' +
          '<div class="flycat__arm" style="transform-origin:' + (ELBOW[0] * 100).toFixed(1) + '% ' + (ELBOW[1] * 100).toFixed(1) + '%">' +
            '<img src="img/drone/cat-arm.webp" alt="">' +
            '<svg class="flycat__bulb" width="1" height="1" style="left:' + (GLASS[0] * 100) + '%;top:' + (GLASS[1] * 100) + '%"><g transform="scale(' + S + ' ' + (-S) + ') translate(0 -9.7)">' +
              '<circle cx="0" cy="10" r="11" class="flycat__halo"/><path d="' + BULB_D + '"/></g></svg>' +
          '</div>' +
        '</div>' +
      '</div>';
    garland.appendChild(wrap);
    this.el = wrap; this.inner = wrap.firstChild;
    this.body = wrap.querySelector('.flycat__body');
    this.arm = wrap.querySelector('.flycat__arm');
    this.bulb = wrap.querySelector('.flycat__bulb');
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.dir = 1; this.t = 0; this.tx = 0; this.ty = 0;
    this.hover = 0; this.done = null;
    // тулуб — маятник, що балансує проти нахилу дрона; лапа — своя пружина
    this.sw = 0; this.swv = 0; this.ar = 0; this.arv = 0; this.armTo = 0; this.twist = 0; this.ptilt = 0;
    this.tick = this.tick.bind(this);
    this.raf = requestAnimationFrame(this.tick);
  }

  Flyer.prototype.carry = function (color) {
    this.bulb.style.color = color || '';
    this.bulb.classList.toggle('is-empty', !color);
    this.armTo = color ? 0 : 32;
  };

  Flyer.prototype.flyTo = function (x, y) {
    var self = this;
    this.tx = x; this.ty = y;
    return new Promise(function (res) { self.done = res; });
  };

  Flyer.prototype.tick = function (now) {
    var dt = Math.min(0.04, (now - (this.t || now)) / 1000);
    this.t = now;
    var dx = this.tx - this.x, dy = this.ty - this.y;
    var kk = 26, cc = 10.2;
    this.vx += (kk * dx - cc * this.vx) * dt;
    this.vy += (kk * dy - cc * this.vy) * dt;
    var sp = Math.hypot(this.vx, this.vy), max = 700;
    if (sp > max) { this.vx *= max / sp; this.vy *= max / sp; }
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (Math.abs(this.vx) > 25) this.dir = this.vx > 0 ? 1 : -1;
    var near = Math.hypot(dx, dy) < 5 && sp < 50;
    this.hover += ((near ? 1 : 0) - this.hover) * Math.min(1, dt * 6);
    if (near && this.done) { var d = this.done; this.done = null; d(); }
    var tilt = Math.max(-16, Math.min(16, this.vx * 0.035));
    var bob = Math.sin(now / 260) * 1.6 * (1 - this.hover * 0.7);
    this.el.style.transform = 'translate(' + this.x.toFixed(1) + 'px,' + (this.y + bob).toFixed(1) + 'px)';
    this.inner.style.transform = 'rotate(' + tilt.toFixed(1) + 'deg) scaleX(' + this.dir + ')';

    // тулуб: відстає від нахилу дрона й гасить його, трохи пружинить на гойданні
    var dTilt = (tilt - this.ptilt) / Math.max(dt, 0.001); this.ptilt = tilt;
    var swT = -tilt * 0.55 * this.dir;
    this.swv += (60 * (swT - this.sw) - 7 * this.swv - dTilt * 0.25 * this.dir) * dt;
    this.sw += this.swv * dt;
    var sq = 1 + Math.cos(now / 260) * 0.012 * (1 - this.hover * 0.6);
    this.body.style.transform = 'rotate(' + Math.max(-12, Math.min(12, this.sw)).toFixed(2) + 'deg) scale(' + (2 - sq).toFixed(4) + ',' + sq.toFixed(4) + ')';
    // лапа: піднята з лампочкою, опущена без неї; у польоті трохи помахує для рівноваги
    var armT = this.armTo + Math.sin(now / 340) * 4 * (1 - this.hover) + this.twist * Math.sin(now / 45) * 7;
    this.arv += (90 * (armT - this.ar) - 12 * this.arv) * dt;
    this.ar += this.arv * dt;
    this.arm.style.transform = 'rotate(' + this.ar.toFixed(2) + 'deg)';
    this.raf = requestAnimationFrame(this.tick);
  };

  Flyer.prototype.remove = function () {
    cancelAnimationFrame(this.raf);
    this.el.remove();
  };

  function glassPos(b) { return [b.x, SAG + 9.7 * S]; }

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
    wait(700).then(function () {
      if (g0 !== gen) throw new Error('rebuilt');
      cat = new Flyer();
      cat.x = fromLeft ? -70 * S : builtW + 70 * S;
      cat.y = 90 * S;
      cat.tx = cat.x; cat.ty = cat.y;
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
      cat.carry(null);
      return cat.flyTo(exitLeft ? -160 * S : builtW + 160 * S, 150 * S).catch(function () {});
    }
    todo.sort(function (a, b) { return Math.abs(a.x - cat.x) - Math.abs(b.x - cat.x); });
    var b = todo[0], p = glassPos(b);
    cat.carry(b.color);
    return cat.flyTo(p[0], p[1] + 34 * S)
      .then(function () { return cat.flyTo(p[0], p[1]); })
      .then(function () { cat.twist = 1; return wait(420); })
      .then(function () {
        if (g0 !== gen) throw new Error('rebuilt');
        cat.twist = 0;
        fix(b);
        cat.carry(null);
        return wait(450);
      })
      .then(function () { return cat.flyTo(p[0], p[1] + 26 * S); })
      .then(function () { return loop(g0); });
  }

  function fix(b) {
    if (!b.broken) return;
    b.broken = false;
    b.g.classList.remove('is-broken');
    b.g.classList.add('is-fixed');
    setTimeout(function () { b.g.classList.remove('is-fixed'); }, 800);
    countFix(b);
  }

  // ---------- спільний лічильник полагоджених лампочок (Apps Script, одне число для всіх) ----------

  var BULB_API = 'https://script.google.com/macros/s/AKfycbzm0ttPBx_XmIThJE0RXWSoZHo1PlUi3-tTCZ6CwJgCKGoufMEyHUoWSu8OceVlD0kNww/exec';
  var bulbTotal = null;

  function bulbWord(n) {
    if (document.documentElement.lang === 'en') return n === 1 ? 'bulb' : 'bulbs';
    var d = n % 10, h = n % 100;
    if (d === 1 && h !== 11) return 'лампочку';
    if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return 'лампочки';
    return 'лампочок';
  }
  function showTotal() {
    if (bulbTotal === null) return;
    document.querySelectorAll('.bulbs').forEach(function (box) {
      box.querySelector('.bulbs__n').textContent = bulbTotal.toLocaleString('uk-UA');
      box.querySelector('.bulbs__w').textContent = bulbWord(bulbTotal);
      box.hidden = false;
    });
  }
  function setTotal(n) {
    n = Number(n);
    if (!isFinite(n)) return;
    if (bulbTotal === null || n > bulbTotal) bulbTotal = n;
    showTotal();
  }
  new MutationObserver(showTotal).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  fetch(BULB_API + '?bulbs=1').then(function (r) { return r.json(); })
    .then(function (d) { if (d && d.ok) setTotal(d.bulbs); }).catch(function () {});

  function countFix(b) {
    if (bulbTotal !== null) setTotal(bulbTotal + 1);
    var plus = document.createElement('i');
    plus.className = 'garland__plus';
    plus.textContent = '+1';
    plus.style.left = (b.x + 14 * S) + 'px'; plus.style.top = (b.y - 2 * S) + 'px';
    plus.style.color = b.color;
    garland.appendChild(plus);
    setTimeout(function () { plus.remove(); }, 1300);
    fetch(BULB_API, { method: 'POST', body: new URLSearchParams({ type: 'bulb' }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) setTotal(d.bulbs); }).catch(function () {});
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
