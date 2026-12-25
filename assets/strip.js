/* 필로소피 데이뉴스 띠: 오늘의 제목을 3초마다 하나씩 보여 준다. 누르면 news/ 로 간다.
   news/latest.json은 데이뉴스 생성 도구가 쓴다. 못 읽으면 띠는 처음 글 그대로 남는다. */
(function () {
  "use strict";
  const strip = document.querySelector(".strip"), HEX = /^#[0-9a-f]{6}$/i;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  fetch("news/latest.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (day) {
    const items = day.items, line = strip.querySelector(".strip-t"), dot = strip.querySelector(".dot"), box = strip.querySelector(".strip-pic");
    const time = strip.querySelector("time"), ymd = day.date.split("-");
    time.dateTime = day.date; time.textContent = Number(ymd[1]) + "월 " + Number(ymd[2]) + "일";
    strip.setAttribute("aria-label", "필로소피 데이뉴스, " + time.textContent + " 소식 " + items.length + "건 보기");
    const pics = items.map(function (it) {
      const n = document.createElement(it.img ? "img" : "b");
      if (it.img) { n.src = "news/" + it.img; n.alt = ""; n.style.objectPosition = it.pos; }
      else { n.textContent = it.word; if (HEX.test(it.a)) { n.style.background = it.b; n.style.color = it.a; } }
      return n;
    });
    let at = -1;
    function turn() {
      at = (at + 1) % items.length;
      const it = items[at];
      line.textContent = it.title;
      if (HEX.test(it.a) && HEX.test(it.b)) { dot.style.setProperty("--a", it.a); dot.style.setProperty("--b", it.b); }
      box.replaceChildren(pics[at]);
      strip.classList.remove("turn"); void strip.offsetWidth; strip.classList.add("turn");
    }
    turn();
    if (!calm && items.length > 1) setInterval(function () { if (!document.hidden && !strip.matches(":hover, :focus-visible")) turn(); }, 3000);
  }).catch(function () { /* 오늘 소식을 못 읽음 */ });
})();
