/* ============================================================
   선으로 그리는 것 모두: 회차 그림 · 손으로 그은 포스터 · 행성 무늬
   회차 그림은 200×200 안의 여섯 획. 획 하나 = 질문 하나, 여섯째 획만 다른 색
   ============================================================ */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";

  // 그림마다 여백이 달라, 그어진 만큼만 재서 모두 같은 크기로 보이게 한다: [왼쪽, 위, 한 변]
  const sized = {};
  function fit(strokes) {
    const k = strokes.join("|");
    if (sized[k]) return sized[k];
    const s = document.createElementNS(NS, "svg"), g = document.createElementNS(NS, "g");
    s.style.cssText = "position:absolute;width:0;height:0;visibility:hidden";
    strokes.forEach(function (d) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); g.append(p); });
    s.append(g); document.body.append(s);
    let b; try { b = g.getBBox(); } catch (e) { b = null; }
    s.remove();
    if (!b || !(b.width + b.height)) return [0, 0, 200];
    const m = Math.max(b.width, b.height, 120) + 6;
    return sized[k] = [b.x + b.width / 2 - m / 2, b.y + b.height / 2 - m / 2, m];
  }

  // o.draw: 획이 차례로 그려진다 (o.delay 시작 · o.step 획 간격 · o.dur 한 획, 초)
  function svg(strokes, o) {
    o = o || {};
    const s = document.createElementNS(NS, "svg");
    const v = fit(strokes);
    s.setAttribute("viewBox", v[0].toFixed(1) + " " + v[1].toFixed(1) + " " + v[2].toFixed(1) + " " + v[2].toFixed(1));
    s.style.setProperty("--fit", (v[2] / 200).toFixed(3));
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
    const v = fit(strokes), k = size / v[2];
    c.save();
    c.translate(x, y); c.scale(k, k); c.translate(-v[0], -v[1]);
    c.lineCap = c.lineJoin = "round";
    strokes.forEach(function (d, i) {
      const last = i === strokes.length - 1;
      c.strokeStyle = last ? o.last : o.ink;
      c.lineWidth = (last ? o.w * 1.12 : o.w) / k;
      c.stroke(new Path2D(d));
    });
    c.restore();
  }

  /* ---------- 색 다섯 ----------
     모임마다 하나(rounds.js의 tone), 분홍과 주황은 여섯째 획과 강조 낱말에만 번갈아 쓴다. 색은 선과 낱말에만 있고 면에는 칠하지 않는다 */
  const C = { yellow: "#dc9a00", blue: "#1f3f9e", green: "#17694a", pink: "#d42a6c", orange: "#e0591b" };
  function paint(r, g) {
    const k = color("ink"), i = r && g && g.rounds ? g.rounds.length - g.rounds.indexOf(r) : 0;   // 오래된 회차부터 세어, 새 회차가 와도 색이 바뀌지 않는다
    return { ink: k, line: g && C[g.tone] || k, last: i % 2 ? C.pink : C.orange };
  }
  function dress(n, p) { ["ink", "line", "last"].forEach(function (v) { n.style.setProperty("--p-" + v, p[v]); }); n.style.setProperty("--last", p.last); return n; }

  // 발제문의 진짜 표지 색 [아래 불빛, 가운데, 가장자리]. 포스터를 눌러 넘어갈 때만 쓴다 (leave.js)
  function deep(r) {
    const c = r && r.cover, mid = c && c.glow === "mid", bg = c && Array.isArray(c.bg) ? c.bg : ["#3b4246", "#1d2225", "#14181a"];
    const at = mid ? [0, 40, 68] : [0, 58, 100];
    return { back: "radial-gradient(" + (mid ? "78% 46% at 50% 58%" : "120% 70% at 50% 108%") + ", " + bg.map(function (x, i) { return x + " " + at[i] + "%"; }).join(", ") + ")",
      ink: c && c.ink || "#f7f4ef", point: c && c.point || "#f7f4ef", last: c && (c.last || c.point) || "#f7f4ef" };
  }

  /* ---------- 손으로 그은 포스터 ----------
     3:4 종이(300×400) 안의 삐뚤한 네 줄. 이름(key)마다 다르게 삐뚤고, 같은 이름은 늘 같은 모양 */
  function dice(key) {
    let h = 2166136261;
    Array.from(String(key)).forEach(function (c) { h = Math.imul(h ^ c.charCodeAt(0), 16777619); });
    return function () { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function box(key) {
    const R = dice(key), n = function (a) { return (R() - 0.5) * 2 * a; }, f = function (v) { return v.toFixed(1); };
    const c = [[5, 5], [295, 5], [295, 395], [5, 395]].map(function (p) { return [p[0] + n(4), p[1] + n(4)]; });
    const lines = c.map(function (a, i) {
      const b = c[(i + 1) % 4], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
      const at = function (t, off) { return f(a[0] + u[0] * t - u[1] * off) + " " + f(a[1] + u[1] * t + u[0] * off); };
      return "M" + at(-1 - R() * 7, 0) + " C" + at(d * 0.3, n(3.2)) + " " + at(d * 0.7, n(3.2)) + " " + at(d + 1 + R() * 8, n(1));
    });
    const clip = [[13, 13], [287, 13], [287, 387], [13, 387]].map(function (p) { return [p[0] + n(3), p[1] + n(3)]; });
    return { lines: lines, clip: clip };
  }
  function lines(view, ds, cls) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", view); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true");
    ds.forEach(function (d) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); s.appendChild(p); });
    return s;
  }
  function poster(key, col, kids) {
    const b = box(key), p = document.createElement("span"), n = document.createElement("span");
    p.className = "poster"; n.className = "in"; if (col) p.style.color = col;
    n.style.setProperty("--clip", "polygon(" + b.clip.map(function (q) { return (q[0] / 3).toFixed(2) + "% " + (q[1] / 4).toFixed(2) + "%"; }).join(", ") + ")");
    n.append.apply(n, kids); p.append(n, lines("0 0 300 400", b.lines, "frame"));
    return p;
  }

  /* ---------- 행성 무늬 ----------
     철학의 별 로고의 행성을 선으로만. list: [가로 %, 세로 %, 지름, 기울기, 색] · 자리는 행성의 가운데
     지름은 화면 폭이 base일 때의 px. 화면이 커지면 같이 커지되, 납작한 화면에서는 높이에 맞춘다 */
  const PLANET = [
    "M350 70 C300 22 214 6 140 40 C66 76 22 150 28 226 C34 326 118 412 224 410 C330 406 408 322 410 216 C410 166 396 122 372 88",
    "M82 80 C140 58 232 54 304 42 M44 130 C120 92 270 116 350 70 M38 150 C60 128 160 124 232 122 C322 118 384 80 412 34 M372 44 L413 31 L401 80",
    "M26 176 C40 208 96 224 176 222 C280 216 378 184 399 128",
    "M26 184 C-4 188 -4 222 14 230 M24 206 C12 212 14 220 28 226 C110 282 330 302 411 208 C434 236 434 262 384 282 C300 326 130 324 34 262",
    "M40 284 C120 334 290 342 392 294 M76 342 C160 356 236 392 322 372"
  ];
  const pen = function (size) { return (1.1 + size * 0.0072) * 432 / size; };     // 큰 행성일수록 굵은 펜
  function sky(list, base, cls) {
    const d = document.createElement("div");
    d.className = "sky" + (cls ? " " + cls : ""); d.setAttribute("aria-hidden", "true");
    list.forEach(function (p, i) {
      const s = lines("-6 0 444 432", PLANET, "planet"), v = p[2] / base * 100, k = base > 600 ? 1.75 : 0.9;
      const d1 = "min(" + v.toFixed(2) + "vw, " + (v * k).toFixed(2) + "vh" + (base > 600 ? "" : ", " + (v * 5.6).toFixed(0) + "px") + ")";
      s.style.cssText = "left:" + p[0] + "%;top:" + p[1] + "%;width:" + d1 + ";height:" + d1 + ";margin:calc(" + d1 + " / -2);color:" + C[p[4]] + ";--turn:" + p[3] + "deg;--sw:" + pen(p[2]).toFixed(1) + ";--slow:" + (90 + i * 17) + "s";
      if (i % 2) s.style.animationDirection = "reverse";
      d.append(s);
    });
    return d;
  }
  // 같은 선을 이미지 카드에도 긋는다. x · y는 행성의 가운데
  function planetOn(c, x, y, size, turn, col) {
    c.save(); c.translate(x, y); c.rotate(turn * Math.PI / 180); c.scale(size / 432, size / 432); c.translate(-216, -216);
    c.strokeStyle = C[col] || col; c.lineWidth = pen(size); c.lineCap = c.lineJoin = "round";
    PLANET.forEach(function (d) { c.stroke(new Path2D(d)); }); c.restore();
  }
  function frameOn(c, key, x, y, w, col, pen) {
    c.save(); c.translate(x, y); c.scale(w / 300, w / 300); c.strokeStyle = col; c.lineWidth = pen * 300 / w; c.lineCap = "round";
    box(key).lines.forEach(function (d) { c.stroke(new Path2D(d)); }); c.restore();
  }

  // 제목에서 강조색으로 적힌 낱말을 갈라낸다
  function parts(r) {
    const t = r.title, a = r.accent, i = a ? t.lastIndexOf(a) : -1;
    return i < 0 ? [[t, false]] : [[t.slice(0, i), false], [a, true], [t.slice(i + a.length), false]].filter(function (x) { return x[0]; });
  }

  // 이 페이지의 색 (hub.css :root)
  function color(name) { return getComputedStyle(document.documentElement).getPropertyValue("--" + name).trim(); }

  window.HubDraw = { svg: svg, onCanvas: onCanvas, color: color, colors: C, paint: paint, dress: dress, deep: deep, poster: poster, sky: sky, planetOn: planetOn, frameOn: frameOn, parts: parts };
})();
