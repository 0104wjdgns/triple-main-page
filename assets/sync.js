/* ============================================================
   새 회차 저절로 받아 오기
   - 세 모임의 목차 페이지를 읽어, rounds.js에 없는 회차가 있으면 목록에 더한다.
   - 그림 · 핵심 질문은 그 회차 폴더의 round.json에서 읽는다.
   - 목차에 「활동 후기」 링크가 생기면 그것도 그 회차에 붙인다 (리더스클럽).
   - 한 번 찾은 회차는 이 기기에 적어 두어 다음엔 바로 보인다.
   - 목차를 읽지 못해도(인터넷 · 주소 문제) 아무 일도 일어나지 않는다. rounds.js에 적힌 회차는 지우지 않는다.
   ============================================================ */
(function () {
  "use strict";
  const KEEP = "triple-found";

  const text = function (n) { return n ? n.textContent.replace(/\s+/g, " ").trim() : ""; };
  const pad = function (v) { return String(v).padStart(2, "0"); };

  function get(url) {
    const stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 8000);
    return fetch(url, { signal: stop.signal, credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r; })
      .finally(function () { clearTimeout(t); });
  }

  // 목차 한 장 → [{ path, title, date }]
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
      out.push({
        path: new URL(link.getAttribute("href"), home).pathname.slice(1),
        title: title,
        date: when(text(li.querySelector(".d, .month, time")), li),
        review: after(li, home)
      });
    });
    return out;
  }
  // 모임이 끝난 뒤 올라오는 후기: 다른 곳(https)으로 가는 「후기」 링크
  function after(li, home) {
    const a = Array.from(li.querySelectorAll("a[href]")).find(function (x) {
      const u = new URL(x.getAttribute("href"), home);
      return u.protocol === "https:" && u.origin !== new URL(home).origin && /후기/.test(x.textContent);
    });
    return a ? a.href : undefined;
  }
  // "2026.12.06"은 그대로, "1월"은 그 기수 머리글("6기 · 2026.9 – 2027.2")에서 해를 찾는다
  function when(s, li) {
    if (/^\d{4}\.\d{1,2}(\.\d{1,2})?$/.test(s)) return s;
    const m = /^(\d{1,2})월$/.exec(s), sec = li.closest("section");
    const from = m && sec && /(\d{4})\.(\d{1,2})/.exec(text(sec.querySelector("h2, h3")));
    return from ? (+m[1] >= +from[2] ? +from[1] : +from[1] + 1) + "." + pad(m[1]) : "";
  }

  // round.json에서 그림 · 핵심 질문을 더한다. 모양이 맞는 값만 받는다
  function enrich(r, home) {
    return get(new URL(r.path.replace(/\/?$/, "/") + "round.json", home)).then(function (x) { return x.json(); }).then(function (j) {
      const s = j.object && j.object.strokes, q = j.intro && j.intro.coreQuestionLines;
      if (/^\d{4}\.\d{2}\.\d{2}$/.test(j.date || "")) r.date = j.date;
      if (Array.isArray(s) && s.length === 6 && s.every(function (d) { return typeof d === "string" && /^[MLHVCSQTAZmlhvcsqtaz0-9\s.,+-]+$/.test(d); })) r.strokes = s;
      dressUp(r, j);
      if (Array.isArray(q)) r.core = q.filter(function (l) { return typeof l === "string"; }).slice(0, 5);
      return r;
    }).catch(function () { return r; });
  }

  // 표지 색: round.json의 colors(main 바탕 · point 강조)로 발제문 표지와 같은 빛을 짓는다
  function dressUp(r, j) {
    const hex = function (v) { return /^#[0-9a-f]{6}$/i.test(v || "") ? [1, 3, 5].map(function (i) { return parseInt(v.substr(i, 2), 16); }) : null; };
    const css = function (v) { return "#" + v.map(function (x) { return pad(Math.max(0, Math.min(255, Math.round(x))).toString(16)); }).join(""); };
    const m = hex(j.colors && j.colors.main), p = hex(j.colors && j.colors.point), a = j.titleAccent;
    if (m && p) {
      const light = (m[0] * 3 + m[1] * 6 + m[2]) / 10 > 150, by = function (k) { return m.map(function (x) { return x * k; }); };
      r.cover = light ? { bg: [css(m), css(m), css(m)], point: css(p.map(function (x) { return x * 0.7; })), ink: "#1d1b19" }
        : { bg: [css(m.map(function (x, i) { return (x + (p[i] - x) * 0.36) * 0.9; })), css(by(0.62)), css(by(0.42))], point: css(p.map(function (x) { return x + (255 - x) * 0.25; })) };
    }
    if (typeof a === "string" && r.title.indexOf(a) >= 0) r.accent = a;
    else if (/^\S+[와과의] \S+$/.test(r.title)) r.accent = r.title.split(" ")[1];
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
  // 목차에서 찾은 후기 주소를 회차에 붙인다. 새로 붙은 것이 있으면 true
  function note(g, notes) {
    let more = false;
    g.rounds.forEach(function (r) {
      const u = notes[r.path];
      if (!r.review && typeof u === "string" && u.indexOf("https://") === 0) { r.review = u; more = true; }
    });
    return more;
  }

  // 지난번에 찾아 둔 회차를 바로 더한다
  function recall(groups) {
    const k = kept();
    groups.forEach(function (g) { g.fixed = g.rounds.slice(); place(g, k[g.id] || []); note(g, k[g.id + ":after"] || {}); });
  }
  // 목차를 다시 읽어 바뀐 모임마다 onChange(group, 새로 생긴 회차들). 목차에서 빠진 회차는 여기서도 빠진다
  function run(groups, onChange) {
    return Promise.all(groups.map(function (g) {
      return get(g.home).then(function (r) { return r.text(); }).then(function (html) {
        const all = read(html, g.home), own = paths(g.fixed), seen = paths(g.found), before = JSON.stringify(g.found);
        if (!all.length) return null;
        return Promise.all(all.filter(function (r) { return !own.has(r.path); }).map(function (r) { return enrich(r, g.home); })).then(function (found) {
          const fresh = JSON.stringify(found) !== before, notes = {};
          all.forEach(function (r) { if (r.review) notes[r.path] = r.review; });
          if (fresh) place(g, found);
          if (!note(g, notes) && !fresh) return;
          const k = kept(); k[g.id] = g.found; k[g.id + ":after"] = notes; keep(k);
          onChange(g, g.found.filter(function (r) { return !seen.has(r.path); }));
        });
      }).catch(function () { /* 못 읽으면 있던 목록 그대로 */ });
    }));
  }

  window.HubSync = { recall: recall, run: run, read: read };
})();
