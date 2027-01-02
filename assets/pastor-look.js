/* 목사님 화면 미리보기. 총무만 전체 메뉴에서 연다(dashboard.html?as=pastor). 이 창에서만 켜지고 끝내기를 누르면 돌아온다.
   모양만 목사님 것이다. 자료는 총무가 로그인해 받은 것 그대로라, 선생님이 목사님께만 보인 글과 다른 대가족 글은 저장소가 주지 않는다.
   미리보기에서 누른 것은 저장소로 보내지 않고, 이 기기에 남겨 두는 값도 섞이지 않게 따로 둔다. 다른 스크립트보다 먼저 부른다 */
(function () {
  var KEY = 'pastor_look', q = /[?&]as=pastor(&|$)/.test(location.search), on = false;
  try { if (q) { sessionStorage.setItem(KEY, '1'); history.replaceState(null, '', location.pathname + location.hash); } on = sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  if (!on) return; window.PastorLook = true;
  var end = function () { try { sessionStorage.removeItem(KEY); } catch (e) {} location.replace('dashboard.html'); };
  var pastor = function () { try { var t = TEACHERS.find(function (x) { return x.position === '목사'; }); return t ? t.name : ''; } catch (e) { return ''; } }; // 이름은 화면이 가진 명단에서

  /* 이 기기에 남기는 값: 로그인만 그대로 쓰고 나머지는 창을 닫으면 사라지게 */
  var P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem, mem = {}, mine = function (s, k) { return s === window.localStorage && String(k).indexOf('nsdhs-hs-auth') !== 0; };
  P.getItem = function (k) { if (!mine(this, k)) return get.call(this, k); if (k === 'mock_teacher') return pastor() || get.call(this, k); return k in mem ? mem[k] : get.call(this, k); };
  P.setItem = function (k, v) { if (!mine(this, k)) return set.call(this, k, v); mem[k] = String(v); };
  P.removeItem = function (k) { if (!mine(this, k)) return del.call(this, k); mem[k] = null; };

  /* 저장소: 읽기만 지나간다. 모르는 요청은 막는다 */
  var real = window.fetch.bind(window), READ = /^hs_(banners|birthdays|contacts|covers|docs_can|event|face_list|face_mine|faces|home_words|inbox|inbox_count|intros|keep_apart|lesson_editor|looks|me|meeting|notes|ok|page|pastor_post|pastor_posts|poll_anon|profile|retreat|retreat_can|serve|serve_family|serve_roster|serve_vers|sermon|staff|student_cards|student_contacts|teacher_list|vote_mine|vote_pick|vote_see)$/;
  var json = function (x, r) { return new Response(JSON.stringify(x), { status: r ? r.status : 200, headers: { 'content-type': 'application/json' } }); };
  function fams(R, own) { // 대가족 이름과 반. 글은 더 받지 않는다
    if (!R || !R.rooms) return own; var order = R.rooms.map(function (c) { return c.nm; }), L = R.leads || {}, out = window.RunnersTerm ? RunnersTerm.families(order, L).map(function (f) { return { name: f.name, cells: f.cells, lead: f.lead || null, mine: false }; }) : own;
    if (window.RunnersTerm) out.push({ name: '대가족 4', cells: ['섬김'], lead: L['대가족 4'] || null, mine: false, members: (R.people || []).filter(function (p) { return !p.cls; }).map(function (p) { return p.n; }) });
    return out;
  }
  window.fetch = async function (i, o) {
    var u = new URL(typeof i === 'string' ? i : i.url || String(i), location.href), m = ((o && o.method) || (i && i.method) || 'GET').toUpperCase(), p = u.pathname, n = (/\/rest\/v1\/rpc\/(\w+)$/.exec(p) || [])[1];
    if (!/\.supabase\.co$/.test(u.hostname) || p.indexOf('/auth/v1/') === 0) return real(i, o);
    var ok = n ? READ.test(n) : p.indexOf('/rest/v1/') === 0 ? m === 'GET' || m === 'HEAD' : p.indexOf('/storage/v1/') === 0 ? m === 'GET' || m === 'HEAD' || /\/object\/(sign|list)\//.test(p) : false;
    if (!ok) { if (!/access_log|hs_inbox_read/.test(p)) said(); return new Response('{"code":"PREVIEW","message":"preview"}', { status: 403, headers: { 'content-type': 'application/json' } }); }
    var r = await real(i, o); if (!r.ok || !/^hs_(me|notes|looks|sermon|pastor_posts?)$/.test(n || '')) return r;
    var x = await r.json();
    if (n === 'hs_me') { if (!x.invite) { end(); return json(x, r); } return json(Object.assign({}, x, { name: pastor() || '목사님', pastor: true, admin: true, invite: false }), r); }
    if (n === 'hs_notes') { var R = null; try { var g = await real(u.origin + '/rest/v1/rpc/hs_serve_roster', Object.assign({}, o, { body: '{}' })); R = g.ok ? await g.json() : null; } catch (e) {}
      x.pastor = true; x.cls = []; x.self = '목사님'; x.all = false; x.every = null; x.fams = fams(R, x.fams); x.list.forEach(function (y) { y.mine = y.cls === '목사님'; y.prayed = y.pastor; y.replies = (y.replies || []).filter(function (z) { return !z.only; }); y.replies.forEach(function (z) { z.mine = z.pastor; }); }); return json(x, r); } // 둘만 보는 한마디는 목사님도 못 보신다
    if (n === 'hs_sermon') { x.ok = true; x.write = x.duty = false; x.pop = null; x.work = x.work.filter(function (y) { return y.state === 'sent'; }); return json(x, r); }
    if (n === 'hs_looks') { x.forEach(function (y) { y.mine = false; }); return json(x, r); }
    if (x && typeof x === 'object' && 'can' in x) x.can = true; return json(x, r);
  };

  /* 맨 위 알림 줄 */
  var bar, t, said = function () { if (!bar || (navigator.userActivation && !navigator.userActivation.isActive)) return; var s = bar.querySelector('small'); clearTimeout(t); s.textContent = '미리보기라서 저장되지 않아요'; t = setTimeout(function () { s.textContent = NOTE; }, 3500); }, NOTE = '총무가 볼 수 있는 글만 나와요. 목사님께는 더 보여요';
  function draw() {
    bar = document.createElement('div'); bar.id = 'pl-bar'; bar.innerHTML = '<span><b>목사님 화면 미리보기</b><small role="status">' + NOTE + '</small></span><button type="button">끝내기</button>';
    var c = document.createElement('style'); c.textContent = '.r-backbar{top:var(--pl,56px)!important}#kn-toast{display:none!important}#pl-bar{position:sticky;top:0;z-index:9000;display:flex;align-items:center;gap:12px;padding:calc(8px + env(safe-area-inset-top)) 16px 8px;background:#1D2D4B;color:#fff;word-break:keep-all}#pl-bar span{flex:1;min-width:0}#pl-bar b{display:block;font-size:15px;line-height:1.35}#pl-bar small{display:block;font-size:13px;line-height:1.4;color:#D5DEEA}#pl-bar button{flex:none;min-height:44px;padding:0 16px;border:0;border-radius:12px;background:#fff;color:#1D2D4B;font:inherit;font-size:15px;font-weight:700}#pl-bar button:focus-visible{outline:3px solid #8FC1DF;outline-offset:2px}';
    document.head.append(c); document.body.prepend(bar); bar.querySelector('button').onclick = end; document.documentElement.style.setProperty('--pl', bar.offsetHeight + 'px');
    addEventListener('resize', function () { if (bar.offsetHeight) document.documentElement.style.setProperty('--pl', bar.offsetHeight + 'px'); });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-r-logout]')) { e.preventDefault(); e.stopImmediatePropagation(); end(); } }, true); // 미리보기에서 로그아웃은 끝내기
  }
  if (document.body) draw(); else document.addEventListener('DOMContentLoaded', draw);
})();
