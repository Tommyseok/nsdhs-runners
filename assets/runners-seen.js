/* 무엇까지 읽었는지. 저장소(hs_seen)에 사람마다 있고 본인만 본다. 이 기기에는 빨리 그리려고 베껴 둘 뿐이라 로그아웃하면 지워진다.
   인터넷이 끊겨 보내지 못한 것은 out에 두었다가 다음에 보낸다. 저장소의 답을 한 번도 받지 못한 기기에서는 새것이라고 하지 않는다(ok).
   kind: letters 나에게 온 말, posts 목사님 글, plan 나의 일정, events 행사, bdays 생일 카드. runners-nav.js 다음에 부른다 */
window.RunnersSeen = (function () {
  var KEY = 'nsdhs-hs-seen', raw = null, kept = null, cbs = [], timer = null, busy = false, again = false;
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function json(k) { try { return JSON.parse(read(k)); } catch (e) { return null; } }
  function load() {
    var u = RunnersIn.uid(), r = read(KEY); if (kept && r === raw && kept.uid === u) return kept;
    var c = null; try { c = JSON.parse(r); } catch (e) {}
    raw = r; return kept = c && c.uid === u && c.m && c.out ? c : { uid: u, at: 0, m: {}, out: {} };
  }
  function save(c) { kept = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} raw = read(KEY); }
  function add(o, kind, l) { var a = o[kind] || (o[kind] = []), n = 0; l.forEach(function (k) { k = String(k); if (k && k.length <= 200 && a.indexOf(k) < 0) { a.push(k); n++; } }); return n; }
  function has(kind, k) { return (load().m[kind] || []).indexOf(String(k)) >= 0; }
  function mark(kind, l) {
    var c = load(), n = l.map(String).filter(function (k) { return !has(kind, k); }); if (!c.uid || !n.length || !add(c.m, kind, n)) return; add(c.out, kind, n); save(c);
    if (!window.PastorLook) { clearTimeout(timer); timer = setTimeout(sync, 400); }
  }
  /* 전에 이 기기에만 적어 두던 것. 저장소에 올라간 다음에 지운다 */
  function old(c) {
    var w = RunnersIn.who(), gone = [], P = 'nsdhs-hs-', take = function (k, kind, l) { add(c.m, kind, l); add(c.out, kind, l); gone.push(P + k); };
    [['letters', 'letters'], ['plan', 'plan'], ['events', 'events'], ['posts', 'posts'], ['bday-seen', 'bdays']].forEach(function (x) { var v = json(P + x[0]); if (Array.isArray(v)) take(x[0], x[0] === 'letters' ? 'posts' : x[1], v); else if (v && w && Array.isArray(v[w.name])) take(x[0], x[1], v[w.name]); });
    if (gone.length) save(c); return gone;
  }
  async function sync() {
    if (window.PastorLook || !RunnersIn.who()) return; if (busy) { again = true; return; } busy = true;
    try {
      var c = load(), u = c.uid, gone = old(c), sent = JSON.parse(JSON.stringify(c.out)), some = Object.keys(sent).length, first = !c.at;
      var A = window.RunnersAuth || await RunnersNav.auth(), m = await A.rpc('hs_seen', some ? { marks: sent } : {});
      if (!m || typeof m !== 'object' || RunnersIn.uid() !== u) return; c = load();
      Object.keys(c.out).forEach(function (k) { c.out[k] = c.out[k].filter(function (x) { return (sent[k] || []).indexOf(x) < 0; }); if (c.out[k].length) add(m, k, c.out[k]); else delete c.out[k]; });
      var more = Object.keys(m).some(function (k) { return m[k].some(function (x) { return (c.m[k] || []).indexOf(x) < 0; }); });
      c.m = m; c.at = Date.now(); save(c); gone.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      if (first || more) cbs.forEach(function (f) { f(); });
    } catch (e) { console.warn('seen', e && e.code); } finally { busy = false; if (again) { again = false; sync(); } }
  }
  /* 켜 둔 채로 돌아왔거나 인터넷이 다시 이어졌을 때: 못 보낸 것이 있거나 십 분이 지났으면 다시 맞춘다 */
  function back() { var c = load(); if (!document.hidden && (Object.keys(c.out).length || Date.now() - c.at > 600000)) sync(); }
  document.addEventListener('visibilitychange', back); addEventListener('online', back);
  var start = sync(), ready = Promise.race([start, new Promise(function (ok) { setTimeout(ok, 2500); })]);
  return { ok: function () { return !!load().at; }, any: function (kind) { return !!(load().m[kind] || []).length; }, has: has, mark: mark, on: function (f) { cbs.push(f); }, ready: ready };
})();
