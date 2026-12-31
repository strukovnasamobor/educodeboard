/* ---------- jezik sučelja ----------
   ZJezik.en: sučelje je na engleskom. Jezik bira korisnik (prozor Info); inače hr, bs, sr i cnr → hrvatski, ostali → engleski.
   Tekstovi u kodu su hrvatski; prijevodi su u rjecnik.js: točan tekst ili uzorak s ¤ na mjestu promjenjivog dijela.
   Prevode se tekst i atributi title, aria-label i placeholder u stranici, osim sadržaja korisnika. */
(() => {
  const KEY = 'zboard:v1:lang';
  const dev = () => { const l = (navigator.languages && navigator.languages[0]) || navigator.language || 'hr'; return /^(?:hr|bs|sr|sh|cnr)(?:[-_]|$)/i.test(l) ? 'hr' : 'en'; };
  const saved = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v === 'hr' || v === 'en' ? v : null; } catch { return null; } };
  const EX = new Map(), PT = new Map(), MISS = new Set(); let ready = false;
  const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function init() {
    if (ready) return; ready = true;
    for (const [h, e] of Object.entries(self.ZRj || {})) {
      if (!h.includes('¤')) { EX.set(h, e); continue; }
      const P = h.split('¤'), k = P.reduce((a, b) => (b.trim().length > a.length ? b.trim() : a), '');
      const r = { re: new RegExp('^' + P.map(rx).join('([\\s\\S]*?)') + '$'), e, k, n: P.join('').length };
      const f = k.slice(0, 3); if (!PT.has(f)) PT.set(f, []); PT.get(f).push(r);
    }
    for (const L of PT.values()) L.sort((a, b) => b.n - a.n);
  }
  const cache = new Map();
  function look(s, d) {
    if (EX.has(s) && !(d && /^[\p{L}\d_]+$/u.test(s))) return EX.get(s); // jedna riječ unutar poruke može biti ime iz programa
    const seen = new Set(), C = [];
    for (let i = 0; i < s.length; i++) { const f = s.slice(i, i + 3); if (seen.has(f)) continue; seen.add(f); const L = PT.get(f); if (L) for (const r of L) if (s.includes(r.k)) C.push(r); }
    C.sort((a, b) => b.n - a.n);
    for (const r of C) { const m = r.re.exec(s); if (!m) continue; let i = 0; return r.e.replace(/¤(\d)?(!)?/g, (x, q, w) => { const v = m[q ? +q : ++i]; return v && d < 5 ? (w ? v.split(', ').map(y => tr(y, 0)).join(', ') : tr(v, d + 1)) : v || ''; }); }
    return null;
  }
  function tr(s, d = 0) {
    const m = /^(\s*(?:\d+:\d+ )?)([\s\S]*?)(\s*)$/.exec(s); if (!m[2] || !/\p{L}/u.test(m[2])) return s;
    init(); const K = (d ? '1' : '0') + m[2]; let r = cache.get(K);
    if (r === undefined) { r = look(m[2], d); if (r === null && !d && m[2].includes('\n')) { const p = m[2].split('\n').map(l => tr(l, 1)).join('\n'); if (p !== m[2]) r = p; } if (r === null && !d) MISS.add(m[2]); if (cache.size > 3000) cache.clear(); cache.set(K, r); }
    return r === null ? s : m[1] + (d ? r : r.replace(/„([^„”“]*)”/g, '“$1”')) + m[3];
  }
  // sadržaj korisnika i programa
  const SKIP = '.CodeMirror,textarea,pre,script,style,.zl,.fhx,[data-raw],svg text,.zt td .vn,.zt td.vn,.zt td .val,.zt td.val,.zt td .fn,.zt td.fn';
  const ATT = ['title', 'aria-label', 'placeholder'], TX = new WeakMap(), AT = new WeakMap();
  const Z = self.ZJezik = {
    en: (saved() || dev()) === 'en', KEY, MISS,
    t: s => (Z.en && s ? tr(String(s)) : s),
    set(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { } if (Z.en === (l === 'en')) return; Z.en = l === 'en'; use(); walk(document.documentElement); dispatchEvent(new Event('zbjezik')); },
    // blok ploče u jeziku korisnika (bez oznake g: hrvatski)
    blk(b, to) {
      const L = to || (Z.en ? 'en' : 'hr'), g = b && b.g === 'en' ? 'en' : 'hr'; if (!b || g === L || typeof b !== 'object') return b;
      const c = x => (typeof x === 'string' ? ZDvoj[L](x) : x), r = { ...b }; delete r.g; if (L === 'en') r.g = 'en';
      if (/^(?:ps|pseudo)$/.test(b.l) && b.c !== undefined) r.c = c(b.c); if (b.tv && b.tv.ps !== undefined) r.tv = { ...b.tv, ps: c(b.tv.ps) };
      return r;
    }
  };
  // Mac (i iPad s tipkovnicom): oznake tipki ⌘ ⌥ ⇧; Ctrl + D je i ondje kraj ulaza
  const MAC = Z.mac = /^(?:Mac|iP)/.test(navigator.platform || '');
  const mk = s => (!MAC ? s : s.replace('Ctrl + Y, ', '').replace(/\bCtrl\b(?! \+ D\b)/g, '⌘').replace(/\bAlt\b/g, '⌥').replace(/\bShift\b/g, '⇧'));
  const one = (M, k, cur, put, f) => { const o = M.get(k) || {}, r = o[f], src = r && r[1] === cur ? r[0] : cur, out = f === 'title' || k.nodeType === 3 && k.parentElement.tagName === 'KBD' ? mk(Z.t(src)) : Z.t(src); if (!r || r[0] !== src || r[1] !== out) { o[f] = [src, out]; M.set(k, o); } if (out !== cur) put(out); };
  const text = n => { const p = n.parentElement; if (!p || p.closest(SKIP) || /^\s*\p{Ll}{1,3}\s*$/u.test(n.nodeValue) && !p.closest('#helpDlg')) return; one(TX, n, n.nodeValue, v => { n.nodeValue = v; }, 't'); };
  const attr = (e, a) => { const v = e.getAttribute(a); if (v && !e.closest('.CodeMirror')) one(AT, e, v, x => e.setAttribute(a, x), a); };
  function walk(e) {
    if (e.nodeType === 3) return text(e); if (e.nodeType !== 1) return;
    if (e.matches('.CodeMirror,script,style')) return;
    for (const a of ATT) if (e.hasAttribute(a)) attr(e, a);
    for (const x of e.querySelectorAll('[title],[aria-label],[placeholder]')) for (const a of ATT) if (x.hasAttribute(a)) attr(x, a);
    if (e.closest(SKIP)) return;
    const w = document.createTreeWalker(e, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, n => (n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeType === 3) text(n);
  }
  const obs = self.MutationObserver && new MutationObserver(L => { for (const m of L) { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'attributes') attr(m.target, m.attributeName); else text(m.target); } });
  function use() {
    self.ZDvoj && (ZDvoj.on = Z.en); document.documentElement.lang = Z.en ? 'en' : 'hr';
    if (!obs) return; obs.disconnect(); if (Z.en || MAC) obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATT });
  }
  document.documentElement.classList.toggle('mac', MAC); use(); if (Z.en || MAC) walk(document.documentElement);
})();
