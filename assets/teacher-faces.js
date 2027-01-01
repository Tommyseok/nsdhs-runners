/* 선생님 얼굴 사진. 저장소(hs_faces)가 로그인한 선생님에게만 준다. 총무가 공개하기 전에는 본인 것만 온다. 휴대폰에 저장하지 않고, 없으면 일러스트를 쓴다 */
window.TeacherFaces = (function () {
  var F = {}, P = '', going = null, done = false, ok = function (s) { return /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(s || ''); };
  return {
    load: function () { return going || (going = Promise.resolve().then(function () { return RunnersAuth.rpc('hs_faces'); }).then(function (r) { F = (r && r.faces) || {}; P = (r && r.pastor) || ''; done = true; }, function (e) { going = null; done = true; console.warn('faces', e.code); })); },
    of: function (n) { return Object.prototype.hasOwnProperty.call(F, n) && ok(F[n]) ? F[n] : ''; },
    ready: function () { return done; }, // 받아 왔거나 못 받은 것이 정해졌는지
    pastor: function () { return ok(P) ? P : ''; },
    clear: function () { F = {}; P = ''; going = null; done = false; }
  };
})();
