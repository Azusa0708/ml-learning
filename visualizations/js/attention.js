/* 第四章：注意力 */
{
  const { $, fx, clamp, plot, label, arrow, slider, radio, check, player, drag, onDraw, rng, rgb, mix } = DL;
  const softmax = s => { const m = Math.max(...s), e = s.map(v => Math.exp(v - m)), t = e.reduce((a, b) => a + b); return e.map(v => v / t); };
  const pct = v => v > .995 && v < 1 ? '>99%' : v > 0 && v < .005 ? '<1%' : Math.round(v * 100) + '%';
  const tip = $('tip');
  const showTip = (e, text) => { if (!text) { tip.hidden = true; return; } tip.hidden = false; tip.textContent = text; tip.style.left = clamp(e.clientX + 14, 4, innerWidth - tip.offsetWidth - 6) + 'px'; tip.style.top = Math.max(4, e.clientY - tip.offsetHeight - 12) + 'px'; };

  /* ========== 实验 1：模糊查询 ========== */
  const FRUIT = [['西瓜', .9, -.65, 4], ['芒果', 1.05, .2, 16], ['橙子', .6, .8, 8], ['柠檬', -.6, .95, 6], ['牛油果', -.85, -.5, 20]];
  let q1 = [.15, 1.1], pl1;
  const s1 = slider('a1-s', { fmt: v => fx(v, 1), on: () => draw1() });
  const draw1 = () => {
    const svg = $('a1'); if (!svg.clientWidth) return;
    const w = softmax(FRUIT.map(f => s1.v * (q1[0] * f[1] + q1[1] * f[2])));
    pl1 = plot(svg, { x0: -1.4, x1: 1.4, y0: -1.4, y1: 1.4, l: 4, r: 4, t: 4, b: 4 });
    const { X, Y, W, H } = pl1, o = [X(0), Y(0)];
    svg.innerHTML = `<g class="ax">${[-1, -.5, .5, 1].map(v => `<path d="M4 ${Y(v)}H${W - 4}M${X(v)} 4V${H - 4}"/>`).join('')}<path class="base" d="M4 ${o[1]}H${W - 4}M${o[0]} 4V${H - 4}"/></g>`
      + `<text x="${W - 8}" y="${o[1] - 8}" text-anchor="end">更甜 →</text><text x="${o[0] + 8}" y="18">↑ 更酸</text>`
      + FRUIT.map((f, i) => arrow(...o, X(f[1]), Y(f[2]), 'var(--blue)', 1.5 + 12 * w[i])).join('')
      + FRUIT.map(f => label(clamp(X(f[1]), 30, W - 30), Y(f[2]) + (f[2] > 0 ? -12 : 22), f[0], 'text-anchor="middle"')).join('')
      + arrow(...o, X(q1[0]), Y(q1[1]), 'var(--ink)', 3.5) + `<circle class="grab" cx="${X(q1[0])}" cy="${Y(q1[1])}" r="11" fill="var(--hl)" stroke="var(--ink)" stroke-width="2.5"/>` + label(X(q1[0]), Y(q1[1]) + (q1[1] > 0 ? 29 : -18), '你的描述', 'text-anchor="middle"');
    $('a1-t').innerHTML = FRUIT.map((f, i) => `<div class="r"><span>${f[0]}</span><span class="bar"><i style="width:${w[i] * 100}%"></i></span><b>${pct(w[i])}</b><small>相似度（点积）${fx(q1[0] * f[1] + q1[1] * f[2])}，价格 ${f[3]} 元</small></div>`).join('');
    $('a1-read').innerHTML = `估价 = ${FRUIT.map((f, i) => `${f[3]}×${pct(w[i])}`).join(' + ')} = <mark>${fx(FRUIT.reduce((s, f, i) => s + f[3] * w[i], 0), 1)} 元</mark>`;
  };
  drag($('a1'), (x, y) => Math.hypot(x - pl1.X(q1[0]), y - pl1.Y(q1[1])) > 34 ? false : undefined, (x, y) => { q1 = [clamp(pl1.ix(x), -1.3, 1.3), clamp(pl1.iy(y), -1.3, 1.3)]; if (Math.hypot(...q1) < .06) q1 = [0, 0]; draw1(); });
  const go1 = (q, s) => { q1 = q; s1.raw = s; draw1(); };
  DL.tries('a1', { sour: () => go1([-.8, 1.1], 2.5), none: () => go1([0, 0], 2.5), sharp: () => go1([.5, 1.2], 8), soft: () => go1([.5, 1.2], 0) });
  onDraw($('a1'), draw1);

  /* ========== 实验 2：手工设计的两层注意力 ==========
     词向量 8 维，每一维都有名字；Q、K、V 矩阵用“从哪一维到哪一维”的清单来写。 */
  const DIM = ['名词', '动词', '代词', '否定', '动物', '食物', '线索:动物', '线索:食物'];
  const WORD = { 小猫: [0, 4], 没: [3], 吃: [1], 鱼: [0, 5], 因为: [], 它: [2], 不: [3], 饿: [6], 新鲜: [7] };
  const SENT = [['小猫', '没', '吃', '鱼', '因为', '它', '不', '饿'], ['小猫', '没', '吃', '鱼', '因为', '它', '不', '新鲜']];
  const HEAD = {
    A: { name: '第 1 层，头甲：代词找线索', kd: ['名词', '动词', '状态词'], Q: [[2, 2]], K: [[0, 0], [1, 1], [6, 2], [7, 2]], vd: ['线索:动物', '线索:食物'], V: [[6, 0], [7, 1]], O: [6, 7] },
    B: { name: '第 1 层，头乙：找搭配', kd: ['名词', '动词', '状态词'], Q: [[1, 0], [0, 1], [3, 1], [3, 2]], K: [[0, 0], [1, 1], [6, 2], [7, 2]], vd: ['动物', '食物'], V: [[4, 0], [5, 1]], O: [4, 5] },
    C: { name: '第 2 层：代词找它指的名词', kd: ['名词', '动物', '食物'], Q: [[2, 0], [6, 1], [7, 2]], K: [[0, 0], [4, 1], [5, 2]], vd: ['名词', '动物', '食物'], V: [[0, 0], [4, 1], [5, 2]], O: [0, 4, 5] },
  };
  const proj = (X, list, n, g) => X.map(x => { const o = Array(n).fill(0); for (const [a, b] of list) o[b] += g * x[a]; return o; });
  const runHead = (X, h, mask) => {
    const Q = proj(X, h.Q, 3, 3), K = proj(X, h.K, 3, 3), V = proj(X, h.V, h.vd.length, 1);
    const S = Q.map((q, i) => K.map((k, j) => mask && j > i ? -Infinity : q.reduce((s, v, d) => s + v * k[d], 0))), A = S.map(r => softmax(r.map(v => v / Math.sqrt(3))));
    return { Q, K, V, S, A, Z: A.map(r => h.vd.map((_, d) => r.reduce((s, a, j) => s + a * V[j][d], 0))) };
  };
  let cur = 5;
  const sent = radio('a2s', () => draw2()), head = radio('a2h', () => draw2()), mask = check('a2-mask', () => draw2());
  const vec = (v, names) => v.map((x, i) => Math.abs(x) >= .05 ? `${names[i]} ${fx(x, 1)}` : '').filter(Boolean).join('，') || '（全是 0）';
  const draw2 = () => {
    const words = SENT[sent.v], n = words.length, X = words.map(w => DIM.map((_, d) => WORD[w].includes(d) ? 1 : 0));
    const a = runHead(X, HEAD.A, mask.v), b = runHead(X, HEAD.B, mask.v), X2 = X.map(r => [...r]);
    [[HEAD.A, a], [HEAD.B, b]].forEach(([h, r]) => r.Z.forEach((z, i) => z.forEach((v, d) => X2[i][h.O[d]] += v)));
    const h = HEAD[head.v], r = { A: a, B: b, C: runHead(X2, HEAD.C, mask.v) }[head.v], w = r.A[cur];
    const old = $('a2-w').children; // 保留按钮元素，键盘焦点不会丢
    if (old.length !== n) $('a2-w').innerHTML = words.map((_, i) => `<button type="button" data-i="${i}"></button>`).join('');
    words.forEach((t, i) => { const e = old[i]; e.textContent = t; e.classList.toggle('on', i === cur); e.setAttribute('aria-pressed', i === cur); });
    // 弧线
    const svg = $('a2-arc'), W = svg.clientWidth, H = 130, x = i => W * (i + .5) / n; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = w.map((v, j) => {
      if (v < .004) return '';
      const d = Math.abs(j - cur), top = H - 26 - d * 13, p = j === cur ? `M${x(j) - 9} ${H}C${x(j) - 22} ${H - 34} ${x(j) + 22} ${H - 34} ${x(j) + 9} ${H}` : `M${x(cur)} ${H}C${x(cur)} ${top - 12} ${x(j)} ${top - 12} ${x(j)} ${H}`;
      return `<path d="${p}" fill="none" stroke="var(--blue)" stroke-width="${1 + 13 * v}" opacity="${.3 + .6 * v}"/>`;
    }).join('') + w.map((v, j) => v >= .1 ? `<text class="lb" x="${x(j)}" y="${H - 8 - (j === cur ? 24 : 0)}" text-anchor="middle" style="font-weight:700">${pct(v)}</text>` : '').join('');
    // 矩阵
    const paper = rgb('--paper'), blue = rgb('--blue');
    $('a2-mt').textContent = h.name;
    $('a2-m').style.gridTemplateColumns = `minmax(34px,auto) repeat(${n},minmax(0,1fr))`;
    $('a2-m').innerHTML = `<span class="h"></span>${words.map(t => `<span class="h">${t}</span>`).join('')}` + r.A.map((row, i) => `<button type="button" class="h${i === cur ? ' on' : ''}" data-i="${i}">${words[i]}</button>` + row.map((v, j) => {
      const c = mix(paper, blue, v * .95), lum = .3 * c[0] + .59 * c[1] + .11 * c[2], off = r.S[i][j] === -Infinity;
      return `<span class="${i === cur ? 'row-on' : ''}" data-i="${i}" style="background:rgb(${c.map(Math.round)});color:${lum > 140 ? '#15171c' : '#fff'}">${off ? '' : v >= .1 ? Math.round(v * 100) : ''}</span>`;
    }).join('')).join('');
    // 逐步计算
    const best = Math.max(...w);
    $('a2-calc').innerHTML = `<h3>“${words[cur]}”的计算过程</h3><div>它的 Query，也就是它在找什么：<b class="u">${vec(r.Q[cur], h.kd)}</b></div>`
      + `<table><thead><tr><th>词</th><th>它的 Key</th><th>点积</th><th>÷√3</th><th>比重</th></tr></thead><tbody>${words.map((t, j) => `<tr class="${best > .2 && w[j] > best - .01 ? 'top' : ''}"><th>${t}</th><td>${r.S[cur][j] === -Infinity ? '遮住' : r.K[j].map((v, d) => v >= .05 ? h.kd[d] + fx(v, 1) : '').filter(Boolean).join(' ') || '0'}</td><td>${r.S[cur][j] === -Infinity ? '−∞' : fx(r.S[cur][j], 1)}</td><td>${r.S[cur][j] === -Infinity ? '−∞' : fx(r.S[cur][j] / Math.sqrt(3), 1)}</td><td>${pct(w[j])}</td></tr>`).join('')}</tbody></table>`
      + `<div>按比重取回 Value：<mark>${vec(r.Z[cur], h.vd)}</mark>${head.v === 'C' ? '' : '，加到自己的向量上，交给第 2 层。'}</div>`
      + (r.Q[cur].every(v => Math.abs(v) < .01) ? '<div>这个词在这个头里什么都不找，所有分数都是 0，比重就平分了。</div>' : head.v === 'B' && '没不'.includes(words[cur]) && !mask.v ? '<div>“没”和“不”分不清该修饰“吃”还是后面的状态词，因为这里没有位置信息。真实模型会给每个词加上位置编码。</div>' : '');
  };
  for (const id of ['a2-w', 'a2-m']) $(id).addEventListener('click', e => { const i = e.target.dataset?.i; if (i != null) { cur = +i; draw2(); if (id === 'a2-m') $('a2-m').querySelector(`button[data-i="${i}"]`)?.focus({ preventScroll: true }); } });
  const go2 = (s, h, m, c) => { sent.v = s; head.v = h; mask.v = m; cur = c; draw2(); };
  DL.tries('a2', { l1: () => go2('0', 'A', false, 5), l2: () => go2('0', 'C', false, 5), fish: () => go2('1', 'C', false, 5), mask: () => go2('0', 'C', true, 5), multi: () => go2('0', 'B', false, 2) });
  onDraw($('a2-arc'), draw2);

  /* ========== 实验 3：为什么除以 √d ========== */
  let seed3 = 4;
  const d3 = slider('a3-d', { map: v => 2 ** v, fmt: v => v, on: () => draw3() }), on3 = check('a3-on', () => draw3());
  $('a3-new').onclick = () => { seed3++; draw3(); };
  const draw3 = () => {
    if (!$('a3').clientWidth) return;
    const d = d3.v, r = rng(seed3), k = on3.v ? 1 / Math.sqrt(d) : 1, v = () => Float64Array.from({ length: d }, () => r.normal()), dot = (a, b) => { let s = 0; for (let i = 0; i < d; i++) s += a[i] * b[i]; return s; };
    const q = v(), s = Array.from({ length: 8 }, () => k * dot(q, v())), w = softmax(s), top = w.indexOf(Math.max(...w));
    const pl = plot($('a3'), { x0: -.5, x1: 7.5, y0: 0, y1: 1, l: 46 }), bw = Math.min(24, (pl.W - 60) / 8 - 6);
    $('a3').innerHTML = pl.axes({ xl: '8 个随机的 Key', yl: '注意力比重', yt: [0, .25, .5, .75, 1], fmtY: v => v * 100 + '%', xt: [0, 1, 2, 3, 4, 5, 6, 7], fmtX: v => v + 1 })
      + w.map((p, i) => `<path d="M${pl.X(i) - bw / 2} ${pl.Y(0)}V${Math.min(pl.Y(0), pl.Y(p) + 4)}q0-4 4-4h${bw - 8}q4 0 4 4V${pl.Y(0)}Z" fill="var(--blue)" ${p < .004 ? 'opacity="0"' : ''}/>`).join('') + label(pl.X(top), pl.Y(w[top]) - 8 < 40 ? 42 : pl.Y(w[top]) - 8, pct(w[top]), `text-anchor="${top > 5 ? 'end' : 'middle'}" dx="${pl.Y(w[top]) - 8 < 40 ? top > 5 ? -18 : 36 : 0}"`);
    // 点积的分布
    const N = Math.min(3000, Math.ceil(1.2e6 / d)), BINS = 41, R = 80, cnt = new Float64Array(BINS); let m2 = 0;
    const pool = Array.from({ length: Math.min(N, 120) }, v);
    for (let i = 0, c = 0; c < N; c++) { const x = k * dot(pool[c % pool.length], pool[(c * 7 + 1 + (i += c % pool.length === 0)) % pool.length]); m2 += x * x; const b = Math.floor((x + R) / (2 * R) * BINS); if (b >= 0 && b < BINS) cnt[b]++; }
    const mx = Math.max(...cnt), ph = plot($('a3-s'), { x0: -R, x1: R, y0: 0, y1: 1.05, l: 14 }), pw = (ph.W - 28) / BINS - 2;
    $('a3-s').innerHTML = ph.axes({ xl: 'softmax 之前的分数', yl: '很多对随机向量的分数分布', yt: [], xt: [-80, -40, 0, 40, 80] }) + [...cnt].map((c, i) => c ? `<rect x="${ph.X(-R + (i + .5) * 2 * R / BINS) - pw / 2}" y="${ph.Y(c / mx)}" width="${pw}" height="${ph.Y(0) - ph.Y(c / mx)}" fill="var(--blue)"/>` : '').join('');
    const p = w[top];
    $('a3-read').innerHTML = `<i>d</i> = ${d}：分数的典型大小约 <b class="u">${fx(on3.v ? 1 : Math.sqrt(d), 1)}</b>${on3.v ? '（不随 <i>d</i> 变化）' : '（就是 √<i>d</i>）'}，第一名拿走 <mark>${pct(p)}</mark>，它对分数的变化率 p(1 − p) = <b class="r">${p * (1 - p) < 1e-4 ? '几乎为 0' : fx(p * (1 - p), 4)}</b>。`;
  };
  const go3 = s => { d3.raw = 10; on3.v = s; draw3(); };
  DL.tries('a3', { raw: () => go3(false), scaled: () => go3(true) });
  onDraw($('a3'), draw3);

  /* ========== 实验 4：训练出来的两层注意力 ========== */
  const VOC = [...'天地人山水火木金日月星风云雨花鸟'], V = 16, T = 20, D = 24;
  const SHAPE = [['tok', V, D], ['pos', T, D], ...[1, 2].flatMap(l => ['q', 'k', 'v', 'o'].map(c => [c + l, D, D])), ['out', D, V]];
  let rows, saves, seq = [...'山水火花木金山水火花木金山水火'], at = 14, res;
  const unpack = r => {
    if (r.p) return r.p;
    const bin = atob(r.w), u = new Uint8Array(bin.length); for (let i = 0; i < u.length; i++) u[i] = bin.charCodeAt(i);
    const view = new DataView(u.buffer), p = {}; let o = 0;
    for (const [n, a, b] of SHAPE) { const m = new Float64Array(a * b); for (let i = 0; i < m.length; i++, o += 2) m[i] = view.getInt16(o, true) * r.scale; p[n] = m; }
    return r.p = p;
  };
  const mul = (x, m, a, b) => { const o = new Float64Array(b); for (let i = 0; i < a; i++) if (x[i]) for (let j = 0; j < b; j++) o[j] += x[i] * m[i * b + j]; return o; };
  const model = (p, ids) => {
    let X = ids.map((t, i) => Float64Array.from({ length: D }, (_, d) => p.tok[t * D + d] + p.pos[i * D + d])); const maps = [];
    for (const l of [1, 2]) {
      const Q = X.map(x => mul(x, p['q' + l], D, D)), K = X.map(x => mul(x, p['k' + l], D, D)), U = X.map(x => mul(x, p['v' + l], D, D));
      const A = Q.map((q, i) => softmax(K.slice(0, i + 1).map(k => q.reduce((s, v, d) => s + v * k[d], 0) / Math.sqrt(D)))); maps.push(A);
      X = X.map((x, i) => { const z = new Float64Array(D); A[i].forEach((a, j) => { for (let d = 0; d < D; d++) z[d] += a * U[j][d]; }); const o = mul(z, p['o' + l], D, D); return x.map((v, d) => v + o[d]); });
    }
    return { maps, logits: X.map(x => mul(x, p.out, D, V)) };
  };
  DL.attentionModel = ids => model(unpack(saves[t4.raw]), ids); // 测试用
  const t4 = slider('a4-t', { fmt: i => saves ? saves[i].step + ' 步' : '', on: () => draw4() });
  const input = $('a4-in');
  const setSeq = (s, keep) => { seq = s.filter(c => VOC.includes(c)).slice(-T); if (!seq.length) seq = ['山']; at = seq.length - 1; if (!keep) input.value = seq.join(''); draw4(); };
  input.addEventListener('input', e => { if (!e.isComposing) setSeq([...input.value], true); });
  input.addEventListener('compositionend', () => setSeq([...input.value], true));
  input.addEventListener('change', () => input.value = seq.join(''));
  $('a4-k').innerHTML = VOC.map(c => `<button type="button" data-c="${c}">${c}</button>`).join('') + '<button type="button" data-c="" aria-label="删掉最后一个字">⌫</button>';
  $('a4-k').addEventListener('click', e => { const c = e.target.dataset?.c; if (c != null) setSeq(c ? [...seq, c] : seq.slice(0, -1)); });
  $('a4-go').onclick = () => { if (!res) return; const l = [...res.logits.at(-1)]; setSeq([...seq, VOC[l.indexOf(Math.max(...l))]]); };
  $('a4-seq').addEventListener('click', e => { const i = e.target.dataset?.i; if (i != null) { at = +i; draw4(); } });
  const heat = (cv, A) => {
    const { c, W, d } = DL.canvas(cv), n = A.length, pad = 26, s = (W - pad) / n, paper = rgb('--paper'), blue = rgb('--blue'), wash = rgb('--tail'), ink = rgb('--ink2'), hl = rgb('--hl');
    c.scale(d, d); c.fillStyle = `rgb(${paper})`; c.fillRect(0, 0, W, W); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `500 ${clamp(s * .62, 11, 15)}px "Noto Sans SC", sans-serif`;
    for (let i = 0; i < n; i++) {
      c.fillStyle = `rgb(${ink})`; c.fillText(seq[i], pad / 2, pad + s * (i + .5)); c.fillText(seq[i], pad + s * (i + .5), pad / 2);
      for (let j = 0; j < n; j++) { c.fillStyle = `rgb(${(j > i ? wash : mix(paper, blue, .03 + .97 * A[i][j])).map(Math.round)})`; c.fillRect(pad + s * j + .5, pad + s * i + .5, s - 1, s - 1); }
    }
    c.strokeStyle = `rgb(${hl})`; c.lineWidth = 3; c.strokeRect(pad + 1, pad + s * at, s * n - 2, s);
  };
  [['a4-1', 0], ['a4-2', 1]].forEach(([id, l]) => {
    const cell = e => { const [x, y] = DL.at($(id), e), s = ($(id).clientWidth - 26) / seq.length, i = Math.floor((y - 26) / s), j = Math.floor((x - 26) / s); return i >= 0 && j >= 0 && i < seq.length && j < seq.length ? [i, j] : null; };
    $(id).addEventListener('pointermove', e => { const k = res && cell(e); showTip(e, k && (k[1] > k[0] ? '后面的字，遮住了' : `第 ${k[0] + 1} 个字“${seq[k[0]]}”给第 ${k[1] + 1} 个字“${seq[k[1]]}”的比重：${pct(res.maps[l][k[0]][k[1]])}`)); });
    $(id).addEventListener('pointerleave', () => showTip(null, ''));
    $(id).addEventListener('click', e => { const k = cell(e); if (k) { at = k[0]; draw4(); } });
  });
  let loading;
  const load = () => loading ??= fetch('data/induction.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { rows = j; saves = j.filter(r => r.w); t4.el.max = saves.length - 1; t4.raw = saves.length - 1; draw4(); })
    .catch(() => { $('a4-read').textContent = '模型文件没有加载成功，请刷新页面再试。如果是下载到本地打开的，需要用本地服务器，见 README。'; loading = null; });
  const draw4 = () => {
    if (!saves || !$('a4-1').clientWidth) return;
    const sv = saves[t4.raw]; at = clamp(at, 0, seq.length - 1);
    res = model(unpack(sv), seq.map(c => VOC.indexOf(c)));
    $('a4-seq').innerHTML = seq.map((c, i) => `<button type="button" data-i="${i}" class="${i === at ? 'on' : ''}" aria-pressed="${i === at}">${c}</button>`).join('');
    heat($('a4-1'), res.maps[0]); heat($('a4-2'), res.maps[1]);
    const p = softmax([...res.logits[at]]), ord = p.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 5);
    $('a4-p').innerHTML = ord.map(([v, i]) => `<div class="r"><span>${VOC[i]}</span><span class="bar"><i style="width:${v * 100}%"></i></span><b>${pct(v)}</b></div>`).join('');
    const X = s => Math.sqrt(s), pl = plot($('a4-l'), { x0: 0, x1: X(rows.at(-1).step), y0: 0, y1: 3, l: 28, r: 18 });
    $('a4-l').innerHTML = pl.axes({ xl: '训练步数（前段放大）', yl: '', yt: [0, 1, 2, 3], xt: [0, 100, 300, 1000, 3000].map(X), fmtX: v => Math.round(v * v), fmtY: v => v }) + pl.line(rows.map(r => [X(r.step), r.loss]), 'stroke="var(--red)" stroke-width="2.5"')
      + `<circle cx="${pl.X(X(sv.step))}" cy="${pl.Y(sv.loss)}" r="7" fill="var(--hl)" stroke="var(--ink)" stroke-width="2"/>`;
    const a2 = res.maps[1][at], a1 = res.maps[0][at], j1 = a1.indexOf(Math.max(...a1)), j2 = a2.indexOf(Math.max(...a2)), real = seq[at + 1];
    $('a4-read').innerHTML = `训练 ${sv.step} 步后，在规律已经出现的位置能猜对 <mark>${pct(sv.acc)}</mark>。选中的是第 ${at + 1} 个字“${seq[at]}”：第 1 层最关注第 ${j1 + 1} 个字“${seq[j1]}”（${pct(a1[j1])}），第 2 层最关注第 ${j2 + 1} 个字“${seq[j2]}”（${pct(a2[j2])}），猜下一个字是“<b class="u">${VOC[ord[0][1]]}</b>”${real ? `，实际是“${real}”` : ''}。`;
  };
  const play4 = player('a4-play', () => { if (t4.raw >= saves.length - 1) return false; t4.raw = t4.raw + 1; draw4(); }, { fps: 2, play: '播放训练过程', before: () => { if (!saves) return false; t4.raw = 0; draw4(); } });
  const go4 = (i, s) => { if (!saves) return; play4.stop(); t4.raw = i; setSeq([...s]); };
  DL.tries('a4', { raw: () => go4(0, '山水火花木金山水火花木金山水火'), mid: () => go4(6, '山水火花木金山水火花木金山水火'), done: () => go4(99, '鸟云金雨星鸟云金雨星鸟云金'), norep: () => go4(99, '天火月风鸟水星') });
  onDraw($('a4-1'), () => saves ? draw4() : load());

  DL.quiz('quiz-a', [
    { q: '注意力的比重（softmax 之后）有什么特点？', a: ['可以是负数', '不会是负数，加起来等于 1', '只有一个是 1，其他是 0'], ok: 1, why: '所以输出是各个 Value 的加权平均，重要的占比高，不重要的占比低。只有被遮住的位置才正好是 0。', hint: '看第一个实验里那五个百分比，加起来是多少？' },
    { q: '为什么写作用的模型（如 GPT）需要因果遮罩？', a: ['加快计算', '训练时不让它偷看后面的答案', '减少参数'], ok: 1, why: '它的任务是预测下一个词。如果训练时能直接看到后面的词，就学不到真正的预测能力。', hint: '想想训练时，下一个词就在输入里放着，会发生什么？' },
    { q: '多头注意力的“多头”是什么意思？', a: ['同一层里有几组不同的 Q、K、V 矩阵，各自关注不同的关系', '把同一个计算重复几遍再取平均', '有好几层注意力'], ok: 0, why: '就像头甲负责给代词找线索，头乙负责给动词找搭配，结果合在一起交给下一层。', hint: '在第二个实验里切换“头甲”和“头乙”，矩阵一样吗？' },
  ]);
}
