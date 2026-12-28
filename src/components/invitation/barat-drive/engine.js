/* The drive to the barat: a canvas card that moves with the scroll.
   Wording lives in ../event-details.ts, the page around it in ./BaratDrive.tsx. */
const TAU = Math.PI * 2,
  { sin, cos, PI, min, max, abs, floor, round } = Math;
const lerp = (a, b, t) => a + (b - a) * t,
  clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const seg = (t, a, b) => clamp((t - a) / (b - a)); /* how far t is through a..b */
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const rnd = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const K = {
  lang: "en",
  px: 2,
  store: new Map(),
  guest: "",
  now: Date.now(),
  img: {},
  make: (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  },
};
const L = (s) => (Array.isArray(s) ? s[K.lang === "ur" ? 1 : 0] : s);
const UD = "۰۱۲۳۴۵۶۷۸۹",
  num = (n) => (K.lang === "ur" ? String(n).replace(/\d/g, (d) => UD[d]) : String(n));

const path = (g, p, close = 1) => {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
};
const fill = (g, c) => {
    g.fillStyle = c;
    g.fill();
  },
  line = (g, c, w = 1) => {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  };
const poly = (g, p, c) => {
  path(g, p);
  fill(g, c);
};
const disc = (g, x, y, r, c, ry = r) => {
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, TAU);
  fill(g, c);
};
const rr = (g, x, y, w, h, r) => {
  r = min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};
const box = (g, x, y, w, h, c, r = 0) => {
  if (r) rr(g, x, y, w, h, r);
  else {
    g.beginPath();
    g.rect(x, y, w, h);
  }
  fill(g, c);
};
const at = (g, x, y, f, rot = 0, sx = 1, sy = sx) => {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  f(g);
  g.restore();
};
const lin = (g, x0, y0, x1, y1, ...st) => {
  const d = g.createLinearGradient(x0, y0, x1, y1);
  st.forEach((c, i) => d.addColorStop(i / (st.length - 1), c));
  return d;
};
const rad = (g, x, y, r0, r1, ...st) => {
  const d = g.createRadialGradient(x, y, r0, x, y, r1);
  st.forEach((c, i) => d.addColorStop(i / (st.length - 1), c));
  return d;
};
const starPts = (n, r, q, rot = -PI / 2) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const k = i % 2 ? q : r,
      a = rot + (i * PI) / n;
    return [k * cos(a), k * sin(a)];
  });
/* one petal along +x, from a to b, half-width w */
const petal = (g, a, b, w, c) => {
  const m = (a + b) / 2;
  g.beginPath();
  g.moveTo(a, 0);
  g.bezierCurveTo(m - (b - a) * 0.1, -w * 1.3, b - (b - a) * 0.12, -w, b, 0);
  g.bezierCurveTo(b - (b - a) * 0.12, w, m - (b - a) * 0.1, w * 1.3, a, 0);
  if (c) fill(g, c);
};
const petals = (g, n, a, b, w, c, rot = 0) => {
  for (let i = 0; i < n; i++) {
    g.save();
    g.rotate(rot + (i * TAU) / n);
    petal(g, a, b, w, typeof c === "function" ? c(i) : c);
    g.restore();
  }
};
/* draw once at device size, then reuse */
const cache = (g, key, x, y, w, h, f) => {
  const s = K.px,
    k = key + "|" + s + "|" + round(w) + "|" + round(h);
  let c = K.store.get(k);
  if (!c) {
    c = K.make(Math.ceil(w * s), Math.ceil(h * s));
    const q = c.getContext("2d");
    q.scale(s, s);
    q.translate(-x, -y);
    f(q);
    K.store.set(k, c);
  }
  g.drawImage(c, x, y, Math.ceil(w * s) / s, Math.ceil(h * s) / s);
};
/* text: s is a string or [English, Urdu]; returns the next free baseline */
const face = (o) => {
  const u = (K.lang === "ur" && !o.en) || o.ur;
  const z = u ? o.z * (o.uz || 0.86) * 0.84 : o.z;
  return {
    u,
    z,
    css: `${!u && o.it ? "italic " : ""}${u ? o.uw || 400 : o.wt || 400} ${z}px ${u ? `"${o.u || "Noto Nastaliq Urdu"}","Noto Nastaliq Urdu",serif` : `"${o.f}",${o.fb || "system-ui,sans-serif"}`}`,
  };
};
const wrap = (g, s, w) => {
  const L = [];
  for (const par of s.split("\n")) {
    let l = "";
    for (const q of par.split(" ")) {
      const n = l ? l + " " + q : q;
      if (l && g.measureText(n).width > w) {
        L.push(l);
        l = q;
      } else l = n;
    }
    L.push(l);
  }
  return L;
};
/* same number of lines, evenly filled, so no word is left alone */
const even = (g, s, w) => {
  const k = wrap(g, s, w);
  let b = w;
  if (k.length > 1)
    for (let q = w - 6; q > w * 0.6; q -= 6) {
      if (wrap(g, s, q).length > k.length) break;
      b = q;
    }
  return wrap(g, s, b);
};
const txt = (g, s, x, y, o) => {
  s = L(s);
  if (!s) return y;
  g.save();
  let F = face(o);
  g.font = F.css;
  g.direction = F.u ? "rtl" : "ltr";
  let a = o.a || "center";
  if (F.u && !o.keep && a !== "center") a = a === "left" ? "right" : "left";
  g.textAlign = a;
  if (F.u && !o.keep && a !== "center" && o.w) x += (o.a === "left" ? 1 : -1) * o.w;
  if (o.one && o.w) {
    const m = g.measureText(s).width;
    if (m > o.w) g.font = F.css.replace(/[\d.]+px/, (F.z * o.w) / m + "px");
  }
  const ls = o.w && !o.one ? even(g, s, o.w) : s.split("\n"),
    lh = F.u ? (F.z / 0.84) * (o.ulh || 1.95) : F.z * (o.lh || 1.35);
  for (const l of ls) {
    if (o.st) {
      g.strokeStyle = o.st;
      g.lineWidth = o.sw || 4;
      g.lineJoin = "round";
      g.strokeText(l, x, y);
    }
    if (o.sh) {
      g.fillStyle = o.sh;
      g.fillText(l, x + (o.dx ?? 2), y + (o.dy ?? 2));
    }
    g.fillStyle = o.c || "#000";
    g.fillText(l, x, y);
    y += lh;
  }
  g.restore();
  return y;
};
const until = (iso) => {
  let s = max(0, floor((Date.parse(iso) - K.now) / 1000));
  return [
    [86400, 1e9],
    [3600, 24],
    [60, 60],
    [1, 60],
  ].map(([n, m]) => floor(s / n) % m);
};
const UNITS = [
  ["days", "دن"],
  ["hours", "گھنٹے"],
  ["min", "منٹ"],
  ["sec", "سیکنڈ"],
];
const chevron = (g, x, y, t, c) => {
  const d = 3 * sin(t * 3.2);
  g.save();
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  g.moveTo(x - 9, y + d);
  g.lineTo(x, y + 8 + d);
  g.lineTo(x + 9, y + d);
  line(g, c, 3);
  g.restore();
};
/* the round controls: language, music, and scroll-for-me */
const TOOLS = (H, A, U) => [
  ...(U ? [{ k: "lang", x: 14, y: 14, w: 74, h: 36 }] : []),
  { k: "music", x: 340, y: 14, w: 36, h: 36 },
  ...(A ? [{ k: "auto", x: 340, y: H - 52, w: 36, h: 36 }] : []),
];
const drawTools = (g, c, on, H, A, go, U) => {
  const T = (k) => TOOLS(H, A, U).find((e) => e.k === k),
    a = T("lang"),
    b = T("music"),
    d = T("auto"),
    bg = (x, y, w, h) => {
      g.save();
      if (c.rim) {
        g.shadowColor = "rgba(0,0,0,.5)";
        g.shadowBlur = 5 * K.px;
        g.shadowOffsetY = 2 * K.px;
      }
      box(g, x, y, w, h, c.bg, 18);
      g.restore();
      if (c.rim) {
        rr(g, x + 0.8, y + 0.8, w - 1.6, h - 1.6, 17.2);
        line(g, c.rim, 1.4);
      }
    };
  if (a) bg(a.x, a.y, a.w, a.h);
  if (!a);
  else if (K.lang === "ur")
    txt(g, "English", a.x + 37, a.y + 23.5, {
      f: c.f || "Alegreya Sans",
      wt: c.wt || 700,
      z: c.z || 16,
      c: c.fg,
      en: 1,
    });
  else txt(g, "اردو", a.x + 37, a.y + 23, { z: 19, uz: 1, c: c.fg, ur: 1 });
  bg(b.x, b.y, 36, 36);
  g.save();
  g.translate(b.x + 18, b.y + 18);
  g.fillStyle = c.fg;
  path(g, [
    [-9, -3.5],
    [-5, -3.5],
    [0, -8],
    [0, 8],
    [-5, 3.5],
    [-9, 3.5],
  ]);
  g.fill();
  g.lineCap = "round";
  if (on) {
    for (const r of [4.5, 8.5]) {
      g.beginPath();
      g.arc(1, 0, r, -0.8, 0.8);
      line(g, c.fg, 1.8);
    }
  } else {
    g.beginPath();
    g.moveTo(4, -3.5);
    g.lineTo(10, 3.5);
    g.moveTo(10, -3.5);
    g.lineTo(4, 3.5);
    line(g, c.fg, 1.8);
  }
  g.restore();
  if (d) {
    bg(d.x, d.y, 36, 36);
    if (go) {
      box(g, d.x + 12, d.y + 11, 4, 14, c.fg, 1);
      box(g, d.x + 20, d.y + 11, 4, 14, c.fg, 1);
    } else
      poly(
        g,
        [
          [d.x + 13.5, d.y + 10],
          [d.x + 26, d.y + 18],
          [d.x + 13.5, d.y + 26],
        ],
        c.fg,
      );
  }
};

