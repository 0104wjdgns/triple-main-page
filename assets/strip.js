/* 필로소피 데이뉴스: 가장 최근 소식 가운데 한 점을 골라 건다. 전시 사진이 먼저, 없으면 사진이 있는 첫 소식.
   누르면 바로 그 소식이 열린다. 「모두 보기」는 그날의 슬라이드로 간다.
   news/latest.json은 데이뉴스 생성 도구가 쓴다. 못 읽으면 처음 글 그대로 남는다. */
(function () {
  "use strict";
  const strip = document.querySelector(".strip"), $ = function (s) { return strip.querySelector(s); };
  fetch("news/latest.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (day) {
    const shown = day.items.filter(function (it) { return it.img; });
    const it = shown.find(function (x) { return x.kind === "전시"; }) || shown[0] || day.items[0];
    const ymd = day.date.split("-").map(Number), now = new Date();
    const on = ymd[1] + "월 " + ymd[2] + "일";
    const today = ymd[0] === now.getFullYear() && ymd[1] === now.getMonth() + 1 && ymd[2] === now.getDate();
    $(".strip-t").textContent = it.title;
    $(".strip-kind").textContent = (/뉴스$/.test(it.kind) ? it.kind : it.kind + " 소식") + ", " + on;
    $(".strip-by").textContent = it.by || "";
    $(".strip-go").href = "news/" + day.date + "/" + (day.items.indexOf(it) + 1) + "/";
    $(".strip-all").textContent = (today ? "오늘" : on) + " 소식 " + day.items.length + "건 모두 보기";
    if (it.img) {
      const im = document.createElement("img");
      im.alt = ""; im.loading = "lazy"; im.decoding = "async";
      im.src = "news/" + (it.small || it.img); im.style.objectPosition = it.pos;
      $(".strip-pic").append(im);
      strip.classList.add("has-pic");
    }
  }).catch(function () { /* 소식을 못 읽음 */ }).then(function () { strip.classList.add("is-on"); });
})();
