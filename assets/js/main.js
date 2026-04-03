/* ============================================================
   IDAM Learning Hub — main.js
   Shared functionality across all pages
   ============================================================ */

'use strict';

/* ---- Scroll-to-top button ---- */
(function () {
  const btn = document.getElementById('scrollTop');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 300);
  });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();

/* ---- Active nav link ---- */
(function () {
  const links = document.querySelectorAll('.navbar-links a');
  const current = location.pathname.split('/').pop();
  links.forEach(link => {
    const href = link.getAttribute('href').split('/').pop();
    if (href === current) link.classList.add('active');
  });
})();

/* ============================================================
   Break Timer
   Usage: <div class="break-timer" id="breakTimer" data-seconds="180"></div>
   Start with: IDAM.startBreak('breakTimer', callback)
   ============================================================ */
window.IDAM = window.IDAM || {};

IDAM.startBreak = function (elementId, onComplete) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const totalSeconds = parseInt(el.dataset.seconds, 10) || 180;
  let remaining = totalSeconds;

  el.innerHTML = `
    <h3>☕ Time for a Break!</h3>
    <div class="countdown" id="${elementId}_cd">${fmt(remaining)}</div>
    <div class="progress-bar-wrap" style="max-width:320px;margin:12px auto">
      <div class="progress-bar" id="${elementId}_pb" style="width:100%"></div>
    </div>
    <p>Step away, stretch, and come back refreshed.</p>
    <button id="${elementId}_skip" style="margin-top:8px;padding:4px 14px;background:transparent;
      border:1px solid var(--border);border-radius:6px;cursor:pointer;font-size:.85rem;">
      Skip break →
    </button>
  `;
  el.classList.add('active');

  const cdEl   = document.getElementById(`${elementId}_cd`);
  const pbEl   = document.getElementById(`${elementId}_pb`);
  const skipEl = document.getElementById(`${elementId}_skip`);

  function finish() {
    clearInterval(tick);
    el.innerHTML = '<h3>✅ Break over — let\'s continue!</h3>';
    setTimeout(() => {
      el.classList.remove('active');
      if (typeof onComplete === 'function') onComplete();
    }, 1000);
  }

  if (skipEl) skipEl.addEventListener('click', finish);

  const tick = setInterval(() => {
    remaining--;
    if (cdEl) cdEl.textContent = fmt(remaining);
    if (pbEl)  pbEl.style.width = Math.round((remaining / totalSeconds) * 100) + '%';
    if (remaining <= 0) finish();
  }, 1000);

  function fmt(s) {
    const m = String(Math.floor(s / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${m}:${sec}`;
  }
};

/* ============================================================
   Quiz Engine
   Usage:
     <div class="quiz" data-quiz="myQuiz"></div>
     IDAM.renderQuiz('myQuiz', quizData);

   quizData = [
     { q: "Question text",
       options: ["A", "B", "C", "D"],
       answer: 1,          // 0-based index
       explanation: "..." }
   ]
   ============================================================ */
IDAM.renderQuiz = function (containerId, data) {
  const container = document.getElementById(containerId);
  if (!container) return;

  let score = 0;
  let answered = 0;
  const total = data.length;

  container.innerHTML = data.map((q, qi) => `
    <div class="card" style="margin-bottom:20px" id="q_${qi}">
      <p style="font-weight:700;margin-bottom:14px">
        <span style="color:var(--brand-primary)">Q${qi + 1}.</span> ${q.q}
      </p>
      ${q.options.map((opt, oi) => `
        <div class="quiz-option" data-qi="${qi}" data-oi="${oi}">
          <span style="background:var(--brand-primary);color:#fff;border-radius:50%;
            width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;
            font-size:.75rem;font-weight:700;flex-shrink:0">${'ABCD'[oi]}</span>
          ${opt}
        </div>
      `).join('')}
      <div class="quiz-feedback" id="qf_${qi}"></div>
    </div>
  `).join('') + `
    <div id="quizScore_${containerId}" style="display:none"
         class="alert alert-success">
      <span class="alert-icon">🎉</span>
      <div></div>
    </div>
  `;

  container.querySelectorAll('.quiz-option').forEach(opt => {
    opt.addEventListener('click', function () {
      const qi = parseInt(this.dataset.qi, 10);
      const oi = parseInt(this.dataset.oi, 10);
      const q  = data[qi];

      /* prevent re-answering */
      const block = container.querySelector(`#q_${qi}`);
      if (block.dataset.answered) return;
      block.dataset.answered = '1';
      answered++;

      const isCorrect = oi === q.answer;
      if (isCorrect) score++;

      /* highlight options */
      block.querySelectorAll('.quiz-option').forEach((o, idx) => {
        if (idx === q.answer)  o.classList.add('correct');
        if (idx === oi && !isCorrect) o.classList.add('wrong');
        o.style.pointerEvents = 'none';
      });

      /* show feedback */
      const fb = document.getElementById(`qf_${qi}`);
      fb.style.display = 'block';
      fb.className = `quiz-feedback alert ${isCorrect ? 'alert-success' : 'alert-warn'}`;
      fb.innerHTML = `<span class="alert-icon">${isCorrect ? '✅' : '💡'}</span>
        <div><strong>${isCorrect ? 'Correct!' : 'Not quite.'}</strong> ${q.explanation}</div>`;

      /* show final score */
      if (answered === total) {
        const scoreEl = document.getElementById(`quizScore_${containerId}`);
        scoreEl.style.display = 'flex';
        scoreEl.querySelector('div').innerHTML =
          `<strong>Quiz complete!</strong> You scored ${score} / ${total}
           (${Math.round(score/total*100)}%).
           ${score === total ? '🌟 Perfect score!' : score >= total * 0.7 ? 'Great work!' : 'Review the explanations and try again.'}`;
        IDAM.saveProgress(containerId, Math.round(score / total * 100));
      }
    });
  });
};

