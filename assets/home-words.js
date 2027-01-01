/* 첫 화면의 목사님 글: 선생님들께 전하는 인사와 성경 말씀 (dashboard.html에서 보이고 admin.html에서 적는다)
   누가 고칠 수 있는지는 저장소가 정한다(hs_home_words_save). 글은 이 파일에 적지 않는다 */
window.HomeWords = (function () {
  var KEY = 'nsdhs-home-words', W = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  try { W = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} // 지난번에 본 글을 먼저 보여 화면이 밀리지 않게 한다
  async function rpc(n, a) { return (window.RunnersAuth || await RunnersNav.auth()).rpc(n, a); }
  async function load() { W = await rpc('hs_home_words'); try { localStorage.setItem(KEY, JSON.stringify({ hello: W.hello, verse: W.verse, ref: W.ref })); } catch (e) {} return W; }
  function save(w) { return rpc('hs_home_words_save', { hello: w.hello, verse: w.verse, ref: w.ref }); }
  function bare(s) { return String(s || '').trim().replace(/^["“”\s]+|["“”\s]+$/g, ''); }
  function html(w) {
    w = w || W; if (!w) return '';
    if (!w.verse && !w.hello) return '';
    return '<div class="s-pw">' + (w.verse ? '<blockquote class="s-word"><p>“' + esc(bare(w.verse)) + '”</p><cite>' + esc(w.ref) + '</cite></blockquote>' : '') +
      (w.hello ? '<div class="s-hi"><p>' + esc(w.hello) + '</p></div>' : '') + '</div>';
  }
  return { load: load, save: save, html: html, now: function () { return W; } };
})();
