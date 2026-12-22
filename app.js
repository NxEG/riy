(function () {
  'use strict';
  var R = window.RIY;
  var KEY = 'riy.log.v1';
  var $ = function (s) { return document.querySelector(s); };

  function load() {
    try { return R.normalize(JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return R.normalize({}); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var state = load();
  var CIRC = 2 * Math.PI * 68;

  function arDate(key) {
    try {
      var d = R.keyToDate(key);
      return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(d);
    } catch (e) { return key; }
  }
  function arTime(ts) {
    try { return new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit' }).format(new Date(ts)); }
    catch (e) { return ''; }
  }
  function countTxt(n, f) {
    if (n === 1) return f.one + ' واحد';
    if (n === 2) return f.two;
    return R.toAr(n) + ' ' + R.arPlural(n, f);
  }
  function cupsTxt(n) { return countTxt(n, R.CUP); }

  function renderToday() {
    var now = Date.now();
    var key = R.dayKey(now);
    var g = R.glassesOn(state, key);
    var d = state.days[key];
    var pct = Math.min(1, g / state.goal);
    var fill = $('#ringFill');
    fill.setAttribute('stroke-dasharray', CIRC.toFixed(2));
    fill.setAttribute('stroke-dashoffset', (CIRC * (1 - pct)).toFixed(2));
    $('#todayNum').textContent = R.toAr(g);
    $('#todayGoal').textContent = 'من ' + countTxt(state.goal, R.CUP);
    $('#todayMl').textContent = d && d.ml ? R.toAr(d.ml) + ' مل' : 'لسه مفيش كوب النهاردة';
    $('#lastHint').textContent = d && d.last ? 'آخر كوب: ' + arTime(d.last) : '';
    var done = g >= state.goal;
    $('#todayNum').classList.toggle('done', done);
    document.body.classList.toggle('goal-met', done);
  }

  function renderWeek() {
    var now = Date.now();
    var days = R.weekSeries(state, now);
    var max = Math.max(state.goal, 1);
    var html = days.map(function (d) {
      var h = Math.min(100, Math.round((d.glasses / max) * 100));
      var label = '';
      try { label = new Intl.DateTimeFormat('ar-EG', { weekday: 'narrow' }).format(R.keyToDate(d.key)); } catch (e) {}
      return '<div class="day' + (d.isToday ? ' today' : '') + (d.met ? ' met' : '') + '">' +
        '<span class="cnt">' + R.toAr(d.glasses) + '</span>' +
        '<span class="bar"><span class="bar-fill" style="height:' + h + '%"></span></span>' +
        '<span class="dow">' + label + '</span>' +
        '</div>';
    }).join('');
    $('#week').innerHTML = html;
    var st = R.streak(state, now);
    $('#streak').textContent = st > 0
      ? 'سلسلة ' + countTxt(st, R.DAY) + ' بتحقق الهدف.'
      : 'لسه مفيش سلسلة — أول يوم تكمل فيه هدفك هيبدأ العد.';
  }

  function renderSettings() {
    $('#goalVal').textContent = countTxt(state.goal, R.CUP);
    Array.prototype.forEach.call(document.querySelectorAll('[data-cup]'), function (b) {
      b.classList.toggle('on', +b.getAttribute('data-cup') === state.cup);
    });
  }

  function renderList() {
    var rows = R.history(state, 14);
    if (!rows.length) { $('#days').innerHTML = '<li class="empty">لسه مفيش أيام مسجّلة.</li>'; return; }
    $('#days').innerHTML = rows.map(function (r) {
      return '<li><div class="row-main"><b>' + cupsTxt(r.glasses) + '</b>' +
        '<span class="when">' + arDate(r.key) + '</span></div>' +
        '<div class="meta">' + R.toAr(r.ml) + ' مل · ' + (r.met ? 'الهدف اتحقق' : 'من أصل ' + R.toAr(state.goal)) + '</div></li>';
    }).join('');
  }

  function render() { renderToday(); renderWeek(); renderSettings(); renderList(); }
  function showErr(m) { $('#err').textContent = m || ''; }

  $('#drink').addEventListener('click', function () {
    showErr('');
    R.addGlass(state, Date.now());
    save(); render();
  });
  $('#undo').addEventListener('click', function () {
    showErr('');
    R.undoGlass(state, Date.now());
    save(); render();
  });
  document.addEventListener('click', function (ev) {
    var g = ev.target.closest('[data-goal]');
    if (g) {
      state.goal = R.clampInt(state.goal + (+g.getAttribute('data-goal')), R.LIMITS.goal[0], R.LIMITS.goal[1]);
      save(); render(); return;
    }
    var c = ev.target.closest('[data-cup]');
    if (c) { state.cup = R.clampInt(c.getAttribute('data-cup'), R.LIMITS.cup[0], R.LIMITS.cup[1]); save(); render(); }
  });
  $('#export').addEventListener('click', function () {
    if (!Object.keys(state.days).length) { showErr('مفيش أيام تتصدّر.'); return; }
    showErr('');
    var blob = new Blob([R.csv(state)], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'riy.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });

  var todayKey = R.dayKey(Date.now());
  setInterval(function () {
    var k = R.dayKey(Date.now());
    if (k !== todayKey) { todayKey = k; render(); }
  }, 30000);

  render();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
