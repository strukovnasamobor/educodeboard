/* EduCodeBoard: dijagram toka (~dijag)
   Model: { main: [čvorovi], fns: [{ head: 'zbroj(a, b)', body: [čvorovi], ret: 'x' }] }
   Čvor: { t: 'decl' | 'in' | 'out' | 'op' | 'brk', x: tekst }
         { t: 'if', x: uvjet, yes: [...], no: [...] }
         { t: 'for' | 'while' | 'do', x: uvjet, body: [...] }
   Crta se strukturirano odozgo prema dolje; "da" je uvijek lijevo, "ne" desno.
   Klik na crtu: izbornik za dodavanje lika. Klik na lik: promjena teksta ili brisanje. */
(() => {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const KIND = {
    decl: { name: 'Deklaracija varijabli', def: 'cijeli a' },
    in: { name: 'Ulaz', def: 'a' },
    out: { name: 'Izlaz', def: 'a' },
    op: { name: 'Naredba (pridruživanje)', def: 'a = a + 1' },
    if: { name: 'Grananje (ako)', def: 'a > 0' },
    for: { name: 'Petlja za', def: 'i = 1 do n' },
    while: { name: 'Petlja dok je', def: 'a > 0' },
    do: { name: 'Petlja činiti … dok je', def: 'a > 0' },
    brk: { name: 'Prekid petlje (break)', def: '' },
    cnt: { name: 'Nastavak petlje (continue)', def: '' },
    try: { name: 'Pokušaj … uhvati (iznimke)', def: '' },
    cat: { name: 'Uhvati iznimku (vrsta i ime)', def: 'greška e' },
    fin: { name: 'Konačno (izvodi se uvijek)', def: '' },
    blk: { name: 'Blok { … }: varijable u njemu vrijede do kraja bloka', def: '' }
  };
  const ORDER = ['decl', 'in', 'out', 'op', 'if', 'for', 'while', 'do', 'brk', 'cnt', 'try'];
  const ICON = {
    decl: '<rect x="2" y="5" width="20" height="14"/><path d="M5 5v14"/>',
    in: '<path d="M2 5h20l-4 14H6z"/>',
    out: '<path d="M6 5h12l4 14H2z"/>',
    op: '<rect x="2" y="5" width="20" height="14"/>',
    if: '<path d="M12 3l10 9-10 9-10-9z"/>',
    for: '<path d="M12 3l10 9-10 9-10-9z"/><path d="M7 12h10" />',
    while: '<path d="M12 3l10 9-10 9-10-9z"/>',
    do: '<path d="M12 3l10 9-10 9-10-9z"/>',
    brk: '<circle cx="12" cy="12" r="8" fill="#e5484d" stroke="#e5484d"/>',
    cnt: '<circle cx="12" cy="12" r="8" fill="#2f9e5b" stroke="#2f9e5b"/>',
    try: '<rect x="2" y="4" width="12" height="16" stroke-dasharray="3 2"/><path d="M14 8h4v3M15 11h7v5h-7z"/>'
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const ctx2d = document.createElement('canvas').getContext('2d');
  const FONT = '"JetBrains Mono", Consolas, monospace';
  // ugrađene funkcije pseudokoda i ključne riječi: za njih se ne stvara nova funkcija
  const BUILTIN = new Set(['kod_znaka', 'poravnaj', 'oblik', 'učitaj', 'ucitaj', 'učitano', 'greška', 'greška_izvođenja', 'logička_greška', 'neispravan_argument', 'izvan_raspona', 'preljev', 'uhvati', 'baci', 'promijeni', 'decimale', 'ponovi', 'otvori', 'zatvori', 'otvori_datoteku', 'zatvori_datoteku', 'redak', 'ostatak', 'ima_redaka', 'ima_znakova', 'sljedeći_znak', 'postoji', 'sadržaj', 'obriši_datoteku', 'preimenuj', 'sqrt', 'pow', 'abs', 'fabs', 'floor', 'ceil', 'round', 'rint', 'trunc', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'log10', 'log2', 'sqr', 'duljina', 'sortiraj', 'obrni', 'min', 'max', 'rand', 'korijen', 'apsolutno', 'zaokruži', 'cijeli', 'decimalni', 'realni', 'znak', 'znakovi', 'logički', 'par', 'ntorka', 'ako', 'dok', 'za', 'i', 'ili', 'ne', 'mod', 'div', 'PI', 'I', 'ILI', 'NE', 'MOD', 'DIV', 'istina', 'laž', 'ima_ulaza', 'veličinaod']);

  // dijagram je u modelu na hrvatskom; na engleskom se prikazuje i uređuje preveden (V: prikaz, H: upisano → model)
  const EN = () => window.ZDvoj && ZDvoj.on, TR = t => (window.ZJezik ? ZJezik.t(t) : t);
  const WR = { decl: ['', ';', '', ';'], op: ['', ';', '', ';'], in: ['ulaz ', ';', 'input ', ';'], out: ['izlaz ', ';', 'output ', ';'], if: ['ako ', ' onda', 'if ', ' then'], while: ['dok ', ' činiti', 'while ', ' do'], do: ['ako ', ' onda', 'if ', ' then'], for: ['za ', ' činiti', 'for ', ' do'], cat: ['uhvati (', ')', 'catch (', ')'], ret: ['vrati ', ';', 'return ', ';'], head: ['funkcija ', '', 'function ', ''], st: ['', '', '', ''] };
  const cutW = (s, a, b) => { s = s.replace(/^\s+/, ''); if (s.toLowerCase().startsWith(a)) s = s.slice(a.length); return b && s.endsWith(b) ? s.slice(0, -b.length) : s; };
  const V = (t, x) => { if (!EN() || !x) return x; const w = WR[t] || WR.op; let s = cutW(ZDvoj.conv(w[0] + x + w[1], 'hr').s, w[2], t === 'for' || t === 'while' ? '' : w[3]); return t === 'st' ? s : s.trim(); };
  const H = (t, x) => { if (!EN() || !x) return x; const w = WR[t] || WR.op; let v = x; if (t === 'if' || t === 'do') v = v.replace(/^if\s+/i, '').replace(/\s+then$/i, ''); if (t === 'for' || t === 'while') v = v.replace(/^(?:for|while)\s+/i, '').replace(/\s+do$/i, ''); if (t === 'ret') v = v.replace(/^return\s*/i, ''); if (t === 'head') v = v.replace(/^function\s+/i, ''); if (!v) return v; return cutW(ZDvoj.conv(w[2] + v + w[3], 'en').s, w[0], w[1]).replace(/^je\s+/, '').trim(); };
  // imena funkcija i metoda iz dijagrama: ne prevode se
  const own = fl => { if (EN()) ZDvoj.own = new Set(fl.fns.map(f => (String(f.head).match(/([\p{L}_][\p{L}\p{N}_]*)\s*\(/u) || [])[1]).filter(n => n && !/^(?:kon|de)struktor$/.test(n))); };
  const withOwn = (fl, f) => { own(fl); try { return f(); } finally { if (window.ZDvoj) delete ZDvoj.own; } };

  // tekst u liku obojen kao pseudokod (iste boje kao u bloku koda)
  function paint(t) {
    if (!window.CodeMirror || !CodeMirror.runMode || !CodeMirror.modes.pseudo) return esc(t);
    let h = '';
    try { CodeMirror.runMode(t, EN() ? 'pseudo-en' : 'pseudo', (s, st) => { h += st ? '<tspan class="' + st.split(' ').map(c => 'cm-' + c).join(' ') + '">' + esc(s) + '</tspan>' : esc(s); }); }
    catch (e) { return esc(t); }
    return h;
  }
  // zapis kao u pseudokodu: = za pridruživanje, I / ILI / NE / MOD, matematičke funkcije bez Math.
  function norm(t) {
    return String(t || '').split(/("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?)/).map((x, k) => k % 2 ? x : x
      .replace(/←|:=/g, '=')
      .replace(/\s*&&\s*/g, ' I ').replace(/\s*\|\|\s*/g, ' ILI ')
      .replace(/\s*%\s*/g, ' MOD ').replace(/!(?!=)\s*/g, 'NE ')
      .replace(/\b(?:Math|math)\.(\w+)/g, (m, f) => f === 'PI' || f === 'pi' ? 'PI' : f)
      .replace(/\btrue\b/g, 'istina').replace(/\bfalse\b/g, 'laž')
      .replace(/  +/g, ' ')).join('').trim();
  }
  const KIDS = ['yes', 'no', 'body', 'cs', 'fin'];
  function normAll(arr) { for (const n of arr) { if (n.x) n.x = norm(n.x); for (const k of KIDS) if (n[k]) normAll(n[k]); } }
  // za i = 1 do n [korakom k] → { init: 'i = 1', cond: 'i <= n', step: 'i = i + 1' }
  function forParts(x) {
    const m = String(x || '').match(/^([\p{L}_][\p{L}\p{N}_]*)\s*=\s*(.+?)\s+do\s+(.+?)(?:\s+korakom\s+(.+))?$/u);
    if (!m) return null;
    const v = m[1], k = (m[4] || '1').trim(), neg = /^-/.test(k), a = neg ? k.replace(/^-\s*/, '') : k;
    return { init: v + ' = ' + m[2], cond: v + (neg ? ' >= ' : ' <= ') + m[3], step: v + ' = ' + v + (neg ? ' - ' : ' + ') + (/^[\p{L}\p{N}_.]+$/u.test(a) ? a : '(' + a + ')') };
  }
  let fsPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs')) || 22;
  const tw = (t, u) => { ctx2d.font = u + 'px ' + FONT; return ctx2d.measureText(t).width; };

  /* ---------- raspored ---------- */
  // svaki raspored vraća { L, R, h, draw(cx, y, o) }: širina lijevo i desno od osi, visina i crtanje u niz o
  function layout(fl, u) {
    const YES = TR('da'), NO = TR('ne'), H = u * 2.2, G = u * 1.5, PAD = u * 1.1, hs = [];
    const reg = h => hs.push(h) - 1;
    const line = (pts, o, arrow) => o.push('<polyline class="fln" points="' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ') + '"' + (arrow ? ' marker-end="url(#zfa)"' : '') + '/>');
    const label = (x, y, t, o, anchor = 'middle') => o.push('<text class="flb" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + anchor + '">' + esc(t) + '</text>');
    const txt = (x, y, t, o, cls = 'ftx') => o.push('<text class="' + cls + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle" dominant-baseline="central">' + (cls === 'ftx' ? paint(t) : esc(t)) + '</text>');
    // crta na koju se klikom dodaje lik (arr, i): vidljiva crta i šira nevidljiva površina za klik
    const gap = (cx, y1, y2, arr, i, o, arrow = true) => {
      line([[cx, y1], [cx, y2]], o, arrow);
      const k = reg({ ins: arr, i });
      o.push('<line class="fhit" data-i="' + k + '" x1="' + cx.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>');
    };
    function seq(arr) {
      const ns = arr.map((n, i) => node(n, arr, i));
      const L = Math.max(u, ...ns.map(n => n.L)), R = Math.max(u, ...ns.map(n => n.R));
      const h = ns.reduce((s, n) => s + n.h, 0) + G * (ns.length + 1);
      return { L, R, h, draw(cx, y, o) {
        gap(cx, y, y + G, arr, 0, o); y += G;
        ns.forEach((n, i) => { n.draw(cx, y, o); y += n.h; gap(cx, y, y + G, arr, i + 1, o); y += G; });
      } };
    }
    function box(kind, text, h0, extra, part) {
      const w = Math.max(u * 6, tw(text, u) + 2 * PAD + (kind === 'in' || kind === 'out' ? u * 1.6 : 0) + (kind === 'decl' ? u * 0.6 : 0));
      return { L: w / 2, R: w / 2, h: H, draw(cx, y, o) {
        const x0 = cx - w / 2, x1 = cx + w / 2, y1 = y + H, d = u * 0.8, k = h0 === null ? '' : ' data-s="' + h0 + '"' + (part !== undefined ? ' data-p="' + part + '"' : ''), tag = h0 !== null && hs[h0].tag;
        let s;
        if (kind === 'decl') s = '<rect class="fsh" x="' + x0 + '" y="' + y + '" width="' + w + '" height="' + H + '"/><line class="fsh2" x1="' + (x0 + 5) + '" y1="' + y + '" x2="' + (x0 + 5) + '" y2="' + y1 + '"/>';
        else if (kind === 'in') s = '<path class="fsh fin" d="M' + x0 + ' ' + y + 'H' + x1 + 'L' + (x1 - d) + ' ' + y1 + 'H' + (x0 + d) + 'Z"/>';
        else if (kind === 'out') s = '<path class="fsh fout" d="M' + (x0 + d) + ' ' + y + 'H' + (x1 - d) + 'L' + x1 + ' ' + y1 + 'H' + x0 + 'Z"/>';
        else if (kind === 'cat') s = '<path class="fsh" d="M' + (x0 + d / 2) + ' ' + y + 'H' + (x1 - d / 2) + 'L' + x1 + ' ' + (y + H / 2) + 'L' + (x1 - d / 2) + ' ' + y1 + 'H' + (x0 + d / 2) + 'L' + x0 + ' ' + (y + H / 2) + 'Z"/>';
        else if (kind === 'end') s = '<rect class="fsh fel" x="' + x0 + '" y="' + y + '" width="' + w + '" height="' + H + '" rx="' + H / 2 + '"/>';
        else s = '<rect class="fsh" x="' + x0 + '" y="' + y + '" width="' + w + '" height="' + H + '"/>';
        o.push('<g class="fnd' + (k && !tag ? ' zed' : '') + '"' + k + '>' + s);
        txt(cx, y + H / 2, text, o);
        if (extra) extra(cx, y, o);
        o.push('</g>');
      } };
    }
    function diamond(text, h0, part) {
      const dw = Math.max(u * 3.2, tw(text, u) / 2 + u * 2.2), dh = H * 0.7;
      return { dw, dh, draw(cx, y, o) {
        o.push('<g class="fnd zed" data-s="' + h0 + '"' + (part !== undefined ? ' data-p="' + part + '"' : '') + '><path class="fsh fdm" d="M' + cx + ' ' + y + 'L' + (cx + dw) + ' ' + (y + dh) + 'L' + cx + ' ' + (y + 2 * dh) + 'L' + (cx - dw) + ' ' + (y + dh) + 'Z"/>');
        txt(cx, y + dh, text, o);
        o.push('</g>');
      } };
    }
    function node(n, arr, i) {
      const h0 = reg({ node: n, arr, i });
      if (n.t === 'brk' || n.t === 'cnt') {
        const c = n.t === 'cnt', r = Math.max(H * 0.42, tw(c ? 'continue' : 'break', u * 0.62) / 2 + u * 0.3);
        return { L: r, R: r, h: 2 * r, draw(cx, y, o) {
          o.push('<g class="fnd zed" data-s="' + h0 + '"><circle class="' + (c ? 'fcnt' : 'fbrk') + '" cx="' + cx + '" cy="' + (y + r) + '" r="' + r + '"/>');
          txt(cx, y + r, c ? 'continue' : 'break', o, 'ftx fbt');
          o.push('</g>');
        } };
      }
      if (n.t === 'blk') {
        // blok { … }: isprekidani okvir oko naredbi; oznaka u kutu služi za brisanje
        const b = seq(n.body), pd = u * 0.7, tp = u * 1.3, L = Math.max(b.L, u * 3) + pd, R = b.R + pd, h = b.h + tp;
        return { L, R, h, draw(cx, y, o) {
          o.push('<rect class="fsh2" stroke-dasharray="6 5" x="' + (cx - L).toFixed(1) + '" y="' + y + '" width="' + (L + R).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + u * 0.3 + '"/>');
          o.push('<g class="fnd zed" data-s="' + h0 + '"><rect class="fsh" x="' + (cx - L).toFixed(1) + '" y="' + y + '" width="' + u * 2.2 + '" height="' + tp + '" rx="' + u * 0.3 + '"/>'); txt(cx - L + u * 1.1, y + tp / 2, '{ }', o); o.push('</g>');
          line([[cx, y], [cx, y + tp]], o); b.draw(cx, y + tp, o);
        } };
      }
      if (n.t === 'try' || n.t === 'fin') {
        // pokušaj: isprekidani okvir; desno od njega po jedan stupac za svaki uhvati, a ispod konačno
        const frame = (b, name, h0, mw) => { const pd = u * 0.7, tp = u * 1.5, wl = tw(name, u) + u * 1.2, L = Math.max(b.L, mw || 0, wl + u * 0.6) + pd, R = b.R + pd, h = b.h + tp;
          return { L, R, h, tp, draw(cx, y, o) {
            o.push('<rect class="fsh2" stroke-dasharray="6 5" x="' + (cx - L).toFixed(1) + '" y="' + y + '" width="' + (L + R).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + u * 0.3 + '"/>');
            o.push('<g class="fnd zed" data-s="' + h0 + '"><rect class="fsh" x="' + (cx - L).toFixed(1) + '" y="' + y + '" width="' + wl + '" height="' + tp + '" rx="' + u * 0.3 + '"/>'); txt(cx - L + wl / 2, y + tp / 2, name, o); o.push('</g>');
            line([[cx, y], [cx, y + tp]], o); b.draw(cx, y + tp, o);
          } }; };
        if (n.t === 'fin') return frame(seq(n.body), EN() ? 'finally' : 'konačno', h0);
        const f = frame(seq(n.body), EN() ? 'try' : 'pokušaj', h0), C = n.cs.map((c, k) => { const hc = reg({ node: c, arr: n.cs, i: k }), hd = box('cat', EN() ? 'catch (' + V('cat', c.x) + ')' : 'uhvati (' + c.x + ')', hc), b = seq(c.body); return { hd, b, L: Math.max(hd.L, b.L), R: Math.max(hd.R, b.R) }; });
        const Z = (n.fin || []).map((z, k) => node(z, n.fin, k)), g = u * 1.6, yh = f.tp + u * 0.4; let x = f.R; for (const c of C) { x += g; c.x = x + c.L; x = c.x + c.R; }
        const hA = Math.max(f.h, ...C.map(c => yh + H + c.b.h)) + (C.length ? u * 0.8 : 0), hz = Z.reduce((s, z) => s + G + z.h, 0);
        return { L: Math.max(f.L, ...Z.map(z => z.L)), R: Math.max(x, ...Z.map(z => z.R)), h: hA + hz, draw(cx, y, o) {
          f.draw(cx, y, o); const yM = y + hA; line([[cx, y + f.h], [cx, yM]], o); let px = cx + f.R;
          C.forEach((c, k) => { const X = cx + c.x, ym = y + yh + H / 2; line([[px, ym], [X - c.hd.L, ym]], o, true); if (k) label((px + X - c.hd.L) / 2, ym - u * 0.4, NO, o); c.hd.draw(X, y + yh, o); c.b.draw(X, y + yh + H, o); line([[X, y + yh + H + c.b.h], [X, yM], [cx, yM]], o); px = X + c.hd.R; });
          let yz = yM; for (const z of Z) { line([[cx, yz], [cx, yz + G]], o, true); z.draw(cx, yz + G, o); yz += G + z.h; }
        } };
      }
      if (n.t === 'if') {
        const d = diamond(V('if', n.x), h0), yes = seq(n.yes), no = seq(n.no);
        const offL = Math.max(d.dw, yes.R + u * 0.8), offR = Math.max(d.dw, no.L + u * 0.8);
        const body = Math.max(yes.h, no.h), h = Math.max(2 * d.dh, d.dh + body) + u * 0.8;
        return { L: Math.max(d.dw, offL + yes.L), R: Math.max(d.dw, offR + no.R), h, draw(cx, y, o) {
          d.draw(cx, y, o);
          const ym = y + d.dh, xl = cx - offL, xr = cx + offR, yM = y + h;
          line([[cx - d.dw, ym], [xl, ym]], o); label(cx - d.dw - u * 0.3, ym - u * 0.4, YES, o, 'end');
          line([[cx + d.dw, ym], [xr, ym]], o); label(cx + d.dw + u * 0.3, ym - u * 0.4, NO, o, 'start');
          yes.draw(xl, ym, o); no.draw(xr, ym, o);
          line([[xl, ym + yes.h], [xl, yM], [cx, yM]], o);
          line([[xr, ym + no.h], [xr, yM], [cx, yM]], o);
        } };
      }
      const fp = n.t === 'for' && forParts(n.x);
      if (fp) {
        // za i = a do b korakom k: početna vrijednost, uvjet u rombu, tijelo, pa korak na povratku
        const ib = box('op', V('op', fp.init), h0, null, 0), d = diamond(V('if', fp.cond), h0, 1), b = seq(n.body), sb = box('op', V('op', fp.step), h0, null, 2);
        // korak je na gornjoj vodoravnoj crti povratka, tik prije ulaska iznad romba
        const offL = Math.max(d.dw, b.R + u * 0.8), back = u * 0.8, sw = sb.L + sb.R, gapS = u * 1.6;
        const lx = Math.max(offL + b.L + back, gapS + sw + back);
        const top = u * 0.5 + H + u * 0.7; // razmak između početne vrijednosti i romba (u njemu je korak)
        const h = Math.max(ib.h + top + d.dh + b.h + back, ib.h + top + 2 * d.dh) + u * 1.2;
        return { L: Math.max(ib.L, lx), R: Math.max(ib.R, d.dw + u * 1.2), h, draw(cx, y, o) {
          ib.draw(cx, y, o);
          const yj = y + ib.h + u * 0.5 + H / 2, yd = y + ib.h + top;
          line([[cx, y + ib.h], [cx, yd]], o, true);
          d.draw(cx, yd, o);
          const ym = yd + d.dh, bx = cx - offL, yb = ym + b.h, xs = cx - gapS - sw / 2, xl = cx - lx, xr = cx + d.dw + u * 1.2, yE = y + h;
          line([[cx - d.dw, ym], [bx, ym]], o); label(cx - d.dw - u * 0.3, ym - u * 0.4, YES, o, 'end');
          b.draw(bx, ym, o);
          line([[bx, yb], [bx, yb + back * 0.6], [xl, yb + back * 0.6], [xl, yj], [xs - sw / 2, yj]], o, true);
          sb.draw(xs, yj - H / 2, o);
          line([[xs + sw / 2, yj], [cx, yj]], o, true);
          line([[cx + d.dw, ym], [xr, ym], [xr, yE], [cx, yE]], o); label(cx + d.dw + u * 0.3, ym - u * 0.4, NO, o, 'start');
        } };
      }
      if (n.t === 'for' || n.t === 'while') {
        const d = diamond(n.t === 'for' ? (EN() ? 'for ' : 'za ') + V('for', n.x) : V('while', n.x), h0), b = seq(n.body);
        const offL = Math.max(d.dw, b.R + u * 0.8), back = u * 0.8;
        const top = u * 1.8, hIn = d.dh + b.h + back, h0r = Math.max(hIn, 2 * d.dh) + u * 1.2, h = h0r + top; // top: mjesto za povratnu strelicu iznad uvjeta
        return { L: offL + b.L + back, R: d.dw + u * 1.2, h, draw(cx, y, o) {
          line([[cx, y], [cx, y + top]], o, true); y += top;
          d.draw(cx, y, o);
          const ym = y + d.dh, bx = cx - offL, yb = ym + b.h, xl = bx - b.L - back, xr = cx + d.dw + u * 1.2, yE = y + h0r;
          line([[cx - d.dw, ym], [bx, ym]], o); label(cx - d.dw - u * 0.3, ym - u * 0.4, YES, o, 'end');
          b.draw(bx, ym, o);
          // povratak na uvjet
          line([[bx, yb], [bx, yb + back * 0.6], [xl, yb + back * 0.6], [xl, y - u * 1.3], [cx, y - u * 1.3]], o, true);
          line([[cx + d.dw, ym], [xr, ym], [xr, yE], [cx, yE]], o); label(cx + d.dw + u * 0.3, ym - u * 0.4, NO, o, 'start');
        } };
      }
      if (n.t === 'do') {
        const d = diamond(V('do', n.x), h0), b = seq(n.body), w = Math.max(d.dw, b.L) + u * 1.2;
        const h = b.h + 2 * d.dh + u * 1.2;
        return { L: w, R: Math.max(d.dw + u * 1.2, b.R), h, draw(cx, y, o) {
          b.draw(cx, y, o);
          const yd = y + b.h, ym = yd + d.dh, xl = cx - w, xr = cx + d.dw + u * 1.2, yE = y + h;
          d.draw(cx, yd, o);
          line([[cx - d.dw, ym], [xl, ym], [xl, y + G * 0.45], [cx, y + G * 0.45]], o, true); label(cx - d.dw - u * 0.3, ym - u * 0.4, YES, o, 'end');
          line([[cx + d.dw, ym], [xr, ym], [xr, yE], [cx, yE]], o); label(cx + d.dw + u * 0.3, ym - u * 0.4, NO, o, 'start');
        } };
      }
      return box(n.t, V(n.t, n.x), h0);
    }
    // jedan dijagram: elipsa na početku, niz, elipsa na kraju
    function chart(top, arr, bottom, hTop, hBot) {
      const a = box('end', top, hTop), s = seq(arr), z = box('end', bottom, hBot);
      const L = Math.max(a.L, s.L, z.L), R = Math.max(a.R, s.R, z.R);
      return { L, R, h: a.h + s.h + z.h, draw(cx, y, o) { a.draw(cx, y, o); y += a.h; s.draw(cx, y, o); y += s.h; z.draw(cx, y, o); } };
    }
    // izvan funkcija: strukture (ime i članovi) i globalne varijable
    function stBox(text, h0) {
      const ls = String(text).split('\n').map(l => l.trim()).filter(l => l && l !== '{' && !/^\}\s*;?$/.test(l));
      const head = ls[0] || 'struktura', fs = ls.slice(1).map(l => l.replace(/\{$/, '').replace(/;\s*$/, '').trim()).filter(Boolean), LH = u * 1.55;
      const w = Math.max(u * 8, tw(head, u) + 2 * PAD, ...fs.map(f => tw(f, u) + 2 * PAD)), h = H + Math.max(1, fs.length) * LH + u * 0.5;
      return { L: w / 2, R: w / 2, h, draw(cx, y, o) {
        const x0 = cx - w / 2;
        o.push('<g class="fnd zed fst" data-s="' + h0 + '"><rect class="fsh" x="' + x0 + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + u * 0.3 + '"/>');
        o.push('<line class="fsh2" x1="' + x0 + '" y1="' + (y + H) + '" x2="' + (x0 + w) + '" y2="' + (y + H) + '"/>');
        // prvi redak (ime strukture) ima dvostruki lijevi obrub, kao deklaracija
        o.push('<line class="fsh2" x1="' + (x0 + 5) + '" y1="' + y + '" x2="' + (x0 + 5) + '" y2="' + (y + H) + '"/>');
        txt(cx, y + H / 2, head, o);
        fs.forEach((f, i) => o.push('<text class="ftx" x="' + (x0 + PAD).toFixed(1) + '" y="' + (y + H + u * 0.25 + LH * (i + 0.5)).toFixed(1) + '" dominant-baseline="central">' + paint(f) + '</text>'));
        o.push('</g>');
      } };
    }
    const gls = [...(fl.structs || []).map((t, i) => stBox(V('st', t), reg({ st: i }))), ...(fl.globals || []).map((g, i) => box('decl', V('decl', g), reg({ gvar: i })))];
    // funkcije jedna ispod druge, iznad glavnog programa
    const fcs = fl.fns.map(f => chart((/^[^(]*::/.test(f.head) ? '' : EN() ? 'function ' : 'funkcija ') + V('head', f.head), f.body, (EN() ? 'return' : 'vrati') + (f.ret ? ' ' + V('ret', f.ret) : ''), reg({ fn: f, part: 'head' }), reg({ fn: f, part: 'ret' })));
    const mc = chart(EN() ? 'begin' : 'početak', fl.main, EN() ? 'end' : 'kraj', reg({ tag: 'start' }), reg({ tag: 'end' }));
    // nasljeđivanje: strelica (šuplji trokut) od izvedene prema osnovnoj klasi, lijevo od okvira
    const kix = new Map((fl.structs || []).map((t, i) => [isK(t) ? kName(t) : '', i])), inh = (fl.structs || []).flatMap((t, i) => (isK(t) ? kBase(t).replace(/\s*<[\s\S]*>/, '').split(/\s*,\s*/).map(b => [i, kix.get(b)]) : [])).filter(e => e[1] !== undefined && e[1] !== e[0]);
    const lanes = [...new Set(inh.map(e => e[1]))], gm = lanes.length ? u * (1.6 + 0.7 * lanes.length) : 0, gp = [];
    const M = u * 1.2, SP = u * 3, top = M + u * 0.8;
    // početak i kraj svih funkcija i glavnog programa na istoj su okomitoj osi
    const AL = Math.max(mc.L, u * 5, ...fcs.map(c => c.L), ...gls.map(c => c.L + gm)), AR = Math.max(mc.R, u * 5, ...fcs.map(c => c.R), ...gls.map(c => c.R + gm)), W = AL + AR, AX = M + AL, o = [];
    let y = top;
    if (gls.length) {
      label(M, y + u * 0.2, TR('izvan funkcija'), o, 'start'); y += u * 1.2;
      for (const c of gls) { gp.push([AX - c.L, y]); c.draw(AX, y, o); y += c.h + u * 0.9; }
      if (inh.length) { const x0 = Math.min(...gp.map(p => p[0]));
        for (const [a, b] of inh) { const X = x0 - u * (1.5 + 0.7 * lanes.indexOf(b)), [xa, ya] = gp[a], [xb, yb] = gp[b], tr = u * 0.75; o.push('<path class="fln finh" d="M' + xa.toFixed(1) + ' ' + (ya + H / 2).toFixed(1) + 'H' + X.toFixed(1) + 'V' + (yb + H / 2).toFixed(1) + 'H' + (xb - tr).toFixed(1) + '"/><path class="fsh finh" d="M' + (xb - tr).toFixed(1) + ' ' + (yb + H / 2 - tr * 0.6).toFixed(1) + 'L' + xb.toFixed(1) + ' ' + (yb + H / 2).toFixed(1) + 'L' + (xb - tr).toFixed(1) + ' ' + (yb + H / 2 + tr * 0.6).toFixed(1) + 'z"/>'); } }
      y += SP - u * 0.9;
      o.push('<line class="fsep" x1="' + M + '" x2="' + (M + W) + '" y1="' + (y - SP / 2) + '" y2="' + (y - SP / 2) + '"/>');
    }
    for (const c of fcs) {
      c.draw(AX, y, o); y += c.h + SP;
      o.push('<line class="fsep" x1="' + M + '" x2="' + (M + W) + '" y1="' + (y - SP / 2) + '" y2="' + (y - SP / 2) + '"/>');
    }
    const y0 = y;
    mc.draw(AX, y0, o);
    return { svg: o.join(''), ax: AX, w: W + 2 * M, h: y0 + mc.h + M, hs };
  }

  /* ---------- klase ----------
     u modelu: structs 'klasa Tocka\n{\n    − cijeli x;\n    + getX();\n}', a tijela metoda su funkcije s nazivom Tocka::getX() */
  const isK = t => /^(?:[-−–+#]\s*)?klasa\s/iu.test(String(t).trim()), kName = t => (String(t).match(/^\s*(?:[-−–+#]\s*)?klasa\s+((?:[\p{L}_][\p{L}\p{N}_]*::)*[\p{L}_][\p{L}\p{N}_]*)/iu) || [])[1] || '', kAcc = t => (/^\s*[-−–+#]/.test(t) ? String(t).trim()[0].replace(/[-–]/, '−') + ' ' : '');
  const SG = { private: '−', public: '+', protected: '#' }, ACC = { '−': ['privatni', 'privatna'], '-': ['privatni', 'privatna'], '–': ['privatni', 'privatna'], '+': ['javni', 'javna'], '#': ['zaštićeni', 'zaštićena'] };
  const sgOf = w => (/^javn/i.test(w) ? '+' : /^za[šs]ti/i.test(w) ? '#' : '−');
  // članovi: { m: metoda, sg: + − #, cst, ty, n, p }
  function kMem(t) {
    const s = String(t), a = s.indexOf('{'), z = s.lastIndexOf('}'); if (a < 0) return [];
    return s.slice(a + 1, z > a ? z : undefined).split('\n').map(l => l.replace(/;\s*$/, '').trim()).filter(Boolean).map(l => {
      let sg = '', cst = false, st = false, vt = false, pv = false, ov = false, fr = false, del = false; l = l.replace(/\)\s*=\s*(?:obri[šs]i|delete)$/iu, () => { del = true; return ')'; }); const met = /\(/.test(l); let m = l.match(/^([-−–+#])\s*/); if (m) { sg = m[1] === '-' || m[1] === '–' ? '−' : m[1]; l = l.slice(m[0].length); }
      while ((m = l.match(/^(javn[iao]|privatn[iao]|za[šs]ti[ćc]en[iao]|konstantn[iao]|stati[čc]k[iao]|virtualn[iao]|apstraktn[iao]|nadja[čc]an[iao]|prijateljsk[iao]|funkcija)\s+/iu)) && !(!met && /^stat/i.test(m[1]))) { if (/^konst/i.test(m[1])) cst = true; else if (/^stat/i.test(m[1])) st = true; else if (/^virt/i.test(m[1])) vt = true; else if (/^apst/i.test(m[1])) pv = true; else if (/^nadj/i.test(m[1])) ov = true; else if (/^prij/i.test(m[1])) fr = true; else if (!/^funk/i.test(m[1])) sg = sgOf(m[1]); l = l.slice(m[0].length); }
      sg = fr ? '' : sg || (met ? '+' : '−'); if (!met) return { m: false, sg, fr, x: (fr ? 'prijateljska ' : '') + l };
      m = l.match(/^(?:([\s\S]*?(?:\s|(?<=[&*]))))?(operator\s*(?:\[\s*\]|[^\s\p{L}\p{N}_(]+)|[\p{L}_][\p{L}\p{N}_]*)\s*\(([\s\S]*)\)\s*$/u); return m ? { m: true, sg, cst, st, vt, pv, ov, fr, del, ty: (m[1] || '').trim(), n: m[2].replace(/\s+/g, ''), p: m[3].trim() } : null;
    }).filter(Boolean);
  }
  const kBase = t => ((String(t).match(/^\s*(?:[-−–+#]\s*)?klasa\s+(?:[\p{L}_][\p{L}\p{N}_]*::)*[\p{L}_][\p{L}\p{N}_]*\s*(?:<[^{}]*?>)?\s*(?:naslje[đd]uje|:)\s*((?:javn[oia]\s+)?(?:[\p{L}_][\p{L}\p{N}_]*::)*[\p{L}_][\p{L}\p{N}_]*(?:\s*<[^{}\n]*>)?(?:\s*,\s*(?:javn[oia]\s+)?[\p{L}_][\p{L}\p{N}_]*)*)/iu) || [])[1] || '').replace(/(^|,)\s*javn[oia]\s+/giu, (w, z) => (z ? ', ' : ''));
  // parametri predloška: klasa Stog<T>
  const kTP = t => (String(t).match(/^\s*(?:[-−–+#]\s*)?klasa\s+(?:[\p{L}_][\p{L}\p{N}_]*::)*[\p{L}_][\p{L}\p{N}_]*\s*(<[^{}]*?>)(?=\s*(?:\{|$|\n|:|naslje))/iu) || [])[1] || '';
  const tyS = t => (t ? t + (/[&*]$/.test(t) ? '' : ' ') : ''), kIsCD = n => /^(?:kon|de)struktor$/i.test(n);
  // oznake metode: statička, virtualna, apstraktna, nadjačana, konstantna
  const kMod = x => { const e = kIsCD(x.n) ? 'i' : 'a'; return (x.fr ? 'prijateljska ' : '') + (x.st ? 'statička ' : '') + (x.pv ? 'apstraktn' + e + ' ' : x.vt ? 'virtualn' + e + ' ' : '') + (x.ov ? 'nadjačan' + e + ' ' : '') + (x.cst ? 'konstantna ' : ''); };
  const kText = (n, L, b, tp) => 'klasa ' + n + (tp || '') + (b ? ' nasljeđuje ' + b : '') + '\n{\n' + L.map(x => '    ' + (x.sg ? x.sg + ' ' : '') + (x.m ? kMod(x) + tyS(x.ty) + x.n + '(' + x.p + ')' + (x.del ? ' = obriši' : '') : x.x) + ';').join('\n') + '\n}';
  // naziv dijagrama metode: Tocka::konstruktor(cijeli a) : x(a)
  const kH = h => { const m = String(h).match(/^\s*((?:[\p{L}_][\p{L}\p{N}_]*::)*[\p{L}_][\p{L}\p{N}_]*)\s*::\s*(operator\s*(?:\[\s*\]|[^\s\p{L}\p{N}_(]+)|[\p{L}_][\p{L}\p{N}_]*)\s*\(/u); if (!m) return null; let d = 1, i = m[0].length; for (; i < h.length && d; i++) { if (h[i] === '(') d++; else if (h[i] === ')') d--; } return d ? null : { c: m[1], n: m[2].replace(/\s+/g, ''), p: h.slice(m[0].length, i - 1).trim(), il: h.slice(i).trim() }; };
  const nsp = t => String(t || '').replace(/\s+/g, '');
  // više konstruktora: razlikuju se po parametrima
  const kFn = (fl, c, n, p, cst) => { const L = fl.fns.filter(f => { const m = kH(f.head); return m && m.c === c && m.n === n; }), E = p === undefined ? [] : L.filter(f => nsp(kH(f.head).p) === nsp(p)); return (E.length > 1 ? E.find(f => /^konstantna$/i.test(kH(f.head).il) === !!cst) : E[0]) || (L.length > 1 && p !== undefined ? undefined : L[0]); };
  // promjena popisa članova: dijagrami metoda prate popis
  function kSync(fl, old, now) {
    const c0 = kName(old), c = kName(now), HB = x => x.m && !x.del && !x.pv, A = kMem(old).filter(HB), B = kMem(now).filter(HB), used = new Set(), fs = new Map();
    for (const b of B) { const a = A.find(q => q.n === b.n && nsp(q.p) === nsp(b.p) && !used.has(q)); if (a) { used.add(a); fs.set(b, kFn(fl, c0, a.n, a.p, a.cst)); } } for (const b of B) if (!fs.has(b)) { const a = A.find(q => q.n === b.n && !used.has(q)); if (a) { used.add(a); fs.set(b, kFn(fl, c0, a.n, a.p, a.cst)); } }
    const la = A.filter(a => !used.has(a)), lb = B.filter(b => !fs.has(b)); if (la.length === lb.length) lb.forEach((b, i) => { used.add(la[i]); fs.set(b, kFn(fl, c0, la[i].n, la[i].p, la[i].cst)); });
    for (const a of A) if (!used.has(a)) { const f = kFn(fl, c0, a.n, a.p, a.cst); if (f) fl.fns.splice(fl.fns.indexOf(f), 1); }
    let at = -1; for (const b of B) { let f = fs.get(b); if (!f && b.fr) continue; const h = c + '::' + b.n + '(' + b.p + ')'; if (f) { const o = kH(f.head); f.head = h + (o && o.il ? ' ' + o.il : ''); } else { f = { head: h, body: [], ret: '' }; let last = at; if (last < 0) fl.fns.forEach((g, i) => { if (g.head.startsWith(c + '::')) last = i; }); fl.fns.splice(last + 1, 0, f); } at = fl.fns.indexOf(f); }
    return kAcc(now) + kText(c, kMem(now), kBase(now), kTP(now));
  }
  // promjena naziva ili parametara u dijagramu metode prenosi se u klasu; f = null: metoda je obrisana
  function kHead(fl, old, f) {
    const a = kH(old); if (!a) return; const i = (fl.structs || []).findIndex(t => isK(t) && kName(t) === a.c); if (i < 0) return;
    let L = kMem(fl.structs[i]); const ks = L.map((x, i) => i).filter(i => L[i].m && L[i].n === a.n), kp = ks.filter(i => nsp(L[i].p) === nsp(a.p)), k = ks.length > 1 ? (kp.length > 1 ? kp.find(i => !!L[i].cst === /^konstantna$/i.test(a.il)) : kp[0]) : ks[0]; if (k === undefined) return;
    if (!f) L.splice(k, 1); else { const h = f.head.replace(/^\s*(?:[\p{L}_][\p{L}\p{N}_]*\s*::\s*)*/u, a.c + '::'), b = kH(h); if (!b) { f.head = old; return; } f.head = h; L[k].n = b.n; L[k].p = b.p; }
    fl.structs[i] = kAcc(fl.structs[i]) + kText(a.c, L, kBase(fl.structs[i]), kTP(fl.structs[i]));
  }

  /* ---------- funkcije koje se koriste, a još ne postoje ---------- */
  function texts(arr, out) {
    for (const n of arr) {
      if (n.x) out.push(n.x);
      for (const k of KIDS) if (n[k]) texts(n[k], out);
    }
    return out;
  }
  function ensureFns(fl) {
    const all = texts(fl.main, []);
    for (const f of fl.fns) { texts(f.body, all); if (f.ret) all.push(f.ret); }
    const have = new Set(fl.fns.map(f => (f.head.match(/([\p{L}_][\p{L}\p{N}_]*)\s*(?:<[^()]*>\s*)?\(/u) || f.head.match(/^\s*([\p{L}_][\p{L}\p{N}_]*)/u) || [])[1]));
    let added = false; const KN = (fl.structs || []).filter(isK); for (const t of KN) { have.add(kName(t)); for (const x of kMem(t)) if (x.m) have.add(x.n); }
    const KR = KN.length ? new RegExp('(?<![\\p{L}\\p{N}_])((?:' + KN.map(kName).join('|') + ')(?:\\s*<[^;()=]*>)?\\s+)[\\p{L}_][\\p{L}\\p{N}_]*(?=\\s*\\()', 'gu') : null;
    for (const t of all) {
      let s = t.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""'); if (KR) s = s.replace(KR, '$1').replace(/->\s*(?=[\p{L}_])/gu, '.');
      for (const m of s.matchAll(/(^|[^\p{L}\p{N}_.])([\p{L}_][\p{L}\p{N}_]*)\s*\(([^()]*)\)/gu)) {
        const name = m[2];
        if (/::\s*$/.test(m[1]) || /::\s*$/.test(s.slice(0, m.index + m[1].length)) || BUILTIN.has(name) || BUILTIN.has(name.toLowerCase()) || have.has(name) || /(?:^|[^\p{L}\p{N}_])novi\s*$|>\s*$/u.test(s.slice(0, m.index + m[1].length)) && (/novi\s*$/u.test(s.slice(0, m.index + m[1].length)) || /^[^<]*(?<![\p{L}\p{N}_])vektor\s*</u.test(s.slice(0, m.index + m[1].length)))) continue;
        have.add(name);
        const args = m[3].split(',').map(x => x.trim()).filter(Boolean);
        const ps = args.map((x, i) => /^[\p{L}_][\p{L}\p{N}_]*$/u.test(x) ? x : 'p' + (i + 1));
        fl.fns.push({ head: name + '(' + (ps.length ? ps.join(', ') : '...') + ')', body: [], ret: 'x' });
        added = true;
      }
    }
    return added;
  }

  /* ---------- izbornik i uređivanje ---------- */
  let pop = null;
  const closePop = () => { if (pop) { pop.remove(); pop = null; } };
  addEventListener('mousedown', e => { if (pop && !pop.contains(e.target)) closePop(); }, true);
  addEventListener('keydown', e => { if (pop && e.key === 'Escape') { e.stopPropagation(); closePop(); } }, true);
  function popAt(x, y, html) {
    closePop();
    pop = document.createElement('div'); pop.className = 'zfp cm-s-zb'; pop.innerHTML = html;
    document.body.append(pop);
    const r = pop.getBoundingClientRect();
    pop.style.left = Math.max(6, Math.min(x, innerWidth - r.width - 6)) + 'px';
    pop.style.top = Math.max(6, y + r.height + 10 > innerHeight ? y - r.height - 10 : y + 10) + 'px';
    return pop;
  }
  function addMenu(el, h, x, y) {
    const p = popAt(x, y, '<div class="zft">Dodaj lik</div>' + ORDER.map(k => '<button data-k="' + k + '"><svg viewBox="0 0 24 24">' + ICON[k] + '</svg>' + KIND[k].name + '</button>').join(''));
    p.addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const k = b.dataset.k, n = { t: k, x: KIND[k].def };
      if (k === 'if') { n.yes = []; n.no = []; }
      if (k === 'for' || k === 'while' || k === 'do') n.body = [];
      if (k === 'try') { n.body = []; n.cs = [{ t: 'cat', x: KIND.cat.def, body: [] }]; }
      h.ins.splice(h.i, 0, n);
      closePop(); change(el);
      if (k !== 'brk' && k !== 'cnt' && k !== 'try') { const g = [...el.querySelectorAll('.fnd.zed')].find(g => el._fh[+g.dataset.s] && el._fh[+g.dataset.s].node === n); if (g) { const r = g.getBoundingClientRect(); editNode(el, el._fh[+g.dataset.s], r.left, r.bottom - 10, true); } }
    });
  }
  function editGlob(el, h, x, y, fresh) {
    const fl = el._flow, isSt = h.st !== undefined, arr = isSt ? (fl.structs = fl.structs || []) : (fl.globals = fl.globals || []), i = isSt ? h.st : h.gvar;
    // struktura se uređuje bez točke-zareza iza članova (dodaje se u pseudokodu)
    const val = isSt ? String(arr[i]).split('\n').map(l => l.replace(/;\s*$/, '')).join('\n') : arr[i], shown = withOwn(fl, () => V(isSt ? 'st' : 'decl', val));
    const p = popAt(x, y, '<div class="zft">' + (isSt && isK(val) ? 'Klasa (+ javno, − privatno, # zaštićeno)' : isSt ? 'Struktura (ime i članovi)' : 'Globalna varijabla (deklaracija izvan funkcija)') + '</div>' +
      (isSt ? '<textarea class="zfi" spellcheck="false" rows="' + Math.min(14, String(val).split('\n').length + 1) + '">' + esc(shown) + '</textarea>' : '<textarea class="zfi one" rows="1" enterkeyhint="done" autocomplete="off" spellcheck="false">' + esc(shown) + '</textarea>') +
      '<div class="zfr"><button class="del">' + (isSt && isK(val) ? 'Obriši klasu' : isSt ? 'Obriši strukturu' : 'Obriši varijablu') + '</button><button class="ok">U redu</button></div>');
    const inp = p.querySelector('.zfi');
    const ok = () => {
      let v = withOwn(fl, () => H(isSt ? 'st' : 'decl', inp.value.trim()));
      if (isSt) {
        const K = isK(val); if (!/^(?:struktura|klasa)\s/iu.test(v)) v = (K ? 'klasa ' : 'struktura ') + v;
        if (!/\{/.test(v)) v += '\n{\n}';
        // članovi (retci između { i }) dobivaju točku-zarez
        let inB = false;
        v = v.split('\n').map(l => { const t = l.trim(); if (t === '{') { inB = true; return l; } if (/^\}/.test(t)) { inB = false; return l; } return inB && t && !/[;{}]$/.test(t) ? l.replace(/\s*$/, ';') : l; }).join('\n');
        if (K && isK(v) && kName(v)) v = kSync(fl, val, v); arr[i] = v;
      }
      else if (v) arr[i] = norm(v.replace(/;\s*$/, ''));
      closePop(); change(el);
    };
    inp.focus(); if (fresh) { if (isSt) { const m = String(shown).match(/^((?:struktura|klasa|struct|class)\s+)(\S+)/u); if (m) inp.setSelectionRange(m[1].length, m[1].length + m[2].length); } else inp.select(); }
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && (!isSt || e.ctrlKey || e.metaKey)) { e.preventDefault(); ok(); } });
    p.querySelector('.ok').addEventListener('click', ok);
    p.querySelector('.del').addEventListener('click', () => {
      const snap = JSON.stringify(el._flow);
      const kn = isSt && isK(val) ? kName(val) : ''; arr.splice(i, 1); if (kn) fl.fns = fl.fns.filter(f => !f.head.startsWith(kn + '::'));
      closePop(); change(el);
      if (typeof toast === 'function') toast(kn ? 'Klasa obrisana' : isSt ? 'Struktura obrisana' : 'Varijabla obrisana', () => { el._flow = JSON.parse(snap); render(el); syncCode(el); if (typeof save === 'function') save(); });
    });
  }
  // desni klik: funkcija, globalna varijabla ili struktura (izvan glavnog programa)
  function globMenu(el, x, y) {
    const I = { fn: '<rect x="3" y="4" width="18" height="16" rx="8"/><path d="M8 12h8"/>', gv: '<rect x="2" y="5" width="20" height="14"/><path d="M5 5v14"/>', st: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>', kl: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M6.5 3v6M7 13h3M8.5 11.5v3M7 18h3"/>' };
    const p = popAt(x, y, '<div class="zft">Dodaj izvan glavnog programa</div>' +
      '<button data-a="fn"><svg viewBox="0 0 24 24">' + I.fn + '</svg>Funkcija</button>' +
      '<button data-a="gv"><svg viewBox="0 0 24 24">' + I.gv + '</svg>Globalna varijabla</button>' +
      '<button data-a="st"><svg viewBox="0 0 24 24">' + I.st + '</svg>Struktura</button>' +
      '<button data-a="kl"><svg viewBox="0 0 24 24">' + I.kl + '</svg>Klasa</button>');
    p.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const fl = el._flow, a = b.dataset.a;
      let want;
      if (a === 'fn') { let k = 1; const has = n => fl.fns.some(f => f.head.trim().startsWith(n + '(')); while (has('funkcija' + k)) k++; const f = { head: 'funkcija' + k + '(cijeli a)', body: [], ret: 'a' }; fl.fns.push(f); want = h => h.fn === f && h.part === 'head'; }
      else if (a === 'gv') { fl.globals = fl.globals || []; fl.globals.push('cijeli g = 0'); const i = fl.globals.length - 1; want = h => h.gvar === i; }
      else if (a === 'kl') { fl.structs = fl.structs || []; let k = 1; while (fl.structs.some(t => kName(t) === 'Klasa' + k)) k++; const n = 'Klasa' + k; fl.structs.push(kText(n, [{ sg: '−', x: 'cijeli x' }, { m: true, sg: '+', n: 'konstruktor', p: 'cijeli a' }, { m: true, sg: '+', n: 'getX', p: '' }])); fl.fns.push({ head: n + '::konstruktor(cijeli a)', body: [{ t: 'op', x: 'x = a' }], ret: '' }, { head: n + '::getX()', body: [], ret: 'x' }); const i = fl.structs.length - 1; want = h => h.st === i; }
      else { fl.structs = fl.structs || []; let k = 1; while (fl.structs.some(t => new RegExp('^struktura\\s+Nova' + k + '\\b', 'u').test(t))) k++; fl.structs.push('struktura Nova' + k + '\n{\n    cijeli a;\n}'); const i = fl.structs.length - 1; want = h => h.st === i; }
      closePop(); change(el);
      const g = [...el.querySelectorAll('.zfs [data-s]')].find(g => { const h = el._fh[+g.dataset.s]; return h && want(h); });
      if (g) { g.scrollIntoView({ block: 'nearest' }); const r = g.getBoundingClientRect(); editNode(el, el._fh[+g.dataset.s], r.left, r.bottom - 10, true); }
    });
  }
  function editNode(el, h, x, y, fresh) {
    if (h.tag) return;
    if (h.st !== undefined || h.gvar !== undefined) return editGlob(el, h, x, y, fresh);
    const n = h.node, f = h.fn;
    const kind = f ? (h.part === 'head' ? (/::/.test(f.head) ? 'Metoda (naziv i parametri)' : 'Funkcija (naziv i parametri)') : 'Povratna vrijednost') : KIND[n.t].name;
    const vt = f ? h.part : n.t, val = withOwn(el._flow, () => V(vt, f ? (h.part === 'head' ? f.head : f.ret) : n.x));
    const canDel = !f || h.part === 'head';
    const p = popAt(x, y, '<div class="zft">' + esc(kind) + '</div>' + (n && /^(?:brk|cnt|blk|try|fin)$/.test(n.t) ? '' : '<textarea class="zfi one" rows="1" enterkeyhint="done" autocomplete="off" spellcheck="false">' + esc(val) + '</textarea>') +
      '<div class="zfr">' + (canDel ? '<button class="del">' + (f ? (/::/.test(f.head) ? 'Obriši metodu' : 'Obriši funkciju') : 'Obriši lik') + '</button>' : '') + (n && n.t === 'try' ? '<button data-t="cat">+ ' + (EN() ? 'catch' : 'uhvati') + '</button>' + (n.fin && n.fin.length ? '' : '<button data-t="fin">+ ' + (EN() ? 'finally' : 'konačno') + '</button>') : '') + (n && /^(?:brk|cnt|blk|try|fin)$/.test(n.t) ? '' : '<button class="ok">U redu</button>') + '</div>');
    const inp = p.querySelector('.zfi');
    const ok = () => {
      if (!inp) return closePop();
      const v = inp.value.trim() === (val || '').trim() ? (f ? (h.part === 'head' ? f.head : f.ret) : n.x) : withOwn(el._flow, () => H(vt, inp.value.trim()));
      if (f) { if (h.part === 'head') { if (v) { const o = f.head; f.head = v.replace(/^funkcija\s+/, ''); if (/::/.test(o)) kHead(el._flow, o, f); } } else f.ret = norm(v.replace(/^vrati\s*/, '')); }
      else n.x = norm(v);
      closePop(); change(el);
    };
    if (inp) {
      inp.focus(); if (fresh) inp.select(); else inp.setSelectionRange(inp.value.length, inp.value.length);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    }
    for (const b of p.querySelectorAll('[data-t]')) b.addEventListener('click', () => { if (b.dataset.t === 'cat') n.cs.push({ t: 'cat', x: n.cs.length ? '...' : KIND.cat.def, body: [] }); else n.fin = [{ t: 'fin', x: '', body: [] }]; closePop(); change(el); });
    p.querySelector('.ok') && p.querySelector('.ok').addEventListener('click', ok);
    p.querySelector('.del') && p.querySelector('.del').addEventListener('click', () => {
      const snap = JSON.stringify(el._flow);
      if (f) { el._flow.fns.splice(el._flow.fns.indexOf(f), 1); if (/::/.test(f.head)) kHead(el._flow, f.head, null); } else h.arr.splice(h.arr.indexOf(n), 1);
      closePop(); change(el);
      if (typeof toast === 'function') toast(f && /::/.test(f.head) ? 'Metoda obrisana' : f ? 'Funkcija obrisana' : 'Lik obrisan', () => { el._flow = JSON.parse(snap); render(el); syncCode(el); if (typeof save === 'function') save(); });
    });
  }
  function change(el) {
    if (el._tr && typeof exitStep === 'function') exitStep(el);
    ensureFns(el._flow); render(el); syncCode(el);
    if (typeof save === 'function') save();
  }
  // pseudokod iza dijagrama (izvodi se, prevodi i kopira); retci → likovi za korak po korak
  function syncCode(el) {
    const t = toPseudoMap(el._flow); el._pm = t.lines; if (EN()) t.text = ZDvoj.en(t.text);
    if (el._cm && el._cm.getValue() !== t.text) el._cm.setValue(t.text);
  }

  /* ---------- crtanje ---------- */
  function render(el) {
    if (!el._flow) return;
    const u = Math.round(fsPx() * 0.62);
    const r = withOwn(el._flow, () => layout(el._flow, u));
    el._fh = r.hs;
    const svg = el.querySelector('svg.zfs');
    svg.setAttribute('width', Math.ceil(r.w)); svg.setAttribute('height', Math.ceil(r.h));
    svg.setAttribute('viewBox', '0 0 ' + Math.ceil(r.w) + ' ' + Math.ceil(r.h));
    svg.style.fontSize = u + 'px';
    svg.innerHTML = '<defs><marker id="zfa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1L9 5L1 9" class="fah"/></marker></defs>' + r.svg;
    el._fax = [r.ax, Math.ceil(r.w)]; axis(el);
    if (el._hl !== undefined && el._hl !== null) highlight(el, el._hl, true);
  }
  // os dijagrama u sredini okvira koliko širina dopušta; širi dijagram se pri otvaranju pomakne tako da se os vidi u sredini
  function axis(el) {
    const v = el._fv, a = el._fax; if (!v || !a || !v.clientWidth) return;
    const cs = getComputedStyle(v), pl = parseFloat(cs.paddingLeft) || 0, aw = v.clientWidth - pl - (parseFloat(cs.paddingRight) || 0), svg = v.querySelector('svg.zfs');
    svg.style.marginLeft = Math.max(0, Math.min(aw / 2 - a[0], aw - a[1])).toFixed(1) + 'px';
    if (!v._ctr) { v._ctr = true; v.scrollLeft = a[0] + pl - v.clientWidth / 2; }
  }
  // korak po korak: lik retka L (0 = kraj programa) je istaknut i vidljiv
  function highlight(el, L, quiet, part) {
    if (quiet === undefined || typeof quiet === 'number') { part = quiet; quiet = false; }
    el._hl = L; if (!quiet) el._hp = part;
    part = el._hp;
    for (const g of el.querySelectorAll('.zfs .fcur')) g.classList.remove('fcur');
    if (L === null || L === undefined || !el._pm) return;
    const t = L === 0 ? 'end' : el._pm.get(L);
    if (!t) return;
    const k = el._fh.findIndex(h => h && (t === 'start' || t === 'end' ? h.tag === t : t.gvar !== undefined ? h.gvar === t.gvar : t.fn ? h.fn === t.fn && h.part === t.part : h.node === t));
    const g = k >= 0 && ((part !== undefined && part !== null && el.querySelector('.zfs [data-s="' + k + '"][data-p="' + part + '"]')) || el.querySelector('.zfs [data-s="' + k + '"]'));
    if (!g) return;
    g.classList.add('fcur');
    if (quiet) return;
    const v = el._fv, r = g.getBoundingClientRect(), vr = v.getBoundingClientRect();
    if (r.top < vr.top + 10 || r.bottom > vr.bottom - 10) v.scrollTop += r.top - vr.top - v.clientHeight / 3;
    if (r.left < vr.left || r.right > vr.right) v.scrollLeft += r.left - vr.left - v.clientWidth / 3;
  }

  /* ---------- pseudokod: kopiranje dijagrama kao teksta i lijepljenje natrag ---------- */
  const IND = '    ';
  function psSeq(arr, d, o, mp) {
    const p = IND.repeat(d);
    const blk = (b, end = '') => { o.push(p + '{'); psSeq(b, d + 1, o, mp); o.push(p + '}' + end); };
    for (const n of arr) {
      if (n.t !== 'do') mp.set(o.length + 1, n);
      const x = (n.x || '').trim();
      if (n.t === 'decl' || n.t === 'op') o.push(p + x + ';');
      else if (n.t === 'in') o.push(p + (/=\s*redak\s*\(\s*\)$/u.test(x) ? '' : 'ulaz ') + x + ';');
      else if (n.t === 'out') o.push(p + (n.k === 'ispis' ? 'ispis' : 'izlaz') + (x ? ' ' + x : '') + ';');
      else if (n.t === 'brk') o.push(p + 'break;');
      else if (n.t === 'cnt') o.push(p + 'continue;');
      else if (n.t === 'blk') blk(n.body);
      else if (n.t === 'try') {
        if (n.cs.length || n.fin && n.fin.length) o.push(p + 'pokušaj'); blk(n.body);
        for (const c of n.cs) { mp.set(o.length + 1, c); o.push(p + 'uhvati (' + (c.x || '').trim() + ')'); blk(c.body); }
        for (const z of n.fin || []) { mp.set(o.length + 1, z); o.push(p + 'konačno'); blk(z.body); }
      }
      else if (n.t === 'if') {
        o.push(p + 'ako je ' + x + ' onda'); blk(n.yes);
        if (n.no && n.no.length) { o.push(p + 'inače'); blk(n.no); }
      }
      else if (n.t === 'for') { o.push(p + 'za ' + x + ' činiti'); blk(n.body); }
      else if (n.t === 'while') { o.push(p + 'dok je ' + x + ' činiti'); blk(n.body); }
      else if (n.t === 'do') { mp.set(o.length + 1, n.body[0] || n); o.push(p + 'činiti'); blk(n.body, ' dok je ' + x + ';'); mp.set(o.length, n); }
    }
  }
  function toPseudoMap(fl) {
    const o = [], mp = new Map();
    // struktura ili nabrajanje unutar klase: − struktura Cvor { cijeli x; Cvor *s; }
    const nOut = (x, P, w) => { const m = String(x).match(/^\s*(struktura|nabrajanje)([^{]*)\{([\s\S]*)\}\s*$/iu); if (!m) { o.push(P + x + ';'); return; } const e = /^nab/i.test(m[1]), g = w === undefined ? '' : (e ? ['privatno', 'javno', 'zaštićeno'] : ['privatna', 'javna', 'zaštićena'])['−+#'.indexOf(w)] + ' ', B = m[3].split(e ? /,(?![^(]*\))/ : ';').map(q => q.trim()).filter(Boolean), h = P + g + m[1] + (m[2].trim() ? ' ' + m[2].trim() : ''); if (e) o.push(h + ' { ' + B.join(', ') + ' };'); else o.push(h, P + '{', ...B.map(q => P + IND + q + ';'), P + '}'); };
    const kDone = new Set(), fnOut = (f, head, P) => { const hd = { fn: f, part: 'head' }; mp.set(o.length + 1, hd); mp.set(o.length + 2, hd); o.push(P + head, P + '{'); psSeq(f.body, P.length / IND.length + 1, o, mp); mp.set(o.length + 1, { fn: f, part: 'ret' }); if (f.ret && f.ret.trim()) o.push(P + IND + 'vrati ' + f.ret.trim() + ';'); o.push(P + '}'); };
    const KA = (fl.structs || []).filter(isK), kOut = kNm => KA.filter(t => { const n = kName(t), i = n.lastIndexOf('::'); return i > 0 && n.slice(0, i) === kNm; });
    const kIn = (st, P0) => {
      const c = kName(st), g = P0 ? (['privatna', 'javna', 'zaštićena'][Math.max(0, '−+#'.indexOf(kAcc(st)[0]))]) + ' ' : ''; let pm = null; if (kTP(st)) o.push(P0 + 'predložak ' + kTP(st)); o.push(P0 + g + 'klasa ' + (P0 ? c.split('::').pop() : c) + (kBase(st) ? ' nasljeđuje ' + kBase(st) : ''), P0 + '{'); const P = P0 + IND;
      for (const t of kOut(c)) { if (pm !== null) o.push(''); pm = true; kIn(t, P); }
      for (const x of kMem(st)) {
        const ob = !x.m && /^(?:struktura|nabrajanje)[\s{]/iu.test(x.x); if (pm !== null && (x.m || pm || ob)) o.push(''); pm = x.m || ob;
        if (ob) { nOut(x.x, P, x.sg); continue; }
        if (!x.m && x.fr) { o.push(P + x.x + ';'); continue; }
        if (!x.m) { o.push(P + ACC[x.sg][0] + ' ' + x.x + ';'); continue; }
        const f0 = kFn(fl, c, x.n, x.p, x.cst), f = f0 || { head: '', body: [], ret: '' }, ct = kIsCD(x.n), il = String((kH(f.head) || {}).il || '').replace(/^konstantna$/i, ''), hd = (x.fr ? '' : ACC[x.sg][ct ? 0 : 1] + ' ') + kMod(x) + (ct ? '' : 'funkcija ' + tyS(x.ty)) + x.n + '(' + x.p + ')'; if (x.del || x.pv || x.fr && !f0) { o.push(P + hd + (x.del ? ' = obriši' : '') + ';'); continue; } kDone.add(f);
        fnOut(f, hd + (il ? ' ' + il : ''), P);
      }
      o.push(P0 + '}');
    };
    for (const st of fl.structs || []) {
      if (/^\s*nabrajanje[\s{]/iu.test(st)) { nOut(st, ''); o.push(''); continue; }
      if (!isK(st)) { const g = String(st).match(/^(\s*struktura\s+[\p{L}_][\p{L}\p{N}_]*)\s*(<[^{}\n]*>)/iu); if (g) o.push('predložak ' + g[2]); o.push(...(g ? g[1] + String(st).slice(g[0].length) : String(st)).split('\n'), ''); continue; }
      const n0 = kName(st), i0 = n0.lastIndexOf('::'); if (i0 > 0 && KA.some(t => kName(t) === n0.slice(0, i0))) continue; kIn(st, ''); o.push('');
    }
    (fl.globals || []).forEach((g, i) => { mp.set(o.length + 1, { gvar: i }); o.push(String(g).trim().replace(/;\s*$/, '') + ';'); });
    if ((fl.globals || []).length) o.push('');
    for (const f of fl.fns || []) {
      if (!kDone.has(f)) { const h = f.head.trim(), g = h.match(/^([^(]*?(?:operator\s*[^\s\p{L}\p{N}_(]+?|[\p{L}_][\p{L}\p{N}_]*))\s*(<(?:[^()<>]|<[^()<>]*>)*>)(?=\s*\()/u), t = g && !/::/.test(g[0]) && !/operator\s*$/.test(g[1]) ? g : null; if (t) o.push('predložak ' + t[2]); fnOut(f, 'funkcija ' + (t ? t[1] + h.slice(t[0].length) : h), ''); }
    }
    mp.set(o.length + 1, 'start'); o.push('početak');
    psSeq(fl.main || [], 1, o, mp);
    mp.set(o.length + 1, 'end'); o.push('kraj');
    return { text: o.join('\n'), lines: mp };
  }
  const toPseudo = fl => toPseudoMap(fl).text;
  const TYPES = /^(?:stati[čc]k[iao]\s+)?(?:konstanta\s+)?(?:(?:(?:pozitivni|mali|veliki)\s+)*cijeli|decimalni|realni|znak|znakovi|logički|logicki|par|ntorka|vektor|datoteka|(?:mapa|skup)(?=\s*<))(?:\s|<|\[)/iu;
  function fromPseudo(text) {
    const TM = window.ZPred && ZPred.has(String(text), 'ps') ? ZPred.mask(String(text), 'ps') : null; if (!TM) return fromPs0(text);
    const fl = fromPs0(TM.code), dp = x => { if (typeof x === 'string') return TM.dec(x); if (Array.isArray(x)) return x.map(dp); if (x && typeof x === 'object') { for (const k in x) x[k] = dp(x[k]); } return x; };
    if (fl.structs) fl.structs = fl.structs.map(t => { if (!isK(t)) return t.replace(/^(\s*struktura\s+)([\p{L}_][\p{L}\p{N}_]*)/iu, (w, a, n) => a + n + (TM.TP.get(n) || '')); const n = kName(t), b = TM.BS.get(n); return TM.TP.has(n) || b ? t.replace(/^klasa [^\n]*/, 'klasa ' + n + (TM.TP.get(n) || '') + (b ? ' nasljeđuje ' + b : kBase(t) ? ' nasljeđuje ' + kBase(t) : '')) : t; });
    for (const f of TM.FT) { const re = new RegExp('(?<![\\p{L}\\p{N}_:])' + f.n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/^operator/, 'operator\\s*') + '\\s*(?=\\()', 'u'), g = fl.fns.find(x => !x._t && !/::/.test(x.head) && re.test(x.head)); if (g) { g.head = g.head.replace(re, w => w.trim() + f.p); g._t = 1; } }
    fl.fns.forEach(f => { delete f._t; }); return dp(fl);
  }
  // klase, strukture i nabrajanja unutar klase: struktura i nabrajanje postaju član, a klasa s metodama zasebna Lista::Cvor
  const QQ = '\u10A7\u10A7';
  function fromPs0(text) {
    text = String(text); if (!window.ZUgn || !/(?<![\p{L}])nabrajanje(?![\p{L}])/iu.test(text) && !/(?:javna|privatna|za[šs]ti[ćc]ena)\s+(?:klasa|struktura)(?![\p{L}])/iu.test(text)) return fromPs1(text);
    const X = [], TOP = [], AC = new Map(), sp = s => s.replace(/\s+/g, ' ').trim(); let g = 0;
    try { for (; g < 60; g++) {
      const S = ZUgn.src(text), { C, E } = ZUgn.scan(S, 'pseudo'), A = [...E, ...C], q = A.find(x => (x.out || x.kw === 'enum') && !A.some(c => c.out === x)); if (!q) break;
      const w = text.slice(q.s, q.e), i = text.slice(0, q.s).search(/[ \t]*$/), dt = q.kw === 'enum' || !/\(/.test(S.m.slice(q.s, q.e));
      if (!q.out) { TOP.push({ i: q.s, x: 'nabrajanje ' + (q.cl ? 'klasa ' : '') + q.n + ' { ' + sp(q.body) + ' }' }); text = text.slice(0, i) + 'struktura _ugnE' + (TOP.length - 1) + ' { cijeli x; }\n' + w.replace(/[^\n]/g, '') + text.slice(q.e); continue; }
      if (dt) { X.push(q.kw === 'enum' ? 'nabrajanje ' + (q.cl ? 'klasa ' : '') + (q.n ? q.n + ' ' : '') + '{ ' + sp(q.body) + ' }' : 'struktura ' + q.n + ' { ' + sp(text.slice(q.o + 1, q.z)).replace(/;$/, '') + '; }'); text = text.slice(0, i) + { private: 'privatni', public: 'javni', protected: 'zaštićeni' }[q.acc] + ' cijeli _ugn' + (X.length - 1) + 'q;\n' + text.slice(q.e); continue; }
      const n = q.out.n + QQ + q.n; AC.set(n.split(QQ).join('::'), { private: '−', public: '+', protected: '#' }[q.acc]); let t = text.slice(q.s, q.e).replace(/^(?:javna|privatna|za[šs]ti[ćc]ena)\s+/iu, ''); t = t.replace(/^(\S+\s+)[\p{L}_][\p{L}\p{N}_]*/u, (z, a) => a + n) + '\n\n';
      text = text.slice(0, i) + text.slice(q.e); const re = new RegExp('(?<![\\p{L}\\p{N}_:])' + q.out.n + '::' + q.n + '(?![\\p{L}\\p{N}_])', 'gu'), a = q.out.s; text = text.slice(0, a) + t + text.slice(a); text = text.replace(re, n);
      for (const [k, v] of [...AC]) if (k.startsWith(q.n + '::')) { AC.delete(k); AC.set(q.out.n + '::' + k, v); }
    } } catch (e) { return fromPs1(text); }
    if (!g) return fromPs1(text);
    const dp = x => { if (typeof x === 'string') return x.split(QQ).join('::').replace(/(?:cijeli )?_ugn(\d+)q/g, (w, k) => X[k]); if (Array.isArray(x)) return x.map(dp); if (x && typeof x === 'object') for (const k in x) x[k] = dp(x[k]); return x; };
    const fl = dp(fromPs1(text)); if (fl.structs) fl.structs = fl.structs.map(t => { const m = String(t).match(/^\s*struktura _ugnE(\d+)/u); if (m) return dp(TOP[m[1]].x); return isK(t) && AC.has(kName(t)) ? AC.get(kName(t)) + ' ' + t : t; }); return fl;
  }
  function fromPs1(text) {
    // retci i vitičaste zagrade (izvan navodnika) kao zasebni dijelovi
    const tk = [], C = '(?:činiti|ciniti|čini|cini)';
    // naredba u istom retku iza onda / činiti / inače postaje zaseban dio
    const SPLIT = [new RegExp('^(ako\\s.+?\\sonda)\\s+(\\S.*)$', 'iu'), new RegExp('^((?:za|dok)\\s.+?\\s' + C + ')\\s+(\\S.*)$', 'iu'),
      new RegExp('^(' + C + ')\\s+(\\S.*)$', 'iu'), /^(inače|inace)\s+(?!ako\b)(\S.*)$/iu, /^((?:početak|pocetak))\s+(\S.*)$/iu];
    const push = t => {
      t = t.trim();
      for (const re of SPLIT) { const m = t.match(re); if (m && !/["']/.test(m[1])) { tk.push(m[1]); return push(m[2]); } }
      tk.push(t);
    };
    // definicije struktura (struktura Ime { … }) nisu koraci algoritma
    //   (čuvaju se u modelu i vraćaju u pseudokod na početku)
    const T0 = String(text), structs = [], FN = new Set([...String(text).matchAll(/(?<![\p{L}\p{N}_])datoteka\s+&?\s*([\p{L}_][\p{L}\p{N}_]*)/giu)].map(m => m[1]));
    let KP = null; try { if (window.ZKlase && ZKlase.has(String(text), 'ps')) KP = ZKlase.parse(String(text), 'pseudo'); } catch (e) { }
    if (KP) { const src = String(text), P = [], dbl = (c, m) => (m.cst && c.M.some(q => q !== m && q.n === m.n && q.P.map(ZKlase.tkey).join() === m.P.map(ZKlase.tkey).join()) ? ' konstantna' : ''); for (const c of KP.C.values()) {
      const ms = [...c.cts, ...(c.dtor ? [c.dtor] : []), ...c.M, ...(c.fr || [])].sort((a, b) => a.a - b.a), kn = m => (m.ct ? 'konstruktor' : m.dt ? 'destruktor' : m.n), pr = m => src.slice(m.po + 1, m.pz - 1).replace(/\s+/g, ' ').trim();
      const it = [...[...c.F, ...c.SF].map(f => ({ a: f.i, sg: SG[f.acc], x: (f.st ? 'statički ' : '') + f.ty + ' ' + '*'.repeat(f.p) + f.n + f.ds + (f.def === undefined ? '' : ' = ' + f.def) })), ...(c.frc || []).map(n => { const m = new RegExp('prijateljsk[aio]\\s+klasa\\s+' + n, 'iu').exec(src.slice(c.a, c.end)); return { a: c.a + (m ? m.index : 0), sg: '', x: 'prijateljska klasa ' + n }; }), ...(c.del || []).map(m => ({ a: m.a, m: true, del: true, sg: SG[m.acc], ty: m.ret, n: kn(m), p: pr(m) })), ...ms.map(m => ({ a: m.a, m: true, sg: m.fr ? '' : SG[m.acc], fr: m.fr, vt: m.vt && !m.pv, pv: m.pv, ov: m.ov, cst: m.cst, st: m.st, ty: m.ct || m.dt ? '' : m.ret, n: kn(m), p: pr(m) }))].sort((a, b) => a.a - b.a);
      structs.push({ name: c.n, a: c.a, text: kText(c.n, it, c.base && [c.base, ...(c.base2 || [])].map(b => b.n).join(', ')) });
      P.push([c.a, c.end, ms.filter(m => m.bo !== undefined).map(m => 'funkcija ' + c.n + '::' + kn(m) + '(' + pr(m) + ')' + dbl(c, m) + (m.il && m.il.length ? ' ' + src.slice(m.ia, m.ie).replace(/\s+/g, ' ') : '') + '\n' + src.slice(m.bo, m.bz)).join('\n') + '\n']); for (const m of ms) if (m.out) P.push([m.out.a, m.out.e, '']);
    } P.sort((a, b) => b[0] - a[0]); text = src; for (const [a, b, t] of P) text = text.slice(0, a) + t + text.slice(b); }
    text = String(text).replace(/^[ \t]*struktura[ \t]+([\p{L}_][\p{L}\p{N}_]*)\s*\{[^{}]*\}[ \t]*;?/gmu, (m, nm) => { structs.push({ name: nm, a: Math.max(0, T0.search(new RegExp('^[ \\t]*struktura[ \\t]+' + nm + '(?![\\p{L}\\p{N}_])', 'mu'))), text: m.trim() }); return ''; });
    if (KP) structs.sort((a, b) => a.a - b.a);
    const STN = new Set(structs.map(x => x.name));
    for (const line of String(text).replace(/\r\n?/g, '\n').split('\n')) {
      let cur = '', q = null, dz = 0;
      for (let k = 0; k < line.length; k++) {
        const c = line[k];
        if (q) { cur += c; if (c === '\\') { cur += line[++k] || ''; } else if (c === q) q = null; continue; }
        if (c === '"' || c === "'") { q = c; cur += c; continue; }
        if (c === '/' && line[k + 1] === '/' && !cur.trim()) break; // komentar
        // vitičaste zagrade u izrazu (npr. cijeli v[3] = {1, 2, 3}) ostaju dio naredbe
        if (c === '{' && (dz || /[=,({]\s*$/.test(cur) || /(?:^|[^\p{L}\p{N}_])vektor\s*<[^;{}]*>\s*$/u.test(cur) || /(?:^|[^\p{L}\p{N}_])novi\s+[^=;]*[\])]\s*$/u.test(cur))) { dz++; cur += c; continue; }
        if (c === '}' && dz) { dz--; cur += c; continue; }
        if (dz) { cur += c; continue; }
        if (c === '{' || c === '}') { if (cur.trim()) push(cur); tk.push(c); cur = ''; continue; }
        if (c === ';') { if (cur.trim()) push(cur); cur = ''; continue; }
        cur += c;
      }
      if (cur.trim()) push(cur);
    }
    let i = 0;
    const strip = t => t.replace(/;\s*$/, '').trim();
    // goli blok s vlastitim varijablama ostaje blok; bez njih su naredbe dio okoline
    const bare = () => { const b = block(); return b.some(n => n.t === 'decl') ? [{ t: 'blk', x: '', body: b }] : b; };
    const block = () => {
      if (tk[i] === '{') { i++; const out = []; while (i < tk.length && tk[i] !== '}') { if (tk[i] === '{') { out.push(...bare()); continue; } const n = stmt(); if (n) out.push(n); } i++; return out; }
      if (i >= tk.length || tk[i] === '}') return [];
      const n = stmt(); return n ? [n] : [];
    };
    function stmt() {
      const raw = tk[i++], t = strip(raw);
      let m;
      if (!t) return null;
      if (/^poku[šs]aj$/iu.test(t)) {
        const n = { t: 'try', x: '', body: block(), cs: [] }; let q;
        while (tk[i] && (q = /^uhvati\s*\(([\s\S]*)\)$/iu.exec(strip(tk[i])))) { i++; n.cs.push({ t: 'cat', x: q[1].trim(), body: block() }); }
        if (tk[i] && /^kona[čc]no$/iu.test(strip(tk[i]))) { i++; n.fin = [{ t: 'fin', x: '', body: block() }]; }
        return n;
      }
      if ((m = t.match(/^ako\s+(?:je\s+)?(.+?)\s+onda$/iu))) {
        const n = { t: 'if', x: m[1], yes: block(), no: [] };
        const nx = tk[i] && strip(tk[i]);
        if (nx && (m = nx.match(/^(?:inače|inace)\s+(ako\s+.+)$/iu))) { tk[i] = m[1]; n.no = [stmt()]; }
        else if (nx && /^(?:inače|inace)$/iu.test(nx)) { i++; n.no = block(); }
        return n;
      }
      if ((m = t.match(/^za\s+(.+?)\s+(?:činiti|ciniti|čini|cini)$/iu))) return { t: 'for', x: m[1], body: block() };
      if ((m = t.match(/^dok\s+(?:je\s+)?(.+?)\s+(?:činiti|ciniti|čini|cini)$/iu))) return { t: 'while', x: m[1], body: block() };
      if (/^(?:činiti|ciniti|čini|cini)$/iu.test(t)) {
        const body = block(); let x = '';
        const nx = tk[i] && strip(tk[i]);
        if (nx && (m = nx.match(/^dok\s+(?:je\s+)?(.+)$/iu))) { x = m[1]; i++; }
        return { t: 'do', x, body };
      }
      // rad s datotekama crta se pravokutnikom: ulaz d, x → d.ulaz(x)
      if ((m = t.match(/^(ulaz|izlaz|ispis)\s+([\p{L}_][\p{L}\p{N}_]*)\s*(?:,\s*(.*))?$/iu)) && FN.has(m[2])) return { t: 'op', x: m[2] + '.' + m[1].toLowerCase() + '(' + (m[3] || '') + ')' };
      if (/^datoteka\s[^=]*=\s*otvori/iu.test(t)) return { t: 'op', x: t };
      if (/^[\p{L}_][\p{L}\p{N}_.\[\]]*\s*(?:=|:=|←)\s*redak\s*\(\s*\)$/u.test(t) && !FN.has('redak')) return { t: 'in', x: t };
      if ((m = t.match(/^ulaz(?:\s+(.*))?$/iu))) return { t: 'in', x: m[1] || '' };
      if ((m = t.match(/^(izlaz|ispis)(?:\s+(.*))?$/iu))) return m[1].toLowerCase() === 'ispis' ? { t: 'out', x: m[2] || '', k: 'ispis' } : { t: 'out', x: m[2] || '' };
      if (/^(?:break|prekid|prekini)$/iu.test(t)) return { t: 'brk', x: '' };
      if (/^(?:continue|nastavi)$/iu.test(t)) return { t: 'cnt', x: '' };
      return { t: TYPES.test(t) || /^[\p{L}_][\p{L}\p{N}_]*\u10A0[^\s]*\s+\*?\s*[\p{L}_]/u.test(t) || STN.has((t.replace(/^(?:stati[čc]k[iao]\s+)?(?:konstanta\s+)?/iu, '').match(/^([\p{L}_][\p{L}\p{N}_]*)\s+\*?\s*[\p{L}_]/u) || [])[1]) ? 'decl' : 'op', x: t };
    }
    const fl = { main: [], fns: [] };
    if (structs.length) fl.structs = structs.map(x => x.text);
    let inMain = false;
    while (i < tk.length) {
      const t = strip(tk[i]); let m;
      if ((m = t.match(/^(?:funkcija|potprogram)\s+(.+)$/iu))) {
        i++;
        const body = block(); let ret = '';
        const last = body[body.length - 1];
        if (last && last.t === 'op' && (m = last.x.match(/^vrati(?:\s+(.*))?$/iu))) { body.pop(); ret = m[1] || ''; }
        fl.fns.push({ head: t.replace(/^(?:funkcija|potprogram)\s+/iu, ''), body, ret });
      }
      else if (/^(?:početak|pocetak)$/iu.test(t)) {
        i++; inMain = true;
        let z = i; if (tk[i] === '{') for (let d = 0; z < tk.length; z++) { if (tk[z] === '{') d++; else if (tk[z] === '}' && !--d) break; }
        if (tk[i] === '{' && !tk.slice(z + 1).some(x => /^kraj$/iu.test(strip(x)))) fl.main.push(...block());
        else while (i < tk.length && !/^kraj$/iu.test(strip(tk[i]))) { if (tk[i] === '{') { fl.main.push(...bare()); continue; } if (tk[i] === '}') { i++; continue; } const n = stmt(); if (n) fl.main.push(n); }
        i++;
      }
      else {
        if (tk[i] === '{' || tk[i] === '}') { i++; continue; }
        const n = stmt();
        // deklaracija izvan funkcija prije početka glavnog programa: globalna varijabla
        if (n && n.t === 'decl' && !inMain && !fl.main.length) (fl.globals = fl.globals || []).push(n.x);
        else if (n) fl.main.push(n);
      }
    }
    return fl;
  }
  // dijagram kao prikaz bloka koda: pseudokod je u (skrivenom) uređivaču bloka
  function attach(el, model) {
    const fl = model && Array.isArray(model.main) ? model : { main: [], fns: [] };
    if (!fl.fns) fl.fns = [];
    normAll(fl.main); for (const f of fl.fns) { normAll(f.body); f.ret = norm(f.ret); }
    ensureFns(fl);
    el._flow = fl; el._hl = null; el.dataset.view = 'dijag';
    let v = el.querySelector('.fdv');
    if (!v) {
      v = document.createElement('div'); v.className = 'fdv';
      v.innerHTML = '<svg class="zfs cm-s-zb" xmlns="' + SVGNS + '"></svg>';
      el.querySelector('.ed').prepend(v);
      v.querySelector('svg').addEventListener('click', e => {
        if (!el._flow) return;
        const g = e.target.closest('[data-s]'), hit = e.target.closest('[data-i]');
        // korak po korak: klik na lik izvodi program do tog lika
        if (el._tr) {
          if (!g) return;
          const h = el._fh[+g.dataset.s];
          for (const [L, t] of el._pm) if (t === h.node || t === h.tag || (t.fn && t.fn === h.fn && t.part === h.part) || (h.gvar !== undefined && t.gvar === h.gvar)) { if (typeof goLine === 'function') goLine(el, L); break; }
          return;
        }
        if (g) { const h = el._fh[+g.dataset.s]; if (h) editNode(el, h, e.clientX, e.clientY); return; }
        if (hit) { const h = el._fh[+hit.dataset.i]; if (h) addMenu(el, h, e.clientX, e.clientY); }
      });
      v.addEventListener('contextmenu', e => {
        if (!el._flow || el._tr) return;
        e.preventDefault();
        globMenu(el, e.clientX, e.clientY);
      });
    }
    el._fv = v; if (!v._ro && typeof ResizeObserver === 'function') { v._ro = new ResizeObserver(() => axis(el)); v._ro.observe(v); }
    render(el); syncCode(el);
    return el;
  }
  function detach(el) {
    const v = el.querySelector('.fdv'); if (v) v.remove();
    delete el._flow; delete el._fv; delete el._pm; delete el.dataset.view;
  }
  function renderAll() { for (const el of document.querySelectorAll('.cb[data-view=dijag]')) render(el); }
  window.ZFlow = { attach, detach, render, renderAll, highlight, ensureFns, toPseudo, fromPseudo };
})();
