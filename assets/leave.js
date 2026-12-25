/* ============================================================
   발제문으로 넘어가기: 전시실의 불이 꺼지고 그림과 제목만 하얗게 남는다.
   발제문 표지가 어두운 바탕에 하얀 그림이라, 같은 자리에 미리 두면 밝기가 튀지 않고 이어진다.
   움직임 줄이기를 켠 기기와 새 탭으로 여는 누름은 건드리지 않는다.
   ============================================================ */
(function () {
  "use strict";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  // e: 누른 일 · round: { title, strokes } · href: 갈 곳
  window.HubLeave = function (e, round, href) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calm.matches) return;
    e.preventDefault();
    const f = document.createElement("div"), p = document.createElement("p");
    f.className = "dark"; f.setAttribute("aria-hidden", "true");
    if (round.strokes) f.append(window.HubDraw.svg(round.strokes));
    p.textContent = round.title;
    f.append(p);
    document.body.append(f);
    setTimeout(function () { location.href = href; }, 420);
    setTimeout(function () { f.remove(); }, 9000);              // 넘어가기를 멈췄을 때 화면이 덮인 채로 남지 않게
  };
  addEventListener("pageshow", function (e) { if (e.persisted) document.querySelectorAll(".dark").forEach(function (f) { f.remove(); }); });
})();
