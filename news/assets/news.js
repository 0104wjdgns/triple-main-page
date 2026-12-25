/* 필로소피 데이뉴스 슬라이드: 3초마다 다음 소식으로 넘어간다.
   시계는 목차 아래 줄이 차오르는 애니메이션(news.css의 run) 하나다. 멈추면 줄도 시계도 같이 멈춘다.
   손을 대거나 마우스를 올린 동안, 화면을 떠난 동안은 멈춘다. 움직임 줄이기를 켠 기기에서는 저절로 넘기지 않는다. */
(function () {
  "use strict";
  var deck = document.querySelector(".deck"), first = document.querySelector(".first"), hold = document.querySelector(".hold");
  var real = [].slice.call(deck.children), marks = [].slice.call(document.querySelectorAll(".index li")), n = real.length;
  var theme = document.querySelector("meta[name=theme-color]");
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var at = -1, stopped = false, held = {}, timer = 0;
  document.documentElement.classList.add("js");

  // 앞뒤로 두 장씩 덧대어 끝에서 처음으로도 같은 방향으로 이어지게 한다
  function copy(i) { var c = real[(i + n) % n].cloneNode(true); c.setAttribute("aria-hidden", "true"); c.querySelector("a").tabIndex = -1; return c; }
  var PAD = 2;
  deck.prepend(copy(-2), copy(-1)); deck.append(copy(0), copy(1));
  var all = [].slice.call(deck.children);

  function left(k) { return all[k].offsetLeft - (deck.clientWidth - all[k].offsetWidth) / 2; }
  function jump(k) { deck.style.scrollSnapType = "none"; deck.scrollTo({ left: left(k), behavior: "instant" }); deck.style.scrollSnapType = ""; }
  function slide(k) { deck.scrollTo({ left: left(k), behavior: calm ? "instant" : "smooth" }); }
  function nearest() {
    var mid = deck.scrollLeft, best = 0, gap = Infinity;
    all.forEach(function (_, k) { var g = Math.abs(left(k) - mid); if (g < gap) { gap = g; best = k; } });
    return best;
  }
  function show(k) {
    var i = (k - PAD + n) % n;
    all.forEach(function (s, j) { s.classList.toggle("on", j === k || (j - PAD + n * 2) % n === i); });
    if (i === at) return;
    at = i;
    ["--a", "--b", "--on", "--t"].forEach(function (v) { first.style.setProperty(v, real[i].style.getPropertyValue(v)); });
    theme.content = real[i].style.getPropertyValue("--a");
    marks.forEach(function (m, j) { if (j === i) m.setAttribute("aria-current", "true"); else m.removeAttribute("aria-current"); });
  }
  function settle() {
    var k = nearest(); show(k);
    if (k < PAD) jump(k + n); else if (k >= PAD + n) jump(k - n);
  }
  function go(i) { slide(i + PAD); }
  // 넘기다 손에 막혀 제자리로 돌아오면 다 찬 줄이 그대로 남으므로, 그때는 3초를 처음부터 다시 센다
  function turn() {
    var was = at;
    slide(at + PAD + 1);
    setTimeout(function () { if (at === was && !stopped) { first.classList.remove("auto"); void first.offsetWidth; first.classList.add("auto"); } }, 1200);
  }

  deck.addEventListener("scroll", function () {
    show(nearest());
    clearTimeout(timer); timer = setTimeout(settle, 140);
  }, { passive: true });
  addEventListener("resize", function () { jump(at + PAD); });

  /* 저절로 넘기기 */
  function sync() { first.classList.toggle("held", Object.keys(held).some(function (k) { return held[k]; })); }
  function grip(why, on) { held[why] = on; sync(); }
  if (!calm) {
    hold.hidden = false;
    first.classList.add("auto");
    document.querySelector(".index").addEventListener("animationend", function () { if (!stopped) turn(); });
    hold.addEventListener("click", function () {
      stopped = !stopped; hold.textContent = stopped ? "재생" : "멈춤"; first.classList.toggle("auto", !stopped);
    });
    deck.addEventListener("touchstart", function () { grip("touch", true); }, { passive: true });
    ["touchend", "touchcancel"].forEach(function (t) { deck.addEventListener(t, function () { grip("touch", false); }, { passive: true }); });
    if (matchMedia("(hover: hover)").matches) [deck, document.querySelector(".index")].forEach(function (el, k) {
      el.addEventListener("mouseenter", function () { grip("mouse" + k, true); });
      el.addEventListener("mouseleave", function () { grip("mouse" + k, false); });
    });
    first.addEventListener("focusin", function (ev) { grip("focus", ev.target !== hold && ev.target.matches(":focus-visible")); });
    first.addEventListener("focusout", function () { grip("focus", false); });
    document.addEventListener("visibilitychange", function () { grip("away", document.hidden); });
  }
  // 목차: 올리면 그 소식을 보여 주고, 누르면 세부소식으로 간다
  marks.forEach(function (m, i) {
    if (matchMedia("(hover: hover)").matches) m.addEventListener("mouseenter", function () { go(i); });
    m.addEventListener("focusin", function (ev) { if (ev.target.matches(":focus-visible")) go(i); });
  });
  addEventListener("keydown", function (ev) {
    var d = ev.key === "ArrowRight" ? 1 : ev.key === "ArrowLeft" ? -1 : 0;
    if (d) { ev.preventDefault(); slide(at + PAD + d); }
  });
  // 세부소식에서 뒤로 오면 보던 소식에서 이어진다
  function key() { return "daynews:" + location.pathname; }
  addEventListener("pagehide", function () { try { sessionStorage.setItem(key(), at); } catch (e) { /* 저장이 막힌 기기 */ } });
  var from = 0; try { from = Math.min(n - 1, +sessionStorage.getItem(key()) || 0); } catch (e) { /* 저장이 막힌 기기 */ }
  jump(from + PAD); show(from + PAD);
})();
