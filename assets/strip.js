/* ============================================================
   필로소피 데이뉴스: 포스터 한 장과 둘레의 행성 무늬, 다음 소식이 흘러오는 띠.
   - 시계는 띠 하나다. 띠가 천천히 왼쪽으로 흐르고, 작은 그림이 왼쪽 끝에 닿으면 그 소식이 위에 크게 걸린다.
   - 작은 그림을 누르면 띠가 거기까지 빨리 흘러가 바로 걸린다. 큰 이미지를 누르면 그 소식이 열린다.
   - 띠에 마우스를 올리거나 손을 댄 동안, 글쇠로 고르는 동안, 화면에서 벗어난 동안, 「멈춤」을 누르면 멈춘다.
   - 움직임 줄이기를 켠 기기에서는 흐르지 않고, 손으로 미는 목록이 된다.
   news/latest.json은 데이뉴스 생성 도구가 쓴다. 못 읽으면 「모두 보기」만 남는다.
   ============================================================ */
(function () {
  "use strict";
  const STEP = 7000, GLIDE = 700;                               // 소식 하나가 걸려 있는 시간 · 고른 소식까지 흘러가는 시간
  const box = document.querySelector(".news"), $ = function (s) { return box.querySelector(s); };
  const stage = $(".news-now"), band = $(".news-band"), ul = $(".news-band ul"), hold = $(".news-hold");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // 둘레의 행성: [가로 %, 세로 %, 지름, 기울기, 색]. 색마다 마주 보는 두 자리에 둔다
  const WIDE = [[2, 62, 350, 200, "blue"], [9.5, 15, 104, 20, "orange"], [15.5, 32, 48, 140, "green"], [15.2, 91, 66, 80, "pink"],
    [94.5, 17, 176, 120, "pink"], [86, 34, 76, 250, "yellow"], [93, 70, 236, 60, "green"], [84, 92, 58, 190, "blue"], [83.5, 9, 50, 300, "orange"]];
  const NARROW = [[-3, 50, 140, 200, "blue"], [8, 12, 48, 20, "orange"], [6, 89, 54, 80, "pink"], [99, 16, 104, 120, "pink"], [93, 50, 44, 250, "yellow"], [98, 82, 120, 60, "green"]];
  let items = [], n = 0, at = -1, run = null, gliding = 0;
  const held = {};

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  // 손으로 그은 포스터 한 장: 사진은 종이를 채우고, 글이 있는 포스터(whole)는 온전히, 사진이 없는 소식은 핵심 낱말. 테두리는 소식 차례대로 한 색씩 (데이뉴스 화면과 같은 차례)
  const TONES = ["orange", "yellow", "blue", "pink", "green"];
  function picture(it, small) {
    const D = window.HubDraw, col = D.colors[it.tone], p = el("span", "pic" + (it.whole ? " whole" : ""));
    if (it.img) {
      const im = el("img");
      im.alt = ""; im.decoding = "async"; im.draggable = false; im.style.objectPosition = it.pos;
      im[small ? "src" : "later"] = "news/" + (small && it.small || it.img);
      p.append(im);
    } else {
      const w = el("b", "", it.word || it.kind);
      w.style.setProperty("--n", (it.word || it.kind).length);
      p.classList.add("word"); p.append(w);
    }
    p.style.cssText = "position:absolute;inset:0";
    const out = D.poster(it.title, col, [p]);
    out.setAttribute("aria-hidden", "true");
    return out;
  }
  function big(it) {
    const a = el("a", "now"), t = el("span", "now-text");
    a.href = it.href; a.draggable = false;
    t.append(el("span", "now-t", it.title), el("span", "now-sub", it.sub), el("span", "now-kind", [it.kind, it.by].filter(Boolean).join(", ")), el("span", "now-go", "소식 읽기"));
    a.append(picture(it), t);
    return a;
  }
  function small(it, i, copy) {
    const li = el("li"), b = el("button", "next");
    b.type = "button"; b.dataset.i = i; b.append(picture(it, true), el("span", "next-t", it.title));
    if (copy) { li.setAttribute("aria-hidden", "true"); b.tabIndex = -1; }
    li.append(b);
    return li;
  }

  const load = function (i) { const im = stage.children[(i + n) % n].querySelector("img"); if (im && im.later) { im.src = im.later; im.later = ""; } };
  function show(i) {
    if (i === at) return;
    at = i;
    load(i); if (n > 1) setTimeout(function () { load(i + 1); }, 900);
    Array.from(stage.children).forEach(function (a, k) { a.classList.toggle("on", k === i); });
    ul.querySelectorAll(".next").forEach(function (b) { if (+b.dataset.i === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  }

  /* ---------- 흐르는 띠 ---------- */
  const total = function () { return STEP * n; };
  const mod = function (v) { return ((v % total()) + total()) % total(); };
  function lay() {                                              // 폭이 바뀌면 같은 자리에서 다시 흐른다
    const t = run ? run.currentTime : total() * 500 + Math.max(0, at) * STEP;
    if (run) run.cancel();
    run = null;
    const still = calm.matches || n < 2 || !ul.animate;
    band.classList.toggle("still", still);
    ul.replaceChildren.apply(ul, items.map(function (it, i) { return small(it, i); }));
    const w = ul.children[0].offsetWidth;
    if (!still) {
      const more = Math.ceil(band.clientWidth / (w * n)) + 1;    // 끝에서 처음으로 끊기지 않게 덧댄다
      for (let k = 0; k < more; k++) items.forEach(function (it, i) { ul.append(small(it, i, true)); });
      run = ul.animate([{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(" + -w * n + "px,0,0)" }], { duration: total(), iterations: Infinity });
      run.currentTime = t; run.pause();
    }
    hold.hidden = still;
    const i = at; at = -1; show(i);
    play();
  }
  function play() {
    if (!run) return;
    if (gliding || !Object.keys(held).some(function (k) { return held[k]; })) run.play(); else run.pause();
  }
  const keep = function (why, on) { held[why] = on; play(); };
  function choose(i) {
    if (!run) { show(i); return; }
    let d = mod(i * STEP - run.currentTime);
    if (d > total() / 2) d -= total();
    if (i === at && d <= 0) return;                             // 이미 걸려 있다
    const to = run.currentTime + d, mine = ++gliding;
    show(i);
    run.playbackRate = d / GLIDE || 1; play();
    setTimeout(function () { if (mine !== gliding) return; run.playbackRate = 1; run.currentTime = to; gliding = 0; play(); }, GLIDE);
  }
  setInterval(function () { if (run && !gliding && run.playState === "running") show(Math.floor(mod(run.currentTime + 60) / STEP) % n); }, 200);

  /* ---------- 손과 마우스와 글쇠 ---------- */
  let from = null, moved = false;
  band.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") keep("hover", true); });
  band.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") keep("hover", false); });
  band.addEventListener("pointerdown", function (e) { moved = false; if (run && !gliding) { from = { x: e.clientX, t: run.currentTime }; keep("drag", true); } });
  addEventListener("pointermove", function (e) {                // 띠를 손으로 민다
    if (!from) return;
    const dx = e.clientX - from.x;
    if (!moved && Math.abs(dx) < 7) return;
    moved = true;
    run.currentTime = from.t - dx / ul.children[0].offsetWidth * STEP;
    show(Math.floor(mod(run.currentTime + STEP / 2) / STEP) % n);
  });
  const drop = function () { if (from) { from = null; keep("drag", false); } };
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);
  ul.addEventListener("click", function (e) { const b = e.target.closest(".next"); if (b && !moved) choose(+b.dataset.i); });
  band.addEventListener("focusin", function (e) {
    if (!e.target.matches(":focus-visible")) return;
    keep("focus", true); if (run) band.scrollLeft = 0; choose(+e.target.dataset.i);
  });
  band.addEventListener("focusout", function () { keep("focus", false); });
  stage.addEventListener("focusin", function (e) { if (e.target.matches(":focus-visible")) keep("read", true); });
  stage.addEventListener("focusout", function () { keep("read", false); });

  let swipe = null;                                             // 큰 이미지를 옆으로 쓸면 다음 · 이전 소식
  stage.addEventListener("pointerdown", function (e) { swipe = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY }; });
  stage.addEventListener("pointerup", function (e) {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    choose((at + (dx < 0 ? 1 : n - 1)) % n);
    stage.addEventListener("click", function (c) { c.preventDefault(); }, { capture: true, once: true });
    setTimeout(function () { stage.dispatchEvent(new Event("click")); }, 60);   // 누름이 뒤따르지 않으면 막아 둔 것을 푼다
  });

  hold.addEventListener("click", function () { keep("user", !held.user); hold.textContent = held.user ? "재생" : "멈춤"; });
  document.addEventListener("visibilitychange", function () { keep("away", document.hidden); });
  if (window.IntersectionObserver) new IntersectionObserver(function (es) { keep("off", !es[0].isIntersecting); }).observe(stage);

  // 소식이 늦으면 기다리지 않고 세 모임부터 보인다
  setTimeout(function () { if (!box.classList.contains("is-on")) box.classList.add("is-bare"); }, 2500);
  // 손글씨가 도착한 뒤에 건다. 다른 글씨로 먼저 떴다가 바뀌면 화면이 밀린다 (1.2초까지만 기다린다)
  function hand(day) {
    if (!document.fonts || !document.fonts.load) return day;
    const words = document.querySelector(".mast").textContent + box.textContent + "월일" + day.date + day.items.map(function (it) { return it.title + it.sub + it.by + it.kind + (it.word || ""); }).join("");
    return Promise.race([document.fonts.load('24px "Nanum Pen Script"', words).catch(function () {}), new Promise(function (ok) { setTimeout(ok, 1200); })]).then(function () { return day; });
  }
  fetch("news/latest.json").then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(hand).then(function (day) {
    const d = day.date.split("-").map(Number);
    items = day.items.map(function (it, i) { return Object.assign({ href: "news/" + day.date + "/" + (i + 1) + "/", tone: TONES[i % 5] }, it); });
    n = items.length;
    $(".news-day").textContent = d[1] + "월 " + d[2] + "일";
    $(".news-day").dateTime = day.date;
    // 전시 사진이 맨 앞, 없으면 사진이 있는 첫 소식. 나머지는 그 뒤로 이어서 흘러온다
    const first = [items.findIndex(function (x) { return x.img && x.kind === "전시"; }), items.findIndex(function (x) { return x.img; }), 0].find(function (i) { return i >= 0; });
    items = items.slice(first).concat(items.slice(0, first));
    stage.replaceChildren.apply(stage, items.map(big));
    box.prepend(window.HubDraw.sky(WIDE, 1440, "wide"), window.HubDraw.sky(NARROW, 390, "narrow"));
    box.classList.remove("is-bare"); box.classList.add("is-on");
    show(0); lay();
    let w = innerWidth;
    addEventListener("resize", function () { if (innerWidth !== w) { w = innerWidth; lay(); } });
    calm.addEventListener && calm.addEventListener("change", lay);
  }).catch(function () { box.classList.add("is-bare"); });
})();
