/*
 * Love N Care Senior Center, website concept
 * Vanilla JavaScript, no dependencies, no network requests, nothing stored
 * except display preferences: text size and motion for the current tab,
 * and the chosen language (English, Gujarati or Hindi) for this browser.
 *
 * Demo hooks for presenting and for screenshots:
 *   ?static=1            show everything without animation
 *   ?demo=errors         submit the first form empty
 *   ?demo=invalid        submit the first form with unusable contact details
 *   ?demo=success        fill the first form with sample details and submit
 *   &form=2              choose another form on the page for the demo
 *   ?lang=en|gu|hi       start in English, Gujarati or Hindi (any page)
 *   ?photo=3             (gallery.html) open the lightbox on a photo
 *   #menu                open the mobile menu
 */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var params = new URLSearchParams(location.search);
  var isStatic = root.classList.contains('static');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, el) { return (el || doc).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  function motionAllowed() { return !isStatic && !reduceMotion && !root.classList.contains('motion-off'); }
  function copyLang() { var l = root.getAttribute('data-copy'); return l === 'gu' || l === 'hi' ? l : 'en'; }
  function tri(en, gu, hi) { return '<span data-l="en">' + en + '</span><span data-l="gu" lang="gu">' + gu + '</span><span data-l="hi" lang="hi">' + hi + '</span>'; }
  function pick(en, gu, hi) { var l = copyLang(); return l === 'gu' ? gu : l === 'hi' ? hi : en; }

  /* ---------- photos below the fold load lazily; load them all at once for print and for static captures ---------- */
  function loadAllImages() {
    $$('img').forEach(function (im) {
      if (!im.getAttribute('src')) return;
      im.loading = 'eager';
      im.decoding = 'sync'; // paint with the page, so full page captures and print never show an empty frame
      if (im.decode) im.decode().catch(function () {});
    });
  }
  if (isStatic) loadAllImages();
  window.addEventListener('beforeprint', loadAllImages);
  if (window.matchMedia) {
    var printQuery = window.matchMedia('print');
    var onPrint = function (q) { if (q.matches) loadAllImages(); };
    if (printQuery.addEventListener) printQuery.addEventListener('change', onPrint); else if (printQuery.addListener) printQuery.addListener(onPrint);
  }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(html) {
    var box = $('.toast');
    if (!box) return;
    box.innerHTML = '<p class="toast__msg">' + html + '</p>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.innerHTML = ''; }, 6000);
  }

  /* ---------- preview safety: calls, email and messages never leave the page ---------- */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    var msg = null;
    if (/^tel:/i.test(href)) msg = pick('on the live site this would call <b>(630) 984-9277</b>.', 'સાચી વેબસાઇટ પર અહીંથી <b>(630) 984-9277</b> પર ફોન લાગશે.', 'असली वेबसाइट पर यहाँ से <b>(630) 984-9277</b> पर फ़ोन लगेगा।');
    else if (/^mailto:/i.test(href)) { var to = '<b>' + href.replace(/^mailto:/i, '').split('?')[0] + '</b>'; msg = pick('on the live site this would open an email to ' + to + '.', 'સાચી વેબસાઇટ પર અહીંથી ' + to + ' ને ઇમેઇલ ખૂલશે.', 'असली वेबसाइट पर यहाँ से ' + to + ' को ईमेल खुलेगा।'); }
    else if (/^sms:/i.test(href) || /wa\.me|whatsapp/i.test(href)) msg = pick('on the live site this would start a message to the center.', 'સાચી વેબસાઇટ પર અહીંથી સેન્ટરને સંદેશ શરૂ થશે.', 'असली वेबसाइट पर यहाँ से सेंटर को संदेश शुरू होगा।');
    if (msg) {
      e.preventDefault();
      toast('<b>' + pick('Preview only:', 'ફક્ત પ્રિવ્યૂ:', 'केवल प्रीव्यू:') + '</b> ' + msg);
    }
  });

  /* ---------- text size (this tab only) ---------- */
  function setText(size) {
    root.classList.toggle('text-large', size === 'large');
    $$('.textsize__btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-text') === size)); });
    store.set('lnc-text', size);
  }
  $$('.textsize__btn').forEach(function (b) {
    b.addEventListener('click', function () { setText(b.getAttribute('data-text')); });
  });
  if (root.classList.contains('text-large')) setText('large');

  /* ---------- motion on or off (this tab only) ---------- */
  var heroVideo = $('.door__video');
  var heroPause = $('.door__pause');
  function syncHeroButton() {
    if (!heroVideo || !heroPause) return;
    var playing = !heroVideo.paused;
    heroPause.setAttribute('aria-pressed', String(!playing));
    heroPause.innerHTML = '<svg width="20" height="20" aria-hidden="true" focusable="false"><use href="#i-' + (playing ? 'pause' : 'play') + '"/></svg><span>' + (playing ? tri('Pause film', 'ફિલ્મ રોકો', 'फ़िल्म रोकें') : tri('Play film', 'ફિલ્મ ચલાવો', 'फ़िल्म चलाएँ')) + '</span>';
  }
  function playHero() {
    if (!heroVideo) return;
    var p = heroVideo.play();
    if (p && p.catch) p.catch(function () { syncHeroButton(); });
  }
  function setMotion(off) {
    root.classList.toggle('motion-off', off);
    $$('[data-motion-toggle]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(off));
      b.innerHTML = off ? tri('Play motion', 'હલનચલન ચાલુ કરો', 'हलचल चालू करें') : tri('Pause motion', 'હલનચલન રોકો', 'हलचल रोकें');
    });
    store.set('lnc-motion', off ? 'off' : 'on');
    if (heroVideo) { if (off) heroVideo.pause(); else if (!reduceMotion && !isStatic) playHero(); }
  }
  $$('[data-motion-toggle]').forEach(function (b) {
    b.addEventListener('click', function () { setMotion(!root.classList.contains('motion-off')); });
  });
  if (root.classList.contains('motion-off')) setMotion(true);

  if (heroVideo && heroPause) {
    heroVideo.muted = true;
    heroVideo.addEventListener('play', syncHeroButton);
    heroVideo.addEventListener('pause', syncHeroButton);
    heroPause.addEventListener('click', function () { if (heroVideo.paused) playHero(); else heroVideo.pause(); });
    syncHeroButton();
    if (motionAllowed()) playHero();
  }

  /* ---------- mobile menu ---------- */
  var menu = $('#menu');
  var menuBtn = $('.menu-btn');
  function openMenu() {
    if (!menu || menu.open) return;
    if (menu.showModal) menu.showModal(); else menu.setAttribute('open', '');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
  }
  function closeMenu() {
    if (!menu || !menu.open) return;
    if (menu.close) menu.close(); else menu.removeAttribute('open');
  }
  if (menu) {
    if (menuBtn) menuBtn.addEventListener('click', openMenu);
    $$('[data-menu-close]', menu).forEach(function (b) { b.addEventListener('click', closeMenu); });
    menu.addEventListener('close', function () {
      if (menuBtn) { menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.focus(); }
      if (location.hash === '#menu' && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    });
    menu.addEventListener('click', function (e) {
      if (e.target === menu) closeMenu();
      var link = e.target.closest && e.target.closest('a');
      if (link && !/^(tel|mailto):/i.test(link.getAttribute('href'))) closeMenu();
    });
    if (location.hash === '#menu') openMenu();
    window.addEventListener('hashchange', function () { if (location.hash === '#menu') openMenu(); });
  }

  /* ---------- open a <details> when the address points inside it ---------- */
  function openFromHash() {
    if (!location.hash || location.hash === '#menu') return;
    var target;
    try { target = $(location.hash); } catch (e) { return; }
    if (!target) return;
    var d = target.matches('details') ? target : (target.closest('details') || $('details', target));
    if (d && target.matches('details, details *, .soon-card')) d.open = true;
    if (isStatic || d) setTimeout(function () { target.scrollIntoView({ block: 'start', behavior: 'instant' }); }, 60);
  }
  openFromHash();
  window.addEventListener('hashchange', openFromHash);

  /* ---------- reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if (reveals.length) {
    if (!motionAllowed() || !('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------- numbers that count up once ---------- */
  var counters = $$('[data-count]');
  if (counters.length && motionAllowed() && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        var el = en.target;
        var end = parseFloat(el.getAttribute('data-count'));
        var from = parseFloat(el.getAttribute('data-from') || '0');
        var t0 = null;
        var dur = 1400;
        function step(t) {
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.round(from + (end - from) * eased));
          if (p < 1) requestAnimationFrame(step);
        }
        el.textContent = String(from);
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---------- the shape of a day: the sun follows your scroll ---------- */
  var day = $('.day');
  if (day) {
    var arc = $('.arc-path', day);
    var lit = $('.arc-lit', day);
    var sun = $('.arc-sun-g', day);
    var stops = $$('.day__stops li', day);
    var len = arc && arc.getTotalLength ? arc.getTotalLength() : 0;
    var ticking = false;
    var drawDay = function (p) {
      p = Math.max(0, Math.min(1, p));
      day.style.setProperty('--p', p.toFixed(3));
      if (len && sun) {
        var pt = arc.getPointAtLength(len * p);
        sun.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
        if (lit) { lit.style.strokeDasharray = len; lit.style.strokeDashoffset = len * (1 - p); }
      }
      stops.forEach(function (li, i) { li.classList.toggle('is-on', p >= i / (stops.length - 1) - 0.04); });
    };
    if (!motionAllowed()) {
      drawDay(1);
    } else {
      day.setAttribute('data-live', '');
      var onScroll = function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          var r = day.getBoundingClientRect();
          var vh = window.innerHeight;
          drawDay((vh * 0.82 - r.top) / (r.height * 0.9));
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      onScroll();
    }
  }

  /* ---------- festival ribbon: duplicate the list so it loops without a seam ---------- */
  $$('.ribbon__track').forEach(function (track) {
    var group = $('.ribbon__group', track);
    if (!group || isStatic) return;
    var clone = group.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });

  /* ---------- video clips: tap to play, one at a time ---------- */
  var clips = $$('.clip__video');
  clips.forEach(function (v) {
    var frame = v.parentNode;
    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'clip__play';
    btn.innerHTML = '<span><svg width="22" height="22" aria-hidden="true" focusable="false"><use href="#i-play"/></svg>' + tri('Play with sound', 'અવાજ સાથે જુઓ', 'आवाज़ के साथ देखें') + '</span><span class="vh">: ' + (v.getAttribute('aria-label') || 'video') + '</span>';
    v.removeAttribute('controls');
    frame.appendChild(btn);
    btn.addEventListener('click', function () {
      v.setAttribute('controls', '');
      btn.remove();
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
      v.focus();
    });
    v.addEventListener('play', function () {
      clips.forEach(function (o) { if (o !== v && !o.paused) o.pause(); });
      if (heroVideo && !heroVideo.paused) heroVideo.pause();
    });
  });

  /* ---------- gallery lightbox ---------- */
  var shots = $$('.shot');
  if (shots.length) {
    var lb = doc.createElement('dialog');
    lb.className = 'lightbox';
    lb.setAttribute('aria-label', 'Photo viewer');
    lb.innerHTML =
      '<div class="lightbox__in">' +
      '<div class="lightbox__top"><p class="lightbox__count" aria-live="polite"></p>' +
      '<button type="button" class="lightbox__btn lightbox__close"><svg width="22" height="22" aria-hidden="true" focusable="false"><use href="#i-close"/></svg><span>' + tri('Close', 'બંધ કરો', 'बंद करें') + '</span></button></div>' +
      '<div class="lightbox__stage"><img alt=""></div>' +
      '<div class="lightbox__bottom">' +
      '<button type="button" class="lightbox__btn lightbox__prev"><svg width="22" height="22" aria-hidden="true" focusable="false"><use href="#i-arrow"/></svg><span class="vh">Previous photo</span></button>' +
      '<p class="lightbox__cap"></p>' +
      '<button type="button" class="lightbox__btn lightbox__next"><span class="vh">Next photo</span><svg width="22" height="22" aria-hidden="true" focusable="false"><use href="#i-arrow"/></svg></button>' +
      '</div></div>';
    doc.body.appendChild(lb);
    var lbImg = $('img', lb);
    var lbCap = $('.lightbox__cap', lb);
    var lbCount = $('.lightbox__count', lb);
    var current = 0;
    var opener = null;
    var show = function (i) {
      current = (i + shots.length) % shots.length;
      var src = shots[current];
      var im = $('img', src);
      lbImg.src = src.getAttribute('data-full') || im.currentSrc || im.src;
      lbImg.alt = im.alt;
      lbCap.textContent = im.alt;
      lbCount.textContent = pick('Photo ' + (current + 1) + ' of ' + shots.length, 'ફોટો ' + (current + 1) + ' / ' + shots.length, 'तस्वीर ' + (current + 1) + ' / ' + shots.length);
    };
    var openLb = function (i) {
      opener = shots[i];
      show(i);
      if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
      $('.lightbox__close', lb).focus();
    };
    shots.forEach(function (s, i) {
      s.addEventListener('click', function (e) { e.preventDefault(); openLb(i); });
    });
    $('.lightbox__close', lb).addEventListener('click', function () { lb.close(); });
    $('.lightbox__prev', lb).addEventListener('click', function () { show(current - 1); });
    $('.lightbox__next', lb).addEventListener('click', function () { show(current + 1); });
    lb.addEventListener('close', function () { if (opener) opener.focus(); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lightbox__stage')) lb.close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(current - 1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { show(current + 1); e.preventDefault(); }
    });
    var x0 = null;
    var stage = $('.lightbox__stage', lb);
    stage.addEventListener('touchstart', function (e) { x0 = e.changedTouches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 44) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
    if (params.get('photo')) openLb(Math.max(0, Math.min(shots.length - 1, parseInt(params.get('photo'), 10) - 1 || 0)));
  }

  /* ---------- language switch: English, Gujarati, Hindi (every page) ---------- */
  var langBtns = $$('.langswitch__btn');
  function setCopy(lang, remember) {
    if (lang !== 'gu' && lang !== 'hi') lang = 'en';
    if (lang === 'en') root.removeAttribute('data-copy'); else root.setAttribute('data-copy', lang);
    root.setAttribute('lang', lang);
    langBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-copy-lang') === lang)); });
    if (remember) { try { localStorage.setItem('lnc-lang', lang); } catch (e) { /* private mode */ } }
    $$('.form').forEach(function (f) {
      if (f._revalidate) f._revalidate();
      var want = lang === 'gu' ? 'Gujarati' : lang === 'hi' ? 'Hindi' : 'English';
      var r = $('input[name="language"][value="' + want + '"]', f);
      if (r && !f._langTouched) r.checked = true;
    });
  }
  $$('input[name="language"]').forEach(function (r) { r.addEventListener('change', function () { r.form._langTouched = true; }); });
  langBtns.forEach(function (b) { b.addEventListener('click', function () { setCopy(b.getAttribute('data-copy-lang'), true); }); });

  /* ---------- inquiry forms: validated here, never sent anywhere ---------- */
  var MSG = {
    en: {
      name: 'Please tell us your name.',
      contact: 'Please give a phone number or an email address so we can reply.',
      phone: 'That phone number looks too short. Please include the area code, for example 630 555 0123.',
      email: 'That email address does not look complete. It should look like name@example.com.',
      who: 'Please choose who this is for.',
      location: 'Please choose a location.',
      summary1: 'Please check 1 field above.',
      summaryN: function (n) { return 'Please check ' + n + ' fields above.'; },
      sending: 'Sending'
    },
    gu: {
      name: 'કૃપા કરીને તમારું નામ લખો.',
      contact: 'ફોન નંબર અથવા ઇમેઇલ, બેમાંથી એક આપો જેથી અમે જવાબ આપી શકીએ.',
      phone: 'ફોન નંબર અધૂરો લાગે છે. એરિયા કોડ સાથે લખો, જેમ કે 630 555 0123.',
      email: 'ઇમેઇલ સરનામું અધૂરું લાગે છે. તે name@example.com જેવું હોવું જોઈએ.',
      who: 'આ કોના માટે છે તે પસંદ કરો.',
      location: 'કૃપા કરીને સ્થળ પસંદ કરો.',
      summary1: 'ઉપરની 1 વિગત ફરી તપાસો.',
      summaryN: function (n) { return 'ઉપરની ' + n + ' વિગતો ફરી તપાસો.'; },
      sending: 'મોકલી રહ્યા છીએ'
    },
    hi: {
      name: 'कृपया अपना नाम लिखें।',
      contact: 'फ़ोन नंबर या ईमेल, दोनों में से एक दीजिए ताकि हम जवाब दे सकें।',
      phone: 'फ़ोन नंबर अधूरा लग रहा है। एरिया कोड के साथ लिखें, जैसे 630 555 0123।',
      email: 'ईमेल पता अधूरा लग रहा है। यह name@example.com जैसा होना चाहिए।',
      who: 'कृपया चुनें कि यह किसके लिए है।',
      location: 'कृपया स्थान चुनें।',
      summary1: 'ऊपर की 1 जानकारी फिर से देखें।',
      summaryN: function (n) { return 'ऊपर की ' + n + ' जानकारियाँ फिर से देखें।'; },
      sending: 'भेज रहे हैं'
    }
  };
  var forms = $$('form.form');
  forms.forEach(function (form) {
    var body = $('.form__body', form);
    var done = $('.form__done', form);
    var status = $('.form__status', form);
    var submit = $('.form__submit', form);
    var label = $('.form__submit-label', form);
    var labelHtml = label.innerHTML;
    var name = form.elements.name;
    var phone = form.elements.phone;
    var email = form.elements.email;
    var attempted = false;

    function fieldOf(key) { return $('[data-field="' + key + '"]', form); }
    function setError(key, msg, input) {
      var f = fieldOf(key);
      var err = $('.field__error', f);
      f.classList.toggle('has-error', !!msg);
      if (msg) { err.textContent = msg; err.hidden = false; } else { err.textContent = ''; err.hidden = true; }
      var inputs = input ? [input] : $$('input', f);
      $$('input', f).forEach(function (i) { i.removeAttribute('aria-invalid'); });
      if (msg) inputs.forEach(function (i) { if (i.type !== 'radio') i.setAttribute('aria-invalid', 'true'); });
    }
    function validate() {
      var m = MSG[copyLang()];
      var errors = [];
      // name
      if (!name.value.trim()) { setError('name', m.name); errors.push(name); } else setError('name', '');
      // one usable contact
      var digits = phone.value.replace(/\D/g, '');
      var hasPhone = phone.value.trim() !== '';
      var hasEmail = email.value.trim() !== '';
      var phoneOk = digits.length >= 10 && digits.length <= 15;
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
      if (!hasPhone && !hasEmail) { setError('contact', m.contact); errors.push(phone); }
      else if (hasPhone && !phoneOk && !(hasEmail && emailOk)) { setError('contact', m.phone, phone); errors.push(phone); }
      else if (hasEmail && !emailOk && !(hasPhone && phoneOk)) { setError('contact', m.email, email); errors.push(email); }
      else setError('contact', '');
      // required choices
      $$('fieldset[data-required]', form).forEach(function (fs) {
        var key = fs.getAttribute('data-field');
        var picked = $('input:checked', fs);
        if (!picked) { setError(key, m[key] || m.who); errors.push($('input', fs)); } else setError(key, '');
      });
      return errors;
    }
    form._revalidate = function () { if (attempted && !body.hidden) { var e = validate(); status.textContent = e.length ? (e.length === 1 ? MSG[copyLang()].summary1 : MSG[copyLang()].summaryN(e.length)) : ''; } };
    form.addEventListener('input', form._revalidate);
    form.addEventListener('change', form._revalidate);

    function finish() {
      submit.removeAttribute('aria-busy');
      submit.disabled = false;
      label.innerHTML = labelHtml;
      var first = name.value.trim().split(/\s+/)[0].slice(0, 30);
      $$('[data-first-name]', form).forEach(function (el) { el.textContent = first; });
      body.hidden = true;
      done.hidden = false;
      done.focus();
      if (!isStatic && done.scrollIntoView) done.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); // preview: nothing is ever sent
      attempted = true;
      var errors = validate();
      var m = MSG[copyLang()];
      if (errors.length) {
        status.textContent = errors.length === 1 ? m.summary1 : m.summaryN(errors.length);
        errors[0].focus();
        return;
      }
      status.textContent = '';
      submit.setAttribute('aria-busy', 'true');
      submit.disabled = true;
      label.textContent = m.sending;
      if (isStatic || form._instant) finish(); else setTimeout(finish, 900);
    });
    $('.form__again', form).addEventListener('click', function () {
      form.reset();
      attempted = false;
      ['name', 'contact'].forEach(function (k) { setError(k, ''); });
      $$('fieldset[data-required]', form).forEach(function (fs) { setError(fs.getAttribute('data-field'), ''); });
      status.textContent = '';
      done.hidden = true;
      body.hidden = false;
      name.focus();
    });
  });

  setCopy(copyLang(), false);

  /* ---------- demo hooks ---------- */
  var demo = params.get('demo');
  if (demo && forms.length) {
    var f = forms[Math.max(0, Math.min(forms.length - 1, (parseInt(params.get('form'), 10) || 1) - 1))];
    var holder = f.closest('details');
    if (holder) holder.open = true;
    f._instant = true;
    if (demo === 'invalid') {
      f.elements.name.value = 'Meera';
      f.elements.phone.value = '630 555';
      f.elements.email.value = 'meera@example';
    }
    if (demo === 'success') {
      f.elements.name.value = 'Meera Sample';
      f.elements.phone.value = '630 555 0123';
      var who = $('input[name="who"][value="My parent"]', f);
      if (who) who.checked = true;
      var lang = $('input[name="language"][value="Gujarati"]', f);
      if (lang) lang.checked = true;
    }
    setTimeout(function () {
      if (f.requestSubmit) f.requestSubmit(); else $('.form__submit', f).click();
      var top = f.getBoundingClientRect().top + window.pageYOffset - 120;
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    }, 160);
  }
})();
