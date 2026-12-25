/* ============================================================
   QR 카드 이미지: 4:5 (1080×1350)
   위: 그 발제문의 표지(색 · 제목 · 그림)와 로고 / 아래: 흰 종이에 QR과 주소
   ============================================================ */
(function () {
  "use strict";
  const W = 1080, H = 1350, M = 88, CUT = 540;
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

  // it: { from, date, title, url, logos, strokes }  qr: HubQR.encode 결과
  function make(it, qr) {
    const D = window.HubDraw, k = D.color, INK = k("ink"), TOP = it.paint;
    const fonts = document.fonts ? Promise.all([
      document.fonts.load('300 84px "Noto Serif KR"', it.title), document.fonts.load('400 28px "Noto Serif KR"', it.from + it.date + ", 카메라로 비추면 열려요"),
      document.fonts.load('italic 500 30px "Cormorant Garamond"', it.url)
    ]).catch(function () {}) : Promise.resolve();

    return Promise.all([fonts].concat(it.logos.map(load))).then(function (r) {
      const logos = r.slice(1).filter(Boolean), cv = document.createElement("canvas");
      cv.width = W; cv.height = H;
      const c = cv.getContext("2d");
      c.fillStyle = k("paper"); c.fillRect(0, 0, W, H);
      D.fillCover(c, TOP, 0, 0, W, CUT);

      c.textBaseline = "alphabetic";
      const ls = logos.length > 1 ? 72 : 88;                    // 로고는 왼쪽 위에서부터
      logos.forEach(function (im, i) { c.drawImage(tint(im, 192, TOP.ink), M - 4 + i * (ls + 16), 72, ls, ls); });

      // 제목: 세 줄까지. 로고와 그림 자리를 비운다
      const room = W - M * 2 - (it.strokes ? 262 : 0);
      let size = 98, lines;
      do { c.font = "300 " + size + "px " + SERIF; lines = split(c, it.title, room); size -= 4; } while (size > 40 && (lines.length > 3 || CUT - 128 - (lines.length - 1) * size * 1.3 - size * 0.85 < 190 || lines.some(function (l) { return c.measureText(l).width > room; })));
      size += 4;
      lines.forEach(function (line, i) {                        // 표지처럼 한 낱말만 강조색
        let x = M - size * 0.03;
        D.parts({ title: line, accent: it.accent }).forEach(function (p) { c.fillStyle = p[1] ? TOP.point : TOP.ink; c.fillText(p[0], x, CUT - 128 - (lines.length - 1 - i) * size * 1.3); x += c.measureText(p[0]).width; });
      });
      c.fillStyle = TOP.ink; c.font = "400 29px " + SERIF; c.fillText([it.from].concat(it.date || []).join(", "), M, CUT - 66);
      if (it.strokes) window.HubDraw.onCanvas(c, it.strokes, W - M - 226, CUT - 64 - 226, 226, { ink: TOP.ink, last: TOP.last, w: 2.6 });

      const P = 540, q = window.HubQR.canvas(qr, { px: 1080, quiet: 0, ink: INK });
      c.drawImage(q, (W - P) / 2, CUT + 78, P, P);

      c.textAlign = "center"; c.fillStyle = INK;
      c.font = "400 29px " + SERIF; c.fillText("카메라로 비추면 열려요", W / 2, 1238);
      let us = 33;
      do { c.font = "italic 500 " + us + "px " + NUM; us -= 1; } while (c.measureText(it.url).width > W - M * 2 && us > 18);
      c.fillStyle = k("soft"); c.fillText(it.url, W / 2, 1288);
      return cv;
    });
  }
  window.HubCard = { make: make };
})();
