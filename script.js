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

  // Hero reel: crossfade portraits every 7s with a slow push-in (CSS)
  var reel = document.querySelector('.hero-reel');
  if (reel) {
    var slides = reel.querySelectorAll('.reel-slide');
    var pauseBtn = reel.querySelector('.reel-pause');
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var idx = 0, timer = null;
    function show(n) {
      slides[idx].classList.remove('is-active');
      idx = (n + slides.length) % slides.length;
      var img = slides[idx].querySelector('img');
      if (img) img.loading = 'eager';
      slides[idx].classList.add('is-active');
    }
    function start() { if (!timer && slides.length > 1) timer = setInterval(function () { show(idx + 1); }, 7000); }
    function stop() { clearInterval(timer); timer = null; }
    if (!reduced) {
      start();
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop(); else if (!reel.classList.contains('paused')) start();
      });
    }
    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      var paused = reel.classList.toggle('paused');
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.querySelector('.sr-only').textContent = paused ? 'Play portrait animation' : 'Pause portrait animation';
      if (paused) stop(); else start();
    });
  }

  // Gentle reveal on scroll
  var items = document.querySelectorAll('.section-head, .episode, .more-coming, .mv-card, .values li, .stat, .steps li, .disclosure, .callout, .purpose, .lineup-card');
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
