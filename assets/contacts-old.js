/* 예전 교적부(암호로 잠긴 표)를 이 기기에서 풀어 시트에서 복사한 글과 같은 모양으로 바꾼다. 코드와 푼 내용은 저장하지 않는다.
   고등부와 중등부는 표와 암호가 따로다. 받은 코드를 두 곳에 모두 맞춰 본다 */
(function (g) {
  var BOX = [{ key: 'hs', label: '고등부', table: 'student_vault', salt: 'nsdhs-vault-2026' }, { key: 'ms', label: '중등부', table: 'ms_student_vault', salt: 'nsdhs-ms-vault-2026' }];
  var HEAD = [['이름', 'name'], ['학교', 'school'], ['생일', 'birthday'], ['학생 연락처', 'phone'], ['주소', 'address'], ['보호자 이름', 'parent'], ['보호자 연락처', 'parentPhone']];
  var bytes = function (s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }, text = function (s) { return new TextEncoder().encode(s); };
  async function derive(code, salt) {
    var base = await crypto.subtle.importKey('raw', text(code), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: text(salt), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  }
  async function dec(key, r) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(r.iv) }, key, bytes(r.cipher)))); }
  async function keyFor(check, codes, salt) { for (var i = 0; i < codes.length; i++) { try { var k = await derive(codes[i], salt); await dec(k, check); return k; } catch (e) {} } return null; }
  var cell = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  /* load(표 이름) → [{name, cipher, iv}]. 27년 명단(names)에 있는 학생만 푼다
     돌려주는 것: { text, open:[{label, n}], shut:[{label, n}], broken:[이름] } */
  async function read(codes, names, load) {
    codes = codes.map(function (c) { return String(c || '').trim(); }).filter(function (c, i, a) { return c && a.indexOf(c) === i; });
    var want = {}, lines = [HEAD.map(function (h) { return h[0]; }).join('\t')], R = { open: [], shut: [], broken: [] }; names.forEach(function (n) { want[n] = 1; });
    for (var b = 0; b < BOX.length; b++) {
      var all = await load(BOX[b].table), check = all.filter(function (r) { return r.name === '__check__'; })[0], mine = all.filter(function (r) { return want[r.name] === 1; });
      var key = check && await keyFor(check, codes, BOX[b].salt); (key ? R.open : R.shut).push({ label: BOX[b].label, n: mine.length });
      for (var i = 0; key && i < mine.length; i++) { try { var o = await dec(key, mine[i]); o.name = mine[i].name; lines.push(HEAD.map(function (h) { return cell(o[h[1]]); }).join('\t')); } catch (e) { R.broken.push(mine[i].name); } }
    }
    R.text = lines.join('\n'); return R;
  }
  g.ContactsOld = { read: read };
})(window);
