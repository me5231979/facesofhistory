// Faces of History: small progressive enhancements
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile navigation
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('open', !open);
    });
    var closeNav = function () {
      toggle.setAttribute('aria-expanded', 'false');
      nav.classList.remove('open');
    };
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') closeNav(); });
    // Escape closes the menu and goes back to its button; tabbing out of it closes it too
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
      closeNav(); toggle.focus();
    });
    nav.addEventListener('focusout', function (e) {
      if (e.relatedTarget && e.relatedTarget !== toggle && !nav.contains(e.relatedTarget)) closeNav();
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
      if (timer || calm) return;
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
      if (paused) stop(); else start();
    });
  }

  // "Talk with…" AI character chats. Nothing is stored: the conversation lives only in this page.
  var STARTERS = {
    douglass: ['How did you learn to read?', 'How did you escape in 1838?', 'What did you mean about the Fourth of July?'],
    mudd: ['What happened the night of the knock?', 'Did you know who your patient was?', 'What was life like at Fort Jefferson?'],
    hannibal: ['Why did you cross the Alps?', 'What happened at Cannae?', 'Why did you hate Rome?'],
    tubman: ['How did you escape in 1849?', 'How did you guide people north?', 'What happened at the Combahee River?']
  };
  var GREETING = {
    douglass: 'Good day. I am Frederick Douglass, or rather, an interpretation of him, drawn from my own writings and the record of my life. What would you like to know?',
    mudd: 'Good evening. I am Dr. Samuel Mudd, or an interpretation drawn from the record of my life and trial. Ask what you wish, and I will tell you what is known.',
    hannibal: 'I am Hannibal of Carthage, or an interpretation of him. Know that most of what is told of me comes from my enemies, the Romans. Ask, and I will answer.',
    tubman: 'I am Harriet Tubman, or an interpretation of her, drawn from what was written down of my life. I could not write it myself, so I will tell you plainly what is known. What would you ask?'
  };
  var KID = {
    mudd: { name: 'Dr. Mudd', full: 'Dr. Samuel A. Mudd',
      greeting: 'Hello there! I’m Dr. Mudd, a country doctor from Maryland. Well, I’m really an AI version of him, made from history books. What would you like to ask me?',
      starters: ['What was it like being a doctor long ago?', 'Who knocked on your door?', 'What was the fort on the island like?'] },
    hannibal: { name: 'Hannibal', full: 'Hannibal',
      greeting: 'Greetings! I’m Hannibal, a general from Carthage. Well, I’m really an AI version of him, made from history books. Want to hear how I took elephants over the mountains?',
      starters: ['How did elephants climb the Alps?', 'Where is Carthage?', 'What was it like being a general?'] },
    douglass: { name: 'Frederick Douglass', full: 'Frederick Douglass',
      greeting: 'Hello, friend! I’m Frederick Douglass. Well, I’m really an AI version of him, made from my own books and history. I love reading. What would you like to know?',
      starters: ['How did you learn to read?', 'How did you become free?', 'What was your newspaper about?'] },
    tubman: { name: 'Harriet Tubman', full: 'Harriet Tubman',
      greeting: 'Hello, child! I’m Harriet Tubman. Well, I’m really an AI version of her, made from history books. I helped many people find their way to freedom. What would you like to know?',
      starters: ['How did you escape to freedom?', 'What was the Underground Railroad?', 'Why did people call you Moses?'] }
  };

  // Shared chat engine. opts: {character, name, audience, greeting, starters, notice, placeholder, idBase}
  function buildChat(container, opts) {
    var pid = opts.idBase;
    container.innerHTML =
      '<p class="talk-notice">' + opts.notice + '</p>' +
      '<div class="talk-log" role="log" aria-live="off" tabindex="0" aria-label="Your chat with ' + opts.name + '"></div>' +
      '<p class="sr-only talk-say" role="status" aria-live="polite"></p>' +
      '<div class="talk-starters"></div>' +
      '<p class="talk-timer" hidden></p>' +
      '<button class="btn btn-small btn-ghost talk-extend" type="button" hidden>Add 1 more minute</button>' +
      '<p class="sr-only talk-alert" role="status" aria-live="polite"></p>' +
      (opts.bank ? '<form class="talk-form" hidden>' : '<form class="talk-form">') + '<label class="sr-only" for="' + pid + '-in">Your question for ' + opts.name + '</label>' +
      '<input id="' + pid + '-in" maxlength="' + (opts.audience === 'kids' ? 200 : 500) + '" autocomplete="off" placeholder="' + opts.placeholder + '">' +
      '<button class="btn btn-small" type="submit">Ask</button></form>';
    var log = container.querySelector('.talk-log'), form = container.querySelector('form');
    var input = form.querySelector('input'), send = form.querySelector('button'), starters = container.querySelector('.talk-starters');
    var history = [];
    var LIMIT = 150, started = 0, timerId = null, busy = false, expired = false, extensions = 0, warned = false;
    var timerEl = container.querySelector('.talk-timer');
    var extendBtn = container.querySelector('.talk-extend'), alertEl = container.querySelector('.talk-alert');
    // Answers arrive a piece at a time. Screen readers get each one once, whole, from here.
    var sayEl = container.querySelector('.talk-say');
    function say(text) { sayEl.textContent = opts.name + ': ' + text; }
    function inside() { var a = document.activeElement; return !a || a === document.body || container.contains(a); }
    function refocus() { var t = opts.bank ? starters.querySelector('button') : input; if (starters.hidden && opts.bank) t = log; if (t) t.focus(); }
    // WCAG 2.2.1: warn before the limit and let people extend it (up to 10 times).
    extendBtn.addEventListener('click', function () {
      if (expired || extensions >= 10) return;
      extensions++; LIMIT += 60; warned = false; extendBtn.hidden = true;
      alertEl.textContent = 'One more minute added.'; tick();
      refocus();
    });
    function fmt(sec) { var m = Math.floor(sec / 60), r = sec % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
    function tick() {
      var left = Math.max(0, LIMIT - Math.floor((Date.now() - started) / 1000));
      timerEl.textContent = left > 0 ? fmt(left) + ' left in this chat' : 'Time is up';
      timerEl.classList.toggle('low', left <= 30);
      if (left <= 30 && left > 0 && !warned) {
        warned = true;
        if (extensions < 10) { extendBtn.hidden = false; alertEl.textContent = 'About 30 seconds left in this chat. Choose Add 1 more minute if you need more time.'; }
        else alertEl.textContent = 'About 30 seconds left in this chat.';
      }
      if (left <= 0) { clearInterval(timerId); expired = true; if (!busy) finish(); }
    }
    function finish() {
      var here = container.contains(document.activeElement);
      input.disabled = true; send.disabled = true; starters.hidden = true; extendBtn.hidden = true;
      alertEl.textContent = '';
      input.placeholder = 'This chat has ended';
      add('assistant', opts.endText || 'Our time is up. Thank you for talking with me!', 'thinking');
      // One message, said once: moving into the chat reads its name, and this line reads the rest.
      sayEl.textContent = 'This chat has ended. ' + opts.name + ': ' + (opts.endText || 'Our time is up. Thank you for talking with me!');
      if (here) log.focus();
    }
    function startTimer() {
      if (started) return;
      started = Date.now(); timerEl.hidden = false; tick(); timerId = setInterval(tick, 1000);
    }
    function add(role, text, cls) {
      var el = document.createElement('div');
      el.className = 'talk-msg ' + (role === 'user' ? 'from-you' : 'from-them') + (cls ? ' ' + cls : '');
      if (role !== 'user') { var who = document.createElement('span'); who.className = 'who'; if (opts.avatar) { var av = document.createElement('img'); av.src = opts.avatar; av.alt = ''; av.className = 'who-face'; who.appendChild(av); } who.appendChild(document.createTextNode(opts.name + ' (AI)')); el.appendChild(who); }
      el.appendChild(document.createTextNode(text));
      log.appendChild(el); log.scrollTo({ top: log.scrollHeight, behavior: calm ? 'auto' : 'smooth' }); return el;
    }
    add('assistant', opts.greeting);
    var asked = {}; // Kid Cuts questions that got an answer
    function renderStarters() {
      starters.innerHTML = '';
      var list = opts.bank ? opts.bank.filter(function (q) { return !asked[q.id]; }).slice(0, 3) : (opts.starters || []).map(function (t) { return { text: t }; });
      if (opts.bank && !list.length) { var done = document.createElement('p'); done.className = 'talk-done'; done.textContent = 'You asked all of my questions. Great job!'; starters.appendChild(done); }
      list.forEach(function (q) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = q.text;
        b.addEventListener('click', function () { ask(q.text, q.id); });
        starters.appendChild(b);
      });
    }
    renderStarters();
    function ask(q, qid) {
      q = (q || '').trim(); if (!q || send.disabled || expired || busy) return;
      if (opts.bank && qid === undefined) return;
      startTimer(); busy = true;
      starters.hidden = true;
      add('user', q); history.push({ role: 'user', content: q });
      input.value = ''; send.disabled = true;
      var wait = add('assistant', '', 'thinking typing');
      var typing = document.createElement('span'); typing.className = 'sr-only'; typing.textContent = 'is typing'; wait.appendChild(typing);
      function fail(text) { add('assistant', text, 'thinking'); say(text); }
      fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(opts.bank ? { character: opts.character, audience: 'kids', question: qid } : { character: opts.character, audience: opts.audience, messages: history.slice(-16) }) })
        .then(function (r) {
          var type = r.headers.get('Content-Type') || '';
          if (type.indexOf('application/json') !== -1) {
            return r.json().then(function (d) {
              wait.remove();
              if (r.ok && d.reply) { add('assistant', d.reply); say(d.reply); history.push({ role: 'assistant', content: d.reply }); asked[qid] = true; }
              else { history.pop(); starters.hidden = false; fail(d.error || 'Something went wrong. Please try again.'); }
            });
          }
          // Anything else that isn't a good plain-text answer is an error page, never speech.
          if (!r.ok || type.indexOf('text/plain') !== 0) {
            wait.remove(); history.pop(); starters.hidden = false; fail('Something went wrong. Please try again.'); return;
          }
          var reader = r.body.getReader(), dec = new TextDecoder(), text = '', bubble = null, node = null;
          function pump() {
            return reader.read().then(function (chunk) {
              if (chunk.done) {
                if (!bubble) { wait.remove(); history.pop(); fail('Something went wrong. Please try again.'); }
                else { say(text); history.push({ role: 'assistant', content: text }); asked[qid] = true; }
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
        .catch(function () { wait.remove(); history.pop(); fail('Could not connect. Please try again.'); })
        .finally(function () { busy = false; if (expired) { finish(); return; } send.disabled = false;
          var here = inside(); // don't pull someone back who has moved on
          if (opts.bank) { renderStarters(); starters.hidden = false; }
          if (here) { if (opts.bank && !starters.querySelector('button')) log.focus(); else refocus(); } });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
    return { focus: function () { var t = opts.bank ? starters.querySelector('button') : input; if (t) t.focus(); } };
  }

  // Grown-up chats under each episode
  document.querySelectorAll('.talk').forEach(function (box) {
    var key = box.dataset.character, name = box.dataset.name;
    var toggle = box.querySelector('.talk-toggle');
    var panel = document.createElement('div');
    panel.className = 'talk-panel'; panel.hidden = true;
    var pid = 'talk-' + key; panel.id = pid; toggle.setAttribute('aria-controls', pid);
    box.appendChild(panel);
    var gate = document.createElement('div'); gate.className = 'age-gate'; panel.appendChild(gate);
    var chatArea = document.createElement('div'); panel.appendChild(chatArea);
    var chat = buildChat(chatArea, { character: key, name: name, audience: 'general', idBase: pid, avatar: box.dataset.avatar,
      greeting: GREETING[key], starters: STARTERS[key], placeholder: 'Ask ' + name + ' a question…',
      endText: 'Our time together has ended. Thank you for your questions. To keep learning, watch the episode or explore the sources.',
      notice: '<strong>For learning and fun.</strong> This is an AI interpretation of ' + name +
        ', not the real person. It speaks only from the historical record and knows nothing after its own lifetime. It can make mistakes, so check what you learn against real sources. Please don’t share personal information. We don\u2019t save your chats; your questions are sent to our AI provider only to create replies. <a href="/terms">Terms of Use</a> \u00b7 <a href="/privacy">Privacy</a>' });
    // Neutral age question (COPPA, mixed-audience site). The answer stays on this device.
    function showGate() {
      var status = getAge();
      chatArea.hidden = status !== 'adult'; gate.hidden = status === 'adult';
      if (status === 'adult') return chat.focus();
      if (status === 'child') {
        gate.innerHTML = '<p class="age-msg" id="' + pid + '-msg">This chat is for older students and grown-ups. You can still talk with ' + name + ' in our Kid Cuts version, made just for young learners!</p>' +
          '<button class="btn btn-small" type="button" aria-describedby="' + pid + '-msg">Go to Kid Cuts</button>';
        gate.querySelector('button').addEventListener('click', function () {
          var pick = document.querySelector('.kidtalk-pick[data-character="' + key + '"]');
          var kc = document.getElementById('kid-cuts');
          if (!kc) { location.href = '/kid-cuts#talk=' + key; return; }
          kc.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
          if (pick) setTimeout(function () { pick.click(); }, 400);
        });
        return gate.querySelector('button').focus();
      }
      var y = new Date().getFullYear(), opts = '<option value="">Select a year</option>';
      for (var i = y; i >= y - 100; i--) opts += '<option value="' + i + '">' + i + '</option>';
      gate.innerHTML = '<form class="age-form"><label for="' + pid + '-age">Before you start, what year were you born?</label>' +
        '<div class="age-row"><select id="' + pid + '-age" required>' + opts + '</select>' +
        '<button class="btn btn-small" type="submit">Continue</button></div>' +
        '<p class="age-note">Your answer stays on this device and is never sent to us.</p></form>';
      var f = gate.querySelector('form');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = parseInt(f.querySelector('select').value, 10); if (!v) return;
        setAge(new Date().getFullYear() - v >= 14 ? 'adult' : 'child');
        showGate();
      });
      f.querySelector('select').focus();
    }
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open)); panel.hidden = open;
      if (!open) showGate();
    });
  });
  function getAge() { try { return sessionStorage.getItem('fohAge') || window.__fohAge || null; } catch (e) { return window.__fohAge || null; } }
  function setAge(v) { window.__fohAge = v; try { sessionStorage.setItem('fohAge', v); } catch (e) {} }

  // Kid Cuts chat: pick a face, then talk
  document.querySelectorAll('.kidtalk').forEach(function (box) {
    var area = box.querySelector('.kidtalk-chat'), picks = box.querySelectorAll('.kidtalk-pick');
    var news = document.createElement('p'); news.className = 'sr-only'; news.setAttribute('role', 'status'); box.appendChild(news);
    function open(key) {
      var k = KID[key];
      picks.forEach(function (p) { p.setAttribute('aria-pressed', String(p.dataset.character === key)); });
      area.hidden = false; news.textContent = '';
      area.innerHTML = '<p class="talk-notice">Loading questions…</p>';
      fetch('/api/chat?kids=' + key).then(function (r) { if (!r.ok) throw new Error('questions'); return r.json(); }).then(function (d) {
      buildChat(area, { bank: d.questions || [], character: key, name: k.name, audience: 'kids', idBase: 'kidtalk-' + key, avatar: 'assets/img/kid-avatar-' + key + '.jpg',
        greeting: k.greeting, starters: k.starters, placeholder: 'Ask ' + k.name + ' something…',
        endText: 'That\u2019s all the time we have today! Thanks for your great questions. You can watch my Kid Cut to learn even more.',
        notice: '<strong>Just for fun and learning!</strong> This is a computer (AI) pretending to be ' + k.full +
          ' using history books. It is not the real person, and it can make mistakes. Kids choose from ready-made questions, so nothing you type is collected. Grown-ups: we don\u2019t save chats. <a href="/terms">Terms of Use</a> \u00b7 <a href="/privacy">Privacy</a>' }).focus();
      }).catch(function () { area.innerHTML = '<p class="talk-notice">Sorry, the questions could not load. Please try again.</p>'; news.textContent = 'Sorry, the questions could not load. Please try again.'; });
    }
    picks.forEach(function (p) { p.addEventListener('click', function () { open(p.dataset.character); }); });
    var m = /^#talk=(\w+)$/.exec(location.hash);
    if (m && KID[m[1]]) { box.scrollIntoView(); open(m[1]); }
  });

  // Gentle reveal on scroll
  var items = document.querySelectorAll('.section-head, .episode, .more-coming, .mv-card, .values li, .stat, .steps li, .disclosure, .callout, .purpose, .lineup-card, .kc-steps li, .kc-compare, .kc-note');
  if ('IntersectionObserver' in window && !calm) {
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
