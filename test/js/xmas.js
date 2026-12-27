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

  // ---------- кіт ----------

  var cat = null, catBusy = false, catX = 0;
  var CAT_SVG =
    '<svg viewBox="0 0 40 26" aria-hidden="true">' +
      '<path class="cat__tail" d="M8 15 C3 13 2 8 4 4"/>' +
      '<line class="cat__leg" x1="11" y1="18" x2="11" y2="25"/>' +
      '<line class="cat__leg cat__leg--b" x1="14.5" y1="18" x2="14.5" y2="25"/>' +
      '<line class="cat__leg cat__leg--b" x1="22" y1="18" x2="22" y2="25"/>' +
      '<line class="cat__leg" x1="25.5" y1="18" x2="25.5" y2="25"/>' +
      '<ellipse class="cat__body" cx="18" cy="15" rx="11" ry="5.5"/>' +
      '<g class="cat__head">' +
        '<path class="cat__body" d="M26.5 8.5 L27 2.5 L30.2 5.6 Q32 5.2 33.8 5.6 L37 2.5 L37.5 8.5 Q38.5 14.5 32 14.8 Q25.5 14.5 26.5 8.5 Z"/>' +
        '<circle class="cat__eye" cx="30.2" cy="9.3" r="1"/>' +
        '<circle class="cat__eye" cx="34.6" cy="9.3" r="1"/>' +
        '<circle class="cat__new" cx="38.6" cy="13.6" r="2.6"/>' +
      '</g>' +
    '</svg>';

  function makeCat() {
    var c = document.createElement('div');
    c.className = 'cat';
    c.innerHTML = CAT_SVG;
    garland.appendChild(c);
    return c;
  }

  // кіт рухається так, щоб рот (з новою лампочкою) опинився під потрібною лампочкою
  function walkTo(c, x, g0) {
    var left = x < catX;
    c.classList.toggle('is-left', left);
    c.classList.add('is-walking');
    var dist = Math.abs(x - catX);
    var from = catX;
    catX = x;
    var a = c.animate([
      { transform: 'translateX(' + from + 'px)' },
      { transform: 'translateX(' + x + 'px)' }
    ], { duration: Math.max(300, dist / 110 * 1000), easing: 'linear', fill: 'forwards' });
    return new Promise(function (r) { a.onfinish = r; }).then(function () {
      c.classList.remove('is-walking');
      if (g0 !== gen) throw new Error('rebuilt');
    });
  }
  function mouthAt(bx, left) { return left ? bx - 2 : bx - 38; }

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
    var W = builtW;
    var first = bulbs.filter(function (b) { return b.broken; })[0];
    var fromLeft = first.x < W / 2;
    catX = fromLeft ? -50 : W + 10;
    wait(900).then(function () {
      if (g0 !== gen) throw new Error('rebuilt');
      cat = makeCat();
      cat.style.transform = 'translateX(' + catX + 'px)';
      return loop(g0);
    }).catch(function () {}).then(function () {
      if (g0 === gen) { if (cat) cat.remove(); cat = null; catBusy = false; }
    });
  }

  function loop(g0) {
    var todo = bulbs.filter(function (b) { return b.broken; });
    if (!todo.length) {
      var exitLeft = catX < builtW / 2;
      return walkTo(cat, exitLeft ? -60 : builtW + 20, g0);
    }
    var cx = catX + 20;
    todo.sort(function (a, b) { return Math.abs(a.x - cx) - Math.abs(b.x - cx); });
    var b = todo[0];
    var left = b.x < cx;
    cat.classList.remove('is-empty');
    cat.querySelector('.cat__new').setAttribute('fill', b.color);
    return walkTo(cat, mouthAt(b.x, left), g0)
      .then(function () { cat.classList.add('is-reach'); return wait(450); })
      .then(function () {
        if (g0 !== gen) throw new Error('rebuilt');
        fix(b);
        cat.classList.add('is-empty');
        return wait(350);
      })
      .then(function () { cat.classList.remove('is-reach'); return wait(250); })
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
