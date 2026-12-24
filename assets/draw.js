/* ============================================================
   회차 그림과 색
   - 그림: 200×200 안의 여섯 획. 획 하나 = 질문 하나, 여섯째 획만 서브색 (시리즈 디자인 지침 §12)
   - 색:   회차의 메인색(a) · 서브색(b)에서 QR 화면과 카드에 쓸 파생색을 계산한다
   ============================================================ */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";

  // o.draw: 획이 차례로 그려진다 (o.delay 시작 · o.step 획 간격 · o.dur 한 획, 초)
  function svg(strokes, o) {
    o = o || {};
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 200 200");
    s.setAttribute("class", "obj" + (o.draw ? " obj-draw" : ""));
    s.setAttribute("aria-hidden", "true");
    strokes.forEach(function (d, i) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      p.setAttribute("pathLength", "1");
      if (i === strokes.length - 1) p.setAttribute("class", "last");
      if (o.draw) {
        p.style.animationDelay = (o.delay || 0) + i * (o.step || 0.14) + "s";
        p.style.animationDuration = (o.dur || 0.7) + "s";
      }
      s.appendChild(p);
    });
    return s;
  }

  function onCanvas(c, strokes, x, y, size, o) {
    const k = size / 200;
    c.save();
    c.translate(x, y); c.scale(k, k);
    c.lineCap = c.lineJoin = "round";
    strokes.forEach(function (d, i) {
      const last = i === strokes.length - 1;
      c.strokeStyle = last ? o.last : o.ink;
      c.lineWidth = (last ? o.w * 1.5 : o.w) / k;
      c.stroke(new Path2D(d));
    });
    c.restore();
  }

  /* ---------- 색 계산 ---------- */
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function hex(c) { return "#" + c.map(function (v) { return Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0"); }).join(""); }
  function mix(a, b, t) { const p = rgb(a), q = rgb(b); return hex(p.map(function (v, i) { return v + (q[i] - v) * t; })); }
  function lum(h) {
    return rgb(h).reduce(function (s, v, i) {
      v /= 255; v = v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      return s + v * [0.2126, 0.7152, 0.0722][i];
    }, 0);
  }
  function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  // c를 to 쪽으로 조금씩 옮겨 바탕(bg) 위에서 대비가 min 이상이 되게 한다
  function toward(c, to, bg, min) {
    let out = c;
    for (let t = 0; t <= 1 && contrast(out, bg) < min; t += 0.04) out = mix(c, to, t);
    return out;
  }

  // 메인 a · 서브 b → 어두운 QR 화면에 쓰는 색들
  function tones(a, b, last) {
    const main = lum(a) > 0.12 ? mix(a, "#000000", 0.72) : a;       // 메인이 밝은 회차도 표지는 어둡게
    return {
      main: main,
      deep: mix(main, "#000000", 0.34),
      glow: mix(main, b, 0.34),
      on: "#f6f0e6",
      point: toward(b, "#ffffff", main, 4.5),                         // 어두운 바탕 위 서브색
      last: last ? toward(last, "#ffffff", main, 3) : toward(b, "#ffffff", main, 3),
      eye: toward(last || b, "#000000", "#fffcf7", 5)                 // 크림 위 QR 눈 안쪽 (그림의 포인트와 같은 색)
    };
  }

  window.HubDraw = { svg: svg, onCanvas: onCanvas, mix: mix, lum: lum, contrast: contrast, toward: toward, tones: tones };
})();
