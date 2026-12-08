(function () {
  'use strict';

  // Адреса веб-застосунку Google Apps Script (див. apps-script/README.md).
  // Поки порожня, форма відкриває WhatsApp менеджера.
  var FORM_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzm0ttPBx_XmIThJE0RXWSoZHo1PlUi3-tTCZ6CwJgCKGoufMEyHUoWSu8OceVlD0kNww/exec';

  var views = document.querySelectorAll('.view');
  var menu = document.getElementById('menu');
  var menuBtn = document.querySelector('.menu-btn');
  var wipe = document.querySelector('.wipe');
  var stickyCta = document.querySelector('.sticky-cta');
  // нижня кнопка ховається, коли на екрані вже є своя кнопка запису
  var onTrial = false, ctaInView = 0;
  function syncSticky() { stickyCta.classList.toggle('hide', onTrial || ctaInView > 0); }
  if ('IntersectionObserver' in window) {
    var ctaWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var was = en.target._seen || false;
        if (en.isIntersecting !== was) { ctaInView += en.isIntersecting ? 1 : -1; en.target._seen = en.isIntersecting; }
      });
      syncSticky();
    });
    document.querySelectorAll('main .btn--go, .footer').forEach(function (el) { ctaWatch.observe(el); });
  }
  var form = document.getElementById('signup');
  var rentForm = document.getElementById('rent');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var heroTrack = document.querySelector('.hero__track');
  if (calm && heroTrack && heroTrack.pauseAnimations) heroTrack.pauseAnimations();

  var current = null;
  var busy = false, pending = null;

  // --- мова ---

  var dict = window.FS_I18N;
  var lang = 'uk';
  var nodes = document.querySelectorAll('[data-i18n]');
  var ukHtml = [];
  nodes.forEach(function (el, i) { ukHtml[i] = el.innerHTML; });

  function ui(key) { return dict.ui[lang][key]; }

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'uk';
    nodes.forEach(function (el, i) {
      var tr = lang === 'en' ? dict.en[el.dataset.i18n] : null;
      el.innerHTML = tr || ukHtml[i];
    });
    document.documentElement.lang = lang === 'en' ? 'en' : 'uk';
    document.title = ui('title');
    document.querySelector('meta[name="description"]').content = ui('desc');
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    });
    menuBtn.querySelector('.menu-btn__label').textContent =
      menu.classList.contains('is-open') ? ui('menuClose') : ui('menuOpen');
    form.querySelector('.signup__msg').textContent = '';
    if (rentForm) rentForm.querySelector('.signup__msg').textContent = '';
    try { localStorage.setItem('fs-lang', lang); } catch (e) {}
  }

  document.querySelector('.lang').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b && b.dataset.lang !== lang) setLang(b.dataset.lang);
  });

  function viewFromHash() {
    var name = location.hash.replace(/^#\/?/, '') || 'home';
    return document.querySelector('.view[data-view="' + name + '"]') ? name : 'home';
  }

  function show(name) {
    views.forEach(function (v) {
      var on = v.dataset.view === name;
      v.hidden = !on;
      v.classList.toggle('is-in', on);
    });
    menu.querySelectorAll('a').forEach(function (a) {
      var target = a.getAttribute('href').replace(/^#\/?/, '') || 'home';
      if (target === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    // на сторінках із власною формою нижня кнопка «на пробне» не потрібна
    onTrial = name === 'trial' || name === 'rent';
    syncSticky();
    window.scrollTo(0, 0);
    current = name;
    watchReveal();
    if (name === 'races') runTimer();
    paypalRender();
    if (wantDonate) { wantDonate = false; setTimeout(scrollToDonate, 80); }
  }

  function go(name) {
    if (name === current) return;
    if (busy) { pending = name; return; }
    if (calm || current === null) { show(name); return; }

    busy = true;
    wipe.classList.remove('run');
    void wipe.offsetWidth; // перезапуск анімації
    wipe.classList.add('run');

    // підміняємо вкладку, поки екран закритий смугами
    setTimeout(function () { show(name); }, 260);
    setTimeout(function () {
      wipe.classList.remove('run'); busy = false;
      if (pending) { var p = pending; pending = null; go(p); }
    }, 600);
  }

  window.addEventListener('hashchange', function () {
    closeMenu();
    go(viewFromHash());
  });

  // --- меню ---

  function openMenu() {
    menu.hidden = false;
    requestAnimationFrame(function () { menu.classList.add('is-open'); });
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.querySelector('.menu-btn__label').textContent = ui('menuClose');
    document.body.classList.add('no-scroll');
  }

  function closeMenu() {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.querySelector('.menu-btn__label').textContent = ui('menuOpen');
    document.body.classList.remove('no-scroll');
    setTimeout(function () {
      if (!menu.classList.contains('is-open')) menu.hidden = true;
    }, 600);
  }

  menuBtn.addEventListener('click', function () {
    menu.classList.contains('is-open') ? closeMenu() : openMenu();
  });

  // клік по поточному пункту теж має закривати меню
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  // --- свайп справа наліво відкриває меню, зліва направо закриває ---

  var swipeTab = document.querySelector('.swipe-tab');
  if (swipeTab) {
    swipeTab.addEventListener('click', openMenu);
    try {
      if (!localStorage.getItem('fs-swipe-hint')) {
        setTimeout(function () { swipeTab.classList.add('nudge'); }, 1800);
        localStorage.setItem('fs-swipe-hint', '1');
      }
    } catch (e) {}
  }

  function scrollsSideways(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 2) {
        var ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
    }
    return false;
  }

  var sw = null;
  document.addEventListener('touchstart', function (e) {
    sw = null;
    if (e.touches.length !== 1) return;
    var t = e.target;
    if (t.closest && t.closest('input, textarea, select, video, [data-noswipe]')) return;
    var open = menu.classList.contains('is-open');
    if (!open && scrollsSideways(t)) return;
    sw = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), open: open };
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (!sw) return;
    var p = e.changedTouches[0];
    var dx = p.clientX - sw.x, dy = p.clientY - sw.y;
    var s = sw; sw = null;
    if (Date.now() - s.t > 900) return;
    if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    if (!s.open && dx < 0) openMenu();
    else if (s.open && dx > 0) closeMenu();
  }, { passive: true });

  document.addEventListener('touchcancel', function () { sw = null; }, { passive: true });

  // --- поява блоків ---

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('on');
        io.unobserve(en.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;

  function watchReveal() {
    var items = document.querySelectorAll('.view:not([hidden]) .rv:not(.on)');
    items.forEach(function (el, i) {
      if (!io) { el.classList.add('on'); return; }
      el.style.transitionDelay = Math.min(i, 4) * 60 + 'ms';
      io.observe(el);
    });
  }

  // --- табло часу на сторінці змагань ---

  var timerEl = document.querySelector('.timer__time');

  function runTimer() {
    var end = parseFloat(timerEl.dataset.time);
    if (calm) { timerEl.textContent = end.toFixed(2); return; }
    var t0 = null;
    function tick(t) {
      if (t0 === null) t0 = t;
      var k = Math.min((t - t0) / 1600, 1);
      k = 1 - Math.pow(1 - k, 3);
      timerEl.textContent = (end * k).toFixed(2).padStart(5, '0');
      if (k < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // --- форма запису ---
  // Заявка йде в Google-таблицю й Telegram через Apps Script.
  // Якщо скрипт не налаштований або не відповідає, пропонуємо WhatsApp.

  // помилка біля поля: текстом, а не лише кольором рамки
  function fieldError(f, text) {
    var id = (f.form.id || 'f') + '-' + f.name + '-err';
    var box = document.getElementById(id);
    if (!text) {
      f.classList.remove('bad'); f.removeAttribute('aria-invalid');
      if (box) box.remove();
      return;
    }
    f.classList.add('bad'); f.setAttribute('aria-invalid', 'true');
    if (!box) {
      box = document.createElement('span');
      box.className = 'field-err'; box.id = id;
      f.insertAdjacentElement('afterend', box);
      f.setAttribute('aria-describedby', id);
    }
    box.textContent = text;
  }
  function checkField(f) {
    var v = f.value.trim();
    if (f.name === 'phone') return v.replace(/\D/g, '').length >= 9 ? '' : ui('errPhone');
    if (!v) return ui(f.name === 'date' ? 'errDate' : 'errEmpty');
    if (!f.checkValidity()) return ui(f.name === 'age' ? 'errAge' : f.name === 'pilots' ? 'errPilots' : 'errEmpty');
    return '';
  }
  function validate(fields) {
    var first = null;
    fields.forEach(function (f) {
      var err = checkField(f);
      fieldError(f, err);
      if (err && !first) first = f;
    });
    if (first) first.focus();
    return !first;
  }

  var msgEl = form.querySelector('.signup__msg');
  var sendBtn = form.querySelector('button[type="submit"]');

  function waLink() {
    var m = ui('msg');
    var text = m[0] + '\n' +
      m[1] + ': ' + form.elements.parent.value.trim() + '\n' +
      m[2] + ': ' + form.elements.phone.value.trim() + '\n' +
      m[3] + ': ' + form.elements.age.value + '\n' +
      m[4] + ': ' + ui('city')[form.elements.city.value] + '\n' +
      m[5] + ': ' + ui('yesno')[form.elements.mil.value];
    return 'https://wa.me/380672392503?text=' + encodeURIComponent(text);
  }

  function say(text, cls) {
    msgEl.textContent = text;
    msgEl.className = 'signup__msg' + (cls ? ' ' + cls : '');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate(['parent', 'phone', 'age'].map(function (n) { return form.elements[n]; }))) return;

    if (!FORM_ENDPOINT) {
      window.open(waLink(), '_blank', 'noopener');
      say(ui('formThanks'));
      return;
    }

    // у таблицю й Telegram завжди пишемо українською, щоб менеджеру було однаково
    var uk = dict.ui.uk;
    var body = new URLSearchParams({
      parent: form.elements.parent.value.trim(),
      phone: form.elements.phone.value.trim(),
      age: form.elements.age.value,
      city: uk.city[form.elements.city.value],
      mil: uk.yesno[form.elements.mil.value],
      lang: lang,
      website: form.elements.website.value
    });

    sendBtn.disabled = true;
    say(ui('formSending'));

    fetch(FORM_ENDPOINT, { method: 'POST', body: body })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.error || 'fail');
        say('');
        form.reset();
        celebrate(form, ui('doneTrial'));
      })
      .catch(function () {
        msgEl.className = 'signup__msg is-err';
        msgEl.innerHTML = ui('formFail') + ' <a href="' + waLink() + '" target="_blank" rel="noopener">WhatsApp</a>';
      })
      .then(function () { sendBtn.disabled = false; });
  });

  form.addEventListener('input', function (e) { if (e.target.classList.contains('bad')) fieldError(e.target, ''); });


  // --- білий неон: світлий текст спалахує по літерах, коли доходить до нього прокручування ---

  (function () {
    // лише заголовки сторінок і розділів; абзаци, підписи й форми лишаються спокійними
    var targets = [].slice.call(document.querySelectorAll('main h1, main h2')).filter(function (el) {
      return !el.closest('form');
    });
    if (!targets.length) return;
    if (calm || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('neon', 'lit-done'); });
      return;
    }

    // розбиваємо текст на літери, не чіпаючи вкладених тегів (<b>, <a> тощо)
    function split(el) {
      var chars = [];
      var walk = function (node) {
        [].slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var frag = document.createDocumentFragment();
            n.nodeValue.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              var w = document.createElement('span');
              w.className = 'nw';
              Array.from(part).forEach(function (c) {
                var s = document.createElement('span');
                s.className = 'ch';
                s.textContent = c;
                w.appendChild(s);
                chars.push(s);
              });
              frag.appendChild(w);
            });
            n.parentNode.replaceChild(frag, n);
          } else if (n.nodeType === 1) walk(n);
        });
      };
      walk(el);
      return chars;
    }

    function light(el) {
      var html = el.innerHTML;
      var chars = split(el);
      // літери йдуть одна за одною; довгий текст іде швидше, щоб не тягнулося
      // увесь заголовок спалахує максимум за ~0,6 с
      var step = Math.max(6, Math.min(40, 600 / Math.max(chars.length, 1)));
      chars.forEach(function (c, i) { c.style.animationDelay = Math.round(i * step) + 'ms'; });
      el.classList.add('lighting');
      el.classList.remove('wait');
      setTimeout(function () {
        // повертаємо звичайну розмітку (щоб працював перемикач мови) і лишаємо світіння
        if (el.querySelector('.ch')) el.innerHTML = html;
        el.classList.add('lit-done');
        el.classList.remove('lighting');
      }, chars.length * step + 460);
    }


    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        seen.unobserve(en.target);
        var el = en.target;
        setTimeout(function () {
          light(el);
        }, 60);
      });
    }, { rootMargin: '0px 0px -15% 0px', threshold: 0.2 });
    targets.forEach(function (el) { el.classList.add('neon', 'wait'); seen.observe(el); });
  })();

  // --- світіння за фото: вмикаємо пульс лише для фото, які зараз на екрані ---

  (function () {
    var frames = [].slice.call(document.querySelectorAll('.frame')).filter(function (f) {
      return f.querySelector('.frame__slot > img, .frame__slot > video') && !f.querySelector('.frame__slot--logo');
    });
    frames.forEach(function (f) { f.classList.add('glow'); });
    if (!('IntersectionObserver' in window)) { frames.forEach(function (f) { f.classList.add('vis'); }); return; }
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('vis', en.isIntersecting); });
    }, { rootMargin: '80px 0px' });
    frames.forEach(function (f) { io2.observe(f); });
  })();

  // --- головний екран: дрони й траса ---
  // На телефоні прибираємо SVG-розмиття (воно найважче для графіки), а коли екран
  // не видно — ставимо анімацію на паузу, щоб не забирала ресурси у відео й прокрутки.
  if (heroTrack) {
    if (window.matchMedia('(max-width: 719px), (pointer: coarse)').matches) {
      heroTrack.querySelectorAll('[filter]').forEach(function (n) { n.removeAttribute('filter'); });
      heroTrack.classList.add('lite');
    }
    if (!calm && heroTrack.pauseAnimations && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) heroTrack.unpauseAnimations(); else heroTrack.pauseAnimations();
      }).observe(heroTrack);
    }
  }

  // --- анімація успішної заявки: форма згортається, малюється зелена галочка ---

  // дрон з Blender підлітає до форми й «відвозить» заявку вгору
  function flyby(f) {
    var d = document.createElement('div');
    d.className = 'flyby'; d.setAttribute('aria-hidden', 'true');
    var r = f.getBoundingClientRect();
    d.style.top = Math.max(70, Math.min(window.innerHeight - 160, r.top + r.height * .25)) + 'px';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 2700);
  }

  function celebrate(f, text) {
    var startH = f.offsetHeight;
    var done = document.createElement('div');
    done.className = 'done';
    done.setAttribute('role', 'status');
    done.innerHTML =
      '<svg class="done__check" viewBox="0 0 52 52" aria-hidden="true">' +
        '<circle class="done__ring" cx="26" cy="26" r="24"/>' +
        '<path class="done__tick" d="M15 27 l7 7 l15 -16"/>' +
      '</svg>' +
      '<h2></h2><p></p>' +
      '<button type="button" class="btn btn--line done__again"></button>';
    done.querySelector('h2').textContent = ui('doneTitle');
    done.querySelector('p').textContent = text;
    done.querySelector('button').textContent = ui('doneAgain');

    done.querySelector('button').addEventListener('click', function () {
      f.classList.remove('is-done', 'is-folding');
      f.style.height = '';
      done.remove();
      var first = f.querySelector('input:not(.hp)');
      if (first) first.focus();
    });

    var finish = function () {
      f.classList.add('is-done');
      f.classList.remove('is-folding');
      f.appendChild(done);
      if (calm) { f.style.height = ''; return; }
      f.style.height = 'auto';
      var endH = f.offsetHeight;
      f.style.height = startH + 'px';
      void f.offsetHeight;
      f.style.height = endH + 'px';
      setTimeout(function () { f.style.height = ''; }, 650);
      var top = f.getBoundingClientRect().top;
      if (top < 70 || top > window.innerHeight * 0.6) {
        window.scrollTo({ top: window.scrollY + top - 90, behavior: 'smooth' });
      }
    };

    if (calm) { finish(); return; }
    flyby(f);
    f.style.height = startH + 'px';
    f.classList.add('is-folding');
    setTimeout(finish, 420);
  }

  // --- заявка на оренду траси ---
  // Іде тим самим шляхом, що й запис на пробне (Apps Script → таблиця + Telegram),
  // з позначкою type=rental. Поля parent/city/age/mil заповнені так, щоб і стара
  // версія скрипта, яка ще не знає про оренду, надіслала зрозуміле повідомлення.

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-scroll]');
    if (!b) return;
    var t = document.getElementById(b.dataset.scroll);
    if (t) {
      t.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      var first = t.querySelector('input:not(.hp)');
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, calm ? 0 : 600);
    }
  });

  if (rentForm) {
    var rMsg = rentForm.querySelector('.signup__msg');
    var rBtn = rentForm.querySelector('button[type="submit"]');
    var rf = rentForm.elements;
    var today = new Date();
    rf.date.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    var rSay = function (text, cls) {
      rMsg.textContent = text;
      rMsg.className = 'signup__msg' + (cls ? ' ' + cls : '');
    };
    var niceDate = function (v) { // 2026-11-20 → 20.11.2026
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
      return m ? m[3] + '.' + m[2] + '.' + m[1] : (v || '');
    };
    var radio = function (n) { var el = rentForm.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; };
    var rentData = function (d) {
      return {
        name: rf.name.value.trim(), phone: rf.phone.value.trim(),
        date: niceDate(rf.date.value), time: radio('slot'), hours: '1',
        pilots: rf.pilots.value, city: d.city.kyiv, gear: d.gear[radio('gear')], // оренда лише в Києві
        note: rf.note.value.trim()
      };
    };
    var rentWa = function () {
      var m = ui('rentMsg'), d = rentData(dict.ui[lang]);
      var vals = [d.name, d.phone, d.date, d.time, d.hours, d.pilots, d.city, d.gear, d.note];
      var text = m[0];
      vals.forEach(function (v, i) { if (v) text += '\n' + m[i + 1] + ': ' + v; });
      return 'https://wa.me/380672392503?text=' + encodeURIComponent(text);
    };

    rentForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(['name', 'phone', 'date', 'pilots'].map(function (n) { return rf[n]; }))) return;

      if (!rf.agree.checked) {
        rf.agree.focus();
        rSay(ui('agreeFirst'), 'is-err');
        return;
      }

      // оренда лише у вихідні
      var day = new Date(rf.date.value + 'T12:00:00').getDay();
      if (day !== 0 && day !== 6) {
        fieldError(rf.date, ui('weekendOnly')); rf.date.focus();
        return;
      }

      if (!FORM_ENDPOINT) {
        window.open(rentWa(), '_blank', 'noopener');
        rSay(ui('formThanks'));
        return;
      }

      var d = rentData(dict.ui.uk);
      var summary = d.date + ' ' + d.time + ', ' + d.hours + ' год, ' + d.pilots + ' пілот.';
      var body = new URLSearchParams({
        type: 'rental',
        // у скрипті поле часу коротке, тому шлемо початок години (12:00)
        name: d.name, phone: d.phone, date: d.date, time: d.time.slice(0, 5), hours: d.hours,
        pilots: d.pilots, city: d.city, gear: d.gear, note: d.note,
        // для старої версії скрипта
        parent: ('ОРЕНДА ТРАСИ · ' + d.name + ' · ' + summary).slice(0, 80),
        age: '—', mil: '—',
        lang: lang,
        website: rf.website.value
      });

      rBtn.disabled = true;
      rSay(ui('formSending'));

      fetch(FORM_ENDPOINT, { method: 'POST', body: body })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.error || 'fail');
          rSay('');
          rentForm.reset();
          celebrate(rentForm, ui('doneRent'));
        })
        .catch(function () {
          rMsg.className = 'signup__msg is-err';
          rMsg.innerHTML = ui('formFail') + ' <a href="' + rentWa() + '" target="_blank" rel="noopener">WhatsApp</a>';
        })
        .then(function () { rBtn.disabled = false; });
    });

    rentForm.addEventListener('input', function (e) { if (e.target.classList.contains('bad') && e.target !== rf.date) fieldError(e.target, ''); });
    rf.date.addEventListener('change', function () {
      var day = new Date(rf.date.value + 'T12:00:00').getDay();
      fieldError(rf.date, rf.date.value && day !== 0 && day !== 6 ? ui('weekendOnly') : '');
    });
  }

  // відео без звуку: грають лише коли їх видно на екрані
  var clips = [].slice.call(document.querySelectorAll('.frame__slot video'));
  clips.forEach(function (v) { v.removeAttribute('autoplay'); v.muted = true; });
  if (!calm && 'IntersectionObserver' in window) {
    var clipWatch = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { var p = en.target.play(); if (p && p.catch) p.catch(function () {}); }
        else en.target.pause();
      });
    }, { threshold: 0.25 });
    clips.forEach(function (v) { clipWatch.observe(v); });
  }

  // бігуча стрічка: рух рахуємо самі в пікселях, щоб на стику не було ривка
  // (ширина міряється заново після завантаження шрифтів і при зміні розміру екрана)
  var tickerTrack = document.querySelector('.ticker__track');
  if (tickerTrack && !calm) {
    var tGroup = tickerTrack.firstElementChild, tW = 0, tX = 0, tLast = 0, tOn = false, tRaf = 0;
    var measure = function () { tW = tGroup.getBoundingClientRect().width; };
    var step = function (now) {
      if (!tOn) { tRaf = 0; return; }
      var dt = tLast ? Math.min(now - tLast, 64) : 0;
      tLast = now;
      tX -= dt * 0.06; // ~60 px за секунду
      if (tW && tX <= -tW) tX += tW;
      tickerTrack.style.transform = 'translate3d(' + tX.toFixed(2) + 'px,0,0)';
      tRaf = requestAnimationFrame(step);
    };
    var tickerRun = function (on) {
      tOn = on;
      if (on && !tRaf) { tLast = 0; tRaf = requestAnimationFrame(step); }
    };
    measure();
    window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { tickerRun(en[0].isIntersecting); }).observe(tickerTrack.parentNode);
    } else tickerRun(true);
  }

  // верхня панель: суцільне тло, щойно сторінка зрушила, щоб текст не ліз під логотип
  var topbar = document.querySelector('.topbar'), tbTick = false;
  var syncTop = function () { tbTick = false; topbar.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', function () { if (!tbTick) { tbTick = true; requestAnimationFrame(syncTop); } }, { passive: true });
  syncTop();

  // --- «Що всередині дрона»: 60 кадрів, відрендерених у Blender ---
  // Кадри вантажимо лише коли секція близько; на телефоні — менші (480 px).
  // Під час прокручування просто малюємо потрібний кадр у canvas: це дешево для телефону.
  (function () {
    var sec = document.querySelector('.xray');
    if (!sec) return;
    var N = 60;
    var canvas = sec.querySelector('.xray__canvas'), ctx = canvas.getContext('2d');
    var bar = sec.querySelector('.xray__bar');
    var parts = [].slice.call(sec.querySelectorAll('.xray__parts li'));
    var small = Math.min(window.innerWidth, window.innerHeight) * (window.devicePixelRatio || 1) < 900;
    var dir = 'img/drone/' + (small ? 'm' : 'd') + '/';
    var size = small ? 480 : 720;
    canvas.width = canvas.height = size;
    var imgs = [], loaded = 0, started = false, shown = -1, tick = false;

    function progress() {
      var r = sec.getBoundingClientRect();
      var span = sec.offsetHeight - window.innerHeight;
      return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    }
    function nearest(i) { // якщо кадр ще не завантажився, беремо найближчий готовий
      for (var d = 0; d < N; d++) {
        if (imgs[i - d] && imgs[i - d]._ok) return imgs[i - d];
        if (imgs[i + d] && imgs[i + d]._ok) return imgs[i + d];
      }
      return null;
    }
    function draw() {
      tick = false;
      var p = progress();
      var i = Math.round(p * (N - 1));
      var im = nearest(i);
      if (im && (i !== shown || !im._drawn)) {
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(im, 0, 0, size, size);
        shown = i; im._drawn = true;
        if (!sec.classList.contains('ready')) sec.classList.add('ready');
      }
      bar.style.setProperty('--p', p.toFixed(3));
      var active = -1;
      parts.forEach(function (li, k) { if (p >= parseFloat(li.dataset.at) - .06) active = k; });
      if (p < .14) active = -1;
      parts.forEach(function (li, k) { li.classList.toggle('on', k === active || calm); });
    }
    function ask() { if (!tick) { tick = true; requestAnimationFrame(draw); } }

    function load() {
      if (started) return; started = true;
      // спершу кожен шостий кадр, щоб швидко була «груба» анімація, потім решта
      var order = [];
      for (var i = 0; i < N; i += 6) order.push(i);
      for (var j = 0; j < N; j++) if (order.indexOf(j) < 0) order.push(j);
      var next = 0;
      function one() {
        if (next >= order.length) return;
        var k = order[next++];
        var im = new Image();
        im.decoding = 'async';
        im.onload = function () { im._ok = true; loaded++; ask(); one(); };
        im.onerror = function () { one(); };
        im.src = dir + 'f' + ('00' + k).slice(-3) + '.webp';
        imgs[k] = im;
      }
      one(); one(); one();
    }

    if (calm) { parts.forEach(function (li) { li.classList.add('on'); }); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) load();
      }, { rootMargin: '600px 0px' }).observe(sec);
    } else load();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
  })();

  document.getElementById('year').textContent = new Date().getFullYear();

  var saved = null;
  try { saved = localStorage.getItem('fs-lang'); } catch (e) {}
  if (saved === 'en') setLang('en');

  // --- пожертва через PayPal ---
  // SDK підвантажуємо один раз і лише коли на екрані є блок пожертви;
  // кнопку малюємо в кожному видимому блоці (вкладки приховані, тож рендеримо при показі)
  var PP_ID = 'GM4N3M3BLNSU6';
  var PP_SDK = 'https://www.paypal.com/sdk/js?client-id=BAAMGrLdTyI9_ww8fucK8cie44gOXjH_5fvMyJs7ox7UQuN0kEVVLe5ckVM0Lc_bydZruGcxd1_XcGb4po&components=hosted-buttons&disable-funding=venmo&currency=USD';
  var ppState = 0, ppSeq = 0, wantDonate = false;

  function ppFail(act) {
    (act ? [act] : document.querySelectorAll('.donate__act')).forEach(function (a) {
      if (!a.classList.contains('is-ready')) a.classList.add('is-failed');
    });
  }

  function ppRenderOne(el) {
    var act = el.parentNode;
    el.classList.add('is-done');
    el.id = 'paypal-container-' + PP_ID + (ppSeq++ ? '-' + ppSeq : '');
    var guard = setTimeout(function () { ppFail(act); }, 8000);
    function ok() { clearTimeout(guard); act.classList.remove('is-failed'); act.classList.add('is-ready'); }
    function bad() { clearTimeout(guard); ppFail(act); }
    try {
      var r = window.paypal.HostedButtons({ hostedButtonId: PP_ID }).render('#' + el.id);
      if (r && r.then) r.then(ok, bad); else ok();
    } catch (e) { bad(); }
  }

  function paypalRender() {
    var slots = document.querySelectorAll('.view:not([hidden]) [data-paypal]:not(.is-done)');
    if (!slots.length) return;
    if (ppState === 2) { slots.forEach(ppRenderOne); return; }
    if (ppState === 3) { ppFail(); return; }
    if (ppState === 1) return;
    ppState = 1;
    var sc = document.createElement('script');
    sc.src = PP_SDK; sc.async = true;
    sc.onload = function () {
      if (!window.paypal || !window.paypal.HostedButtons) { ppState = 3; ppFail(); return; }
      ppState = 2; paypalRender();
    };
    sc.onerror = function () { ppState = 3; ppFail(); };
    document.head.appendChild(sc);
  }

  function scrollToDonate() {
    var d = document.querySelector('.view:not([hidden]) .donate');
    if (!d) return;
    d.classList.add('on');
    d.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    // якщо плавна прокрутка не спрацювала (фонова вкладка тощо) — стрибаємо одразу
    setTimeout(function () {
      var r = d.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < 0) d.scrollIntoView({ block: 'start' });
    }, 1200);
    d.classList.remove('is-flash'); void d.offsetWidth; d.classList.add('is-flash');
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-donate]');
    if (!a) return;
    e.preventDefault();
    closeMenu();
    if (document.querySelector('.view:not([hidden]) .donate')) { setTimeout(scrollToDonate, 60); return; }
    wantDonate = true;
    if (current === 'home') { show('home'); return; }
    location.hash = '#/';
  });

  // копіювання адреси крипто-гаманця
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var text = b.getAttribute('data-copy');
    var label = b.querySelector('span');
    function done() {
      var en = document.documentElement.lang === 'en';
      label.textContent = en ? 'Copied ✓' : 'Скопійовано ✓';
      b.classList.add('is-copied');
      clearTimeout(b._t);
      b._t = setTimeout(function () {
        label.textContent = en ? 'Copy address' : 'Скопіювати адресу';
        b.classList.remove('is-copied');
      }, 2200);
    }
    function legacy() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (err) {}
      ta.remove();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, legacy);
    else legacy();
  });

  show(viewFromHash());
})();
