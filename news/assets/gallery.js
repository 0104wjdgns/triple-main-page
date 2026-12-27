/* 데이뉴스 갤러리: 머리글의 행성 무늬와 갈래별로 보기.
   벽은 daynews.py가 미리 걸어 둔다. 갈래를 고르면 그 갈래의 포스터만 내려 다섯 장씩 새 벽에 걸고, 「전체」를 누르면 제자리로 돌려놓는다. */
(function () {
  "use strict";
  var top = document.querySelector(".hang-head"), pick = document.querySelector(".pick"), box = document.querySelector(".walls");
  var days = [].slice.call(box.children), marks = [].slice.call(pick.children);
  var works = [].slice.call(box.querySelectorAll(".wall li")).map(function (li) { return { li: li, home: li.parentNode, kind: li.dataset.kind }; });
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches, found = null;

  if (window.HubDraw) top.prepend(
    HubDraw.sky([[80, 30, 104, 200, "blue"], [60, 17, 42, 20, "orange"]], 390, "narrow"),
    HubDraw.sky([[58, 66, 96, 200, "orange"], [72, 34, 190, 20, "blue"], [88, 70, 130, 250, "green"], [96, 20, 54, 120, "pink"]], 1440, "wide"));

  function hang(kind) {
    marks.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.kind === kind)); });
    works.forEach(function (w) { w.home.append(w.li); });
    if (found) found.remove();
    found = null;
    days.forEach(function (d) { d.hidden = !!kind; });
    if (!kind) return;
    var some = works.filter(function (w) { return w.kind === kind; });
    found = document.createElement("div"); found.className = "found";
    for (var i = 0; i < some.length; i += 5) {
      var five = some.slice(i, i + 5), wall = document.createElement("ol");
      wall.className = "wall " + (five.length < 5 ? "a" : "abc"[i / 5 % 3]);
      five.forEach(function (w) { wall.append(w.li); });
      found.append(wall);
    }
    box.append(found);
  }
  function choose(kind) {
    var start = top.offsetTop + top.offsetHeight;
    function turn() { hang(kind); if (scrollY > start) scrollTo({ top: start, behavior: "instant" }); }
    if (document.startViewTransition && !calm) document.startViewTransition(turn); else turn();
    history.replaceState(null, "", kind ? "#" + encodeURIComponent(kind) : location.pathname);
  }
  pick.hidden = false;
  pick.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b && b.getAttribute("aria-pressed") !== "true") choose(b.dataset.kind); });

  // 세부소식에서 돌아오면 고르던 갈래 그대로
  var from = ""; try { from = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* 깨진 주소 */ }
  if (from && marks.some(function (b) { return b.dataset.kind === from; })) hang(from);
})();
