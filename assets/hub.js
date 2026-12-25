/* ============================================================
   웹 발제문 메인: 세 모임의 발제문을 한 전시실에
   - 회차 카드 하나(card)를 어디서나 쓴다: 제목, 날짜, 핵심 질문, 「발제문 열기」와 QR, 작은 그림.
   - 넓은 화면: 위에는 다가오는 회차의 카드, 아래에는 세 모임의 목록. 회차에 마우스를 올리면 위가 그 회차로 바뀌고, 벗어나면 돌아온다.
   - 휴대폰:    한 모임씩 넘긴다. 모임마다 카드 한 장과 목록, 그 아래에 모임 첫 화면과 목차 QR.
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
  const ahead = function (r) { const n = daysTo(r.date); return n != null && n >= 0; };
  function next(g) {                                            // 오늘부터 가장 가까운 모임, 없으면 가장 최근에 지난 모임
    return g.rounds.filter(ahead).sort(function (a, b) { return daysTo(a.date) - daysTo(b.date); })[0] || g.rounds[0];
  }
  function dayName(date) {                                      // "2026.12.26" → "토"
    const m = /^(\d{4})\.(\d{1,2})\.(\d{1,2})$/.exec(date || "");
    return m ? "일월화수목금토"[new Date(Date.UTC(m[1], m[2] - 1, m[3])).getUTCDay()] : "";
  }
  // "내일 12.26 토" · "01.24 일" · "12.06" · "10월". 열 달이 넘게 떨어진 날에만 해를 적는다
  function dateOf(r) {
    const p = (r.date || "").split("."), n = daysTo(r.date);
    if (p.length < 2) return r.date || "";
    const now = new Date(), far = Math.abs(n == null ? ((now.getFullYear() - p[0]) * 12 + now.getMonth() + 1 - p[1]) * 30 : n) > 300;
    if (p.length === 2) return far ? r.date : Number(p[1]) + "월";
    return [soon(r), far ? r.date : p[1] + "." + p[2], n >= 0 ? dayName(r.date) : ""].filter(Boolean).join(" ");
  }
  // 카드에서: "내일 12.26 토" · "다음 모임 01.24 일" · "지난 모임 12.12"
  function stateOf(r) {
    const n = daysTo(r.date);
    return (n == null || soon(r) ? "" : n < 0 ? "지난 모임 " : "다음 모임 ") + dateOf(r);
  }
  function qrBtn(id, label, word) {
    return el("button", { class: "qr-btn", type: "button", "data-qr": id, "aria-label": label }, [word && word + " ", el("span", { class: "qr", text: "QR" })]);
  }
  const qrName = function (g, r) { return g.name + " 「" + r.title + "」 QR 코드 띄우기"; };
  // 제목은 쉼표에서 먼저 줄이 바뀐다
  function phrases(s) { return s.split(/(?:, )/).map(function (p, i, all) { return el("span", { class: "ph", text: i < all.length - 1 ? p + ", " : p }); }); }
  function put(n, kids) { n.replaceChildren.apply(n, kids); return n; }

  const MANY = 6;                                               // 모임마다 먼저 보이는 회차 수
  function row(g, r, i) {
    const li = el("li", { class: "row" + (ahead(r) ? " is-soon" : "") + (r.review ? " has-review" : ""), hidden: i >= MANY && !g.all ? "" : null }, [
      el("a", { class: "go", href: url(g, r) }, [
        el("span", { class: "t", text: r.title }),
        el("span", { class: "d", text: dateOf(r) })
      ]),
      r.review && el("a", { class: "review", href: r.review, target: "_blank", rel: "noopener", "aria-label": "「" + r.title + "」 활동 후기 (새 창)", text: "활동 후기 (새 창)" }),
      qrBtn(idOf(g, r), qrName(g, r))
    ]);
    li.round = r;
    return li;
  }
  function fill(g) {
    const ul = $(".list", g.el), rest = g.rounds.length - MANY;
    put(ul, g.rounds.map(function (r, i) { return row(g, r, i); }));
    if (rest > 0 && !g.all) ul.append(el("li", { class: "more" }, [el("button", { type: "button", text: "지난 발제문 " + rest + "개 더 보기" })]));
  }

  // 회차 카드. 휴대폰은 모임마다 한 장, 넓은 화면은 위쪽에 한 장
  function card(at) {
    return el("div", at, [
      el("div", { class: "card-text" }, [
        el("h2", { class: "card-t" }, [el("a", { class: "card-go" })]),
        el("p", { class: "card-d" }),
        el("p", { class: "card-q" }),
        el("p", { class: "card-act" }, [el("span", { class: "open", "aria-hidden": "true", text: "발제문 열기" }), qrBtn("", "")])
      ]),
      el("div", { class: "card-obj", "aria-hidden": "true" })
    ]);
  }
  function hang(n, g, r, o) {
    const a = $(".card-go", n), q = $(".qr-btn", n);
    n.round = r; a.href = url(g, r);
    put(a, phrases(r.title));
    $(".card-t", n).classList.toggle("long", r.title.length > 14);
    put($(".card-d", n), [
      el("span", { class: ahead(r) ? "near" : "", text: (o.club ? [g.name] : []).concat(stateOf(r) || []).join(", ") }),
      o.last && !ahead(r) && el("span", { class: "none", text: " 다음 발제문은 아직 올라오지 않았어요." })
    ].filter(Boolean));
    put($(".card-q", n), (r.core || []).map(function (l) { return el("span", { text: l + " " }); }));
    put($(".card-obj", n), r.strokes ? [D.svg(r.strokes, { draw: o.draw && !calm.matches, step: 0.12, dur: 0.7 })] : []);
    q.dataset.qr = idOf(g, r); q.setAttribute("aria-label", qrName(g, r));
    flow($(".card-q", n));
  }
  // 핵심 질문은 표지에 적힌 줄대로. 폭이 좁아 한 줄이라도 넘치면 이어서 흐르게 한다
  function flow(q) {
    q.classList.remove("flow");
    const one = parseFloat(getComputedStyle(q).lineHeight) * 1.5;
    q.classList.toggle("flow", Array.from(q.children).some(function (s) { return s.offsetHeight > one; }));
  }
  const reflow = function () { document.querySelectorAll(".card-q").forEach(flow); };

  function panel(g) {
    g.card = card({ class: "card" });
    g.head = el("div", { class: "head" }, [
      el("i", { class: "logo", "aria-hidden": "true", vars: { logo: "url(" + new URL(g.logo, location.href).href + ")" } }),
      el("h2", { id: g.id + "-name", text: g.name }),
      el("p", { class: "head-act" }, [
        el("a", { class: "link", href: g.home, "aria-label": g.name + " 첫 화면", text: "첫 화면" }),
        qrBtn(g.id, g.name + " 목차 QR 코드 띄우기", "목차")
      ])
    ]);
    g.leaf = el("div", { class: "leaf" }, [g.card, el("ul", { class: "list" })]);
    g.el = el("section", { class: "panel", "aria-labelledby": g.id + "-name" }, [g.leaf]);
    fill(g);
    return g.el;
  }

  // 넓은 화면의 위쪽: 세 모임을 통틀어 가장 가까운 회차부터
  const feature = $(".feature");
  feature.append(card({ class: "card" }));
  const top1 = feature.firstChild;
  function show1(g, r, o) {
    if (top1.round === r && !(o && o.again)) return;
    const b = nearest(), draws = !!(o && o.draw) && !r.drawn;    // 그림은 회차마다 한 번만 그려진다
    r.drawn = r.drawn || draws;
    feature.hidden = false;
    hang(top1, g, r, { club: true, draw: draws, last: !!b && b.r === r });
  }
  function nearest() {
    const all = G.map(function (g) { return { g: g, r: next(g) }; }).filter(function (x) { return x.r; });
    const away = function (x) { const n = daysTo(x.r.date); return n == null ? 1e6 : n >= 0 ? n : 1e3 - n; };   // 다가오는 날이 먼저, 그다음 최근에 지난 날
    return all.sort(function (a, b) { return away(a) - away(b); })[0];
  }

  // 위쪽 높이를 가장 긴 회차에 맞춰 둔다. 회차가 바뀌어도 아래 목록이 움직이지 않는다
  function brace() {
    feature.style.minHeight = "";
    if (!wide.matches || feature.hidden) return;
    const ghost = feature.cloneNode(false), c = card({ class: "card" });
    ghost.append(c); ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;top:0;left:0;width:" + feature.offsetWidth + "px";
    feature.after(ghost);
    let most = 0;
    G.forEach(function (g) { g.rounds.forEach(function (r) { hang(c, g, r, { club: true }); most = Math.max(most, ghost.offsetHeight); }); });
    ghost.remove();
    feature.style.minHeight = most + "px";
  }

  function draw() {
    put(fold, G.map(panel));
    put(tabs, G.map(function (g) { return el("a", { href: "#" + g.id, text: g.tab }); }).concat(el("i", { "aria-hidden": "true" })));
    G.forEach(function (g) { hang(g.card, g, next(g), { last: true }); });
  }
  // 모임 이름 줄: 넓은 화면은 목록 위, 휴대폰은 목록 아래. 글자를 크게 키운 기기는 탭을 줄바꿈한다
  function place() {
    G.forEach(function (g) { if (wide.matches) g.leaf.prepend(g.head); else g.leaf.append(g.head); });
    root.classList.toggle("is-big", parseFloat(getComputedStyle(root).fontSize) > 21);
  }

  /* ============================================================
     2. 폭 넘기기 (휴대폰)
     ============================================================ */
  let at = -1;
  const spot = function () { return Math.max(0, Math.min(G.length - 1, fold.scrollLeft / (fold.clientWidth || 1))); };

  function turn() {
    if (wide.matches) return;
    const p = spot();
    root.style.setProperty("--at", p.toFixed(4));
    if (Math.round(p) !== at) settle(Math.round(p), true);
  }
  function settle(i, moved) {
    const g = G[i], once = "triple-seen-" + g.id;
    at = i;
    G.forEach(function (_, k) {
      const a = tabs.children[k];
      if (k === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    if (!wide.matches && !store.get(once)) { store.set(once, "1", true); hang(g.card, g, next(g), { last: true, draw: true }); }
    store.set("triple-at", g.id); store.set("triple-now", g.id, true);
    if (moved && !show.open) history.replaceState(history.state, "", location.pathname + location.search + "#" + g.id);   // 새로 열거나 주소를 보내도 이 모임
  }
  function fit() {                                              // 높이는 보고 있는 모임에 맞춘다. 넘기는 동안에는 두 모임 사이로 이어진다
    if (wide.matches || at < 0) { fold.style.height = ""; return; }
    const p = spot(), i = Math.floor(p), a = G[i].leaf.offsetHeight, b = G[Math.min(G.length - 1, i + 1)].leaf.offsetHeight;
    fold.style.height = Math.round(a + (b - a) * (p - i)) + "px";
  }
  function toPanel(i, smooth) {
    if (wide.matches) return;
    fold.scrollTo({ left: i * fold.clientWidth, behavior: smooth && !calm.matches ? "smooth" : "auto" });
    const top = $(".mast").offsetHeight; // 탭이 붙어 있는 동안 tabs.offsetTop은 스크롤만큼 늘어나 쓸 수 없다
    if (scrollY > top) scrollTo({ top: top, behavior: smooth && !calm.matches ? "smooth" : "auto" });
  }
  function layout() {
    place(); reflow(); brace();
    if (wide.matches) { fit(); return; }
    toPanel(Math.max(0, at), false);
    turn(); fit();
  }
  // 처음 보여 줄 모임: 주소의 #모임 → (발제문에서 돌아왔으면) 방금 보던 곳 → 다가오는 모임이 있는 곳 → 지난번에 보던 곳 → 가장 최근에 모인 곳
  function first() {
    const find = function (id) { return G.findIndex(function (g) { return g.id === id; }); };
    const near = nearest();
    return [find(location.hash.slice(1)), find(store.get("triple-now")), near && ahead(near.r) ? G.indexOf(near.g) : -1, find(store.get("triple-at")), near ? G.indexOf(near.g) : 0]
      .find(function (i) { return i >= 0; });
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
    return r && { id: id, from: g.name, date: [r.date, dayName(r.date)].filter(Boolean).join(" "), title: r.title, url: url(g, r), core: r.core || [], strokes: r.strokes, logos: [g.logo], file: g.name + "_" + r.title };
  }

  function open(id, from) {
    const it = find(id);
    if (!it || show.open) return false;
    now = it; opener = from || null;
    it.qr = window.HubQR.encode(it.url);
    put($(".show-from"), [it.from].concat(it.date || []).map(function (t) { return el("span", { text: t }); }));
    put($(".show-title"), phrases(it.title));
    $(".show-text").classList.toggle("long", it.title.length > 12);
    put($(".show-core"), it.core.map(function (l) { return el("span", { text: l }); }));
    put($(".show-obj"), it.strokes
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

  // 점이 가운데에서부터 잉크처럼 번져 QR이 된다. 한 번 열 때 처음 한 번만 그러고, 다음부터는 바로 보인다
  function ink(it) {
    const box = $(".paper-qr"), mine = ++job, tone = D.color("ink");
    box.querySelectorAll("canvas").forEach(function (c) { c.remove(); });
    img.style.opacity = "";
    if (calm.matches || store.get("triple-inked")) return;
    store.set("triple-inked", "1", true);
    const cv = document.createElement("canvas"), n = it.qr.size, mid = (n - 1) / 2, t0 = performance.now() + 240;
    cv.setAttribute("aria-hidden", "true");
    img.style.opacity = "0";
    box.append(cv);
    const seed = function (x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const end = function () { if (mine === job) { job++; img.style.opacity = ""; cv.remove(); } };
    setTimeout(end, 1500);                                      // 화면 갱신이 느린 기기에서도 QR은 제때 보인다
    (function frame(t) {
      if (mine !== job) return;
      const k = Math.max(0, t - t0) / 620;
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
  function tell(msg, ms) { say.textContent = msg; clearTimeout(sayT); sayT = setTimeout(function () { say.textContent = ""; }, ms || 3200); }
  const clean = function (s) { return s.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, ""); };   // 파일 이름: 글자와 숫자만

  function save(cv, name) {
    return new Promise(function (ok) { cv.toBlob(ok, "image/png"); }).then(function (b) {
      if (!b) throw new Error("이미지를 만들지 못함");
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
      .then(function () { tell("링크를 복사했어요"); }, function () { tell("복사하지 못했어요. 주소를 길게 눌러 주세요", 6000); });
  }
  $(".show-actions").addEventListener("click", function (e) {
    const b = e.target.closest("button");
    if (!b || !now) return;
    if (b.dataset.do === "copy") { copy(now.url); return; }
    if (kakao) {                                                // 카카오톡 안에서는 파일 저장이 막혀 있다. 알린 뒤 기본 브라우저로 넘긴다
      tell("저장할 수 있게 다른 브라우저로 열게요", 6000);
      const there = location.origin + location.pathname + "?qr=" + now.id + "&save=1";
      setTimeout(function () { location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(there); }, 1400);
      return;
    }
    const it = now;
    (b.dataset.do === "qr"
      ? save(window.HubQR.canvas(it.qr, { px: 1200, quiet: 4, ink: "#000000", paper: "#ffffff" }), it.file + "_QR")
      : window.HubCard.make({ from: it.from, date: it.date, title: it.title, url: bare(it.url), logos: it.logos, strokes: it.strokes }, it.qr).then(function (cv) { return save(cv, it.file + "_QR카드"); })
    ).catch(function () { tell("저장하지 못했어요. 한 번 더 눌러 주세요", 6000); });
  });

  /* ============================================================
     4. 이어 붙이기
     ============================================================ */
  document.addEventListener("click", function (e) {
    const q = e.target.closest("[data-qr]");
    if (q) { ask(q.dataset.qr, q); return; }
    const tab = e.target.closest(".tabs a");
    if (tab) { e.preventDefault(); toPanel(Array.prototype.indexOf.call(tabs.children, tab), true); return; }
    const more = e.target.closest(".more button");
    if (more) {                                                 // 숨겨 둔 지난 회차를 편다
      const g = G.find(function (x) { return x.el.contains(more); });
      g.all = true; fill(g); fit();
      $(".row:nth-child(" + (MANY + 1) + ") .go", g.el).focus({ preventScroll: true });
      return;
    }
    const go = e.target.closest(".go, .card-go");
    if (go) window.HubLeave(e, go.closest(".row, .card").round, go.href);
  });
  // 회차에 마우스를 올리거나 초점이 가면 위쪽 카드가 그 회차로 바뀐다.
  // 카드를 누르러 위로 올라가는 길에 다른 줄을 스치면 바뀌지 않게, 올라가는 동안은 조금 더 기다린다
  let hoverT = 0, restT = 0, lastY = 0;
  const peek = function (e) {
    const li = e.target.closest && e.target.closest(".row");
    const up = e.type === "pointerover" && e.clientY < lastY;
    lastY = e.clientY || 0;
    clearTimeout(restT);
    if (!li || !wide.matches) return;
    clearTimeout(hoverT);
    hoverT = setTimeout(function () { show1(G.find(function (g) { return g.el.contains(li); }), li.round, { draw: true }); }, up ? 220 : 90);
  };
  // 목록과 카드를 모두 벗어나면 다가오는 회차로 돌아온다
  const rest = function () {
    clearTimeout(hoverT); clearTimeout(restT);
    restT = setTimeout(function () {
      const f = document.activeElement, b = nearest();
      if (!b || !wide.matches || show.open || [fold, feature].some(function (n) { return n.matches(":hover") || (n.contains(f) && f.matches(":focus-visible")); })) return;
      show1(b.g, b.r);
    }, 400);
  };
  fold.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") peek(e); });
  fold.addEventListener("focusin", peek);
  feature.addEventListener("pointerenter", function () { clearTimeout(hoverT); clearTimeout(restT); });
  [fold, feature].forEach(function (n) { n.addEventListener("pointerleave", rest); n.addEventListener("focusout", rest); });

  window.HubSync.recall(G);
  draw();
  const best = nearest(), fresh = !store.get("triple-seen");    // 그림이 그려지는 장면은 한 번 열 때 한 번만
  store.set("triple-seen", "1", true);
  if (best) show1(best.g, best.r, { draw: fresh });
  at = first();
  layout();
  settle(wide.matches ? at : Math.round(fold.scrollLeft / (fold.clientWidth || 1)));

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { reflow(); brace(); fit(); });
  addEventListener("hashchange", function () { const i = G.findIndex(function (g) { return "#" + g.id === location.hash; }); if (i >= 0) toPanel(i, true); });
  let raf = 0;
  fold.addEventListener("scroll", function () {
    if (wide.matches) return;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { turn(); fit(); });
  }, { passive: true });
  wide.addEventListener("change", layout);
  let lastW = innerWidth;
  addEventListener("resize", function () { if (innerWidth !== lastW) { lastW = innerWidth; layout(); } else fit(); });
  if (window.ResizeObserver) { const ro = new ResizeObserver(fit); G.forEach(function (g) { ro.observe(g.leaf); }); }

  const query = new URLSearchParams(location.search), asked = query.get("qr");
  // 주소로 바로 연 QR 화면. 카카오톡에서 저장하러 넘어온 길이면 무엇을 할지 알린다
  function arrive() {
    if (!open(asked)) return false;
    if (query.get("save")) {
      history.replaceState(null, "", "?qr=" + asked + location.hash);
      tell("이제 저장할 수 있어요. 단추를 한 번 더 눌러 주세요", 9000);
    }
    return true;
  }
  const waiting = !!asked && !arrive();                         // 아직 모르는 회차면 목차를 읽은 뒤 다시 찾는다

  // 첫 화면이 다 뜬 뒤 목차를 읽어 새 회차를 더한다
  const later = window.requestIdleCallback || function (f) { setTimeout(f, 600); };
  later(function () {
    window.HubSync.run(G, function (g) {
      fill(g); hang(g.card, g, next(g), { last: true });
      const b = nearest();
      if (b) show1(b.g, b.r, { again: true });
      brace(); fit();
    }).then(function () {
      if (!waiting || show.open || arrive()) return;
      history.replaceState(null, "", base());
      const line = $(".mast-line");
      line.classList.add("lost"); line.textContent = "찾는 QR이 이 목차에 없어요. 목록에서 골라 주세요.";
    });
  });
})();
