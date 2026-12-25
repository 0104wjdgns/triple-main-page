/* og.png(카톡 미리보기)와 icon-180.png(홈 화면 아이콘) 만들기
   로컬 미리보기(localhost)에서 이 페이지를 열고, 개발자 도구 콘솔에 이 파일 내용을 붙여 넣으면 두 장이 내려받아진다.
   그림: PC 첫 화면을 줄인 것. 왼쪽 노란 벽에 제목, 오른쪽 흰 벽에 모임마다 가장 최근 회차의 그림 한 점 */
(async function () {
  const G = window.HUB_GROUPS, SELF = window.HUB_SELF, D = window.HubDraw, SERIF = '"Noto Serif KR"', INK = D.color("ink");
  const W = 1200, H = 630, CUT = 516, PAD = 44, COL = (W - CUT - PAD) / 3;
  const board = function (w, h) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
  const save = function (cv, name) { const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = name; a.click(); };
  const say = "세 모임의 발제문을 한 장에 모았어요.";
  await Promise.all([document.fonts.load("300 104px " + SERIF, SELF.title), document.fonts.load("400 24px " + SERIF, say), document.fonts.load("500 26px " + SERIF, G.map(function (g) { return g.tab; }).join(""))]);

  const [og, c] = board(W, H);
  c.fillStyle = D.color("wall"); c.fillRect(0, 0, W, H);
  c.fillStyle = D.color("yellow"); c.fillRect(0, 0, CUT, H);
  c.fillStyle = INK; c.letterSpacing = "-3px"; c.font = "300 100px " + SERIF; c.fillText(SELF.title, 50, 330);
  c.letterSpacing = "0px"; c.fillStyle = D.color("on-yellow"); c.font = "400 23px " + SERIF; c.fillText(say, 56, 392);
  c.fillStyle = INK; c.fillRect(CUT, 418, W - CUT, 1.5);        // 세 점이 함께 놓인 선반 하나
  G.forEach(function (g, i) {
    const x = CUT + PAD + COL * i, w = COL - 30;
    D.onCanvas(c, (g.rounds.find(function (r) { return r.strokes; }) || SELF).strokes, x, 210, w, { ink: INK, last: D.color("gold"), w: 2.2 });
    c.fillStyle = INK; c.font = "500 25px " + SERIF; c.fillText(g.tab, x, 468);
  });
  save(og, "og.png");

  const [icon, d] = board(180, 180);
  d.fillStyle = D.color("yellow"); d.fillRect(0, 0, 180, 180);
  D.onCanvas(d, SELF.strokes, 18, 18, 144, { ink: INK, last: D.color("wall"), w: 5 });
  save(icon, "icon-180.png");
})();
