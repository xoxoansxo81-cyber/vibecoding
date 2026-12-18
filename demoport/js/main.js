/* ==========================================================
   demoport — main.js
   ========================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 토스트 ---------- */
  var toastEl = document.getElementById('toast');
  var toastTimer;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 2200);
  }

  /* ---------- 다크 / 라이트 모드 ---------- */
  var themeBtn = document.querySelector('.theme-toggle');
  var darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function currentTheme() {
    return root.dataset.theme || (darkQuery.matches ? 'dark' : 'light');
  }
  function updateThemeLabel() {
    themeBtn.setAttribute('aria-label', currentTheme() === 'dark' ? '라이트 모드 전환' : '다크 모드 전환');
  }
  themeBtn.addEventListener('click', function () {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) { /* 저장 불가 환경 무시 */ }
    updateThemeLabel();
  });
  updateThemeLabel();

  /* ---------- 모바일 메뉴 ---------- */
  var navToggle = document.querySelector('.nav-toggle');
  var navMenu = document.getElementById('nav-menu');

  function setMenu(open) {
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    navMenu.classList.toggle('is-open', open);
  }
  navToggle.addEventListener('click', function () {
    setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
  });
  navMenu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && navMenu.classList.contains('is-open')) {
      setMenu(false);
      navToggle.focus();
    }
  });

  /* ---------- 헤더 그림자 & 현재 섹션 표시 ---------- */
  var header = document.querySelector('.site-header');
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var navLinks = navMenu.querySelectorAll('a');
  if ('IntersectionObserver' in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          var match = link.getAttribute('href') === '#' + entry.target.id;
          link.classList.toggle('is-current', match);
          if (match) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) {
      sectionObserver.observe(s);
    });
  }

  /* ---------- 이메일 복사 ---------- */
  var copyBtn = document.getElementById('copy-email');
  copyBtn.addEventListener('click', function () {
    var email = document.getElementById('email-text').textContent.trim();

    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = email;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      showToast(ok ? '이메일 주소를 복사했어요' : '복사하지 못했어요. 직접 선택해 주세요');
    }

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(email)
        .then(function () { showToast('이메일 주소를 복사했어요'); })
        .catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  });

  /* ---------- 등장 애니메이션 ---------- */
  var revealObserver = null;
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
  }
  function reveal(el) {
    if (!revealObserver) return;
    el.classList.add('reveal');
    revealObserver.observe(el);
  }
  document.querySelectorAll('.section-title, .skill-card, .facts li, .email-box').forEach(reveal);

  /* ---------- 프로젝트 ---------- */
  var listEl = document.getElementById('project-list');
  var filterBtns = document.querySelectorAll('.filter');
  var projects = [];

  var thumbColors = {
    Python: 'linear-gradient(135deg, #3776ab, #22487a)',
    HTML5: 'linear-gradient(135deg, #e2582b, #b23a14)'
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function safeUrl(url) {
    // http(s) 링크와 상대 경로만 허용
    return /^(https?:\/\/|\.?\/|[\w-]+\/)/i.test(url || '') ? url : null;
  }

  function createCard(p) {
    var card = el('article', 'project-card');

    var thumb = el('div', 'project-thumb');
    if (p.image) {
      var img = document.createElement('img');
      img.src = p.image;
      img.alt = p.title + ' 스크린샷';
      img.loading = 'lazy';
      thumb.appendChild(img);
    } else {
      thumb.style.setProperty('--thumb', thumbColors[p.tags && p.tags[0]] || thumbColors.Python);
      thumb.textContent = p.icon || '</>';
      thumb.setAttribute('aria-hidden', 'true');
    }
    card.appendChild(thumb);

    var body = el('div', 'project-body');
    body.appendChild(el('h3', null, p.title));
    body.appendChild(el('p', null, p.description));

    var tags = el('ul', 'tags');
    (p.tags || []).forEach(function (t) { tags.appendChild(el('li', 'tag', t)); });
    body.appendChild(tags);

    var links = el('div', 'project-links');
    [['github', 'GitHub ↗'], ['demo', '데모 ↗']].forEach(function (pair) {
      var href = safeUrl(p[pair[0]]);
      if (!href) return;
      var a = el('a', null, pair[1]);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', p.title + ' ' + pair[1].replace(' ↗', ''));
      links.appendChild(a);
    });
    if (links.children.length) body.appendChild(links);

    card.appendChild(body);
    return card;
  }

  function render(filter) {
    var shown = projects.filter(function (p) {
      return filter === 'all' || (p.tags || []).indexOf(filter) !== -1;
    });
    listEl.replaceChildren();
    if (!shown.length) {
      listEl.appendChild(el('p', 'muted', '해당하는 프로젝트가 아직 없어요.'));
      return;
    }
    shown.forEach(function (p) {
      var card = createCard(p);
      listEl.appendChild(card);
      reveal(card);
    });
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      render(btn.dataset.filter);
    });
  });

  fetch('data/projects.json')
    .then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    })
    .then(function (data) {
      projects = Array.isArray(data) ? data : [];
      render('all');
    })
    .catch(function () {
      listEl.replaceChildren(el('p', 'muted',
        '프로젝트 목록을 불러오지 못했어요. 로컬에서 확인할 때는 demoport 폴더에서 "python -m http.server"로 실행해 주세요.'));
    });

  /* ---------- 연도 ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();
})();