const dear = () =>
  K.guest ? [`Dear ${K.guest},`, `محترم ${K.guest}،`] : ["Dear guest,", "محترم مہمان،"];

/* ---------- sound: every note is calculated here, no recordings ---------- */
const SR = 32000;
const note = (n) => 261.626 * 2 ** (n / 12);
const VOX = {
  pluck(b, i0, f, v, len) {
    const N = max(2, round(SR / f)),
      r = rnd(round(f * 7)),
      k = new Float32Array(N);
    let p = 0;
    for (let i = 0; i < N; i++) {
      const w = r() * 2 - 1;
      p = p * 0.45 + w * 0.55;
      k[i] = p;
    }
    const M = floor(len * SR);
    let j = 0;
    for (let i = 0; i < M; i++) {
      const n = (j + 1) % N,
        o = k[j];
      k[j] = (k[j] * 0.5 + k[n] * 0.5) * 0.9965;
      j = n;
      b.add(i0 + i, o * v * 1.5 * min(1, (M - i) / 2000));
    }
  },
  bell(b, i0, f, v, len) {
    const M = floor(len * SR);
    for (let i = 0; i < M; i++) {
      const t = i / SR;
      b.add(
        i0 + i,
        v *
          0.5 *
          (sin(TAU * f * t) * Math.exp((-t * 4) / len) +
            0.5 * sin(TAU * f * 2.76 * t) * Math.exp((-t * 7) / len) +
            0.25 * sin(TAU * f * 5.4 * t) * Math.exp((-t * 12) / len)) *
          min(1, i / 60) *
          min(1, (M - i) / 500),
      );
    }
  },
  dha(b, i0, f, v) {
    let ph = 0;
    const r = rnd(5);
    for (let i = 0; i < SR * 0.42; i++) {
      const t = i / SR;
      ph += (TAU * (62 + 75 * Math.exp(-t * 26))) / SR;
      b.add(
        i0 + i,
        v *
          (sin(ph) * Math.exp(-t * 8) * 1.1 + (r() * 2 - 1) * Math.exp(-t * 160) * 0.35) *
          min(1, i / 20),
      );
    }
  },
  na(b, i0, f, v) {
    const r = rnd(9);
    let p = 0;
    for (let i = 0; i < SR * 0.16; i++) {
      const t = i / SR,
        w = r() * 2 - 1,
        h = w - p;
      p = w;
      b.add(
        i0 + i,
        v *
          (0.45 * h * Math.exp(-t * 70) +
            0.6 * sin(TAU * 410 * t) * Math.exp(-t * 30) +
            0.25 * sin(TAU * 905 * t) * Math.exp(-t * 45)),
      );
    }
  },
  clap(b, i0, f, v) {
    const r = rnd(21);
    let lo = 0,
      bp = 0;
    for (let i = 0; i < SR * 0.16; i++) {
      const t = i / SR,
        w = r() * 2 - 1;
      lo += 0.22 * bp;
      const hi = w - lo - 0.55 * bp;
      bp += 0.22 * hi;
      const e = t < 0.012 ? Math.exp(-(t % 0.006) * 260) : Math.exp(-(t - 0.012) * 38);
      b.add(i0 + i, v * bp * e * 1.1);
    }
  },
  shake(b, i0, f, v) {
    const r = rnd(33);
    let p = 0;
    for (let i = 0; i < SR * 0.07; i++) {
      const t = i / SR,
        w = r() * 2 - 1,
        h = w - p;
      p = w;
      b.add(i0 + i, v * 0.35 * h * Math.exp(-t * 60));
    }
  },
  brass(b, i0, f, v, len) {
    const M = floor(len * SR);
    let ph = 0;
    for (let i = 0; i < M; i++) {
      const t = i / SR,
        a = min(1, t / 0.035) * min(1, (len - t) / 0.05),
        br = 0.35 + 0.65 * min(1, t / 0.08);
      ph += (TAU * f * (1 + 0.004 * sin(TAU * 5.4 * t) * min(1, t * 4))) / SR;
      let s = 0;
      for (let h = 1; h <= 8 && f * h < SR * 0.42; h++)
        s += (sin(ph * h) / h) * (h < 3 ? 1 : br ** (h * 0.45));
      b.add(i0 + i, v * 0.5 * a * s);
    }
  },
  reed(b, i0, f, v, len) {
    const M = floor(len * SR),
      A = [0.5, 0.75, 1, 0.8, 0.55, 0.3, 0.18];
    let ph = 0;
    for (let i = 0; i < M; i++) {
      const t = i / SR,
        a = min(1, t / 0.05) * min(1, (len - t) / 0.07),
        g = 1 - 0.03 * Math.exp(-t * 22);
      ph += (TAU * f * g * (1 + 0.006 * sin(TAU * 5.8 * t) * min(1, t * 2.5))) / SR;
      let s = 0;
      for (let h = 0; h < 7 && f * (h + 1) < SR * 0.42; h++) s += A[h] * sin(ph * (h + 1));
      b.add(i0 + i, v * 0.22 * a * s);
    }
  },
  horn(b, i0, f, v, len) {
    const M = floor(len * SR);
    let p1 = 0,
      p2 = 0;
    for (let i = 0; i < M; i++) {
      const t = i / SR,
        a = min(1, t / 0.02) * min(1, (len - t) / 0.04);
      p1 += (TAU * f) / SR;
      p2 += (TAU * f * 1.26) / SR;
      let s = 0;
      for (let h = 1; h < 7; h++) s += (sin(p1 * h) + sin(p2 * h)) / h;
      b.add(i0 + i, v * 0.3 * a * s);
    }
  },
  whoosh(b, i0, f, v, len) {
    const r = rnd(77);
    let lo = 0,
      bp = 0;
    const M = floor(len * SR);
    for (let i = 0; i < M; i++) {
      const u = i / M,
        c = 0.02 + 0.22 * sin(PI * u),
        w = r() * 2 - 1;
      lo += c * bp;
      const hi = w - lo - 0.8 * bp;
      bp += c * hi;
      b.add(i0 + i, v * bp * sin(PI * u) ** 2);
    }
  },
  pad(b, i0, f, v, len) {
    const M = floor(len * SR);
    for (let i = 0; i < M; i++) {
      const t = i / SR,
        a = min(1, t / 0.9) * min(1, (len - t) / 1.1);
      b.add(
        i0 + i,
        v *
          0.3 *
          a *
          (sin(TAU * f * t) +
            0.6 * sin(TAU * f * 1.0035 * t) +
            0.3 * sin(TAU * f * 2.002 * t) +
            0.12 * sin(TAU * f * 3.004 * t)),
      );
    }
  },
  tock(b, i0, f, v) {
    for (let i = 0; i < SR * 0.09; i++) {
      const t = i / SR;
      b.add(
        i0 + i,
        v *
          (sin(TAU * f * t) * Math.exp(-t * 65) +
            0.5 * sin(TAU * f * 2.3 * t) * Math.exp(-t * 110)),
      );
    }
  },
};
/* list: [seconds, voice, semitones from middle C, loudness, length]; loop wraps the tails round */
const synth = (list, dur, loop, wet = 0.18) => {
  const N = floor(dur * SR),
    d = new Float32Array(N),
    b = {
      add(i, v) {
        if (i >= N) {
          if (!loop) return;
          i %= N;
        }
        if (i >= 0) d[i] += v;
      },
    };
  for (const [t, w, n = 0, v = 0.5, len = 0.8] of list) VOX[w](b, floor(t * SR), note(n), v, len);
  const o = new Float32Array(N);
  for (const [ms, q] of [
    [37, 0.6],
    [53, 0.5],
    [71, 0.42],
    [97, 0.36],
  ]) {
    const D = floor((SR * ms) / 1000),
      l = new Float32Array(D);
    let j = 0;
    for (let p = 0; p < (loop ? 2 : 1); p++)
      for (let i = 0; i < N; i++) {
        const y = l[j];
        l[j] = d[i] + y * q;
        j = (j + 1) % D;
        if (p === (loop ? 1 : 0)) o[i] += y * wet;
      }
  }
  for (let i = 0; i < N; i++) o[i] = Math.tanh((o[i] + d[i]) * 0.9) * 0.85;
  return o;
};

