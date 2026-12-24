/* ============================================================
   QR 코드 만들기 — 외부 서비스나 라이브러리 없이 이 페이지 안에서 만든다.
   - encode(text)  : 주소 → 점 배열 (ISO/IEC 18004, 바이트 모드, 버전 1~10, 오류 복원 M)
   - canvas(qr, o) : 점 배열 → 캔버스. 이웃한 점은 이어지고 끝만 둥글게 그린다.
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 규격 표 (버전 1~10, 오류 복원 M) ---------- */
  const EC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  const BLOCKS       = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  const ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const EC_BITS_M = 0;

  function rawModules(v) {
    let n = (16 * v + 128) * v + 64;
    if (v >= 2) {
      const a = Math.floor(v / 7) + 2;
      n -= (25 * a - 10) * a - 55;
      if (v >= 7) n -= 36;
    }
    return n;
  }
  function dataBytes(v) { return Math.floor(rawModules(v) / 8) - EC_PER_BLOCK[v] * BLOCKS[v]; }

  /* ---------- 리드-솔로몬 ---------- */
  function mul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }
  function divisor(degree) {
    const r = new Array(degree).fill(0);
    r[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) {
        r[j] = mul(r[j], root);
        if (j + 1 < degree) r[j] ^= r[j + 1];
      }
      root = mul(root, 2);
    }
    return r;
  }
  function remainder(data, div) {
    const r = new Array(div.length).fill(0);
    data.forEach(function (b) {
      const f = b ^ r.shift();
      r.push(0);
      div.forEach(function (c, i) { r[i] ^= mul(c, f); });
    });
    return r;
  }

  /* ---------- 글자 → 코드워드 ---------- */
  function codewords(bytes, v) {
    const bits = [];
    const put = function (val, len) { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    const cap = dataBytes(v) * 8;
    put(4, 4);                               // 바이트 모드
    put(bytes.length, v < 10 ? 8 : 16);      // 글자 수
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap - bits.length));  // 끝 표시
    put(0, (8 - (bits.length % 8)) % 8);
    for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
    const out = [];
    for (let i = 0; i < bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    return out;
  }
  function interleave(data, v) {
    const nb = BLOCKS[v], ec = EC_PER_BLOCK[v];
    const raw = Math.floor(rawModules(v) / 8);
    const nShort = nb - (raw % nb), shortLen = Math.floor(raw / nb);
    const div = divisor(ec), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const dat = data.slice(k, k + shortLen - ec + (i < nShort ? 0 : 1));
      k += dat.length;
      blocks.push({ dat: dat, ecc: remainder(dat, div) });
    }
    const out = [], longest = shortLen - ec + 1;
    for (let i = 0; i < longest; i++) blocks.forEach(function (b) { if (i < b.dat.length) out.push(b.dat[i]); });
    for (let i = 0; i < ec; i++) blocks.forEach(function (b) { out.push(b.ecc[i]); });
    return out;
  }

  /* ---------- 점 놓기 ---------- */
  const MASKS = [
    function (x, y) { return (x + y) % 2 === 0; },
    function (x, y) { return y % 2 === 0; },
    function (x) { return x % 3 === 0; },
    function (x, y) { return (x + y) % 3 === 0; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
    function (x, y) { return ((x * y) % 2) + ((x * y) % 3) === 0; },
    function (x, y) { return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; },
    function (x, y) { return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; }
  ];

  function build(v, words) {
    const n = v * 4 + 17;
    const m = [], fixed = [];
    for (let y = 0; y < n; y++) { m.push(new Array(n).fill(false)); fixed.push(new Array(n).fill(false)); }
    const set = function (x, y, dark) { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = dark; fixed[y][x] = true; } };

    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }   // 눈금 줄
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) {                              // 세 모서리 눈
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(c[0] + dx, c[1] + dy, d !== 2 && d !== 4);
      }
    });
    const al = ALIGN[v], last = al.length - 1;                                           // 작은 정렬 무늬
    al.forEach(function (cx, i) {
      al.forEach(function (cy, j) {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });

    const format = function (mask) {
      const d = (EC_BITS_M << 3) | mask;
      let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412, bit = function (i) { return ((b >>> i) & 1) !== 0; };
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, true);
    };
    format(0);
    if (v >= 7) {
      let r = v;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) {
        const dark = ((b >>> i) & 1) !== 0, a = n - 11 + (i % 3), c = Math.floor(i / 3);
        set(a, c, dark); set(c, a, dark);
      }
    }

    let k = 0;                                                                            // 데이터: 오른쪽 아래부터 지그재그
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - i : i;
        if (!fixed[y][x] && k < words.length * 8) { m[y][x] = ((words[k >>> 3] >>> (7 - (k & 7))) & 1) !== 0; k++; }
      }
    }

    const flip = function (mask) {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASKS[mask](x, y)) m[y][x] = !m[y][x];
    };
    let best = 0, low = Infinity;
    for (let i = 0; i < 8; i++) {
      flip(i); format(i);
      const p = penalty(m, n);
      if (p < low) { low = p; best = i; }
      flip(i);
    }
    flip(best); format(best);
    return m;
  }

  function penalty(m, n) {
    let p = 0, dark = 0;
    const line = function (get) {
      for (let a = 0; a < n; a++) {
        let run = 0, prev = null, s = "";
        for (let b = 0; b < n; b++) {
          const v = get(a, b);
          s += v ? "1" : "0";
          if (v === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; }
          else { prev = v; run = 1; }
        }
        s = "0000" + s + "0000";                       // 바깥 여백도 밝은 칸으로 본다
        for (let i = s.indexOf("1011101"); i >= 0; i = s.indexOf("1011101", i + 1)) {
          if (s.slice(Math.max(0, i - 4), i) === "0000") p += 40;
          if (s.slice(i + 7, i + 11) === "0000") p += 40;
        }
      }
    };
    line(function (a, b) { return m[a][b]; });
    line(function (a, b) { return m[b][a]; });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (m[y][x]) dark++;
      if (y < n - 1 && x < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
    }
    return p + Math.max(0, Math.ceil(Math.abs(dark * 20 - n * n * 10) / (n * n)) - 1) * 10;
  }

  function encode(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text)));
    for (let v = 1; v <= 10; v++) {
      if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= dataBytes(v) * 8) {
        const m = build(v, interleave(codewords(bytes, v), v));
        return { size: m.length, version: v, text: String(text), at: function (x, y) { return !!(m[y] && m[y][x]); } };
      }
    }
    throw new Error("주소가 너무 길어 QR 코드로 만들 수 없어요");
  }

  /* ---------- 그리기 ----------
     o.px     한 변 픽셀(대략)   o.quiet 바깥 여백(칸)
     o.ink    점 색             o.eye   세 눈의 안쪽 색 (셋을 따로 주려면 배열)   o.paper 바탕색 (null이면 투명)
     o.reveal function(x, y) → 0~1. 그 칸이 얼마나 나타났는지 (등장 모션용) */
  function canvas(qr, o) {
    o = o || {};
    const n = qr.size, q = o.quiet == null ? 4 : o.quiet;
    const u = Math.max(1, Math.floor((o.px || 1000) / (n + q * 2)));
    const cv = o.canvas || document.createElement("canvas"), side = u * (n + q * 2);
    if (cv.width !== side) cv.width = cv.height = side;
    const c = cv.getContext("2d");
    c.clearRect(0, 0, side, side);
    if (o.paper) { c.fillStyle = o.paper; c.fillRect(0, 0, side, side); }

    const isEye = function (x, y) { return (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7); };
    const show = o.reveal || function () { return 1; };
    const r = u * 0.46;
    c.fillStyle = o.ink || "#000";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (!qr.at(x, y) || isEye(x, y)) continue;
      const s = show(x, y);
      if (s <= 0) continue;
      const X = (x + q) * u, Y = (y + q) * u;
      if (s < 1) {                                       // 나타나는 중: 작은 점이 번져 나온다
        c.beginPath(); c.arc(X + u / 2, Y + u / 2, (u / 2) * s, 0, Math.PI * 2); c.fill();
        continue;
      }
      const t = qr.at(x, y - 1), b = qr.at(x, y + 1), l = qr.at(x - 1, y), g = qr.at(x + 1, y);
      box(c, X, Y, u, u, [t || l ? 0 : r, t || g ? 0 : r, b || g ? 0 : r, b || l ? 0 : r]);
      c.fill();
    }
    // 세 눈의 바깥 모서리는 거의 각지게 둔다. 판독기가 이 모서리로 위치를 잡아서,
    // 0.5칸 넘게 둥글리면 못 읽는 판독기가 생긴다 (2칸이면 하나도 못 읽는다 — 2026-12-25 확인)
    const eyes = [].concat(o.eye || o.ink || "#000");
    [[0, 0], [n - 7, 0], [0, n - 7]].forEach(function (e, i) {
      const s = show(e[0] + 3, e[1] + 3);
      if (s <= 0) return;
      const X = (e[0] + q) * u, Y = (e[1] + q) * u;
      c.globalAlpha = s;
      c.fillStyle = o.ink || "#000";
      box(c, X, Y, u * 7, u * 7, u * 0.35);
      box(c, X + u, Y + u, u * 5, u * 5, u * 0.3, true);
      c.fill("evenodd");
      c.fillStyle = eyes[i % eyes.length];
      box(c, X + u * 2, Y + u * 2, u * 3, u * 3, u * 0.9);
      c.fill();
      c.globalAlpha = 1;
    });
    return cv;
  }
  // 모서리가 둥근 네모 (r: 숫자 하나 또는 [왼위, 오위, 오아래, 왼아래])
  function box(c, x, y, w, h, r, keep) {
    const a = Array.isArray(r) ? r : [r, r, r, r];
    if (!keep) c.beginPath();
    c.moveTo(x + a[0], y);
    c.lineTo(x + w - a[1], y); c.arcTo(x + w, y, x + w, y + a[1], a[1]);
    c.lineTo(x + w, y + h - a[2]); c.arcTo(x + w, y + h, x + w - a[2], y + h, a[2]);
    c.lineTo(x + a[3], y + h); c.arcTo(x, y + h, x, y + h - a[3], a[3]);
    c.lineTo(x, y + a[0]); c.arcTo(x, y, x + a[0], y, a[0]);
    c.closePath();
  }

  window.HubQR = { encode: encode, canvas: canvas, box: box };
})();
