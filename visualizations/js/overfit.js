/* 第二章：过拟合 */
{
  const { $, fx, clamp, plot, label, slider, radio, check, player, drag, onDraw, rng } = DL;
  const truth = x => Math.sin(4 * x + .5) * .8 + .3 * x;
  const SX = Array.from({ length: 161 }, (_, i) => -1 + i / 80);

  /* ---------- 多项式拟合：用勒让德多项式作基底，数值上更稳 ---------- */
  const basis = (x, d) => { const p = [1, x]; for (let k = 1; k < d; k++) p.push(((2 * k + 1) * x * p[k] - k * p[k - 1]) / (k + 1)); return p.slice(0, d + 1); };
  const fit = (xs, ys, d, lam) => {
    const n = d + 1, A = Array.from({ length: n }, () => new Float64Array(n + 1)), N = xs.length;
    for (let i = 0; i < N; i++) { const p = basis(xs[i], d); for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) A[a][b] += p[a] * p[b] / N; A[a][n] += p[a] * ys[i] / N; } }
    for (let a = 0; a < n; a++) A[a][a] += (a ? lam : 0) + 1e-10;
    for (let c = 0; c < n; c++) { // 列主元高斯消元
      let m = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
      [A[c], A[m]] = [A[m], A[c]];
      for (let r = c + 1; r < n; r++) { const q = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= q * A[c][k]; }
    }
    const w = new Float64Array(n);
    for (let c = n - 1; c >= 0; c--) { let s = A[c][n]; for (let k = c + 1; k < n; k++) s -= A[c][k] * w[k]; w[c] = s / A[c][c]; }
    return x => basis(x, d).reduce((s, p, i) => s + p * w[i], 0);
  };
  const rmse = (f, xs, ys) => Math.sqrt(xs.reduce((s, x, i) => s + (f(x) - ys[i]) ** 2, 0) / xs.length);
  const sampleX = (n, r) => Array.from({ length: n }, (_, i) => -1 + 2 * (i + .15 + .7 * r()) / n);

  const fitPlot = (svg, h) => {
    const pl = plot(svg, { x0: -1.05, x1: 1.05, y0: -2, y1: 2, l: 32 });
    svg.innerHTML = `<defs><clipPath id="${svg.id}k"><rect x="32" y="26" width="${pl.W - 46}" height="${pl.H - 60}"/></clipPath></defs>${pl.axes({ xl: 'x', yl: 'y', xt: [-1, -.5, 0, .5, 1] })}<g clip-path="url(#${svg.id}k)">${h(pl)}</g>`;
    return pl;
  };
  const dots = (pl, xs, ys, attr, r) => xs.map((x, i) => `<circle cx="${pl.X(x).toFixed(1)}" cy="${pl.Y(ys[i]).toFixed(1)}" r="${r}" ${attr}/>`).join('');
  const truthLine = pl => pl.line(SX.map(x => [x, truth(x)]), 'stroke="var(--ink)" stroke-width="2" stroke-dasharray="2 6"');

  /* ========== 实验 1 ========== */
  const GOOD = 12; let seed = GOOD, xs, ys, noise, vx, vy, errs, base;
  const make = () => {
    const r = rng(seed), n = n1.v, s = s1.v;
    xs = sampleX(n, r); noise = xs.map(() => r.normal()); ys = xs.map((x, i) => truth(x) + s * noise[i]);
    const q = rng(seed + 1000); vx = sampleX(200, q); vy = vx.map(x => truth(x) + s * q.normal());
    base = null; calc();
  };
  const calc = () => { errs = Array.from({ length: 13 }, (_, d) => { const f = fit(xs, ys, d, l1.v); return { f, tr: rmse(f, xs, ys), va: rmse(f, vx, vy) }; }); draw1(); };
  const d1 = slider('o1-d', { fmt: v => v + ' 次', on: () => draw1() });
  const n1 = slider('o1-n', { fmt: v => v + ' 个', on: () => make() });
  const s1 = slider('o1-s', { on: () => make() });
  const l1 = slider('o1-l', { map: v => v <= -5.95 ? 0 : 10 ** v, fmt: v => v ? v < .001 ? v.toExponential(0).replace(/e-(\d)/, (_, k) => '×10' + DL.sup('-' + k)) : fx(v, v < .1 ? 3 : 2) : '不用', on: () => calc() });
  const cT = check('o1-true', () => draw1()), cV = check('o1-val', () => draw1());
  let p1, pe;
  /* 误差曲线：两条线；lin 为真时用普通纵轴，否则用对数纵轴 */
  const errPlot = (svg, o) => {
    const lo = o.lin ? 0 : -1.6, hi = o.lin ? .9 : .7, lg = v => o.lin ? Math.min(v, hi) : Math.log10(clamp(v, 10 ** lo, 10 ** hi)), pl = plot(svg, { x0: o.x0, x1: o.x1, y0: lo, y1: hi, l: 38, r: 16 });
    const yt = o.lin ? [0, .2, .4, .6, .8] : [.03, .1, .3, 1, 3].map(Math.log10), last = o.rows.at(-1), ya = pl.Y(lg(last.tr)), yb = pl.Y(lg(last.va)), gap = Math.abs(ya - yb) < 18 ? 9 : 0;
    svg.innerHTML = pl.axes({ xl: o.xl, yl: o.lin ? '误差' : '误差（对数）', yt, fmtY: v => String(o.lin ? v : +(10 ** v).toPrecision(1)), xt: o.xt, fmtX: o.fmtX })
      + `<path d="M${pl.X(o.at)} 26V${pl.H - 34}" stroke="var(--hl)" stroke-width="9" opacity=".75"/>`
      + (o.best != null ? `<path d="M${pl.X(o.best)} 26V${pl.H - 34}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/>` : '')
      + pl.line(o.rows.map(r => [r.x, lg(r.tr)]), 'stroke="var(--blue)" stroke-width="2.5"') + pl.line(o.rows.map(r => [r.x, lg(r.va)]), 'stroke="var(--red)" stroke-width="2.5"')
      + [['tr', '--blue'], ['va', '--red']].map(([k, c]) => `<circle cx="${pl.X(o.cur.x)}" cy="${pl.Y(lg(o.cur[k]))}" r="6" fill="var(${c})" stroke="var(--paper)" stroke-width="2"/>`).join('')
      + label(pl.W - 18, clamp(yb - 10 - gap, 62, pl.H - 46), '验证误差', 'text-anchor="end"') + label(pl.W - 18, clamp(ya + (ya > yb ? 20 : -10) , 40, pl.H - 42), '训练误差', 'text-anchor="end"')
      + (o.best != null ? label(pl.X(o.best) + (pl.X(o.best) > pl.W * .6 ? -6 : 6), 42, '验证误差最低', pl.X(o.best) > pl.W * .6 ? 'text-anchor="end"' : '') : '');
    return pl;
  };
  const draw1 = () => {
    if (!errs || !$('o1').clientWidth) return;
    const d = d1.v, e = errs[d], best = errs.reduce((b, q, i) => q.va < errs[b].va ? i : b, 0);
    p1 = fitPlot($('o1'), pl => (cV.v ? dots(pl, vx, vy, 'fill="var(--red)" opacity=".4"', 3) : '') + (cT.v ? truthLine(pl) : '')
      + pl.line(SX.map(x => [x, clamp(e.f(x), -9, 9)]), 'stroke="var(--blue)" stroke-width="3"') + dots(pl, xs, ys, 'class="grab" fill="var(--hl)" stroke="var(--ink)" stroke-width="2"', n1.v > 40 ? 5 : 7));
    pe = errPlot($('o1-e'), { x0: 0, x1: 12, xt: [0, 2, 4, 6, 8, 10, 12], xl: '多项式次数', at: d, best, rows: errs.map((q, i) => ({ x: i, ...q })), cur: { x: d, ...e } });
    const ok = e.va <= errs[best].va * 1.25, gap = e.va > e.tr * 2.2;
    const v = ok ? gap ? '接近最佳，但训练误差明显偏低，开始有过拟合的迹象' : '拟合得合适' : d < best ? '欠拟合：模型太简单' : '过拟合：训练点记得很熟，新数据却不准';
    $('o1-read').innerHTML = `训练误差 <b class="u">${fx(e.tr, 3)}</b>，验证误差 <b class="r">${fx(e.va, 3)}</b>（噪声本身就有 ${fx(s1.v)}，再好的模型大约也只能降到这里）。<mark>${v}</mark>`;
  };
  $('o1-new').onclick = () => { seed++; make(); };
  let hold = -1;
  drag($('o1'), (x, y) => {
    hold = xs.reduce((b, q, i) => Math.hypot(p1.X(q) - x, p1.Y(ys[i]) - y) < Math.hypot(p1.X(xs[b]) - x, p1.Y(ys[b]) - y) ? i : b, 0);
    if (Math.hypot(p1.X(xs[hold]) - x, p1.Y(ys[hold]) - y) > 26) return false;
  }, (x, y) => { ys[hold] = clamp(p1.iy(y), -2, 2); calc(); });
  $('o1-e').classList.add('pick');
  $('o1-e').addEventListener('click', e => { d1.raw = clamp(Math.round(pe.ix(DL.at($('o1-e'), e)[0])), 0, 12); draw1(); });
  const go1 = (d, n, l) => { seed = GOOD; d1.raw = d; n1.raw = n; s1.raw = .24; l1.raw = l; make(); };
  DL.tries('o1', { under: () => go1(1, 14, -6), good: () => go1(5, 14, -6), over: () => go1(11, 14, -6), data: () => go1(11, 80, -6), ridge: () => go1(11, 14, -2.4) });

  /* ========== 实验 2：偏差与方差 ========== */
  const RUNS = 40, SIG = .3, GX = Array.from({ length: 61 }, (_, i) => -.95 + 1.9 * i / 60);
  let tab;
  const calc2 = () => {
    const r = rng(99), n = n2.v, x = Array.from({ length: n }, (_, i) => -1 + 2 * (i + .5) / n), sets = Array.from({ length: RUNS }, () => x.map(v => truth(v) + SIG * r.normal()));
    tab = Array.from({ length: 13 }, (_, d) => {
      const fs = sets.map(y => fit(x, y, d, 0)); let bias = 0, vari = 0;
      for (const g of GX) { const v = fs.map(f => f(g)), m = v.reduce((a, b) => a + b) / RUNS; bias += (m - truth(g)) ** 2 / GX.length; vari += v.reduce((a, b) => a + (b - m) ** 2, 0) / (RUNS - 1) / GX.length; }
      return { fs, bias: Math.max(0, bias - vari / RUNS), vari }; // 减去只有 40 批带来的统计误差
    });
    draw2();
  };
  const d2 = slider('o2-d', { fmt: v => v + ' 次', on: () => draw2() }), n2 = slider('o2-n', { fmt: v => v + ' 个', on: () => calc2() });
  let pb;
  const draw2 = () => {
    if (!tab || !$('o2').clientWidth) return;
    const d = d2.v, c = tab[d], mean = x => c.fs.reduce((a, f) => a + f(x), 0) / RUNS;
    fitPlot($('o2'), pl => c.fs.map(f => pl.line(SX.map(x => [x, clamp(f(x), -9, 9)]), 'stroke="var(--blue)" stroke-width="1" opacity=".38"')).join('')
      + pl.line(SX.map(x => [x, mean(x)]), 'stroke="var(--red)" stroke-width="3.5"') + truthLine(pl)
      + label(pl.W - 22, 46, '黑虚线：真实规律', 'text-anchor="end"') + label(pl.W - 22, 66, '红线：40 条的平均', 'text-anchor="end"') + label(pl.W - 22, 86, '蓝线：每批各自的拟合', 'text-anchor="end"'));
    const top = .42, pl = pb = plot($('o2-b'), { x0: -.6, x1: 12.6, y0: 0, y1: top, l: 38 }), w = Math.min(20, (pl.W - 52) / 13.2 - 3);
    $('o2-b').innerHTML = pl.axes({ xl: '多项式次数', yl: '误差的来源（平方）', yt: [0, .1, .2, .3, .4], xt: [0, 2, 4, 6, 8, 10, 12] }) + `<rect x="${pl.X(d) - w / 2 - 4}" y="26" width="${w + 8}" height="${pl.H - 60}" fill="var(--hl)" opacity=".55"/>`
      + tab.map((q, i) => {
        const x = pl.X(i) - w / 2, y0 = pl.Y(0), a = pl.Y(Math.min(q.bias, top)), b = pl.Y(Math.min(q.bias + q.vari, top));
        return `<path d="M${x} ${y0}V${a}H${x + w}V${y0}Z" fill="var(--red)"/>` + (a - b > 2 ? `<path d="M${x} ${a - 2}V${b + 3}q0-3 3-3h${w - 6}q3 0 3 3V${a - 2}Z" fill="var(--blue)"/>` : '');
      }).join('') + `<rect x="${pl.W - 92}" y="34" width="12" height="12" fill="var(--blue)"/>` + label(pl.W - 75, 45, '方差') + `<rect x="${pl.W - 92}" y="56" width="12" height="12" fill="var(--red)"/>` + label(pl.W - 75, 67, '偏差²');
    const best = tab.reduce((b, q, i) => q.bias + q.vari < tab[b].bias + tab[b].vari ? i : b, 0);
    $('o2-read').innerHTML = `${d} 次：偏差² <b class="r">${fx(c.bias, 3)}</b> ＋ 方差 <b class="u">${fx(c.vari, 3)}</b> ＝ <mark>${fx(c.bias + c.vari, 3)}</mark>。总和最小的是 ${best} 次。`;
  };
  $('o2-b').classList.add('pick');
  $('o2-b').addEventListener('click', e => { d2.raw = clamp(Math.round(pb.ix(DL.at($('o2-b'), e)[0])), 0, 12); draw2(); });
  const go2 = d => { d2.raw = d; n2.raw = 16; calc2(); };
  DL.tries('o2', { low: () => go2(1), mid: () => go2(5), high: () => go2(12) });

  /* ========== 实验 3：早停 ========== */
  const SNAP = 120, LAST = 6000, stepOf = i => 5 * i + Math.round((LAST - 5 * SNAP) * (i / SNAP) ** 2 / 5) * 5; // 存档前密后疏，因为前面变化快
  let run3, d3;
  const data3 = () => { const r = rng(3), x = sampleX(12, r), y = x.map(v => truth(v) + .4 * r.normal()), q = rng(77), a = sampleX(200, q), b = a.map(v => truth(v) + .4 * q.normal()); return { x, y, a, b }; };
  /* 一个隐藏层的网络：y = Σ v·tanh(w·x + b) + c，Adam 训练，权重衰减加在 w 和 v 上 */
  const train3 = (H, wd) => {
    const { x, y } = d3, r = rng(4), P = new Float64Array(3 * H + 1), M = P.map(() => 0), S = P.map(() => 0), n = x.length;
    for (let i = 0; i < H; i++) { const s = 1 + 10 * r(); P[i] = s * (r() < .5 ? -1 : 1); P[H + i] = -P[i] * (2 * r() - 1); P[2 * H + i] = .1 * r.normal() / Math.sqrt(H); }
    const pred = (p, v) => { let s = p[3 * H]; for (let i = 0; i < H; i++) s += p[2 * H + i] * Math.tanh(p[i] * v + p[H + i]); return s; };
    const snaps = [P.slice()], marks = new Set(Array.from({ length: SNAP }, (_, i) => stepOf(i + 1))), steps = [0], g = new Float64Array(P.length), h = new Float64Array(H);
    for (let t = 1; t <= LAST; t++) {
      g.fill(0);
      for (let k = 0; k < n; k++) {
        let o = P[3 * H]; for (let i = 0; i < H; i++) { h[i] = Math.tanh(P[i] * x[k] + P[H + i]); o += P[2 * H + i] * h[i]; }
        const e = 2 * (o - y[k]) / n; g[3 * H] += e;
        for (let i = 0; i < H; i++) { g[2 * H + i] += e * h[i]; const q = e * P[2 * H + i] * (1 - h[i] * h[i]); g[i] += q * x[k]; g[H + i] += q; }
      }
      for (let i = 0; i < H; i++) { g[i] += wd * .02 * P[i]; g[2 * H + i] += wd * P[2 * H + i]; }
      const a = 1 - .9 ** t, b = 1 - .999 ** t;
      for (let i = 0; i < P.length; i++) { M[i] = .9 * M[i] + .1 * g[i]; S[i] = .999 * S[i] + .001 * g[i] * g[i]; P[i] -= .0004 * (M[i] / a) / (Math.sqrt(S[i] / b) + 1e-8); }
      if (marks.has(t)) { snaps.push(P.slice()); steps.push(t); }
    }
    return snaps.map((p, i) => { const f = v => pred(p, v); return { x: Math.sqrt(steps[i]), step: steps[i], f, tr: rmse(f, d3.x, d3.y), va: rmse(f, d3.a, d3.b) }; });
  };
  const calc3 = () => { d3 ??= data3(); run3 = train3(+h3.v, +w3.v); draw3(); };
  const t3 = slider('o3-t', { map: stepOf, fmt: v => v + ' 步', on: () => { play3.stop(); draw3(); } });
  const h3 = radio('o3h', () => calc3()), w3 = radio('o3w', () => calc3());
  const bestAt = () => run3.reduce((b, q, i) => q.va < run3[b].va ? i : b, 0);
  let pt;
  const draw3 = () => {
    if (!run3 || !$('o3').clientWidth) return;
    const c = run3[t3.raw], b = bestAt();
    fitPlot($('o3'), pl => truthLine(pl) + pl.line(SX.map(x => [x, c.f(x)]), 'stroke="var(--blue)" stroke-width="3"') + dots(pl, d3.x, d3.y, 'fill="var(--hl)" stroke="var(--ink)" stroke-width="2"', 7));
    pt = errPlot($('o3-e'), { lin: true, x0: 0, x1: Math.sqrt(LAST), xt: [0, 300, 1000, 3000, 6000].map(Math.sqrt), fmtX: v => Math.round(v * v), xl: '训练步数（前段放大）', at: c.x, best: run3[b].x, rows: run3, cur: c });
    $('o3-read').innerHTML = `第 ${c.step} 步：训练误差 <b class="u">${fx(c.tr, 3)}</b>，验证误差 <b class="r">${fx(c.va, 3)}</b>。验证误差最低是 ${fx(run3[b].va, 3)}，出现在第 <mark>${run3[b].step}</mark> 步。`;
  };
  const play3 = player('o3-play', () => { if (t3.raw >= SNAP) return false; t3.raw = t3.raw + 1; draw3(); }, { fps: 24, play: '从头播放', before: () => { if (t3.raw >= SNAP) t3.raw = 0; } });
  $('o3-best').onclick = () => { play3.stop(); t3.raw = bestAt(); draw3(); };
  $('o3-e').classList.add('pick');
  $('o3-e').addEventListener('click', e => { play3.stop(); const x = pt.ix(DL.at($('o3-e'), e)[0]); t3.raw = run3.reduce((m, q, i) => Math.abs(q.x - x) < Math.abs(run3[m].x - x) ? i : m, 0); draw3(); });
  const go3 = (w, t) => { play3.stop(); h3.v = '50'; w3.v = w; calc3(); t3.raw = t ?? bestAt(); draw3(); };
  DL.tries('o3', { best: () => go3('0'), end: () => go3('0', SNAP), decay: () => go3('0.15', SNAP) });

  DL.quiz('quiz-o', [
    { q: '训练误差 0.02，验证误差 0.9。这是什么情况？', a: ['欠拟合', '过拟合', '刚刚好'], ok: 1, why: '训练数据上几乎满分，新数据上差很多，说明模型把训练数据背了下来。', hint: '两个误差差得很远时，问题出在哪一边？' },
    { q: '训练误差和验证误差都很高，而且很接近。先试什么？', a: ['加强正则化', '换更灵活的模型，或者训练更久', '收集更多同类数据'], ok: 1, why: '这是欠拟合，模型连训练数据都没学好。限制它只会更糟，加数据也帮不上太多。', hint: '回想一下用直线去拟合波浪形数据的样子。' },
    { q: '为什么不能用测试数据来挑选超参数（比如多项式次数）？', a: ['测试数据太少', '挑选的过程也是一种学习，测试成绩会变得过于乐观', '计算太慢'], ok: 1, why: '反复按测试成绩做选择，等于间接用测试数据训练。所以要另外分出一份验证集来挑选，测试集只在最后用一次。', hint: '如果考前看过考卷，分数还能说明水平吗？' },
  ]);

  onDraw($('o1'), () => errs ? draw1() : make());
  onDraw($('o2'), () => tab ? draw2() : calc2());
  onDraw($('o3'), () => run3 ? draw3() : calc3());
}
