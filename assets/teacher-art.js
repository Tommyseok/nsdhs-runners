/* 사진 대신 쓰는 선생님 그림 16가지. 안부 그림과 같은 그림체이고 머리, 옷, 바탕색만 다르다(원본은 mood-art/teacher-set.js)
   TeacherArt.url(번호) 는 그림 주소, TeacherArt.jpeg(번호) 는 저장할 200픽셀 그림 */
window.TeacherArt = {
  n: 16,
  url: function (i) { return 'assets/run/teacher/t' + (i < 10 ? '0' : '') + i + '.webp'; },
  jpeg: function (i) { return new Promise(function (ok, no) { var m = new Image(); m.onerror = no; m.onload = function () { var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 200; x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, 200, 200); ok(c.toDataURL('image/jpeg', .88)); }; m.src = TeacherArt.url(i); }); }
};
