/* ============================================================
   웹 발제문 메인: 세 모임의 발제문을 한 전시실에
   - 넓은 화면: 위에는 다가오는 회차의 제목과 질문, 아래에는 세 모임의 목록. 회차에 마우스를 올리면 위가 그 회차로 바뀐다.
   - 휴대폰:    한 모임씩 넘긴다. 모임마다 한 점씩 걸리고, 처음 넘겨 볼 때 그림이 한 번 그려진다.
   - 모든 링크에 QR 화면. 주소 끝에 ?qr=모임/회차 가 붙어, 그 주소를 열면 QR이 바로 뜬다.
   ============================================================ */
(function () {
  "use strict";
  const G = window.HUB_GROUPS, SELF = window.HUB_SELF, D = window.HubDraw;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 1100px)");
  const store = {
    get: function (k) { try { return sessionStorage.getItem(k) || localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v, once) { try { (once ? sessionStorage : localStorage).setItem(k, v); } catch (e) { /* 저장이 막힌 기기 */ } }
  };

  function el(tag, at, kids) {
    const n = document.createElement(tag);
    Object.keys(at || {}).forEach(function (k) {
      if (k === "text") n.textContent = at[k];
      else if (k === "vars") Object.keys(at.vars).forEach(function (v) { n.style.setProperty("--" + v, at.vars[v]); });
      else if (at[k] != null) n.setAttribute(k, at[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.append(c); });
    return n;
  }

  /* ============================================================
     1. 목록
     ============================================================ */
  const fold = $(".fold"), tabs = $(".tabs");
  const url = function (g, r) { return new URL(r ? r.path : "", g.home).href; };
  const idOf = function (g, r) { return r ? g.id + "/" + r.path.replace(/\/$/, "") : g.id; };
  const sentences = function (s) { return s.match(/[^.]+\.?/g).map(function (x) { return x.trim(); }); };
  const bare = function (u) { return u.replace(/^https?:\/\//, "").replace(/\/$/, ""); };

  // 오늘부터 며칠 뒤인지 (날을 모르면 null)
  function daysTo(date) {
    const m = /^(\d{4})\.(\d{1,2})\.(\d{1,2})$/.exec(date || ""), t = new Date();
    return m ? Math.round((Date.UTC(m[1], m[2] - 1, m[3]) - Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 864e5) : null;
  }
  function soon(r) {
    const n = daysTo(r.date);
    return n == null || n < 0 || n > 14 ? "" : n === 0 ? "오늘" : n === 1 ? "내일" : "D-" + n;
  }
  function next(g) {                                            // 다가오는 모임, 없으면 가장 최근
    const up = g.rounds.filter(soon);
    return up.length ? up[up.length - 1] : g.rounds[0];
  }
  function qrBtn(id, label) {
    return el("button", { class: "qr-btn", type: "button", "data-qr": id, "aria-label": label, text: "QR" });
  }
  // "내일 12.26" · "2026.12.06"
  function dateOf(r) { const s = soon(r); return s ? s + " " + r.date.slice(5) : r.date || ""; }
  // 크게 걸 때: "내일 12.26" · "지난 모임 2026.12.12" · "다음 모임 2027.01.24"
  function stateOf(r) {
    const n = daysTo(r.date);
    return n == null || soon(r) ? dateOf(r) : (n < 0 ? "지난 모임 " : "다음 모임 ") + r.date;
  }
  // 제목은 쉼표에서 먼저 줄이 바뀐다
  function phrases(s) { return s.split(/(?:, )/).map(function (p, i, all) { return el("span", { class: "ph", text: i < all.length - 1 ? p + ", " : p }); }); }
  function lines(r) { return (r.core || []).map(function (l) { return el("span", { text: l + " " }); }); }

  function row(g, r) {
    const li = el("li", { class: "row" + (soon(r) ? " is-soon" : "") }, [
      el("a", { class: "go", href: url(g, r) }, [
        el("span", { class: "t", text: r.title }),
        el("span", { class: "d", text: dateOf(r) })
      ]),
      r.review && el("a", { class: "review", href: r.review, target: "_blank", rel: "noopener", "aria-label": "「" + r.title + "」 활동 후기, 새 창", text: "활동 후기" }),
      qrBtn(idOf(g, r), "「" + r.title + "」 QR 코드 띄우기")
    ]);
    li.round = r;
    return li;
  }
  function fill(g) {
    const ul = $(".list", g.el);
    ul.replaceChildren.apply(ul, g.rounds.map(function (r) { return row(g, r); }));
    return ul;
  }
  function panel(g) {
    g.el = el("section", { class: "panel", "aria-labelledby": g.id + "-name" }, [
      el("div", { class: "leaf" }, [
        el("div", { class: "head" }, [
          el("i", { class: "logo", "aria-hidden": "true", vars: { logo: "url(" + new URL(g.logo, location.href).href + ")" } }),
          el("h2", { id: g.id + "-name" }, [el("a", { href: g.home, text: g.name })]),
          qrBtn(g.id, g.name + " 목차 QR 코드 띄우기")
        ]),
        el("a", { class: "art" }, [
          el("span", { class: "core" }),
          el("span", { class: "art-d" }),
          el("span", { class: "open", text: "발제문 열기" }),
          el("span", { class: "art-obj", "aria-hidden": "true" })
        ]),
        el("ul", { class: "list" })
      ])
    ]);
    fill(g); hang(g);
    return g.el;
  }
  // 휴대폰: 모임마다 거는 한 점
  function hang(g, draw) {
    const r = next(g), a = $(".art", g.el);
    a.round = r; a.href = url(g, r); a.setAttribute("aria-label", r.title + ", " + stateOf(r) + ", 발제문 열기");
    $(".core", a).replaceChildren.apply($(".core", a), lines(r));
    $(".art-d", a).textContent = stateOf(r);
    $(".art-obj", a).replaceChildren.apply($(".art-obj", a), r.strokes ? [D.svg(r.strokes, { draw: draw, step: 0.12, dur: 0.7 })] : []);
  }
  // 핵심 질문은 표지에 적힌 줄대로. 폭이 좁아 한 줄이라도 넘치면 이어서 흐르게 한다
  function flow() {
    document.querySelectorAll(".core, .feature-q").forEach(function (q) {
      q.classList.remove("flow");
      const one = parseFloat(getComputedStyle(q).lineHeight) * 1.5;
      q.classList.toggle("flow", Array.from(q.children).some(function (s) { return s.offsetHeight > one; }));
    });
  }

  // 넓은 화면의 위쪽: 세 모임을 통틀어 가장 가까운 회차부터
  const feature = $(".feature"), open1 = $(".feature-go");
  function show1(g, r, draw) {
    if (feature.round === r) return;
    feature.round = open1.round = r; feature.hidden = false; open1.href = url(g, r);
    open1.replaceChildren.apply(open1, phrases(r.title));
    $(".feature-d").textContent = [g.name].concat(stateOf(r) || []).join(", ");
    $(".feature-q").replaceChildren.apply($(".feature-q"), lines(r));
    $(".feature-obj").replaceChildren.apply($(".feature-obj"), r.strokes ? [D.svg(r.strokes, { draw: draw && !calm.matches, step: 0.12, dur: 0.8 })] : []);
    const q = $(".feature-act .qr-btn");
    q.dataset.qr = idOf(g, r); q.setAttribute("aria-label", "「" + r.title + "」 QR 코드 띄우기");
    flow();
  }
  function nearest() {
    const all = G.map(function (g) { return { g: g, r: next(g) }; }).filter(function (x) { return x.r; });
    const away = function (x) { const n = daysTo(x.r.date); return n == null ? 1e6 : n >= 0 ? n : 1e3 - n; };   // 다가오는 날이 먼저, 그다음 최근에 지난 날
    return all.sort(function (a, b) { return away(a) - away(b); })[0];
  }

  function draw() {
    fold.replaceChildren.apply(fold, G.map(panel));
    tabs.replaceChildren.apply(tabs, G.map(function (g) { return el("a", { href: "#" + g.id, text: g.tab }); }).concat(el("i", { "aria-hidden": "true" })));
  }

  /* ============================================================
     2. 폭 넘기기 (휴대폰)
     ============================================================ */
  let at = -1;
  const leaves = function () { return G.map(function (g) { return $(".leaf", g.el); }); };

  function turn() {
    if (wide.matches) return;
    const p = Math.max(0, Math.min(G.length - 1, fold.scrollLeft / (fold.clientWidth || 1)));
    root.style.setProperty("--at", p.toFixed(4));
    if (Math.round(p) !== at) settle(Math.round(p));
  }
  function settle(i) {
    at = i;
    G.forEach(function (g, k) {
      const a = tabs.children[k];
      if (k === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    if (!wide.matches && !G[i].drawn) { G[i].drawn = true; hang(G[i], !calm.matches && !store.get("triple-seen-" + G[i].id)); flow(); store.set("triple-seen-" + G[i].id, "1", true); }
    store.set("triple-at", G[i].id); store.set("triple-now", G[i].id, true);
  }
  function fit() {                                              // 높이는 지금 보는 폭에 맞춘다
    fold.style.height = wide.matches || at < 0 ? "" : leaves()[at].offsetHeight + "px";
  }
  function toPanel(i, smooth) {
    if (wide.matches) return;
    fold.scrollTo({ left: i * fold.clientWidth, behavior: smooth && !calm.matches ? "smooth" : "auto" });
    const top = $(".mast").offsetHeight; // 탭이 붙어 있는 동안 tabs.offsetTop은 스크롤만큼 늘어나 쓸 수 없다
    if (scrollY > top) scrollTo({ top: top, behavior: smooth && !calm.matches ? "smooth" : "auto" });
  }
  function layout() {
    flow();
    if (wide.matches) { fit(); return; }
    toPanel(Math.max(0, at), false);
    turn(); fit();
  }
  // 처음 보여 줄 모임: 주소의 #모임 → (발제문에서 돌아왔으면) 방금 보던 곳 → 2주 안에 모임이 있는 곳 → 지난번에 보던 곳
  function first() {
    const at = function (id) { return G.findIndex(function (g) { return g.id === id; }); };
    const named = at(location.hash.slice(1)), left = at(store.get("triple-now"));
    if (named >= 0) return named;
    if (left >= 0) return left;
    let best = -1, near = 15;
    G.forEach(function (g, i) {
      const n = daysTo(next(g).date);
      if (n != null && n >= 0 && n < near) { near = n; best = i; }
    });
    if (best >= 0) return best;
    return Math.max(0, at(store.get("triple-at")));
  }

  /* ============================================================
     3. QR 화면
     ============================================================ */
  const show = $(".show"), img = $(".paper-qr img"), say = $(".show-say");
  let now = null, opener = null, pushed = false, awake = null, job = 0;
  if (!show.showModal) {                                        // <dialog>가 없는 오래된 사파리
    show.showModal = function () { show.setAttribute("open", ""); };
    show.close = function () { show.removeAttribute("open"); };
    Object.defineProperty(show, "open", { get: function () { return show.hasAttribute("open"); } });
  }

  function find(id) {
    if (id === "hub") {
      return { id: id, from: G.map(function (g) { return g.tab; }).join(", "), date: "", title: SELF.title, url: location.origin + location.pathname, core: SELF.core,
        strokes: SELF.strokes, logos: G.map(function (g) { return g.logo; }), file: SELF.title };
    }
    const g = G.find(function (x) { return id === x.id || id.indexOf(x.id + "/") === 0; });
    if (!g) return null;
    if (id === g.id) return { id: id, from: "웹 발제문 목차", date: "", title: g.name, url: g.home, core: sentences(g.lede), logos: [g.logo], file: g.name };
    const r = g.rounds.find(function (x) { return idOf(g, x) === id; });
    return r && { id: id, from: g.name, date: r.date || "", title: r.title, url: url(g, r), core: r.core || [], strokes: r.strokes, logos: [g.logo], file: g.name + "_" + r.title };
  }

  function open(id, from) {
    const it = find(id);
    if (!it || show.open) return false;
    now = it; opener = from || null;
    it.qr = window.HubQR.encode(it.url);
    $(".show-from").textContent = [it.from].concat(it.date || []).join(", ");
    $(".show-title").replaceChildren.apply($(".show-title"), phrases(it.title));
    $(".show-text").classList.toggle("long", it.title.length > 12);
    $(".show-core").replaceChildren.apply($(".show-core"), it.core.map(function (l) { return el("span", { text: l }); }));
    $(".show-obj").replaceChildren.apply($(".show-obj"), it.strokes
      ? [D.svg(it.strokes, { draw: !calm.matches, delay: 0.2, step: 0.16, dur: 0.7 })]
      : it.logos.map(function (l) { return el("i", { class: "logo", vars: { logo: "url(" + new URL(l, location.href).href + ")" } }); }));
    const a = $(".paper-url");
    a.href = it.url;                                            // 주소는 첫 / 앞에서만 줄이 바뀐다
    a.replaceChildren.apply(a, bare(it.url).split(/(?=\/)(.*)/).filter(Boolean).map(function (s) { return el("span", { text: s }); }));
    say.textContent = "";

    img.alt = it.title + "(으)로 가는 QR 코드";
    img.src = window.HubQR.canvas(it.qr, { px: 1000, quiet: 2, ink: D.color("ink"), paper: D.color("wall") }).toDataURL("image/png");

    show.classList.remove("closing");
    show.showModal();
    root.classList.add("is-show");
    show.scrollTop = 0;
    ink(it);
    stayAwake(true);
    return true;
  }

  // 점이 가운데에서부터 잉크처럼 번져 QR이 된다. 끝나면 저장할 수 있는 이미지로 바뀐다
  function ink(it) {
    const box = $(".paper-qr"), mine = ++job, tone = D.color("ink");
    box.querySelectorAll("canvas").forEach(function (c) { c.remove(); });
    img.style.opacity = "";
    if (calm.matches) return;
    const cv = document.createElement("canvas"), n = it.qr.size, mid = (n - 1) / 2, t0 = performance.now() + 420;
    cv.setAttribute("aria-hidden", "true");
    img.style.opacity = "0";
    box.append(cv);
    const seed = function (x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const end = function () { if (mine === job) { job++; img.style.opacity = ""; cv.remove(); } };
    setTimeout(end, 1900);                                      // 화면 갱신이 느린 기기에서도 QR은 제때 보인다
    (function frame(t) {
      if (mine !== job) return;
      const k = Math.max(0, t - t0) / 760;
      window.HubQR.canvas(it.qr, { canvas: cv, px: 520, quiet: 2, ink: tone,
        reveal: function (x, y) { return Math.max(0, Math.min(1, (k - (Math.hypot(x - mid, y - mid) / (mid * 1.42)) * 0.62 - seed(x, y) * 0.14) / 0.24)); } });
      if (k < 1) requestAnimationFrame(frame); else end();
    })(performance.now());
  }

  // QR을 띄운 동안은 화면이 꺼지지 않는다
  function stayAwake(on) {
    if (!on) { if (awake) awake.release().catch(function () {}); awake = null; return; }
    if (navigator.wakeLock && document.visibilityState === "visible") navigator.wakeLock.request("screen").then(function (w) { if (show.open) awake = w; else w.release(); }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () { if (show.open && document.visibilityState === "visible") stayAwake(true); });

  const base = function () { return location.pathname + location.hash; };
  function ask(id, from) {                                      // 띄우고 방문 기록을 남긴다 → 휴대폰 뒤로가기 = 닫기
    if (!open(id, from)) return;
    history.pushState({ qr: id }, "", "?qr=" + id + location.hash);
    pushed = true;
  }
  function dismiss() {
    if (!show.open || show.classList.contains("closing")) return;
    if (pushed) { history.back(); return; }                     // popstate에서 닫힌다
    history.replaceState(null, "", base());
    shut();
  }
  function shut() {
    if (!show.open) return;
    job++; pushed = false; stayAwake(false);
    const done = function () { show.classList.remove("closing"); show.close(); root.classList.remove("is-show"); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); };
    if (calm.matches) { done(); return; }
    show.classList.add("closing");
    setTimeout(done, 240);
  }
  addEventListener("popstate", function () {
    const id = new URLSearchParams(location.search).get("qr");
    if (id && !show.open) { if (open(id)) pushed = true; } else if (!id) shut();
  });
  show.addEventListener("cancel", function (e) { e.preventDefault(); dismiss(); });
  show.addEventListener("click", function (e) { if (e.target === show) dismiss(); });
  $(".show-close").addEventListener("click", dismiss);

  /* ---------- 저장 · 복사 ---------- */
  const kakao = /KAKAOTALK/i.test(navigator.userAgent);
  const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || ""));
  let sayT = 0;
  function tell(msg) { say.textContent = msg; clearTimeout(sayT); sayT = setTimeout(function () { say.textContent = ""; }, 3200); }
  const clean = function (s) { return s.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, ""); };   // 파일 이름: 글자와 숫자만

  function save(cv, name) {
    return new Promise(function (ok) { cv.toBlob(ok, "image/png"); }).then(function (b) {
      const f = new File([b], clean(name) + ".png", { type: "image/png" });
      if (phone && navigator.canShare && navigator.canShare({ files: [f] })) {
        return navigator.share({ files: [f] }).catch(function (e) { if (e.name !== "AbortError") download(f); });
      }
      download(f);
    });
  }
  function download(f) {
    const u = URL.createObjectURL(f), a = el("a", { href: u, download: f.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    tell("이미지를 저장했어요");
  }
  function copy(text) {
    const old = function () {
      const t = el("textarea", { readonly: "" });
      t.value = text; show.append(t); t.select();
      const ok = document.execCommand("copy"); t.remove();
      return ok ? Promise.resolve() : Promise.reject();
    };
    return (navigator.clipboard ? navigator.clipboard.writeText(text).catch(old) : old())
      .then(function () { tell("링크를 복사했어요"); }, function () { tell("복사가 막혀 있어요. 주소를 길게 눌러 복사해 주세요"); });
  }
  $(".show-actions").addEventListener("click", function (e) {
    const b = e.target.closest("button");
    if (!b || !now) return;
    if (b.dataset.do === "copy") { copy(now.url); return; }
    if (kakao) {                                                // 카카오톡 안에서는 파일 저장이 막혀 기본 브라우저로 넘긴다
      location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(location.href);
      return;
    }
    if (b.dataset.do === "qr") save(window.HubQR.canvas(now.qr, { px: 1200, quiet: 4, ink: "#000000", paper: "#ffffff" }), now.file + "_QR");
    else window.HubCard.make({ from: now.from, date: now.date, title: now.title, url: bare(now.url), logos: now.logos, strokes: now.strokes }, now.qr).then(function (cv) { return save(cv, now.file + "_QR카드"); });
  });

  /* ============================================================
     4. 이어 붙이기
     ============================================================ */
  document.addEventListener("click", function (e) {
    const q = e.target.closest("[data-qr]");
    if (q) { ask(q.dataset.qr, q); return; }
    const tab = e.target.closest(".tabs a");
    if (tab) { e.preventDefault(); toPanel(Array.prototype.indexOf.call(tabs.children, tab), true); return; }
    const go = e.target.closest(".go, .feature-go, .art");
    if (go) window.HubLeave(e, (go.closest(".row") || go).round, go.href);
  });
  // 회차에 마우스를 올리거나 초점이 가면 크게 걸린 것이 그 회차로 바뀐다
  let hoverT = 0;
  const peek = function (e) {
    const li = e.target.closest && e.target.closest(".row");
    if (!li || !wide.matches) return;
    clearTimeout(hoverT);
    hoverT = setTimeout(function () { show1(G.find(function (g) { return g.el.contains(li); }), li.round, true); }, 90);
  };
  fold.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") peek(e); });
  fold.addEventListener("focusin", peek);

  window.HubSync.recall(G);
  draw();
  const best = nearest(), fresh = !store.get("triple-seen");    // 그림이 그려지는 장면은 한 번 열 때 한 번만
  store.set("triple-seen", "1", true);
  if (best) show1(best.g, best.r, fresh);
  at = first();
  layout();
  settle(wide.matches ? at : Math.round(fold.scrollLeft / (fold.clientWidth || 1)));

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { flow(); fit(); });
  addEventListener("hashchange", function () { const i = G.findIndex(function (g) { return "#" + g.id === location.hash; }); if (i >= 0) toPanel(i, true); });
  let raf = 0, still = 0;
  fold.addEventListener("scroll", function () {
    if (wide.matches) return;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(turn);
    fold.style.height = "";                                     // 넘기는 동안에는 긴 쪽이 잘리지 않게 두고, 멈추면 맞춘다
    clearTimeout(still); still = setTimeout(fit, 160);
  }, { passive: true });
  wide.addEventListener("change", layout);
  let lastW = innerWidth;
  addEventListener("resize", function () { if (innerWidth !== lastW) { lastW = innerWidth; layout(); } else fit(); });
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); leaves().forEach(function (l) { ro.observe(l); }); }

  const asked = new URLSearchParams(location.search).get("qr");
  const waiting = !!asked && !open(asked);                      // 아직 모르는 회차면 목차를 읽은 뒤 다시 찾는다

  // 첫 화면이 다 뜬 뒤 목차를 읽어 새 회차를 더한다
  const later = window.requestIdleCallback || function (f) { setTimeout(f, 600); };
  later(function () {
    window.HubSync.run(G, function (g) {
      fill(g); hang(g);
      const b = nearest();
      if (b) show1(b.g, b.r, false);
      flow(); fit();
    }).then(function () {
      if (waiting && !show.open && !open(asked)) history.replaceState(null, "", base());
    });
  });
})();
