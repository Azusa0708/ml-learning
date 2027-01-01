/* 第三章：反向传播 */
{
  const { $, fx, paren, clamp, plot, label, slider, radio, check, player, onDraw, rng, rgb, mix } = DL;

  /* ========== 实验 1：一个神经元的计算图 ========== */
  const sig = z => 1 / (1 + Math.exp(-z));
  const fwd = (x, w, b, y) => { const m = w * x, z = m + b, a = sig(z), L = (a - y) ** 2; return { x, w, b, y, m, z, a, L }; };
  const back = v => { const a = 2 * (v.a - v.y), z = a * v.a * (1 - v.a); return { L: 1, a, z, m: z, b: z, w: z * v.x, x: z * v.w }; };
  const ETA = .5, LASTSTEP = 9;
  let st = 1, rounds = 0;
  const onS = () => { if (st === LASTSTEP) st = 8; draw1(); };
  const sx = slider('b1-x', { on: onS }), sw = slider('b1-w', { on: onS }), sb = slider('b1-b', { on: onS }), sy = slider('b1-y', { on: onS });
  /* 位置用比例表示：宽屏从左到右，窄屏从上到下 */
  const NODE = {
    w: ['w', .06, .2, .24, .05], x: ['x', .06, .8, .76, .05], mul: ['×', .235, .5, .5, .19], b: ['b', .41, .88, .86, .36], add: ['+', .41, .5, .5, .36],
    sig: ['σ', .585, .5, .5, .54], y: ['y', .76, .88, .86, .72], sq: ['差²', .76, .5, .5, .72], L: ['L', .94, .5, .5, .92],
  };
  const EDGE = [['w', 'mul', 'w'], ['x', 'mul', 'x'], ['mul', 'add', 'm'], ['b', 'add', 'b'], ['add', 'sig', 'z'], ['sig', 'sq', 'a'], ['y', 'sq', 'y'], ['sq', 'L', 'L']];
  const FW = { w: 0, x: 0, b: 0, y: 0, m: 1, z: 2, a: 3, L: 4 }, BW = { a: 5, z: 6, m: 7, b: 7, w: 8, x: 8 };
  const ACTIVE = [['w', 'x', 'b', 'y'], ['m'], ['z'], ['a'], ['L'], ['a'], ['z'], ['m', 'b'], ['w', 'x'], ['w', 'b']];
  const draw1 = () => {
    const svg = $('b1'), W = svg.clientWidth, H = svg.clientHeight, tall = W < 620, v = fwd(sx.v, sw.v, sb.v, sy.v), g = back(v);
    if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const P = k => [W * NODE[k][tall ? 3 : 1], H * NODE[k][tall ? 4 : 2]], R = tall ? 21 : 25;
    let s = '', chips = '';
    for (const [p, q, k] of EDGE) {
      const [x1, y1] = P(p), [x2, y2] = P(q), d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      const a = [x1 + ux * R, y1 + uy * R], b = [x2 - ux * (R + 3), y2 - uy * (R + 3)], on = ACTIVE[st].includes(k), rev = st >= 5 && BW[k] <= st;
      if (on) s += `<path d="M${a}L${b}" stroke="var(--hl)" stroke-width="13" stroke-linecap="round"/>`;
      s += DL.arrow(...a, ...b, st >= FW[k] ? 'var(--blue)' : 'var(--axis)', 2.2);
      if (rev) { const ox = -uy * 7, oy = ux * 7; s += DL.arrow(b[0] + ox, b[1] + oy, a[0] + ox, a[1] + oy, 'var(--red)', 2.2); }
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, flat = Math.abs(uy) < .3;
      const val = st >= FW[k] ? `${k} = ${fx(v[k])}` : '', gr = rev ? `梯度 ${fx(g[k], 3)}` : '';
      const put = (x, y, t, c, anchor) => t && (chips += `<text class="lb" x="${x}" y="${y}" text-anchor="${anchor}" style="font-size:${tall ? 14 : 15}px;font-weight:700;fill:var(${c})">${t}</text>`);
      if (flat) { put(mx, my - 15, val, '--blue', 'middle'); put(mx, my + 29, gr, '--red', 'middle'); }
      else if (tall && Math.abs(ux) < .1) { put(mx - 14, my + 5, val, '--blue', 'end'); put(mx + 16, my + 5, gr, '--red', 'start'); }
      else if (tall) { const r = x1 > x2; if (k === 'w' || k === 'x') { put(x1 + (r ? 26 : -26) * 0 + (r ? -28 : 28), y1 + 5, val, '--blue', r ? 'end' : 'start'); put(x1 + (r ? 6 : -6), y1 + 42, gr, '--red', 'middle'); } }
      else { const up = y1 < y2; put(x1 + 30, y1 + (up ? -6 : 6), val, '--blue', 'start'); put(x1 + 30, y1 + (up ? 13 : 25), gr, '--red', 'start'); }
      if (tall && flat) { /* b 和 y 从侧面接入，标签放在节点上下 */ }
    }
    for (const k in NODE) {
      const [x, y] = P(k), inp = 'wxby'.includes(k);
      s += inp ? `<rect x="${x - R + 2}" y="${y - R + 2}" width="${2 * R - 4}" height="${2 * R - 4}" rx="4" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/>` : `<circle cx="${x}" cy="${y}" r="${R}" fill="${k === 'L' ? 'var(--ink)' : 'var(--paper)'}" stroke="var(--ink)" stroke-width="2"/>`;
      s += `<text class="big" x="${x}" y="${y + 6}" text-anchor="middle" style="font-size:${k === 'sq' ? 15 : 19}px;${k === 'L' ? 'fill:var(--paper)' : ''}">${NODE[k][0]}</text>`;
    }
    svg.innerHTML = s + chips;
    const nw = v.w - ETA * g.w, nb = v.b - ETA * g.b, L2 = fwd(v.x, nw, nb, v.y).L, eps = .01, real = fwd(v.x, v.w + eps, v.b, v.y).L - v.L;
    const U = t => `<b class="u">${t}</b>`, D = t => `<b class="r">${t}</b>`;
    const SAY = [
      ['四个已知的数：输入、权重、偏置和目标', '准备好就点“下一步”。'],
      [`m = w × x = ${U(fx(v.w))} × ${U(paren(v.x))} = <mark>${fx(v.m)}</mark>`, '前向，第一步：输入乘权重。'],
      [`z = m + b = ${U(fx(v.m))} + ${U(paren(v.b))} = <mark>${fx(v.z)}</mark>`, '加上偏置。'],
      [`a = σ(z) = σ(${U(fx(v.z))}) = <mark>${fx(v.a)}</mark>`, 'σ（sigmoid）把任何数压到 0 和 1 之间，这就是预测。'],
      [`L = (a − y)² = (${U(fx(v.a))} − ${U(fx(v.y))})² = <mark>${fx(v.L, 3)}</mark>`, '前向结束，得到损失。接下来掉头往回走。'],
      [`∂L/∂a = 2 × (a − y) = 2 × ${paren(v.a - v.y)} = <mark>${fx(g.a, 3)}</mark>`, `反向，第一步：预测每增加 1，损失大约增加 ${fx(g.a, 2)}。`],
      [`∂L/∂z = ${D(fx(g.a, 3))} × σ′(z) = ${D(fx(g.a, 3))} × ${fx(v.a * (1 - v.a), 3)} = <mark>${fx(g.z, 3)}</mark>`, `右边传来的梯度，乘上这一步自己的变化率 σ′(z) = a(1 − a)，它最大只有 0.25。`],
      [`∂L/∂m = ∂L/∂b = ${D(fx(g.z, 3))} × 1 = <mark>${fx(g.m, 3)}</mark>`, '加法的变化率是 1，梯度原样分给两边。偏置 b 的梯度已经算好了。'],
      [`∂L/∂w = ${D(fx(g.m, 3))} × x = ${D(fx(g.m, 3))} × ${paren(v.x)} = <mark>${fx(g.w, 3)}</mark>`, `乘法的变化率是另一个乘数。检验：把 w 加 0.01，损失实际变化 ${fx(real, 5)}，梯度预测 ${fx(g.w * eps, 5)}。`],
      [`w：${fx(v.w)} − ${ETA} × ${paren(g.w, 3)} = <mark>${fx(nw)}</mark>　b：${fx(v.b)} − ${ETA} × ${paren(g.b, 3)} = <mark>${fx(nb)}</mark>`, `用学习率 ${ETA} 更新，损失会从 ${fx(v.L, 3)} 变成 ${fx(L2, 3)}。再点“下一步”，用新参数重新前向。`],
    ][st];
    $('b1-say').innerHTML = `<span class="m f">${SAY[0]}</span>第 ${st} 步，共 ${LASTSTEP} 步${rounds ? `，已更新 ${rounds} 次` : ''}。${SAY[1]}`;
    $('b1-prev').disabled = st === 0;
  };
  const update1 = () => { const g = back(fwd(sx.v, sw.v, sb.v, sy.v)); const nw = sw.v - ETA * g.w, nb = sb.v - ETA * g.b; sw.raw = nw; sb.raw = nb; rounds++; };
  const next1 = () => { if (st === LASTSTEP) { update1(); st = 1; } else st++; draw1(); };
  const play1 = player('b1-play', () => { next1(); return st !== 8; }, { fps: .7, before: () => { st = -1; } });
  $('b1-next').onclick = () => { play1.stop(); next1(); };
  $('b1-prev').onclick = () => { play1.stop(); st = Math.max(0, st - 1); draw1(); };
  const set1 = (x, w, b, y, s) => { play1.stop(); sx.raw = x; sw.raw = w; sb.raw = b; sy.raw = y; rounds = 0; st = s; draw1(); };
  let learn = 0;
  const learner = () => { if (!learn) return; update1(); st = 8; draw1(); if (--learn) setTimeout(learner, 130); };
  DL.tries('b1', { zero: () => set1(0, .6, -.5, 0, 8), sat: () => set1(3, 2.5, 1, 0, 8), learn: () => { set1(2, .6, -.5, 0, 8); const go = !learn; learn = 20; if (go) setTimeout(learner, 300); } });
  onDraw($('b1'), draw1);

  /* ========== 实验 2：多层网络的路径 ========== */
  const SIZE = [2, 3, 2, 1], NAME = [['x₁', 'x₂'], ['h₁', 'h₂', 'h₃'], ['g₁', 'g₂'], ['ŷ']];
  let seed2 = 26, W2, sel = [0, 0, 1];
  const init2 = () => { const r = rng(seed2); W2 = [0, 1, 2].map(l => Array.from({ length: SIZE[l + 1] }, () => Array.from({ length: SIZE[l] }, () => +clamp(r.normal() * .9 + (r() < .5 ? .25 : -.25), -1.8, 1.8).toFixed(2)))); };
  const pass = () => {
    const A = [[x1.v, x2.v]];
    W2.forEach((w, l) => A.push(w.map(row => { const z = row.reduce((s, q, i) => s + q * A[l][i], 0); return l < 2 ? Math.tanh(z) : z; })));
    const err = A[3][0] - y2.v, D = [null, null, null, [2 * err]];
    for (const l of [2, 1]) D[l] = A[l].map((a, i) => (1 - a * a) * W2[l].reduce((s, row, j) => s + row[i] * D[l + 1][j], 0));
    return { A, D, L: err * err, G: W2.map((w, l) => w.map((row, j) => row.map((_, i) => D[l + 1][j] * A[l][i]))) };
  };
  const x1 = slider('b2-x1', { on: () => draw2() }), x2 = slider('b2-x2', { on: () => draw2() }), y2 = slider('b2-y', { on: () => draw2() });
  const m2 = radio('b2m', () => draw2());
  const draw2 = () => {
    const svg = $('b2'), W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const { A, D, L, G } = pass(), R = W < 560 ? 21 : 27, X = l => R + 8 + l * (W - 2 * R - 16) / 3, Y = (l, i) => 26 + (H - 64) * (i + .5) / SIZE[l], val = m2.v === 'w' ? W2 : G;
    const top = Math.max(...val.flat(2).map(Math.abs)) || 1, [sl, si, sj] = sel;
    const onPath = (l, i, j) => l === sl ? i === si && j === sj : l > sl && (l > sl + 1 || i === sj);
    let s = '', hit = '';
    W2.forEach((w, l) => w.forEach((row, j) => row.forEach((_, i) => {
      const d = `M${X(l) + R} ${Y(l, i)}L${X(l + 1) - R} ${Y(l + 1, j)}`, on = onPath(l, i, j);
      if (on) s += `<path d="${d}" stroke="var(--hl)" stroke-width="${l === sl ? 18 : 11}" stroke-linecap="round"/>`;
      s += `<path d="${d}" stroke="var(${m2.v === 'w' ? '--blue' : '--red'})" stroke-width="${.8 + 7 * Math.abs(val[l][j][i]) / top}" opacity="${on ? 1 : .4}"/>`;
      hit += `<path class="pick" data-e="${l},${i},${j}" d="${d}" stroke="transparent" stroke-width="20"/>`;
    })));
    A.forEach((col, l) => col.forEach((a, i) => {
      s += `<circle cx="${X(l)}" cy="${Y(l, i)}" r="${R}" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><text class="big" x="${X(l)}" y="${Y(l, i) + 5}" text-anchor="middle" style="fill:var(--blue);font-size:${R < 25 ? 13 : 15}px">${fx(a)}</text>`
        + label(X(l), Y(l, i) - R - 7, NAME[l][i], 'text-anchor="middle"') + (l ? `<text class="lb" x="${X(l)}" y="${Y(l, i) + R + 17}" text-anchor="middle" style="fill:var(--red)">${fx(D[l][i], R < 25 ? 2 : 3)}</text>` : '');
    }));
    s += label(W / 2, H - 6, W < 560 ? '圈内蓝字是数值，圈下红字是传回来的梯度' : '圈内蓝字：前向算出的数值　　圈下红字：反向传回来的梯度（对激活之前的数）', 'text-anchor="middle"');
    svg.innerHTML = s + hit;
    // 文字：逐条路径
    const w = W2[sl][sj][si], src = A[sl][si], t = a => 1 - a * a, E = 2 * (A[3][0] - y2.v), N = (v, n) => `${fx(v)}<small>（${n}）</small>`, rows = [];
    const head = [N(src, NAME[sl][si])];
    if (sl === 2) rows.push([[...head, N(E, '误差项')], src * E]);
    if (sl === 1) rows.push([[...head, N(t(A[2][sj]), `tanh′`), N(W2[2][0][sj], '权重'), N(E, '误差项')], src * t(A[2][sj]) * W2[2][0][sj] * E]);
    if (sl === 0) for (const k of [0, 1]) rows.push([[...head, N(t(A[1][sj]), 'tanh′'), N(W2[1][k][sj], '权重'), N(t(A[2][k]), 'tanh′'), N(W2[2][0][k], '权重'), N(E, '误差项')], src * t(A[1][sj]) * W2[1][k][sj] * t(A[2][k]) * W2[2][0][k] * E]);
    $('b2-say').innerHTML = `<b>${NAME[sl][si]} → ${NAME[sl + 1][sj]} 的权重 ${fx(w)}</b>，它的梯度有 ${rows.length} 条路径：<br>`
      + rows.map((r, k) => `${rows.length > 1 ? `经过 ${NAME[2][k]}：` : ''}${r[0].join(' × ')} = <b class="r">${fx(r[1], 3)}</b>`).join('<br>')
      + `<br>${rows.length > 1 ? '相加得到' : '所以'} ∂L/∂w = <mark>${fx(G[sl][sj][si], 3)}</mark>。当前预测 ${fx(A[3][0])}，损失 ${fx(L, 3)}。`;
  };
  $('b2').addEventListener('click', e => { const d = e.target.dataset?.e; if (d) { sel = d.split(',').map(Number); draw2(); } });
  $('b2-upd').onclick = () => { const { G } = pass(); W2 = W2.map((w, l) => w.map((r, j) => r.map((v, i) => v - .1 * G[l][j][i]))); draw2(); };
  $('b2-new').onclick = () => { seed2++; init2(); draw2(); };
  DL.tries('b2', { first: () => { sel = [0, 0, 1]; draw2(); }, last: () => { sel = [2, 1, 0]; draw2(); }, hit: () => { const p = pass().A[3][0]; y2.el.step = 'any'; y2.el.min = Math.min(-2, p); y2.el.max = Math.max(2, p); y2.raw = p; draw2(); } });
  init2(); onDraw($('b2'), draw2);

  /* ========== 实验 3：可训练的分类网络 ========== */
  const ACT = { tanh: [Math.tanh, a => 1 - a * a], relu: [z => Math.max(0, z), a => a > 0 ? 1 : 0], lin: [z => z, () => 1] };
  const DATA = {
    ring: r => { const o = r() < .5, d = o ? 3.3 + 1.5 * r() : 1.9 * Math.sqrt(r()), t = 2 * Math.PI * r(); return [d * Math.cos(t), d * Math.sin(t), o ? 0 : 1]; },
    xor: r => { const x = -4.6 + 9.2 * r(), y = -4.6 + 9.2 * r(), p = v => v + Math.sign(v) * .3; return [p(x), p(y), x * y > 0 ? 1 : 0]; },
    moon: r => { const o = r() < .5, t = Math.PI * r(), n = () => .35 * r.normal(); return o ? [3 * Math.cos(t) - 1.4 + n(), 3 * Math.sin(t) - .8 + n(), 1] : [3 * Math.cos(t) + 1.4 + n(), -3 * Math.sin(t) + .8 + n(), 0]; },
    spiral: r => { const o = r() < .5, t = .05 + .95 * r(), a = 3.4 * Math.PI * t * .8 + (o ? 0 : Math.PI), d = 4.6 * t; return [d * Math.sin(a) + .1 * r.normal(), d * Math.cos(a) + .1 * r.normal(), o ? 1 : 0]; },
  };
  const N3 = 240, GR = 64, RANGE = 5.2;
  let pts, net, seed3 = 1, focus = null, hist = [], iter = 0, pickR = rng(3);
  const build = () => {
    const r = rng(seed3 * 31), act = a3.v, dims = [2, ...Array(h3.v).fill(k3.v), 1];
    net = dims.slice(1).map((n, l) => { const s = Math.sqrt((act === 'relu' ? 2 : 1) / dims[l]), w = Float64Array.from({ length: n * (dims[l] + 1) }, (_, i) => i % (dims[l] + 1) === dims[l] ? (act === 'relu' ? .1 : .5 * r.normal()) : s * r.normal()); return { n, m: dims[l], w, g: new Float64Array(w.length), M: new Float64Array(w.length), S: new Float64Array(w.length), a: new Float64Array(n), d: new Float64Array(n) }; });
    hist = []; iter = 0; focus = null;
  };
  const run3 = (x, y) => {
    const f = ACT[a3.v][0]; let inp = [x / 3, y / 3];
    net.forEach((L, l) => { for (let j = 0; j < L.n; j++) { const o = j * (L.m + 1); let z = L.w[o + L.m]; for (let i = 0; i < L.m; i++) z += L.w[o + i] * inp[i]; L.a[j] = l === net.length - 1 ? sig(z) : f(z); } inp = L.a; });
    return inp[0];
  };
  const trainStep = () => {
    const df = ACT[a3.v][1], B = 32, last = net.length - 1; iter++;
    net.forEach(L => L.g.fill(0));
    for (let b = 0; b < B; b++) {
      const [x, y, t] = pts[Math.floor(pickR() * N3)], p = run3(x, y); net[last].d[0] = p - t;
      for (let l = last; l >= 0; l--) {
        const L = net[l], inp = l ? net[l - 1].a : [x / 3, y / 3];
        for (let j = 0; j < L.n; j++) { const o = j * (L.m + 1); for (let i = 0; i < L.m; i++) L.g[o + i] += L.d[j] * inp[i] / B; L.g[o + L.m] += L.d[j] / B; }
        if (l) for (let i = 0; i < L.m; i++) { let s = 0; for (let j = 0; j < L.n; j++) s += L.w[j * (L.m + 1) + i] * L.d[j]; net[l - 1].d[i] = s * df(net[l - 1].a[i]); }
      }
    }
    const a = 1 - .9 ** iter, c = 1 - .999 ** iter, lr = lr3.v;
    for (const L of net) for (let i = 0; i < L.w.length; i++) { const g = L.g[i]; L.M[i] = .9 * L.M[i] + .1 * g; L.S[i] = .999 * L.S[i] + .001 * g * g; L.w[i] -= lr * (L.M[i] / a) / (Math.sqrt(L.S[i] / c) + 1e-8); }
  };
  const score = () => { let l = 0, ok = 0; for (const [x, y, t] of pts) { const p = clamp(run3(x, y), 1e-7, 1 - 1e-7); l -= Math.log(t ? p : 1 - p); ok += (p > .5) === !!t; } return [l / N3, ok / N3]; };
  const fresh = () => { const r = rng(5); pts = Array.from({ length: N3 }, () => DATA[d3.v](r)); };
  const re3 = (keep = 0) => { play3.stop(); build(); for (let i = 0; i < keep; i++) { if (i % 10 === 0) hist.push([iter, ...score()]); trainStep(); } layout3(); draw3(); };
  const d3 = radio('b3d', () => { fresh(); re3(); }), a3 = radio('b3a', () => re3());
  const h3 = slider('b3-h', { fmt: v => v ? v + ' 层' : '没有', on: () => re3() }), k3 = slider('b3-k', { fmt: v => v + ' 个', on: () => re3() });
  const lr3 = slider('b3-lr', { map: v => 10 ** v, fmt: v => fx(v, 3) });
  const layout3 = () => {
    const col = (name, n, l) => `<div>${Array.from({ length: n }, (_, j) => `<button type="button" data-n="${l},${j}" aria-label="${name}第 ${j + 1} 个"><canvas width="${GR}" height="${GR}"></canvas></button>`).join('')}<span>${name}</span></div>`;
    $('b3-n').innerHTML = col('输入', 2, -1) + net.map((L, l) => col(l === net.length - 1 ? '输出' : `第 ${l + 1} 层`, L.n, l)).join('');
  };
  const draw3 = () => {
    if (!net || !$('b3').clientWidth) return;
    const mid = rgb('--mid'), pos = rgb('--s1'), neg = rgb('--s2'), G2 = GR * GR, act = a3.v;
    const fields = [[new Float32Array(G2), new Float32Array(G2)], ...net.map(L => Array.from({ length: L.n }, () => new Float32Array(G2)))];
    for (let j = 0, k = 0; j < GR; j++) for (let i = 0; i < GR; i++, k++) {
      const x = -RANGE + 2 * RANGE * (i + .5) / GR, y = RANGE - 2 * RANGE * (j + .5) / GR;
      run3(x, y); fields[0][0][k] = x / RANGE; fields[0][1][k] = y / RANGE;
      net.forEach((L, l) => { for (let n = 0; n < L.n; n++) fields[l + 1][n][k] = l === net.length - 1 ? 2 * L.a[n] - 1 : L.a[n]; });
    }
    const paint = (cv, f, norm, k0 = .8) => {
      const c = cv.getContext('2d'), im = c.createImageData(GR, GR); let m = 1; if (norm) { m = 1e-6; for (const v of f) m = Math.max(m, Math.abs(v)); }
      for (let k = 0; k < G2; k++) { const t = clamp(f[k] / m, -1, 1), q = mix(mid, t > 0 ? pos : neg, Math.abs(t) * k0); im.data.set([q[0], q[1], q[2], 255], k * 4); }
      c.putImageData(im, 0, 0);
    };
    document.querySelectorAll('#b3-n button').forEach(b => { const [l, n] = b.dataset.n.split(',').map(Number); paint(b.firstChild, fields[l + 1][n], l >= 0 && l < net.length - 1 && act !== 'tanh'); b.classList.toggle('on', focus === b.dataset.n); });
    const [fl, fn] = focus ? focus.split(',').map(Number) : [net.length - 1, 0], small = document.createElement('canvas'); small.width = small.height = GR;
    paint(small, fields[fl + 1][fn], focus && act !== 'tanh' && fl < net.length - 1 && fl >= 0, .5);
    const { c, W, H, d } = DL.canvas($('b3-c')); c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, W * d, H * d);
    const X = v => (v + RANGE) / 2 / RANGE * W, Y = v => (RANGE - v) / 2 / RANGE * H;
    $('b3').setAttribute('viewBox', `0 0 ${W} ${H}`);
    $('b3').innerHTML = pts.map(([x, y, t]) => t ? `<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="4.2" fill="var(--s1)" stroke="var(--paper)" stroke-width="1.5"/>` : `<path d="M${X(x).toFixed(1)} ${(Y(y) - 5.2).toFixed(1)}l5.2 9h-10.4z" fill="var(--s2)" stroke="var(--paper)" stroke-width="1.5"/>`).join('');
    // 连线
    const box = $('b3-e').getBoundingClientRect(), pos2 = k => { const r = document.querySelector(`#b3-n [data-n="${k}"]`).getBoundingClientRect(); return [r.left - box.left, r.top - box.top + r.height / 2, r.width]; };
    $('b3-e').setAttribute('viewBox', `0 0 ${box.width} ${box.height}`); let e = '';
    net.forEach((L, l) => { let m = 1e-6; for (let i = 0; i < L.w.length; i++) if (i % (L.m + 1) < L.m) m = Math.max(m, Math.abs(L.w[i])); for (let j = 0; j < L.n; j++) { const q = pos2(`${l},${j}`); for (let i = 0; i < L.m; i++) { const p = pos2(`${l - 1},${i}`), w = L.w[j * (L.m + 1) + i]; e += `<path d="M${p[0] + p[2]} ${p[1]}L${q[0]} ${q[1]}" stroke="var(${w > 0 ? '--s1' : '--s2'})" stroke-width="${(.4 + 4 * Math.abs(w) / m).toFixed(2)}" opacity=".7"/>`; } } });
    $('b3-e').innerHTML = e;
    const [ls, acc] = score(), all = [...hist, [iter, ls, acc]], pl = plot($('b3-l'), { x0: 0, x1: Math.max(200, iter), y0: 0, y1: .8, l: 34 });
    $('b3-l').innerHTML = pl.axes({ xl: '训练步数', yl: '损失', yt: [0, .4, .8] }) + pl.line(all.map(p => [p[0], Math.min(p[1], .8)]), 'stroke="var(--red)" stroke-width="2.5"') + `<circle cx="${pl.X(iter)}" cy="${pl.Y(Math.min(ls, .8))}" r="5" fill="var(--red)" stroke="var(--paper)" stroke-width="2"/>`;
    $('b3-read').innerHTML = `第 ${iter} 步，损失 <b class="r">${fx(ls, 3)}</b>，分对 <mark>${Math.round(acc * 100)}%</mark>。共 ${net.reduce((s, L) => s + L.w.length, 0)} 个参数，每一步都对它们全部做一次反向传播。${focus ? ' 大图正在显示你选中的神经元。' : ''}`;
  };
  const play3 = player('b3-play', () => {
    for (let i = 0; i < 6; i++) { if (iter % 20 === 0) { hist.push([iter, ...score()]); if (hist.length > 400) hist = hist.filter((_, i) => i % 2 === 0); } trainStep(); }
    draw3(); return iter < 12000;
  }, { fps: 30, play: '训练' });
  $('b3-reset').onclick = () => { seed3++; re3(); };
  $('b3-n').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; focus = focus === b.dataset.n ? null : b.dataset.n; draw3(); });
  const go3 = (data, h, k, act, lr = -1.7) => { d3.v = data; h3.raw = h; k3.raw = k; a3.v = act; lr3.raw = lr; seed3 = 1; fresh(); re3(); play3.start(); };
  DL.tries('b3', { none: () => go3('ring', 0, 5, 'tanh'), lin: () => go3('ring', 2, 5, 'lin'), two: () => go3('ring', 1, 3, 'tanh', -1.3), spiral: () => go3('spiral', 3, 8, 'tanh') });
  onDraw($('b3'), () => { if (!net) { fresh(); re3(150); } else draw3(); });

  /* ========== 实验 4：梯度消失 ========== */
  const WID = 32, F4 = { sigmoid: [sig, a => a * (1 - a), 1], tanh: [Math.tanh, a => 1 - a * a, 1], relu: [z => Math.max(0, z), a => a > 0 ? 1 : 0, Math.SQRT2] };
  const measure = (depth, act, gain, res) => {
    const [f, df, k] = F4[act], norm = new Float64Array(depth);
    for (let s = 0; s < 4; s++) {
      const r = rng(100 + s), sc = gain * k / Math.sqrt(WID), Ws = Array.from({ length: depth }, () => Float64Array.from({ length: WID * WID }, () => sc * r.normal()));
      for (let b = 0; b < 4; b++) {
        const H = [Float64Array.from({ length: WID }, () => r.normal())], A = [];
        for (const W of Ws) { const h = H.at(-1), a = new Float64Array(WID); for (let j = 0; j < WID; j++) { let z = 0; for (let i = 0; i < WID; i++) z += W[j * WID + i] * h[i]; a[j] = f(z); } A.push(a); H.push(res ? a.map((v, i) => v + h[i]) : a); }
        let d = Float64Array.from({ length: WID }, () => r.normal());
        for (let l = depth - 1; l >= 0; l--) {
          for (const v of d) norm[l] += v * v; // ‖∂L/∂h‖²，h 是这一层的输出
          const e = d.map((v, j) => v * df(A[l][j])), n = new Float64Array(WID);
          for (let j = 0; j < WID; j++) { for (let i = 0; i < WID; i++) n[i] += Ws[l][j * WID + i] * e[j]; }
          d = res ? n.map((v, i) => v + d[i]) : n;
        }
      }
    }
    return Array.from(norm, v => Math.sqrt(v / 16));
  };
  const n4 = slider('b4-n', { fmt: v => v + ' 层', on: () => draw4() }), g4 = slider('b4-g', { fmt: v => '标准值 × ' + fx(v), on: () => draw4() });
  const a4 = radio('b4a', () => draw4()), r4 = check('b4-res', () => draw4());
  const draw4 = () => {
    if (!$('b4').clientWidth) return;
    const n = n4.v, v = measure(n, a4.v, g4.v, r4.v), last = v[n - 1], rel = v.map(q => Math.log10(Math.max(q / last, 1e-60)));
    const lo = Math.floor(Math.min(-3, ...rel)), hi = Math.ceil(Math.max(1, ...rel)), pl = plot($('b4'), { x0: .5, x1: n + .5, y0: lo, y1: hi, l: 56 });
    const st = Math.max(1, Math.ceil((hi - lo) / 6)), yt = []; for (let k = 0; k >= lo; k -= st) yt.push(k); for (let k = st; k <= hi; k += st) yt.push(k);
    const nm = k => k === 0 ? '1' : '10' + DL.sup(k);
    $('b4').innerHTML = pl.axes({ xl: '第几层（左边最靠近输入）', yl: '传到每一层的梯度（最后一层 = 1，对数）', yt, fmtY: nm, xt: DL.ticks(1, n, 8).filter(Number.isInteger) })
      + `<path d="M56 ${pl.Y(0)}H${pl.W - 14}" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="6 4"/>`
      + pl.line(rel.map((q, i) => [i + 1, q]), 'stroke="var(--red)" stroke-width="2.5"') + rel.map((q, i) => `<circle cx="${pl.X(i + 1)}" cy="${pl.Y(q)}" r="${n > 30 ? 4 : 5}" fill="var(--red)" stroke="var(--paper)" stroke-width="1.5"/>`).join('');
    const k = rel[0], how = k < -2 ? '消失：前面的层几乎收不到信号' : k > 2 ? '爆炸：前面的层会被猛推一把' : '基本保持住了', m = 10 ** (k - Math.floor(k));
    $('b4-read').innerHTML = `从最后一层传到第 1 层，梯度变成原来的 <b class="r">${Math.abs(k) < 2 ? fx(10 ** k) : fx(m, 1) + '×10' + DL.sup(Math.floor(k))}</b> 倍。<mark>${how}</mark>`;
  };
  const go4 = (n, a, g, r) => { n4.raw = n; a4.v = a; g4.raw = g; r4.v = r; draw4(); };
  DL.tries('b4', { sig: () => go4(20, 'sigmoid', 1, false), relu: () => go4(20, 'relu', 1, false), boom: () => go4(20, 'relu', 1.6, false), res: () => go4(20, 'sigmoid', 1, true) });
  onDraw($('b4'), draw4);

  DL.quiz('quiz-b', [
    { q: '反向传播算出来的是什么？', a: ['每个参数的新值', '损失对每个参数的变化率', '网络的预测'], ok: 1, why: '它只负责算梯度。怎样用梯度更新参数，是梯度下降和 Adam 的事。', hint: '第一个实验里，第 8 步和第 9 步各做了什么？' },
    { q: '一个权重 w 的输入 x 恰好是 0。这次它的梯度是多少？', a: ['0', '1', '取决于误差有多大'], ok: 0, why: '∂L/∂w 等于传回来的梯度乘 x。x 是 0，误差再大也轮不到它改。', hint: '乘法节点的变化率是“另一个乘数”。' },
    { q: '为什么要从右往左算，而不是对每个参数单独算一遍？', a: ['从右往左更准确', '后面层的结果可以给前面所有层重复使用，省下大量计算'], ok: 1, why: '一次反向就能得到全部参数的梯度，代价和一次前向差不多。如果逐个微调来测，有一百万个参数就要做一百万次前向。', hint: '看第二个实验：两条路径里有没有重复出现的部分？' },
  ]);
}
