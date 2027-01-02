/* 홈에서 말씀 카드 소식을 알린다: 나온 카드(선생님), 올라온 글(목사님), 돌아온 글(쓰는 분). dashboard.html에서 부른다
   무엇을 띄울지는 저장소가 정하고(hs_sermon의 pop) 한 번 띄운 것은 다시 내주지 않는다. 생일 창이 떠 있으면 닫은 다음에 띄운다 */
window.SermonPop = (function () {
  var START = '2027-01-03', $ = function (id) { return document.getElementById(id); };
  function last() { var d = new Date(Date.now() + 9 * 36e5); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); } // 가장 최근 주일(한국)
  function md(w) { return +w.slice(5, 7) + '월 ' + +w.slice(8) + '일'; }
  /* 전체 메뉴의 큰 단추: 맡은 분의 이름과 한 줄 */
  function flag(r, name) {
    var v = '', m = r.writers.filter(function (x) { return x.n === name; })[0], now = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, w = r.work[0];
    if (r.duty) v = name + '|' + (w && w.state === 'back' ? '목사님이 고칠 곳을 알려 주셨어요' : w && w.state === 'sent' ? '목사님이 확인하고 계세요' : w ? '쓰던 글이 있어요' : m && m.m && m.m.indexOf(now) >= 0 ? now + '월은 선생님 차례예요' : '주일 말씀을 짧게 정리해 주세요');
    try { if ((localStorage.getItem('nav_sermon') || '') === v) return; if (v) localStorage.setItem('nav_sermon', v); else localStorage.removeItem('nav_sermon'); } catch (e) { return; }
    window.RunnersNav && RunnersNav.refresh();
  }
  function todo(r) { // 홈에 남는 한 줄. 할 일을 마치면 없어진다
    var t = '', u = 'sermon.html', w = r.work[0], week = last();
    if (r.ok && w) { t = md(w.week) + ' 말씀 요약이 올라왔어요.'; u += '#ok'; }
    else if (r.duty) {
      u += '#write'; if (w && w.state === 'back') t = '목사님이 고칠 곳을 알려 주셨어요.'; else if (w && w.state === 'draft') t = md(w.week) + ' 말씀 요약을 쓰고 있어요. 이어서 써 주세요.';
      else if (!w && week >= START && !r.list.some(function (x) { return x.week === week; })) t = md(week) + ' 말씀 요약을 써 주세요.';
    }
    var a = $('sermon-todo'); if (a) { a.hidden = !t; a.href = u; $('sermon-todo-text').textContent = t; }
  }
  var SAY = {
    out: ['이번 주일 말씀 요약 카드가 나왔습니다', '혹시 결석한 친구들에게 보내 주시는 건 어떨까요?', '말씀 카드 보내러 가기', 'sermon.html'],
    sent: ['말씀 요약이 올라왔습니다', '확인하고 승인해 주시면 선생님들께 나갑니다.', '확인하러 가기', 'sermon.html#ok'],
    back: ['목사님이 고칠 곳을 알려 주셨습니다', '고쳐서 다시 보내 주세요.', '고치러 가기', 'sermon.html#write']
  };
  var CSS = '.sp{width:min(360px,calc(100vw - 40px));margin:auto;padding:0;border:0;border-radius:24px;background:#fff;color:var(--r-ink);overflow:hidden;outline:0}.sp::backdrop{background:rgba(20,28,34,.55)}.sp-a{display:block;width:100%;height:auto;background:#F6D77A}.sp-b{padding:22px 22px 18px;text-align:center}.sp h2{margin:0;font-size:22px;line-height:1.4;letter-spacing:-.04em;word-break:keep-all}.sp p{margin:8px 0 20px;font-size:16.5px;line-height:1.6;color:var(--r-ink2);word-break:keep-all}.sp .r-btn{min-height:54px;font-size:17px}.sp button{display:block;width:100%;min-height:48px;margin-top:4px;border:0;background:none;font:inherit;font-size:16px;color:var(--r-muted);cursor:pointer}@media (prefers-reduced-motion:no-preference){.sp[open]{animation:sp .28s cubic-bezier(.2,.9,.3,1.1)}@keyframes sp{from{transform:translateY(18px) scale(.97);opacity:0}}}';
  var ART = '<svg class="sp-a" viewBox="0 0 360 150" aria-hidden="true"><g stroke="#2B2314" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-7 120 90)"><path d="M62 34l104-3 3 130-108 2z" fill="#fff"/><path d="M78 62c16-4 28 3 44-1s20 1 28-1M78 84c20 3 40-3 70 0M79 104c16-3 28 2 44 0" fill="none"/></g><g transform="rotate(6 240 90)"><path d="M188 26h106v140H188z" fill="#BFE6F2"/><path d="M241 84c-9-17-33-9-26 9 5 12 17 18 26 27 9-9 21-15 26-27 7-18-17-26-26-9z" fill="#F0705A"/></g></g><path d="M96 24l46-5 2 18-46 5z" fill="#8FD0C5" opacity=".9"/><path d="M226 14l46 5-2 18-46-5z" fill="#F29CAB" opacity=".9"/></svg>';
  var wait = null;
  function busy() { return document.querySelector('dialog[open], .kn-ed:not([hidden]), .v-sh:not([hidden]), .r-sheet-open'); }
  function show() {
    if (!wait || window.PastorLook || $('app-root').dataset.view !== 'home' || busy()) return;
    var p = wait, s = SAY[p.k]; wait = null; if (!s) return;
    if (!$('sp-css')) { var c = document.createElement('style'); c.id = 'sp-css'; c.textContent = CSS; document.head.append(c); }
    var d = document.createElement('dialog'); d.className = 'sp'; d.tabIndex = -1; d.setAttribute('aria-labelledby', 'sp-h');
    d.innerHTML = ART + '<div class="sp-b"><h2 id="sp-h">' + s[0] + '</h2><p>' + s[1] + '</p><a class="r-btn r-btn-accent r-btn-block" href="' + s[3] + '">' + s[2] + '</a><button type="button">나중에</button></div>';
    d.onclick = function (e) { if (e.target === d || /^(A|BUTTON)$/.test(e.target.tagName)) d.close(); }; d.onclose = function () { d.remove(); };
    document.body.append(d); d.showModal(); d.focus();
    RunnersNav.auth().then(function (A) { return A.rpc('hs_sermon_seen', { k: p.key }); }).catch(function (e) { console.warn('sermon', e.code); }); // 띄운 뒤에만 적어 둔다
  }
  document.addEventListener('close', function () { setTimeout(show, 350); }, true); // 앞의 창을 닫은 다음
  addEventListener('hashchange', function () { setTimeout(show, 350); });
  async function load() {
    if (!window.RunnersIn || !RunnersIn.who()) return;
    try { var r = await (await RunnersNav.auth()).rpc('hs_sermon'); if (!r || !r.list) return; flag(r, RunnersIn.who().name); todo(r); wait = r.pop; setTimeout(show, 900); } // 생일 창이 먼저 뜨게 조금 기다린다
    catch (e) { console.warn('sermon', e.code || e); }
  }
  addEventListener('pageshow', function (e) { if (e.persisted) load(); });
  if ($('app-root')) load();
  return { flag: flag, last: last, md: md, START: START };
})();
