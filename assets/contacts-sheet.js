/* 교적부 시트에서 복사한 글을 학생별 연락처로 바꾼다. 제목 줄로 칸을 찾고, 읽지 못한 것은 버리지 않고 알려 준다. runners-contact.js 다음에 부른다 */
(function (g, C) {
  /* 탭으로 나뉜 글을 칸으로. 따옴표로 싼 칸 안의 줄바꿈도 읽는다 */
  function cells(t) {
    var out = [], row = [], c = '', q = false; t = String(t).replace(/\r\n?/g, '\n');
    for (var i = 0; i < t.length; i++) {
      var h = t[i];
      if (q) { if (h === '"') { if (t[i + 1] === '"') { c += h; i++; } else q = false; } else c += h; }
      else if (h === '"' && c === '') q = true;
      else if (h === '\t') { row.push(c); c = ''; }
      else if (h === '\n') { row.push(c); out.push(row); row = []; c = ''; }
      else c += h;
    }
    row.push(c); out.push(row); return out;
  }
  /* 제목 한 칸이 무엇인지 */
  function field(h) {
    var s = String(h).replace(/[\s()\[\]·.,:*]/g, '').replace(/모바일/g, '휴대폰'), tel = /연락처|전화|번호|휴대|핸드폰|폰$|^HP$/i.test(s);
    if (/^(이름|성명|학생|학생이름|학생명|학생성명)$/.test(s)) return 'name';
    if (/^(번호|순번|연번|no)$/i.test(s) || /비상|교사|담임|선생|학년|학번|우편|등록번호/.test(s)) return '';
    if (/^(부모|부\/모|보호자|학부모)/.test(s)) return tel ? 'pTel' : 'pName';
    if (/^(아버지|아빠|부친|부$|부(성함|이름|성명|연락|전화|휴대|핸드|번호))/.test(s)) return tel ? 'fTel' : 'fName';
    if (/^(어머니|엄마|모친|모$|모(성함|이름|성명|연락|전화|휴대|핸드|번호))/.test(s)) return tel ? 'mTel' : 'mName';
    if (/주소|거주지/.test(s)) return 'address';
    if (/생일|생년/.test(s)) return 'birthday';
    if (/양력|음력|양\/?음|음\/?양/.test(s)) return 'calendar';
    if (/학교/.test(s)) return 'school';
    return tel ? 'phone' : '';
  }
  var LABEL = { school: '학교', birthday: '생일', calendar: '양력·음력', phone: '학생 전화번호', parents: '보호자', address: '주소' };
  var one = function (s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }, none = function (s) { return /^(-|x|없음|무|미상|모름)?$/i.test(s); };
  var parts = function (s) { return String(s == null ? '' : s).split(/[\n\/,;]|\s{2,}/).map(one).filter(function (x) { return !none(x); }); };
  var rel = function (s) { return /^(부|아버지|아빠|부친)$/.test(s) ? '아버지' : /^(모|어머니|엄마|모친)$/.test(s) ? '어머니' : ''; };
  /* '홍길동(부)', '부 홍길동', '부: 010-…' → 관계와 나머지 */
  function split(s) {
    var m = /^(.*?)\s*\(\s*([^)]+)\s*\)$/.exec(s); if (m && rel(m[2])) return { rel: rel(m[2]), v: m[1].trim() };
    m = /^(부|모|아버지|어머니|아빠|엄마|부친|모친)\s*[:\s]\s*(.+)$/.exec(s); return m ? { rel: rel(m[1]), v: m[2].trim() } : { rel: '', v: s };
  }
  function parents(get, bad) {
    var out = [], add = function (names, tels, r0) {
      names = parts(names).map(split); tels = parts(tels).map(split);
      var ps = names.map(function (n) { return { rel: n.rel || r0, name: n.v.slice(0, 30), phone: '' }; });
      tels.forEach(function (t, i) {
        var p = C.phone(t.v); if (!p) { bad.push('보호자 번호'); return; }
        var hit = t.rel && ps.filter(function (x) { return x.rel === t.rel && !x.phone; })[0] || !t.rel && ps[i] && !ps[i].phone && ps[i] || null;
        if (hit) hit.phone = p; else ps.push({ rel: t.rel || r0, name: '', phone: p });
      });
      out = out.concat(ps);
    };
    add(get('fName'), get('fTel'), '아버지'); add(get('mName'), get('mTel'), '어머니'); add(get('pName'), get('pTel'), '');
    if (out.length > 4) { bad.push('보호자가 네 분보다 많음'); out = out.slice(0, 4); }
    return out;
  }
  /* 돌려주는 것: { error } 또는 { fields:[읽은 칸], skipped:[쓰지 않은 제목], rows:[{name,…}], unknown:[명단에 없는 이름], twice:[두 번 나온 이름], bad:[{name, what:[…]}] } */
  function read(text, names) {
    var all = cells(text), hi = -1, col = {}, skipped = [], known = {}, seen = {}, R = { fields: [], skipped: skipped, rows: [], unknown: [], twice: [], bad: [] };
    names.forEach(function (n) { known[n] = 1; });
    all.some(function (r, i) { var f = r.map(field); if (f.indexOf('name') < 0 || f.filter(Boolean).length < 2) return false; hi = i; r.forEach(function (h, k) { if (f[k] && !(f[k] in col)) col[f[k]] = k; else if (one(h)) skipped.push(one(h)); }); return true; });
    if (hi < 0) return { error: '제목 줄을 찾지 못했습니다. 이름과 다른 칸의 제목이 있는 줄까지 함께 복사해 주세요.' };
    all.slice(hi + 1).forEach(function (r) {
      var get = function (k) { return k in col ? r[col[k]] : ''; }, nm = one(get('name')).replace(/\s/g, ''), bad = [], o = { name: nm }, v;
      if (!nm) return;
      if (!known[nm]) { R.unknown.push(nm); return; }
      if (seen[nm]) { R.twice.push(nm); return; } seen[nm] = 1;
      ['school', 'address'].forEach(function (k) { v = one(get(k)); if (!none(v)) { if (v.length > (k === 'address' ? 200 : 40)) bad.push(LABEL[k]); else o[k] = v; } });
      v = one(get('phone')); if (!none(v)) { if (C.phone(v)) o.phone = C.phone(v); else bad.push('학생 전화번호'); }
      v = one(get('birthday')); if (!none(v)) { if (C.birth(v)) { o.birthday = C.birth(v); var c = one(get('calendar')) + ' ' + (/\(([^)]*)\)/.exec(v) || ['', ''])[1]; if (/음/.test(c)) o.calendar = 'lunar'; else if (/양/.test(c)) o.calendar = 'solar'; } else bad.push('생일'); }
      v = parents(get, bad); if (v.length) o.parents = v;
      if (bad.length) R.bad.push({ name: nm, what: bad.filter(function (x, i) { return bad.indexOf(x) === i; }) });
      if (Object.keys(o).length > 1) R.rows.push(o);
    });
    R.fields = Object.keys(LABEL).filter(function (k) { return R.rows.some(function (o) { return o[k]; }); }).map(function (k) { return [LABEL[k], R.rows.filter(function (o) { return o[k]; }).length]; });
    if (!R.rows.length) R.error = R.unknown.length ? '붙여 넣은 이름이 27년 명단에 없습니다. 이름 칸을 확인해 주세요.' : '학생 줄을 찾지 못했습니다.';
    return R;
  }
  g.ContactsSheet = { read: read };
})(typeof window === 'undefined' ? module.exports : window, typeof window === 'undefined' ? require('../../../../../publish/assets/runners-contact.js').RunnersContact : window.RunnersContact);
