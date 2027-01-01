/* 담임이 못 오는 주일: 대신 맡는 선생님과 함께 모이는 반. 누가 무엇을 보는지는 저장소(hs_covers)가 정한다. 못 읽으면 없는 것으로 둔다 */
window.Covers = (function () {
  var D = null, P = null;
  function md(w) { return +w.slice(5, 7) + '월 ' + +w.slice(8) + '일'; }
  function load(again) {
    if (again) P = null;
    return P || (P = RunnersNav.auth().then(function (A) { return A.rpc('hs_covers'); }).then(function (d) { D = d && Array.isArray(d.list) ? d : { list: [] }; return D; }, function (e) { console.warn('covers', e); P = null; D = { list: [], bad: true }; return D; }));
  }
  /* 내가 그날 맡는 반: 대신 맡거나 우리 반으로 모이는 반 */
  function cells(week) { return D ? D.list.filter(function (c) { return c.week === week && (c.me === 'sub' || c.me === 'host'); }).map(function (c) { return c.cls; }) : []; }
  function who(c) { return c.home.length ? c.home.join(', ') + ' 선생님' : ''; }
  /* 내 섬김에 나오는 글: [제목, 작은 글] */
  function mine(c) {
    return c.me === 'sub' ? [c.cls + ' 대신 맡기', who(c) ? who(c) + ' 대신이에요' : ''] : c.me === 'host' ? [c.cls + '과 함께 모이기', who(c) ? who(c) + '이 못 오시는 날이에요' : '']
      : c['with'] ? [c.cls + '은 ' + c['with'] + '과 함께 모여요', ''] : [c.cls + '은 ' + c.name + ' 선생님이 맡아요', ''];
  }
  return { load: load, cells: cells, mine: mine, md: md, data: function () { return D || { list: [] }; } };
})();