/* ---------- pictures and lettering ---------- */
const grad = (g, y0, y1, ...st) => lin(g, 0, y0, 0, y1, ...(Array.isArray(st[0]) ? st[0] : st));
const GT = (g, s, x, y, o) => {
  const u = (K.lang === "ur" && !o.en) || o.ur,
    w = o.bw || 384,
    z = o.z,
    a = u ? z * 1.5 : z * 1.05,
    b = u ? z * 1.2 : z * 0.62;
  cache(
    g,
    "gt" + L(s) + z + (o.k || "") + (o.f || "") + (o.st || TH.head)[0],
    x - w / 2,
    y - a,
    w,
    a + b,
    (q) => {
      const c = grad(q, y - z * (u ? 0.8 : 0.72), y + z * (u ? 0.45 : 0.22), ...(o.st || TH.head)),
        k = { ...o, st: 0, c, w: o.w || w - 24, one: 1 };
      q.shadowColor = o.halo || TH.halo;
      q.shadowBlur = 9 * K.px;
      for (let i = 0; i < (o.hn ?? 2); i++) txt(q, s, x, y, k);
      q.shadowColor = "transparent";
      txt(q, s, x + 0.5, y + 0.9, { ...k, c: TH.under || "rgba(255,255,255,.75)" });
      txt(q, s, x, y, k);
    },
  );
};
const BT = (g, s, x, y, o) => {
  const u = K.lang === "ur" && !o.en,
    w = o.w || 300,
    h = o.h || 140,
    a = o.z * (u ? 1.7 : 1.25);
  cache(g, "bt" + L(s) + o.z + w + (o.c || TH.ink), x - w / 2 - 14, y - a, w + 28, a + h, (q) => {
    const k = { c: TH.ink, ...o, w };
    q.shadowColor = o.halo || TH.halo;
    q.shadowBlur = 7 * K.px;
    for (let i = 0; i < (o.hn ?? 2); i++) txt(q, s, x, y, k);
    q.shadowColor = "transparent";
    txt(q, s, x, y, k);
  });
};
const spark = (g, x, y, r, a, c, mode = "lighter") => {
  c = c || TH.glow;
  if (a <= 0.01) return;
  g.save();
  g.globalCompositeOperation = mode;
  g.globalAlpha = min(1, a);
  g.translate(x, y);
  g.scale(r / 40, r / 40);
  cache(g, "gl" + c, -40, -40, 80, 80, (q) =>
    disc(
      q,
      0,
      0,
      40,
      rad(q, 0, 0, 0, 40, `rgba(${c},.95)`, `rgba(${c},.32)`, `rgba(${c},.07)`, `rgba(${c},0)`),
    ),
  );
  g.restore();
};
const twinkle = (g, x, y, r, a, c) => {
  if (a <= 0.02) return;
  spark(g, x, y, r * 1.6, a * 0.7, c);
  g.save();
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = min(1, a);
  g.translate(x, y);
  poly(g, starPts(4, r, r * 0.12), "#fffdf4");
  g.restore();
};
const pill = (g, h, s, full, o = {}) => {
  const b = TH.btn;
  cache(g, "pl" + L(s) + full, h.x - 8, h.y - 6, h.w + 16, h.h + 22, (q) => {
    q.save();
    q.shadowColor = b.sh;
    q.shadowBlur = 9 * K.px;
    q.shadowOffsetY = 4 * K.px;
    box(q, h.x, h.y, h.w, h.h, full ? grad(q, h.y, h.y + h.h, b.full) : b.bg, b.r ?? h.h / 2);
    q.restore();
    rr(q, h.x + 1, h.y + 1, h.w - 2, h.h - 2, (b.r ?? h.h / 2) - 1);
    line(q, full ? b.rim2 : b.rim, 1.4);
    txt(q, s, h.x + h.w / 2, h.y + h.h / 2 + (K.lang === "ur" ? 4 : 6.5), {
      ...TH.body,
      z: 20.5,
      ...o,
      c: full ? b.fg2 : b.fg,
      w: h.w - 20,
      one: 1,
    });
  });
};
/* petals: a burst as the card opens, then a few that stay near the edges */
const petalsFall = (g, V, o, t, top, n0 = 28) => {
  const im = K.img.petal;
  if (!im) return;
  const q = rnd(6),
    q2 = (i) => rnd(i * 31 + 5)(),
    dr = (i, x, y, z, a) => {
      const n = floor(q2(i) * 6);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.scale(1, 0.35 + 0.65 * abs(cos(a * 1.7 + i)));
      g.drawImage(im, (n % 3) * 160, floor(n / 3) * 160, 160, 160, -z / 2, -z / 2, z, z);
      g.restore();
    };
  if (o > 1 && o < 11 && top > 0) {
    g.save();
    g.globalAlpha = top;
    for (let i = 0; i < n0; i++) {
      const d = 1 + q() * 2.2,
        x = q() * 420 - 15,
        sp = 62 + q() * 70,
        z = 17 + q() * 20,
        a = q() * 6,
        y = (o - d) * sp - 40;
      if (o > d && y < V + 30) dr(i, x + 24 * sin(o * 1.3 + a), y, z, a + o * (0.8 + a * 0.12));
    }
    g.restore();
  }
  if (o > 5)
    for (let i = 0; i < 6; i++) {
      const sp = 24 + q() * 20,
        x = q() < 0.5 ? -4 + q() * 36 : 356 + q() * 36,
        z = 13 + q() * 12,
        a = q() * 6,
        y = ((t * sp + q() * 2000) % (V + 80)) - 40;
      dr(i + 40, x + 9 * sin(t * 0.8 + a), y, z, a + t * 0.7);
    }
};
/* names written from the first letter to the last */
const pen = (g, s, x, y, k, o) => {
  if (k <= 0) return;
  const u = K.lang === "ur",
    W = o.bw || 270,
    z = o.z;
  g.save();
  g.beginPath();
  u
    ? g.rect(x + W / 2 - W * k, y - z * 1.7, W * k, z * 3.2)
    : g.rect(x - W / 2, y - z * 1.4, W * k, z * 2.4);
  g.clip();
  GT(g, s, x, y, { w: W - 30, ...o });
  g.restore();
  if (k < 1) {
    const px = u ? x + W / 2 - W * k : x - W / 2 + W * k;
    twinkle(g, px, y - z * 0.25, 9, 1);
    spark(g, px, y - z * 0.25, 22, 0.5);
  }
};
const fadeAt = (g, k, f, dy = 0) => {
  k = ease(clamp(k));
  if (k <= 0) return;
  g.save();
  g.globalAlpha *= k;
  if (dy) g.translate(0, dy * (1 - k));
  f();
  g.restore();
};
/* countdown in the card's own dress */
const count = (g, iso, y, o = {}) => {
  const T = until(iso),
    u = K.lang === "ur";
  T.forEach((n, i) => {
    const x = 195 + (u ? 1.5 - i : i - 1.5) * 74;
    if (o.cell) o.cell(g, x, y);
    GT(g, num(n), x, y + (u ? 3 : 0), {
      ...TH.num,
      z: u ? 38 : TH.num.z || 34,
      uz: 0.85,
      bw: 74,
      w: 68,
    });
    BT(g, UNITS[i], x, y + (u ? 34 : 23), {
      ...TH.body,
      z: u ? 16.5 : 18,
      w: 68,
      h: 26,
      ...(o.unit || {}),
    });
    if (i && !o.cell) box(g, 195 + (i - 2) * 74 - 0.5, y - 30, 1, 50, TH.rule);
  });
};
const sprigIn =
  (a, b, c) =>
  (g, x, y, w = 120) => {
    for (const m of [-1, 1]) {
      g.save();
      g.translate(x, y);
      g.scale(m, 1);
      g.beginPath();
      g.moveTo(9, 0);
      g.quadraticCurveTo(w * 0.3, -5, w * 0.5, 1);
      line(g, a, 1);
      for (let i = 0; i < 4; i++)
        at(g, 18 + i * w * 0.1, -2 + i * 0.5, (g) => petal(g, 0, 8, 2, b), (i % 2 ? 1 : -1) * 0.7);
      g.restore();
    }
    at(g, x, y, (g) => {
      petals(g, 5, 1, 6.5, 2.8, c);
      disc(g, 0, 0, 1.6, "#fff3d6");
    });
  };
