/* EduCodeBoard: pomoćna skripta za stranicu na kojoj je ugrađen kod ili ploča (<iframe>).
   Preglednik visinu tipkovnice na mobitelu javlja samo glavnoj stranici, a ne i ugrađenom okviru, pa je ova skripta prosljeđuje.
   Okviru šalje samo dva podatka: je li tipkovnica otvorena i dokle se okvir vidi. Stranicu ne mijenja i ništa ne sprema. */
(() => {
  const V = window.visualViewport, me = document.currentScript;
  if (!V || !me || window.__ecbUgradnja) return;
  window.__ecbUgradnja = true;
  const origin = new URL(me.src).origin, top = {};
  let raf = 0;
  const live = new Set(); // okviri koji su se javili; još neučitanima (loading="lazy") ne šalje se ništa
  const send = () => {
    raf = 0;
    // tipkovnica je otvorena kad je vidljivi dio osjetno niži od najvišeg pri istoj širini
    const h = V.height * V.scale, w = Math.round(V.width * V.scale);
    top[w] = Math.max(top[w] || 0, h);
    const k = top[w] - h > 120;
    if (live.size) for (const f of document.querySelectorAll('iframe')) {
      if (!live.has(f.contentWindow)) continue;
      const r = f.getBoundingClientRect();
      f.contentWindow.postMessage({ ecb: 1, k, b: Math.round(V.offsetTop + V.height - r.top - f.clientTop) }, origin);
    }
  };
  const soon = () => { if (!raf) raf = requestAnimationFrame(send); };
  V.addEventListener('resize', soon);
  V.addEventListener('scroll', soon);
  addEventListener('resize', soon);
  addEventListener('scroll', soon, { capture: true, passive: true });
  document.addEventListener('fullscreenchange', soon);
  // okvir se javlja kad se učita i kad se u njemu dodirne polje
  addEventListener('message', e => { if (e.origin === origin && e.data && e.data.ecb === 'upit') { live.add(e.source); soon(); } });
  send();
})();
