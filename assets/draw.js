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

  /* ---------- 표지 색 ----------
     bg [아래 불빛, 가운데, 가장자리]. 회차(r)는 자기 발제문의 표지 색, 모임(g)은 그 줄의 바탕, 둘 다 없으면 흰 종이 */
  function paint(r, g) {
    const c = r && r.cover, h = g && g.hall;
    if (c && Array.isArray(c.bg)) return { bg: c.bg, ink: c.ink || "#f7f4ef", point: c.point || "#f7f4ef", last: c.last || c.point || "#f7f4ef", mid: c.glow === "mid" };
    if (r && r.title && r.path) return { bg: ["#3b4246", "#1d2225", "#14181a"], ink: "#f7f4ef", point: "#f7f4ef", last: "#f7f4ef" };   // 색을 모르는 회차
    if (h) return { bg: [h.wall, h.wall, h.wall], ink: h.on, point: h.on, last: h.on };
    const p = color("pale"), k = color("ink");
    return { bg: [p, p, p], ink: k, point: k, last: k };
  }
  // 발제문 표지의 빛은 아래에서 올라온다. glow: "mid"인 회차만 가운데에서 번진다
  const SHAPE = { low: { rx: 1.2, ry: 0.7, y: 1.08, at: [0, 0.58, 1] }, mid: { rx: 0.78, ry: 0.46, y: 0.58, at: [0, 0.4, 0.68] } };
  function dress(n, p) {
    const f = SHAPE[p.mid ? "mid" : "low"];
    n.style.background = "radial-gradient(" + f.rx * 100 + "% " + f.ry * 100 + "% at 50% " + f.y * 100 + "%, " + p.bg.map(function (c, i) { return c + " " + f.at[i] * 100 + "%"; }).join(", ") + ")";
    n.style.setProperty("--cv-ink", p.ink); n.style.setProperty("--cv-point", p.point); n.style.setProperty("--last", p.last);
    return n;
  }
  function fillCover(c, p, x, y, w, h) {
    const f = SHAPE[p.mid ? "mid" : "low"], g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    p.bg.forEach(function (col, i) { g.addColorStop(f.at[i], col); });
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.translate(x + w / 2, y + h * f.y); c.scale(w * f.rx, h * f.ry);
    c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
    c.restore();
  }
  // 제목에서 강조색으로 적힌 낱말을 갈라낸다
  function parts(r) {
    const t = r.title, a = r.accent, i = a ? t.lastIndexOf(a) : -1;
    return i < 0 ? [[t, false]] : [[t.slice(0, i), false], [a, true], [t.slice(i + a.length), false]].filter(function (x) { return x[0]; });
  }

  // 이 페이지의 색 (hub.css :root)
  function color(name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); }

  window.HubDraw = { svg: svg, onCanvas: onCanvas, color: color, paint: paint, dress: dress, fillCover: fillCover, parts: parts };
})();
