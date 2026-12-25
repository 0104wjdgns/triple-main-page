/* ============================================================
   회차 그림: 200×200 안의 여섯 획. 획 하나 = 질문 하나, 여섯째 획만 밝은 색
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
      if (i === strokes.length - 1) p.setAttribute("class", "last");
      if (o.draw) {
        p.setAttribute("pathLength", "1");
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
      c.lineWidth = (last ? o.w * 1.7 : o.w) / k;
      c.stroke(new Path2D(d));
    });
    c.restore();
  }

  // 이 페이지의 색 (hub.css :root)
  function color(name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); }

  window.HubDraw = { svg: svg, onCanvas: onCanvas, color: color };
})();