/* ============================================================
   Progress Tracker (localStorage)
   ============================================================ */
IDAM.saveProgress = function (key, value) {
  try {
    const data = JSON.parse(localStorage.getItem('idam_progress') || '{}');
    data[key] = { value, ts: Date.now() };
    localStorage.setItem('idam_progress', JSON.stringify(data));
    IDAM.updateProgressUI();
  } catch (e) { /* storage unavailable */ }
};

IDAM.getProgress = function (key) {
  try {
    const data = JSON.parse(localStorage.getItem('idam_progress') || '{}');
    return data[key] ? data[key].value : 0;
  } catch (e) { return 0; }
};

IDAM.updateProgressUI = function () {
  const el = document.getElementById('globalProgress');
  if (!el) return;
  try {
    const data  = JSON.parse(localStorage.getItem('idam_progress') || '{}');
    const steps = ['step1','step2','step3','step4','step5','step6','step7','step8','step9','step10'];
    const done  = steps.filter(s => (data[s] || {}).value >= 70).length;
    const pct   = Math.round((done / steps.length) * 100);
    el.querySelector('.progress-bar').style.width = pct + '%';
    const label = el.querySelector('.progress-label');
    if (label) label.textContent = `${done} / ${steps.length} steps completed (${pct}%)`;
  } catch (e) {}
};

/* Mark step as visited */
(function () {
  const meta = document.querySelector('meta[name="step-id"]');
  if (meta) {
    const sid = meta.content;
    const current = IDAM.getProgress(sid);
    if (current < 10) IDAM.saveProgress(sid, Math.max(current, 10)); /* at least "visited" */
  }
})();

/* ---- Smooth anchor scroll offset (for sticky nav) ---- */
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const offset = 72; /* navbar height */
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: 'smooth' });
  });
});

/* ---- Code copy buttons ---- */
document.querySelectorAll('.code-block').forEach(block => {
  const btn = document.createElement('button');
  btn.textContent = 'Copy';
  btn.style.cssText = 'position:absolute;top:10px;right:10px;padding:4px 10px;'
    + 'background:#0071ce;color:#fff;border:none;border-radius:5px;font-size:.75rem;'
    + 'cursor:pointer;opacity:.8';
  btn.addEventListener('click', () => {
    navigator.clipboard.writeText(block.textContent.replace('Copy', '').trim())
      .then(() => { btn.textContent = 'Copied!'; setTimeout(() => btn.textContent = 'Copy', 1500); });
  });
  block.style.position = 'relative';
  block.appendChild(btn);
});

