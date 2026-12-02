/*
 * Demo mode for Kilo (index.html?demo=1): for presentations.
 *
 *  - Signs in on its own: as an Admin on the tracker dashboard, or (Checklist app
 *    button, &view=checklist) as a moderator in the session checklist.
 *  - Every Power Automate call is answered here with made-up sample data
 *    (fictional moderators and participants), so nothing is read from or
 *    written to SharePoint/Excel.
 *  - localStorage is kept in memory for this tab, so the demo never touches
 *    the real app's saved settings on the same site.
 *
 * Must load before the app's own script. Without ?demo=1 it does nothing.
 */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search).get('demo');
  var KEY = 'kilo-demo';
  try {
    if (q === '1') sessionStorage.setItem(KEY, '1');
    if (q === '0') sessionStorage.removeItem(KEY);
  } catch (e) {}
  var on = q === '1';
  try { on = on || sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  if (!on) return;
  window.KILO_DEMO = true;

  /* ---------- In-memory localStorage (never the real app's) ---------- */
  function MemStorage() { this._m = new Map(); }
  MemStorage.prototype = {
    get length() { return this._m.size; },
    key: function (i) { return Array.from(this._m.keys())[i] || null; },
    getItem: function (k) { return this._m.has(String(k)) ? this._m.get(String(k)) : null; },
    setItem: function (k, v) { this._m.set(String(k), String(v)); },
    removeItem: function (k) { this._m.delete(String(k)); },
    clear: function () { this._m.clear(); },
  };
  try { Object.defineProperty(window, 'localStorage', { value: new MemStorage(), configurable: true }); } catch (e) {}

  /* ---------- Two views: the Admin app and the Checklist app (moderators) ---------- */
  function currentView() {
    var v = new URLSearchParams(location.search).get('view');
    try {
      if (v === 'checklist' || v === 'admin') sessionStorage.setItem(KEY + '-view', v);
      return sessionStorage.getItem(KEY + '-view') || 'admin';
    } catch (e) { return v === 'checklist' ? 'checklist' : 'admin'; }
  }
  var VIEW = currentView();
  function addSwitcher() {
    if (document.getElementById('demoViewSwitch')) return;
    var bar = document.createElement('div');
    bar.id = 'demoViewSwitch';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Demo view');
    bar.innerHTML =
      '<span class="dvs-tag">Demo</span>' +
      '<button type="button" data-v="admin">Admin app</button>' +
      '<button type="button" data-v="checklist">Checklist app</button>';
    var css = document.createElement('style');
    css.textContent =
      '#demoViewSwitch{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:4px;' +
      'padding:4px;border-radius:999px;background:rgba(20,21,24,.88);box-shadow:0 0 0 1px rgba(255,255,255,.12),0 10px 30px -8px rgba(0,0,0,.6);' +
      '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);font:600 13px/1 -apple-system,BlinkMacSystemFont,Inter,system-ui,sans-serif}' +
      '#demoViewSwitch .dvs-tag{padding:0 8px 0 10px;color:#E6C35C;letter-spacing:.12em;text-transform:uppercase;font-size:10px}' +
      '#demoViewSwitch button{all:unset;cursor:pointer;padding:8px 14px;border-radius:999px;color:#C9CCD1;transition:background-color .15s ease,color .15s ease}' +
      '#demoViewSwitch button[aria-pressed="true"]{background:#F2F2F2;color:#1E1F22}' +
      '#demoViewSwitch button:not([aria-pressed="true"]):hover{background:rgba(255,255,255,.1);color:#fff}' +
      '#demoViewSwitch button:focus-visible{outline:2px solid #E6C35C;outline-offset:2px}' +
      '@media (prefers-reduced-motion: reduce){#demoViewSwitch button{transition:none}}';
    document.head.appendChild(css);
    bar.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.v === VIEW));
      b.addEventListener('click', function () {
        if (b.dataset.v === VIEW) return;
        // Sign out of the old view: drop the app's per-tab session, keep only the demo flags.
        try {
          Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf(KEY) !== 0) sessionStorage.removeItem(k); });
          sessionStorage.setItem(KEY + '-view', b.dataset.v);
        } catch (e) {}
        var u = new URL(location.href);
        u.searchParams.set('demo', '1');
        u.searchParams.set('view', b.dataset.v);
        u.hash = '';
        location.replace(u.toString());
      });
    });
    document.body.appendChild(bar);
  }

  /* ---------- Sample data ---------- */
  var seed = 7041;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  var MODS = [['K-101', 'Avery Collins', 'Redmond'], ['K-102', 'Jordan Hayes', 'Redmond'], ['K-103', 'Riley Morgan', 'Bellevue'],
              ['K-104', 'Casey Bennett', 'Bellevue'], ['K-105', 'Taylor Price', 'Seattle'], ['K-106', 'Quinn Foster', 'Seattle']];
  var FIRST = ['Alex', 'Sam', 'Chris', 'Pat', 'Robin', 'Jesse', 'Kim', 'Lee', 'Dana', 'Terry', 'Blake', 'Devon', 'Elliot', 'Ari', 'Shawn'];
  var LAST = ['Smith', 'Garcia', 'Nguyen', 'Patel', 'Lopez', 'Clark', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Green', 'Baker', 'Hill'];

  function dashRows() {
    var tasks = (typeof TASKS !== 'undefined' ? TASKS : []).filter(function (t) { return t.id > 0; }); // app global
    var rows = [];
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var pid = 3100;
    for (var day = -63; day <= 0; day++) {
      var d = new Date(today.getTime() + day * 864e5);
      if (d.getDay() === 0) continue;
      var perDay = d.getDay() === 6 ? 4 : 6 + Math.floor(rnd() * 4);
      for (var k = 0; k < perDay; k++) {
        var mod = MODS[Math.floor(rnd() * MODS.length)];
        var name = FIRST[Math.floor(rnd() * FIRST.length)] + ' ' + LAST[Math.floor(rnd() * LAST.length)];
        var id = 'KP-' + (pid++);
        // Most participants finish every task; today's last few are still in progress.
        var doneCount = day === 0 && k === perDay - 1 ? Math.floor(tasks.length * 0.6) : rnd() < 0.85 ? tasks.length : tasks.length - 1 - Math.floor(rnd() * 3);
        tasks.forEach(function (t, i) {
          var done = i < doneCount;
          var at = new Date(d.getTime() + (10 * 60 + i * 7) * 6e4);
          rows.push({
            taskId: t.id, taskTitle: t.title, category: t.cat,
            distance: t.distance, duration: t.duration, luxReading: t.lux,
            status: done ? 'Complete' : 'In Progress',
            stepsDone: done ? (t.steps || []).length : 0, stepsTotal: (t.steps || []).length,
            participantId: id, participantName: name, moderator: mod[1], modId: mod[0],
            sessionDate: ymd(d), deviceId: 'DEV-' + (10 + (pid % 6)),
            completedAt: done ? at.toLocaleString('en-US') : '', submittedAt: done ? at.toISOString() : '',
            notes: '', location: mod[2],
          });
        });
      }
    }
    return rows;
  }

  // Equipment sets the moderator picks from at sign-in.
  function inventoryRows() {
    var rows = [];
    ['Set A', 'Set B', 'Set C'].forEach(function (set, i) {
      ['Device', 'Tripod', 'Lux meter', 'Measuring tape'].forEach(function (item, j) {
        rows.push({ SetId: 'KILO-SET-' + (i + 1), Set: set, 'Item Type': item, SerialNumber: 'SN-' + (4100 + i * 10 + j), Location: i === 2 ? 'Bellevue' : 'Redmond' });
      });
    });
    return rows;
  }

  /* ---------- Answer Power Automate locally ---------- */
  function json(body) { return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
  function answer(url, init) {
    var body = {};
    try { body = JSON.parse((init && init.body) || '{}'); } catch (e) {}
    if (body.loginId) {
      return VIEW === 'checklist'
        ? json({ found: true, loginId: body.loginId, modId: 'K-101', modName: 'Avery Collins', odName: 'Avery Collins', role: 'Moderator', location: 'Redmond' })
        : json({ found: true, loginId: body.loginId, modId: 'K-ADMIN', modName: 'Demo Admin', role: 'Admin', location: 'Redmond' });
    }
    if (/1c8b2684a1ce41da9428dcce00d5bc0f/i.test(url)) return json({ value: dashRows() }); // Dashboard read
    if (/b2275fce01e94b80a78a6623662d34e5/i.test(url)) return json({ value: inventoryRows() }); // Inventory / devices read
    return json({ value: [], ok: true });
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = String((input && input.url) || input || '');
    if (/powerplatform\.com|powerautomate|logic\.azure\.com/i.test(url)) {
      return new Promise(function (res) { setTimeout(function () { res(answer(url, init)); }, 200); });
    }
    return realFetch(input, init);
  };
  if (navigator.sendBeacon) {
    var realBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url, data) { return /powerplatform\.com/i.test(String(url)) ? true : realBeacon(url, data); };
  }

  /* ---------- Sign in as Admin, then open the tracker dashboard ---------- */
  function autoLogin() {
    var input = document.getElementById('login-id-input');
    if (!input || typeof window.doLogin !== 'function') return setTimeout(autoLogin, 50);
    var screen = document.getElementById('login-screen');
    if (screen && screen.classList.contains('visible')) {
      input.value = VIEW === 'checklist' ? 'Avery-Kilo' : 'Demo-Kilo';
      window.doLogin();
    }
    addSwitcher();
    if (VIEW === 'admin') openDashboard(0);
  }
  function openDashboard(tries) {
    var landing = document.getElementById('admin-landing');
    if (landing && landing.classList.contains('visible') && typeof window.gotoDashboard === 'function') {
      window.gotoDashboard();
      return;
    }
    if (tries < 100) setTimeout(function () { openDashboard(tries + 1); }, 100);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(autoLogin, 300); });
  else setTimeout(autoLogin, 300);
})();
