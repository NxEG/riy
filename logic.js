/* رِيّ — منطق التتبّع. بلا أي مكتبة خارجية. */
(function (root) {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';

  function toAr(n) {
    return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; });
  }
  function toEn(s) {
    return String(s)
      .replace(/[٠-٩]/g, function (d) { return String(AR.indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/[^\d]/g, '');
  }
  function arPlural(n, f) {
    var m = n % 100;
    if (m === 1) return f.one;
    if (m === 2) return f.two;
    if (m >= 3 && m <= 10) return f.few;
    return f.many;
  }
  var CUP = { one: 'كوب', two: 'كوبين', few: 'أكواب', many: 'كوب' };
  var DAY = { one: 'يوم', two: 'يومين', few: 'أيام', many: 'يوم' };

  var LIMITS = { goal: [1, 20], cup: [150, 500] };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function keyToDate(key) {
    var p = String(key).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function addDays(key, n) {
    var d = keyToDate(key);
    d.setDate(d.getDate() + n);
    return dayKey(d.getTime());
  }
  function clampInt(v, min, max) {
    var n = parseInt(v, 10);
    if (isNaN(n)) n = min;
    return Math.min(max, Math.max(min, n));
  }
  function emptyDay() { return { glasses: 0, ml: 0, last: 0 }; }

  function addGlass(state, ts) {
    var key = dayKey(ts);
    var d = state.days[key] || emptyDay();
    d.glasses += 1;
    d.ml += state.cup;
    d.last = ts;
    state.days[key] = d;
    return state;
  }
  function undoGlass(state, ts) {
    var key = dayKey(ts);
    var d = state.days[key];
    if (!d || d.glasses <= 0) return state;
    d.glasses -= 1;
    d.ml = Math.max(0, d.ml - state.cup);
    if (d.glasses === 0 && d.ml === 0) delete state.days[key];
    return state;
  }
  function glassesOn(state, key) {
    var d = state.days[key];
    return d ? d.glasses : 0;
  }
  function streak(state, now) {
    var key = dayKey(now);
    var n = 0;
    // اليوم الحالي بيحسب بس لو الهدف اتحقق؛ وإلا نبدأ من إمبارح
    if (glassesOn(state, key) < state.goal) key = addDays(key, -1);
    while (glassesOn(state, key) >= state.goal) { n += 1; key = addDays(key, -1); }
    return n;
  }
  function weekSeries(state, now) {
    var out = [];
    var base = dayKey(now);
    for (var i = 6; i >= 0; i--) {
      var k = addDays(base, -i);
      var g = glassesOn(state, k);
      out.push({ key: k, glasses: g, met: g >= state.goal, isToday: i === 0 });
    }
    return out;
  }
  function history(state, limit) {
    var keys = Object.keys(state.days).sort().reverse();
    return keys.slice(0, limit || 14).map(function (k) {
      var d = state.days[k];
      return { key: k, glasses: d.glasses, ml: d.ml, met: d.glasses >= state.goal };
    });
  }
  function csv(state) {
    var keys = Object.keys(state.days).sort();
    var head = 'date,glasses,milliliters,goal,goal_met';
    var lines = keys.map(function (k) {
      var d = state.days[k];
      return [k, d.glasses, d.ml, state.goal, d.glasses >= state.goal ? 'yes' : 'no'].join(',');
    });
    return '\ufeff' + head + '\n' + lines.join('\n') + '\n';
  }
  function normalize(raw) {
    var s = { goal: 8, cup: 250, days: {} };
    if (raw && typeof raw === 'object') {
      if (raw.goal) s.goal = clampInt(raw.goal, LIMITS.goal[0], LIMITS.goal[1]);
      if (raw.cup) s.cup = clampInt(raw.cup, LIMITS.cup[0], LIMITS.cup[1]);
      if (raw.days && typeof raw.days === 'object') {
        Object.keys(raw.days).forEach(function (k) {
          var d = raw.days[k];
          if (d && typeof d.glasses === 'number' && d.glasses > 0) {
            s.days[k] = { glasses: d.glasses, ml: d.ml || 0, last: d.last || 0 };
          }
        });
      }
    }
    return s;
  }

  root.RIY = {
    toAr: toAr, toEn: toEn, arPlural: arPlural, CUP: CUP, DAY: DAY, LIMITS: LIMITS,
    dayKey: dayKey, addDays: addDays, keyToDate: keyToDate, clampInt: clampInt,
    addGlass: addGlass, undoGlass: undoGlass, glassesOn: glassesOn,
    streak: streak, weekSeries: weekSeries, history: history, csv: csv, normalize: normalize
  };
})(window);
