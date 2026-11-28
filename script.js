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

  // "Talk with…" AI character chats. Nothing is stored: the conversation lives only in this page.
  var STARTERS = {
    douglass: ['How did you learn to read?', 'How did you escape in 1838?', 'What did you mean about the Fourth of July?'],
    mudd: ['What happened the night of the knock?', 'Did you know who your patient was?', 'What was life like at Fort Jefferson?'],
    hannibal: ['Why did you cross the Alps?', 'What happened at Cannae?', 'Why did you hate Rome?']
  };
  var GREETING = {
    douglass: 'Good day. I am Frederick Douglass — or rather, an interpretation of him, drawn from my own writings and the record of my life. What would you like to know?',
    mudd: 'Good evening. I am Dr. Samuel Mudd — an interpretation drawn from the record of my life and trial. Ask what you wish, and I will tell you what is known.',
    hannibal: 'I am Hannibal of Carthage — or an interpretation of him. Know that most of what is told of me comes from my enemies, the Romans. Ask, and I will answer.'
  };
  document.querySelectorAll('.talk').forEach(function (box) {
    var key = box.dataset.character, name = box.dataset.name;
    var toggle = box.querySelector('.talk-toggle');
    var panel = document.createElement('div');
    panel.className = 'talk-panel'; panel.hidden = true;
    var pid = 'talk-' + key; panel.id = pid; toggle.setAttribute('aria-controls', pid);
    panel.innerHTML =
      '<p class="talk-notice"><strong>For learning and fun.</strong> This is an AI interpretation of ' + name +
      ', not the real person. It speaks only from the historical record and knows nothing after its own lifetime. It can make mistakes, so check what you learn against real sources. Please don’t share personal information. Nothing you type is saved.</p>' +
      '<div class="talk-log" role="log" aria-live="polite"></div>' +
      '<div class="talk-starters"></div>' +
      '<form class="talk-form"><label class="sr-only" for="' + pid + '-in">Your question for ' + name + '</label>' +
      '<input id="' + pid + '-in" maxlength="500" autocomplete="off" placeholder="Ask ' + name + ' a question…">' +
      '<button class="btn btn-small" type="submit">Ask</button></form>';
    box.appendChild(panel);
    var log = panel.querySelector('.talk-log'), form = panel.querySelector('form');
    var input = form.querySelector('input'), send = form.querySelector('button'), starters = panel.querySelector('.talk-starters');
    var history = [];
    function add(role, text, cls) {
      var el = document.createElement('div');
      el.className = 'talk-msg ' + (role === 'user' ? 'from-you' : 'from-them') + (cls ? ' ' + cls : '');
      if (role !== 'user') { var who = document.createElement('span'); who.className = 'who'; who.textContent = name + ' (AI)'; el.appendChild(who); }
      el.appendChild(document.createTextNode(text));
      log.appendChild(el); log.scrollTo({ top: log.scrollHeight, behavior: 'smooth' }); return el;
    }
    add('assistant', GREETING[key]);
    (STARTERS[key] || []).forEach(function (q) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = q;
      b.addEventListener('click', function () { ask(q); });
      starters.appendChild(b);
    });
    function ask(q) {
      q = (q || '').trim(); if (!q || send.disabled) return;
      starters.hidden = true;
      add('user', q); history.push({ role: 'user', content: q });
      input.value = ''; send.disabled = true;
      var wait = add('assistant', '', 'thinking typing');
      fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ character: key, messages: history.slice(-16) }) })
        .then(function (r) {
          var type = r.headers.get('Content-Type') || '';
          if (type.indexOf('application/json') !== -1) {
            return r.json().then(function (d) {
              wait.remove();
              if (r.ok && d.reply) { add('assistant', d.reply); history.push({ role: 'assistant', content: d.reply }); }
              else { history.pop(); starters.hidden = false; add('assistant', d.error || 'Something went wrong. Please try again.', 'thinking'); }
            });
          }
          // Streamed reply: fill the bubble as words arrive.
          var reader = r.body.getReader(), dec = new TextDecoder(), text = '', bubble = null, node = null;
          function pump() {
            return reader.read().then(function (chunk) {
              if (chunk.done) {
                if (!bubble) { wait.remove(); history.pop(); add('assistant', 'Something went wrong. Please try again.', 'thinking'); }
                else history.push({ role: 'assistant', content: text });
                return;
              }
              text += dec.decode(chunk.value, { stream: true });
              if (!bubble) { wait.remove(); bubble = add('assistant', ''); node = bubble.lastChild; }
              node.nodeValue = text;
              log.scrollTop = log.scrollHeight;
              return pump();
            });
          }
          return pump();
        })
        .catch(function () { wait.remove(); history.pop(); add('assistant', 'Could not connect. Please try again.', 'thinking'); })
        .finally(function () { send.disabled = false; input.focus(); });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open)); panel.hidden = open;
      if (!open) input.focus();
    });
  });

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
