/* 公共工具：取色、随机数、坐标轴、滑块、播放器。所有实验共用，挂在全局变量 DL 上。 */
const DL = (() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fx = (v, d = 2) => {
    if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '–';
    if (Math.abs(v) >= 1e5) { const e = Math.floor(Math.log10(Math.abs(v))); return fx(v / 10 ** e, 1) + '×10' + sup(e); }
    const s = v.toFixed(d);
    return (+s === 0 ? s.replace('-', '') : s).replace('-', '−');
  };
  const sup = n => String(n).replace(/./g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] ?? '⁻');
  const paren = (v, d) => v < 0 ? `(${fx(v, d)})` : fx(v, d);

  /* ---------- 取色：画布要用真实的 RGB，这里从 CSS 变量换算 ---------- */
  const probe = document.createElement('i');
  probe.hidden = true;
  let cache = {};
  const rgb = name => cache[name] ??= (() => {
    if (!probe.isConnected) document.body.append(probe);
    probe.style.color = `var(${name})`;
    return getComputedStyle(probe).color.match(/[\d.]+/g).slice(0, 3).map(Number);
  })();
  const mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);

  /* ---------- 可复现的随机数 ---------- */
  const rng = seed => {
    let s = seed >>> 0;
    const u = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    u.normal = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
    return u;
  };

  /* ---------- 重画：尺寸或主题变化时自动调用 ---------- */
  const draws = new Map();
  const sizeWatch = new ResizeObserver(es => es.forEach(e => e.contentRect.width && draws.get(e.target)?.()));
  const onDraw = (el, fn) => { draws.set(el, fn); sizeWatch.observe(el); };
  const redrawAll = () => { cache = {}; draws.forEach((fn, el) => el.clientWidth && fn()); };
  new MutationObserver(redrawAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redrawAll);

  /* ---------- SVG 坐标系 ---------- */
  const ticks = (a, b, n = 5) => {
    const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p;
    const st = p * (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10), out = [];
    for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6; v += st) out.push(Math.abs(v) < st * 1e-6 ? 0 : +v.toPrecision(10));
    return out;
  };
  const plot = (svg, o) => {
    const W = svg.clientWidth, H = svg.clientHeight, { x0, x1, y0, y1, l = 40, r = 14, t = 26, b = 34 } = o;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const X = v => l + (v - x0) / (x1 - x0) * (W - l - r), Y = v => H - b - (v - y0) / (y1 - y0) * (H - t - b);
    const line = (pts, attr) => `<polyline fill="none" stroke-linejoin="round" stroke-linecap="round" points="${pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" ${attr}/>`;
    return {
      W, H, X, Y, l, r, t, b, line,
      ix: px => x0 + (px - l) / (W - l - r) * (x1 - x0), iy: py => y0 + (H - b - py) / (H - t - b) * (y1 - y0),
      axes({ xt = ticks(x0, x1, W < 420 ? 4 : 7), yt = ticks(y0, y1, 4), xl = '', yl = '', fmtX = v => String(v).replace('-', '−'), fmtY = fmtX } = {}) {
        return `<g class="ax">${yt.map(v => `<path d="M${l} ${Y(v)}H${W - r}"/><text x="${l - 7}" y="${Y(v) + 4}" text-anchor="end">${fmtY(v)}</text>`).join('')}`
          + xt.map(v => `<path d="M${X(v)} ${t}V${H - b}"/><text x="${X(v)}" y="${H - b + 17}" text-anchor="middle">${fmtX(v)}</text>`).join('')
          + `<path class="base" d="M${l} ${H - b}H${W - r}"/>`
          + (xl ? `<text class="name" x="${W - r}" y="${H - 2}" text-anchor="end">${xl}</text>` : '')
          + (yl ? `<text class="name" x="2" y="13">${yl}</text>` : '') + '</g>';
      },
    };
  };
  const label = (x, y, s, attr = '') => `<text class="lb" x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${attr}>${s}</text>`;
  const arrow = (x1, y1, x2, y2, color, w = 2.5) => {
    const d = Math.hypot(x2 - x1, y2 - y1);
    if (d < 3) return '';
    const ux = (x2 - x1) / d, uy = (y2 - y1) / d, h = Math.min(11, d * .6), bx = x2 - ux * h, by = y2 - uy * h;
    return `<path d="M${x1} ${y1}L${bx} ${by}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="M${x2} ${y2}L${bx - uy * h * .5} ${by + ux * h * .5}L${bx + uy * h * .5} ${by - ux * h * .5}Z" fill="${color}"/>`;
  };
  /* 指针在 SVG 里的坐标 */
  const at = (svg, e) => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  /* 拖动：down 返回 false 表示不接管，页面照常滚动 */
  const drag = (svg, down, move, up) => {
    let on = false;
    svg.addEventListener('pointerdown', e => { if (down(...at(svg, e), e) === false) return; on = true; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
    svg.addEventListener('pointermove', e => on && move(...at(svg, e), e));
    for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { if (on) { on = false; up?.(); } });
  };

  /* ---------- 画布 ---------- */
  const canvas = (cv, maxDpr = 2) => {
    const d = Math.min(devicePixelRatio || 1, maxDpr), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    return { c: cv.getContext('2d'), W, H, d };
  };
  /* 等深线图：f(x,y) 越小颜色越深 */
  const terrain = (cv, pl, f, levels) => {
    const { c, d } = canvas(cv), w = cv.width, h = cv.height, img = c.createImageData(w, h);
    const hi = rgb('--shoal'), lo = rgb('--deep'), ln = rgb('--contour'), n = levels.length, band = new Uint8Array(w * h);
    const cols = Array.from({ length: n + 1 }, (_, i) => mix(lo, hi, i / n));
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      const v = f(pl.ix(i / d), pl.iy(j / d)); let b = 0;
      while (b < n && v > levels[b]) b++;
      band[k] = b;
    }
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      const edge = i && band[k] !== band[k - 1] || j && band[k] !== band[k - w], col = edge ? ln : cols[band[k]];
      img.data.set([col[0], col[1], col[2], 255], k * 4);
    }
    c.putImageData(img, 0, 0);
  };

  /* ---------- 控件 ---------- */
  const slider = (id, { map = v => v, fmt = v => fx(v), on = () => {} } = {}) => {
    const el = $(id), out = $(id + '-o');
    const show = () => { const s = fmt(map(+el.value)); if (out) out.textContent = s; el.setAttribute('aria-valuetext', s); };
    el.addEventListener('input', () => { show(); on(map(+el.value)); });
    show();
    return { el, get v() { return map(+el.value); }, set raw(v) { el.value = v; show(); }, get raw() { return +el.value; }, show };
  };
  const radio = (name, on = () => {}) => {
    const els = [...document.getElementsByName(name)];
    els.forEach(e => e.addEventListener('change', () => e.checked && on(e.value)));
    return { get v() { return els.find(e => e.checked).value; }, set v(x) { els.find(e => e.value === x).checked = true; } };
  };
  const check = (id, on = () => {}) => { const el = $(id); el.addEventListener('change', () => on(el.checked)); return { get v() { return el.checked; }, set v(x) { el.checked = x; } }; };

  /* ---------- 播放器：换章节或切到后台时自动停 ---------- */
  const players = new Set();
  const player = (btn, tick, { fps = 60, play = '播放', stop = '暂停', before } = {}) => {
    const el = $(btn); let id = 0, last = 0;
    const p = {
      get on() { return !!id; },
      start() { if (id) return; if (before?.() === false) return; last = 0; id = requestAnimationFrame(run); el.textContent = stop; el.classList.add('on'); },
      stop() { cancelAnimationFrame(id); id = 0; el.textContent = play; el.classList.remove('on'); },
    };
    const run = t => { id = requestAnimationFrame(run); if (t - last < 1000 / fps - 2) return; last = t; if (tick() === false) p.stop(); };
    el.textContent = play; el.addEventListener('click', () => p.on ? p.stop() : p.start());
    players.add(p);
    return p;
  };
  const stopAll = () => players.forEach(p => p.stop());
  document.addEventListener('visibilitychange', () => document.hidden && stopAll());

  /* “试试看”按钮 */
  const tries = (name, map) => document.querySelectorAll(`[data-try^="${name}:"]`).forEach(b => b.addEventListener('click', () => {
    map[b.dataset.try.split(':')[1]]();
    const lab = b.closest('.lab'), r = lab.querySelector('.sheet').getBoundingClientRect();
    if (r.top < 60 || r.top > innerHeight * .6) lab.querySelector('.sheet').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }));

  /* ---------- 小测验 ---------- */
  const quiz = (id, qs) => {
    const box = $(id);
    box.innerHTML = qs.map((q, i) => `<fieldset class="q"><legend>${q.q}</legend>${q.a.map((a, j) => `<button type="button" id="${id}-${i}-${j}" data-i="${i}" data-j="${j}">${a}</button>`).join('')}<p class="why" role="status"></p></fieldset>`).join('');
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const q = qs[b.dataset.i], ok = +b.dataset.j === q.ok, f = b.closest('.q');
      f.querySelectorAll('button').forEach(x => x.className = '');
      b.className = ok ? 'yes' : 'no';
      f.querySelector('.why').innerHTML = `<b>${ok ? '对。' : '再想想。'}</b>${ok ? q.why : q.hint}`;
    });
  };

  const chapters = {};
  return { $, clamp, fx, sup, paren, rgb, mix, rng, onDraw, redrawAll, ticks, plot, label, arrow, at, drag, canvas, terrain, slider, radio, check, player, stopAll, tries, quiz, chapters };
})();