/* ============================================================
   Dark Mode Toggle
   ============================================================ */
(function () {
  const btn = document.createElement('button');
  btn.id = 'darkToggle';
  btn.title = 'Toggle dark mode';
  const saved = localStorage.getItem('idam_dark');
  if (saved === '1') { document.body.classList.add('dark-mode'); btn.textContent = '☀️'; }
  else { btn.textContent = '🌙'; }
  document.body.appendChild(btn);
  btn.addEventListener('click', () => {
    const dark = document.body.classList.toggle('dark-mode');
    btn.textContent = dark ? '☀️' : '🌙';
    localStorage.setItem('idam_dark', dark ? '1' : '0');
  });
})();

/* ============================================================
   Search (Ctrl+K or Cmd+K)
   ============================================================ */
(function () {
  const pages = [
    { title: 'Step 1 — Architecture & Platform Overview', url: '/steps/step1.html',
      keywords: 'architecture dbqueue job server app server components ports sql overview' },
    { title: 'Step 2 — Installation & Environment Setup', url: '/steps/step2.html',
      keywords: 'install setup sql server job server app server requirements windows iis token' },
    { title: 'Step 3 — Data Model & Schema Browser', url: '/steps/step3.html',
      keywords: 'data model schema person adsaccount uid uns tables columns relationships' },
    { title: 'Step 4 — Identity Lifecycle (JML)', url: '/steps/step4.html',
      keywords: 'joiner mover leaver jml entrydate exitdate birthright access lifecycle department' },
    { title: 'Step 5 — Synchronisation Editor', url: '/steps/step5.html',
      keywords: 'sync synchronisation editor connector ad azure sap delta full mapping provisioning' },
    { title: 'Step 6 — Designer & Process Orchestration', url: '/steps/step6.html',
      keywords: 'designer process chain script vbnet vb.net event step orchestration compile deploy' },
    { title: 'Step 7 — Role Model', url: '/steps/step7.html',
      keywords: 'role business application system dynamic static membership entitlement inheritance' },
    { title: 'Step 8 — IT Shop', url: '/steps/step8.html',
      keywords: 'it shop request approval service item shelf basket workflow fulfillment pwo' },
    { title: 'Step 9 — Attestation & Compliance', url: '/steps/step9.html',
      keywords: 'attestation access certification sod segregation of duties risk campaign review deny' },
    { title: 'Step 10 — Troubleshooting & Scripting', url: '/steps/step10.html',
      keywords: 'troubleshoot error fix log dbqueue state vbnet script null performance cert' },
    { title: 'Resources', url: '/resources/resources.html',
      keywords: 'resources docs youtube learning community github schema browser virtual lab' },
    { title: 'Labs', url: '/labs/labs.html',
      keywords: 'lab hands on ad sync person provision it shop business role attestation vbnet' },
    { title: 'OI-CPI Certification Guide', url: '/resources/certification.html',
      keywords: 'certification oicpi exam pearson vue cost study plan tips blueprint' },
    { title: 'Glossary', url: '/resources/glossary.html',
      keywords: 'glossary terms definitions a-z UID DBQueue Person ADSAccount JML SoD' },
    { title: 'Mock Exam (60 Questions)', url: '/resources/mock-exam.html',
      keywords: 'mock exam practice questions oicpi timed score architecture data model sync' },
    { title: 'Cheat Sheet', url: '/resources/cheatsheet.html',
      keywords: 'cheat sheet quick reference tables vbnet api sql log paths printable' },
    { title: 'FAQ', url: '/resources/faq.html',
      keywords: 'faq frequently asked questions troubleshoot common issues sync provision role' },
    { title: 'Completion Certificate', url: '/resources/certificate.html',
      keywords: 'certificate completion achievement award done progress' },
    { title: 'AD Connector Deep-Dive', url: '/connectors/ad-connector.html',
      keywords: 'active directory connector ad sync ldap samaccountname dn ou group membership' },
    { title: 'Azure AD Connector Deep-Dive', url: '/connectors/aad-connector.html',
      keywords: 'azure ad aad connector microsoft graph api oauth scim cloud hybrid' },
    { title: 'SAP Connector Deep-Dive', url: '/connectors/sap-connector.html',
      keywords: 'sap connector r3 bapi rfc role profile su01 grc sod hcm' },
  ];

  /* Build overlay HTML once */
  const overlay = document.createElement('div');
  overlay.id = 'searchOverlay';
  overlay.innerHTML = `
    <div id="searchBox">
      <input id="searchInput" type="text" placeholder="Search topics, steps, terms… (Esc to close)" autocomplete="off"/>
      <div id="searchResults"></div>
      <div id="searchHint">Press <kbd>Ctrl+K</kbd> to open · <kbd>Esc</kbd> to close</div>
    </div>`;
  document.body.appendChild(overlay);

  const input   = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');

  function open()  { overlay.classList.add('open'); input.focus(); input.value = ''; results.innerHTML = ''; }
  function close() { overlay.classList.remove('open'); }

  /* Keyboard shortcut */
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); open(); }
    if (e.key === 'Escape') close();
  });
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });

  /* Search button in navbar (added below) */
  window._openSearch = open;

  /* Live search with keyboard navigation */
  let selectedIndex = -1;

  function getItems() { return results.querySelectorAll('.search-result-item'); }

  function highlight(idx) {
    const items = getItems();
    items.forEach((el, i) => el.classList.toggle('search-result-selected', i === idx));
    if (items[idx]) items[idx].scrollIntoView({ block: 'nearest' });
  }

  input.addEventListener('keydown', e => {
    const items = getItems();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
      highlight(selectedIndex);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, 0);
      highlight(selectedIndex);
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      items[selectedIndex].click();
    }
  });

  input.addEventListener('input', () => {
    selectedIndex = -1;
    const q = input.value.trim().toLowerCase();
    if (!q) { results.innerHTML = ''; return; }
    const hits = pages.filter(p =>
      p.title.toLowerCase().includes(q) || p.keywords.toLowerCase().includes(q)
    );
    if (!hits.length) {
      results.innerHTML = '<div class="search-result-item"><strong>No results found.</strong></div>';
      return;
    }
    results.innerHTML = hits.slice(0, 8).map(p => {
      // Highlight matched term in title
      const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
      const titleHL = p.title.replace(re, '<mark style="background:var(--brand-accent,#ffe066);border-radius:2px">$1</mark>');
      return `<div class="search-result-item" onclick="location.href='${p.url}'" tabindex="0">
        <strong>${titleHL}</strong>
        <span>${p.url}</span>
      </div>`;
    }).join('');
  });
})();

