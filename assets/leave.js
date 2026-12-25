/* ============================================================
   발제문으로 넘어가기: 누른 포스터가 그 자리에서 화면 가득 펼쳐지며 그 발제문의 진짜 표지 색으로 물든다.
   미리 물들여 두면 어두운 첫 화면이 떠도 밝기가 튀지 않고 이어진다.
   움직임 줄이기를 켠 기기와 새 탭으로 여는 누름은 건드리지 않는다.
   ============================================================ */
(function () {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), D = window.HubDraw;

  // e: 누른 일 · round: 회차 · href: 갈 곳 · group: 모임 · from: 누른 표지 (없으면 화면 전체가 천천히 바뀐다)
  window.HubLeave = function (e, round, href, group, from) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calm.matches) return;
    e.preventDefault();
    const f = document.createElement("div"), p = document.createElement("p"), b = from && from.getBoundingClientRect();
    f.className = "leave" + (b ? " grows" : ""); f.setAttribute("aria-hidden", "true");
    const c = D.deep(round);
    ["ink", "point", "last"].forEach(function (k) { f.style.setProperty("--d-" + k, c[k]); }); f.style.setProperty("--deep", c.back);
    if (b) f.style.setProperty("--from", "inset(" + [b.top, innerWidth - b.right, innerHeight - b.bottom, b.left].map(function (v) { return Math.max(0, Math.round(v)) + "px"; }).join(" ") + ")");
    if (round.strokes) f.append(D.svg(round.strokes));
    D.parts(round).forEach(function (x) { const s = document.createElement("span"); s.textContent = x[0]; if (x[1]) s.className = "hue"; p.append(s); });
    f.append(p);
    document.body.append(f);
    setTimeout(function () { location.href = href; }, 460);
    setTimeout(function () { f.remove(); }, 9000);              // 넘어가기를 멈췄을 때 화면이 덮인 채로 남지 않게
  };
  addEventListener("pageshow", function (e) { if (e.persisted) document.querySelectorAll(".leave").forEach(function (f) { f.remove(); }); });
})();