const dateRow = (g, w, cy, o = {}, p = {}) => {
  const u = K.lang === "ur",
    B = TH.body,
    m = u ? -1 : 1;
  GT(g, w.dd, 195, cy + (u ? 22 : 30), {
    ...TH.num,
    z: p.z ? (u ? p.z * 0.78 : p.z) : u ? 80 : 104,
    bw: 130,
  });
  BT(g, w.day, 195 - m * (p.x || 104), cy + 4, {
    ...B,
    z: u ? 22 : 24,
    w: 120,
    h: 34,
    one: 1,
    ...o,
  });
  BT(g, w.mon2, 195 + m * (p.x || 104), cy + 4, {
    ...B,
    z: u ? 22 : 24,
    w: 120,
    h: 34,
    one: 1,
    ...o,
  });
  if (p.bar !== 0) for (const s of [-1, 1]) box(g, 195 + s * 52 - 0.6, cy - 34, 1.2, 66, TH.rule);
  BT(g, w.tm, 195, cy + (p.ty || (u ? 84 : 78)), { ...B, it: 1, z: 21, w: 250, h: 34, ...o });
};
let SH;
const gleam = (g, x, y, w, h, k, f) => {
  if (k <= 0 || k >= 1) return;
  const s = K.px;
  SH = SH || K.make(8, 8);
  const W = Math.ceil(w * s),
    H = Math.ceil(h * s);
  if (SH.width !== W || SH.height !== H) {
    SH.width = W;
    SH.height = H;
  }
  const q = SH.getContext("2d");
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.globalCompositeOperation = "source-over";
  q.clearRect(0, 0, W, H);
  q.setTransform(s, 0, 0, s, -(x - w / 2) * s, -(y - h / 2) * s);
  f(q);
  q.globalCompositeOperation = "source-in";
  const X = x - w / 2 - 60 + (w + 120) * k,
    G = q.createLinearGradient(X - 46, y - 20, X + 46, y + 20);
  G.addColorStop(0, "rgba(255,250,225,0)");
  G.addColorStop(0.5, "rgba(255,250,225,.95)");
  G.addColorStop(1, "rgba(255,250,225,0)");
  q.fillStyle = G;
  q.fillRect(x - w / 2, y - h / 2, w, h);
  g.drawImage(SH, x - w / 2, y - h / 2, W / s, H / s);
};
const tuneOf = ({
  bpm = 60,
  ch,
  mel,
  pat = [0, 2, 3, 4, 2, 3, 4, 3],
  drum,
  lead = "pluck",
  bars = 8,
  key = 0,
}) => {
  const N = [],
    b = 60 / bpm;
  for (let i = 0; i < bars; i++) {
    const T = i * 4 * b,
      k = ch[i % ch.length].map((n) => n + key);
    N.push(
      [T, "pad", k[1], 0.22, 4 * b + 0.9],
      [T, "pad", k[2], 0.17, 4 * b + 0.9],
      [T, "pad", k[4], 0.09, 4 * b + 0.9],
    );
    pat.forEach((p, j) =>
      N.push([
        T + (j * 4 * b) / pat.length,
        "pluck",
        k[p] + (j > pat.length / 2 ? 12 : 0),
        j ? 0.12 : 0.2,
        2.4,
      ]),
    );
    if (drum) drum.forEach(([v, q, l]) => N.push([T + q * b, v, 0, l, 0.4]));
  }
  let t = 0;
  for (const [n, l] of mel) {
    if (n != null)
      N.push(
        [
          t * b + 0.02,
          lead,
          n + key,
          lead === "reed" ? 0.16 : 0.3,
          l * b + (lead === "reed" ? 0.05 : 1.4),
        ],
        [t * b + 0.02, "bell", n + key + 12, 0.025, l * b + 0.8],
      );
    t += l;
  }
  return { dur: bars * 4 * b, wet: 0.36, notes: N };
};
const TH = {
  bg: "#3c5226",
  veil: "rgba(40,56,24,.42)",
  edge: "rgba(16,24,8,.5)",
  head: ["#b0283f", "#7a1024", "#a8233a", "#5c0a1a"],
  ink: "#3d2a24",
  halo: "rgba(255,252,245,.85)",
  glow: "255,226,170",
  rule: "rgba(122,16,36,.30)",
  body: { f: "EB Garamond", fb: "serif", wt: 500, lh: 1.22, uz: 0.95, ulh: 1.75 },
  num: { f: "EB Garamond", fb: "serif", wt: 500, z: 38 },
  btn: {
    full: ["#b8324a", "#8c1a30", "#6f0f22", "#97223a"],
    fg2: "#fffaf0",
    rim2: "rgba(255,226,170,.95)",
    bg: "rgba(255,253,247,.95)",
    fg: "#6f0f22",
    rim: "#c79a52",
    sh: "rgba(60,40,20,.35)",
  },
};
const SY = 0.848,
  ROADK = [
    [-400, 195],
    [640, 195],
    [720, 195],
    [930, 36],
    [1390, 36],
    [1640, 354],
    [2090, 354],
    [2290, 120],
    [2440, 95],
    [2640, 295],
    [2840, 95],
    [2990, 150],
    [3080, 195],
    [3400, 195],
  ],
  TOT = 4400,
  TILES = 6,
  STOP = 3058,
  GO = 655;
