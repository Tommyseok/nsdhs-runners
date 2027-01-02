/* 한마디: 두 사람만 주고받는 말. 사람마다 모아 이어서 본다 (dashboard.html의 얼굴 창, alarms.html의 한마디 칸)
   저장소(hs_talks)가 내가 보낸 것과 받은 것만 준다. 읽음은 RunnersSeen의 letters 하나로 정하고, 저장되면 종의 수도 준다.
   쓰는 칸은 kid-notes.js의 것을 함께 쓴다. runners-seen.js와 kid-notes.js 다음에 부른다 */
window.Talks = (function () {
  var T = [], cbs = [], at = 0, E = KidNotes.esc, S = RunnersSeen, going = null, done = false, bad = false;
  function tell() { cbs.forEach(function (f) { try { f(); } catch (e) { console.warn(e); } }); }
  function load() {
    if (window.PastorLook) { done = true; return Promise.resolve(); } // 미리보기에서는 총무의 한마디를 보이지 않는다
    return going || (going = Promise.resolve(window.RunnersAuth || RunnersNav.auth()).then(function (A) { return A.rpc('hs_talks'); }).then(function (r) { T = Array.isArray(r) ? r : []; at = Date.now(); bad = false; }, function (e) { bad = true; console.warn('talks', e && e.code); }).then(function () { going = null; done = true; tell(); }));
  }
  function label(x) { return x.r === 'p' ? '목사님' : x.r === 'c' ? '부장집사님' : x.n + ' 선생님'; }
  function isNew(x) { return !x.mine && S.ok() && !S.has('letters', x.id); }
  /* 사람마다 하나. 가장 최근에 주고받은 분이 위 */
  function people() {
    var m = {}, l = []; T.forEach(function (x) { var p = m[x.w]; if (!p) l.push(p = m[x.w] = { w: x.w, n: x.n, r: x.r, name: label(x), items: [], fresh: 0 }); p.items.push(x); if (isNew(x)) p.fresh++; });
    l.forEach(function (p) { p.last = p.items[p.items.length - 1]; }); return l.sort(function (a, b) { return b.last.id - a.last.id; });
  }
  function person(k) { return people().filter(function (p) { return p.w === k || (k === '목사님' ? p.r === 'p' : p.n === k); })[0]; } // 번호나 이름으로
  var HOT = {}; // 이 화면에서 새로 읽은 말. 읽음이 된 뒤에도 어느 것이 새로 왔는지 보인다
  function seen(l) { l = l.filter(isNew).map(function (x) { HOT[x.id] = 1; return x.id; }); if (!l.length) return; S.mark('letters', l); RunnersNav.lessAlarm(l.length); setTimeout(tell, 0); }
  function read(k) { var p = person(k); if (p) seen(p.items); }
  var md = function (d) { return +d.slice(5, 7) + '월 ' + +d.slice(8) + '일'; };
  /* 글 하나와 그 아래 달린 한마디. 내가 쓴 글에는 여러 분의 말이, 다른 분의 글에는 나와 그분의 말만 온다(저장소가 그것만 준다) */
  function posts(k) {
    var m = {}, l = [], q = k && person(k); if (k && !q) return l;
    T.forEach(function (x) { if (q && x.w !== q.w) return; var p = m[x.note]; if (!p) l.push(p = m[x.note] = { id: x.note, own: x.own, about: x.about, week: x.week, who: x.own ? null : { w: x.w, n: x.n, r: x.r, name: label(x) }, items: [], fresh: 0 }); p.items.push(x); if (isNew(x)) p.fresh++; });
    l.forEach(function (p) { p.last = p.items[p.items.length - 1]; }); return l.sort(function (a, b) { return b.week < a.week ? -1 : b.week > a.week ? 1 : b.last.id - a.last.id; });
  }
  /* 글 아래 한마디. 사람마다 묶고, 묶음 끝에 답하기 하나 */
  function comments(p) {
    var g = [], m = {}; p.items.forEach(function (x) { if (!m[x.w]) g.push(m[x.w] = []); m[x.w].push(x); });
    return '<div class="tk">' + g.map(function (l) { var o = { w: l[0].w, n: l[0].n, r: l[0].r }, z = l[l.length - 1];
      return '<div class="tk-g">' + l.map(function (x, i) { var me = x.mine; return '<div class="tk-c' + (i && (p.own ? me : !me) ? ' re' : '') + '">' + (me ? '<span class="tk-me">나</span>' : face(o)) + '<div><b>' + (me ? '나' : E(label(x))) + '<small>' + md(x.day) + '</small>' + (isNew(x) || HOT[x.id] ? '<em>새 한마디</em>' : '') + '</b><p>' + E(x.body) + '</p>' + (me ? '<button type="button" data-kn-del="' + x.id + '">지우기</button>' : '') + (x === z ? '<button type="button" class="tk-r" data-tk="' + z.id + '">' + (z.mine ? '이어서 쓰기' : '답하기') + '</button>' : '') + '</div></div>'; }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function about(p) { return '<div class="tk-p"><b>' + (p.own ? '내가 적은 글' : E(p.who.name) + '이 적은 글') + '<small>' + md(p.week) + ' 주</small></b><p>' + E(p.about || '') + '</p></div>'; }
  function html(k, on) { return posts(k).sort(function (a, b) { return (b.id === on) - (a.id === on); }).map(function (p) { return (p.id === on ? '' : about(p)) + comments(p); }).join(''); } // on: 바로 위에 이미 보이는 글은 다시 적지 않는다
  function face(p) { var F = window.TeacherFaces, s = F ? p.r === 'p' ? F.pastor() : F.of(p.n) : ''; return s ? '<img class="tk-f" src="' + s + '" alt="">' : p.r === 'p' ? '<span class="tk-f ps"></span>' : '<svg class="tk-f" viewBox="0 0 76 76" aria-hidden="true"><rect width="76" height="76" fill="#E4EBEF"/><circle cx="38" cy="30" r="13" fill="#B3C3CC"/><path d="M12 76Q12 48 38 48Q64 48 64 76Z" fill="#B3C3CC"/></svg>'; }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tk]'), x = b && T.filter(function (x) { return x.id === +b.dataset.tk; })[0]; if (x) KidNotes.open({ talk: { id: x.id, name: label(x), body: x.body, mine: x.mine } }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && at && Date.now() - at > 60000) load(); });
  S.on(tell);
  return { load: load, on: function (f) { cbs.push(f); }, all: function () { return T; }, people: people, person: person, isNew: isNew, read: read, seen: seen, posts: posts, comments: comments, html: html, face: face, label: label, ready: function () { return done; }, bad: function () { return bad; }, fresh: function () { return T.filter(isNew).length; } };
})();
