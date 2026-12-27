/* ============================================================
   웹 발제문 메인: 손그림 미술관 첫 화면
   - 위는 필로소피 데이뉴스(strip.js), 아래는 세 모임. 모임마다 한 줄에 발제문 포스터를 나란히 건다.
   - 포스터는 손으로 그은 네 줄 안에 그 발제문의 그림과 제목을 넣어 그린다(draw.js의 poster). 새 회차도 저절로 포스터가 생긴다.
   - 모든 링크에 QR 화면. 주소 끝에 ?qr=모임/회차 가 붙어, 그 주소를 열면 QR이 바로 뜬다.
   ============================================================ */
(function () {
  "use strict";
  const G = window.HUB_GROUPS, SELF = window.HUB_SELF, D = window.HubDraw;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* 저장이 막힌 기기 */ } }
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
  function put(n, kids) { n.replaceChildren.apply(n, kids); return n; }

  /* ============================================================
     1. 세 모임의 줄
     ============================================================ */
  const halls = $(".halls");
  const url = function (g, r) { return new URL(r ? r.path : "", g.home).href; };
  const idOf = function (g, r) { return r ? g.id + "/" + r.path.replace(/\/$/, "") : g.id; };
  const sentences = function (s) { return s.match(/[^.]+\.?/g).map(function (x) { return x.trim(); }); };
  const bare = function (u) { return u.replace(/^https?:\/\//, "").replace(/\/$/, ""); };
  const logoOf = function (src) { return "url(" + new URL(src, location.href).href + ")"; };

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
  function qrBtn(id, label, word) {
    return el("button", { class: "qr-btn", type: "button", "data-qr": id, "aria-label": label }, [word && word + " ", el("span", { class: "qr", text: "QR" })]);
  }
  // 제목: 쉼표에서 먼저 줄이 바뀌고, 발제문 표지처럼 한 낱말만 강조색
  function titled(r) {
    return D.parts(r).flatMap(function (p) {
      if (p[1]) return [el("span", { class: "hue", text: p[0] })];
      return p[0].split(/(?:, )/).map(function (t, i, all) { return el("span", { class: all.length > 1 ? "ph" : null, text: i < all.length - 1 ? t + ", " : t }); });
    });
  }

  // 포스터 한 장과 그 아래 표찰(날짜, QR, 후기)
  function work(g, r) {
    const p = D.paint(r, g), a = el("a", { class: "cover" + (r.title.length > 14 ? " long" : ""), href: url(g, r) }, [D.poster(idOf(g, r), p.line, [
      el("span", { class: "cover-obj", "aria-hidden": "true" }, [r.strokes && D.svg(r.strokes)]),
      r.core && el("span", { class: "cover-q", "aria-hidden": "true" }, r.core.map(function (l) { return el("span", { text: l + " " }); })),
      el("span", { class: "cover-t" }, [el("span", {}, titled(r))])
    ])]);
    const li = el("li", { class: "work" + (ahead(r) ? " is-soon" : "") }, [
      a,
      el("div", { class: "label" }, [
        el("span", { class: "d", text: dateOf(r) }),
        r.review && el("a", { class: "review", href: r.review, target: "_blank", rel: "noopener", "aria-label": "「" + r.title + "」 활동 후기 (새 창)", text: "활동 후기" }),
        qrBtn(idOf(g, r), g.name + " 「" + r.title + "」 QR 코드 띄우기")
      ])
    ]);
    li.round = r;
    return D.dress(li, p);
  }
  // 넓은 화면에서 줄의 빈자리에 뜨는 행성 (포스터가 늘어나면 그 뒤로 가려진다)
  const SKY = {
    planet: [[62, 34, 96, 30, "yellow"], [76, 62, 210, 200, "blue"], [90, 22, 128, 110, "pink"], [97, 82, 88, 260, "green"]],
    readers: [[97.5, 40, 150, 60, "orange"]]
  };
  function hall(g) {
    g.row = el("ul", { class: "row", "aria-label": g.name + " 발제문" });
    g.move = el("p", { class: "hall-move", hidden: "" }, [
      el("button", { type: "button", "data-move": "-1", "aria-label": g.name + " 이전 발제문", text: "이전" }),
      el("button", { type: "button", "data-move": "1", "aria-label": g.name + " 다음 발제문", text: "다음" })
    ]);
    g.el = el("section", { class: "hall", id: g.id, "aria-labelledby": g.id + "-name" }, [
      SKY[g.id] && D.sky(SKY[g.id], 1440),
      el("div", { class: "hall-head" }, [
        el("i", { class: "logo", "aria-hidden": "true", vars: { logo: logoOf(g.logo) } }),
        el("h2", { id: g.id + "-name", text: g.name }),
        el("p", { class: "hall-act" }, [
          el("a", { href: g.home, "aria-label": g.name + " 첫 화면", text: "첫 화면" }),
          qrBtn(g.id, g.name + " 목차 QR 코드 띄우기", "목차"),
          g.club && el("a", { href: g.club, target: "_blank", rel: "noopener", "aria-label": g.name + " " + g.clubName + " (새 창)", text: g.clubName })
        ]),
        g.move
      ]),
      g.row
    ]);
    g.row.addEventListener("scroll", function () { ends(g); }, { passive: true });
    fill(g);
    return D.dress(g.el, D.paint(null, g));
  }
  function fill(g) { put(g.row, g.rounds.map(function (r) { return work(g, r); })); }
  // 표지가 화면보다 길게 이어질 때만 「이전 · 다음」이 보인다
  function ends(g) {
    const max = g.row.scrollWidth - g.row.clientWidth, x = g.row.scrollLeft, b = g.move.children;
    g.move.hidden = max < 8;
    b[0].disabled = x < 4; b[1].disabled = x > max - 4;
  }
  const measure = function () { G.forEach(ends); };

  // 머리글의 한 줄: 세 모임을 통틀어 가장 가까운 다음 모임. 없으면 비운다
  function soonest() {
    const a = $(".soon"), all = G.flatMap(function (g) { return g.rounds.filter(ahead).map(function (r) { return { g: g, r: r }; }); });
    const x = all.sort(function (p, q) { return daysTo(p.r.date) - daysTo(q.r.date); })[0];
    a.hidden = !x;
    if (!x) return;
    a.href = url(x.g, x.r); a.round = x.r; a.group = x.g;
    a.style.setProperty("--soon", D.paint(x.r, x.g).last);
    put(a, [el("b", { text: dateOf(x.r) }), el("span", { text: x.r.title })]);
    a.setAttribute("aria-label", "다음 모임 " + dateOf(x.r) + ", " + x.g.name + " 「" + x.r.title + "」 발제문 열기");
  }

  /* ============================================================
     2. QR 화면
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
      return { id: id, paint: D.paint(), from: G.map(function (g) { return g.tab; }).join(", "), date: "", title: SELF.title, url: location.origin + location.pathname, core: SELF.core,
        strokes: SELF.strokes, logos: G.map(function (g) { return g.logo; }), tones: G.map(function (g) { return g.tone; }), file: SELF.title };
    }
    const g = G.find(function (x) { return id === x.id || id.indexOf(x.id + "/") === 0; });
    if (!g) return null;
    if (id === g.id) return { id: id, paint: D.paint(null, g), from: "웹 발제문 목차", date: "", title: g.name, url: g.home, core: sentences(g.lede), logos: [g.logo], tones: [g.tone], file: g.name };
    const r = g.rounds.find(function (x) { return idOf(g, x) === id; });
    return r && { id: id, paint: D.paint(r, g), accent: r.accent, from: g.name, date: [r.date, dayName(r.date)].filter(Boolean).join(" "), title: r.title, url: url(g, r), core: r.core || [], strokes: r.strokes, logos: [g.logo], tones: [g.tone], file: g.name + "_" + r.title };
  }

  function open(id, from) {
    const it = find(id);
    if (!it || show.open) return false;
    now = it; opener = from || null;
    it.qr = window.HubQR.encode(it.url);
    put($(".show-from"), [it.from].concat(it.date || []).map(function (t) { return el("span", { text: t }); }));
    D.dress($(".show-text"), it.paint);
    if (!$(".show-text .sky")) $(".show-text").prepend(        // 「닫기」와 그림, 제목이 놓이는 자리는 비운다
      D.sky([[2, 14, 128, 200, "blue"], [30, 8, 46, 20, "orange"], [48, 24, 26, 120, "green"], [66, 11, 56, 80, "pink"]], 390, "narrow"),
      D.sky([[3, 10, 250, 200, "blue"], [30, 6, 84, 20, "orange"], [72, 7, 56, 250, "yellow"], [89, 17, 116, 120, "pink"], [86, 41, 74, 60, "green"]], 1440, "wide"));
    put($(".show-title"), titled(it));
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
    img.src = window.HubQR.canvas(it.qr, { px: 1000, quiet: 2, ink: D.color("ink"), paper: D.color("paper") }).toDataURL("image/png");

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
    store.set("triple-inked", "1");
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
      : window.HubCard.make({ from: it.from, date: it.date, title: it.title, accent: it.accent, paint: it.paint, url: bare(it.url), logos: it.logos, tones: it.tones, strokes: it.strokes }, it.qr).then(function (cv) { return save(cv, it.file + "_QR카드"); })
    ).catch(function () { tell("저장하지 못했어요. 한 번 더 눌러 주세요", 6000); });
  });

  /* ============================================================
     3. 이어 붙이기
     ============================================================ */
  document.addEventListener("click", function (e) {
    const q = e.target.closest("[data-qr]");
    if (q) { ask(q.dataset.qr, q); return; }
    const m = e.target.closest("[data-move]");
    if (m) {                                                    // 한 번에 보이는 만큼 넘긴다. 잘려 보이던 표지는 다음 화면의 첫 장이 된다
      const g = G.find(function (x) { return x.el.contains(m); }), step = g.row.children[0].offsetWidth + parseFloat(getComputedStyle(g.row).columnGap);
      g.row.scrollBy({ left: m.dataset.move * Math.max(1, Math.floor(g.row.clientWidth / step)) * step, behavior: calm.matches ? "auto" : "smooth" });
      return;
    }
    const go = e.target.closest(".cover, .soon");
    if (go) {
      const li = go.closest(".work"), g = li ? G.find(function (x) { return x.el.contains(li); }) : go.group;
      window.HubLeave(e, li ? li.round : go.round, go.href, g, li && go);
    }
  });

  window.HubSync.recall(G);
  put(halls, G.map(hall));
  soonest(); measure();
  if (location.hash.length > 1) { const to = document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView(); }
  if (window.ResizeObserver) { const ro = new ResizeObserver(measure); G.forEach(function (g) { ro.observe(g.row); }); } else addEventListener("resize", measure);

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
      fill(g); ends(g); soonest();
    }).then(function () {
      if (!waiting || show.open || arrive()) return;
      history.replaceState(null, "", base());
      $(".mast").after(el("p", { class: "lost", role: "status", text: "찾는 QR이 이 목차에 없어요. 아래에서 골라 주세요." }));
    });
  });
})();
