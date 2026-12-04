/* ספר המתכונים של סבתא אסתר — לוגיקה */
(function () {
  'use strict';

  var BOOK = window.BOOK, RECIPES = window.RECIPES;
  var app = document.getElementById('app');

  // ---------- עזרים ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // חיפוש: בלי ניקוד, ובלי הבדל בין סוגי גרשיים ומקפים
  function norm(s) {
    return String(s).replace(/[֑-ׇ]/g, '').replace(/[׳'`]/g, "'").replace(/[״"]/g, '"')
      .replace(/[־–—-]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // טווחי מספרים (2–4, 40×60) יוצגו בסדר הנכון בתוך טקסט עברי
  function tx(s) {
    return esc(s).replace(/(\d+(?:[\/.]\d+)?)\s*([–\-×])\s*(\d+(?:[\/.]\d+)?)/g, '\u2066$1$2$3\u2069');
  }
  function link(title) { return '#/r/' + encodeURIComponent(title); }
  function store(kind) {
    try { return kind === 'local' ? window.localStorage : window.sessionStorage; } catch (e) { return null; }
  }
  function load(kind, key, dflt) {
    var s = store(kind); if (!s) return dflt;
    try { var v = s.getItem(key); return v == null ? dflt : JSON.parse(v); } catch (e) { return dflt; }
  }
  function save(kind, key, val) {
    var s = store(kind); if (!s) return;
    try { s.setItem(key, JSON.stringify(val)); } catch (e) { /* מצב פרטי וכו׳ */ }
  }

  var ICON = {
    search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5F6068" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    clear: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5F6068" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7B2D3A" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2A2D36" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    book: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#5E2230" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5"/></svg>',
    fwd: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FBF6EE" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    collapse: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7B2D3A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20l5-5 5 5M7 4l5 5 5-5"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#F3EBDC" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>'
  };

  // רשימה שטוחה בסדר הספר
  var FLAT = [];
  BOOK.forEach(function (s) { s.items.forEach(function (it, k) { FLAT.push({ t: it.t, p: it.p, sec: s.name, secStart: k === 0 }); }); });
  var BY_TITLE = {};
  FLAT.forEach(function (it, i) { it.i = i; BY_TITLE[it.t] = it; });

  // אינדקס חיפוש
  FLAT.forEach(function (it) {
    var r = RECIPES[it.t];
    it.nTitle = norm(it.t);
    it.nBody = r ? norm([it.sec].concat(r.ing || [], r.steps || [], r.tips || [], r.intro || '', r.story || '').join(' ')) : norm(it.sec);
  });

  // ---------- מצב ----------
  var state = {
    q: load('session', 'q', ''),
    open: load('session', 'open', {}),
    homeScroll: 0
  };
  var FS_MIN = 15, FS_MAX = 23;
  function applyFs() { document.documentElement.style.setProperty('--fs', load('local', 'fs', 17) + 'px'); }
  applyFs();

  // ---------- מסך הבית ----------
  function renderHome() {
    document.title = 'תוצרת בית — ספר המתכונים של סבתא אסתר';
    app.innerHTML =
      '<div class="home">' +
        '<header class="cover">' +
          '<button class="info-btn" aria-label="הסברים">i</button>' +
          '<img src="images/cover.jpg" alt="הידיים של סבתא אסתר לשות בצק בקערה" width="900" height="1195">' +
          '<h1>תוצרת בית</h1>' +
          '<hr class="dots" aria-hidden="true">' +
          '<div class="sub">ספר המתכונים של סבתא אסתר</div>' +
        '</header>' +
        '<div class="search" role="search">' + ICON.search +
          '<input id="q" type="search" placeholder="חיפוש" aria-label="חיפוש" autocomplete="off" enterkeyhint="search" value="' + esc(state.q) + '">' +
          '<button id="clear" class="icon-btn" aria-label="ניקוי החיפוש"' + (state.q ? '' : ' hidden') + '>' + ICON.clear + '</button>' +
        '</div>' +
        '<section id="results"></section>' +
        '<nav id="toc" class="toc" aria-label="תוכן העניינים"></nav>' +
        '<section id="book" class="book" aria-label="הספר">' +
          '<div class="book-head"><hr class="dots" aria-hidden="true"><h2>המתכונים</h2></div>' +
          FLAT.map(readHtml).join('') +
          '<img class="the-end-photo" src="images/family.jpg" alt="המשפחה" width="1176" height="810" loading="lazy">' +
        '</section>' +
      '</div>';

    var toc = document.getElementById('toc');
    var anyOpen = BOOK.some(function (s) { return !!state.open[s.name]; });
    var html = '<div class="toc-head"><h2>תוכן העניינים</h2>' +
      '<button id="close-all" class="close-all"' + (anyOpen ? '' : ' hidden') + '>' + ICON.collapse + 'סגירת הכל</button></div>';
    BOOK.forEach(function (s, si) {
      var isOpen = !!state.open[s.name];
      html += '<div class="sec">' +
        '<button class="sec-head" data-sec="' + esc(s.name) + '" aria-expanded="' + isOpen + '" aria-controls="sec-' + si + '">' +
          '<span class="name">' + esc(s.name) + '</span>' +
          '<span class="count">' + s.items.length + ' מתכונים</span>' + ICON.chev +
        '</button>' +
        '<div class="sec-rows" id="sec-' + si + '"' + (isOpen ? '' : ' hidden') + '>' +
          s.items.map(function (it) {
            return '<a class="row' + (RECIPES[it.t] ? '' : ' soon') + '" href="' + link(it.t) + '">' +
              '<span>' + esc(it.t) + '</span></a>';
          }).join('') +
        '</div></div>';
    });
    toc.innerHTML = html;

    toc.addEventListener('click', function (e) {
      if (e.target.closest('#close-all')) {
        toc.querySelectorAll('.sec-head').forEach(function (h) {
          h.setAttribute('aria-expanded', 'false');
          document.getElementById(h.getAttribute('aria-controls')).hidden = true;
        });
        state.open = {}; save('session', 'open', state.open);
        document.getElementById('close-all').hidden = true;
        return;
      }
      var b = e.target.closest('.sec-head'); if (!b) return;
      var name = b.getAttribute('data-sec');
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', open);
      document.getElementById(b.getAttribute('aria-controls')).hidden = !open;
      state.open[name] = open; save('session', 'open', state.open);
      document.getElementById('close-all').hidden = !BOOK.some(function (s) { return !!state.open[s.name]; });
    });

    var q = document.getElementById('q'), clear = document.getElementById('clear');
    q.addEventListener('input', function () { setQuery(q.value); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') q.blur(); });
    clear.addEventListener('click', function () { q.value = ''; setQuery(''); q.focus(); });
    renderResults();
    window.scrollTo(0, state.homeScroll);
  }

  function setQuery(v) {
    state.q = v; save('session', 'q', v);
    document.getElementById('clear').hidden = !v;
    renderResults();
  }

  function renderResults() {
    var box = document.getElementById('results'), toc = document.getElementById('toc');
    var q = norm(state.q);
    var book = document.getElementById('book');
    if (!q) { box.innerHTML = ''; box.hidden = true; toc.hidden = false; book.hidden = false; return; }
    box.hidden = false; toc.hidden = true; book.hidden = true;
    var hits = FLAT.filter(function (it) { return it.nTitle.indexOf(q) >= 0 || it.nBody.indexOf(q) >= 0; });
    // קודם התאמות בשם המתכון
    hits.sort(function (a, b) {
      var ta = a.nTitle.indexOf(q) >= 0 ? 0 : 1, tb = b.nTitle.indexOf(q) >= 0 ? 0 : 1;
      return ta - tb || a.i - b.i;
    });
    box.innerHTML =
      '<div class="results-label">' + (hits.length ? hits.length + ' תוצאות עבור ״' + esc(state.q.trim()) + '״' : 'לא נמצאו מתכונים עבור ״' + esc(state.q.trim()) + '״') + '</div>' +
      hits.map(function (it) {
        var why = it.nTitle.indexOf(q) >= 0 ? it.sec : it.sec + ' · מופיע במתכון';
        return '<a class="result" href="' + link(it.t) + '"><span class="txt"><span class="t">' + esc(it.t) + '</span><span class="why">' + esc(why) + '</span></span></a>';
      }).join('');
  }

  // ---------- עזרים למתכונים ----------
  function listItems(arr, render) {
    var n = 0;
    return (arr || []).map(function (s, i) {
      if (s.charAt(0) === '#') return '<div class="sub-head">' + tx(s.slice(1)) + '</div>';
      n++; return render(s, i, n);
    }).join('');
  }
  // גודל התמונה מראש, כדי שהדף לא יקפוץ בזמן הטעינה
  function dims(r) { return r.photoSize ? ' width="' + r.photoSize[0] + '" height="' + r.photoSize[1] + '"' : ''; }

  // ---------- מסלול 2: הספר הפתוח (במסך הבית, לקריאה) ----------
  function readHtml(it) {
    var r = RECIPES[it.t];
    var h = '<article class="read' + (r ? '' : ' soon') + '">';
    if (it.secStart) {
      var sec = BOOK.filter(function (s) { return s.name === it.sec; })[0];
      h += '<div class="chapter"><span class="name">' + esc(it.sec) + '</span></div>';
    }
    h += '<header class="read-head"><h3>' + esc(it.t) + '</h3></header>';
    if (!r) return h + '<p class="soon-note">עוד לא הוקלד.</p></article>';
    if (r.photo) h += '<img class="r-photo" src="' + esc(r.photo) + '" alt="' + esc(it.t) + ', תמונה מהספר"' + dims(r) + ' loading="lazy">';
    if (r.intro) h += '<div class="story">' + tx(r.intro) + '</div>';
    if (r.pending) h += '<p class="read-text">' + tx(r.pending) + '</p>';
    if (r.ing && r.ing.length) {
      h += '<section class="read-block"><h4>מצרכים</h4>' + listItems(r.ing, function (s) { return '<div class="read-text">' + tx(s) + '</div>'; }) + '</section>';
    }
    if (r.steps && r.steps.length) {
      h += '<section class="read-block"><h4>אופן ההכנה</h4>' + listItems(r.steps, function (s, i, n) {
        return '<div class="read-step"><span class="n">' + n + '.</span><span>' + tx(s) + '</span></div>';
      }) + '</section>';
    }
    if (r.tips && r.tips.length) h += '<aside class="note">' + r.tips.map(function (t) { return '<div class="read-text">' + tx(t) + '</div>'; }).join('') + '</aside>';
    if (r.story) h += '<section class="tale"><div class="tale-t">הסיפור מאחורי המתכון</div><div class="tale-text">' + tx(r.story) + '</div></section>';
    if ((r.ing && r.ing.length) || (r.steps && r.steps.length)) {
      h += '<a class="cook-btn" href="' + link(it.t) + '">להכנה' + ICON.fwd + '</a>';
    }
    return h + '</article>';
  }

  // ---------- מסלול 1: דף מתכון להכנה ----------
  function renderRecipe(title) {
    var meta = BY_TITLE[title];
    if (!meta) { location.replace('#/'); return; }
    var r = RECIPES[title];
    var key = 'r:' + title;
    var marks = load('session', key, { chk: {}, cur: null });
    var prev = FLAT[meta.i - 1], next = FLAT[meta.i + 1];
    document.title = title + ' — תוצרת בית';

    var h = '<div class="bar">' +
      '<a class="icon-btn" href="#/" aria-label="חזרה">' + ICON.back + '</a>' +
      '<span class="sec">' + esc(meta.sec) + '</span>' +
      '<div class="fs"><button class="fs-btn" id="fs-down">הקטנת הכתב</button><button class="fs-btn" id="fs-up">הגדלת הכתב</button></div>' +
    '</div>';
    h += '<article class="recipe">';
    h += '<header class="r-head"><h1>' + esc(title) + '</h1></header>';
    if (r && r.photo) h += '<img class="r-photo" src="' + esc(r.photo) + '" alt="' + esc(title) + ', תמונה מהספר"' + dims(r) + '>';
    if (!r) {
      h += '<p class="text">המתכון הזה עוד לא הוקלד.</p>';
    } else {
      if (r.intro) h += '<div class="story">' + tx(r.intro) + '</div>';
      if (r.pending) h += '<p class="text">' + tx(r.pending) + '</p>';
      if (r.ing && r.ing.length) {
        h += '<section class="block"><div class="block-title"><h2>מצרכים</h2><button class="reset" id="reset-ing">איפוס</button></div>' +
          listItems(r.ing, function (s, i) {
            return '<button class="ing" data-i="' + i + '" aria-pressed="' + !!marks.chk[i] + '"><span class="box" aria-hidden="true">' + ICON.check + '</span><span class="label">' + tx(s) + '</span></button>';
          }) + '</section>';
      }
      if (r.steps && r.steps.length) {
        h += '<section class="block"><div class="block-title"><h2>אופן ההכנה</h2><button class="reset" id="reset-step">איפוס</button></div>' +
          listItems(r.steps, function (s, i, n) {
            return '<button class="step" data-i="' + i + '" aria-pressed="' + (marks.cur === i) + '"><span class="n">' + n + '.</span><span class="text">' + tx(s) + '</span></button>';
          }) + '</section>';
      }
      if (r.tips && r.tips.length) {
        h += '<aside class="note">' + r.tips.map(function (t) { return '<div class="text">' + tx(t) + '</div>'; }).join('') + '</aside>';
      }
      if (r.story) h += '<section class="tale"><div class="tale-t">הסיפור מאחורי המתכון</div><div class="tale-text">' + tx(r.story) + '</div></section>';
    }
    if (r && r.rel && r.rel.length) {
      h += '<section class="block"><div class="sub-head" style="color:#2A2D36">קשור למתכון</div><div class="rel">' +
        r.rel.map(function (t) { return '<a href="' + link(t) + '">' + esc(t) + '</a>'; }).join('') +
        '</div></section>';
    }
    h += '<nav class="pager" aria-label="דפדוף בספר">' +
      (prev ? '<a href="' + link(prev.t) + '"><span class="dir">→ הקודם בספר</span><span class="t">' + esc(prev.t) + '</span></a>' : '') +
      (next ? '<a class="next" href="' + link(next.t) + '"><span class="dir">הבא בספר ←</span><span class="t">' + esc(next.t) + '</span></a>' : '') +
    '</nav></article>';
    app.innerHTML = h;
    window.scrollTo(0, 0);

    var up = document.getElementById('fs-up'), down = document.getElementById('fs-down');
    function fsButtons() { var f = load('local', 'fs', 17); down.disabled = f <= FS_MIN; up.disabled = f >= FS_MAX; }
    function fsStep(d) { var f = Math.min(FS_MAX, Math.max(FS_MIN, load('local', 'fs', 17) + d)); save('local', 'fs', f); applyFs(); fsButtons(); }
    up.addEventListener('click', function () { fsStep(2); });
    down.addEventListener('click', function () { fsStep(-2); });
    fsButtons();
    app.querySelector('.recipe').addEventListener('click', function (e) {
      var rs = e.target.closest('.reset');
      if (rs) {
        if (rs.id === 'reset-ing') marks.chk = {}; else marks.cur = null;
        app.querySelectorAll(rs.id === 'reset-ing' ? '.ing' : '.step').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        save('session', key, marks); resetBtns(); return;
      }
      var b = e.target.closest('.ing, .step'); if (!b) return;
      var i = +b.getAttribute('data-i');
      if (b.classList.contains('ing')) {
        marks.chk[i] = !marks.chk[i];
        b.setAttribute('aria-pressed', !!marks.chk[i]);
      } else {
        marks.cur = marks.cur === i ? null : i;
        app.querySelectorAll('.step').forEach(function (s) { s.setAttribute('aria-pressed', +s.getAttribute('data-i') === marks.cur); });
      }
      save('session', key, marks); resetBtns();
    });
    function resetBtns() {
      var ri = document.getElementById('reset-ing'), rp = document.getElementById('reset-step');
      if (ri) ri.hidden = !Object.keys(marks.chk).some(function (k) { return marks.chk[k]; });
      if (rp) rp.hidden = marks.cur === null;
    }
    resetBtns();
  }

  // ---------- ניווט ----------
  var current = null;
  function route() {
    if (current === 'home') state.homeScroll = window.scrollY;   // לחזור לאותו מקום בספר
    var m = location.hash.match(/^#\/r\/(.+)$/);
    if (m) { current = 'recipe'; renderRecipe(decodeURIComponent(m[1])); }
    else { current = 'home'; renderHome(); }
  }
  window.addEventListener('hashchange', route);

  // ---------- היכרות: פעם ראשונה בלבד ----------
  // חלון פתיחה ← סיור ליד הכפתורים במסך הבית ← חלון ״להוסיף למסך הבית״.
  // בכניסה הראשונה למתכון — סיור קצר בדף המתכון. כפתור i מפעיל הכל מחדש.
  function standalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent); }
  var busy = false;

  function sheet(sl, btn, done) {
    busy = true;
    var box = document.createElement('div');
    box.className = 'intro'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'intro-t');
    box.innerHTML = '<div class="intro-card"><h2 id="intro-t">' + esc(sl.t) + '</h2><p>' + esc(sl.d) + '</p>' +
      '<div class="intro-foot"><span></span><button class="intro-next">' + esc(btn) + '</button></div></div>';
    document.body.appendChild(box); document.body.style.overflow = 'hidden';
    box.querySelector('.intro-next').addEventListener('click', function () {
      box.remove(); document.body.style.overflow = ''; busy = false; if (done) done();
    });
    box.querySelector('.intro-next').focus();
  }
  function homeScreenSheet() {
    if (standalone()) return;
    sheet({ t: 'להוסיף למסך הבית', d: isIOS()
      ? 'כדי לפתוח את הספר כמו אפליקציה:\nלוחצים על כפתור השיתוף בתחתית ספארי ובוחרים ״הוספה למסך הבית״.'
      : 'כדי לפתוח את הספר כמו אפליקציה:\nלוחצים על שלוש הנקודות בפינת הדפדפן ובוחרים ״הוספה למסך הבית״.' }, 'סיימנו');
  }

  function coach(steps, done) {
    busy = true;
    var i = 0, ring = document.createElement('div'), tip = document.createElement('div');
    ring.className = 'coach-ring'; tip.className = 'coach-tip'; tip.setAttribute('role', 'dialog');
    document.body.appendChild(ring); document.body.appendChild(tip);
    function end() { ring.remove(); tip.remove(); busy = false; window.removeEventListener('resize', place); window.removeEventListener('scroll', place); if (done) done(); }
    function place() {
      var el = document.querySelector(steps[i].sel); if (!el) return;
      var r = el.getBoundingClientRect(), pad = 6;
      ring.style.cssText = 'top:' + (r.top - pad) + 'px;left:' + (r.left - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + (r.height + pad * 2) + 'px';
      var below = r.bottom + 180 < window.innerHeight, above = r.top > 200, inside = !below && !above;
      tip.classList.toggle('above', !below && !inside); tip.classList.toggle('inside', inside);
      var w = Math.min(320, window.innerWidth - 32), left = Math.max(16, Math.min(window.innerWidth - w - 16, r.left + r.width / 2 - w / 2));
      tip.style.width = w + 'px'; tip.style.left = left + 'px';
      tip.style.top = below ? (r.bottom + 16) + 'px' : ''; tip.style.bottom = below ? '' : inside ? 'calc(20px + env(safe-area-inset-bottom))' : (window.innerHeight - r.top + 16) + 'px';
      tip.style.setProperty('--ax', Math.max(20, Math.min(w - 20, r.left + r.width / 2 - left)) + 'px');
    }
    function show() {
      var st = steps[i], el = document.querySelector(st.sel);
      if (!el) { next(); return; }                       // מה שלא קיים במתכון הזה — מדלגים
      var last = i === steps.length - 1;
      el.scrollIntoView({ block: st.block || 'center', behavior: 'smooth' });
      tip.innerHTML = '<p>' + esc(st.t) + '</p><div class="coach-foot">' +
        '<span class="coach-btns">' + (last ? '' : '<button class="coach-skip">דילוג</button>') +
        '<button class="coach-next">' + (last ? 'הבנתי' : 'הבא') + '</button></span></div>';
      settle(function () { place(); tip.classList.add('on'); });
    }
    // מחכים שהגלילה תיעצר, ורק אז מציגים — בלי קפיצות
    function settle(cb) {
      var last = -1, same = 0, t0 = Date.now();
      (function tick() {
        var y = window.scrollY;
        same = y === last ? same + 1 : 0; last = y;
        if (same >= 4 || Date.now() - t0 > 1200) cb(); else requestAnimationFrame(tick);
      })();
    }
    function hide() {   // ההחשכה נשארת, רק החלון והמסגרת נעלמים בין שלב לשלב
      tip.classList.remove('on');
      ring.style.cssText = 'top:50%;left:50%;width:0;height:0';
    }
    function go() {
      var st = steps[i];
      hide();
      if (st.go) { st.go(); setTimeout(show, 350); } else setTimeout(show, 150);
    }
    function next() { if (i === steps.length - 1) end(); else { i++; go(); } }
    tip.addEventListener('click', function (e) {
      if (e.target.closest('.coach-skip')) { if (location.hash.indexOf('#/r/') === 0) location.hash = '#/'; end(); }
      else if (e.target.closest('.coach-next')) next();
    });
    window.addEventListener('resize', place); window.addEventListener('scroll', place, { passive: true });
    go();
  }

  // הסיור: חיפוש ← בחירת מתכון ← דף המתכון ← חזרה ← הספר הפתוח ← כפתור i ← מסך הבית
  function tour() {
    // מתכון לדוגמה: הראשון בספר שיש לו גם סיפור וגם מתכונים קשורים
    var demo = FLAT.filter(function (it) { var r = RECIPES[it.t]; return r && r.story && r.rel && r.steps && r.steps.length; })[0] || FLAT[0];
    var si = BOOK.map(function (b) { return b.name; }).indexOf(demo.sec), ri = BOOK[si].items.map(function (x) { return x.t; }).indexOf(demo.t);
    var rowSel = '#sec-' + si + ' .row:nth-child(' + (ri + 1) + ')', opened = false;
    function secHead() { return document.querySelector('.sec-head[aria-controls="sec-' + si + '"]'); }
    coach([
      { sel: '#q', t: 'מחפשים לפי שם המתכון או לפי מצרך — למשל ״שום״ או ״קוקוס״.' },
      { sel: rowSel, go: function () {
          var h = secHead();
          if (h && h.getAttribute('aria-expanded') !== 'true') { h.click(); opened = true; }
        }, t: 'בוחרים מתכון מתוכן העניינים ונכנסים לדף המתכון.' },
      { sel: '.ing', go: function () { location.hash = link(demo.t); }, t: 'נגיעה במצרך מסמנת שהוא כבר הוכן.' },
      { sel: '.step', t: 'נגיעה בשלב מסמנת איפה עצרתם — נוח לחזור אליו אחרי הפסקה.' },
      { sel: '.fs', t: 'אפשר להגדיל או להקטין את הכתב.' },
      { sel: '.book-head', block: 'start', go: function () { location.hash = '#/'; }, t: 'מתחת לתוכן העניינים הספר פתוח: כל המתכונים והסיפורים ברצף. ״להכנה״ פותח מתכון לבישול.' },
      { sel: '.info-btn', block: 'start', t: 'רוצים לראות את ההסברים שוב? כאן, בכל זמן.' }
    ], function () {
      if (location.hash.indexOf('#/r/') === 0) location.hash = '#/';
      setTimeout(function () {
        if (opened) { state.open[demo.sec] = false; save('session', 'open', state.open); if (current === 'home') renderHome(); }   // תוכן העניינים חוזר להיות סגור
        window.scrollTo(0, 0); save('local', 'tour', true); homeScreenSheet();
      }, 300);
    });
  }
  function startTour(force) {
    if (busy || (!force && load('local', 'tour', false))) return;
    sheet({ t: 'ברוכים הבאים', d: 'ספר המתכונים של סבתא אסתר: כל המתכונים והסיפורים, לפי סדר הספר.' }, 'הבא',
      function () { if (current !== 'home') { location.hash = '#/'; setTimeout(tour, 450); } else tour(); });
  }
  function afterRoute() { setTimeout(function () { if (!busy && !state.q) startTour(false); }, 350); }
  document.addEventListener('click', function (e) { if (e.target.closest('.info-btn')) startTour(true); });
  afterRoute();
  route();

  // ---------- עבודה בלי אינטרנט ----------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // כשגרסה חדשה נכנסת לתוקף — לטעון את הדף פעם אחת כדי להציג אותה מיד
    var hadController = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController && !reloaded) { reloaded = true; location.reload(); }
    });
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });
  }
})();
