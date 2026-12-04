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
    open: load('session', 'open', { 'התחלות': true }),
    homeScroll: 0
  };
  function applyFs() { document.documentElement.style.setProperty('--fs', load('local', 'fs', 17) + 'px'); }
  applyFs();

  // ---------- מסך הבית ----------
  function renderHome() {
    document.title = 'תוצרת בית — ספר המתכונים של סבתא אסתר';
    app.innerHTML =
      '<div class="home">' +
        '<header class="cover">' +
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
          '<div class="book-head"><hr class="dots" aria-hidden="true"><h2>הספר</h2><div class="sub">כל המתכונים ברצף, כמו בספר</div></div>' +
          FLAT.map(readHtml).join('') +
          '<div class="the-end">סוף הספר</div>' +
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
              '<span>' + esc(it.t) + '</span><span class="lead" aria-hidden="true"></span><span class="pg">' + esc(it.p) + '</span></a>';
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
        return '<a class="result" href="' + link(it.t) + '"><span class="txt"><span class="t">' + esc(it.t) + '</span><span class="why">' + esc(why) + '</span></span><span class="pg">עמ׳ ' + esc(it.p) + '</span></a>';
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
  function pageLabel(it) {
    var r = RECIPES[it.t];
    return r && r.pages ? r.pages : 'עמוד ' + it.p + ' בספר';
  }

  // ---------- מסלול 2: הספר הפתוח (במסך הבית, לקריאה) ----------
  function readHtml(it) {
    var r = RECIPES[it.t];
    var h = '<article class="read' + (r ? '' : ' soon') + '">';
    if (it.secStart) {
      var sec = BOOK.filter(function (s) { return s.name === it.sec; })[0];
      h += '<div class="chapter"><span class="name">' + esc(it.sec) + '</span><span class="pg">עמ׳ ' + esc(sec.p) + '</span></div>';
    }
    h += '<header class="read-head"><div class="pg">' + tx(pageLabel(it)) + '</div><h3>' + esc(it.t) + '</h3></header>';
    if (!r) return h + '<p class="soon-note">עוד לא הוקלד — נמצא ב' + tx(pageLabel(it)) + '.</p></article>';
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
    if (r.tips && r.tips.length) h += r.tips.map(function (t) { return '<div class="read-text">' + tx(t) + '</div>'; }).join('');
    if (r.story) h += '<section class="read-block"><h4>הסיפור מאחורי המתכון</h4><div class="story">' + tx(r.story) + '</div></section>';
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
      '<button class="fs-btn" id="fs" aria-label="גודל הטקסט"><span class="a1">א</span><span class="a2">א</span></button>' +
    '</div>';
    h += '<article class="recipe">';
    h += '<header class="r-head"><div class="r-page">' + ICON.book + tx(pageLabel(meta)) + '</div><h1>' + esc(title) + '</h1></header>';
    if (r && r.photo) h += '<img class="r-photo" src="' + esc(r.photo) + '" alt="' + esc(title) + ', תמונה מהספר"' + dims(r) + '>';
    if (!r) {
      h += '<p class="text">המתכון הזה עוד לא הוקלד. בינתיים אפשר למצוא אותו ב' + tx(pageLabel(meta)) + '.</p>';
    } else {
      if (r.intro) h += '<div class="story">' + tx(r.intro) + '</div>';
      if (r.pending) h += '<p class="text">' + tx(r.pending) + '</p>';
      if (r.ing && r.ing.length) {
        h += '<section class="block"><div class="block-title"><h2>מצרכים</h2><span>אפשר לסמן מה כבר הוכן</span></div>' +
          listItems(r.ing, function (s, i) {
            return '<button class="ing" data-i="' + i + '" aria-pressed="' + !!marks.chk[i] + '"><span class="box" aria-hidden="true">' + ICON.check + '</span><span class="label">' + tx(s) + '</span></button>';
          }) + '</section>';
      }
      if (r.steps && r.steps.length) {
        h += '<section class="block"><div class="block-title"><h2>אופן ההכנה</h2><span>נגיעה מסמנת איפה עצרתי</span></div>' +
          listItems(r.steps, function (s, i, n) {
            return '<button class="step" data-i="' + i + '" aria-pressed="' + (marks.cur === i) + '"><span class="n">' + n + '.</span><span class="text">' + tx(s) + '</span></button>';
          }) + '</section>';
      }
      if (r.tips && r.tips.length) {
        h += '<aside class="note">' + r.tips.map(function (t) { return '<div class="text">' + tx(t) + '</div>'; }).join('') + '</aside>';
      }
      if (r.story) h += '<section class="block"><div class="block-title"><h2>הסיפור מאחורי המתכון</h2></div><div class="story">' + tx(r.story) + '</div></section>';
    }
    if (r && r.rel && r.rel.length) {
      h += '<section class="block"><div class="sub-head" style="color:#2A2D36">קשור למתכון</div><div class="rel">' +
        r.rel.map(function (t) { var m = BY_TITLE[t]; return '<a href="' + link(t) + '">' + esc(t) + (m ? ' · עמ׳ ' + esc(m.p) : '') + '</a>'; }).join('') +
        '</div></section>';
    }
    h += '<nav class="pager" aria-label="דפדוף בספר">' +
      (prev ? '<a href="' + link(prev.t) + '"><span class="dir">→ הקודם בספר</span><span class="t">' + esc(prev.t) + '</span></a>' : '') +
      (next ? '<a class="next" href="' + link(next.t) + '"><span class="dir">הבא בספר ←</span><span class="t">' + esc(next.t) + '</span></a>' : '') +
    '</nav></article>';
    app.innerHTML = h;
    window.scrollTo(0, 0);

    document.getElementById('fs').addEventListener('click', function () {
      var fs = load('local', 'fs', 17); fs = fs >= 21 ? 17 : fs + 2;
      save('local', 'fs', fs); applyFs();
    });
    app.querySelector('.recipe').addEventListener('click', function (e) {
      var b = e.target.closest('.ing, .step'); if (!b) return;
      var i = +b.getAttribute('data-i');
      if (b.classList.contains('ing')) {
        marks.chk[i] = !marks.chk[i];
        b.setAttribute('aria-pressed', !!marks.chk[i]);
      } else {
        marks.cur = marks.cur === i ? null : i;
        app.querySelectorAll('.step').forEach(function (s) { s.setAttribute('aria-pressed', +s.getAttribute('data-i') === marks.cur); });
      }
      save('session', key, marks);
    });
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
