/* 학생 상황과 기도제목: 적기, 보기, 기도했어요, 답 쓰기 (dashboard.html, prayer.html, pastor.html)
   누가 볼 수 있는지는 저장소가 정한다(hs_notes). 이 파일은 받은 것만 그린다. 이름은 적지 않는다 */
window.KidNotes = (function () {
  var D = null, me = '', changed = [], DKEY = 'nsdhs-kn-draft', box, cur;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var day = function (w) { return +w.slice(5, 7) + '/' + +w.slice(8, 10); };
  async function api() { return window.RunnersAuth || await RunnersNav.auth(); }
  async function rpc(n, a) { return (await api()).rpc(n, a); }
  var ALL = false, FROM = '2027-01-03'; // 보통은 최근 열 주, 지난 기록을 볼 때는 학기 처음부터
  function since() { if (ALL) return FROM; var d = new Date(Date.now() + 9 * 3600000); d.setUTCDate(d.getUTCDate() - 70); return d.toISOString().slice(0, 10); }
  async function load(name) { if (name) me = name; D = await rpc('hs_notes', { since: since() }); tell(); return D; }
  function more() { return !ALL && since() > FROM; }
  function loadAll() { if (!more()) return Promise.resolve(D); ALL = true; return load().catch(function (e) { ALL = false; throw e; }); }
  function tell() { changed.forEach(function (f) { try { f(D); } catch (e) { console.warn(e); } }); }
  function one(id) { return D && D.list.filter(function (n) { return n.id === +id; })[0]; }
  function mine(kid) { return D ? D.list.filter(function (n) { return n.mine && (n.student || '') === (kid || ''); }) : []; }
  /* 내가 아직 기도 표시를 하지 않은 남의 글. 최근 두 주 */
  function fresh() { if (!D) return []; var d = new Date(Date.now() + 9 * 3600000); d.setUTCDate(d.getUTCDate() - 14); var from = d.toISOString().slice(0, 10); return D.list.filter(function (n) { return !n.mine && !n.prayed && n.week >= from; }); }
  function famOf(cls) { return D && D.fams.filter(function (f) { return f.cells.indexOf(cls) >= 0; })[0]; }
  function range(f) { var a = f.cells.filter(function (c) { return /^\d+반$/.test(c); }), b = f.cells.filter(function (c) { return !/^\d+반$/.test(c); }); return (a.length > 1 ? a[0].replace('반', '') + '~' + a[a.length - 1] : a.join('')) + (b.length ? ', ' + b.join(', ') : ''); }

  /* 글을 함께 보는 분들. 반 없이 섬김만 맡은 대가족은 members가 온다 */
  function who(f) { return f.members ? f.name + ' 선생님들' : range(f) + ' 담임 선생님'; }

  /* 목사님 기도와 답, 대가족의 기도. 열지 않아도 글 바로 아래에 보인다 */
  /* slim: 첫 화면. 목사님 답은 그대로 보이고, 선생님들 답은 몇 개인지만 보이고 함께 기도 화면에서 읽는다 */
  function answer(n, slim) {
    var others = n.pray - (n.pastor ? 1 : 0), h = '', more = 0;
    if (n.pastor) h += '<div class="kn-p"><b>목사님이 기도하셨어요</b></div>';
    n.replies.forEach(function (r) { if (slim && !r.pastor) { more++; return; } h += '<div class="kn-r' + (r.pastor ? ' p' : '') + '"><b>' + (r.pastor ? '목사님' : esc(r.by) + ' 선생님') + '</b> ' + esc(r.body) + (r.mine ? ' <button type="button" data-kn-del="' + r.id + '">지우기</button>' : '') + '</div>'; });
    if (others > 0) h += '<div class="kn-c">' + names(n, others) + '이 기도했어요</div>';
    if (more) h += '<a class="kn-m" href="prayer.html' + (n.mine ? '#mine' : '') + '">선생님 답 ' + more + '개 보기 ›</a>';
    if (n.done) h = '<div><span class="ks-ok">응답받은 기도</span></div>' + h;
    return h ? '<div class="kn-a">' + h + '</div>' : '';
  }
  /* 기도한 선생님 이름. 저장소가 이름을 주지 않으면 수만 */
  function names(n, others) { var l = (n.prays || []).filter(function (x) { return !x.p; }).map(function (x) { return esc(x.n); }); return !l.length ? '선생님 ' + others + '명' : l.slice(0, 4).join(', ') + ' 선생님' + (l.length > 4 ? ' 외 ' + (l.length - 4) + '명' : ''); }
  /* 버튼 하나로 남기는 선생님의 안부와 그 그림 */
  var MOOD = { '잘 지냈어요': 'well', '조금 지쳤어요': 'tired', '기도가 필요해요': 'pray' };
  function mood(t) { return MOOD[t] ? '<img class="kn-mood" src="assets/run/mood/teacher-' + MOOD[t] + '.webp" width="288" height="288" alt="">' : ''; }
  function tag(n) { return n.fam ? '대가족까지' : '목사님께만'; }
  /* 함께 기도 카드 */
  function card(n, face, slim) {
    return '<div class="kn-card" data-kn="' + n.id + '"><div class="kn-h">' + (n.student ? face(n.student) : mood(n.body)) + '<span><b>' + esc(n.student || (n.by + ' 선생님')) + '</b><small>' + esc(n.cls) + (n.student ? ' · ' + esc(n.by) + ' 선생님' : ' · 선생님 기도제목') + ' · ' + day(n.week) + '</small></span></div>' +
      '<p class="kn-t">' + esc(n.body) + '</p>' + answer(n, slim) +
      (n.mine ? '' : '<div class="kn-b"><button type="button" class="kn-pray' + (n.prayed ? ' on' : '') + '" aria-pressed="' + !!n.prayed + '" data-kn-pray="' + n.id + '">' + (n.prayed ? '✓ 기도했어요' : '기도했어요') + '</button>' + (slim ? '' : '<button type="button" data-kn-reply="' + n.id + '">답 쓰기</button>') + '</div>') + '</div>';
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
    box.addEventListener('input', stash);
  }
  function stash() { if (cur.reply) return; var t = box.querySelector('textarea').value; keep(cur.key, t.trim() && (t !== cur.was || cur.fam !== cur.wasFam) ? { body: t, fam: cur.fam } : null); }
  function paint() {
    var f = famOf(cur.cls); box.querySelectorAll('[data-fam]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.fam === '1') === cur.fam)); });
    var w = box.querySelector('.kn-w'); if (w) w.innerHTML = cur.fam && f ? '<b>목사님과 ' + esc(who(f)) + '</b>이 함께 봐요' : '<b>목사님만</b> 보실 수 있어요';
  }
  /* o: { kid, cls, sub, face, week } 또는 { reply: 글번호 } */
  function open(o) {
    if (!box) make();
    var n, last, head, val = '', f;
    if (o.reply) { n = one(o.reply); if (!n) return; cur = { reply: n.id, was: '' }; head = '<span><b>답 쓰기</b><small>' + esc(n.by) + ' 선생님께</small></span>'; last = '<div class="kn-l"><b>' + esc(n.student || n.by + ' 선생님') + '</b> ' + esc(n.body) + '</div>'; }
    else {
      var all = mine(o.kid), now = all.filter(function (x) { return x.week === o.week; })[0], old = all.filter(function (x) { return x.week < o.week; })[0], d; f = famOf(o.cls);
      cur = { kid: o.kid || null, cls: o.cls, week: o.week, key: me + '|' + o.week + '|' + (o.kid || ''), was: now ? now.body : '', id: now && now.id, fam: now ? now.fam : !!f }; cur.wasFam = cur.fam; d = drafts()[cur.key];
      val = d ? d.body : cur.was; if (d) cur.fam = !!d.fam && !!f; // 처음에는 대가족까지. 대가족이 없는 반은 목사님께만
      head = (o.face || '') + '<span><b>' + esc(o.kid || '내 기도제목') + '</b><small>' + esc(o.sub || '') + '</small></span>';
      var prev = now && answer(now) ? now : old; last = prev ? '<div class="kn-l">' + (prev === now ? '' : '<b>' + day(prev.week) + '</b> ' + esc(prev.body)) + answer(prev) + '</div>' : '';
    }
    box.setAttribute('aria-label', o.reply ? '답 쓰기' : (o.kid || '내') + ' 상황과 기도제목');
    box.innerHTML = '<div class="kn-eh">' + head + '<button type="button" class="kn-x">닫기</button></div>' + last +
      '<label class="kn-ta"><small>' + (o.reply ? '답' : o.kid ? '요즘 상황과 기도제목' : '선생님의 기도제목') + '</small><textarea maxlength="' + (o.reply ? 500 : 1000) + '" placeholder="' + (o.reply ? '선생님께 전할 말을 적어 주세요' : o.kid ? '학교, 가정, 건강, 기도제목 등 요즘 상황을 적어 주세요' : '함께 기도하고 싶은 것을 적어 주세요') + '"></textarea></label>' +
      '<div class="kn-bar"><p class="kn-e" role="alert" hidden></p>' + (o.reply ? '<p>' + (n.fam ? '이 글을 보는 <b>대가족 선생님들</b>도 함께 봐요' : '<b>' + esc(n.by) + ' 선생님과 목사님만</b> 봐요') + '</p>' : '<p class="kn-w"></p>') +
      '<div>' + (o.reply ? '' : '<span class="kn-sg" role="group" aria-label="이 글을 누구와 나눌까요">' + (f ? '<button type="button" data-fam="1">대가족까지</button>' : '') + '<button type="button" data-fam="0">목사님께만</button></span>') + '<button type="button" class="kn-sv">' + (o.reply ? '보내기' : '저장') + '</button></div></div>';
    var t = box.querySelector('textarea'); t.value = val; if (!o.reply) paint();
    box.hidden = false; document.documentElement.classList.add('kn-on'); history.pushState({ kn: 1 }, ''); fit(); cur.from = document.activeElement;
    t.focus(); t.setSelectionRange(val.length, val.length); // 누른 그 순간에 불러야 아이폰에서도 키보드가 올라온다
  }
  function shut() { box.hidden = true; box.innerHTML = ''; document.documentElement.classList.remove('kn-on'); var f = cur && cur.from; cur = null; if (f && f.focus) try { f.focus({ preventScroll: true }); } catch (e) {} tell(); }
  function close() { if (history.state && history.state.kn) history.back(); else shut(); }
  function fail(t) { var e = box.querySelector('.kn-e'); e.textContent = t; e.hidden = false; }
  async function send() {
    var c = cur, t = box.querySelector('textarea').value.trim(), b = box.querySelector('.kn-sv'); if (b.disabled) return;
    if (!t && (c.reply || !c.id)) return fail('적은 글이 없어요.');
    if (!t && !confirm('글을 비우고 저장하면 지워져요. 지울까요?')) return;
    b.disabled = true; b.textContent = c.reply ? '보내는 중' : '저장 중';
    try {
      if (c.reply) await rpc('hs_note_reply', { note: c.reply, txt: t }); else { await rpc('hs_note_save', { kid: c.kid, wk: c.week, txt: t, to_fam: !!c.fam }); keep(c.key, null); }
    } catch (e) {
      console.warn(e); if (cur !== c) return; b.disabled = false; b.textContent = c.reply ? '보내기' : '저장';
      return fail(e.code === '42501' ? '지금은 저장할 수 없어요. 총무에게 알려 주세요.' : '저장하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.');
    }
    if (cur === c) close(); toast(!t ? '지웠어요' : c.reply ? '답을 보냈어요' : c.fam ? '저장했어요. 목사님과 대가족이 함께 봐요' : '저장했어요. 목사님께 전해져요');
    load().catch(function (e) { console.warn(e); toast('저장했어요. 화면을 다시 열면 보여요'); });
  }
  async function pray(id) {
    var n = one(id); if (!n || n.busy) return; var was = n.prayed; n.busy = 1; set(!was);
    try { await rpc('hs_note_pray', { note: n.id, yes: !was }); } catch (e) { console.warn(e); set(was); toast('표시하지 못했어요. 다시 눌러 주세요'); }
    delete n.busy;
    function set(v) { n.pray += v === n.prayed ? 0 : v ? 1 : -1; n.prayed = v; if (D.pastor) n.pastor = v; n.prays = (n.prays || []).filter(function (x) { return x.n !== me; }).concat(v ? [{ n: me, p: D.pastor }] : []); tell(); }
  }
  /* 지난 기도의 뒷이야기: 응답받았다고 표시하거나, 이번 주에도 이어서 기도를 부탁한다 */
  async function done(id, yes) { try { await rpc('hs_note_done', { note: +id, yes: yes }); await load(); toast(yes ? '응답받은 기도로 남겼어요' : '다시 기도할게요'); } catch (e) { console.warn(e); toast('저장하지 못했어요. 다시 눌러 주세요'); } }
  /* 버튼 하나로 남기는 안부. 다른 기기에서 이미 적은 글이 있으면 덮어쓰지 않고 그 글을 보여 준다 */
  async function quick(week, txt, fam, was) {
    try { await load(); var n = mine('').filter(function (x) { return x.week === week; })[0]; if ((n && n.body) !== was) return toast('이번 주에 적은 글이 있어요');
      await rpc('hs_note_save', { kid: null, wk: week, txt: txt, to_fam: !!fam }); await load(); toast(fam ? '목사님과 대가족이 함께 봐요' : '목사님만 보실 수 있어요');
    } catch (e) { console.warn(e); tell(); toast('저장하지 못했어요. 다시 눌러 주세요'); }
  }
  async function again(id, week) { var n = one(id); if (!n) return; try { await rpc('hs_note_save', { kid: n.student || null, wk: week, txt: n.body, to_fam: !!n.fam }); await load(); toast('이번 주에도 함께 기도할게요'); } catch (e) { console.warn(e); toast('저장하지 못했어요. 다시 눌러 주세요'); } }
  async function unreply(id) { if (!confirm('이 답을 지울까요?')) return; try { await rpc('hs_note_unreply', { reply: +id }); await load(); } catch (e) { console.warn(e); toast('지우지 못했어요. 다시 눌러 주세요'); } }
  var tt; function toast(t) { var e = document.getElementById('kn-toast'); if (!e) { e = document.createElement('div'); e.id = 'kn-toast'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2600); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-kn-pray],[data-kn-reply],[data-kn-del],[data-kn-done],[data-kn-again]'); if (!b) return;
    if (b.dataset.knDone) { b.disabled = true; return done(b.dataset.knDone, b.dataset.yes !== '0'); } if (b.dataset.knAgain) { b.disabled = true; return again(b.dataset.knAgain, b.dataset.week); }
    if (b.dataset.knPray) pray(b.dataset.knPray); else if (b.dataset.knReply) open({ reply: b.dataset.knReply }); else unreply(b.dataset.knDel);
  });
  return { more: more, loadAll: loadAll, load: load, data: function () { return D; }, on: function (f) { changed.push(f); }, mine: mine, fresh: fresh, famOf: famOf, range: range, who: who, done: done, again: again, quick: quick, moods: Object.keys(MOOD), mood: mood, answer: answer, card: card, tag: tag, open: open, draft: draft, toast: toast, rpc: rpc, esc: esc, day: day };
})();
