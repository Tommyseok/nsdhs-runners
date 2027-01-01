/* 홈, 선생님, 학생, 일정: dashboard.html을 네 화면으로 나눈다. 어느 화면인지는 주소의 #으로 정한다
   선생님 화면은 내가 가운데 있고 대가족 선생님과 목사님이 둘레에 있다. 누가 나를 위해 기도하는지와 나에게 온 말이 먼저 보인다
   받은 것만 그린다. 누가 무엇을 볼 수 있는지는 저장소가 정한다. 이름은 적지 않는다 */
window.Views = (function () {
  const NAMES = { home: '홈', teachers: '선생님', students: '학생', calendar: '일정', journey: '돌아보기' }, root = document.getElementById('app-root'), $ = id => document.getElementById(id), E = s => KidNotes.esc(s);
  const SEEN = 'nsdhs-hs-letters', NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const HANDS = '<svg class="v-hands" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.5 2.6C10.3 2.5 9.7 3.4 9.5 4.5L8.5 10.3C8.3 11.4 7.8 12.2 7 13L4.4 15.4L8.3 20L10.6 17.8C11.2 17.2 11.5 16.6 11.5 15.7Z"/><path d="M12.5 2.6C13.7 2.5 14.3 3.4 14.5 4.5L15.5 10.3C15.7 11.4 16.2 12.2 17 13L19.6 15.4L15.7 20L13.4 17.8C12.8 17.2 12.5 16.6 12.5 15.7Z"/><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3.2 16.6L7.1 21.2"/><path d="M20.8 16.6L16.9 21.2"/></g></svg>';
  const line = (d, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const MAIL = 'M3.5 6H20.5V18.5H3.5ZM4 6.5L12 13L20 6.5', CHECK = 'M5.5 12.5L10 17L18.5 7.5';
  /* 안부를 나누지 않은 선생님: 얼굴 없는 그림. 안 적은 것인지 목사님께만 나눈 것인지는 드러내지 않는다 */
  const BLANK = '<svg class="v-f" viewBox="0 0 76 76" aria-hidden="true"><rect width="76" height="76" fill="#E4EBEF"/><circle cx="38" cy="30" r="13" fill="#B3C3CC"/><path d="M12 76Q12 48 38 48Q64 48 64 76Z" fill="#B3C3CC"/></svg>', DRAWN = '<span class="v-f v-ps"></span>';
  const face = n => !n ? BLANK : (KidNotes.mood(n.body) || KidNotes.mood('기도가 필요해요')).replace('class="kn-mood"', 'class="v-f"'); // 직접 적은 글은 기도제목이다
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
    const f = T.cell && KidNotes.famOf(T.cell), l = new Set((f ? [f] : D.fams).flatMap(f => [...(f.members || []), ...f.cells.flatMap(c => T.teachers[c] || [])])); l.delete(me());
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
  const letters = all => (all ? KidNotes.mine('') : mine(at())).flatMap(n => (n.replies || []).filter(r => !r.mine).map(r => Object.assign({ week: n.week }, r))).sort((a, b) => b.id - a.id);
  const seen = () => { try { return (JSON.parse(localStorage.getItem(SEEN)) || {})[me()] || []; } catch (e) { return []; } }; // 이 기기에서 읽은 말의 번호
  const isNew = r => !seen().includes(r.id), read = l => { const s = seen(), a = l.map(r => r.id).filter(i => !s.includes(i)); if (a.length) try { localStorage.setItem(SEEN, JSON.stringify({ [me()]: s.concat(a).slice(-300) })); } catch (e) {} };
  const who = r => r.pastor ? '목사님' : r.by + ' 선생님', full = n => n === '목사님' ? n : n + ' 선생님';
  const noteOf = n => (KidNotes.data() || { list: [] }).list.find(x => !x.mine && !x.student && x.by === n && x.week === at());
  function around() { // 목사님, 그리고 같은 대가족 선생님들
    const D = KidNotes.data(), T = term(), l = new Set(['목사님']); D.fams.forEach(f => [...(f.members || []), ...f.cells.flatMap(c => T.teachers[c] || [])].forEach(n => l.add(n))); prayers().forEach((p, n) => l.add(n)); l.delete(me()); return [...l];
  }
  const say = n => n ? `${NUM[n] || n} 분이 나를 위해 기도하고 있어요` : '';

  /* ---------- 홈: 안부 아래 세 줄 ---------- */
  const near = s => (/^(오늘|내일)$/.exec(dDay(s)) || [''])[0], when = s => `<span class="v-dt"><small>${near(s) || +s.slice(5, 7) + '월'}</small>${+s.slice(8)}</span>`;
  /* 일정 줄의 아랫줄: '11일 생일 2명, 17일 예배위원'. 둘 다 있으면 수만, 생일만 있으면 이름까지. 모두 보는 것은 일정 화면에서 */
  function soon(s) {
    const on = d => near(d) || (d.slice(0, 7) === s.date.slice(0, 7) ? '' : +d.slice(5, 7) + '월 ') + +d.slice(8) + '일', g = planItems().filter(x => x.bday && x !== s), l = BDAYS.filter(b => g.some(x => x.date === b.on));
    const r = SERVE.find(r => /^\d+월 \d+일$/.test(r[1])) || SERVE.find(r => r[1] === '이번 달'), duty = r ? `${serveDay(r) ? on(serveDay(r)) : r[1]} ${r[2].replace('우리 반 ', '')}` : '';
    return [g.length ? on(g[0].date) + (duty || g.length > 1 ? `${g.length > 1 ? '부터' : ''} 생일 ${l.length}명` : ' ' + (g[0].short || g[0].title)) : '', duty].filter(Boolean).join(', ');
  }
  /* 일정 줄의 숫자: 아직 보지 않은 나의 일정. 이레 안의 섬김, 이번 달 섬김, 봉사자를 챙길 것, 대신 맡는 일. 일정 화면을 열면 지운다 (이 기기에만) */
  const PLAN = 'nsdhs-hs-plan', planSeen = () => { try { return (JSON.parse(localStorage.getItem(PLAN)) || {})[me()] || []; } catch (e) { return []; } }, planKey = r => [r[1], r[2], (r[4] || {}).kind || ''].join('|');
  const inWeek = r => { const d = serveDay(r), t = ymdToday(); return !!d && d >= t && d <= add(t, 7); };
  const myNew = () => { const s = planSeen(); return SERVE.filter(r => (r[5] || r[4] || r[1] === '이번 달' || inWeek(r)) && !s.includes(planKey(r))); };
  function planRead() { const a = myNew().map(planKey); if (a.length) try { localStorage.setItem(PLAN, JSON.stringify({ [me()]: planSeen().concat(a).slice(-60) })); } catch (e) {} }
  /* 새로 올라온 행사도 센다. 이 기기에서 처음 열 때 있던 일정은 본 것으로 치고, 그 뒤에 올라오거나 날짜가 바뀐 것만 새 일정이다 */
  const EV = 'nsdhs-hs-events', evKey = s => s.date + '|' + s.title, evNow = () => SCHEDULE.filter(s => s.date >= ymdToday()), evSeen = () => { try { return (JSON.parse(localStorage.getItem(EV)) || {})[me()] || null; } catch (e) { return null; } };
  const evSave = () => { if (SCHEDULE_OK && me()) try { localStorage.setItem(EV, JSON.stringify({ [me()]: evNow().map(evKey) })); } catch (e) {} };
  const evNew = () => { if (!SCHEDULE_OK) return []; const s = evSeen(); if (!s) { evSave(); return []; } return evNow().filter(x => !s.includes(evKey(x))); };
  function go() {
    const box = $('go'), T = term(), D = KidNotes.data(), out = [], row = (h, pic, t, sub, dot, url, todo) => out.push(`<a class="v-go${todo ? ' todo' : ''}" href="${url || '#' + h}">${pic}${dot ? `<em>${dot}</em>` : ''}<b>${t}${sub ? `<small>${sub}</small>` : ''}</b><i aria-hidden="true">›</i></a>`);
    box.hidden = !T || (T.pastor && T.kind === 'lead'); if (box.hidden) return; // 목사님 홈은 pastor-view.js가 그린다
    if (D && root.classList.contains('has-self')) {
      const o = D.list.filter(n => !n.mine && !n.student && n.week === week()).slice(0, 3), k = prayers(week()).size, fresh = letters(true).filter(isNew).length, ff = famFaces(T, D, o);
      row('teachers', ff ? pile('teachers', ff) : '<span class="v-st pl"></span>', '다른 선생님들은 어떠실까요?', k ? HANDS + say(k) : '', fresh ? `<span class="v-sr">새로 온 말 </span>${fresh}` : '');
    }
    const day = termStarted() ? loadAttendanceFromStorage()[week()] || {} : null;
    if (T.kind === 'class') { const kids = T.cells[T.cell], left = kids.filter(s => !((day || {})[s.name] || {}).status).length; row('students', pile('kids', kidFaces(kids)), E(T.cell) + ' 아이들 췍~', day && kids.length ? (left ? `출석 ${left}명 남았어요` : '출석을 마쳤어요') : '', '', '', day && left); }
    else if (Covers.data().list.some(c => c.me === 'sub')) { const c = Covers.data().list.find(c => c.me === 'sub' && c.week >= ymdToday()); if (c) { const kids = T.cells[c.cls] || []; row('', pile('kids', kidFaces(kids)), E(c.cls) + ' 아이들 췍~', c.week === ymdToday() ? (attLeft(c.cls) ? '오늘 대신 맡아요' : '출석을 마쳤어요') : Covers.md(c.week) + '에 대신 맡아요', '', 'attendance.html', c.week === ymdToday() && attLeft(c.cls)); } }
    else if (T.kind === 'lead') { const r = RunnersTerm.week(T, day).filter(x => x.total), n = r.filter(x => x.done).length; row('students', `<span class="v-st one">${RunIcons.svg('watch', 34)}</span>`, '주일 출석', day ? `${r.length}반 중 ${n}반 입력했어요` : ''); }
    const L = planItems(), s = L.find(x => !x.bday) || L[0], ev = evNew(), news = myNew().length + ev.length; // 제목은 가장 가까운 일정, 아랫줄에는 생일과 내 섬김을 짧게. 새 일정이 올라왔으면 그것부터
    if (s) row('calendar', `<span class="v-st one">${when(s.date)}</span>`, E(s.short || s.title), ev.length ? `새 일정 ${+ev[0].date.slice(5, 7)}월 ${+ev[0].date.slice(8)}일${ev.length > 1 ? ` 외 ${ev.length - 1}개` : ''}` : E(soon(s)), news ? `<span class="v-sr">새로 온 일정 </span>${news}` : '');
    const h = out.join(''); if (box.dataset.h !== h.replace(/--e:-?\d+ms| in(?=")/g, '')) { box.innerHTML = h; box.dataset.h = h.replace(/--e:-?\d+ms| in(?=")/g, ''); setTimeout(() => box.querySelectorAll('.pl.in').forEach(e => e.classList.remove('in')), 1700); } // 달라진 것이 없으면 그대로 두어 얼굴이 끊기지 않게
  }

  /* ---------- 선생님 ---------- */
  function ring() {
    const box = $('ring'), T = term(), D = KidNotes.data(), on = !!T && T.kind !== 'lead' && root.classList.contains('has-self'); box.hidden = !on; if (!on) return;
    if (!D) { box.innerHTML = NOTES_BAD ? '<div class="d-alert">선생님들 안부를 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요.</div>' : '<p class="v-wait">불러오는 중이에요.</p>'; return; }
    const P = prayers(), L = letters(), l = around(), pairs = Math.max(Math.floor((l.length - 1) / 2), 2), w = at(), my = mine(w)[0], no = Math.round((new Date(w) - new Date(START)) / 6048e5) + 1, H = 104 + pairs * 142 + ((l.length - 1) % 2 ? 128 : 12);
    const spot = (n, i) => { // 목사님은 맨 위, 나머지는 양옆으로 내려간다. 한 분이 남으면 맨 아래
      const y = i ? 104 + Math.floor((i - 1) / 2) * 142 : 0, x = !i || (i === l.length - 1 && i % 2) ? 'c' : i % 2 ? 'l' : 'r', has = P.has(n), nu = L.some(r => isNew(r) && who(r) === full(n));
      return `<button type="button" class="v-t ${x}${has ? ' on' : ''}" style="top:${x === 'c' && i ? 104 + pairs * 142 : y}px" data-who="${E(n)}">${i ? shot(n, noteOf(n)) : pastor()}${has ? `<u>${HANDS}</u>` : ''}${nu ? `<s>${line(MAIL, 2)}<span class="v-sr">새로 온 말이 있어요</span></s>` : ''}<span class="nm">${has ? `<b>${E(full(n))}이</b> 나를 위해 기도하고 있어요` : `<b>${E(full(n))}</b>`}</span></button>`; };
    box.innerHTML = `<div class="v-ring" style="height:${H}px"><i class="v-track" aria-hidden="true"></i><div class="v-wk"><b>${+w.slice(5, 7)}월 ${+w.slice(8)}일</b>${no > 0 ? `<span>${no}주차</span>` : ''}${W ? '<a href="#teachers">이번 주로</a>' : ''}</div><button type="button" class="v-t me" data-me>${shot(me(), my)}<span class="nm"><b>나</b>${my ? '<small>내가 작성한<br>내용 보기</small>' : W ? '' : '<small>안부를 고르고<br>적어 주세요</small>'}</span></button>${l.map(spot).join('')}</div>` +
      (L.length ? `<h2 class="v-h2">나에게 온 말</h2><div class="v-ml">${L.map((r, i) => `<button type="button" data-letter="${i}" class="${isNew(r) ? 'new' : ''}">${line(MAIL, 1.6)}<b>${E(r.pastor ? '목사님' : r.by)}</b><small>${E(r.at || '')}</small></button>`).join('')}</div>` : '');
  }
  /* 지난 주 돌아보기: 맨 아래, 메뉴 바로 위. 다 읽은 뒤에 닿는다 */
  function weeks() {
    const box = $('weeks'), late = letters(true).some(r => isNew(r) && r.week < week()); box.hidden = $('ring').hidden || !KidNotes.data() || week() <= START; if (box.hidden) return;
    box.innerHTML = `<a href="#journey">지난 주 돌아보기${late && !W ? '<em>새 말</em>' : ''}</a>`;
  }
  /* ---------- 돌아보기: 트랙 세 레인이 안부 세 가지. 주마다 내가 있던 자리를 이어 그리고, 그때 누가 기도하고 어떤 말을 해 주었는지 옆에 둔다 ---------- */
  function journey() {
    const box = $('journey'), D = KidNotes.data(); if (view() !== 'journey') return; if (!root.classList.contains('has-self') || !D) { box.innerHTML = '<p class="v-wait">' + (term() && term().kind === 'lead' ? '안부를 적은 선생님께 보이는 화면이에요.' : '불러오는 중이에요.') + '</p>'; return; }
    const M = KidNotes.moods, l = []; for (let w = week(); w >= START && l.length < 60; w = add(w, -7)) l.push(w); if (!l.length) l.push(week());
    const rows = l.map(w => { const n = mine(w)[0], i = n ? M.indexOf(n.body) : -1; return { w, n, lane: !n ? -1 : i < 0 ? 2 : i, P: [...prayers(w).keys()], L: n ? n.replies.filter(r => !r.mine) : [] }; }), pts = rows.map((r, i) => r.lane < 0 ? '' : `${r.lane * 100 + 50},${i * 100 + 50}`).filter(Boolean).join(' ');
    box.innerHTML = `<a class="v-back" href="#teachers">‹ 선생님</a><h1>지난 주 돌아보기</h1><div class="v-j-h" aria-hidden="true">${M.map(t => `<span>${t.replace(' ', '<br>')}</span>`).join('')}</div><div class="v-j"><svg class="v-j-l" viewBox="0 0 300 ${rows.length * 100}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" vector-effect="non-scaling-stroke"/></svg>${rows.map(r => {
      const nu = r.L.filter(isNew).length, no = Math.round((new Date(r.w) - new Date(START)) / 6048e5) + 1;
      return `<a class="v-j-r" href="#teachers${r.w === week() ? '' : '/' + r.w}"><span class="p">${r.lane < 0 ? '<i class="none"></i>' : `<span style="left:${r.lane * 33.333 + 16.667}%">${face(r.n)}</span>`}</span><span class="t"><b>${+r.w.slice(5, 7)}월 ${+r.w.slice(8)}일</b><em>${r.w === week() ? '이번 주' : no + '주차'}</em>${r.n ? `<q>${E(r.n.body)}</q>` : '<q class="no">안부를 적지 않은 주예요</q>'}${r.P.length ? `<small>${HANDS}${NUM[r.P.length] || r.P.length} 분이 나를 위해 기도</small>` : ''}${r.L.length ? `<small class="${nu ? 'new' : ''}">${line(MAIL, 2)}${E(who(r.L[r.L.length - 1]))}${r.L.length > 1 ? ` 외 ${r.L.length - 1}` : ''}의 말</small>` : ''}</span></a>`; }).join('')}</div>`;
  }
  /* 목사님 게시판의 가장 새 글. 글이 없으면 쓸 수 있는 분에게만 자리를 보인다 */
  let POSTS = null, asked = false;
  async function letter1() {
    const box = $('pastor-say'); if (!asked && term()) { asked = true; try { POSTS = await (await RunnersNav.auth()).rpc('hs_pastor_posts'); } catch (e) { console.warn('pastor posts', e && e.code); } }
    const p = POSTS && POSTS.list && POSTS.list[0]; box.hidden = !p && !(POSTS && POSTS.can); if (box.hidden) return; let s = []; try { s = JSON.parse(localStorage.getItem('nsdhs-hs-letters')) || []; } catch (e) {}
    const n = POSTS.list.filter(x => !s.includes(x.id)).length;
    box.innerHTML = `<a href="pastor-letters.html"><img src="assets/run/pastor.webp" alt=""><span><small>목사님이 선생님께${n ? `<span class="nw">새 글${n > 1 ? ' ' + n : ''}</span>` : ''}</small><b>${p ? E(p.title) : '첫 글을 적어 주세요'}</b>${p ? `<em>${+p.day.slice(5, 7)}월 ${+p.day.slice(8)}일${p.n ? `, 댓글 ${p.n}` : ''}${POSTS.list.length > 1 ? `, 지난 글 ${POSTS.list.length - 1}` : ''}</em>` : '<em>모든 선생님이 읽고 댓글을 달 수 있어요</em>'}</span><i aria-hidden="true">›</i></a>`;
  }
  /* 공과공부: 다가오는 주일 것, 없으면 이번 학기에 가장 나중 것 */
  function lesson(l) {
    const box = $('lesson-say'), t = ymdToday(), L = (l || []).filter(x => x.week >= START), p = L.find(x => x.week >= t) || L[L.length - 1], a = p && Array.isArray(p.attachments) ? p.attachments : [], s = p ? (p.body || (a.find(b => b.t === 'text' && b.text) || {}).text || '').replace(/\s+/g, ' ').trim() : '';
    box.hidden = false; box.innerHTML = `<a class="les" href="lessons.html"><span class="ic">${RunIcons.svg('book', 36)}</span><span><small>공과공부${p ? `, ${+p.week.slice(5, 7)}월 ${+p.week.slice(8)}일 주일` : ''}</small><b>${p ? E(p.title || '제목 없음') : '올해는 매일성경으로 함께해요'}</b><em${s ? ' class="tx"' : ''}>${p ? E(s.slice(0, 120)) || '눌러서 자세히 보기' : '공과가 올라오면 여기에서 바로 볼 수 있어요'}</em></span><i aria-hidden="true">›</i></a>`;
  }
  function links() {
    const T = term(), it = (href, ic, t, sub, x) => `<a class="v-l" href="${href}"${x || ''}><span>${ic ? RunIcons.svg(ic, 30) : HANDS}</span><b>${t}</b>${sub || ''}</a>`;
    $('links-teachers').innerHTML = (T && T.pastor ? it('pastor.html', 'podium', '목회자 화면') : '') + (T && T.admin ? it('council.html', 'whistle', '국장단 포털') : '');
    const pic = (href, k, t) => `<a class="v-l" href="${href}"><span>${RunnersNav.art(k, 38)}</span><b>${t}</b></a>`, fam = T && RunnersTerm.families(T.order, T.teachers).some(f => f.lead && f.lead === T.name && f.cells.length > 1);
    $('links-students').innerHTML = (T && T.kind === 'class' ? pic('contacts.html', 'one', fam ? '우리 대가족<br>학생 정보' : '우리 반<br>학생 정보') : '') + pic('members.html', 'all', '전체 구성원'); // 반이 없는 분은 전체 구성원만. // 지난 출석과 관계도는 전체 메뉴에
    if (T) try { const c = me() + '|' + (T.kind === 'class' ? 1 : 0); if (localStorage.getItem('nav_class') !== c) { localStorage.setItem('nav_class', c); RunnersNav.refresh(); } } catch (e) {}
    if (T && hash()[1] === 'past' && view() === 'students') { history.replaceState(null, '', '#students'); if (T.kind === 'class') Hist.open(); } // 전체 메뉴의 지난 출석
  }

  /* ---------- 아래에서 올라오는 판 ---------- */
  const sh = document.createElement('div'); sh.className = 'v-sh'; sh.hidden = true; document.body.append(sh); let cur = null, from = null;
  function open(o) { from = document.activeElement; cur = o; sh.hidden = false; document.documentElement.classList.add('vs-on'); history.pushState({ vs: 1 }, ''); paint(true); sh.querySelector('.v-x').focus({ preventScroll: true }); }
  function shut() { const f = from && (from.dataset.fk ? `[data-fk="${CSS.escape(from.dataset.fk)}"]` : from.dataset.who ? `[data-who="${CSS.escape(from.dataset.who)}"]` : from.dataset.letter ? `[data-letter="${from.dataset.letter}"]` : from.hasAttribute('data-me') ? '[data-me]' : ''); sh.hidden = true; sh.innerHTML = ''; cur = null; document.documentElement.classList.remove('vs-on'); draw(); const b = f && (from.dataset.fk ? $('fam-go') : $('ring')).querySelector(f); if (b) b.focus({ preventScroll: true }); }
  const close = () => { if (history.state && history.state.vs) history.back(); else shut(); };
  addEventListener('popstate', e => { if (!sh.hidden && !(e.state && e.state.vs)) shut(); });
  const letter = r => `<div class="v-let"><p>${E(r.body)}</p><small>${E(who(r))}${r.at ? ', ' + E(r.at) : ''}${r.only ? '. 나에게만 온 말이에요' : ''}</small></div>`;
  function paint(first) {
    if (!cur) return; const top = (sh.querySelector('.v-in') || {}).scrollTop || 0, L = letters(); let pic, name, h = '';
    if (cur.me) {
      const my = mine(at())[0], P = [...prayers().keys()]; pic = shot(me(), my); name = W ? `${+W.slice(5, 7)}월 ${+W.slice(8)}일의 나` : my ? '내가 작성한 내용' : '이번 주 어떠셨어요?';
      h = `${W ? (my ? `<p class="v-mood txt">${E(my.body)}</p>` : '<p class="v-sub">이 주에 적은 안부가 없어요.</p>') : `<div class="v-self h-self"><div>${selfHtml(true)}</div></div>`}${P.length ? `<h3>나를 위해 기도하고 있는 분</h3><ul class="v-pr">${P.map(n => `<li>${HANDS}${E(full(n))}</li>`).join('')}</ul>` : ''}`;
    } else if (cur.letter != null) {
      const r = L[cur.letter]; if (!r) return close(); read([r]); pic = r.pastor ? pastor() : shot(r.by); name = who(r);
      h = letter(r) + (L.length > 1 ? `<div class="v-pg"><button type="button" data-go="-1"${cur.letter ? '' : ' disabled'} aria-label="앞의 말">‹</button><span>${cur.letter + 1} / ${L.length}</span><button type="button" data-go="1"${cur.letter < L.length - 1 ? '' : ' disabled'} aria-label="다음 말">›</button></div>` : '');
    } else if (cur.kid) { // 대가족의 다른 반 아이: 이번 주에 만났는지와 함께 보기로 한 기도제목
      const T = term(), s = T && (T.cells[cur.cls] || []).find(x => x.name === cur.kid); if (!s) return close();
      const w = week(), st = ((loadAttendanceFromStorage()[w] || {})[s.name] || {}).status || '', look = st ? KidNotes.famLook(s.name, cur.cls, w, st) : '', N = (KidNotes.data() || { list: [] }).list.filter(n => !n.mine && (n.fam || T.pastor) && n.student === s.name && n.cls === cur.cls && (!n.done || n.week === w)).slice(0, 3);
      pic = Photos.avatarImg(s.name, s.gender || STUDENT_GENDER[s.name], 108); name = s.name;
      h = `<p class="v-sub">${E(cur.cls)}${(T.teachers[cur.cls] || []).length ? ', ' + T.teachers[cur.cls].map(t => E(full(t))).join(', ') : ''}</p>${st ? `<p class="v-km ${st === 'absent' ? 'no' : ''}"><b>${KID_ST[st]}</b>${look ? E(look) : ''}</p>` : '<p class="v-sub">이번 주는 아직 적기 전이에요.</p>'}` +
        (N.length ? '<h3>함께 기도해 주세요</h3>' + N.map(n => `<div class="v-let"><p>${E(n.body)}</p><small>${E(KidNotes.day(n.week))}, ${E(full(n.by))}</small></div>${KidNotes.answer(n)}<div class="v-kb"><button type="button" class="p" data-kn-pray="${n.id}" aria-pressed="${!!n.prayed}">${HANDS}${n.prayed ? '기도하고 있어요' : '기도할게요'}</button><button type="button" data-kn-reply="${n.id}">답 쓰기</button></div>`).join('') : '<p class="v-sub">함께 나눈 기도제목은 아직 없어요.</p>');
    } else {
      const n = cur.who === '목사님' ? null : noteOf(cur.who), T = term(), cell = T && T.order.find(c => (T.teachers[c] || []).includes(cur.who)), my = L.filter(r => who(r) === full(cur.who)); read(my);
      pic = cur.who === '목사님' ? pastor() : shot(cur.who, n); name = full(cur.who);
      h = (cell ? `<p class="v-sub">${E(cell)}</p>` : '') + (prayers().has(cur.who) ? `<p class="v-for">${HANDS}나를 위해 기도하고 있어요</p>` : '') + (n ? `<p class="v-mood${KidNotes.moods.includes(n.body) ? '' : ' txt'}">${E(n.body)}</p>` : cur.who === '목사님' ? '' : '<p class="v-sub">' + (W ? '이 주에 나눈 안부가 없어요.' : '이번 주에 나눈 안부가 아직 없어요.') + '</p>');
      if (n) h += `<div class="v-ac"><button type="button" class="p" data-kn-pray="${n.id}" aria-pressed="${!!n.prayed}"><span>${HANDS}</span>${n.prayed ? '기도하고 있어요' : '기도할게요'}</button><button type="button" data-kn-reply="${n.id}"><span>${line(MAIL)}</span>${T && T.pastor ? '답 쓰기' : '한마디'}</button></div><p class="v-sub">${T && T.pastor ? '(답은 이 글을 함께 보는 분들께도 보여요)' : '(한마디는 선생님께만 전달됩니다)'}</p>` +
        n.replies.filter(r => r.mine).map(r => `<div class="v-let out"><p>${E(r.body)}</p><small>내가 전한 말${r.at ? ', ' + E(r.at) : ''} <button type="button" data-kn-del="${r.id}">지우기</button></small></div>`).join('');
      if (my.length) h += '<h3>나에게 온 말</h3>' + my.map(letter).join('');
      else if (cur.who === '목사님' && !prayers().has(cur.who)) h += '<p class="v-sub">안부를 남기시면 목사님이 읽고 함께 기도하세요.</p>';
    }
    sh.innerHTML = `<div class="v-bg" data-x></div><div class="v-in${first ? ' up' : ''}" role="dialog" aria-modal="true" aria-label="${E(name)}"><button type="button" class="v-x" data-x aria-label="닫기">${line('M6 6L18 18M18 6L6 18', 2)}</button><div class="v-big">${pic}</div><h2>${E(name)}</h2>${h}</div>`; sh.querySelector('.v-in').scrollTop = top;
  }
  sh.addEventListener('keydown', e => { if (e.key === 'Escape') return close(); if (e.key !== 'Tab') return; const f = [...sh.querySelectorAll('button:not([disabled]),a[href]')], a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } });
  sh.addEventListener('click', e => {
    if (e.target.closest('[data-x]')) return close(); if (e.target.closest('[data-kid]')) return writeNote('');
    const g = e.target.closest('[data-go]'); if (g) { const d = +g.dataset.go; cur.letter += d; paint(); const b = sh.querySelector(`[data-go="${d}"]:not([disabled])`) || sh.querySelector('[data-go]:not([disabled])'); if (b) b.focus(); return; }
    const m = e.target.closest('[data-mood]'); if (m) return pickMood(m);
    const p = e.target.closest('[data-kn-pray]'); if (p) setTimeout(() => { const b = sh.querySelector(`[data-kn-pray="${p.dataset.knPray}"]`); if (b) b.focus({ preventScroll: true }); });
  });
  $('ring').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-me')) open({ me: 1 }); else if (b.dataset.letter) open({ letter: +b.dataset.letter }); else if (b.dataset.who) open({ who: b.dataset.who }); });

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
    const b = $('below'), tabs = document.querySelector('.r-tabs'), y = view() === 'calendar' && innerWidth < 880 && tabs ? tabs.getBoundingClientRect().top : 0, l = y ? [['bd-tile', '다가오는 생일'], ['sch-tile', '다가오는 일정'], ['serve-tile', '내 섬김'], ['links-cal', '공과공부와 예배위원']].filter(([id]) => !$(id).hidden && $(id).getBoundingClientRect().top > y - 30) : [];
    b.hidden = !l.length; if (l.length && b.dataset.to !== l[0][0]) { b.dataset.to = l[0][0]; b.innerHTML = `아래에 ${l[0][1]}${/원$|김$|정$|일$/.test(l[0][1]) ? '이' : '가'} 더 있어요` + line('M6 9L12 15L18 9', 2.2); }
  }
  addEventListener('scroll', below, { passive: true }); addEventListener('resize', below); $('below').onclick = () => $($('below').dataset.to).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  function draw() { if (view() === 'calendar') { planRead(); evSave(); } go(); ring(); weeks(); journey(); links(); letter1(); if (window.PastorView) PastorView.draw(); if (!sh.hidden) paint(); strip(); below(); }
  function show() { const v = view(); DAY = ''; root.dataset.view = v; W = v === 'teachers' && /^20\d\d-\d\d-\d\d$/.test(hash()[1] || '') && hash()[1] < week() && hash()[1] >= START ? hash()[1] : '';
    if ((v === 'journey' || W) && KidNotes.data() && KidNotes.more()) KidNotes.loadAll().catch(e => { console.warn(e); KidNotes.toast('지난 글을 불러오지 못했어요. 인터넷을 확인해 주세요'); }); $('view-title').textContent = NAMES[v]; draw(); scrollTo(0, 0); }
  addEventListener('hashchange', show); KidNotes.on(draw); show();
  /* 얼굴을 누르면: 짧게 떨리고(안드로이드), 살짝 눌린 것이 보인 다음 열린다. 움직임을 줄인 휴대폰은 바로 연다 */
  function tap(el, go) {
    if (document.querySelector('.hit')) return; if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
    el.classList.add('hit'); setTimeout(() => { go(); el.classList.remove('hit'); }, 130);
  }
  return { below, draw, lesson, tap, face, shot, kid(n, cls) { open({ kid: n, cls }); }, teacher(n) { open({ who: n }); }, hands: HANDS, check: line(CHECK, 2.4), date: when, NAMES };
})();
