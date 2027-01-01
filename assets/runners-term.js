/* 2027 1학기 반과 섬김. 카카오로 로그인한 선생님에게만 저장소가 준다. 이 파일에는 이름을 적지 않는다 (dashboard.html, attendance.html) */
window.RunnersTerm = (function () {
  var START = '2027-01-03', KEY = 'nsdhs-hs-term';

  /* 저장소가 준 것을 화면에서 쓰기 좋게 바꾼다
     kind: class 담임, serve 반 없이 섬김, lead 목사님·국장단, rest 쉬는 분 */
  function shape(me, r) {
    var T = { leads: r.leads || null, name: me.name, pastor: !!me.pastor, admin: !!(me.admin || me.pastor || me.invite), order: [], cells: {}, teachers: {}, of: {}, info: {}, seats: [] };
    r.rooms.forEach(function (c) {
      T.order.push(c.nm); T.teachers[c.nm] = c.t || [];
      T.cells[c.nm] = (c.s || []).map(function (s) {
        var x = { name: s[0], grade: +String(s[1] || '').replace(/\D/g, '') || 0, gender: s[2] || '', la: !!s[3] };
        T.of[x.name] = c.nm; T.info[x.name] = x; return x;
      });
    });
    T.mine = T.order.filter(function (c) { return T.teachers[c].indexOf(me.name) >= 0; });
    T.cell = T.mine[0] || null;
    T.serving = {}; (r.people || []).forEach(function (x) { T.serving[x.n] = 1; });
    var people = r.people || [], p = people.filter(function (x) { return x.n === me.name; })[0], full = [];
    (r.parts || []).forEach(function (g) { (g[1] || []).forEach(function (x) { full.push(x.n); }); });
    function label(s) { return full.filter(function (n) { return n === s || n.indexOf(s + ' ') === 0; })[0] || s; }
    function others(f) { return people.filter(function (x) { return x.n !== me.name && f(x); }).map(function (x) { return x.n; }); }
    if (p) {
      (p.every || []).forEach(function (s) { T.seats.push({ seat: label(s), months: null, mates: function () { return others(function (x) { return (x.every || []).indexOf(s) >= 0; }); } }); });
      (p.rota || []).forEach(function (q) { T.seats.push({ seat: label(q[0]), months: q[1].slice(), mates: function (m) { return others(function (x) { return (x.rota || []).some(function (y) { return y[0] === q[0] && y[1].indexOf(m) >= 0; }); }); } }); });
    }
    T.kind = T.cell ? 'class' : p ? 'serve' : me.admin || me.pastor ? 'lead' : 'rest';
    return T;
  }

  /* 로그인하지 않았거나 승인 전이면 null, 반이 아직 발표되지 않았으면 { wait: true }. 확인하지 못하면 오류를 낸다 */
  async function load() {
    var A = window.RunnersAuth || await RunnersNav.auth(), got = await A.client.auth.getSession();
    if (got.error && got.error.name === 'AuthRetryableFetchError') throw got.error;
    if (!got.data.session) { keep(null); return null; }
    var roster = A.rpc('hs_serve_roster').catch(function (e) { return { fail: e }; }), me = await A.me();
    if (!me.linked) { keep(null); return null; }
    var r = await roster; if (r && r.fail) throw r.fail;
    if (!r || r.wait || !r.rooms) return { wait: true };
    var T = shape(me, r); keep(T); try { var na = me.name + '|' + (T.admin ? 1 : 0), nb = me.name + '|' + (me.invite ? 1 : 0); if (localStorage.getItem('nav_admin') !== na || localStorage.getItem('nav_boss') !== nb) { localStorage.setItem('nav_admin', na); localStorage.setItem('nav_boss', nb); window.RunnersNav && RunnersNav.refresh && RunnersNav.refresh(); } } catch (e) {} return T; // 전체 메뉴의 국장단 포털
  }
  function keep(T) { try { if (T) localStorage.setItem(KEY, JSON.stringify({ name: T.name, kind: T.kind, cell: T.cell })); else localStorage.removeItem(KEY); } catch (e) {} }
  /* 지난번에 본 내 자리. 다 불러오기 전에 제목과 틀을 바로 보여 주는 데만 쓴다 (학생 이름은 두지 않는다) */
  function last(name) { try { var x = JSON.parse(localStorage.getItem(KEY)); return x && x.name === name ? x : null; } catch (e) { return null; } }

  /* 그 주의 반별 출석. day는 { 학생: { status } } */
  function week(T, day) {
    return T.order.map(function (c) {
      var names = T.cells[c].map(function (s) { return s.name; }), st = function (n) { return (day && day[n] && day[n].status) || ''; };
      return { cell: c, teachers: T.teachers[c], total: names.length, done: names.filter(st).length, came: names.filter(function (n) { return st(n) === 'full' || st(n) === 'partial'; }).length, absent: names.filter(function (n) { return st(n) === 'absent'; }) };
    });
  }
  /* 학생별 출석률(%). 26년 6월 7일부터, 부분 출석도 출석으로 센다 (학생 정보의 주차별 출석과 같은 셈) */
  async function rates() {
    var A = window.RunnersAuth || await RunnersNav.auth(), n = {}, out = {};
    for (var off = 0; ; off += 1000) {
      var got = await A.client.from('attendance').select('student,status').gte('week', '2026-06-07').order('week').order('student').range(off, off + 999);
      if (got.error) throw got.error;
      got.data.forEach(function (r) { if (!r.status) return; var x = n[r.student] = n[r.student] || [0, 0]; x[1]++; if (r.status !== 'absent') x[0]++; });
      if (got.data.length < 1000) break;
    }
    Object.keys(n).forEach(function (k) { out[k] = Math.round(n[k][0] / n[k][1] * 100); });
    return out;
  }
  /* 달마다 도는 자리의 다음 차례. 학기가 끝났으면 0 */
  function next(months, day) { var m = day.getFullYear() < 2027 ? 1 : day.getFullYear() > 2027 ? 13 : day.getMonth() + 1; return months.filter(function (x) { return x >= m; })[0] || 0; }

  /* 대가족: [이름, 묶은 반]. 어디에도 없는 반은 따로 둔다. 대가족장은 저장소가 준다(leads: { 대가족 이름: 선생님 }). 맡은 반이 다른 대가족에 있을 수 있다 */
  var FAMILY = [
    ['대가족 1', ['1반', '2반', '3반', '4반', '5반']],
    ['대가족 2', ['6반', '7반', '8반', '9반', '10반']],
    ['대가족 3', ['11반', '12반', '13반', '14반', '15반', '새가족반', '장결반']]
  ];
  function families(order, leads) {
    var used = {}, out = FAMILY.map(function (f) {
      var c = order.filter(function (n) { return f[1].indexOf(n) >= 0; }); c.forEach(function (n) { used[n] = 1; });
      return { name: f[0], lead: (leads || {})[f[0]] || '', cells: c };
    });
    order.forEach(function (n) { if (!used[n]) out.push({ name: n, lead: '', cells: [n] }); });
    return out.filter(function (f) { return f.cells.length; });
  }

  /* 한 대가족의 선생님들(f는 hs_notes의 fams 하나). 대가족장은 맡은 반이 어디든 이끄는 대가족에만 넣는다 */
  function folk(T, f) {
    var l = []; function put(n) { if (n && l.indexOf(n) < 0) l.push(n); }
    f.cells.forEach(function (c) { (T.teachers[c] || []).forEach(put); }); (f.members || []).forEach(put); put(f.lead);
    return l.filter(function (n) { return n === f.lead || !Object.keys(T.leads || {}).some(function (k) { return k !== f.name && T.leads[k] === n; }); });
  }

  return { folk: folk, families: families, START: START, load: load, shape: shape, last: last, week: week, next: next, rates: rates };
})();
