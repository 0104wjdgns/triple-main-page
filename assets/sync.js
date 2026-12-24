/* ============================================================
   새 회차 저절로 받아 오기
   - 세 모임의 목차 페이지를 읽어, rounds.js에 없는 회차가 있으면 목록에 더한다.
   - 색 · 그림 · 핵심 질문은 그 회차 폴더의 round.json에서 읽는다. 없으면 모임 색으로 보여 준다.
   - 한 번 찾은 회차는 이 기기에 적어 두어 다음엔 바로 보인다.
   - 목차를 읽지 못해도(인터넷 · 주소 문제) 아무 일도 일어나지 않는다. rounds.js에 적힌 회차는 지우지 않는다.
   ============================================================ */
(function () {
  "use strict";
  const KEEP = "triple-found";

  const text = function (n) { return n ? n.textContent.replace(/\s+/g, " ").trim() : ""; };
  const isHex = function (v) { return /^#[0-9a-f]{6}$/i.test(v || ""); };
  const pad = function (v) { return String(v).padStart(2, "0"); };

  function get(url) {
    const stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 8000);
    return fetch(url, { signal: stop.signal, credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r; })
      .finally(function () { clearTimeout(t); });
  }

  // 목차 한 장 → [{ path, title, date, a, b }]
  function read(html, home) {
    const doc = new DOMParser().parseFromString(html, "text/html"), out = [];
    doc.querySelectorAll("li").forEach(function (li) {
      const link = Array.from(li.querySelectorAll("a[href]")).find(function (a) {
        const u = new URL(a.getAttribute("href"), home);
        return u.origin === new URL(home).origin && u.pathname !== "/";
      });
      if (!link) return;
      const title = text(link.querySelector(".t, b, .title") || link);
      if (!title) return;
      const style = link.getAttribute("style") || "";
      const color = function (k) { const m = new RegExp("--" + k + "\\s*:\\s*(#[0-9a-f]{6})", "i").exec(style); return m ? m[1] : null; };
      out.push({
        path: new URL(link.getAttribute("href"), home).pathname.slice(1),
        title: title,
        date: when(text(li.querySelector(".d, .month, time")), li),
        a: color("a"), b: color("b")
      });
    });
    return out;
  }
  // "2026.12.06"은 그대로, "1월"은 그 기수 머리글("6기 · 2026.9 – 2027.2")에서 해를 찾는다
  function when(s, li) {
    if (/^\d{4}\.\d{1,2}(\.\d{1,2})?$/.test(s)) return s;
    const m = /^(\d{1,2})월$/.exec(s), sec = li.closest("section");
    const from = m && sec && /(\d{4})\.(\d{1,2})/.exec(text(sec.querySelector("h2, h3")));
    return from ? (+m[1] >= +from[2] ? +from[1] : +from[1] + 1) + "." + pad(m[1]) : "";
  }

  // round.json에서 색 · 그림 · 핵심 질문을 더한다. 모양이 맞는 값만 받는다
  function enrich(r, home) {
    return get(new URL(r.path.replace(/\/?$/, "/") + "round.json", home)).then(function (x) { return x.json(); }).then(function (j) {
      const c = j.colors || {}, s = j.object && j.object.strokes, q = j.intro && j.intro.coreQuestionLines;
      if (!r.a && isHex(c.main)) r.a = c.main;
      if (!r.b && isHex(c.point)) r.b = c.point;
      if (/^\d{4}\.\d{2}\.\d{2}$/.test(j.date || "")) r.date = j.date;
      if (Array.isArray(s) && s.length === 6 && s.every(function (d) { return typeof d === "string" && /^[MLHVCSQTAZmlhvcsqtaz0-9\s.,+-]+$/.test(d); })) r.strokes = s;
      if (Array.isArray(q)) r.core = q.filter(function (l) { return typeof l === "string"; }).slice(0, 5);
      return r;
    }).catch(function () { return r; });
  }

  function kept() { try { return JSON.parse(localStorage.getItem(KEEP)) || {}; } catch (e) { return {}; } }
  function keep(v) { try { localStorage.setItem(KEEP, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 기기 */ } }

  function sort(list) {
    const key = function (r) { const p = String(r.date || "").split("."); return (p[0] || "0000") + pad(p[1] || 0) + pad(p[2] || 0); };
    return list.sort(function (x, y) { return key(y) < key(x) ? -1 : key(y) > key(x) ? 1 : 0; });
  }
  const paths = function (list) { return new Set(list.map(function (r) { return r.path; })); };

  // 목록 = rounds.js에 적힌 회차(fixed) + 목차에서 찾은 회차(found). 최신이 위
  function place(g, found) {
    const own = paths(g.fixed);
    g.found = found.filter(function (r) { return r && r.path && r.title && !own.has(r.path); });
    g.rounds = sort(g.fixed.concat(g.found));
  }

  // 지난번에 찾아 둔 회차를 바로 더한다
  function recall(groups) {
    const k = kept();
    groups.forEach(function (g) { g.fixed = g.rounds.slice(); place(g, k[g.id] || []); });
  }
  // 목차를 다시 읽어 바뀐 모임마다 onChange(group, 새로 생긴 회차들). 목차에서 빠진 회차는 여기서도 빠진다
  function run(groups, onChange) {
    return Promise.all(groups.map(function (g) {
      return get(g.home).then(function (r) { return r.text(); }).then(function (html) {
        const all = read(html, g.home), own = paths(g.fixed), seen = paths(g.found), before = JSON.stringify(g.found);
        if (!all.length) return null;
        return Promise.all(all.filter(function (r) { return !own.has(r.path); }).map(function (r) { return enrich(r, g.home); })).then(function (found) {
          if (JSON.stringify(found) === before) return;
          place(g, found);
          const k = kept(); k[g.id] = g.found; keep(k);
          onChange(g, g.found.filter(function (r) { return !seen.has(r.path); }));
        });
      }).catch(function () { /* 못 읽으면 있던 목록 그대로 */ });
    }));
  }

  window.HubSync = { recall: recall, run: run, read: read };
})();
