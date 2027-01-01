/* 들어오고 나가는 문. 누구인지는 카카오 로그인으로만 정한다. 모든 화면의 <head>에서 pastor-look.js보다 먼저 부른다.
   이 기기에 로그인이 없거나 로그인한 분과 적어 둔 이름이 다르면 로그인 화면으로 보낸다.
   data-open: 누구나 여는 화면이거나 스스로 로그인을 확인하는 화면(runners-gate.js). 보내지는 않고 로그아웃만 같이 쓴다.
   기록은 모두 저장소에 사람마다 있다. 이 기기에는 지워도 되는 것만 두고 로그아웃하면 지운다 */
window.RunnersIn = (function () {
  var me = document.currentScript, OPEN = me.hasAttribute('data-open'), BASE = me.src.replace(/assets\/runners-in\.js.*$/, ''), root = document.documentElement;
  var AUTH = 'nsdhs-hs-auth', WHO = 'nsdhs-hs-who', LEFT = 'nsdhs-hs-left', NAME = 'mock_teacher';
  /* 지우지 않는 것: 무엇까지 읽었는지(본인 이름과 번호, 날짜), 중등부 것 */
  var KEEP = /^nsdhs-hs-(letters|posts|plan|events)$/, MINE = /^(nsdhs-hs-.*|nsdhs-kn-draft|nsdhs-home-words|nsdhs-serve27-board|nav_.*|push_(cell|sync)|lastlog_.*|teacher_key|mock_teacher|attendance_data|prayer_data)$/;
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {} }
  function uid() { var s = get(AUTH); return (s && s.user && s.user.id) || ''; }
  function who() { var w = get(WHO), u = uid(); return u && w && w.uid === u && w.name ? w : null; }

  var css = document.createElement('style'); css.textContent = 'html.ri-off body{visibility:hidden!important}html.ri-no body>*:not(#ri-no){display:none!important}#ri-no h1{margin-top:0;word-break:keep-all}#ri-no p{margin:0 0 20px;font-size:15px;line-height:1.65;color:var(--r-muted);word-break:keep-all}'; document.head.append(css);

  /* 로그인한 뒤 보던 화면으로 돌아온다 */
  function page() {
    var p = BASE && location.href.indexOf(BASE) === 0 ? location.pathname.slice(new URL(BASE).pathname.length) : '', q = location.search, n = /[?&]next=([a-z0-9-]+\.html)(&|$)/.exec(q), id = /[?&](id=[A-Za-z0-9_-]{1,40})(&|$)/.exec(q);
    return n ? n[1] : (p || 'dashboard.html') + (id ? '?' + id[1] : '') + (/^#[a-z0-9\/-]{1,40}$/.test(location.hash) ? location.hash : '');
  }
  function login() { root.classList.add('ri-off'); put(WHO, null); put(NAME, null); location.replace(BASE + 'login.html?v=2&next=' + encodeURIComponent(page())); }

  /* 볼 수 없는 분께 보이는 안내. 이름을 고르게 하지 않는다 */
  function no(title, text, link) {
    var b = document.getElementById('ri-no') || document.createElement('div'), c = document.createElement('div'), h = document.createElement('h1'), p = document.createElement('p');
    b.id = 'ri-no'; b.className = 'r-gate'; b.setAttribute('role', 'status'); c.className = 'r-gate-card'; h.textContent = title || '이 화면은 아직 볼 수 없어요'; p.textContent = text === undefined ? '이 화면의 명단에 이름이 없어요. 총무에게 알려 주세요.' : text; c.append(h, p);
    if (link !== null) { var a = document.createElement('a'); a.className = 'r-btn r-btn-accent r-btn-block'; a.href = BASE + (link ? link[0] : 'dashboard.html'); a.textContent = link ? link[1] : 'Home으로'; c.append(a); }
    b.replaceChildren(c); document.body.append(b); root.classList.remove('rg-on'); root.classList.add('ri-no'); // rg-on: runners-gate.js가 가리던 것. 여기서도 안내만 보인다
  }
  function staff() { no('관리자만 볼 수 있어요', '국장단·목사·총무만 들어올 수 있는 화면이에요.'); }

  function wipe() {
    try { Object.keys(localStorage).forEach(function (k) { if (MINE.test(k) && !KEEP.test(k)) localStorage.removeItem(k); }); } catch (e) {}
    try { sessionStorage.clear(); } catch (e) {}
  }
  function unsaved() { var d = get('nsdhs-kn-draft') || {}, b = get('nsdhs-serve27-board') || {}; return Object.keys(d).length + Object.keys(b.class || {}).length + Object.keys(b.serve || {}).length; }
  function within(p, ms) { return Promise.race([Promise.resolve(p).catch(function (e) { console.warn(e); }), new Promise(function (ok) { setTimeout(ok, ms); })]); }
  /* 이 기기로 가던 알림도 끊는다. 다음에 쓰는 분께 앞사람의 알림이 보이지 않게 */
  async function pushOff() {
    if (!('serviceWorker' in navigator)) return false;
    var g = await navigator.serviceWorker.getRegistration(BASE), s = g && g.pushManager && await g.pushManager.getSubscription(); if (!s) return false;
    await s.unsubscribe();
    fetch('https://hycwzggbgnimuuhporwf.supabase.co/functions/v1/push', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'unsubscribe', endpoint: s.endpoint }) }).catch(function () {});
    return true;
  }
  var going = false;
  async function signOut() {
    if (going || (unsaved() && !confirm('저장하지 않은 내용이 있어요. 로그아웃하면 지워져요. 로그아웃할까요?'))) return;
    going = true; var u = uid(); no('로그아웃하고 있어요', '잠시만 기다려 주세요.', null);
    var had = await within(pushOff(), 3000);
    await within((async function () { var A = window.RunnersAuth || await window.RunnersNav.auth(); await A.signOut(); })(), 4000); // 인터넷이 끊겨도 아래에서 이 기기의 로그인은 지운다
    wipe(); put(LEFT, { push: had && u ? u : '' }); location.replace(BASE + 'login.html?out');
  }

  /* 로그인 화면이 저장소에서 확인한 이름을 적는다 */
  function enter(name) { put(WHO, { uid: uid(), name: name, t: Date.now() }); put(NAME, name); put('push_sync', null); var l = get(LEFT); if (l && l.push !== uid()) put(LEFT, null); else if (l) put(LEFT, { push: l.push, back: 1 }); }
  /* 로그아웃할 때 알림을 받고 있던 분이 같은 기기로 돌아왔는가. 한 번만 알려 준다 */
  function pushBack() { var l = get(LEFT), yes = !!(l && l.back && l.push && l.push === uid()); if (l && l.back) put(LEFT, null); return yes; }

  /* 한 시간에 한 번 저장소에 다시 묻는다: 연결을 끊었거나 이름이 바뀌었으면 로그인 화면이 정리한다 */
  async function check(token, anon) {
    var w = who(); if (!w || window.PastorLook || Date.now() - (w.t || 0) < 3600000) return;
    var t = await token(); if (!t) { if (!uid()) login(); return; }
    var r = await fetch('https://hycwzggbgnimuuhporwf.supabase.co/rest/v1/rpc/hs_me', { method: 'POST', headers: { apikey: anon, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: '{}' }); if (!r.ok) return;
    var m = await r.json(); if (!m.linked || m.name !== w.name) return login();
    put(WHO, { uid: w.uid, name: w.name, t: Date.now() });
  }

  /* 다른 창에서 로그아웃했거나, 로그아웃한 뒤 뒤로 가기로 돌아온 화면 */
  var HAD = uid();
  function gone() { if (going || !HAD || uid() === HAD) return; if (OPEN) { root.classList.add('ri-off'); location.reload(); } else login(); }
  addEventListener('storage', function (e) { if (e.key === AUTH || e.key === null) gone(); });
  addEventListener('pageshow', function (e) { if (e.persisted) gone(); });

  var w = who();
  if (w) { var was = null; try { was = localStorage.getItem(NAME); } catch (e) {} if (was !== w.name) put(NAME, w.name); } // 중등부 사이트가 같은 칸을 쓴다
  else if (!OPEN) login();
  return { who: who, uid: uid, login: login, no: no, staff: staff, signOut: signOut, enter: enter, left: function () { return !!get(LEFT); }, pushBack: pushBack, check: check };
})();