const fx = (y) => {
  for (let i = 0; i < ROADK.length - 1; i++) {
    const [a, p] = ROADK[i],
      [b, q] = ROADK[i + 1];
    if (y <= b) {
      const t = clamp((y - a) / (b - a));
      return p + (q - p) * t * t * (3 - 2 * t);
    }
  }
  return 195;
};
const carAt = (y, H) => {
  const tgt = y + H * 0.6,
    k = seg(y, 0, 520),
    v = lerp(GO + y * 0.55, tgt, k * k * (3 - 2 * k));
  return min(STOP, max(GO, v));
};
const drawCar = (g, y, z, t, go, hi) => {
  const I = K.img,
    x = fx(y),
    dx = fx(y + 7) - fx(y - 7),
    a = (Math.atan2(dx, 14 / SY) * 180) / PI,
    i = clamp((a + 60) / 4, 0, 30),
    j = round(i),
    b = 0.35 * sin(t * 21);
  if (hi && I.big) {
    g.drawImage(I.big, x - z / 2, y - z / 2 + b * 0.5, z, z);
    return [x, y, 0];
  }
  if (I.car)
    g.drawImage(
      I.car,
      (j % 8) * 360,
      floor(j / 8) * 360,
      360,
      360,
      x - z / 2,
      y - z / 2 + b * (go ? 1 : 0.4),
      z,
      z,
    );
  return [x, y, a];
};
/* ---------- the drive: garden, road, courts and car, drawn for the scroll position ---------- */
const GOLD = ["#ab7f38", "#7a5620", "#ad823c", "#5f4216"],
  SCRIPT = { fb: "cursive", lh: 1, f: "Mea Culpa" };
