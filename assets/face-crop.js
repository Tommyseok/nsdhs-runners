/* 얼굴 맞추기: 사진을 고르고 끌고 키워 동그라미 안에 얼굴이 크게 오게 한 뒤, 그 부분만 작게 잘라 준다. 원본은 어디에도 올리지 않는다
   FaceCrop.open({ name, kakao, photo, save: async img => {} }) 일러스트를 고르면 그 그림이 그대로 저장된다(teacher-art.js) (teacher-faces.html, my-info.html) */
window.FaceCrop = (function () {
  var S = 280, OUT = 200, box, cur, from, art = null, deck = [];
  var css = '.fc{position:fixed;inset:0;z-index:9100;display:flex;align-items:flex-end;justify-content:center}.fc .bg{position:absolute;inset:0;background:rgba(20,30,38,.46)}.fc .in{position:relative;box-sizing:border-box;width:100%;max-width:480px;max-height:94vh;overflow:auto;padding:24px 20px calc(22px + env(safe-area-inset-bottom));border-radius:26px 26px 0 0;background:#fff;text-align:center}.fc h2{margin:0 44px 14px;font-size:21px;letter-spacing:-.03em}.fc .src{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-bottom:16px}.fc .src button,.fc .src label{position:relative;display:grid;place-items:center;min-height:44px;padding:0 15px;border:0;border-radius:14px;background:#EEF3F5;color:#37444D;font:inherit;font-size:15.5px;font-weight:600;cursor:pointer}.fc .src [aria-pressed=true]{background:#1F72A3;color:#fff}.fc .src input{position:absolute;inset:0;opacity:0;cursor:pointer}.fc .st{position:relative;width:280px;height:280px;margin:0 auto;border-radius:50%;overflow:hidden;background:#E4EBEF;touch-action:none;cursor:grab}.fc .st img{position:absolute;left:0;top:0;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;transform-origin:0 0;user-select:none;-webkit-user-drag:none;pointer-events:none}.fc .st p{position:absolute;inset:0;display:grid;place-items:center;margin:0;padding:0 40px;font-size:15.5px;line-height:1.5;color:#55616A;word-break:keep-all}.fc .tip{margin:12px 0 2px;font-size:15px;color:#55616A}.fc .zm{display:flex;align-items:center;gap:10px;max-width:300px;margin:0 auto 14px;font-size:15px;font-weight:600;color:#37444D}.fc .zm input{flex:1;height:44px;accent-color:#1F72A3}.fc .er{margin:0 0 10px;font-size:15px;color:#A33A1E}.fc .er:empty{display:none}.fc .nx{display:none;min-height:46px;margin:14px auto 16px;padding:0 20px;border:0;border-radius:14px;background:#EEF3F5;color:#175C86;font:inherit;font-size:16px;font-weight:700;cursor:pointer}.fc.art .nx{display:block}.fc.art .zm,.fc.art .tip{display:none}.fc.art .st{cursor:default}@media(max-width:400px){.fc .src{gap:6px}.fc .src button,.fc .src label{padding:0 10px;font-size:15px;letter-spacing:-.03em}}@media(min-width:640px){.fc{align-items:center}.fc .in{border-radius:26px}}';
  function el(h) { var d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function img(src) { return new Promise(function (ok, no) { var m = new Image(); m.crossOrigin = 'anonymous'; m.onload = function () { ok(m); }; m.onerror = no; m.src = src; }); }
  /* 카카오가 준 주소는 110픽셀이다. 큰 것부터, 바로 안 되면 카카오의 줄여 주는 주소로 */
  async function kakao(u) {
    u = String(u).replace(/^http:/, 'https:'); if (!/^https:\/\/[a-z0-9]+\.kakaocdn\.net\//.test(u)) throw new Error('host');
    var big = u.replace('img_110x110', 'img_640x640'), via = function (x) { return 'https://img1.kakaocdn.net/thumb/R640x640.q80/?fname=' + encodeURIComponent(x); }, l = [big, via(big), u, via(u)], e;
    for (var i = 0; i < l.length; i++) try { return await img(l[i]); } catch (x) { e = x; } throw e || new Error('kakao');
  }
  function file(f) { var u = URL.createObjectURL(f); return img(u).finally(function () { setTimeout(function () { URL.revokeObjectURL(u); }, 3e4); }); }
  function fit() { // 동그라미에 빈 곳이 생기지 않게
    var w = cur.m.naturalWidth * cur.b * cur.z, h = cur.m.naturalHeight * cur.b * cur.z; cur.x = Math.min(0, Math.max(S - w, cur.x)); cur.y = Math.min(0, Math.max(S - h, cur.y));
    cur.m.style.transform = 'translate(' + cur.x + 'px,' + cur.y + 'px) scale(' + cur.b * cur.z + ')';
  }
  function zoom(z, px, py) { z = Math.min(5, Math.max(1, z)); px = px == null ? S / 2 : px; py = py == null ? S / 2 : py; var k = z / cur.z; cur.x = px - (px - cur.x) * k; cur.y = py - (py - cur.y) * k; cur.z = z; fit(); box.querySelector('.zm input').value = z; }
  async function use(get, key) {
    var st = box.querySelector('.st'), say = function (t) { st.innerHTML = '<p>' + t + '</p>'; }, me = box; cur = art = null; box.classList.remove('art'); ok(false); err(''); say('사진을 불러오는 중이에요');
    box.querySelectorAll('.src [data-s]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.s === key); });
    try {
      var m = await get(); if (box !== me) return; m.alt = ''; st.innerHTML = ''; st.append(m);
      cur = { m: m, b: S / Math.min(m.naturalWidth, m.naturalHeight), z: 1, x: 0, y: 0 }; cur.x = (S - m.naturalWidth * cur.b) / 2; cur.y = (S - m.naturalHeight * cur.b) * .3; fit(); box.querySelector('.zm input').value = 1; ok(true);
      if (window.FaceDetector) try { var f = (await new FaceDetector({ maxDetectedFaces: 5 }).detect(m))[0]; if (f && cur && cur.m === m) { var r = f.boundingBox, c = S / cur.b / r.height * .62; cur.z = Math.min(5, Math.max(1, c)); cur.x = S / 2 - (r.x + r.width / 2) * cur.b * cur.z; cur.y = S / 2 - (r.y + r.height * .45) * cur.b * cur.z; fit(); box.querySelector('.zm input').value = cur.z; } } catch (e) {}
    } catch (e) { if (box === me) say(key === 'kakao' ? '카카오 사진을 불러오지 못했어요. 카카오에서 사진을 바꾸셨을 수 있어요.' : '이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'); }
  }
  /* 일러스트: 16가지를 섞어 하나씩. 다 나오기 전에는 같은 그림이 다시 나오지 않아 선생님마다 다르게 나온다 */
  function draw() {
    if (!deck.length) { for (var i = 0; i < TeacherArt.n; i++) deck.push(i); deck.sort(function () { return Math.random() - .5; }); if (deck[deck.length - 1] === art) deck.reverse(); }
    cur = null; art = deck.pop(); err(''); var m = new Image(); m.alt = '일러스트'; m.onerror = function () { if (box && box.contains(m)) { err('그림을 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); ok(false); } }; m.src = TeacherArt.url(art); m.style.cssText = 'width:100%!important;height:100%!important'; box.classList.add('art'); var st = box.querySelector('.st'); st.innerHTML = ''; st.append(m);
    box.querySelectorAll('.src [data-s]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.s === 'art'); }); ok(true);
  }
  function ok(y) { box.querySelector('.go').disabled = !y; box.querySelector('.zm input').disabled = !y; }
  function err(t) { box.querySelector('.er').textContent = t; }
  function cut() {
    var c = document.createElement('canvas'), g = c.getContext('2d'), k = cur.b * cur.z, d; c.width = c.height = OUT; g.fillStyle = '#fff'; g.fillRect(0, 0, OUT, OUT); g.imageSmoothingQuality = 'high'; g.drawImage(cur.m, -cur.x / k, -cur.y / k, S / k, S / k, 0, 0, OUT, OUT);
    for (var q of [.84, .7, .5]) { d = c.toDataURL('image/jpeg', q); if (d.length <= 40000) return d; } return d;
  }
  async function save(o) { var b = box.querySelectorAll('.go,.nx'); b.forEach(function (x) { x.disabled = true; }); err(''); try { await o.save(art == null ? cut() : await TeacherArt.jpeg(art)); close(); } catch (e) { console.warn('face', e.code || e.name); err(e.message === 'own_choice' ? '본인이 직접 정한 사진이라 바꿀 수 없어요.' : '저장하지 못했어요. 인터넷을 확인하고 다시 눌러 주세요.'); b.forEach(function (x) { x.disabled = false; }); if (!cur && art == null) ok(false); } }
  function shut() { if (!box) return; box.remove(); box = cur = art = null; document.documentElement.style.overflow = ''; if (from && from.isConnected) from.focus({ preventScroll: true }); }
  function close() { if (history.state && history.state.fc) history.back(); else shut(); }
  addEventListener('popstate', shut);
  addEventListener('keydown', function (e) { if (!box) return; if (e.key === 'Escape') close(); else if (e.key === 'Tab') { var f = [].filter.call(box.querySelectorAll('button,input'), function (x) { return !x.disabled; }), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } });
  function open(o) {
    if (!document.getElementById('fc-css')) { var s = document.createElement('style'); s.id = 'fc-css'; s.textContent = css; document.head.append(s); }
    from = document.activeElement;
    box = el('<div class="fc"><div class="bg" data-x></div><div class="in" role="dialog" aria-modal="true" aria-label="' + esc(o.name) + ' 사진"><button type="button" class="r-x" data-x aria-label="닫기"></button><h2>' + esc(o.name) + '</h2><div class="src">' + (o.kakao ? '<button type="button" data-s="kakao">카카오 사진</button>' : '') + (o.photo ? '<button type="button" data-s="photo">소개 사진</button>' : '') + '<label data-s="file">다른 사진<input type="file" accept="image/*" aria-label="다른 사진 고르기"></label><button type="button" data-s="art">일러스트</button></div><div class="st"><p>사진을 골라 주세요</p></div><p class="tip">끌어서 옮기고, 키워서 얼굴이 크게 오게 해 주세요.</p><label class="zm"><span>크기</span><input type="range" min="1" max="5" step="0.02" value="1" disabled></label><button type="button" class="nx">다른 그림 보기</button><p class="er" role="alert"></p><button type="button" class="r-btn r-btn-accent r-btn-block go" disabled>이 모습으로 저장</button></div></div>');
    document.body.append(box); document.documentElement.style.overflow = 'hidden'; history.pushState({ fc: 1 }, '');
    var P = {}, st = box.querySelector('.st'), pt = function (e) { var r = st.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    st.onpointerdown = function (e) { if (!cur) return; P[e.pointerId] = pt(e); try { st.setPointerCapture(e.pointerId); } catch (x) {} };
    st.onpointermove = function (e) { if (!cur || !P[e.pointerId]) return; var k = Object.keys(P), n = pt(e), a = P[e.pointerId]; if (k.length > 1) { var q = P[k.filter(function (i) { return i != e.pointerId; })[0]], d = function (u, v) { return Math.hypot(u[0] - v[0], u[1] - v[1]) || 1; }; zoom(cur.z * d(n, q) / d(a, q), (n[0] + q[0]) / 2, (n[1] + q[1]) / 2); } else { cur.x += n[0] - a[0]; cur.y += n[1] - a[1]; fit(); } P[e.pointerId] = n; };
    st.onpointerup = st.onpointercancel = function (e) { delete P[e.pointerId]; };
    box.querySelector('.zm input').oninput = function (e) { if (cur) zoom(+e.target.value); };
    box.querySelector('input[type=file]').onchange = function (e) { var f = e.target.files[0]; e.target.value = ''; if (f) use(function () { return file(f); }, 'file'); };
    box.onclick = function (e) { var t = e.target; if (t.closest('[data-x]')) return close(); if (t.closest('.go')) return save(o); if (t.closest('.nx')) return draw(); var s = t.closest('button[data-s]'); if (s && s.dataset.s === 'art') return draw(); if (s) use(s.dataset.s === 'kakao' ? function () { return kakao(o.kakao); } : function () { return img(o.photo); }, s.dataset.s); };
    box.querySelector('.r-x').focus({ preventScroll: true }); if (o.photo) use(function () { return img(o.photo); }, 'photo'); else if (o.kakao) use(function () { return kakao(o.kakao); }, 'kakao');
  }
  return { open: open, kakao: kakao };
})();
