/* 목사님이 보시는 홈, 선생님, 학생 화면(dashboard.html). 부장(hs_notes의 all)은 홈은 선생님들과 같고, 선생님과 학생 화면에서 이 전체를 함께 본다. 이번 주를 수로 먼저 보이고, 누르면 이름과 내용을 본다
   누가 한 일인지 주어를 쓴다: 학생을 만난 것은 선생님이다. 선생님 기도제목과 학생 기도제목은 나눈다
   받은 것만 그린다. 누가 무엇을 볼 수 있는지는 저장소가 정한다. 이름은 적지 않는다 */
window.PastorView = (function () {
  const $ = id => document.getElementById(id), root = $('app-root'), E = s => KidNotes.esc(s), term = () => typeof TERM !== 'undefined' && TERM && TERM.order ? TERM : null, week = () => getRecentWeeks(1)[0];
  const PRAY = '기도가 필요해요', TIRED = '조금 지쳤어요', WELL = '잘 지냈어요', BAD = ['tired', 'worry', 'sick', 'silent'], LOOK = { tired: '힘들어 보여요', worry: '걱정돼요', sick: '아팠어요', silent: '연락이 안 됐어요' };
  const md = w => `${+w.slice(5, 7)}월 ${+w.slice(8)}일`, bar = l => `<div class="pv-bar" aria-hidden="true">${l.filter(x => x[0]).map(([n, c]) => `<i class="${c}" style="flex:${n}"></i>`).join('')}</div>`, nums = l => `<div class="pv-n">${l.map(([n, c, t]) => `<div><b>${n}</b><span><i class="${c}"></i>${t}</span></div>`).join('')}</div>`;
  const WAIT = '<p class="v-wait">불러오는 중이에요.</p>', FAIL = '<div class="d-alert">선생님들이 적은 글을 불러오지 못했어요. 인터넷을 확인하고 다시 열어 주세요.</div>';
  let names = false, cls = '', all = false; // 펼쳐 본 것

  /* ---------- 셈 ---------- */
  function teachers() { // 안부를 남기는 선생님: 대가족에 든 담임과 섬김. 그 밖에 이번 주에 글을 남긴 분도 센다
    const D = KidNotes.data(), T = term(), w = week(), by = new Map(), where = {}; T.order.forEach(c => (T.teachers[c] || []).forEach(n => { where[n] = where[n] || c; }));
    (D.every || D.fams).forEach(f => [...f.cells.flatMap(c => T.teachers[c] || []), ...(f.members || [])].forEach(n => by.set(n, null)));
    D.list.forEach(n => { if (!n.mine && !n.student && n.cls !== '목사님' && n.week === w && !by.get(n.by)) by.set(n.by, n); }); by.delete(T.name);
    const g = { pray: [], tired: [], well: [], none: [] }; by.forEach((n, t) => g[!n ? 'none' : KidNotes.moodOf(n) === TIRED ? 'tired' : KidNotes.moodOf(n) === WELL ? 'well' : 'pray'].push({ t, n, c: where[t] || '섬김' })); g.total = by.size; return g;
  }
  const came = g => g.total - g.none.length, sum = () => { const g = teachers(); return came(g) ? `전체 ${g.total}명 중 ${came(g)}명이 안부를 남겼어요` : ''; };
  const asks = () => { const l = KidNotes.data().list.filter(n => !n.mine && n.cls !== '목사님' && n.week === week()); return { t: l.filter(n => !n.student && !KidNotes.greet(n)), s: l.filter(n => n.student) }; };
  function kids() {
    const rows = RunnersTerm.week(term(), termStarted() ? loadAttendanceFromStorage()[week()] : null).filter(r => r.total), sum = f => rows.reduce((n, r) => n + f(r), 0), o = { rows, total: sum(r => r.total), met: sum(r => r.came), miss: sum(r => r.absent.length) }; o.left = o.total - o.met - o.miss; return o;
  }
  const X = () => PASTOR_EXTRA && PASTOR_EXTRA !== 'loading' ? PASTOR_EXTRA : null;
  function past() { // 이번 학기 지난 주일에 선생님들이 만난 학생 수. 오래된 주부터
    const x = X(), T = term(), by = {}; if (x) x.att.forEach(r => { if (r.week >= RunnersTerm.START && r.week < week() && T.of[r.student] && (r.status === 'full' || r.status === 'partial')) (by[r.week] = by[r.week] || new Set()).add(r.student); });
    return Object.keys(by).sort().slice(-3).map(w => [w, by[w].size]);
  }
  function care() { // 두 주 넘게 못 만난 아이, 급한 기도, 선생님이 이번 주에 살펴 달라고 남긴 아이. 한 아이는 한 번만
    const x = X(), T = term(), out = new Map(); if (x) { const att = {}; x.att.forEach(r => { if (r.status) (att[r.week] = att[r.week] || {})[r.student] = { status: r.status, cell: T.of[r.student] || r.cell }; });
      PastorCalc.careList({ roster: pastorRoster(), att, prayers: x.prayers, notes: [], base: week() }).forEach(c => out.set(c.name, c.reason === 'absent' ? `${c.weeks}주째 못 만남` : '급한 기도')); }
    KidNotes.lookRows(y => { if (!y.mine && y.week === week() && BAD.includes(y.look) && T.of[y.student]) { const had = out.get(y.student); out.set(y.student, had && !had.includes(LOOK[y.look]) ? `${had}<br>${LOOK[y.look]}` : LOOK[y.look]); } return false; });
    return [...out].map(([n, why]) => ({ n, why, c: T.of[n] }));
  }

  /* ---------- 홈 ---------- */
  /* 읽지 않은 한마디와, 목사님을 위해 기도하는 선생님. 있을 때만 한 줄씩 */
  function mine() {
    const k = Views.forMe(), w = Views.news(), li = (t, a, ic, b, n) => `<${t} class="pv-m${n ? ' new' : ''}" ${a}><span>${ic}</span><b>${b}</b>${n ? `<em><span class="v-sr">안 읽은 한마디 </span>${n}</em>` : ''}<i aria-hidden="true">›</i></${t}>`;
    return (w ? li('a', `href="${w.url}"`, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6H20.5V18.5H3.5ZM4 6.5L12 13L20 6.5"/></svg>', w.t, w.n) : '') + (k.pray ? li('button', 'type="button" data-pm', Views.hands, `${k.who} 목사님을 위해 기도해요`) : '');
  }
  const PEN = 'M4.5 19.5l1-4.2L16 4.8a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.7 18.5z M14 6.8l3.2 3.2', BOOK = 'M12 6.5C10 5 7 4.600 4 5v13c3-.4 6 0 8 1.500 2-1.500 5-1.900 8-1.500V5c-3-.4-6 0-8 1.500z M12 6.500v13';
  const pen = (url, d, t, s) => `<a href="${url}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><span><b>${t}</b><small>${s}</small></span></a>`, WRITE = `<div class="pv-w2">${pen('pastor-letters.html#write', PEN, '메시지 쓰기', '선생님 모두께')}${pen('lessons.html#write', BOOK, '공과 쓰기', '주일 GBS')}</div>`;
  function home() {
    const D = KidNotes.data(), card = (url, t, h) => `<a class="pv-c" href="${url}"><small>${t}<i aria-hidden="true">›</i></small>${h}</a>`, k = kids(), p = past().slice(-1)[0]; let h = '';
    if (!D) h = typeof NOTES_BAD !== 'undefined' && NOTES_BAD ? FAIL : WAIT;
    else {
      const g = teachers(), a = asks(), come = [...g.pray, ...g.tired, ...g.well], say = [g.pray.length ? `${PRAY} ${g.pray.length}명` : '', g.tired.length ? `${TIRED} ${g.tired.length}명` : ''].filter(Boolean).join(', ');
      h = card('#teachers', '선생님', `<b>${come.length ? `${g.total}명 중 ${come.length}명이 안부를 남겼어요` : '아직 안부를 남긴 선생님이 없어요'}</b>${come.length ? `<span class="pv-f">${come.slice(0, 7).map(x => Views.shot(x.t, x.n, 1)).join('')}</span>` : ''}${say ? `<em>${say}</em>` : ''}`) +
        card('prayer.html', '이번 주 기도제목', `<span class="pv-2"><span class="t"><b>${a.t.length}개</b>선생님 기도제목</span><span class="s"><b>${a.s.length}개</b>학생 기도제목</span></span>`);
    }
    return mine() + h + card('#students', '학생', k.met + k.miss ? `<b>선생님들이 ${k.total}명 중 ${k.met}명을 만났어요</b>${bar([[k.met, 'a'], [k.miss, 'b'], [k.left, 'c']])}<em>못 만남 ${k.miss}명, 아직 안 적음 ${k.left}명${p ? `<br>${md(p[0])}에는 ${p[1]}명을 만났어요` : ''}</em>` : `<b>${md(week())} 출석은 아직 적기 전이에요</b><em>학생 ${k.total}명</em>`) + WRITE;
  }

  /* ---------- 선생님 ---------- */
  function folks() {
    const D = KidNotes.data(); if (!D) return typeof NOTES_BAD !== 'undefined' && NOTES_BAD ? FAIL : WAIT;
    const g = teachers(), faces = l => `<div class="pv-g">${l.map(x => `<button type="button" data-pw="${E(x.t)}">${Views.shot(x.t, x.n, 1)}<span>${E(x.t)}</span></button>`).join('')}</div>`, sec = (t, l, h) => l.length ? `<h2 class="pv-h">${t} <small>${l.length}명</small></h2>${h(l)}` : '';
    const rows = l => l.map(x => `<div class="pv-r"><button type="button" class="w" data-pw="${E(x.t)}">${Views.shot(x.t, x.n, 1)}<span><b>${E(KidNotes.hon(x.t))}<small>${E(x.c)}</small></b><em>${x.n.body === PRAY ? '따로 적은 글은 없어요' : E(x.n.body)}</em></span></button><div class="b"><button type="button" class="p" data-kn-pray="${x.n.id}" aria-pressed="${!!x.n.prayed}">${x.n.prayed ? '기도하고 있어요' : '기도할게요'}</button><button type="button" class="p" data-kn-reply="${x.n.id}">${(x.n.replies || []).some(r => r.mine) ? '한마디 더 보내기' : '한마디 보내기'}</button></div></div>`).join(''), mix = l => { const t = l.filter(x => KidNotes.words(x.n)), m = l.filter(x => !KidNotes.words(x.n)); return rows(t) + (m.length ? faces(m) : ''); }; // 글을 적은 분은 글이 보이게, 안부만 고른 분은 얼굴만
    return (D.all ? '<h2 class="pv-t">전체 선생님</h2>' : '') + `<p class="pv-s">${md(week())} 주, 선생님 ${g.total}명</p>` + nums([[g.pray.length, 'b', '기도가<br>필요해요'], [g.tired.length, 'd', '조금<br>지쳤어요'], [g.well.length, 'a', '잘<br>지냈어요'], [g.none.length, 'c', '아직<br>안 남김']]) + bar([[g.pray.length, 'b'], [g.tired.length, 'd'], [g.well.length, 'a'], [g.none.length, 'c']]) +
      sec(PRAY, g.pray, rows) + sec(TIRED, g.tired, mix) + sec(WELL, g.well, mix) +
      (g.none.length ? `<button type="button" class="pv-o" data-pn aria-expanded="${names}"><span>아직 안 남기신 분 ${g.none.length}명</span><i aria-hidden="true">${names ? '⌃' : '⌄'}</i></button>${names ? `<p class="pv-w">${g.none.map(x => E(x.t)).join(', ')}</p>` : ''}` : '') +
      `<a class="pv-o" href="prayer.html"><span>기도제목 모두 보기</span><i aria-hidden="true">›</i></a>`;
  }

  /* ---------- 학생 ---------- */
  function pupils() {
    const T = term(), k = kids(), day = (termStarted() && loadAttendanceFromStorage()[week()]) || {}, st = n => (day[n] || {}).status, hue = n => { const s = st(n); return !s ? 'c' : s === 'absent' ? 'b' : 'a'; }, L = care(), P = past(), pic = n => Photos.avatarImg(n, (T.info[n] || {}).gender || '', 52);
    const room = r => `<div class="pv-in"><h3>${E(r.cell)}<small>${r.teachers.map(t => E(t) + ' 선생님').join(', ')}</small></h3><div class="pv-g">${T.cells[r.cell].map(s => `<button type="button" data-pk="${E(s.name)}">${pic(s.name)}<span>${E(s.name)}</span><small class="${hue(s.name)}">${{ a: '만남', b: '못 만남', c: '아직' }[hue(s.name)]}</small></button>`).join('')}</div></div>`;
    return `<p class="pv-s">${md(week())} 주일, 선생님들이 적은 기록</p>` + nums([[k.met, 'a', '선생님이<br>만남'], [k.miss, 'b', '선생님이<br>못 만남'], [k.left, 'c', '아직<br>안 적음']]) + bar([[k.met, 'a'], [k.miss, 'b'], [k.left, 'c']]) + (P.length ? `<p class="pv-s">만난 학생: ${P.map(([w, n]) => `${md(w)} ${n}명`).join(', ')}, 이번 주 ${k.met}명</p>` : '') +
      `<h2 class="pv-h">살펴볼 아이들 <small>${L.length}명</small></h2>` + (L.length ? (all ? L : L.slice(0, 4)).map(x => `<button type="button" class="pv-k" data-pk="${E(x.n)}">${pic(x.n)}<span><b>${E(x.n)}</b><small>${E(x.c)}</small></span><em>${x.why}</em></button>`).join('') + (L.length > 4 ? `<button type="button" class="pv-o" data-pa aria-expanded="${all}"><span>${all ? '접기' : `${L.length - 4}명 더 보기`}</span><i aria-hidden="true">${all ? '⌃' : '⌄'}</i></button>` : '') : '<p class="pv-w">지금은 따로 살펴볼 아이가 없어요.</p>') +
      `<h2 class="pv-h">반별로 <small>동그라미 하나가 한 명</small></h2><div class="pv-cl">${k.rows.map(x => `<button type="button" data-pc="${E(x.cell)}" aria-expanded="${x.cell === cls}" aria-label="${E(x.cell)}, ${x.total}명 중 ${x.came}명 만남${x.total - x.done ? `, ${x.total - x.done}명 안 적음` : ''}"><b>${E(x.cell)}</b><span>${T.cells[x.cell].map(s => `<i class="${hue(s.name)}"></i>`).join('')}</span><em>${x.done ? `${x.came}/${x.total}` : '아직'}</em></button>${x.cell === cls ? room(x) : ''}`).join('')}</div>`;
  }

  function put(id, h) { const b = $(id); if (b.dataset.h === h) return; const f = b.contains(document.activeElement) && document.activeElement, a = f && ['knPray', 'knReply', 'pw', 'pk', 'pc', 'pn', 'pa'].find(x => f.dataset[x] !== undefined), key = a && `[data-${a.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(f.dataset[a])}"]`; b.innerHTML = h; b.dataset.h = h; const n = key && b.querySelector(key); if (n) n.focus({ preventScroll: true }); }
  /* 부장은 지난 주일 출석만 더 받는다. 옛 기도 표와 메모는 부르지 않는다 */
  function extra() {
    if (PASTOR_EXTRA) return; PASTOR_EXTRA = 'loading';
    Hub.select('attendance?select=cell,week,student,status&week=gte.' + PastorCalc.addDays(PastorCalc.baseSunday(new Date()), -56)).then(a => a || [], e => { console.warn(e); return []; }).then(att => { PASTOR_EXTRA = { prayers: [], notes: [], att }; draw(); });
  }
  function draw() {
    const T = term(), D = KidNotes.data(), on = !!T && T.pastor && T.kind === 'lead' && !(D && !D.pastor), all2 = !!T && !T.pastor && T.kind === 'lead' && !!D && !!D.all; root.classList.toggle('is-pastor', on); root.classList.toggle('is-chief', all2); ['pv-home', 'pv-teachers', 'pv-students'].forEach((i, k) => { $(i).hidden = !(on || (all2 && k)); }); const inner = on && /^(teachers|students)$/.test(root.dataset.view); $('pv-back').hidden = !inner; document.documentElement.classList.toggle('pv-inner', inner);
    if (all2) { if ($('three').nextElementSibling !== $('pv-teachers')) $('three').after($('pv-teachers')); extra(); put('pv-teachers', folks()); put('pv-students', pupils()); } if (!on) return;
    $('hello-title').innerHTML = '목사님,<br>이번 주 고등부입니다'; put('pv-home', home()); put('pv-teachers', folks()); put('pv-students', pupils());
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-pm],[data-pw],[data-pk],[data-pc],[data-pn],[data-pa]'); if (!b) return; const d = b.dataset;
    if (d.pm !== undefined) Views.mine(); else if (d.pw) Views.tap(b, () => Views.teacher(d.pw)); else if (d.pk) Views.tap(b, () => Views.kid(d.pk, term().of[d.pk])); else { if (d.pc) cls = cls === d.pc ? '' : d.pc; else if (d.pn !== undefined) names = !names; else all = !all; draw(); if (d.pc && cls) document.querySelector('.pv-in').scrollIntoView({ block: 'nearest' }); }
  });
  /* 홈에서 들어간 화면은 홈으로 돌아간다(runners-nav.js가 읽는다). 다른 길로 들어가면 지운다 */
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a) return; try { if (a.closest('#pv-home') && !/^#/.test(a.getAttribute('href'))) sessionStorage.setItem('r_from', a.getAttribute('href').split('#')[0]); else sessionStorage.removeItem('r_from'); } catch (x) {} });
  return { draw, sum };
})();
Views.draw();
