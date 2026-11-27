// Faces of History — small progressive enhancements
(function () {
  // Mobile navigation
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('open');
      }
    });
  }

  // Click-to-load YouTube embeds (faster page, no YouTube cookies until play)
  document.querySelectorAll('.video[data-video-id]').forEach(function (wrap) {
    var btn = wrap.querySelector('.video-facade');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + wrap.dataset.videoId + '?autoplay=1&rel=0';
      iframe.title = wrap.dataset.videoTitle || 'YouTube video player';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      wrap.replaceChildren(iframe);
      iframe.focus();
    });
  });

  // Hero: desktop rotates through sets of three faces; phones show one face at a time
  var hero = document.querySelector('.hero');
  if (hero) {
    var sets = hero.querySelectorAll('.hero-set');
    var panels = hero.querySelectorAll('.hero-panel');
    var pauseBtn = hero.querySelector('.hero-pause');
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var narrow = window.matchMedia('(max-width: 760px)');
    var setIdx = 0, panelIdx = 0, timer = null;
    if (panels[0]) panels[0].classList.add('is-active');
    function eager(el) { el.querySelectorAll('img').forEach(function (i) { i.loading = 'eager'; }); }
    function next() {
      if (narrow.matches) {
        panels[panelIdx].classList.remove('is-active');
        panelIdx = (panelIdx + 1) % panels.length;
        eager(panels[panelIdx]);
        panels[panelIdx].classList.add('is-active');
      } else {
        sets[setIdx].classList.remove('is-active');
        setIdx = (setIdx + 1) % sets.length;
        eager(sets[setIdx]);
        sets[setIdx].classList.add('is-active');
      }
    }
    function start() {
      if (timer || reduced) return;
      timer = setInterval(next, narrow.matches ? 6000 : 9000);
    }
    function stop() { clearInterval(timer); timer = null; }
    narrow.addEventListener && narrow.addEventListener('change', function () {
      stop(); if (!hero.classList.contains('paused')) start();
    });
    // warm up the next set's images once the page has loaded
    window.addEventListener('load', function () { if (sets[1]) eager(sets[1]); });
    start();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else if (!hero.classList.contains('paused')) start();
    });
    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      var paused = hero.classList.toggle('paused');
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.querySelector('.sr-only').textContent = paused ? 'Play background animation' : 'Pause background animation';
      if (paused) stop(); else start();
    });
  }

  // Gentle reveal on scroll
  var items = document.querySelectorAll('.section-head, .episode, .more-coming, .mv-card, .values li, .stat, .steps li, .disclosure, .callout, .purpose, .lineup-card, .kc-steps li, .kc-compare, .kc-note');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
