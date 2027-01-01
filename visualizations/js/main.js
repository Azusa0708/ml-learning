/* 章节切换与复制按钮 */
{
  const names = ['gradient', 'overfit', 'backprop', 'attention'];
  const show = () => {
    const h = location.hash.slice(1), cur = names.includes(h) ? h : 'gradient';
    DL.stopAll();
    for (const n of names) DL.$('ch-' + n).hidden = n !== cur;
    document.querySelectorAll('nav a').forEach(a => a.hash === '#' + cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    DL.chapters[cur]?.();
    scrollTo(0, 0);
  };
  addEventListener('hashchange', show);
  document.querySelectorAll('pre').forEach(p => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'copy'; b.textContent = '复制代码';
    b.onclick = async () => { try { await navigator.clipboard.writeText(p.innerText); b.textContent = '已复制'; } catch { b.textContent = '复制失败，请手动选择'; } setTimeout(() => b.textContent = '复制代码', 1800); };
    p.after(b);
  });
  show();
}
