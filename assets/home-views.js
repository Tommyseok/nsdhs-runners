/* 홈, 선생님, 학생, 일정: dashboard.html을 네 화면으로 나눈다. 어느 화면인지는 주소의 #으로 정한다
   선생님 화면은 내가 가운데 있고 대가족 선생님과 목사님이 둘레에 있다. 누가 나를 위해 기도하는지와 나에게 온 말이 먼저 보인다
   받은 것만 그린다. 누가 무엇을 볼 수 있는지는 저장소가 정한다. 이름은 적지 않는다 */
window.Views = (function () {
  const NAMES = { home: '홈', teachers: '선생님', students: '학생', calendar: '일정', journey: '돌아보기' }, root = document.getElementById('app-root'), $ = id => document.getElementById(id), E = s => KidNotes.esc(s);
  const SEEN = RunnersSeen, NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const HANDS = '<svg class="v-hands" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.5 2.6C10.3 2.5 9.7 3.4 9.5 4.5L8.5 10.3C8.3 11.4 7.8 12.2 7 13L4.4 15.4L8.3 20L10.6 17.8C11.2 17.2 11.5 16.6 11.5 15.7Z"/><path d="M12.5 2.6C13.7 2.5 14.3 3.4 14.5 4.5L15.5 10.3C15.7 11.4 16.2 12.2 17 13L19.6 15.4L15.7 20L13.4 17.8C12.8 17.2 12.5 16.6 12.5 15.7Z"/><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3.2 16.6L7.1 21.2"/><path d="M20.8 16.6L16.9 21.2"/></g></svg>';
  const line = (d, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const MAIL = 'M3.5 6H20.5V18.5H3.5ZM4 6.5L12 13L20 6.5', CHECK = 'M5.5 12.5L10 17L18.5 7.5';
  /* 안부를 나누지 않은 선생님: 얼굴 없는 그림. 안 적은 것인지 목사님께만 나눈 것인지는 드러내지 않는다 */
  const BLANK = '<svg class="v-f" viewBox="0 0 76 76" aria-hidden="true"><rect width="76" height="76" fill="#E4EBEF"/><circle cx="38" cy="30" r="13" fill="#B3C3CC"/><path d="M12 76Q12 48 38 48Q64 48 64 76Z" fill="#B3C3CC"/></svg>', DRAWN = '<span class="v-f v-ps"></span>';
  const face = n => !n ? BLANK : (KidNotes.mood(KidNotes.moodOf(n)) || KidNotes.mood('기도가 필요해요')).replace('class="kn-mood"', 'class="v-f"'); // 직접 적은 글은 기도제목이다
  const pastor = () => { const s = window.TeacherFaces ? TeacherFaces.pastor() : ''; return s ? `<img class="v-f" src="${s}" alt="">` : DRAWN; }; // 목사님 사진이 있으면 사진, 없으면 그림
  /* 선생님 자리의 얼굴: 사진이 있으면 사진, 그 주의 안부는 옆에 작은 표정으로. 없으면 표정 그림 그대로 */
  const shot = (t, n, bare) => { const s = window.TeacherFaces ? TeacherFaces.of(t) : ''; return s ? `<img class="v-f" src="${s}" alt="">${n && !bare ? `<q class="v-md">${face(n)}</q>` : ''}` : face(n); };
  /* 홈의 줄에 겹쳐 놓는 얼굴 셋. 처음 보일 때만 왼쪽에서 하나씩 들어와 모인다. 도중에 다시 그려도 이어지게 지난 시간을 뺀다 */
  const CAME = {};
  function pile(key, faces) { const t = Date.now() - (CAME[key] = CAME[key] || Date.now()); return `<span class="v-st pl${t < 1500 ? ' in' : ''}" style="--e:${-t}ms">${faces.join('')}</span>`; }
  const small = h => devicePixelRatio < 1.5 ? h.replace('.webp"', '-s.webp"') : h; // PC 화면의 작은 자리에는 미리 줄인 그림. 큰 그림을 그 자리에서 줄이면 선이 깨진다
  const moodFaces = l => [...new Set([...l.map(n => KidNotes.mood(n.body) ? n.body : '기도가 필요해요'), '잘 지냈어요', '기도가 필요해요', '조금 지쳤어요'])].slice(0, 3).map(t => small(face({ body: t }))), kidFaces = l => l.slice(0, 3).map(s => Photos.avatarImg(s.name, s.gender, 46));
  /* '다른 선생님들은 어떠실까요?' 줄의 얼굴: 내 대가족 선생님 가운데 셋. 화면을 열 때마다 새로 섞고, 여는 동안에는 바뀌지 않는다. 볼 수 있는 사진이 없으면 전처럼 표정 그림 */
  const LOT = new Map(), lot = n => { if (!LOT.has(n)) LOT.set(n, Math.random()); return LOT.get(n); };
  function famFaces(T, D, o) {
    if (!window.TeacherFaces) return moodFaces(o); if (!TeacherFaces.ready()) return null;
    const l = new Set((D.pastor ? D.fams : D.fams.slice(0, 1)).flatMap(f => RunnersTerm.folk(T, f))); l.delete(me());
    const p = [...l].filter(n => TeacherFaces.of(n)).sort((a, b) => lot(a) - lot(b)).slice(0, 3).map(n => shot(n, null, 1)); return p.length ? [...p, ...moodFaces(o)].slice(0, 3) : moodFaces(o);
  }
  const term = () => typeof TERM !== 'undefined' && TERM && TERM.order ? TERM : null, week = () => getRecentWeeks(1)[0];
  let W = ''; // 선생님 화면에서 보고 있는 주(주소에 적힌 주일). 비면 이번 주
  const at = () => W || week(), add = (w, n) => RunnersDuty.add(w, n), START = RunnersTerm.START;
  const hash = () => location.hash.slice(1).split('/'), view = () => NAMES[hash()[0]] ? hash()[0] : 'home'; // #teachers/2027-01-10 은 그 주의 선생님 화면
  const me = () => (window.CURRENT_ME || {}).name || '';

  /* ---------- 나를 위한 기도와 나에게 온 말. 모두 한 주씩 본다 ---------- */
  const mine = w => KidNotes.mine('').filter(n => n.week === w);
  const prayers = w => { const m = new Map(); mine(w || at()).forEach(n => (n.prays || []).forEach(p => m.set(p.p ? '목사님' : p.n, p.p))); return m; };
  const newFrom = n => (Talks.person(n) || {}).fresh || 0; // 읽지 않은 한마디. 어느 주에 온 것이든 그분 얼굴에 붙는다
  const full = n => n === '목사님' ? n : KidNotes.chief(n) ? '부장집사님' : n + ' 선생님'; // 부장도 목사님처럼 맡은 이름으로
  const noteOf = n => (KidNotes.data() || { list: [] }).list.find(x => !x.mine && !x.student && (n === '목사님' ? x.cls === n : x.by === n) && x.week === at());
  function around() { // 목사님, 같은 대가족 선생님들, 그리고 나를 위해 기도하거나 말을 남긴 분. 받은 말은 그 얼굴에서만 읽으므로 빠지면 안 된다
    const D = KidNotes.data(), T = term(), l = new Set(['목사님']); (D.pastor ? D.fams : D.fams.slice(0, 1)).forEach(f => RunnersTerm.folk(T, f).forEach(n => l.add(n))); prayers().forEach((p, n) => l.add(n)); mine(at()).forEach(n => (n.replies || []).forEach(r => { if (!r.mine) l.add(r.pastor ? '목사님' : r.by); })); if (!W) Talks.people().forEach(p => { if (p.fresh) l.add(p.r === 'p' ? '목사님' : p.n); }); l.delete(me()); return [...l];
  }
  /* 얼굴에 붙는 표시 규칙(총무 1/2). 자리마다 뜻이 하나, 한 자리에 하나만
     오른쪽 위 손 = 기도: 파란 손은 나를 위해(서로면 파란 손에 "서로"), 흰 손은 내가 그분을 위해
     왼쪽 위 = 한마디: 빨간 편지는 새로 온 말, 읽고 나면 내가 보낸 분에게만 내 얼굴
     오른쪽 아래 = 이번 주 안부, 이름 아래 "적은 글 보기" = 글을 적으신 분 */
  const mini = n => `<i>${n === '목사님' || (n === me() && (KidNotes.data() || {}).pastor) ? pastor() : shot(n, n === me() ? mine(at())[0] : noteOf(n), 1)}</i>`;
  const crew = l => l.length ? `<span class="v-cr" aria-hidden="true">${l.slice(0, 4).map(mini).join('')}${l.length > 4 ? `<i class="n">+${l.length - 4}</i>` : ''}<u>${HANDS}</u></span>` : '';
  const say = n => n ? `${NUM[n] || n} 분이 나를 위해 기도하고 있어요` : '';

  /* ---------- 홈: 안부 아래 세 줄 ---------- */
  const near = s => (/^(오늘|내일)$/.exec(dDay(s)) || [''])[0], when = s => `<span class="v-dt"><small>${near(s) || +s.slice(5, 7) + '월'}</small>${+s.slice(8)}</span>`;
  /* 일정 줄의 아랫줄: '11일 생일 2명, 17일 예배위원'. 둘 다 있으면 수만, 생일만 있으면 이름까지. 모두 보는 것은 일정 화면에서 */
  function soon(s) {
    const on = d => near(d) || (d.slice(0, 7) === s.date.slice(0, 7) ? '' : +d.slice(5, 7) + '월 ') + +d.slice(8) + '일', g = planItems().filter(x => x.bday && x !== s), l = BDAYS.filter(b => g.some(x => x.date === b.on));
    const r = SERVE.find(r => /^\d+월 \d+일$/.test(r[1])) || SERVE.find(r => r[1] === '이번 달'), duty = r ? `${serveDay(r) ? on(serveDay(r)) : r[1]} ${r[2].replace('우리 반 ', '')}` : '';
    return [g.length ? on(g[0].date) + (duty || g.length > 1 ? `${g.length > 1 ? '부터' : ''} 생일 ${l.length}명` : ' ' + (g[0].short || g[0].title)) : '', duty].filter(Boolean).join(', ');
  }
  /* 일정 줄의 숫자: 아직 보지 않은 나의 일정. 이레 안의 섬김, 이번 달 섬김, 봉사자를 챙길 것, 대신 맡는 일. 일정 화면을 열면 지운다 */
  const planKey = r => [r[1], r[2], (r[4] || {}).kind || ''].join('|');
  const inWeek = r => { const d = serveDay(r), t = ymdToday(); return !!d && d >= t && d <= add(t, 7); };
  const myPlan = () => SERVE.filter(r => r[5] || r[4] || r[1] === '이번 달' || inWeek(r)), myNew = () => SEEN.ok() ? myPlan().filter(r => !SEEN.has('plan', planKey(r))) : [], planRead = () => SEEN.mark('plan', myPlan().map(planKey));
  /* 새로 올라온 행사도 센다. 처음 열 때 있던 일정은 본 것으로 치고, 그 뒤에 올라오거나 날짜가 바뀐 것만 새 일정이다 */
  const evKey = s => s.date + '|' + s.title, evNow = () => SCHEDULE.filter(s => s.date >= ymdToday());
  const evSave = () => { if (SCHEDULE_OK && me()) SEEN.mark('events', ['-', ...evNow().map(evKey)]); }; // '-': 일정이 없을 때 처음 연 것도 적어 둔다
  const evNew = () => { if (!SCHEDULE_OK || !SEEN.ok()) return []; if (!SEEN.any('events')) { evSave(); return []; } return evNow().filter(x => !SEEN.has('events', evKey(x))); };
  /* 읽지 않은 한마디가 있을 때만 홈에 나온다. 읽으면 종, 얼굴의 편지와 함께 사라진다 */
  const talkNews = () => { const l = Talks.people().filter(p => p.fresh); return l.length ? { l, n: l.reduce((a, p) => a + p.fresh, 0), t: l.length > 1 ? `${NUM[l.length] || l.length} 분의 한마디가 왔어요` : `${E(l[0].name)}의 한마디`, url: 'alarms.html#talk' } : null; };
  function go() {
    const box = $('go'), T = term(), D = KidNotes.data(), out = [], row = (h, pic, t, sub, dot, url, todo) => out.push(`<a class="v-go${todo ? ' todo' : ''}" href="${url || '#' + h}">${pic}${dot ? `<em>${dot}</em>` : ''}<b>${t}${sub ? `<small>${sub}</small>` : ''}</b><i aria-hidden="true">›</i></a>`);
    box.hidden = !T || (T.pastor && T.kind === 'lead'); if (box.hidden) return; // 목사님 홈은 pastor-view.js가 그린다
    const nw = talkNews(); // 온 한마디가 있으면 선생님 줄 자리에 나온다. 줄이 늘지 않아 홈이 한 화면에 든다
    if (D && root.classList.contains('has-self')) {
      const o = D.list.filter(n => !n.mine && !n.student && n.cls !== '목사님' && n.week === week() && KidNotes.near(n)).slice(0, 3), k = prayers(week()).size, ff = famFaces(T, D, o);
      if (nw) row('', (f => f.length > 1 ? pile('talk', f) : `<span class="v-st one">${f[0]}</span>`)(nw.l.slice(0, 3).map(p => p.r === 'p' ? pastor() : shot(p.n, null, 1))), nw.t, k ? HANDS + say(k) : '눌러서 읽고 답할 수 있어요', `<span class="v-sr">안 읽은 한마디 </span>${nw.n}`, nw.url);
      else row('teachers', ff ? pile('teachers', ff) : '<span class="v-st pl"></span>', '다른 선생님들은 어떠실까요?', k ? HANDS + say(k) : D.all ? PastorView.sum() : '');
    }
    const day = termStarted() ? loadAttendanceFromStorage()[week()] || {} : null;
    const subs = far => { const t = ymdToday(), c = Covers.data().list.filter(c => c.me === 'sub' && c.week >= t && (far || c.week <= add(t, 6))).sort((a, b) => a.week < b.week ? -1 : 1)[0]; if (c) { const kids = T.cells[c.cls] || [], now = c.week === t; row('', pile('kids', kidFaces(kids)), E(c.cls) + ' 아이들 췍~', now ? (attLeft(c.cls) ? '오늘 대신 맡아요' : '출석을 마쳤어요') : Covers.md(c.week) + '에 대신 맡아요', '', 'attendance.html', now && attLeft(c.cls)); } };
    if (T.kind === 'class') { const kids = T.cells[T.cell], left = kids.filter(s => !((day || {})[s.name] || {}).status).length; row('students', pile('kids', kidFaces(kids)), E(T.cell) + ' 아이들 췍~', day && kids.length ? (left ? `출석 ${left}명 남았어요` : '출석을 마쳤어요') : '', '', '', day && left); subs(false); } // 반이 있는 선생님은 그 주에만 대신 맡는 반이 한 줄 더 나온다
    else if (Covers.data().list.some(c => c.me === 'sub')) subs(true);
    else if (T.kind === 'lead') { const r = RunnersTerm.week(T, day).filter(x => x.total), n = r.filter(x => x.done).length; row('students', `<span class="v-st one">${RunIcons.svg('watch', 34)}</span>`, '주일 출석', day ? `${r.length}반 중 ${n}반 입력했어요` : ''); }
    const L = planItems(), s = L.find(x => !x.bday) || L[0], ev = evNew(), news = myNew().length + ev.length; // 제목은 가장 가까운 일정, 아랫줄에는 생일과 내 섬김을 짧게. 새 일정이 올라왔으면 그것부터
    if (s) row('calendar', `<span class="v-st one">${when(s.date)}</span>`, E(s.short || s.title), ev.length ? `새 일정 ${+ev[0].date.slice(5, 7)}월 ${+ev[0].date.slice(8)}일${ev.length > 1 ? ` 외 ${ev.length - 1}개` : ''}` : E(soon(s)), news ? `<span class="v-sr">새로 온 일정 </span>${news}` : '');
    const h = out.join(''); if (box.dataset.h !== h.replace(/--e:-?\d+ms| in(?=")/g, '')) { box.innerHTML = h; box.dataset.h = h.replace(/--e:-?\d+ms| in(?=")/g, ''); setTimeout(() => box.querySelectorAll('.pl.in').forEach(e => e.classList.remove('in')), 1700); } // 달라진 것이 없으면 그대로 두어 얼굴이 끊기지 않게
  }

  /* ---------- 선생님 ---------- */
  function ring() {
    const box = $('ring'), T = term(), D = KidNotes.data(), on = !!T && !T.pastor && root.classList.contains('has-self'); box.hidden = !on; if (!on) return;
    if (!D) { box.innerHTML = NOTES_BAD ? '<div class="d-alert">선생님들 안부를 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요.</div>' : '<p class="v-wait">불러오는 중이에요.</p>'; return; }
    const P = prayers(), l = around(), pairs = Math.max(Math.floor((l.length - 1) / 2), 2), w = at(), my = mine(w)[0], no = Math.round((new Date(w) - new Date(START)) / 6048e5) + 1, G = l.some(n => P.has(n) && KidNotes.words(noteOf(n))) ? 160 : 142, H = 104 + pairs * G + ((l.length - 1) % 2 ? 128 : 12);
    const spot = (n, i) => { // 목사님은 맨 위, 나머지는 양옆으로 내려간다. 한 분이 남으면 맨 아래
      const y = i ? 104 + Math.floor((i - 1) / 2) * G : 0, x = !i || (i === l.length - 1 && i % 2) ? 'c' : i % 2 ? 'l' : 'r', has = P.has(n), nt = noteOf(n), mp = !!(nt || {}).prayed, sent = !!nt && nt.replies.some(r => r.mine), wrote = !!KidNotes.words(nt), nu = newFrom(n);
      return `<button type="button" class="v-t ${x}${has ? ' on' : ''}" style="top:${x === 'c' && i ? 104 + pairs * G : y}px" data-who="${E(n)}">${i ? shot(n, nt) : pastor() + (nt ? `<q class="v-md">${face(nt)}</q>` : '')}${has || mp ? `<u${has ? '' : ' class="mine"'}>${HANDS}${mp ? '<span class="v-sr">내가 기도하고 있어요</span>' : ''}</u>` : ''}${nu ? `<s>${line(MAIL, 2)}<span class="v-sr">새로 온 한마디가 있어요</span></s>` : sent ? `<span class="v-my">${mini(me())}<span class="v-sr">내가 한마디를 전했어요</span></span>` : ''}<span class="nm">${has ? `<b>${E(full(n))}${mp ? '과</b> 서로' : '이</b> 나를'} 위해 기도하고 있어요` : `<b>${E(full(n))}</b>`}${wrote ? '<small class="w">적은 글 보기</small>' : ''}</span></button>`; };
    box.innerHTML = `<div class="v-ring" style="height:${H}px"><i class="v-track" aria-hidden="true"></i><div class="v-wk"><b>${+w.slice(5, 7)}월 ${+w.slice(8)}일</b>${no > 0 ? `<span>${no}주차</span>` : ''}${W ? '<a href="#teachers">이번 주로</a>' : ''}</div><a class="v-jn" href="#journey">달려온 길 돌아보기<i aria-hidden="true">›</i></a><button type="button" class="v-t me" data-me>${shot(me(), my)}<span class="nm"><b>나</b>${my ? '<small>내가 작성한<br>내용 보기</small>' : W ? '' : '<small>안부를 고르고<br>적어 주세요</small>'}</span></button>${l.map(spot).join('')}</div>`;
  }
  /* ---------- 돌아보기: 트랙 세 레인이 안부 세 가지. 주마다 내가 있던 자리를 이어 그리고, 그때 누가 기도하고 어떤 말을 해 주었는지 옆에 둔다 ---------- */
  function journey() {
    const box = $('journey'), D = KidNotes.data(); if (view() !== 'journey') return; if (!root.classList.contains('has-self') || !D) { box.innerHTML = '<p class="v-wait">' + (term() && term().kind === 'lead' ? '안부를 적은 선생님께 보이는 화면이에요.' : '불러오는 중이에요.') + '</p>'; return; }
    const M = KidNotes.moods, l = []; for (let w = week(); w >= START && l.length < 60; w = add(w, -7)) l.push(w); if (!l.length) l.push(week());
    const rows = l.map(w => { const n = mine(w)[0], i = n ? M.indexOf(KidNotes.moodOf(n)) : -1; return { w, n, lane: !n ? -1 : i < 0 ? 2 : i, P: [...prayers(w).keys()] }; });
    const PO = Talks.posts();
    box.innerHTML = `<a class="v-back" href="#teachers">‹ 선생님</a><h1>달려온 길 돌아보기</h1><div class="v-j-h" aria-hidden="true">${M.map(t => `<span>${t.replace(' ', '<br>')}</span>`).join('')}</div><div class="v-j"><svg class="v-j-l" aria-hidden="true"><polyline/></svg>${rows.map(r => {
      const no = Math.round((new Date(r.w) - new Date(START)) / 6048e5) + 1, p = r.n && PO.find(z => z.id === r.n.id), m = r.n && KidNotes.moodOf(r.n), t = r.n && KidNotes.words(r.n);
      return `<section class="v-j-w"><a class="v-j-r" href="#teachers${r.w === week() ? '' : '/' + r.w}"><span class="p">${r.lane < 0 ? '<i class="none"></i>' : `<span data-l="${r.lane}" style="left:${r.lane * 33.333 + 16.667}%">${face(r.n)}</span>`}</span><span class="t"><b>${+r.w.slice(5, 7)}월 ${+r.w.slice(8)}일</b><em>${r.w === week() ? '이번 주' : no + '주차'}</em>${r.n ? '' : `<q class="no">${r.w === week() ? '아직 안부를 적지 않았어요' : '안부를 적지 않은 주예요'}</q>`}${r.P.length ? `<small>${HANDS}${NUM[r.P.length] || r.P.length} 분이 나를 위해 기도</small>` : ''}</span></a>${r.n ? `<div class="v-j-p"><div class="me"><b>내가 적은 글</b>${m ? `<p>${E(m)}</p>` : ''}${t ? `<p>${E(t)}</p>` : ''}</div>${p ? Talks.comments(p) : ''}</div>` : ''}</section>`; }).join('')}</div>`;
    lane(); rows.forEach(r => { const p = r.n && PO.find(z => z.id === r.n.id); if (p) Talks.seen(p.items); });
  }
  /* 트랙의 선: 주마다 글과 댓글의 길이가 달라, 그린 뒤 얼굴 자리를 재서 잇는다. 글 상자는 선 위에 놓인다 */
  function lane() {
    const j = document.querySelector('#journey .v-j'); if (!j) return; const o = j.getBoundingClientRect();
    j.querySelector('polyline').setAttribute('points', [...j.querySelectorAll('.p > [data-l]')].map(e => { const b = e.getBoundingClientRect(); return `${(b.left + b.right) / 2 - o.left},${(b.top + b.bottom) / 2 - o.top}`; }).join(' '));
  }
  /* 목사님 게시판의 가장 새 글. 글이 없으면 쓸 수 있는 분에게만 자리를 보인다 */
  let POSTS = null, asked = false;
  async function letter1() {
    if (!asked && term()) { asked = true; try { POSTS = await (await RunnersNav.auth()).rpc('hs_pastor_posts'); } catch (e) { console.warn('pastor posts', e && e.code); } three(); }
  }
  /* 트랙 바로 아래에 늘 보이는 단추. 목사님 글에 안 읽은 것이 있으면 점. 포털은 모든 선생님께 보인다. '국장단 전용' 회의록은 저장소가 국장단에게만 내려 준다 */
  function three() {
    const T = term(), box = $('three'); box.hidden = !T; if (!T) return;
    const n = ((POSTS && POSTS.list) || []).filter(x => SEEN.ok() && !SEEN.has('posts', x.id)).length, it = (href, pic, t, dot) => `<a href="${href}"><span>${pic}${dot ? '<em></em>' : ''}</span><b>${t}${dot ? `<span class="v-sr">, 새 메시지 ${n}개</span>` : ''}</b></a>`, ic = k => RunIcons.svg(k, 36);
    const h = it('pastor-letters.html', '<img src="assets/run/pastor.webp" alt="">', '목사님 메시지', n) + it('lessons.html', ic('book'), '공과공부') + (T.pastor ? it('pastor.html', ic('podium'), '목회자 화면') : '') + it('council.html', ic('whistle'), '국장단 포털'); if (box.dataset.h !== h) { box.innerHTML = h; box.dataset.h = h; }
  }
  function links() {
    const T = term();
    const pic = (href, k, t) => `<a class="v-l" href="${href}"><span>${RunnersNav.art(k, 38)}</span><b>${t}</b></a>`, fam = T && RunnersTerm.families(T.order, T.leads).some(f => f.lead && f.lead === T.name && f.cells.length > 1);
    $('links-students').innerHTML = (T && T.kind === 'class' ? pic('contacts.html', 'one', fam ? '우리 대가족<br>학생 정보' : '우리 반<br>학생 정보') : '') + pic('members.html', 'all', '전체 구성원'); // 반이 없는 분은 전체 구성원만. // 지난 출석과 관계도는 전체 메뉴에
    if (T) try { const c = me() + '|' + (T.kind === 'class' ? 1 : 0); if (localStorage.getItem('nav_class') !== c) { localStorage.setItem('nav_class', c); RunnersNav.refresh(); } } catch (e) {}
    if (T && hash()[1] === 'past' && view() === 'students') { history.replaceState(null, '', '#students'); if (T.kind === 'class') Hist.open(); } // 전체 메뉴의 지난 출석
  }

  /* ---------- 아래에서 올라오는 판 ---------- */
  const sh = document.createElement('div'); sh.className = 'v-sh'; sh.hidden = true; document.body.append(sh); let cur = null, from = null;
  function open(o) { from = document.activeElement; cur = o; sh.hidden = false; document.documentElement.classList.add('vs-on'); history.pushState({ vs: 1 }, ''); paint(true); sh.querySelector('.v-x').focus({ preventScroll: true }); }
  function shut() { const f = from && (from.dataset.fk ? `[data-fk="${CSS.escape(from.dataset.fk)}"]` : from.dataset.who ? `[data-who="${CSS.escape(from.dataset.who)}"]` : from.hasAttribute('data-me') ? '[data-me]' : from.hasAttribute('data-mine') ? '[data-mine]' : from.hasAttribute('data-pm') ? '[data-pm]' : ''); sh.hidden = true; sh.innerHTML = ''; cur = null; document.documentElement.classList.remove('vs-on'); draw(); const b = f && (from.dataset.fk ? $('fam-go') : from.hasAttribute('data-mine') ? $('self') : from.hasAttribute('data-pm') ? $('pv-home') : $('ring')).querySelector(f); if (b) b.focus({ preventScroll: true }); }
  const close = () => { if (history.state && history.state.vs) history.back(); else shut(); };
  addEventListener('popstate', e => { if (!sh.hidden && !(e.state && e.state.vs)) shut(); });
  const said = n => { const m = KidNotes.moodOf(n), t = KidNotes.words(n); return (m ? `<p class="v-mood">${E(m)}</p>` : '') + (t ? `<p class="v-mood txt">${E(t)}</p>` : ''); }; // 고른 안부, 그리고 적은 글
  function paint(first) {
    if (!cur) return; const top = (sh.querySelector('.v-in') || {}).scrollTop || 0; let pic, name, h = '';
    if (cur.me) {
      const my = mine(at())[0], P = [...prayers().keys()]; pic = (KidNotes.data() || {}).pastor ? pastor() : shot(me(), my); name = W ? `${+W.slice(5, 7)}월 ${+W.slice(8)}일의 나` : my ? '내가 작성한 내용' : '이번 주 어떠셨어요?';
      h = `${W ? (my ? said(my) : '<p class="v-sub">이 주에 적은 안부가 없어요.</p>') : `<div class="v-self h-self"><div>${selfHtml(true)}</div></div>`}${P.length ? `<h3>나를 위해 기도하고 있는 분</h3><div class="v-me">${crew(P)}<p>${P.map(n => E(full(n))).join(', ')}</p></div>` : ''}`;
      const p = my && Talks.posts().find(z => z.id === my.id); if (p) { h += `<h3>받은 한마디 <small>보낸 분과 둘만 볼 수 있어요</small></h3>${Talks.comments(p)}`; Talks.seen(p.items); } // 내 글 아래에 댓글처럼
    } else if (cur.kid) { // 대가족의 다른 반 아이: 이번 주에 만났는지와 함께 보기로 한 기도제목
      const T = term(), s = T && (T.cells[cur.cls] || []).find(x => x.name === cur.kid); if (!s) return close();
      const w = week(), st = ((loadAttendanceFromStorage()[w] || {})[s.name] || {}).status || '', look = st ? KidNotes.famLook(s.name, cur.cls, w, st) : '', N = (KidNotes.data() || { list: [] }).list.filter(n => !n.mine && (n.fam || T.pastor) && n.student === s.name && n.cls === cur.cls && (!n.done || n.week === w)).slice(0, 3);
      pic = Photos.avatarImg(s.name, s.gender || STUDENT_GENDER[s.name], 108); name = s.name;
      h = `<p class="v-sub">${E(cur.cls)}${(T.teachers[cur.cls] || []).length ? ', ' + T.teachers[cur.cls].map(t => E(full(t))).join(', ') : ''}</p>${st ? `<p class="v-km ${st === 'absent' ? 'no' : ''}"><b>${KID_ST[st]}</b>${look ? E(look) : ''}</p>` : '<p class="v-sub">이번 주는 아직 적기 전이에요.</p>'}` +
        (N.length ? '<h3>함께 기도해 주세요</h3>' + N.map(n => `<div class="v-let"><p>${E(n.body)}</p><small>${E(KidNotes.day(n.week))}, ${E(full(n.by))}</small></div>${KidNotes.answer(n)}<div class="v-kb"><button type="button" class="p" data-kn-pray="${n.id}" aria-pressed="${!!n.prayed}">${HANDS}${n.prayed ? '내가 기도하고 있어요' : '기도할게요'}</button><button type="button" data-kn-reply="${n.id}">답 쓰기</button></div>`).join('') : '<p class="v-sub">함께 나눈 기도제목은 아직 없어요.</p>');
    } else {
      const n = noteOf(cur.who), PS = cur.who === '목사님', T = term(), cell = T && T.order.find(c => (T.teachers[c] || []).includes(cur.who)), tk = Talks.person(cur.who), on = n && Talks.posts(cur.who).find(p => p.id === n.id), ans = on && !on.last.mine; Talks.read(cur.who);
      pic = PS ? pastor() + (n ? `<q class="v-md">${face(n)}</q>` : '') : shot(cur.who, n); name = full(cur.who);
      h = (cell ? `<p class="v-sub">${E(cell)}</p>` : '') + (prayers().has(cur.who) ? `<p class="v-for">${HANDS}나를 위해 기도하고 있어요</p>` : '') + (n ? said(n) : cur.who === '목사님' ? '' : '<p class="v-sub">' + (W ? '이 주에 나눈 안부가 없어요.' : '이번 주에 나눈 안부가 아직 없어요.') + '</p>');
      if (n) h += `<div class="v-ac"><button type="button" class="p" data-kn-pray="${n.id}" aria-pressed="${!!n.prayed}"><span${n.prayed ? ' class="in"' : ''}>${HANDS}</span>${n.prayed ? '내가 기도하고<br>있어요' : '기도할게요'}</button>${ans ? '' : `<button type="button" data-kn-reply="${n.id}">${n.replies.some(r => r.mine) ? `<span class="in">${mini(me())}<u>${line(MAIL, 2)}</u></span>한마디를<br>전했어요` : `<span>${line(MAIL)}</span>한마디`}</button>`}</div>${ans ? '' : `<p class="v-sub">(한마디는 ${PS ? '목사님' : '선생님'}께만 전달됩니다)</p>`}` + (o => o.length ? `<p class="v-with">${crew(n.prayed ? [me(), ...o] : o)}<span>${n.prayed ? '나와 ' : ''}${E(o.slice(0, 2).map(full).join(', '))}${o.length > 2 ? ` 외 ${o.length - 2}명` : ''}이<br>함께 기도하고 있어요</span></p>` : '')((n.prays || []).filter(x => x.n !== me()).map(x => x.p ? '목사님' : x.n));
      if (tk) h += `<h3>주고받은 한마디 <small>둘만 볼 수 있어요</small></h3>${Talks.html(cur.who, n && n.id)}`; // 쓰는 단추는 늘 하나: 온 말이 마지막이면 답하기, 아니면 위의 한마디
      else if (PS && !n && !prayers().has(cur.who)) h += '<p class="v-sub">안부를 남기시면 목사님이 읽고 함께 기도하세요.</p>';
    }
    sh.innerHTML = `<div class="v-bg" data-x></div><div class="v-in${first ? ' up' : ''}" role="dialog" aria-modal="true" aria-label="${E(name)}"><button type="button" class="v-x" data-x aria-label="닫기">${line('M6 6L18 18M18 6L6 18', 2)}</button><div class="v-big">${pic}</div><h2>${E(name)}</h2>${h}</div>`; sh.querySelector('.v-in').scrollTop = top;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sh.hidden && e.target === document.body) close(); }); // 다시 그리면서 초점이 빠져도 닫힌다
  sh.addEventListener('keydown', e => { if (e.key === 'Escape') return close(); if (e.key !== 'Tab') return; const f = [...sh.querySelectorAll('button:not([disabled]),a[href]')], a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } });
  sh.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) return close(); if (e.target.closest('[data-kid]')) return writeNote('');
    const m = e.target.closest('[data-mood]'); if (m) return pickMood(m);
    const p = e.target.closest('[data-kn-pray]'); if (p) setTimeout(() => { const b = sh.querySelector(`[data-kn-pray="${p.dataset.knPray}"]`); if (b) b.focus({ preventScroll: true }); });
  });
  $('ring').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-me')) open({ me: 1 }); else if (b.dataset.who) open({ who: b.dataset.who }); });

  /* 오늘부터 이레의 띠: 생일, 일정, 내 섬김이 있는 날에 색점. 누르면 그날 것만 또렷하게, 다시 누르면 모두 */
  let DAY = '';
  function strip() {
    const t = ymdToday(), K = [['b', '생일'], ['e', '일정'], ['s', '내 섬김']], h = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = add(t, i), w = new Date(d + 'T00:00:00').getDay(), has = K.filter(([k]) => CAL[k].includes(d)); return `<button type="button" data-day="${d}" class="${i ? '' : 'now'}${w ? '' : ' sun'}" aria-pressed="${DAY === d}" aria-label="${+d.slice(8)}일 ${'일월화수목금토'[w]}요일${has.length ? ', ' + has.map(x => x[1]).join(', ') : ''}"${has.length ? '' : ' disabled'}><span>${'일월화수목금토'[w]}</span><b>${+d.slice(8)}</b><i>${has.map(([k]) => `<u class="${k}"></u>`).join('')}</i></button>`; }).join(''), box = $('wk-strip');
    if (box.dataset.h !== h) { const f = box.contains(document.activeElement) && document.activeElement.dataset.day; box.innerHTML = h; box.dataset.h = h; if (f) box.querySelector(`[data-day="${f}"]`).focus({ preventScroll: true }); }
    $('up').classList.toggle('pick', !!DAY); $('up').querySelectorAll('[data-d]').forEach(e => e.classList.toggle('on', e.dataset.d === DAY));
  }
  $('wk-strip').onclick = e => { const b = e.target.closest('[data-day]'); if (!b) return; DAY = DAY === b.dataset.day ? '' : b.dataset.day; // 접힌 목록에 가려 있으면 펼친다
    if (DAY) [['b', 'bd'], ['e', 'sch'], ['s', 'serve']].forEach(([k, m]) => { const n = CAL[k].filter(d => d === DAY).length, x = document.querySelector(`[data-more="${m}"][aria-expanded="false"]`); if (x && n > x.closest('.r-tile').querySelectorAll(`[data-d="${DAY}"]`).length) x.click(); }); draw(); };
  /* 일정이 화면보다 길 때만: 아래에 무엇이 더 있는지 이름으로 알린다 */
  function below() {
    const b = $('below'), tabs = document.querySelector('.r-tabs'), y = view() === 'calendar' && innerWidth < 880 && tabs ? tabs.getBoundingClientRect().top : 0, l = y ? [['bd-tile', '다가오는 생일'], ['sch-tile', '다가오는 일정'], ['serve-tile', '내 섬김'], ['cal-add', '캘린더 추가'], ['links-cal', '예배위원과 겨울수련회']].filter(([id]) => !$(id).hidden && $(id).getBoundingClientRect().top > y - 30) : []; if (l.length === 1 && l[0][0] === 'links-cal' && !$('cal-add').hidden) l.length = 0; // 캘린더 배너가 걸쳐 보이면 그것으로 알 수 있다. 배너를 가리지 않는다
    b.hidden = !l.length; if (l.length && b.dataset.to !== l[0][0]) { b.dataset.to = l[0][0]; b.innerHTML = `아래에 ${l[0][1]}${/원$|김$|정$|일$/.test(l[0][1]) ? '이' : '가'} 더 있어요` + line('M6 9L12 15L18 9', 2.2); }
  }
  addEventListener('scroll', below, { passive: true }); addEventListener('resize', below); addEventListener('resize', lane); $('below').onclick = () => $($('below').dataset.to).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  /* 내 캘린더에 추가. 총무가 먼저 확인하는 동안은 총무에게만 보인다. 모두에게 열 때 CAL_OPEN을 true로, 저장소의 hs_private.cal_open()도 함께 바꾼다 */
  const CAL_OPEN = false; let calAsk = null;
  function calAdd() {
    if (!term() || !window.RunnersAuth) return; if (CAL_OPEN) { $('cal-add').hidden = false; return; }
    calAsk = calAsk || RunnersAuth.me().then(m => { $('cal-add').hidden = !m.invite; below(); }).catch(() => { calAsk = null; });
  }
  /* 화면 이름. 선생님 화면에는 옆에 어느 대가족인지. 대가족이 둘이면 둘레에 보이는 쪽(처음 것). 목사님은 모두 보시므로 없다 */
  function title() { const D = KidNotes.data(), T = term(), f = view() === 'teachers' && T && !T.pastor && root.classList.contains('has-self') && D && !D.pastor && D.fams[0], h = NAMES[view()] + (f ? `<span class="v-fl">${E(f.name)}</span>` : ''), t = $('view-title'); if (t.dataset.h !== h) t.innerHTML = t.dataset.h = h; }
  function draw() { title(); if (view() === 'calendar') { planRead(); evSave(); calAdd(); } go(); ring(); journey(); links(); three(); letter1(); if (window.PastorView) PastorView.draw(); if (!sh.hidden) paint(); strip(); below(); }
  function show() { const v = view(); DAY = ''; root.dataset.view = v; W = v === 'teachers' && /^20\d\d-\d\d-\d\d$/.test(hash()[1] || '') && hash()[1] < week() && hash()[1] >= START ? hash()[1] : '';
    if ((v === 'journey' || W) && KidNotes.data() && KidNotes.more()) KidNotes.loadAll().catch(e => { console.warn(e); KidNotes.toast('지난 글을 불러오지 못했어요. 인터넷을 확인해 주세요'); }); draw(); scrollTo(0, 0); }
  addEventListener('hashchange', show); KidNotes.on(draw); SEEN.on(() => { if (sh.hidden) draw(); }); show();
  /* 얼굴을 누르면: 짧게 떨리고(안드로이드), 살짝 눌린 것이 보인 다음 열린다. 움직임을 줄인 휴대폰은 바로 연다 */
  function tap(el, go) {
    if (document.querySelector('.hit')) return; if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
    el.classList.add('hit'); setTimeout(() => { go(); el.classList.remove('hit'); }, 130);
  }
  return { below, draw, tap, face, shot, kid(n, cls) { open({ kid: n, cls }); }, teacher(n) { open({ who: n }); }, mine() { open({ me: 1 }); }, forMe: () => { const k = prayers().size; return { pray: k, who: (NUM[k] ? NUM[k] + ' ' : k) + '분이' }; }, news: talkNews, hands: HANDS, check: line(CHECK, 2.4), date: when, NAMES };
})();
