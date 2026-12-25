/* og.png(카톡 미리보기)와 icon-180.png(홈 화면 아이콘) 만들기
   로컬 미리보기(localhost)에서 이 페이지를 열고, 개발자 도구 콘솔에 이 파일 내용을 붙여 넣으면 두 장이 내려받아진다.
   그림: 흰 벽에 제목, 그 아래 세 모임의 벽에 가장 최근 표지를 한 장씩 */
(async function () {
  const G = window.HUB_GROUPS, SELF = window.HUB_SELF, D = window.HubDraw, SERIF = '"Noto Serif KR"';
  const W = 1200, H = 630, CUT = 236, COL = W / G.length, CW = 238, CH = CW * 4 / 3;
  const board = function (w, h) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
  const save = function (cv, name) { const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = name; a.click(); };
  const last = function (g) { return g.rounds.find(function (r) { return r.strokes; }); };
  const names = G.map(function (g) { return g.tab; }).join(", ");
  await Promise.all([document.fonts.load("300 90px " + SERIF, SELF.title + G.map(function (g) { return last(g).title; }).join("")), document.fonts.load("400 26px " + SERIF, names)]);

  const [og, c] = board(W, H);
  c.fillStyle = D.color("paper"); c.fillRect(0, 0, W, H);
  c.fillStyle = D.color("ink"); c.letterSpacing = "-3px"; c.font = "300 92px " + SERIF; c.fillText(SELF.title, 62, 152);
  c.letterSpacing = "0px"; c.fillStyle = D.color("soft"); c.font = "400 26px " + SERIF; c.textAlign = "right"; c.fillText(names, W - 66, 148); c.textAlign = "left";
  G.forEach(function (g, i) {
    const r = last(g), p = D.paint(r, g), x = i * COL + (COL - CW) / 2, y = CUT + 54;
    c.fillStyle = g.hall.wall; c.fillRect(i * COL, CUT, COL + 1, H - CUT);
    D.fillCover(c, p, x, y, CW, CH);
    D.onCanvas(c, r.strokes, x + 12, y + 20, 124, { ink: p.ink, last: p.last, w: 1.9 });
    let size = 32; c.font = "300 " + size + "px " + SERIF;
    const words = c.measureText(r.title).width > CW - 40 ? [r.title.slice(0, r.title.lastIndexOf(" ")), r.title.slice(r.title.lastIndexOf(" ") + 1)] : [r.title];
    words.forEach(function (line, k) {
      let at = x + 20;
      D.parts({ title: line, accent: r.accent }).forEach(function (s) { c.fillStyle = s[1] ? p.point : p.ink; c.fillText(s[0], at, y + CH - 26 - (words.length - 1 - k) * 42); at += c.measureText(s[0]).width; });
    });
  });
  save(og, "og.png");

  const [icon, d] = board(180, 180);
  d.fillStyle = "#ffffff"; d.fillRect(0, 0, 180, 180); d.scale(0.9, 0.9);
  ["M72 36 L16 54 L16 184 L72 166Z", "M72 36 L128 36 L128 166 L72 166Z", "M128 36 L184 54 L184 184 L128 166Z"].forEach(function (s, i) { d.fillStyle = G[i].hall.wall; d.fill(new Path2D(s)); });
  save(icon, "icon-180.png");
})();