const sprig = sprigIn("rgba(190,145,70,.9)", "rgba(80,110,60,.85)", "#b0283f");
const TOOL = {
  bg: "rgba(255,253,247,.96)",
  fg: "#6f0f22",
  rim: "#d0a968",
  f: "EB Garamond",
  wt: 500,
  z: 18,
};
const FACES = [
  '1em "Mea Culpa"',
  '500 1em "EB Garamond"',
  'italic 500 1em "EB Garamond"',
  '1em "Noto Nastaliq Urdu"',
];
const W = {
  of: ["The barat of", "تقریبِ بارات"],
  and: ["and", "اور"],
  sub: ["Ride along with us", "ہمارے ساتھ چلیے"],
  scr: ["Scroll", "نیچے دیکھیں"],
  save: ["InshaAllah", "ان شاء اللہ"],
  until: ["until the barat departs", "بارات کی روانگی میں باقی وقت"],
  map: ["Directions", "راستہ"],
  cal: ["Add to calendar", "کیلنڈر"],
  q: ["Will you join us?", "کیا آپ تشریف لائیں گے؟"],
  yes: ["Yes, InshaAllah", "جی، ان شاء اللہ"],
  no: ["Sorry, we can’t", "معذرت، نہیں آ سکیں گے"],
};
const OPEN_FOR = 6.6;
const SFX = [
  [0, "whoosh", 0, 0.12, 3.4],
  [2.9, "bell", 14, 0.14, 1.6],
  [3.2, "bell", 18, 0.13, 1.6],
  [3.5, "bell", 21, 0.12, 1.9],
];
const TUNE = tuneOf({
  bpm: 84,
  bars: 8,
  key: 2,
  ch: [
    [-12, -5, 0, 4, 7],
    [-15, -8, -3, 4, 9],
    [-7, 0, 5, 9, 12],
    [-10, -5, -1, 2, 7],
  ],
  pat: [0, 3, 2, 3, 1, 3, 4, 3],
  mel: [
    [4, 1],
    [7, 1],
    [12, 1.5],
    [11, 0.5],
    [9, 1],
    [4, 1],
    [7, 2],
    [5, 1],
    [9, 1],
    [12, 1],
    [9, 1],
    [7, 3],
    [null, 1],
    [12, 1],
    [11, 0.5],
    [9, 0.5],
    [7, 1],
    [4, 1],
    [9, 1],
    [7, 0.5],
    [5, 0.5],
    [4, 2],
    [5, 1],
    [4, 1],
    [2, 1],
    [5, 1],
    [4, 1],
    [2, 1],
    [0, 2],
  ],
});
const words = (D) => [
  [
    "h1",
    [`The barat of ${D.groom[0]} and ${D.bride[0]}`, `${D.groom[1]} اور ${D.bride[1]} کی بارات`],
  ],
  ["p", dear()],
  ["p", D.hosts],
  ["p", D.invite],
  ["p", [`${D.groom[0]} ${D.groomFamilyName[0]}`, `${D.groom[1]} ${D.groomFamilyName[1]}`]],
  ["p", D.weds],
  ["p", D.brideFull],
  ["p", D.brideParents],
  ["h2", W.save],
  ["p", D.fullDate],
  ["p", D.yearAndTime],
  ...D.stops.flat().map((x) => ["p", x]),
  ["p", D.venueName || D.city],
  ["h2", W.q],
  ["p", D.replyNote],
  ["p", D.closing],
  ["p", D.family],
];
const layoutOf = (D) => ({
  len: TOT - 20,
  hot: [
    ...(D.mapsLink
      ? [
          { k: "map", x: 64, y: 3606, w: 116, h: 46 },
          { k: "cal", x: 188, y: 3606, w: 138, h: 46 },
        ]
      : [{ k: "cal", x: 115, y: 3606, w: 160, h: 46 }]),
    { k: "yes", x: 62, y: 3830, w: 266, h: 52 },
    { k: "no", x: 62, y: 3894, w: 266, h: 52 },
  ],
});
/* the scene keeps to a phone's width; wide screens get a quiet backdrop */
const frame = (g, s, f) => {
  const { V, x0, x1 } = s;
  box(g, x0, 0, x1 - x0, V, TH.bg);
  g.save();
  g.beginPath();
  g.rect(0, 0, 390, V);
  g.clip();
  f();
  g.restore();
  if (x1 - x0 > 392)
    for (const m of [0, 1])
      box(
        g,
        m ? 390 : -30,
        0,
        30,
        V,
        lin(g, m ? 390 : 0, 0, m ? 420 : -30, 0, TH.edge, "rgba(0,0,0,0)"),
      );
};
/* text rises into place as its line scrolls into view */
const comer = (g, s) => (yy, f) => {
  const { V, y } = s,
    a = ease(clamp(max((y + V * 0.93 - yy) / (V * 0.17), (y - (s.len - V - 130)) / 110)));
  if (a <= 0 || yy - 200 > y + V || yy + 280 < y) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(0, 16 * (1 - a));
  f();
  g.restore();
};
/* the first court: the two names, written as the car sets off */
const names = (g, H, V, o, t, D) => {
  if (o < 2.2) return;
  const u = K.lang === "ur",
    IT = { ...TH.body, it: 1 },
    c = V / 2 + min(14, (H - 690) * 0.1),
    z = u ? 46 : 62,
    bw = 276,
    a = (p, q) => ease(seg(o, p, q)),
    y1 = c - (u ? 36 : 42),
    y2 = c + (u ? 84 : 80);
  fadeAt(g, seg(o, 2.3, 3.1), () =>
    BT(g, W.of, 195, c - (u ? 116 : 112), { ...IT, z: u ? 23 : 25, w: 250, h: 40 }),
  );
  pen(g, D.groom, 195, y1, a(2.7, 3.6), { ...SCRIPT, z, bw });
  fadeAt(g, seg(o, 3.4, 4.1), () =>
    GT(g, W.and, 195, c + (u ? 18 : 13), { ...IT, z: u ? 23 : 25 }),
  );
  pen(g, D.bride, 195, y2, a(3.6, 4.6), { ...SCRIPT, z, bw });
  if (o > 5)
    for (const [n, yy, d] of [
      [D.groom, y1, 0],
      [D.bride, y2, 0.35],
    ])
      gleam(g, 195, yy - z * 0.25, 300, z * 2, ((o - 5.2 - d) % 6) / 1.5, (q) =>
        GT(q, n, 195, yy, { ...SCRIPT, z, bw, w: bw - 30 }),
      );
  fadeAt(g, seg(o, 4.4, 5.2), () => {
    sprig(g, 195, c + (u ? 128 : 117));
    BT(g, W.sub, 195, c + (u ? 162 : 149), { ...IT, z: u ? 18 : 20.5, w: 240, h: 60 });
  });
  fadeAt(g, seg(o, 5.4, 6.2), () => {
    const q = c + (u ? 212 : 204);
    BT(g, W.scr, 195, q, { ...IT, z: 20, w: 120, h: 30 });
    chevron(g, 195, q + 14, t, TH.head[1]);
  });
};
/* a turning gold ring, only if the guest taps before the garden has arrived */
const drawWaiting = (g, x, y, t) => {
  g.save();
  g.lineCap = "round";
  g.beginPath();
  g.arc(x, y, 18, 0, TAU);
  line(g, "rgba(255,244,214,.3)", 2.5);
  g.beginPath();
  g.arc(x, y, 18, t * 5, t * 5 + 1.6);
  line(g, "#f0d9a0", 2.5);
  g.restore();
};
const drawDrive = (g, s, D) => {
  const { V, H, o, t, y } = s,
    w = W,
    u = K.lang === "ur",
    B = TH.body,
    IT = { ...B, it: 1 },
    SC = SCRIPT,
    I = K.img;
  frame(g, s, () => {
    const k = o < 0 ? 0 : ease(seg(o, 0.3, 3.2)),
      z = lerp(2.5 + 0.02 * sin(t * 0.5), 1, k),
      sy = lerp(V * 0.4, GO - y, k);
    g.save();
    g.translate(195, sy);
    g.scale(z, z);
    g.translate(-195, -GO);
    /* the garden, in tiles */
    const top = GO - sy / z,
      bot = GO + (V - sy) / z,
      th = TOT / TILES;
    for (let i = 0; i < TILES; i++)
      if ((i + 1) * th > top && i * th < bot && I["w" + i])
        g.drawImage(I["w" + i], 0, i * th, 390, th + 0.4);
    if (bot > TOT) box(g, 0, TOT, 390, 200, "#33481f");
    if (top < 0) box(g, 0, -300, 390, 300.5, "#3f5629");
    const yc = o < 0 ? GO : carAt(y, H),
      yp = o < 0 ? GO : carAt(max(0, y - 3), H),
      mv = abs(yc - yp) > 0.1;
    const come = comer(g, s),
      court = (x, y, f) => {
        g.save();
        g.translate(x - 195, y);
        f();
        g.restore();
      };
    if (o > 1.6) {
      if (y < 900) {
        g.save();
        const c = V / 2 + min(14, (H - 690) * 0.1);
        g.translate(0, 302 - c);
        names(g, H, V, o - 2, t, D);
        g.restore();
      }
      /* invitation */
      court(230, 1165, () => {
        const z = u ? 36 : 52,
          N = { ...SC, z, st: GOLD, w: 256 };
        come(985, () =>
          BT(g, dear(), 195, u ? -190 : -186, { ...IT, z: u ? 20 : 22, w: 260, h: 40 }),
        );
        come(1015, () => GT(g, D.hosts, 195, u ? -148 : -150, { ...B, z: u ? 22 : 24, w: 270 }));
        come(1050, () =>
          BT(g, D.invite, 195, u ? -110 : -119, {
            ...IT,
            z: u ? 18.5 : 21,
            w: u ? 240 : 236,
            h: 100,
          }),
        );
        come(1160, () => GT(g, D.groom, 195, u ? -10 : -8, N));
        come(1200, () => GT(g, D.groomFamilyName, 195, u ? 44 : 41, N));
        come(1235, () => BT(g, D.weds, 195, u ? 84 : 73, { ...IT, z: 20, w: 200, h: 34 }));
        come(1285, () => GT(g, D.brideFull, 195, u ? 130 : 122, N));
        come(1320, () => {
          sprig(g, 195, u ? 162 : 151);
          BT(g, D.brideParents, 195, u ? 192 : 181, {
            ...IT,
            z: u ? 17.5 : 20,
            w: 264,
            h: 40,
            one: 1,
          });
        });
      });
      /* date */
      court(160, 1866, () => {
        come(1700, () => GT(g, w.save, 195, -144, { ...SC, z: u ? 34 : 54, w: 260 }));
        come(1820, () =>
          dateRow(
            g,
            { dd: D.day, day: D.weekday, mon2: D.month, tm: D.yearAndTime },
            -44,
            { z: u ? 20 : 21.5 },
            { x: 97, z: 86, ty: u ? 80 : 74 },
          ),
        );
        come(1960, () => {
          g.save();
          g.translate(195, 0);
          g.scale(0.92, 1);
          g.translate(-195, 0);
          count(g, D.departureIso, 104);
          g.restore();
        });
        come(2010, () => BT(g, w.until, 195, u ? 170 : 162, { ...IT, z: 20, w: 240, h: 40 }));
      });
      /* the way there, one court at a time */
      [
        [262, 2436],
        [128, 2640],
        [262, 2842],
      ].forEach(([x, yy], i) =>
        court(x, yy, () =>
          come(yy, () => {
            const [d, a] = D.stops[i];
            GT(g, d, 195, u ? -6 : -4, { ...B, z: u ? 23 : 26, w: 180 });
            BT(g, a, 195, u ? 30 : 26, {
              ...IT,
              z: u ? 17.5 : 21,
              w: 170,
              h: 34,
              one: 1,
              c: "#7a5620",
            });
          }),
        ),
      );
      /* the last court */
      if (y + V > 3400) {
        const h = layoutOf(D).hot,
          by = (n) => h.find((e) => e.k === n);
        come(3560, () => GT(g, D.venueName || D.city, 195, 3552, { ...B, z: u ? 25 : 28, w: 310 }));
        come(3580, () =>
          BT(g, D.fullDate, 195, u ? 3586 : 3582, { ...IT, z: u ? 17.5 : 20.5, w: 290, h: 40 }),
        );
        come(3620, () => {
          if (by("map")) pill(g, by("map"), w.map, 0, { z: 18.5 });
          pill(g, by("cal"), w.cal, 0, { z: 18.5 });
        });
        come(3690, () => sprig(g, 195, 3692));
        come(3740, () =>
          GT(g, w.q, 195, u ? 3744 : 3748, { ...SC, z: u ? 33 : 50, w: 285, st: GOLD }),
        );
        come(3780, () =>
          BT(g, D.replyNote, 195, u ? 3788 : 3788, { ...IT, z: u ? 18.5 : 20.5, w: 300, h: 60 }),
        );
        come(3830, () => pill(g, by("yes"), w.yes, 1));
        come(3894, () => pill(g, by("no"), w.no));
        come(3990, () => sprig(g, 195, 3986));
        come(4030, () =>
          BT(g, D.closing, 195, u ? 4030 : 4024, {
            ...IT,
            z: u ? 18 : 21,
            w: u ? 290 : 250,
            h: 80,
          }),
        );
        come(4120, () => {
          const i = I.seal;
          if (i) {
            g.save();
            g.shadowColor = "rgba(80,55,25,.45)";
            g.shadowBlur = 10 * K.px;
            g.shadowOffsetY = 4 * K.px;
            g.beginPath();
            g.arc(195, 4127, 38, 0, TAU);
            fill(g, "#8a6a2c");
            g.shadowColor = "transparent";
            g.clip();
            /* only the anchor in the middle of the seal, not its "tap to open" rim */
            g.drawImage(i, 102, 101, 310, 310, 195 - 38, 4127 - 38, 76, 76);
            g.restore();
          }
        });
        come(4210, () =>
          GT(
            g,
            [
              `${D.groom[0].replace(/^Lt\. /, "")} and ${D.bride[0].replace(/^Dr\. /, "")}`,
              `${D.groom[1].replace("لیفٹیننٹ ", "")} اور ${D.bride[1].replace("ڈاکٹر ", "")}`,
            ],
            195,
            4218,
            { ...SC, z: u ? 32 : 46, w: 270 },
          ),
        );
        come(4250, () =>
          BT(g, D.family, 195, u ? 4262 : 4250, { ...IT, z: u ? 18 : 20.5, w: 300, h: 40 }),
        );
      }
    }
    /* the car */
    if (yc + 90 > top && yc - 90 < bot) {
      const [x, , a] = drawCar(g, yc, 130, t, mv, z > 1.25);
      if (o >= 0) {
        const on = o < 0.12 ? 0 : o < 0.22 ? 1 : o < 0.34 ? 0.1 : 1,
          q = (a * PI) / 180;
        g.save();
        g.globalCompositeOperation = "lighter";
        for (const m of [-1, 1]) {
          const hx = x + sin(q) * 41 + cos(q) * m * 11.3,
            hy = yc + (cos(q) * 41 - sin(q) * m * 11.3) * SY - 20 * 0.53 - 1;
          spark(g, hx, hy, 17, on * 0.9, "255,228,170");
        }
        g.translate(x + sin(q) * 44, yc + cos(q) * 44 * SY - 8);
        g.rotate(-Math.atan2(sin(q), cos(q) * SY));
        g.globalAlpha = 0.3 * on;
        const G = g.createRadialGradient(0, 0, 4, 0, 0, 92);
        G.addColorStop(0, "rgba(255,232,175,.9)");
        G.addColorStop(1, "rgba(255,225,160,0)");
        g.fillStyle = G;
        for (const m of [-1, 1]) {
          g.beginPath();
          g.moveTo(m * 11, 0);
          g.lineTo(m * 11 - 20, 92);
          g.lineTo(m * 11 + 20, 92);
          g.closePath();
          g.fill();
        }
        g.restore();
      }
      /* petals lifted behind it */
      if (I.petal && o > 3)
        for (let i = 0; i < 14; i++) {
          const r = rnd(i * 7 + 1),
            L = 70 + r() * 70,
            p = ((yc + r() * 300) % L) / L,
            yy = yc - 34 - p * L,
            xx = fx(yy) + (r() - 0.5) * 46 + 8 * sin(p * 9 + i),
            zz = 5 + 5 * r();
          if (yc <= GO + 4) break;
          g.save();
          g.globalAlpha = sin(PI * p) * 0.95;
          g.translate(xx, yy - 16 * sin(PI * p));
          g.rotate(i + p * 7);
          g.scale(1, 0.4 + 0.6 * abs(cos(p * 8 + i)));
          g.drawImage(
            I.petal,
            (i % 3) * 160,
            floor((i / 3) % 2) * 160,
            160,
            160,
            -zz / 2,
            -zz / 2,
            zz,
            zz,
          );
          g.restore();
        }
    }
    g.restore();
    if (o > 3) petalsFall(g, V, o - 2, t, 0, 0);
  });
};

