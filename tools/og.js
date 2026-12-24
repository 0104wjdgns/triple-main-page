/* og.png(카톡 미리보기)와 icon-180.png(홈 화면 아이콘) 만들기
   로컬 미리보기(localhost)에서 이 페이지를 열고, 개발자 도구 콘솔에 이 파일 내용을 붙여 넣으면 두 장이 내려받아진다.
   그림: 세 폭으로 접은 종이. 폭마다 로고 · 이름 · 회차 수만큼의 점. 바탕은 단색(카톡이 그라데이션을 뭉갠다) */
(async function () {
  const G = window.HUB_GROUPS, SELF = window.HUB_SELF, SERIF = '"Noto Serif KR"';
  const board = function (w, h) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d"); c.fillStyle = SELF.a; c.fillRect(0, 0, w, h); return [cv, c]; };
  const load = function (s) { return new Promise(function (ok) { const i = new Image(); i.onload = function () { ok(i); }; i.src = s; }); };
  const tint = function (im, n, color) {
    const [t, x] = board(n, n);
    x.clearRect(0, 0, n, n); x.drawImage(im, 0, 0, n, n);
    x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, n, n);
    return t;
  };
  const dot = function (c, x, y, r, a, b) {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = b; c.fillRect(x - r, y - r, r * 2, r * 2);
    c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y - r); c.lineTo(x - r, y + r); c.closePath();
    c.fillStyle = a; c.fill(); c.restore();
  };
  const save = function (cv, name) { const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = name; a.click(); };

  await Promise.all([document.fonts.load("500 44px " + SERIF, G.map(function (g) { return g.tab; }).join("")), document.fonts.load("400 38px " + SERIF, SELF.title)]);
  const logos = await Promise.all(G.map(function (g) { return load(g.logo); }));

  const [og, c] = board(1200, 630), pw = 340, ph = 440, x0 = 90, y0 = 52, k = 30 / pw;
  G.forEach(function (g, i) {
    const x = x0 + pw * i, lean = [-k, 0, k][i], pivot = i ? x : x + pw, cx = x + pw / 2;
    c.save(); c.transform(1, lean, 0, 1, 0, -lean * pivot);
    c.fillStyle = g.theme.paper; c.fillRect(x, y0, pw + (i < 2 ? 0.5 : 0), ph);
    if (lean) { c.fillStyle = "rgba(66,44,26,.045)"; c.fillRect(x, y0, pw, ph); }
    c.drawImage(tint(logos[i], 432, g.theme.accent), cx - 108, y0 + 52, 216, 216);
    c.textAlign = "center"; c.fillStyle = g.theme.ink; c.font = "500 44px " + SERIF; c.fillText(g.tab, cx, y0 + 336);
    g.rounds.slice(0, 9).forEach(function (r, j, all) { dot(c, cx + (j - (all.length - 1) / 2) * 30, y0 + 386, 9, r.a || g.theme.a, r.b || g.theme.b); });
    c.restore();
  });
  c.textAlign = "center"; c.fillStyle = "#f6f0e6"; c.font = "400 38px " + SERIF; c.fillText(SELF.title, 600, 578);
  save(og, "og.png");

  const [icon, d] = board(180, 180);
  G.forEach(function (g, i) {
    const x = 30 + 40 * i, l = i === 0 ? 13 : 0, r = i === 2 ? 13 : 0;
    d.fillStyle = g.theme.paper; d.beginPath();
    d.moveTo(x, 42 + l); d.lineTo(x + 40.5, 42 + r); d.lineTo(x + 40.5, 130 + r); d.lineTo(x, 130 + l); d.closePath(); d.fill();
    dot(d, x + 20, 86 + (i === 1 ? 0 : 6.5), 8.5, g.theme.accent, g.theme.b);
  });
  save(icon, "icon-180.png");
})();
