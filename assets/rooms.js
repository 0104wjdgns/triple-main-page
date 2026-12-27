/* ============================================================
   딸린 방 둘. 내용은 모두 rounds.js와 sync.js에서 온다
   - 질문의 방(questions/): 회차의 핵심 질문을 한 화면에 하나씩. 같은 질문을 나눈 모임이 둘이면 한 번만 걸고 둘 다 적는다
   - 모임 소개(about/):     모임마다 소개와 그동안의 포스터
   ============================================================ */
(function () {
  "use strict";
  const $ = function (s, el) { return (el || document).querySelector(s); };
  const G = window.HUB_GROUPS, D = window.HubDraw, calm = matchMedia("(prefers-reduced-motion: reduce)");

  function el(tag, at, kids) {
    const n = document.createElement(tag);
    for (const k in at || {}) {
      if (at[k] == null) continue;
      if (k === "text") n.textContent = at[k]; else n.setAttribute(k, at[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.append(c); });
    return n;
  }
  const url = function (g, r) { return new URL(r.path, g.home).href; };
  const idOf = function (g, r) { return g.id + "/" + r.path.replace(/\/$/, ""); };

  // 발제문으로 가는 링크
  function door(g, r, at, kids) {
    const a = el("a", Object.assign({ href: url(g, r) }, at), kids);
    a.addEventListener("click", function (e) { window.HubLeave(e, r, a.href, g); });
    return a;
  }

  /* ---------- 질문의 방 ---------- */
  function collect() {
    const all = [], seen = {};
    G.forEach(function (g) { g.rounds.forEach(function (r) {
      const lines = r.ask || r.core;
      if (lines && lines.length) all.push({ g: g, r: r, lines: lines });
    }); });
    all.sort(function (a, b) { return a.r.date < b.r.date ? 1 : a.r.date > b.r.date ? -1 : 0; });
    return all.filter(function (x) {
      const key = x.lines.join(" ");
      if (seen[key]) { seen[key].same.push(x); return false; }
      x.same = [x]; seen[key] = x;
      return true;
    });
  }
  // 가장 긴 줄의 너비(글자 크기를 1로 볼 때). 적힌 줄이 그대로 한 줄에 들어가게 글자 크기를 맞춘다
  function span(lines) {
    return Math.max.apply(null, lines.map(function (l) {
      return Array.from(l).reduce(function (n, c) { return n + (c === " " ? 0.24 : /[.,?!]/.test(c) ? 0.28 : 0.72); }, 0);
    }));
  }
  function questions(main) {
    const list = collect(), index = $(".wall-index");
    const id = function (x) { return idOf(x.g, x.r); };
    main.replaceChildren.apply(main, list.map(function (x, i) {
      const next = list[i + 1];
      const box = el("section", { class: "q", id: id(x), tabindex: "-1" }, [
        el("div", { class: "q-obj", "aria-hidden": "true" }, [x.r.strokes && D.svg(x.r.strokes, { draw: !calm.matches, delay: 0.1, step: 0.14, dur: 0.8 })]),
        el("h2", { class: "q-t" }, x.lines.map(function (l) { return el("span", { text: l + " " }); })),
        el("div", { class: "q-from" }, x.same.map(function (y) {
          return door(y.g, y.r, { "aria-label": y.r.title + ", " + y.g.name + ", 발제문 열기" }, [
            el("b", { text: y.r.title }), el("small", { text: y.g.name + ", " + y.r.date })
          ]);
        })),
        el("a", { class: "q-next link", href: "#" + (next ? id(next) : id(list[0])), text: next ? "다음 질문" : "처음 질문으로" })
      ]);
      box.style.setProperty("--n", span(x.lines).toFixed(2));
      return D.dress(box, D.paint(x.r, x.g));
    }));
    index.replaceChildren.apply(index, list.map(function (x) { return el("a", { href: "#" + id(x), text: x.r.title }); }));

    const boxes = Array.from(main.children), mark = function (box) {
      box.classList.add("on");
      Array.from(index.children).forEach(function (a, i) {
        if (boxes[i] === box) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    };
    if (!window.IntersectionObserver) { boxes.forEach(mark); return; }
    const eye = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) mark(e.target); }); }, { rootMargin: "-50% 0px -49% 0px" });
    boxes.forEach(function (b) { eye.observe(b); });
  }

  /* ---------- 모임 소개 ---------- */
  function groups(main) {
    main.replaceChildren.apply(main, G.map(function (g) {
      return el("section", { class: "g", "aria-labelledby": g.id }, [
        el("h2", { id: g.id, text: g.name }),
        el("p", { class: "g-line", text: g.lede }),
        g.more && el("p", { class: "g-line", text: g.more }),
        el("p", { class: "g-links" }, [
          el("a", { class: "link", href: g.home, text: "발제문 첫 화면", "aria-label": g.name + " 발제문 첫 화면" }),
          g.club && el("a", { class: "link", href: g.club, target: "_blank", rel: "noopener", text: g.clubName + "에서 보기", "aria-label": g.name + " " + g.clubName + " (새 창)" })
        ]),
        el("ul", { class: "works" }, g.rounds.map(function (r) {
          const p = D.paint(r, g);
          return D.dress(el("li", { class: "work" }, [door(g, r, { class: "cover" + (r.title.length > 14 ? " long" : "") }, [D.poster(idOf(g, r), p.line, [
            el("span", { class: "cover-obj" }, [r.strokes && D.svg(r.strokes)]),
            el("span", { class: "cover-t" }, [el("span", {}, D.parts(r).map(function (x) { return el("span", { class: x[1] ? "hue" : null, text: x[0] }); }))])
          ])]), el("small", { text: r.date })]), p);
        }))
      ]);
    }));
  }

  const qs = $(".qs"), gs = $(".groups");
  const draw = function () { if (qs) questions(qs); if (gs) groups(gs); };
  window.HubSync.recall(G);
  draw();
  const named = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (named) named.scrollIntoView();
  // 새 회차는 목차와 같은 방법으로 더한다. 이미 읽는 중이면 화면을 흔들지 않고 다음에 열 때 보인다
  (window.requestIdleCallback || function (f) { setTimeout(f, 600); })(function () {
    window.HubSync.run(G, function () { if (scrollY < 40) draw(); });
  });
})();