/* ---- Mobile hamburger menu ---- */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.navbar .container');
    if (!nav) return;
    const links = nav.querySelector('.navbar-links');
    if (!links) return;

    const burger = document.createElement('button');
    burger.className = 'navbar-burger';
    burger.setAttribute('aria-label', 'Toggle navigation menu');
    burger.setAttribute('aria-expanded', 'false');
    burger.innerHTML = '<span></span><span></span><span></span>';
    nav.insertBefore(burger, links);

    burger.addEventListener('click', () => {
      const open = links.classList.toggle('nav-open');
      burger.classList.toggle('is-active', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // Close menu when a link is clicked
    links.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        links.classList.remove('nav-open');
        burger.classList.remove('is-active');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  });
})();

/* ---- Add Search button to navbar ---- */
(function () {
  document.addEventListener('DOMContentLoaded', () => {
    const links = document.querySelector('.navbar-links');
    if (!links) return;
    const btn = document.createElement('button');
    btn.textContent = '🔍 Search';
    btn.style.cssText = 'background:rgba(255,255,255,0.15);color:#fff;border:1px solid rgba(255,255,255,0.3);'
      + 'border-radius:6px;padding:5px 12px;font-size:.85rem;cursor:pointer;';
    btn.addEventListener('click', () => window._openSearch && window._openSearch());
    links.appendChild(btn);
  });
})();

/* ---- Init ---- */
document.addEventListener('DOMContentLoaded', () => {
  IDAM.updateProgressUI();
});
