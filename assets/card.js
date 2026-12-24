/* ============================================================
   QR 카드 이미지 — 시리즈 카드 덱과 같은 4:5 (1080×1350)
   위: 모임 · 날짜 · 로고 / 제목과 그림 / 가운데: 크림 종이 위 QR / 아래: 주소
   ============================================================ */
(function () {
  "use strict";
  const W = 1080, H = 1350, M = 96;
  const SERIF = '"Noto Serif KR", serif', NUM = '"Cormorant Garamond", "Noto Serif KR", serif';

  function load(src) {
    return new Promise(function (ok) {
      const im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = function () { ok(null); };
      im.src = src;
    });
  }
  // 로고(알파 마스크)를 한 색으로 물들인다
  function tint(im, size, color) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = size;
    const c = cv.getContext("2d");
    c.drawImage(im, 0, 0, size, size);
    c.globalCompositeOperation = "source-in";
    c.fillStyle = color; c.fillRect(0, 0, size, size);
    return cv;
  }
  // 낱말 단위로 줄을 나눈다. 두 줄이면 길이가 가장 고른 자리에서 바꾼다
  function wrap(c, text, max) {
    const out = [];
    let line = "";
    text.split(" ").forEach(function (w) {
      const next = line ? line + " " + w : w;
      if (line && c.measureText(next).width > max) { out.push(line); line = w; } else line = next;
    });
    if (line) out.push(line);
    if (out.length !== 2) return out;
    const w = text.split(" "), long = function (p) { return Math.max(c.measureText(p[0]).width, c.measureText(p[1]).width); };
    return w.slice(1).map(function (_, i) { return [w.slice(0, i + 1).join(" "), w.slice(i + 1).join(" ")]; })
      .reduce(function (best, p) { return long(p) < long(best) ? p : best; }, out);
  }

  // it: { eyebrow, title, hi, url, logos, strokes, tone, eye }  qr: HubQR.encode 결과
  function make(it, qr) {
    const t = it.tone;
    const fonts = document.fonts ? Promise.all([
      document.fonts.load('300 84px "Noto Serif KR"', it.title), document.fonts.load('400 28px "Noto Serif KR"', it.eyebrow + "카메라로 비추면 열려요"),
      document.fonts.load('italic 500 30px "Cormorant Garamond"', it.url)
    ]).catch(function () {}) : Promise.resolve();

    return Promise.all([fonts].concat(it.logos.map(load))).then(function (r) {
      const logos = r.slice(1).filter(Boolean), cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      const c = cv.getContext("2d");

      c.fillStyle = t.deep; c.fillRect(0, 0, W, H);
      c.save();                                               // 표지와 같은 빛: 아래에서 서브색이 옅게
      c.translate(W / 2, H * 1.06); c.scale(1.25, 1);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, H * 0.86);
      g.addColorStop(0, t.glow); g.addColorStop(0.62, t.main); g.addColorStop(1, t.deep);
      c.fillStyle = g; c.fillRect(-W, -H * 1.1, W * 2, H * 1.2);
      c.restore();

      c.textBaseline = "alphabetic"; c.fillStyle = "rgba(246,240,230,.76)";
      c.font = "400 28px " + SERIF; c.fillText(it.eyebrow, M, 128);
      const ls = logos.length > 1 ? 76 : 96;                    // 로고는 오른쪽 끝에서부터
      logos.reverse().forEach(function (im, i) { c.drawImage(tint(im, 192, t.point), W - M - ls - i * (ls + 18), 118 - ls / 2, ls, ls); });
      c.fillStyle = "rgba(246,240,230,.2)"; c.fillRect(M, 190, W - M * 2, 1);

      // 제목: 두 줄까지. 넘치면 글자를 줄인다
      const room = W - M * 2 - (it.strokes ? 236 : 0);
      let size = 88, lines;
      do { c.font = "300 " + size + "px " + SERIF; lines = wrap(c, it.title, room); size -= 6; } while (lines.length > 2 && size > 40);
      size += 6;
      const lh = size * 1.26, top = 326 - ((lines.length - 1) * lh) / 2 + size * 0.36;
      lines.forEach(function (line, i) { paint(c, line, M, top + i * lh, it.hi, t); });
      if (it.strokes) window.HubDraw.onCanvas(c, it.strokes, W - M - 200, 218, 204, { ink: t.on, last: t.last, w: 3 });
      c.fillStyle = t.point; c.fillRect(M, 452, 64, 3);

      // 크림 종이 + QR
      const P = 640, x = (W - P) / 2, y = 506;
      c.save();
      c.shadowColor = "rgba(0,0,0,.34)"; c.shadowBlur = 60; c.shadowOffsetY = 26;
      c.fillStyle = "#fffcf7"; window.HubQR.box(c, x, y, P, P, 44); c.fill();
      c.restore();
      const q = window.HubQR.canvas(qr, { px: 1160, quiet: 0, ink: t.main, eye: it.eye });
      c.drawImage(q, x + 66, y + 66, P - 132, P - 132);

      c.textAlign = "center";
      c.fillStyle = t.on; c.font = "400 30px " + SERIF; c.fillText("카메라로 비추면 열려요", W / 2, 1220);
      let us = 32;
      do { c.font = "italic 500 " + us + "px " + NUM; us -= 1; } while (c.measureText(it.url).width > W - M * 2 && us > 18);
      c.fillText(it.url, W / 2, 1272);
      return cv;
    });
  }
  // 제목 한 줄: hi 낱말만 서브색
  function paint(c, line, x, y, hi, t) {
    const i = hi ? line.indexOf(hi) : -1;
    const parts = i < 0 ? [[line, t.on]] : [[line.slice(0, i), t.on], [hi, t.point], [line.slice(i + hi.length), t.on]];
    parts.forEach(function (p) {
      if (!p[0]) return;
      c.fillStyle = p[1]; c.fillText(p[0], x, y);
      x += c.measureText(p[0]).width;
    });
  }

  window.HubCard = { make: make };
})();
