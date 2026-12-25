/* og.png(카톡 미리보기)와 icon-180.png(홈 화면 아이콘) 만들기
   로컬 미리보기(localhost)에서 이 페이지를 열고, 개발자 도구 콘솔에 이 파일 내용을 붙여 넣으면 두 장이 내려받아진다.
   그림: 흰 종이에 손글씨 제목, 세 모임의 가장 최근 발제문을 손으로 그은 포스터로 한 장씩, 둘레에 행성 */
(async function () {
  const G = window.HUB_GROUPS, SELF = window.HUB_SELF, D = window.HubDraw, HAND = '"Nanum Pen Script"';
  const W = 1200, H = 630, PW = 222, GAP = 26, X = W - 60 - PW * 3 - GAP * 2, Y = 178;
  const board = function (w, h) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
  const save = function (cv, name) { const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = name; a.click(); };
  const last = function (g) { return g.rounds.find(function (r) { return r.strokes; }); };
  await document.fonts.load("90px " + HAND, SELF.title + G.map(function (g) { return g.tab + last(g).title; }).join(""));

  const [og, c] = board(W, H);
  c.fillStyle = D.color("paper"); c.fillRect(0, 0, W, H);
  [[30, 70, 270, 200, "blue"], [262, 78, 92, 20, "orange"], [404, 128, 48, 140, "green"], [640, 62, 74, 250, "yellow"], [1130, 60, 170, 120, "pink"], [900, 92, 60, 60, "green"], [38, 600, 120, 80, "pink"]]
    .forEach(function (p) { D.planetOn(c, p[0], p[1], p[2], p[3], p[4]); });
  c.fillStyle = D.color("ink"); c.font = "150px " + HAND;
  SELF.title.split(" ").forEach(function (w, i) { c.fillText(w, 66, 372 + i * 128); });

  G.forEach(function (g, i) {
    const r = last(g), p = D.paint(r, g), x = X + i * (PW + GAP), ph = PW * 4 / 3;
    c.fillStyle = D.color("paper"); c.fillRect(x, Y, PW, ph);
    D.onCanvas(c, r.strokes, x + 41, Y + 38, PW - 82, { ink: p.line, last: p.last, w: 3.4 });
    let size = 46;
    do { c.font = size-- + "px " + HAND; } while (c.measureText(r.title).width > PW - 34);
    let at = x + (PW - c.measureText(r.title).width) / 2;
    D.parts(r).forEach(function (s) { c.fillStyle = s[1] ? p.last : D.color("ink"); c.fillText(s[0], at, Y + ph - 44); at += c.measureText(s[0]).width; });
    D.frameOn(c, g.id + "/" + r.path, x, Y, PW, p.line, 4);
    c.fillStyle = D.color("ink"); c.font = "40px " + HAND; c.textAlign = "center"; c.fillText(g.tab, x + PW / 2, Y + ph + 62); c.textAlign = "left";
  });
  save(og, "og.png");

  // 아이콘: 손으로 그은 포스터 세 장. favicon.svg와 같은 선이다
  const [icon, d] = board(180, 180);
  d.fillStyle = "#ffffff"; d.fillRect(0, 0, 180, 180); d.scale(0.9, 0.9); d.lineWidth = 11.5; d.lineCap = d.lineJoin = "round";
  ["M20 38 L59 32 L61 166 L16 162Z", "M81 28 L121 33 L119 172 L80 168Z", "M141 34 L184 38 L181 165 L139 161Z"].forEach(function (s, i) { d.strokeStyle = D.colors[G[i].tone]; d.stroke(new Path2D(s)); });
  save(icon, "icon-180.png");
})();