/* ---------- the live page ---------- */
/**
 * Mounts the drive into the page. Nothing moves until open() is called.
 * unlockSound() must run inside a tap, because browsers only start sound from one.
 */
export function mountDrive(
  { canvas: cv, probe, controls, track, start, spots, reader },
  D,
  images,
) {
  const g = cv.getContext("2d"),
    calm = matchMedia("(prefers-reduced-motion:reduce)").matches,
    root = document.documentElement,
    ctl = new AbortController(),
    listen = (el, k, f, o = {}) => el.addEventListener(k, f, { ...o, signal: ctl.signal });
  let last = 0,
    S = 1,
    X = 0,
    H = 700,
    V = 700,
    W0 = 0,
    opened = -1,
    musicOn = false,
    lay,
    dead = false,
    auto = false,
    yy = 0,
    holdTo = 0,
    want = false,
    raf = 0;
  const t0 = performance.now(),
    A = !calm,
    U = D.showUrdu;
  const lang0 = root.lang;
  K.img = {};
  K.store.clear();
  K.lang = "en";
  const view = (now) => ({
    t: (now - t0) / 1000,
    o: opened < 0 ? -1 : calm ? 99 : (now - opened) / 1000,
    y: scrollY / S,
    H,
    V,
    x0: -X / S,
    x1: (W0 - X) / S,
    len: lay.len,
  });
  const spot = (h) => {
    const e = document.createElement(h.href ? "a" : "button");
    if (h.href) {
      e.href = h.href;
      e.target = "_blank";
      e.rel = "noopener";
    } else e.type = "button";
    e.setAttribute("aria-label", L(h.label));
    Object.assign(e.style, {
      left: X + h.x * S + "px",
      top: h.y * S + "px",
      width: h.w * S + "px",
      height: h.h * S + "px",
    });
    if (h.act)
      e.onclick = (ev) => {
        ev.stopPropagation();
        h.act();
      };
    return e;
  };
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");
  const links = (h) => {
    const q = encodeURIComponent,
      at0 = Date.parse(D.departureIso),
      place = (D.venueName ? D.venueName[0] + ", " : "") + D.city[0];
    if (h.k === "map") return { ...h, href: D.mapsLink, label: ["Get directions", "راستہ دیکھیں"] };
    if (h.k === "cal")
      return {
        ...h,
        href:
          "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
          q(`Barat of ${D.groom[0]} and ${D.bride[0]}`) +
          `&dates=${stamp(at0)}/${stamp(at0 + 36e5)}` +
          "&details=" +
          q("Barat departs from Abbottabad towards Rawalpindi at 10:00 AM.") +
          "&location=" +
          q(place),
        label: ["Add to calendar", "کیلنڈر میں شامل کریں"],
      };
    return {
      ...h,
      href: `https://wa.me/${D.whatsapp}?text=` + q(L(D.replies[h.k])),
      label:
        h.k === "yes"
          ? ["We are coming, reply on WhatsApp", "ہم آئیں گے، واٹس ایپ پر جواب دیں"]
          : ["We cannot come, reply on WhatsApp", "ہم نہیں آ سکیں گے، واٹس ایپ پر جواب دیں"],
    };
  };
  /* scroll-for-me: starts after the opening, stops at the first touch */
  const roll = (on) => {
    auto = on;
    yy = scrollY;
    dress();
  };
  const glide = (now, dt) => {
    if (!auto) return;
    if (abs(scrollY - yy) > 6 * S) yy = scrollY;
    if (now < holdTo) return;
    const m = lay.len * S - innerHeight;
    if (yy >= m - 1) {
      roll(false);
      return;
    }
    yy = min(yy + dt * 62 * S, m);
    scrollTo(0, yy);
  };
  for (const k of ["wheel", "touchstart", "mousedown", "keydown"])
    listen(
      window,
      k,
      (e) => {
        if (auto && !controls.contains(e.target)) roll(false);
      },
      { passive: true },
    );
  const dress = () => {
    lay = layoutOf(D);
    root.lang = K.lang;
    track.style.height = (opened < 0 ? H : lay.len) * S + "px";
    spots.replaceChildren(...(opened < 0 ? [] : lay.hot.map((h) => spot(links(h)))));
    controls.replaceChildren(
      ...TOOLS(H, A && opened >= 0, U).map((h) =>
        spot({
          ...h,
          label:
            h.k === "auto"
              ? auto
                ? ["Pause the scrolling", "اسکرول روکیں"]
                : ["Scroll for me", "خود اسکرول کریں"]
              : h.k === "lang"
                ? ["Read in Urdu", "Read in English"]
                : musicOn
                  ? ["Stop the music", "موسیقی بند کریں"]
                  : ["Play the music", "موسیقی چلائیں"],
          act: h.k === "auto" ? () => roll(!auto) : h.k === "lang" ? swap : () => music(!musicOn),
        }),
      ),
    );
    start.style.height = H * S + "px";
    start.setAttribute("aria-label", L(["See the invitation", "دعوت نامہ دیکھیں"]));
    reader.dir = K.lang === "ur" ? "rtl" : "ltr";
    reader.replaceChildren(
      ...words(D).map(([tag, s]) => {
        const e = document.createElement(tag);
        e.textContent = L(s);
        return e;
      }),
    );
  };
  const size = () => {
    const w = root.clientWidth,
      sv = probe.offsetHeight || innerHeight;
    if (w === W0 && abs(sv - H * S) < 80) return;
    W0 = w;
    const full = max(
      sv,
      innerHeight,
      screen.height > innerHeight && w < 600 ? min(screen.height, innerHeight + 140) : 0,
    );
    S = min(w / 390, sv / 690);
    X = (w - 390 * S) / 2;
    H = sv / S;
    V = full / S;
    const d = min(devicePixelRatio || 1, w * full > 9e5 ? 1.5 : 2.5);
    cv.width = round(w * d);
    cv.height = round(full * d);
    cv.style.height = full + "px";
    K.px = S * d;
    K.store.clear();
    dress();
  };
  const paint = (now) => {
    if (dead) return;
    K.now = Date.now();
    g.setTransform(K.px, 0, 0, K.px, (X * K.px) / S, 0);
    g.save();
    drawDrive(g, view(now), D);
    g.restore();
    if (want) drawWaiting(g, 195, H / 2, now / 1000);
    if (opened >= 0) drawTools(g, TOOL, musicOn, H, A, auto, U);
    glide(now, min(0.05, (now - last) / 1000));
    last = now;
    if (!document.hidden) raf = requestAnimationFrame(paint);
  };
  const swap = () => {
    K.lang = K.lang === "ur" ? "en" : "ur";
    K.store.clear();
    dress();
    controls.firstChild.focus({ preventScroll: true });
  };
  let ac, loop, intro, node, once;
  const sound = () => {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
  };
  const clip = (d) => {
    const b = ac.createBuffer(1, d.length, SR);
    b.copyToChannel(d, 0);
    const n = ac.createBufferSource();
    n.buffer = b;
    n.connect(ac.destination);
    return n;
  };
  /* worked out ahead of time, so the opening never stutters */
  const compose = () => {
    intro = intro || synth(SFX, OPEN_FOR + 2, false);
    loop = loop || synth(TUNE.notes, TUNE.dur, true, TUNE.wet);
  };
  const music = (on, wait = 0) => {
    musicOn = on;
    try {
      if (on) {
        sound();
        compose();
        node && node.stop();
        node = clip(loop);
        node.loop = true;
        node.start(ac.currentTime + wait);
      } else {
        node && node.stop();
        once && once.stop();
        node = once = null;
      }
    } catch {
      /* no sound here: the card works without it */
    }
    dress();
  };
  /* the drive can set off with these; the rest of the road arrives while it rolls */
  const FIRST = ["w0", "big", "car", "w1"];
  const ready = () => FIRST.every((k) => K.img[k]);
  const open = () => {
    if (opened >= 0 || dead) return;
    if (!ready()) {
      want = true;
      return;
    }
    scrollTo(0, 0);
    if (A) {
      auto = true;
      holdTo = performance.now() + OPEN_FOR * 1000 + 1400;
      yy = 0;
    }
    opened = performance.now();
    try {
      sound();
      compose();
      once = clip(intro);
      once.start();
    } catch {
      /* silent opening */
    }
    music(true, 0.5);
  };
  start.onclick = () => {
    if (opened < 0) return;
    if (A) roll(!auto);
    else scrollTo({ top: H * S });
  };
  /* add #guest-name to the link to greet a guest by name */
  const guest = () => {
    const h = location.hash.slice(1);
    K.guest = /^[a-z][a-z0-9-]{1,40}$/i.test(h)
      ? h
          .split("-")
          .map((w) => w && w[0].toUpperCase() + w.slice(1))
          .join(" ")
      : "";
    K.store.clear();
    if (lay) dress();
  };
  listen(window, "hashchange", guest);
  guest();
  listen(document, "visibilitychange", () => {
    if (document.hidden) {
      if (ac) ac.suspend();
    } else {
      if (ac && musicOn) ac.resume();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(paint);
    }
  });
  const ro = new ResizeObserver(size);
  ro.observe(probe);
  listen(window, "resize", size);
  size();
  const fetchImage = (k) =>
    new Promise((done) => {
      const src = images[k],
        i = new Image();
      let tries = 0;
      i.onload = () => {
        done();
        if (dead) return;
        K.img[k] = i;
        K.store.clear();
        if (want && ready()) {
          want = false;
          open();
        }
      };
      i.onerror = () => {
        done();
        if (!dead && tries++ < 5)
          setTimeout(() => {
            i.src = src + (src.startsWith("data:") ? "" : "?" + tries);
          }, 900 * tries);
      };
      i.src = src;
    });
  let loading = false,
    idle = 0;
  /* called once the cover is showing, so the cover never waits for the interior */
  const load = () => {
    if (loading || dead) return;
    loading = true;
    idle = setTimeout(() => {
      if (!dead) compose();
    }, 1200);
    Promise.all(FIRST.map(fetchImage)).then(() => {
      if (!dead)
        Object.keys(images)
          .filter((k) => !FIRST.includes(k))
          .forEach(fetchImage);
    });
  };
  raf = requestAnimationFrame(paint);
  /* the card is drawn text, so draw it again once each typeface has arrived */
  const say =
    [...words(D).map((w) => w[1]), ...Object.values(W)].flat().join(" ") +
    " 0123456789 &" +
    UD +
    UNITS.flat().join("");
  Promise.all(FACES.map((f) => document.fonts.load(f, say).catch(() => 0))).then(() =>
    K.store.clear(),
  );
  listen(document.fonts, "loadingdone", () => K.store.clear());
  return {
    open,
    load,
    unlockSound() {
      try {
        sound();
      } catch {
        /* no sound here */
      }
    },
    destroy() {
      dead = true;
      ctl.abort();
      ro.disconnect();
      clearTimeout(idle);
      cancelAnimationFrame(raf);
      root.lang = lang0;
      if (ac) ac.close();
    },
  };
}
