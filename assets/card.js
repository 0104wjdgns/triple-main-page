/* ============================================================
   QR 카드 이미지: 4:5 (1080×1350)
   위: 손글씨 제목과, 손으로 그은 포스터에 든 그림 / 아래: QR과 주소. 둘레에 행성 무늬
   행성은 QR의 빈 여백에 닿지 않게 둔다
   ============================================================ */
(function () {
  "use strict";
  const W = 1080, H = 1350, M = 84, CUT = 540;
  const HAND = '"Nanum Pen Script", cursive';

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
  // 한 줄에 안 들어가는 제목은 쉼표에서 먼저 나눈다
  function split(c, text, max) {
    if (c.measureText(text).width <= max) return [text];
    return text.split(/, /).reduce(function (out, p, i, all) { return out.concat(wrap(c, p + (i < all.length - 1 ? "," : ""), max)); }, []);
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

  // it: { from, date, title, accent, paint, url, logos, tones, strokes }  qr: HubQR.encode 결과
  function make(it, qr) {
    const D = window.HubDraw, k = D.color, INK = k("ink"), P = it.paint;
    const fonts = document.fonts ? document.fonts.load("84px " + HAND, it.title + it.from + it.date + it.url + ", 카메라로 비추면 열려요").catch(function () {}) : Promise.resolve();

    return Promise.all([fonts].concat(it.logos.map(load))).then(function (r) {
      const logos = r.slice(1), cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      const c = cv.getContext("2d");
      c.fillStyle = k("paper"); c.fillRect(0, 0, W, H);

      // 둘레의 행성
      [[20, 1010, 250, 200, "blue"], [118, 690, 76, 20, "orange"], [1050, 760, 190, 120, "pink"], [968, 958, 70, 250, "yellow"], [1010, 1180, 150, 60, "green"]]
        .forEach(function (p) { D.planetOn(c, p[0], p[1], p[2], p[3], p[4]); });

      // 오른쪽: 손으로 그은 포스터 한 장
      const pw = 300, px = W - M - pw, py = 84;
      c.fillStyle = k("paper"); c.fillRect(px, py, pw, pw * 4 / 3);
      if (it.strokes) D.onCanvas(c, it.strokes, px + 42, py + 92, pw - 84, { ink: P.line, last: P.last, w: 4.4 });
      else if (logos[0]) c.drawImage(tint(logos[0], 432, P.line), px + 42, py + 92, pw - 84, pw - 84);
      D.frameOn(c, it.url, px, py, pw, P.line, 5);

      // 왼쪽: 로고와 제목. 제목은 네 줄까지
      const ls = 84, room = px - M - 44;
      logos.forEach(function (im, i) { if (im && it.strokes) c.drawImage(tint(im, 192, D.colors[it.tones[i]]), M + i * (ls + 18), 84, ls, ls); });
      c.textBaseline = "alphabetic";
      let size = 150, lines;
      do { c.font = size + "px " + HAND; lines = split(c, it.title, room); size -= 5; } while (size > 60 && (lines.length * size * 0.92 > 270 || lines.some(function (l) { return c.measureText(l).width > room; })));
      size += 5;
      lines.forEach(function (line, i) {                        // 발제문 표지처럼 한 낱말만 다른 색
        let x = M;
        D.parts({ title: line, accent: it.accent }).forEach(function (p) { c.fillStyle = p[1] ? P.last : INK; c.fillText(p[0], x, 424 - (lines.length - 1 - i) * size * 0.92); x += c.measureText(p[0]).width; });
      });
      c.fillStyle = INK; c.font = "46px " + HAND; c.fillText([it.from].concat(it.date || []).join(", "), M, 482);

      const Q = 540, q = window.HubQR.canvas(qr, { px: 1080, quiet: 0, ink: INK });
      c.fillStyle = k("paper"); c.fillRect((W - Q) / 2 - 44, CUT + 36, Q + 88, Q + 88);
      c.drawImage(q, (W - Q) / 2, CUT + 80, Q, Q);

      c.textAlign = "center"; c.fillStyle = INK;
      c.font = "48px " + HAND; c.fillText("카메라로 비추면 열려요", W / 2, 1240);
      let us = 46;
      do { c.font = us + "px " + HAND; us -= 1; } while (c.measureText(it.url).width > W - M * 2 - 160 && us > 24);
      c.fillStyle = k("soft"); c.fillText(it.url, W / 2, 1292);
      return cv;
    });
  }
  window.HubCard = { make: make };
})();
