/* 第一章：梯度下降 */
{
  const { $, fx, paren, clamp, plot, label, arrow, slider, radio, check, player, drag, onDraw, rng, terrain } = DL;
  const lrFmt = v => fx(v, v < .1 ? 3 : 2);

  /* ========== 实验 1：一条曲线 ========== */
  const F = {
    bowl: { f: w => .5 * (w - 1) ** 2 + .4, g: w => w - 1, y1: 14 },
    double: { f: w => .05 * w ** 4 - .8 * w * w + .3 * w + 5, g: w => .2 * w ** 3 - 1.6 * w + .3, y1: 14 },
    flat: { f: w => 5 * (1 - Math.exp(-w * w / 2.5)) + .4, g: w => 4 * w * Math.exp(-w * w / 2.5), y1: 7 },
  };
  let path = [-4];
  const lr1 = slider('g1-lr', { map: v => 10 ** v, fmt: lrFmt, on: () => draw1() });
  const kind = radio('g1f', () => { path = [path[0]]; draw1(); });
  const next = w => w - lr1.v * F[kind.v].g(w);
  const step1 = () => {
    const w = path.at(-1);
    if (Math.abs(w) > 60 || path.length > 200) return false;
    path.push(next(w)); draw1();
    return Math.abs(F[kind.v].g(path.at(-1))) > 1e-4;
  };
  let pl1;
  const draw1 = () => {
    const svg = $('g1'), k = F[kind.v], w = path.at(-1), g = k.g(w), L = k.f(w), n = next(w);
    pl1 = plot(svg, { x0: -5, x1: 5, y0: 0, y1: k.y1, l: 34 });
    const { X, Y, W, H, t, b } = pl1, pts = [];
    for (let i = 0; i <= 200; i++) { const x = -5 + i / 20; pts.push([x, Math.min(k.f(x), k.y1 * 1.2)]); }
    const inside = v => v >= -5 && v <= 5 && k.f(v) <= k.y1;
    let s = `<defs><clipPath id="g1clip"><rect x="34" y="${t}" width="${W - 48}" height="${H - t - b}"/></clipPath></defs>`
      + pl1.axes({ xl: '参数 w', yl: '损失' })
      + `<g clip-path="url(#g1clip)"><path d="M${pts.map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}L${X(5)} ${Y(0)}L${X(-5)} ${Y(0)}Z" fill="var(--wash)"/>` + pl1.line(pts, 'stroke="var(--blue)" stroke-width="2.5"');
    // 切线
    const len = 1.3 / Math.hypot(1, g * 10 / k.y1 * .6);
    s += `<path d="M${X(w - len)} ${Y(L - g * len)}L${X(w + len)} ${Y(L + g * len)}" stroke="var(--red)" stroke-width="2.5"/>`;
    // 走过的路
    path.slice(-40).forEach((p, i, a) => {
      if (i) s += `<path d="M${X(a[i - 1])} ${Y(k.f(a[i - 1]))}L${X(p)} ${Y(k.f(p))}" stroke="var(--ink2)" stroke-width="1.2" fill="none"/>`;
      if (i < a.length - 1) s += `<circle cx="${X(p)}" cy="${Y(k.f(p))}" r="4" fill="var(--paper)" stroke="var(--blue)" stroke-width="1.8"/>`;
    });
    if (inside(n) && Math.abs(X(n) - X(w)) > 16) s += `<circle cx="${X(n)}" cy="${Y(k.f(n))}" r="9" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="3 3"/>` + label(X(n) + 15, Y(k.f(n)) + 4, '下一步');
    s += '</g>';
    if (inside(w)) s += `<circle class="grab" cx="${X(w)}" cy="${Y(L)}" r="11" fill="var(--hl)" stroke="var(--ink)" stroke-width="2.5"/>` + label(clamp(X(w), 60, W - 70), Math.max(Y(L) - 20, 24), `坡度 ${fx(g)}`, 'text-anchor="middle"');
    else s += label(W / 2, 60, '小球已经跳出画面：发散了', 'text-anchor="middle"');
    svg.innerHTML = s;
    $('g1-read').innerHTML = `第 ${path.length - 1} 步，损失 <b class="u">${fx(L, 3)}</b>。下一步：新 <i>w</i> = ${fx(w)} − ${lrFmt(lr1.v)} × <b class="r">${paren(g)}</b> = <mark>${fx(n)}</mark>`;
  };
  const play1 = player('g1-play', step1, { fps: 8, before: () => { if (Math.abs(path.at(-1)) > 60) path = [path[0]]; } });
  const go1 = (f, lr, w, n) => { play1.stop(); kind.v = f; lr1.raw = Math.log10(lr); path = [w]; for (let i = 0; i < n; i++) if (step1() === false) break; draw1(); };
  $('g1-step').onclick = () => { play1.stop(); step1(); };
  $('g1-reset').onclick = () => { play1.stop(); path = [path[0]]; draw1(); };
  drag($('g1'), (x, y) => {
    const w = path.at(-1), d = Math.hypot(x - pl1.X(w), y - pl1.Y(F[kind.v].f(w)));
    if (d > 36) return false;
    play1.stop();
  }, x => { path = [clamp(pl1.ix(x), -4.95, 4.95)]; draw1(); });
  DL.tries('g1', {
    small: () => go1('bowl', .0316, -4, 30), big: () => go1('bowl', 2.19, 0, 6),
    local: () => go1('double', .2, 4.5, 12), flat: () => go1('flat', .316, -4.4, 20),
  });
  path = [-4]; for (let i = 0; i < 3; i++) path.push(next(path.at(-1)));
  onDraw($('g1'), draw1);

  /* ========== 实验 2：二维地形与优化器 ========== */
  const S = {
    valley: { box: [-4, 4, -2.6, 2.6], f: (x, y) => .06 * x * x + 1.2 * y * y, g: (x, y) => [.12 * x, 2.4 * y], at: [-3.5, 1.6], lv: [.03, .12, .3, .6, 1.1, 1.8, 2.8, 4.2, 6] },
    saddle: { box: [-4, 4, -2.8, 2.8], f: (x, y) => .15 * x * x + .08 * (y * y - 4) ** 2, g: (x, y) => [.3 * x, .32 * y * (y * y - 4)], at: [-3.4, .02], lv: [.05, .2, .45, .8, 1.15, 1.28, 1.6, 2.2, 3] },
    pits: { box: [-5.6, 5.6, -5, 5], f: (x, y) => ((x * x + y - 11) ** 2 + (x + y * y - 7) ** 2) / 100, g: (x, y) => { const a = x * x + y - 11, b = x + y * y - 7; return [(4 * x * a + 2 * b) / 100, (2 * a + 4 * y * b) / 100]; }, at: [-.4, -.6], lv: [.03, .12, .3, .6, 1, 1.5, 2.1, 3, 5] },
  };
  const OPT = [
    { id: 'sgd', name: 'SGD', c: 'var(--s1)' }, { id: 'mom', name: '动量', c: 'var(--s2)' }, { id: 'adam', name: 'Adam', c: 'var(--s3)' },
  ];
  const N2 = 120;
  let start = [...S.valley.at], runs = {};
  const simulate = (id, s, lr, beta) => {
    let [x, y] = start, v = [0, 0], r = [0, 0]; const out = [[x, y]];
    for (let t = 1; t <= N2; t++) {
      const g = s.g(x, y); let d = g;
      if (id === 'mom') { v = v.map((a, i) => beta * a + g[i]); d = v; }
      if (id === 'adam') {
        v = v.map((a, i) => .9 * a + .1 * g[i]); r = r.map((a, i) => .999 * a + .001 * g[i] ** 2);
        d = v.map((a, i) => a / (1 - .9 ** t) / (Math.sqrt(r[i] / (1 - .999 ** t)) + 1e-8));
      }
      x = clamp(x - lr * d[0], -1e3, 1e3); y = clamp(y - lr * d[1], -1e3, 1e3); out.push([x, y]);
    }
    return out;
  };
  const re2 = () => { OPT.forEach(o => runs[o.id] = simulate(o.id, S[surf.v], lr2.v, b2.v)); draw2(); };
  const surf = radio('g2f', v => { start = [...S[v].at]; mapDraw(); re2(); });
  const lr2 = slider('g2-lr', { map: v => 10 ** v, fmt: lrFmt, on: re2 });
  const b2 = slider('g2-b', { on: re2 });
  const t2 = slider('g2-t', { fmt: v => v + ' 步', on: () => draw2() });
  const show = Object.fromEntries(OPT.map(o => [o.id, check('g2-' + o.id, () => draw2())]));
  let pl2;
  const mapDraw = () => {
    const [x0, x1, y0, y1] = S[surf.v].box;
    pl2 = plot($('g2'), { x0, x1, y0, y1, l: 0, r: 0, t: 0, b: 0 });
    terrain($('g2-c'), pl2, S[surf.v].f, S[surf.v].lv);
  };
  const draw2 = () => {
    if (!pl2) return;
    const { X, Y, W, H } = pl2, t = t2.v, s = S[surf.v], on = OPT.filter(o => show[o.id].v), lbs = [];
    let h = '';
    for (const o of on) {
      const p = runs[o.id].slice(0, t + 1).map(q => [clamp(X(q[0]), -50, W + 50), clamp(Y(q[1]), -50, H + 50)]), pts = p.map(q => q.map(v => v.toFixed(1)).join()).join(' ');
      h += `<polyline points="${pts}" fill="none" stroke="var(--paper)" stroke-width="5.5" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="${o.c}" stroke-width="2.5" stroke-linejoin="round"/>`
        + p.slice(0, -1).map(q => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="2.4" fill="${o.c}"/>`).join('');
      lbs.push({ o, x: clamp(p.at(-1)[0], 8, W - 8), y: clamp(p.at(-1)[1], 8, H - 8) });
    }
    const sx = X(start[0]), sy = Y(start[1]);
    h += `<path d="M${sx - 6} ${sy - 6}l12 12m0-12l-12 12" stroke="var(--ink)" stroke-width="2.5"/>` + label(sx + (sx > W - 70 ? -12 : 12), sy - 10, '起点', sx > W - 70 ? 'text-anchor="end"' : '');
    lbs.sort((a, b) => a.y - b.y).forEach((q, i, a) => { q.ly = Math.max(q.y, i ? a[i - 1].ly + 19 : 20); });
    const over = lbs.length ? lbs.at(-1).ly - (H - 12) : 0; if (over > 0) lbs.forEach(q => q.ly -= over);
    for (const q of lbs) h += `<circle cx="${q.x}" cy="${q.y}" r="7.5" fill="${q.o.c}" stroke="var(--paper)" stroke-width="2"/>` + label(q.x + (q.x > W - 70 ? -13 : 13), q.ly + 4, q.o.name, q.x > W - 70 ? 'text-anchor="end"' : '');
    $('g2').innerHTML = h;
    // 损失曲线（对数坐标）
    const floor = 1e-4, lg = v => Math.log10(clamp(v, floor, 100)), pl = plot($('g2-l'), { x0: 0, x1: N2, y0: -4, y1: 1.2, l: 50, b: 32 });
    $('g2-l').innerHTML = pl.axes({ xl: '步数', yl: '损失（每格差 100 倍）', yt: [-4, -2, 0], fmtY: v => ({ '-4': '0.0001', '-2': '0.01', 0: '1' })[v] })
      + on.map(o => pl.line(runs[o.id].map((p, i) => [i, lg(s.f(...p))]), `stroke="${o.c}" stroke-width="2" opacity=".28"`) + pl.line(runs[o.id].slice(0, t + 1).map((p, i) => [i, lg(s.f(...p))]), `stroke="${o.c}" stroke-width="2.4"`)).join('')
      + `<path d="M${pl.X(t)} 26V${pl.H - 32}" stroke="var(--ink)" stroke-width="1.5"/>`;
  };
  const play2 = player('g2-play', () => { if (t2.raw >= N2) return false; t2.raw = t2.raw + 1; draw2(); }, { fps: 20, before: () => { if (t2.raw >= N2) t2.raw = 0; } });
  $('g2').addEventListener('click', e => { const [x, y] = DL.at($('g2'), e); start = [pl2.ix(x), pl2.iy(y)]; re2(); });
  $('g2').classList.add('pick');
  const go2 = (f, lr, b, vis, at) => { play2.stop(); surf.v = f; start = at ?? [...S[f].at]; lr2.raw = Math.log10(lr); b2.raw = b; OPT.forEach(o => show[o.id].v = vis.includes(o.id)); t2.raw = 0; mapDraw(); re2(); play2.start(); };
  let pit = 0;
  DL.tries('g2', {
    zig: () => go2('valley', .794, .5, ['sgd']), mom: () => go2('valley', .759, .5, ['sgd', 'mom']),
    saddle: () => go2('saddle', .1, .5, ['sgd', 'mom', 'adam']),
    pits: () => go2('pits', .1, .5, ['sgd', 'mom', 'adam'], [[-.4, -.6], [.5, -2], [-1, 1.5], [0, 3.8]][pit++ % 4]),
  });
  onDraw($('g2'), () => { mapDraw(); re2(); });

  /* ========== 实验 3：地形从数据来 ========== */
  const r3 = rng(7), D = Array.from({ length: 24 }, (_, i) => { const x = -2 + 4 * (i + r3()) / 24; return [x, 1.2 * x + .5 + .55 * r3.normal()]; });
  const mse = (w, b) => D.reduce((s, [x, y]) => s + (w * x + b - y) ** 2, 0) / D.length;
  const grad = (w, b, ids) => { let a = 0, c = 0; for (const i of ids) { const e = w * D[i][0] + b - D[i][1]; a += 2 * e * D[i][0]; c += 2 * e; } return [a / ids.length, c / ids.length]; };
  const ALL = D.map((_, i) => i), B3 = [-2.2, 3.6, -2.6, 3];
  let pick = rng(5), P = [[-1.2, -1.6]], ids = [];
  const draw_ids = () => { const a = [...ALL]; for (let i = 0; i < n3.v; i++) { const j = i + Math.floor(pick() * (a.length - i)); [a[i], a[j]] = [a[j], a[i]]; } ids = a.slice(0, n3.v); };
  const n3 = slider('g3-n', { fmt: v => v === 24 ? '全部 24 个' : v + ' 个', on: () => { draw_ids(); draw3(); } });
  const lr3 = slider('g3-lr', { on: () => draw3() });
  const step3 = () => { const [w, b] = P.at(-1), g = grad(w, b, ids); P.push([clamp(w - lr3.v * g[0], -50, 50), clamp(b - lr3.v * g[1], -50, 50)]); if (P.length > 400) P.shift(); draw_ids(); draw3(); };
  let pl3;
  const map3 = () => { const [x0, x1, y0, y1] = B3; pl3 = plot($('g3'), { x0, x1, y0, y1, l: 0, r: 0, t: 0, b: 0 }); terrain($('g3-c'), pl3, mse, [.35, .5, .8, 1.3, 2.1, 3.3, 5, 7.5, 11]); };
  const draw3 = () => {
    if (!pl3) return;
    const [w, b] = P.at(-1), pd = plot($('g3-d'), { x0: -2.2, x1: 2.2, y0: -4.2, y1: 4.8 });
    $('g3-d').innerHTML = pd.axes({ xl: 'x', yl: 'y' }) + D.map(([x, y], i) => `<path d="M${pd.X(x)} ${pd.Y(y)}V${clamp(pd.Y(w * x + b), 26, pd.H - 34)}" stroke="var(--red)" stroke-width="${ids.includes(i) ? 2 : 1}" opacity="${ids.includes(i) ? 1 : .45}"/>`).join('')
      + `<clipPath id="g3k"><rect x="40" y="26" width="${pd.W - 54}" height="${pd.H - 60}"/></clipPath><g clip-path="url(#g3k)">${pd.line([[-2.2, -2.2 * w + b], [2.2, 2.2 * w + b]], 'stroke="var(--blue)" stroke-width="3"')}</g>`
      + D.map(([x, y], i) => `<circle cx="${pd.X(x)}" cy="${pd.Y(y)}" r="${ids.includes(i) ? 6.5 : 4.5}" fill="${ids.includes(i) ? 'var(--hl)' : 'var(--ink2)'}" stroke="${ids.includes(i) ? 'var(--ink)' : 'var(--paper)'}" stroke-width="1.5"/>`).join('');
    const { X, Y, W, H } = pl3, g = grad(w, b, ids), G = grad(w, b, ALL), cx = X(w), cy = Y(b);
    const arr = (q, c, wd) => { const d = Math.hypot(...q) || 1, L = Math.min(75, 18 + d * 14), ux = -q[0] / d, uy = q[1] / d; return d < .02 ? '' : arrow(cx, cy, cx + ux * L, cy + uy * L, c, wd); };
    $('g3').innerHTML = `<polyline points="${P.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round" opacity=".75"/>`
      + arr(G, 'var(--ink)', 5) + arr(g, 'var(--red)', 2.5)
      + `<circle class="grab" cx="${cx}" cy="${cy}" r="10" fill="var(--hl)" stroke="var(--ink)" stroke-width="2.5"/>`
      + label(W - 10, H - 10, '横向：w　纵向：b', 'text-anchor="end"');
    $('g3-read').innerHTML = `当前直线：<i>y</i> = <b class="u">${fx(w)}</b> <i>x</i> ${b < 0 ? '−' : '+'} <b class="u">${fx(Math.abs(b))}</b>，全部数据的平均平方误差 <b class="r">${fx(mse(w, b), 3)}</b>（数据由 <i>y</i> = 1.2<i>x</i> + 0.5 加噪声生成）`;
  };
  const play3 = player('g3-play', step3, { fps: 12 });
  $('g3-step').onclick = () => { play3.stop(); step3(); };
  const reset3 = () => { play3.stop(); P = [[-1.2, -1.6]]; pick = rng(5); draw_ids(); draw3(); };
  $('g3-reset').onclick = reset3;
  drag($('g3'), (x, y) => { const [w, b] = P.at(-1); if (Math.hypot(x - pl3.X(w), y - pl3.Y(b)) > 36) return false; play3.stop(); }, (x, y) => { P = [[clamp(pl3.ix(x), B3[0], B3[1]), clamp(pl3.iy(y), B3[2], B3[3])]]; draw3(); });
  DL.tries('g3', {
    full: () => { n3.raw = 24; lr3.raw = .12; reset3(); play3.start(); }, one: () => { n3.raw = 1; lr3.raw = .12; reset3(); play3.start(); },
    anneal: () => { n3.raw = 1; lr3.raw = .02; draw_ids(); P = P.length > 20 ? P : [[1.2, .5]]; draw3(); play3.start(); },
  });
  draw_ids(); for (let i = 0; i < 5; i++) { const [w, b] = P.at(-1), g = grad(w, b, ids); P.push([w - lr3.v * g[0], b - lr3.v * g[1]]); draw_ids(); }
  onDraw($('g3'), () => { map3(); draw3(); });

  DL.quiz('quiz-g', [
    { q: '训练时损失忽上忽下，越来越大，最先该试什么？', a: ['把学习率调大', '把学习率调小', '多训练一会儿'], ok: 1, why: '损失越来越大，通常是每一步都跨过了谷底。先把学习率缩小到三分之一或十分之一再看。', hint: '回想第一个实验里小球越跳越高的样子。' },
    { q: '梯度等于 0，说明已经到了最低点吗？', a: ['是的', '不一定'], ok: 1, why: '也可能是浅谷、平原或者鞍点，这些地方的坡度同样是 0。', hint: '看看“两个谷”和“鞍点”两种地形。' },
    { q: '每步只用一小批数据，主要的好处是什么？', a: ['每一步的方向更准', '每一步便宜很多，同样的时间能走更多步', '不再需要学习率'], ok: 1, why: '方向会有些偏，但大体仍在往下走。数据有几百万条时，省下的计算量非常可观。', hint: '比较一下批大小 1 和 24 时的箭头，哪个更准？' },
  ]);
}
