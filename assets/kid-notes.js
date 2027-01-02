/* 학생 상황과 기도제목: 적기, 보기, 기도했어요, 답 쓰기, 아이 상태 (dashboard.html, attendance.html, prayer.html, pastor.html)
   누가 볼 수 있는지는 저장소가 정한다(hs_notes). 이 파일은 받은 것만 그린다. 이름은 적지 않는다 */
window.KidNotes = (function () {
  var D = null, L = null, me = '', changed = [], DKEY = 'nsdhs-kn-draft', box, cur;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var day = function (w) { return +w.slice(5, 7) + '/' + +w.slice(8, 10); };
  async function api() { return window.RunnersAuth || await RunnersNav.auth(); }
  async function rpc(n, a) { return (await api()).rpc(n, a); }
  var ALL = false, FROM = '2027-01-03'; // 보통은 최근 열 주, 지난 기록을 볼 때는 학기 처음부터
  function since() { if (ALL) return FROM; var d = new Date(Date.now() + 9 * 3600000); d.setUTCDate(d.getUTCDate() - 70); return d.toISOString().slice(0, 10); }
  async function load(name) { if (name) me = name; var s = since(), g = await Promise.all([rpc('hs_notes', { since: s }), rpc('hs_looks', { since: s }).catch(function (e) { console.warn('looks', e); return null; })]); D = g[0]; L = Array.isArray(g[1]) ? g[1] : null; tell(); return D; }
  function more() { return !ALL && since() > FROM; }
  function loadAll() { if (!more()) return Promise.resolve(D); ALL = true; return load().catch(function (e) { ALL = false; throw e; }); }
  function tell() { changed.forEach(function (f) { try { f(D); } catch (e) { console.warn(e); } }); }
  function one(id) { return D && D.list.filter(function (n) { return n.id === +id; })[0]; }
  function mine(kid) { return D ? D.list.filter(function (n) { return n.mine && (n.student || '') === (kid || ''); }) : []; }
  /* 내가 아직 기도 표시를 하지 않은 남의 글. 최근 두 주 */
  function fresh() { if (!D) return []; var d = new Date(Date.now() + 9 * 3600000); d.setUTCDate(d.getUTCDate() - 14); var from = d.toISOString().slice(0, 10); return D.list.filter(function (n) { return !n.mine && !n.prayed && n.week >= from; }); }
  var LAST = 0;
  /* 새 글 몇 개와, 방금 기도했어요를 누른 글. 누르자마자 사라지면 답을 쓸 수 없어서 그 자리에 둔다 */
  function justPrayed(list, max, not) { var a = list.slice(0, max), n = LAST && one(LAST); return n && n.prayed && !(not && not(n)) && a.indexOf(n) < 0 ? [n].concat(a) : a; }
  function famOf(cls) { return D && D.fams.filter(function (f) { return f.cells.indexOf(cls) >= 0; })[0]; }
  /* 내 대가족의 글인지. 대가족장이 다른 대가족의 반을 맡으면 대가족이 둘이고, 이끄는 대가족이 먼저 온다 */
  function near(n) { return !D || D.pastor || (D.fams.length < 2 && !D.all) || D.fams[0].cells.indexOf(n.cls) >= 0; }
  function range(f) { var a = f.cells.filter(function (c) { return /^\d+반$/.test(c); }), b = f.cells.filter(function (c) { return !/^\d+반$/.test(c); }); return (a.length > 1 ? a[0].replace('반', '') + '~' + a[a.length - 1] : a.join('')) + (b.length ? ', ' + b.join(', ') : ''); }

  /* 부르는 말: 부장과 목사님은 맡은 이름으로 */
  function role(n) { try { var t = TEACHERS.find(function (x) { return x.name === n; }); return t ? t.position || t.role || '' : ''; } catch (e) { return ''; } }
  function chief(n) { return role(n) === '부장집사'; }
  function hon(n) { return role(n) === '목사' ? '목사님' : n + (chief(n) ? ' 부장집사님' : ' 선생님'); }
  /* 글을 함께 보는 분들. 반 없이 섬김만 맡은 대가족은 members가 온다 */
  function who(f) { return f.members ? f.name + ' 선생님들' : range(f) + ' 담임 선생님'; }

  /* ---------- 아이 상태와 못 온 이유: 단추 하나로 남긴다. 글과 같은 분들만 본다(hs_looks). L이 null이면 불러오지 못한 것 ---------- */
  var LOOK = { well: '괜찮아 보여요', tired: '힘들어 보여요', worry: '걱정돼요', sick: '아팠어요', busy: '일정이 있었어요', silent: '연락이 안 됐어요' }, LQ = {};
  function kinds(st) { return st === 'absent' ? ['sick', 'busy', 'silent'] : st ? ['well', 'tired', 'worry'] : []; }
  function look(kid, week) { return (L || []).filter(function (x) { return x.mine && x.student === kid && x.week === week; })[0]; }
  /* 출석과 어긋난 상태는 보이지 않는다 */
  function lookText(kid, week, st) { var x = look(kid, week); return x && kinds(st).indexOf(x.look) >= 0 ? LOOK[x.look] : ''; }
  /* 대가족의 다른 반 아이 상태. 저장소가 함께 보기로 한 것만 준다 */
  function famLook(kid, cls, week, st) { var x = (L || []).filter(function (y) { return !y.mine && y.fam && y.student === kid && y.cls === cls && y.week === week; })[0]; return x && kinds(st).indexOf(x.look) >= 0 ? LOOK[x.look] : ''; }
  function looks(kid, week, st) {
    if (!L || !st) return ''; var x = look(kid, week), away = st === 'absent';
    return '<div class="kl-g" role="group" aria-label="' + esc(kid) + (away ? ' 못 온 이유' : ' 상태') + '">' + kinds(st).map(function (k) { return '<button type="button" data-look="' + k + '" aria-pressed="' + !!(x && x.look === k) + '">' + '<img src="assets/run/mood/kid-' + k + '.webp" width="288" height="288" alt="">' + '<span>' + LOOK[k] + '</span></button>'; }).join('') + '</div>';
  }
  /* 먼저 화면을 바꾸고 차례로 보낸다. 실패하면 마지막으로 저장된 것으로 되돌린다 */
  function setLook(kid, cls, week, v, fam) {
    if (!L) return Promise.resolve(); var key = week + '|' + kid, old = look(kid, week), n = mine(kid).filter(function (x) { return x.week === week; })[0], q = LQ[key] = LQ[key] || { p: Promise.resolve(), n: 0, ok: old }, no = ++q.n;
    if (fam === undefined) fam = n ? n.fam : old ? old.fam : !!famOf(cls);
    put(v ? { student: kid, cls: cls, week: week, look: v, fam: fam, by: me, mine: true } : null);
    function put(x) { L = L.filter(function (y) { return !(y.mine && y.student === kid && y.week === week); }).concat(x ? [x] : []); tell(); }
    return q.p = q.p.then(async function () {
      if (no !== q.n) return; var now = look(kid, week);
      try { await rpc('hs_look_save', { kid: kid, wk: week, look: v || null, to_fam: !!fam }); q.ok = now; }
      catch (e) { console.warn(e); if (no === q.n) { put(q.ok); toast('저장하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요'); } }
    });
  }
  /* 출석을 바꾸면 맞지 않는 상태는 지운다 */
  function fitLook(kid, cls, week, st) { var x = look(kid, week); if (x && kinds(st).indexOf(x.look) < 0) setLook(kid, cls, week, null); }
  /* 글 없이 상태만 남긴 것. test로 고른다 */
  function lookRows(test, face) {
    return (L || []).filter(function (x) { return test(x) && !(D && D.list.some(function (n) { return n.student === x.student && n.week === x.week && n.by === x.by; })); }).map(function (x) { return '<div class="kn-card"><div class="kn-h">' + face(x.student) + '<span><b>' + esc(x.student) + '</b><small>' + esc(x.cls) + ' · ' + esc(hon(x.by)) + ' · ' + day(x.week) + '</small></span><em class="kl-t">' + LOOK[x.look] + '</em></div></div>'; }).join('');
  }
  var PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20zM14.5 6l3.5 3.5"/></svg>';
  /* 더 적기: 안 적어도 된다는 것이 보이게 권한다 */
  function writeBtn(st, t) { return '<button type="button" class="kl-b" data-write><i>' + PEN + '</i><span><b>' + (t || '이야기 적기') + '</b></span></button>'; }
  /* 연락: 어디서나 전화와 문자 그림 */
  function call(no, name) {
    var t = String(no || '').replace(/[^\d+]/g, ''); if (!t) return '';
    return '<div class="kn-call"><a href="tel:' + t + '" aria-label="' + esc(name) + ' 전화">' + ico('M5 4h3.6l1.7 4.4-2.1 1.5a11 11 0 0 0 5.9 5.9l1.5-2.1L20 15.4V19a1.6 1.6 0 0 1-1.7 1.6A15.7 15.7 0 0 1 3.4 5.7 1.6 1.6 0 0 1 5 4z') + '</a><a href="sms:' + t + '" aria-label="' + esc(name) + ' 문자">' + ico('M4 5h16v11.5h-8.5L7 20.5v-4H4z') + '</a></div>';
  }
  function ico(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  /* 화면 안에서 바로 적을 때 쓰는 저장 (attendance.html) */
  async function save(o) { var x = look(o.kid, o.week); if (o.txt || o.had) await rpc('hs_note_save', { kid: o.kid, wk: o.week, txt: o.txt, to_fam: !!o.fam }); if (x && x.fam !== !!o.fam) await setLook(o.kid, x.cls, o.week, x.look, !!o.fam); keep(me + '|' + o.week + '|' + o.kid, null); await load().catch(function (e) { console.warn(e); }); }
  function keepDraft(kid, week, v) { keep(me + '|' + week + '|' + kid, v); }

  /* 목사님 기도와 답, 대가족의 기도. 열지 않아도 글 바로 아래에 보인다 */
  /* slim: 첫 화면. 목사님 답은 그대로 보이고, 선생님들 답은 몇 개인지만 보이고 함께 기도 화면에서 읽는다 */
  function answer(n, slim) {
    var others = n.pray - (n.pastor ? 1 : 0) - (n.prayed && !(D && D.pastor) ? 1 : 0), h = '', more = 0, my = n.mine && !n.student ? '나를 위해 ' : '함께 ';
    if (n.pastor) h += '<div class="kn-p"><b>목사님이 ' + my + '기도하고 있어요</b></div>';
    if (!n.student) { var k = n.replies.length; if (k) h += '<a class="kn-m" href="alarms.html#talk">' + (n.mine ? '한마디 ' + k + '개 보기' : '내가 보낸 한마디 보기') + ' ›</a>'; } // 한마디는 소식함 한 곳에서 읽는다
    else n.replies.forEach(function (r) { if (slim && !r.pastor && !(r.only && r.mine)) { more++; return; } h += '<div class="kn-r' + (r.pastor ? ' p' : '') + '"><b>' + (r.only && r.mine ? '내가 전한 말' : r.pastor ? '목사님' : esc(hon(r.by))) + '</b> ' + esc(r.body) + (r.only ? ' <small class="kn-only">선생님께만</small>' : '') + (r.mine ? ' <button type="button" data-kn-del="' + r.id + '">지우기</button>' : '') + '</div>'; });
    if (others > 0) h += '<div class="kn-c">' + names(n, others) + '이 ' + my + '기도하고 있어요</div>';
    if (more) h += '<a class="kn-m" href="prayer.html' + (n.mine ? '#mine' : '') + '">선생님 답 ' + more + '개 보기 ›</a>';
    if (n.done) h = '<div><span class="ks-ok">응답받은 기도</span></div>' + h;
    return h ? '<div class="kn-a">' + h + '</div>' : '';
  }
  /* 기도한 선생님 이름. 저장소가 이름을 주지 않으면 수만 */
  function names(n, others) { var l = (n.prays || []).filter(function (x) { return !x.p && x.n !== me; }).map(function (x) { return x.n; }), c = l.filter(chief), a = l.filter(function (n) { return !chief(n); }); return !l.length ? '선생님 ' + others + '명' : (c.length ? '부장집사님' + (a.length ? ', ' : '') : '') + (a.length ? esc(a.slice(0, 4).join(', ')) + ' 선생님' + (a.length > 4 ? ' 외 ' + (a.length - 4) + '명' : '') : ''); }
  /* 버튼 하나로 남기는 선생님의 안부와 그 그림 */
  var MOOD = { '잘 지냈어요': 'well', '조금 지쳤어요': 'tired', '기도가 필요해요': 'pray' };
  function mood(t) { return MOOD[t] ? '<img class="kn-mood" src="assets/run/mood/teacher-' + MOOD[t] + '.webp" width="288" height="288" alt="">' : ''; }
  /* 고른 안부. 글을 적어도 남는다. 안부와 글을 따로 두기 전(2027-01-02)의 글에는 없을 수 있다 */
  function moodOf(n) { return !n || n.student ? '' : MOOD[n.mood] ? n.mood : MOOD[n.body] ? n.body : ''; }
  function words(n) { return n && !MOOD[n.body] ? n.body : ''; }
  function greet(n) { var m = moodOf(n); return m === '잘 지냈어요' || (m === '조금 지쳤어요' && !words(n)); } // 기도제목이 아니라 안부로 세는 것
  function tag(n) { return n.fam ? '대가족까지' : '목사님께만'; }
  function seen(n) { var x = n.student && (L || []).filter(function (y) { return y.student === n.student && y.week === n.week && y.by === n.by; })[0]; return x ? '<em class="kl-t">' + LOOK[x.look] + '</em>' : ''; }
  /* 선생님의 안부와 기도제목에 선생님이 남기는 말은 그 선생님께만 간다. 목사님 답과 아이 글의 답은 그대로 함께 본다 */
  function toOne(n) { return !n.student; } // 선생님 글에 보내는 말은 목사님 것도 받는 분만 본다(총무 1/2)
  /* 함께 기도 카드 */
  function card(n, face, slim) {
    return '<div class="kn-card" data-kn="' + n.id + '"><div class="kn-h">' + (n.student ? face(n.student) : mood(moodOf(n))) + '<span><b>' + esc(n.student || hon(n.by)) + '</b><small>' + (n.cls === '목사님' ? '이번 주 안부' : n.lead ? '대가족장' : esc(n.cls)) + (n.student ? ' · ' + esc(hon(n.by)) : n.cls === '목사님' ? '' : MOOD[n.body] ? ' · 선생님 안부' : moodOf(n) ? ' · ' + moodOf(n) : ' · 선생님 기도제목') + ' · ' + day(n.week) + '</small></span>' + seen(n) + '</div>' +
      '<p class="kn-t">' + esc(n.body) + '</p>' + answer(n, slim) +
      (n.mine ? '' : '<div class="kn-b"><button type="button" class="kn-pray' + (n.prayed ? ' on' : '') + '" aria-pressed="' + !!n.prayed + '" data-kn-pray="' + n.id + '">' + (n.prayed ? '✓ 내가 기도하고 있어요' : '기도할게요') + '</button>' + (D.pastor || (n.prayed && !toOne(n)) ? '<button type="button" data-kn-reply="' + n.id + '">' + (toOne(n) ? '한마디 보내기' : '답 쓰기') + '</button>' : '') + '</div>' + (n.prayed && toOne(n) && !D.pastor ? '<button type="button" class="kn-tell" data-kn-reply="' + n.id + '">' + (n.replies.some(function (r) { return r.mine; }) ? '한마디 더 보내기' : '한마디 보내기') + '<small>(' + (n.cls === '목사님' ? '목사님' : '선생님') + '께만 전달됩니다)</small></button>' : '')) + '</div>';
  }

  /* ---------- 쓰던 글: 저장하지 않고 닫아도 이 기기에 남는다 (2주) ---------- */
  function drafts() { try { var o = JSON.parse(localStorage.getItem(DKEY)) || {}, t = Date.now(); Object.keys(o).forEach(function (k) { if (t - o[k].at > 12096e5) delete o[k]; }); return o; } catch (e) { return {}; } }
  function keep(k, v) { try { var o = drafts(); if (v) o[k] = Object.assign({ at: Date.now() }, v); else delete o[k]; if (Object.keys(o).length) localStorage.setItem(DKEY, JSON.stringify(o)); else localStorage.removeItem(DKEY); } catch (e) {} }
  function draft(kid, week) { return drafts()[me + '|' + week + '|' + (kid || '')]; }

  /* ---------- 적는 화면: 키보드 위에 나누기와 저장이 붙는다 ---------- */
  function fit() { if (!box || box.hidden) return; var v = window.visualViewport; box.style.top = (v ? v.offsetTop : 0) + 'px'; box.style.height = (v ? v.height : innerHeight) + 'px'; }
  function make() {
    box = document.createElement('div'); box.className = 'kn-ed'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.append(box);
    if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); } addEventListener('resize', fit);
    addEventListener('popstate', function () { if (!box.hidden) shut(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    box.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); }); // 누르는 동안 키보드가 내려가지 않게
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.fam) { cur.fam = b.dataset.fam === '1'; paint(); stash(); } else if (b.className === 'kn-x') close(); else if (b.className === 'kn-sv') send();
    });
    box.addEventListener('input', function () { grow(); stash(); });
  }
  /* 적는 칸은 다섯 줄로 시작해 적는 만큼 늘어난다. 화면보다 길어지면 칸 안에서 움직인다 */
  function grow() { var t = box.querySelector('textarea'); t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight, 144) + 'px'; }
  function stash() { if (cur.reply) return; var t = box.querySelector('textarea').value; keep(cur.key, t.trim() && (t !== cur.was || cur.fam !== cur.wasFam) ? { body: t, fam: cur.fam } : null); }
  function paint() {
    var f = famOf(cur.cls); box.querySelectorAll('[data-fam]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.fam === '1') === cur.fam)); });
    var w = box.querySelector('.kn-w'); if (w) w.innerHTML = D && D.pastor && !cur.kid ? '<b>고등부 선생님들</b>이 함께 봐요.' : cur.fam && f ? '<b>' + esc(both(f)) + '</b>이 함께 봐요.' + (cur.kid ? ' 반이 바뀌면 새 담임 선생님도 봐요.' : ' 다른 선생님들께는 보이지 않아요.') : '<b>목사님만</b> 보실 수 있어요.' + (!f ? '' : cur.kid ? ' 대가족 선생님들께는 보이지 않아요.' : ' 대가족 선생님들께는 안부도 보이지 않아요.'); // 안부와 글은 한 줄에 저장되어 함께 가려진다
  }
  /* 누가 볼지: 둘을 나란히 두고 고른다 */
  function seg(f, fam) { if (D && D.pastor) return ''; var b = function (v, t) { return '<button type="button" data-fam="' + v + '" aria-pressed="' + ((v === '1') === !!fam) + '">' + t + '</button>'; }; return '<span class="kn-sg" role="group" aria-label="누가 볼까요">' + (f ? b('1', '대가족까지') : '') + b('0', '목사님께만') + '</span>'; }
  var US = '목사님, 부장집사님, 대가족';
  function both(f) { return (D && D.all ? '목사님과 ' : '목사님, 부장집사님, ') + who(f); } // 대가족까지 나눈 글은 부장도 본다(총무 1/2)
  function seeText(f, fam) { return D && D.pastor ? '고등부 선생님들이 함께 봐요' : f && fam ? (D && D.all ? '목사님과 대가족' : US) + '이 함께 봐요' : '목사님만 보실 수 있어요'; }
  /* o: { kid, cls, sub, face, week } 또는 { reply: 글번호 } */
  function open(o) {
    if (!box) make();
    var n, last, head, val = '', f;
    if (o.talk) { o.reply = o.talk.id; cur = { reply: o.talk.id, talk: true, was: '', one: true, to: o.talk.name }; head = '<span><b>한마디</b><small>' + esc(o.talk.name) + '께</small></span>'; last = '<div class="kn-l"><b>' + (o.talk.mine ? '내가 보낸 말' : esc(o.talk.name)) + '</b> ' + esc(o.talk.body) + '</div>'; }
    else if (o.reply) { n = one(o.reply); if (!n) return; cur = { reply: n.id, was: '', one: toOne(n), to: hon(n.by) }; head = '<span><b>' + (cur.one ? '한마디' : '답 쓰기') + '</b><small>' + esc(hon(n.by)) + '께</small></span>'; last = '<div class="kn-l"><b>' + esc(n.student || hon(n.by)) + '</b> ' + esc(n.body) + '</div>'; }
    else {
      var all = mine(o.kid), now = all.filter(function (x) { return x.week === o.week; })[0], old = all.filter(function (x) { return x.week < o.week; })[0], d; f = famOf(o.cls);
      cur = { kid: o.kid || null, cls: o.cls, week: o.week, key: me + '|' + o.week + '|' + (o.kid || ''), was: !now ? '' : o.kid ? now.body : words(now), mood: moodOf(now), id: now && now.id, fam: now ? now.fam : !!f }; if (!now && o.fam === false) cur.fam = false; cur.wasFam = cur.fam; d = drafts()[cur.key];
      val = d ? d.body : cur.was; if (d) cur.fam = !!d.fam && !!f; // 처음에는 대가족까지. 대가족이 없는 반은 목사님께만
      head = (o.face || '') + '<span><b>' + esc(o.kid || '내 기도제목') + '</b><small>' + esc(o.sub || '') + '</small></span>';
      var prev = now && answer(now) ? now : old; last = prev ? '<div class="kn-l">' + (prev === now ? '' : '<b>' + day(prev.week) + '</b> ' + esc(prev.body)) + answer(prev) + '</div>' : '';
    }
    box.setAttribute('aria-label', o.reply ? (cur.one ? '한마디' : '답 쓰기') : (o.kid || '내') + ' 상황과 기도제목');
    box.innerHTML = '<div class="kn-eh">' + head + '<button type="button" class="kn-x">닫기</button></div>' + last +
      '<label class="kn-ta"><small>' + (o.reply ? (cur.one ? '전할 말' : '답') : o.kid ? '요즘 상황과 기도제목' : '선생님의 기도제목') + '</small><textarea maxlength="' + (o.reply ? 500 : 1000) + '" placeholder="' + (o.reply ? '전할 말을 적어 주세요' : o.kid ? '학교, 가정, 건강, 기도제목 등 요즘 상황을 적어 주세요' : '함께 기도하고 싶은 것을 적어 주세요') + '"></textarea></label>' +
      '<div class="kn-bar"><p class="kn-e" role="alert" hidden></p>' + (o.reply ? '<p>' + (cur.one ? '(이 한마디는 <b>' + esc(cur.to) + '께만</b> 전달됩니다)' : n.fam ? '이 글을 보는 <b>대가족 선생님들과 부장집사님</b>도 함께 봐요' : '<b>' + esc(hon(n.by)) + '과 목사님만</b> 봐요') + '</p>' : (f && !(D && D.pastor) ? '<h3 class="kn-q">나누신 이야기를 어디까지 공유할까요?</h3>' : '') + '<p class="kn-w"></p>') +
      '<div>' + (o.reply ? '' : seg(f)) + '<button type="button" class="kn-sv">' + (o.reply ? '보내기' : '저장') + '</button></div></div>';
    var t = box.querySelector('textarea'); t.value = val; if (!o.reply) paint();
    box.hidden = false; document.documentElement.classList.add('kn-on'); history.pushState({ kn: 1 }, ''); grow(); fit(); cur.from = document.activeElement;
    t.focus(); t.setSelectionRange(val.length, val.length); // 누른 그 순간에 불러야 아이폰에서도 키보드가 올라온다
  }
  function shut() { box.hidden = true; box.innerHTML = ''; document.documentElement.classList.remove('kn-on'); var f = cur && cur.from; cur = null; if (f && f.focus) try { f.focus({ preventScroll: true }); } catch (e) {} tell(); }
  function close() { if (history.state && history.state.kn) history.back(); else shut(); }
  function fail(t) { var e = box.querySelector('.kn-e'); e.textContent = t; e.hidden = false; }
  async function send() {
    var c = cur, t = box.querySelector('textarea').value.trim(), b = box.querySelector('.kn-sv'); if (b.disabled) return;
    if (!t && (c.reply || !c.id)) return fail('적은 글이 없어요.');
    if (!t && c.mood ? c.was && !confirm('글을 지울까요? 고르신 안부는 남아요.') : !t && !confirm('글을 비우고 저장하면 지워져요. 지울까요?')) return;
    b.disabled = true; b.textContent = c.reply ? '보내는 중' : '저장 중';
    try {
      if (c.reply) await (c.talk ? rpc('hs_talk_answer', { talk: c.reply, txt: t }) : rpc(c.one ? 'hs_note_tell' : 'hs_note_reply', { note: c.reply, txt: t })); else { await rpc('hs_note_save', { kid: c.kid, wk: c.week, txt: t || c.mood || '', to_fam: !!c.fam }); var k = c.kid && t && look(c.kid, c.week); if (k && k.fam !== !!c.fam) setLook(c.kid, c.cls, c.week, k.look, !!c.fam); keep(c.key, null); }
    } catch (e) {
      console.warn(e); if (cur !== c) return; b.disabled = false; b.textContent = c.reply ? '보내기' : '저장';
      return fail(e.code === '42501' ? '지금은 저장할 수 없어요. 총무에게 알려 주세요.' : '저장하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.');
    }
    if (cur === c) close(); toast(!t ? '지웠어요' : c.one ? c.to + '께 전했어요' : c.reply ? '답을 보냈어요' : D && D.pastor ? '저장했어요. 선생님들이 함께 봐요' : c.fam ? '저장했어요. ' + US + '이 함께 봐요' : '저장했어요. 목사님께 전해져요');
    if (c.one && window.Talks) Talks.load(); if (D) load().catch(function (e) { console.warn(e); toast('저장했어요. 화면을 다시 열면 보여요'); });
  }
  async function pray(id) {
    var n = one(id); if (!n || n.busy) return; var was = n.prayed; LAST = was ? 0 : n.id; n.busy = 1; set(!was);
    try { await rpc('hs_note_pray', { note: n.id, yes: !was }); } catch (e) { console.warn(e); set(was); toast('표시하지 못했어요. 다시 눌러 주세요'); }
    delete n.busy;
    function set(v) { n.pray += v === n.prayed ? 0 : v ? 1 : -1; n.prayed = v; if (D.pastor) n.pastor = v; n.prays = (n.prays || []).filter(function (x) { return x.n !== me; }).concat(v ? [{ n: me, p: D.pastor }] : []); tell(); }
  }
  /* 지난 기도의 뒷이야기: 응답받았다고 표시하거나, 이번 주에도 이어서 기도를 부탁한다 */
  async function done(id, yes) { try { await rpc('hs_note_done', { note: +id, yes: yes }); await load(); toast(yes ? '응답받은 기도로 남겼어요' : '다시 기도할게요'); } catch (e) { console.warn(e); toast('저장하지 못했어요. 다시 눌러 주세요'); } }
  /* 버튼 하나로 남기는 안부. 다른 기기에서 이미 적은 글이 있으면 덮어쓰지 않고 그 글을 보여 준다 */
  async function quick(week, txt, fam, was) {
    try { await load(); var n = mine('').filter(function (x) { return x.week === week; })[0]; if ((n && n.body) !== was) return toast('이번 주에 적은 글이 있어요');
      await rpc('hs_note_save', { kid: null, wk: week, txt: txt, to_fam: !!fam }); await load(); toast(!txt ? '지웠어요' : was && was !== txt ? '바꿨어요' : D.pastor ? '선생님들이 함께 봐요' : fam ? US + '이 함께 봐요' : '목사님만 보실 수 있어요');
    } catch (e) { console.warn(e); tell(); toast('저장하지 못했어요. 다시 눌러 주세요'); }
  }
  /* 글은 그대로 두고 안부만 바꾼다 */
  async function setMood(week, m) { try { await rpc('hs_note_mood', { wk: week, m: m }); await load(); toast('안부를 바꿨어요'); } catch (e) { console.warn(e); tell(); toast('저장하지 못했어요. 다시 눌러 주세요'); } }
  async function again(id, week) { var n = one(id); if (!n) return; try { await rpc('hs_note_save', { kid: n.student || null, wk: week, txt: n.body, to_fam: !!n.fam }); await load(); toast('이번 주에도 함께 기도할게요'); } catch (e) { console.warn(e); toast('저장하지 못했어요. 다시 눌러 주세요'); } }
  async function unreply(id) { if (!confirm('이 글을 지울까요?')) return; try { await rpc('hs_note_unreply', { reply: +id }); if (window.Talks) await Talks.load(); if (D) await load(); } catch (e) { console.warn(e); toast('지우지 못했어요. 다시 눌러 주세요'); } }
  var tt; function toast(t) { var e = document.getElementById('kn-toast'); if (!e) { e = document.createElement('div'); e.id = 'kn-toast'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2600); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-kn-pray],[data-kn-reply],[data-kn-del],[data-kn-done],[data-kn-again]'); if (!b) return;
    if (b.dataset.knDone) { b.disabled = true; return done(b.dataset.knDone, b.dataset.yes !== '0'); } if (b.dataset.knAgain) { b.disabled = true; return again(b.dataset.knAgain, b.dataset.week); }
    if (b.dataset.knPray) pray(b.dataset.knPray); else if (b.dataset.knReply) open({ reply: b.dataset.knReply }); else unreply(b.dataset.knDel);
  });
  return { hon: hon, chief: chief, moodOf: moodOf, words: words, greet: greet, setMood: setMood, near: near, seg: seg, seeText: seeText, look: look, looks: looks, lookText: lookText, famLook: famLook, setLook: setLook, fitLook: fitLook, lookRows: lookRows, writeBtn: writeBtn, call: call, justPrayed: justPrayed, save: save, keepDraft: keepDraft, pen: PEN, hasLooks: function () { return !!L; }, more: more, loadAll: loadAll, load: load, data: function () { return D; }, on: function (f) { changed.push(f); }, mine: mine, fresh: fresh, famOf: famOf, range: range, who: who, done: done, again: again, quick: quick, moods: Object.keys(MOOD), mood: mood, answer: answer, card: card, tag: tag, open: open, draft: draft, toast: toast, rpc: rpc, esc: esc, day: day };
})();
