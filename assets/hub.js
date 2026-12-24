/* ============================================================
   웹 발제문 메인 — 세 모임의 목차를 세 폭으로 접은 한 장
   - 넓은 화면: 세 폭이 나란히. 처음 열면 양옆 폭이 펼쳐진다.
   - 휴대폰:    한 폭씩 넘긴다. 접힌 자국을 따라 넘어가며 종이색이 바뀐다.
   - 링크를 누르면 그 회차의 점이 표지색으로 번지며 넘어간다.
   - 모든 링크에 QR 화면. 주소 끝에 ?qr=모임/회차 가 붙어, 그 주소를 열면 QR이 바로 뜬다.
   ============================================================ */
(function () {
  "use strict";
  const G = window.HUB_GROUPS, SELF = window.HUB_SELF, D = window.HubDraw;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 960px)");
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
    return el("button", { class: "qr-btn", type: "button", "data-qr": id, "aria-label": label }, [el("span", { text: "QR" })]);
  }
  function row(g, r, i) {
    const s = soon(r);
    const li = el("li", { class: "row", vars: { a: r.a || g.theme.a, b: r.b || g.theme.b, i: i } }, [
      el("a", { class: "go", href: url(g, r) }, [
        el("i", { class: "dot", "aria-hidden": "true" }),
        el("span", { class: "txt" }, [
          el("span", { class: "t", text: r.title }),
          el("span", { class: "d" }, s ? [el("b", { text: s }), " " + r.date.slice(5)] : [r.date || ""])
        ])
      ]),
      qrBtn(idOf(g, r), "「" + r.title + "」 QR 코드 띄우기")
    ]);
    li.round = r;
    return li;
  }
  function panel(g, gi) {
    const t = g.theme;
    const sec = el("section", { class: "panel", "aria-labelledby": g.id + "-name", vars: { paper: t.paper, ink: t.ink, soft: t.soft, line: t.line, accent: t.accent, g: gi } }, [
      el("div", { class: "leaf" }, [
        el("a", { class: "home", href: g.home, tabindex: "-1", "aria-hidden": "true" }, [el("i", { class: "logo", vars: { logo: "url(" + new URL(g.logo, location.href).href + ")" } })]),
        el("div", { class: "name" }, [
          el("h2", { id: g.id + "-name" }, [el("a", { href: g.home, text: g.name })]),
          qrBtn(g.id, g.name + " 목차 QR 코드 띄우기")
        ]),
        el("p", { class: "lede" }, sentences(g.lede).map(function (s) { return el("span", { text: s }); })),
        el("ul", { class: "list" }, g.rounds.map(function (r, i) { return row(g, r, i); })),
        el("div", { class: "stage", "aria-hidden": "true" }, [el("p", { class: "stage-q" }), el("div", { class: "stage-obj" })])
      ])
    ]);
    g.el = sec;
    return sec;
  }

  // 목록 아래 그림 자리: 고른 회차의 여섯 획과 핵심 질문
  function stage(g, r, draw) {
    if (!r || g.on === r) return;
    g.on = r;
    const obj = $(".stage-obj", g.el), q = $(".stage-q", g.el), has = !!r.strokes;
    const paper = g.theme.paper;
    obj.replaceChildren();
    obj.style.setProperty("--pen", D.toward(r.a || g.theme.a, "#000000", paper, 4.5));
    obj.style.setProperty("--last", D.toward(r.last || r.b || g.theme.b, r.a || g.theme.a, paper, 2.6));
    if (has) obj.append(D.svg(r.strokes, { draw: draw && !calm.matches, delay: draw === "late" ? 0.95 : 0, step: 0.13, dur: 0.75 }));
    q.replaceChildren.apply(q, (r.core || []).map(function (l) { return el("span", { text: l + " " }); }));
    flow(g);
    if (draw === true && !calm.matches) q.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.7,.2,1)" });
  }

  // 핵심 질문은 표지에 적힌 줄대로. 폭이 좁아 한 줄이라도 넘치면 이어서 흐르게 한다
  function flow(g) {
    const q = $(".stage-q", g.el);
    q.classList.remove("flow");
    const one = parseFloat(getComputedStyle(q).lineHeight) * 1.5;
    q.classList.toggle("flow", Array.from(q.children).some(function (s) { return s.offsetHeight > one; }));
  }

  function draw() {
    fold.replaceChildren.apply(fold, G.map(panel));
    tabs.replaceChildren.apply(tabs, G.map(function (g) { return el("a", { href: "#" + g.id, text: g.tab }); }).concat(el("i", { "aria-hidden": "true" })));
  }

  /* ============================================================
     2. 폭 넘기기 (휴대폰)
     ============================================================ */
  let at = -1;
  const themeMeta = $('meta[name="theme-color"]');
  const leaves = function () { return G.map(function (g) { return $(".leaf", g.el); }); };

  function turn() {
    if (wide.matches) return;
    const w = fold.clientWidth || 1, p = Math.max(0, Math.min(G.length - 1, fold.scrollLeft / w));
    const i = Math.min(G.length - 2, Math.floor(p)), f = p - i;
    const blend = function (k) { return D.mix(G[i].theme[k], G[i + 1].theme[k], f); };
    root.style.setProperty("--sky", blend("paper"));
    root.style.setProperty("--ink", blend("ink"));
    root.style.setProperty("--soft", blend("soft"));
    root.style.setProperty("--line", blend("line"));
    root.style.setProperty("--accent", blend("accent"));
    root.style.setProperty("--at", p.toFixed(4));
    themeMeta.content = blend("paper");
    leaves().forEach(function (leaf, k) {
      const d = p - k, turning = Math.abs(d) > 0.002 && Math.abs(d) < 1 && !calm.matches;
      leaf.style.transformOrigin = d > 0 ? "100% 50%" : "0% 50%";
      leaf.style.transform = turning ? "perspective(1500px) rotateY(" + (d * 30).toFixed(2) + "deg)" : "";
      leaf.style.setProperty("--shade", turning ? Math.sin(Math.abs(d) * Math.PI).toFixed(3) : 0);
      leaf.classList.toggle("from-left", d > 0);
    });
    if (Math.round(p) !== at) settle(Math.round(p));
  }
  function settle(i) {
    at = i;
    G.forEach(function (g, k) {
      const a = tabs.children[k];
      if (k === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    store.set("triple-at", G[i].id); store.set("triple-now", G[i].id, true);
    fit();
  }
  function fit() {                                              // 높이는 지금 보는 폭에 맞춘다
    fold.style.height = wide.matches || at < 0 ? "" : leaves()[at].offsetHeight + "px";
  }
  function toPanel(i, smooth) {
    if (wide.matches) return;
    fold.scrollTo({ left: i * fold.clientWidth, behavior: smooth && !calm.matches ? "smooth" : "auto" });
    const top = $(".mast").offsetHeight;                        // 탭이 붙어 있는 동안 tabs.offsetTop은 스크롤만큼 늘어나 쓸 수 없다
    if (scrollY > top) scrollTo({ top: top, behavior: smooth && !calm.matches ? "smooth" : "auto" });
  }
  function layout() {
    G.forEach(flow);
    if (wide.matches) {
      ["--sky", "--ink", "--soft", "--line", "--accent"].forEach(function (k) { root.style.removeProperty(k); });
      leaves().forEach(function (l) { l.style.transform = ""; l.style.setProperty("--shade", 0); });
      themeMeta.content = G[0].theme.paper;
      fit();
    } else {
      toPanel(Math.max(0, at), false);
      turn(); fit();
    }
  }
  // 처음 보여 줄 폭: 주소의 #모임 → (발제문에서 돌아왔으면) 방금 보던 곳 → 2주 안에 모임이 있는 곳 → 지난번에 보던 곳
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
     3. 넘어가기 — 점이 표지색으로 번진다
     ============================================================ */
  function flood(li, href) {
    const g = G.find(function (x) { return x.el.contains(li); }), r = li.round;
    const b = $(".dot", li).getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = D.tones(r.a || g.theme.a, r.b || g.theme.b);
    const f = el("div", { class: "flood", "aria-hidden": "true", vars: { main: t.main, deep: t.deep, glow: t.glow, point: t.point } }, [title(el("p"), r)]);
    document.body.append(f);
    f.animate([{ clipPath: "circle(6px at " + x + "px " + y + "px)" }, { clipPath: "circle(" + far + "px at " + x + "px " + y + "px)" }],
      { duration: 520, easing: "cubic-bezier(.6,.05,.25,1)", fill: "both" });
    setTimeout(function () { location.href = href; }, 380);
    setTimeout(function () { f.remove(); }, 9000);              // 넘어가기를 멈췄을 때 화면이 덮인 채로 남지 않게
  }
  addEventListener("pageshow", function (e) { if (e.persisted) document.querySelectorAll(".flood").forEach(function (f) { f.remove(); }); });

  // 제목에서 낱말 하나만 서브색 (없으면 마지막 낱말)
  function hiOf(r) { return r.hi || r.title.trim().split(" ").pop(); }
  function title(node, r) {
    const hi = r.hi === "" ? "" : hiOf(r), i = hi ? r.title.lastIndexOf(hi) : -1;
    node.replaceChildren();
    if (i < 0) node.append(r.title);
    else node.append(r.title.slice(0, i), el("em", { text: hi }), r.title.slice(i + hi.length));
    return node;
  }

  /* ============================================================
     4. QR 화면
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
      return { id: id, eyebrow: G.map(function (g) { return g.tab; }).join(" · "), title: SELF.title, hi: "", url: location.origin + location.pathname, core: SELF.core,
        a: SELF.a, b: SELF.b, strokes: SELF.strokes, eye: G.map(function (g) { return g.theme.accent; }), logos: G.map(function (g) { return g.logo; }), file: SELF.title };   // QR의 세 눈 = 세 모임
    }
    const g = G.find(function (x) { return id === x.id || id.indexOf(x.id + "/") === 0; });
    if (!g) return null;
    if (id === g.id) return { id: id, eyebrow: "웹 발제문 목차", title: g.name, hi: "", url: g.home, core: sentences(g.lede), a: g.theme.a, b: g.theme.b, logos: [g.logo], file: g.name };
    const r = g.rounds.find(function (x) { return idOf(g, x) === id; });
    return r && { id: id, eyebrow: g.name + (r.date ? " · " + r.date : ""), title: r.title, hi: hiOf(r), url: url(g, r), core: r.core || [], a: r.a || g.theme.a, b: r.b || g.theme.b, last: r.last,
      strokes: r.strokes, logos: [g.logo], file: g.name + "_" + r.title };
  }

  function open(id, from) {
    const it = find(id);
    if (!it || show.open) return false;
    now = it; opener = from || null;
    it.tone = D.tones(it.a, it.b, it.last);
    it.eye = it.eye || it.tone.eye;
    it.qr = window.HubQR.encode(it.url);
    Object.keys(it.tone).forEach(function (k) { show.style.setProperty("--" + k, it.tone[k]); });

    $(".show-eyebrow").replaceChildren.apply($(".show-eyebrow"), it.eyebrow.split(/( · )/).map(function (s) { return el("span", { class: s === " · " ? "sep" : null, text: s }); }));
    title($(".show-title"), it);
    $(".show-text").classList.toggle("long", it.title.length > 12);
    $(".show-core").replaceChildren.apply($(".show-core"), it.core.map(function (l) { return el("span", { text: l }); }));
    $(".show-obj").replaceChildren.apply($(".show-obj"), it.strokes
      ? [D.svg(it.strokes, { draw: !calm.matches, delay: 0.25, step: 0.2, dur: 0.8 })]
      : it.logos.map(function (l) { return el("i", { class: "logo", vars: { logo: "url(" + new URL(l, location.href).href + ")" } }); }));
    const a = $(".paper-url");
    a.href = it.url;                                            // 주소는 첫 / 앞에서만 줄이 바뀐다
    a.replaceChildren.apply(a, bare(it.url).split(/(?=\/)(.*)/).filter(Boolean).map(function (s) { return el("span", { text: s }); }));
    say.textContent = "";

    img.alt = it.title + "(으)로 가는 QR 코드";
    img.src = window.HubQR.canvas(it.qr, { px: 1000, quiet: 2, ink: it.tone.main, eye: it.eye, paper: "#fffcf7" }).toDataURL("image/png");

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
    const box = $(".paper-qr"), mine = ++job;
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
      window.HubQR.canvas(it.qr, { canvas: cv, px: 520, quiet: 2, ink: it.tone.main, eye: it.eye,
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
  show.addEventListener("click", function (e) { if (e.target === show || e.target.classList.contains("show-in")) dismiss(); });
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
    else window.HubCard.make({ eyebrow: now.eyebrow, title: now.title, hi: now.hi, url: bare(now.url), logos: now.logos, strokes: now.strokes, tone: now.tone, eye: now.eye }, now.qr).then(function (cv) { return save(cv, now.file + "_QR카드"); });
  });

  /* ============================================================
     5. 이어 붙이기
     ============================================================ */
  document.addEventListener("click", function (e) {
    const q = e.target.closest("[data-qr]");
    if (q) { ask(q.dataset.qr, q); return; }
    const tab = e.target.closest(".tabs a");
    if (tab) { e.preventDefault(); toPanel(Array.prototype.indexOf.call(tabs.children, tab), true); return; }
    const go = e.target.closest(".go");
    if (go && !e.defaultPrevented && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && !calm.matches) {
      e.preventDefault();
      flood(go.closest(".row"), go.href);
    }
  });
  // 회차에 마우스를 올리거나 초점이 가면 아래 그림이 그 회차로 바뀐다
  let hoverT = 0;
  const peek = function (e) {
    const li = e.target.closest && e.target.closest(".row");
    if (!li) return;
    clearTimeout(hoverT);
    hoverT = setTimeout(function () { stage(G.find(function (g) { return g.el.contains(li); }), li.round, true); }, 70);
  };
  fold.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") peek(e); });
  fold.addEventListener("focusin", peek);

  window.HubSync.recall(G);
  draw();
  const fresh = !store.get("triple-seen") && !calm.matches;   // 펼쳐지는 장면은 한 번 열 때 한 번만
  root.classList.add(fresh ? "enter" : "instant");
  store.set("triple-seen", "1", true);
  G.forEach(function (g) { stage(g, next(g), fresh && "late"); });
  at = first();
  layout();
  settle(wide.matches ? at : Math.round(fold.scrollLeft / (fold.clientWidth || 1)));

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { G.forEach(flow); fit(); });
  addEventListener("hashchange", function () { const i = G.findIndex(function (g) { return "#" + g.id === location.hash; }); if (i >= 0) toPanel(i, true); });
  let raf = 0;
  fold.addEventListener("scroll", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(turn); }, { passive: true });
  wide.addEventListener("change", layout);
  let lastW = innerWidth;
  addEventListener("resize", function () { if (innerWidth !== lastW) { lastW = innerWidth; layout(); } else fit(); });
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); leaves().forEach(function (l) { ro.observe(l); }); }

  const asked = new URLSearchParams(location.search).get("qr");
  const waiting = !!asked && !open(asked);                      // 아직 모르는 회차면 목차를 읽은 뒤 다시 찾는다

  // 첫 화면이 다 뜬 뒤 목차를 읽어 새 회차를 더한다
  const later = window.requestIdleCallback || function (f) { setTimeout(f, 600); };
  later(function () {
    window.HubSync.run(G, function (g, added) {
      const ul = $(".list", g.el);
      ul.replaceChildren.apply(ul, g.rounds.map(function (r, i) {
        const li = row(g, r, i);
        if (added.indexOf(r) >= 0) li.classList.add("added");
        return li;
      }));
      g.on = null; stage(g, next(g), true); fit();
    }).then(function () {
      if (waiting && !show.open && !open(asked)) history.replaceState(null, "", base());
    });
  });
})();
