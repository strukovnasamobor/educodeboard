/* cjelobrojni tipovi u prijevodu: short = mali cijeli, long = veliki cijeli, unsigned = pozitivni
   vrste: s i l us ui ul uc (unsigned char); prevoditelj radi s int, a ovdje se imenima vraćaju pravi tipovi */
(function () {
const ID = '[\\p{L}_][\\p{L}\\p{N}_]*', NB = '(?<![\\p{L}\\p{N}_.])', NA = '(?![\\p{L}\\p{N}_])';
const ADJ = NB + '((?:(?:pozitivni|mali|veliki)[ \\t]+)+)(cijeli|znak)' + NA;
const R = (s, f = 'gu') => new RegExp(s, f);
const SIZE = { s: 2, us: 2, i: 4, ui: 4, l: 8, ul: 8, uc: 1 };
// tekst i komentari kao razmaci iste duljine
function mask(c, l) {
  const sp = m => m.replace(/[^\n]/g, ' ');
  if (l === 'pseudo') return c.split('\n').map(x => { x = x.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, m => '"' + ' '.repeat(Math.max(0, m.length - 2)) + (m.length > 1 ? '"' : '')); const k = typeof pComment === 'function' ? pComment(x) : x.indexOf('//'); return k >= 0 ? x.slice(0, k) + ' '.repeat(x.length - k) : x; }).join('\n');
  return c.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, m => (m[0] === '/' ? sp(m) : '"' + ' '.repeat(m.length - 2) + '"')).replace(/^[ \t]*#[^\n]*/gm, sp);
}
const TYP = {
  c: NB + '(?:(?:unsigned|signed|long|short|int|char|double)' + NA + '\\s*)+',
  java: NB + '(?:int|long|short)' + NA, cs: NB + '(?:int|long|short|uint|ulong|ushort)' + NA,
  pseudo: NB + '(?:(?:pozitivni|mali|veliki)[ \\t]+)*(?:cijeli|znak)' + NA
};
TYP.cpp = TYP.c;
function kind(w, l) {
  if (l === 'pseudo') { const u = /pozitivni/.test(w); if (/znak/.test(w)) return u ? 'uc' : null; return (u ? 'u' : '') + (/mali/.test(w) ? 's' : /veliki/.test(w) ? 'l' : 'i'); }
  if (l === 'cs' && w[0] === 'u') return 'u' + w[1];
  if (l === 'java' || l === 'cs') return w[0];
  if (/double/.test(w)) return null; const u = /unsigned/.test(w); if (/char/.test(w)) return u ? 'uc' : null;
  return (u ? 'u' : '') + (/short/.test(w) ? 's' : /long/.test(w) ? 'l' : 'i');
}
// deklaracije redom: { n, k, w (zapis tipa), a, b (mjesto tipa), at (mjesto imena), g (broj deklaracije), fn, st (naredba) }
function decls(code, l) {
  const m = mask(code, l), out = []; let g = 0;
  for (const x of m.matchAll(R(TYP[l]))) {
    const w = x[0].trim(), k0 = kind(w, l); let k = x.index + x[0].trimEnd().length; if (!k0) continue;
    const pre = m.slice(m.lastIndexOf('\n', x.index) + 1, x.index), st = /^\s*(?:\}\s*)?(?:(?:public|private|protected|static|const|final|readonly)\s+)*$/.test(pre); g++;
    for (;;) {
      const t = R('^\\s*(?:\\[\\s*,*\\s*\\]\\s*)*[*&\\s]*(?:const\\s+)?(' + ID + ')', 'u').exec(m.slice(k)); if (!t) break;
      const at = k + t[0].length - t[1].length; k += t[0].length; const fn = /^\s*\(/.test(m.slice(k)) && !/^\s*\(\s*(?:\d|"|\))/.test(m.slice(k)) || /^\s*\(\s*\)/.test(m.slice(k));
      let d = 0, e = k; if (!fn) for (; e < m.length; e++) { const c = m[e]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (!d && (c === ',' || c === ';' || c === '\n' && l === 'pseudo')) break; }
      out.push({ n: t[1], k: k0, w, a: x.index, b: x.index + w.length, at, e, g, fn, st, arr: /^\s*\[/.test(m.slice(k)) || /\[/.test(t[0]) });
      k = e; if (fn || m[k] !== ',') break; k++;
      if (R('^\\s*(?:(?:const|final|ref|out|struct)\\s+)*' + ID + '(?:\\s*<[^>]*>)?(?:\\s*\\[[,\\s]*\\])*[\\s*&]+' + ID, 'u').test(m.slice(k)) && !/^\s*\*/.test(m.slice(k))) break;
    }
  }
  return out;
}
const NAMES = {
  pseudo: { s: 'mali cijeli', i: 'cijeli', l: 'veliki cijeli', us: 'pozitivni mali cijeli', ui: 'pozitivni cijeli', ul: 'pozitivni veliki cijeli', uc: 'pozitivni znak' },
  c: { s: 'short', i: 'int', l: 'long long', us: 'unsigned short', ui: 'unsigned int', ul: 'unsigned long long', uc: 'unsigned char' },
  java: { s: 'short', i: 'int', l: 'long', us: 'int', ui: 'long', ul: 'long', uc: 'char' },
  cs: { s: 'short', i: 'int', l: 'long', us: 'ushort', ui: 'uint', ul: 'ulong', uc: 'char' }
};
NAMES.cpp = NAMES.c;
const WIDE = ['uc', 's', 'us', 'i', 'ui', 'l', 'ul'], wider = (a, b) => (WIDE.indexOf(a) > WIDE.indexOf(b) ? a : b);
const splitT = s => { const r = []; let d = 0, q = ''; for (const c of s) { if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (c === ',' && !d) { r.push(q); q = ''; } else q += c; } r.push(q); return r; };
const endP = (m, i) => { let d = 0; for (; i < m.length; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i]) && !--d) return i; } return -1; };

// vraća tipove u prevedeni kod
function apply(out, to, SD, LL) {
  const C = to === 'c' || to === 'cpp', T = NAMES[to], src = new Map(); if (!T) return out;
  for (const d of SD) (src.get(d.n) || src.set(d.n, []).get(d.n)).push(d.k);
  const J = to === 'java' || to === 'cs', JV = to === 'java';
  const eff = k => (JV ? { us: 'i', ui: 'l', ul: 'l' }[k] || k : k);
  let forced = new Map(), D = null;
  const nameK = () => {
    D = decls(out, to); const seen = new Map(), cnt = new Map(); for (const d of D) cnt.set(d.n, (cnt.get(d.n) || 0) + 1);
    for (const d of D) {
      const s = src.get(d.n), i = seen.get(d.n) || 0; seen.set(d.n, i + 1); d.k0 = d.k;
      if (d.k === 'uc') continue;
      if (s) d.k = eff(new Set(s).size === 1 ? s[0] : cnt.get(d.n) === s.length ? s[i] : s.reduce(wider)); if (d.k === 'uc') d.k = d.k0;
      if (forced.has(d.n)) d.k = forced.get(d.n);
    }
  };
  nameK();
  const K = () => { const r = new Map(); for (const d of D) r.set(d.n, r.has(d.n) ? wider(r.get(d.n), d.k) : d.k); return r; };
  const oth = new Set(); { const m = mask(out, to); for (const x of m.matchAll(R(NB + '(?:double|float|decimalni|realni|char|znak|bool|boolean|logički|string|String|znakovi)' + NA + '(?:\\[[,\\s]*\\])*[\\s*&]+(' + ID + ')'))) oth.add(x[1]); }
  let V = K();
  // vrsta izraza: null nepoznato (decimalni, tekst…)
  const ek = e => {
    e = e.trim(); if (!e) return null; let m;
    if ((m = /^\((int|long|short|uint|ulong|ushort)\)\s*/.exec(e))) { const r = e.slice(m[0].length); if (/^\(/.test(r) ? endP(r, 0) === r.length - 1 : /^[\w.]+$/.test(r)) return kind(m[1], to); }
    if (/^\(/.test(e) && endP(e, 0) === e.length - 1) return ek(e.slice(1, -1));
    if ((m = /^\(long(?: long)?\)\s*/.exec(e))) { const r = e.slice(m[0].length); if (/^\(/.test(r) ? endP(r, 0) === r.length - 1 : /^[\w.]+$/.test(r)) return 'l'; }
    let q = -1, d = 0; for (let i = 0; i < e.length; i++) { if ('([{'.includes(e[i])) d++; else if (')]}'.includes(e[i])) d--; else if (e[i] === '?' && !d) { q = i; break; } }
    if (q >= 0) return splitQ(e.slice(q + 1));
    if (/==|!=|<=|>=|&&|\|\||"|(?<!<)<(?!<)|(?<!>)>(?!>)|^!/.test(e.replace(/\([^()]*\)|\[[^\[\]]*\]/g, ''))) return null;
    let r = 's', n = 0, un = true;
    for (let i = 0; i < e.length;) {
      const s = e.slice(i);
      if ((m = /^\((?:unsigned )?long(?: long)?\)\s*/.exec(s))) { r = wider(r, 'l'); i += m[0].length; continue; }
      if ((m = /^(?:0[xX][\da-fA-F]+|\d+)(?![\w.])[uUlL]*/.exec(s)) || (m = /^(?:0[xX][\da-fA-F]+|\d+)[uUlL]+/.exec(s))) { const v = Number(m[0].replace(/[uUlL]+$/, '')); r = wider(r, v > 4294967295 || /[lL]/.test(m[0]) ? 'l' : v > 2147483647 ? (C ? 'l' : 'ui') : v > 32767 ? 'i' : 's'); n++; i += m[0].length; continue; }
      if (/^\d*\.\d|^\d+[.eE]/.test(s)) return null;
      if ((m = R('^' + ID, 'u').exec(s))) {
        i += m[0].length; const nx = e.slice(i);
        if (/^\s*\./.test(nx)) { const z = /^\s*\.\s*(length|Length|size|Count)\b(?:\(\))?/.exec(nx); if (z) { r = wider(r, 'i'); n++; i += z[0].length; } else if (/^(Math|Integer|Long|Short)$/.test(m[0]) && !/^\s*\.\s*(?:max|min|abs|Max|Min|Abs)\b/.test(nx)) return null; else i += /^\s*\./.exec(nx)[0].length; continue; }
        if (/^\s*\(/.test(nx)) { const o = i + nx.indexOf('('), z = endP(e, o); if (z < 0) return null; if (V.has(m[0])) r = wider(r, V.get(m[0])), n++; else if (/^(?:max|min|abs|Max|Min|Abs|llabs|labs)$/.test(m[0])) for (const a of splitT(e.slice(o + 1, z))) { const t = ek(a); if (!t) return null; r = wider(r, t); n++; } else return null; i = z + 1; continue; }
        if (!V.has(m[0]) || oth.has(m[0])) { if (/^(?:int|long|short|uint|ulong|ushort)$/.test(m[0])) { i = i; continue; } return null; }
        r = wider(r, V.get(m[0])); n++; continue;
      }
      if (e[i] === '[') { const z = endP(e, i); if (z < 0) return null; i = z + 1; continue; }
      if (e[i] === '-' ) un = false;
      i++;
    }
    if (!n) return null;
    const one = R('^-?\\s*[\\p{L}\\p{N}_.]+(?:\\[[^\\[\\]]*\\])*(?:\\([^()]*\\))?$', 'u').test(e); if (one) return !un && r[0] === 'u' ? 'l' : r;
    if (to === 'cs' && r === 'ui' && (!un || names(e).some(x => V.has(x) && V.get(x)[0] !== 'u'))) return 'l';
    return /^(?:s|us|uc)$/.test(r) ? 'i' : r;
  };
  const splitQ = s => { let d = 0, c = 0; for (let i = 0; i < s.length; i++) { if ('([{'.includes(s[i])) d++; else if (')]}'.includes(s[i])) d--; else if (!d && s[i] === '?') c++; else if (!d && s[i] === ':' && !c--) { const a = ek(s.slice(0, i)), b = ek(s.slice(i + 1)); return a && b ? wider(a, b) : null; } } return null; };
  const names = e => [...e.replace(/\[[^\[\]]*\]/g, '').matchAll(R(ID))].map(x => x[0]);
  const lhs = s => { const q = s.replace(/\[[^\[\]]*(?:\[[^\[\]]*\][^\[\]]*)*\]/g, '').replace(/\s/g, ''); const m = R('(' + ID + ')$', 'u').exec(q); return m && !oth.has(m[1]) ? m[1] : null; };
  // sve dodjele, povratne vrijednosti i argumenti: [ime, a, b, znak]
  const sites = () => {
    const m = mask(out, to), r = [];
    for (const x of m.matchAll(/(?<![=!<>])(<<|>>|[-+*\/%&|^])?=(?![=>])/g)) {
      let a = x.index + x[0].length, e = a, d = 0; for (; e < m.length; e++) { const c = m[e]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (!d && (c === ',' || c === ';')) break; }
      let b = x.index, d2 = 0; while (b > 0) { const c = m[b - 1]; if (')]'.includes(c)) d2++; else if ('(['.includes(c)) { if (!d2) break; d2--; } else if (!d2 && /[;{},\n:?]/.test(c)) break; b--; }
      const n = lhs(m.slice(b, x.index).trim()); if (n && V.has(n)) r.push({ n, a, b: e, op: x[1] || '' });
    }
    const fs = D.filter(d => d.fn && /^\s*\([^;]*?\)\s*\{/.test(m.slice(d.at + d.n.length)));
    for (const f of fs) { const o = m.indexOf('{', f.at), z = endP(m, o); for (const x of m.slice(o, z).matchAll(/\breturn\b([^;]+);/g)) r.push({ n: f.n, a: o + x.index + 6, b: o + x.index + 6 + x[1].length, op: '' }); }
    // parametri korisničkih funkcija
    for (const x of m.matchAll(R(NB + '(' + ID + ')\\s*\\(([^(){};]*)\\)\\s*\\{'))) {
      if (/^(?:if|for|while|switch|catch)$/.test(x[1])) continue;
      const p0 = x.index + x[0].indexOf('(') + 1, ps = D.filter(d => d.at >= p0 && d.at < p0 + x[2].length), L = splitT(x[2]); let c = p0;
      const at = L.map(q => { const y = ps.find(d => d.at >= c && d.at < c + q.length); c += q.length + 1; return y; });
      for (const y of m.matchAll(R('(?<![\\p{L}\\p{N}_])' + x[1] + '\\s*\\('))) { const o = y.index + y[0].length, z = endP(m, o - 1); if (z < 0 || o === p0) continue; let k = o; splitT(m.slice(o, z)).forEach((q, i) => { if (at[i] && !/\b(?:ref|out)\b|^\s*[&*]/.test(q)) r.push({ n: at[i].n, a: k, b: k + q.length, op: '', arr: at[i].arr, dk: at[i], arg: true }); k += q.length + 1; }); }
    }
    return r;
  };
  // pomoćne varijable prevoditelja (nema ih u izvoru) dobivaju tip onoga što primaju
  for (let k = 0; k < 4; k++) {
    let ch = false; const m = mask(out, to);
    for (const s of sites()) { if (src.has(s.n)) continue; const t = ek(m.slice(s.a, s.b)); const v = V.get(s.n); if (t && !/^(?:s|us|uc)$/.test(t) && wider(v, t) !== v) { forced.set(s.n, t); ch = true; } }
    if (!ch) break; nameK(); V = K();
  }
  // C#: unsigned s predznakom u istom izrazu nije dopušten (ulong) ili se pridružuje negativan broj → širi tip s predznakom
  if (to === 'cs') {
    const m = mask(out, to), bad = new Set();
    for (const s of sites()) if (/^u/.test(V.get(s.n)) && /^\s*-\s*\d+\s*$/.test(m.slice(s.a, s.b))) bad.add(s.n);
    for (const x of m.split(/[;{}\n]/)) { const ns = names(x).filter(n => V.has(n) && !oth.has(n)); if (ns.some(n => V.get(n) === 'ul') && ns.some(n => /^[sil]$/.test(V.get(n)))) ns.filter(n => V.get(n) === 'ul').forEach(n => bad.add(n)); }
    if (bad.size) { for (const n of bad) forced.set(n, V.get(n) === 'us' ? 'i' : 'l'); nameK(); V = K(); }
  }
  const ed = [], put = (a, b, t) => ed.push([a, b, t]), m = mask(out, to);
  const spell = (k, n) => (C && n && LL.has(n + ' ' + k) ? LL.get(n + ' ' + k) : C && LL.has(k) ? LL.get(k) : T[k]);
  // tipovi u deklaracijama
  const G = new Map(); for (const d of D) (G.get(d.g) || G.set(d.g, []).get(d.g)).push(d);
  for (const L of G.values()) {
    const ks = new Set(L.map(d => d.k)), d0 = L[0];
    if (ks.size === 1 || !d0.st) { const k = ks.size === 1 ? d0.k : L.map(d => d.k).reduce(wider); if (k !== d0.k0 || C && LL.has(k)) { if (spell(k, d0.n) !== d0.w) put(d0.a, d0.b, spell(k, d0.n)); for (const d of L) for (const x of m.slice(d.at, d.e).matchAll(/\bnew\s+(int|long|short)\b/g)) put(d.at + x.index + x[0].length - x[1].length, d.at + x.index + x[0].length, spell(k)); } continue; }
    const ls = out.lastIndexOf('\n', d0.a) + 1, pre = out.slice(ls, d0.a).replace(/^(\s*)\}\s*/, '$1'), dim = out.slice(d0.b, d0.at).replace(/[*&]/g, '').trimEnd();
    if (spell(d0.k, d0.n) !== d0.w) put(d0.a, d0.b, spell(d0.k, d0.n));
    L.forEach((d, i) => { for (const x of m.slice(d.at, d.e).matchAll(/\bnew\s+(int|long|short)\b/g)) put(d.at + x.index + x[0].length - x[1].length, d.at + x.index + x[0].length, spell(d.k)); if (i && d.k !== L[i - 1].k) { const c = L[i - 1].e; let z = c + 1; while (/\s/.test(out[z])) z++; put(c, z, (to === 'pseudo' && !/;/.test(out.slice(c, (out.indexOf('\n', c) + 1 || out.length + 1) - 1)) ? '' : ';') + '\n' + pre + spell(d.k, d.n) + dim + ' '); } });
  }
  // novi niz pridružen kasnije: a = new int[n]
  for (const s of sites()) if (!s.op && !D.some(d => s.a > d.at && s.a < d.e)) for (const x of m.slice(s.a, s.b).matchAll(/^\s*new\s+(int|long|short)\b/g)) if (spell(V.get(s.n)) !== x[1]) put(s.a + x[0].length - x[1].length, s.a + x[0].length, spell(V.get(s.n)));
  if (J) {
    // veličina polja: p.length * Integer.BYTES, p.Length * sizeof(int)
    for (const x of out.matchAll(R('(' + ID + ')\\.[lL]ength \\* (?:Integer\\.BYTES|sizeof\\(int\\))'))) { const k = V.get(x[1]); if (!k || k === 'i') continue; const w = JV ? 'Integer.BYTES' : 'sizeof(int)', e = x.index + x[0].length; put(e - w.length, e, JV ? (k === 's' ? 'Short.BYTES' : 'Long.BYTES') : 'sizeof(' + T[k] + ')'); }
    const big = x => Number(x) > 2147483647;
    if (JV) for (const x of m.matchAll(/(?<![\w.])\d{10,}(?![\w.])/g)) if (big(x[0])) put(x.index + x[0].length, x.index + x[0].length, 'L');
    for (const s of sites()) {
      if (s.arr) continue; if (JV && s.op) continue;
      const t = V.get(s.n), q = m.slice(s.a, s.b), e = q.trim(), a = s.a + q.length - q.trimStart().length, b = a + e.length, w = T[t]; if (!e || /^new\b|^\{|^null$/.test(e)) continue;
      // učitavanje
      const rd = JV ? /^(?:Integer\.parseInt|(\w+)\.nextInt)(?=\()/.exec(e) : /^(?:int\.Parse|Convert\.ToInt32)(?=\()/.exec(e);
      if (rd && endP(e, e.indexOf('(')) === e.length - 1) { if (t !== 'i') put(a, a + rd[0].length, JV ? (rd[1] ? rd[1] + '.next' + (t === 'l' ? 'Long' : 'Short') : t === 'l' ? 'Long.parseLong' : 'Short.parseShort') : w + '.Parse'); continue; }
      const c = /^\(int\)(?=\s*[\w(])/.exec(e); if (c && t !== 'i' && ek(e.slice(5)) === null) { put(a, a + 5, '(' + w + ')'); continue; }
      const k = ek(e); if (!k || k === t) { if (k === 'l' || !k) continue; }
      const lit = /^\d+$/.test(e) || (/^-\s*\d+$/.test(e) && t[0] !== 'u');
      if (lit && !s.arg && Number(e.replace(/\s/g, '')) <= { s: 32767, us: 65535, i: 2147483647, ui: 4294967295 }[t]) continue;
      const ok = k === t || t === 'l' && k !== 'ul' || t === 'i' && /^(?:s|us|uc)$/.test(k) || t === 'ui' && k === 'us' || t === 'ul' && k[0] === 'u' || (/^u/.test(t) && !/-/.test(e) && WIDE.indexOf(k) <= WIDE.indexOf(t) && names(e).every(n => !V.has(n) || V.get(n)[0] === 'u') && t !== 'us');
      if (ok) { if (t === 'l' && s.mul) continue; continue; }
      const wrap = !R('^[\\p{L}\\p{N}_.]+(?:\\[[^\\[\\]]*\\])*$', 'u').test(e); put(a, a, '(' + w + ') ' + (wrap ? '(' : '')); if (wrap) put(b, b, ')');
    }
    // Java: indeks, duljina niza i switch moraju biti int
    if (JV) { for (let i = 0; i < m.length; i++) if (m[i] === '[' && m[i + 1] !== ']') { const z = endP(m, i), e = m.slice(i + 1, z); if (z > 0 && ek(e) === 'l') { const w = !/^\w+$/.test(e); put(i + 1, i + 1, '(int) ' + (w ? '(' : '')); if (w) put(z, z, ')'); } }
      for (const x of m.matchAll(/\bswitch\s*\(/g)) { const o = x.index + x[0].length, z = endP(m, o - 1); if (ek(m.slice(o, z)) === 'l') { put(o, o, '(int) ('); put(z, z, ')'); } } }
  }
  if (C) {
    const S = k => spell(k), LW = (q, k) => { if (/\(long long\)|\dLL/.test(q)) return false; const w = names(q).filter(n => V.get(n) === k).map(n => spell(k, n)); return w.length ? w.every(x => !/long long/.test(x)) : !/long long/.test(S(k)); }, F = { l: (sc, q) => (LW(q, 'l') ? 'ld' : 'lld'), ul: (sc, q) => (LW(q, 'ul') ? 'lu' : 'llu'), ui: () => 'u', us: sc => (sc ? 'hu' : 'd'), s: sc => (sc ? 'hd' : 'd') };
    for (const x of m.matchAll(/\b(f|s)?(printf|scanf)\s*\(/g)) {
      const sc = x[2] === 'scanf', o = x.index + x[0].length, z = endP(m, o - 1); if (z < 0) continue; let k = o; const A = splitT(m.slice(o, z)).map(q => { const r = [k, k + q.length]; k += q.length + 1; return r; }); if (x[1]) A.shift(); if (!A.length) continue;
      const [fa, fb] = A[0], f = out.slice(fa, fb); let i = 1; if (!/^\s*"/.test(f)) continue;
      for (const y of f.matchAll(/%(?:%|([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d+))?(ll|l|h)?([a-zA-Z]|\[[^\]]*\]))/g)) { if (y[0] === '%%') continue; if (!sc) { if (y[2] === '*') i++; if (y[3] === '*') i++; } else if (y[2] === '*') continue; const q = A[i++]; if (!q || y[5] !== 'd') continue; const t = ek(m.slice(q[0], q[1]).replace(/^\s*&/, '')); if (!t || !F[t]) continue; const r = F[t](sc, m.slice(q[0], q[1])), n = (y[4] || '') + y[5]; if (r !== n) put(fa + y.index + y[0].length - n.length, fa + y.index + y[0].length, r); }
    }
    if (to === 'cpp') for (const x of m.matchAll(/(?<![\w.])(?:max|min)\s*(?=\()/g)) { if (V.has(x[0].trim())) continue; const o = x.index + x[0].length, z = endP(m, o); if (z < 0) continue; const ks = splitT(m.slice(o + 1, z)).map(ek); if (ks.length === 2 && ks[0] && ks[1] && ks[0] !== ks[1] && ks.some(k => k !== 'i' && k !== 's')) put(o, o, '<' + S(ks.reduce(wider)) + '>'); }
  }
  // pseudokod: povratni tip funkcije; pozitivni znak (unsigned char)
  if (to === 'pseudo') for (const [n, s] of src) if (SD.some(d => d.n === n && d.fn) && s[0] !== 'i') for (const x of m.matchAll(R('^([ \\t]*(?:funkcija|potprogram)[ \\t]+)' + n + '\\s*\\(', 'gmu'))) put(x.index + x[1].length, x.index + x[1].length, T[s.reduce(wider)] + ' ');
  if (C || to === 'pseudo') for (const [n, s] of src) if (s[0] === 'uc') for (const x of m.matchAll(R(NB + '(char|znak)' + NA + '(?=[\\s*&]+' + n + NA + ')'))) put(x.index, x.index + x[0].length, T.uc);
  // umetanja na istom mjestu ostaju redom kojim su dodana
  ed.forEach((e, i) => e.push(i)); ed.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[3] - y[3]);
  let r = '', p = 0; for (const [a, b, t] of ed) { if (a < p) continue; r += out.slice(p, a) + t; p = b; } return r + out.slice(p);
}
// jedinstven zapis: long int → long, unsigned → unsigned int …
const canon = c => { c = c.replace(/\bunsigned(\s+)char\b(?=\s+[A-Za-z_])/g, (w, s) => 'char'); const m = mask(c, 'cpp'); const ed = []; for (const x of m.matchAll(/\b(?:(?:unsigned|signed|long|short|int)\b[ \t]*)+/g)) { const w = x[0].trim(); if (/\n/.test(w)) continue; const u = /unsigned/.test(w), l = (w.match(/long/g) || []).length, s = /short/.test(w); if (l && /^\s*double\b/.test(m.slice(x.index + x[0].length)) || /^\s*char\b/.test(m.slice(x.index + x[0].length)) || /^#/.test(m.slice(m.lastIndexOf('\n', x.index) + 1).trimStart())) continue; const t = (u ? 'unsigned ' : '') + (s ? 'short' : l > 1 ? 'long long' : l ? 'long' : 'int'); if (t !== w) ed.push([x.index, x.index + w.length, t]); } for (const [a, b, t] of ed.reverse()) c = c.slice(0, a) + t + c.slice(b); return c; };
const strip = c => { if (!/pozitivni|mali|veliki/.test(c)) return c; let r = '', p = 0; for (const x of mask(c, 'pseudo').matchAll(R(ADJ))) { r += c.slice(p, x.index) + ' '.repeat(x[1].length); p = x.index + x[1].length; } return r + c.slice(p); };
const has = c => /pozitivni|mali|veliki/.test(c) && R(ADJ, 'u').test(mask(c, 'pseudo'));
// oznake za jezike bez tih tipova: _short_x, _long_x, _unsigned_x, _unsigned_short_x, _unsigned_long_x
const LAB = { s: '_short_', l: '_long_', ui: '_unsigned_', us: '_unsigned_short_', ul: '_unsigned_long_' }, LABK = Object.fromEntries(Object.entries(LAB).map(([k, v]) => [v, k]));
const PROP = new Set('length size count index append push pop sort sum min max abs floor ceil round trunc join split map filter reduce forEach slice insert remove add get set keys values items format print println log write read close open next stdin stdout trunc name'.split(' '));
// svako ime izvan teksta i komentara, i ono u f"{…}" i `${…}`: f(ime, prije, poslije) → novo ime
function rename(t, l, f) {
  let r = '', i = 0; const py = l === 'py', js = l === 'js';
  const hole = a => { let d = 0, k = a; for (; k < t.length; k++) { const c = t[k]; if (c === '"' || c === "'") { const e = t.indexOf(c, k + 1); if (e < 0) return -1; k = e; } else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) return k; d--; } } return -1; };
  while (i < t.length) {
    const s = t.slice(i, i + 400); let m;
    if (py ? t[i] === '#' : s.startsWith('//')) { let e = t.indexOf('\n', i); if (e < 0) e = t.length; r += t.slice(i, e); i = e; continue; }
    if (!py && s.startsWith('/*')) { let e = t.indexOf('*/', i + 2); e = e < 0 ? t.length : e + 2; r += t.slice(i, e); i = e; continue; }
    if ((m = /^(?:[rRbBuU]?([fF])[rR]?|[rRbBuU])?("{3}|'{3}|["'])/.exec(s)) && (py || m[0].length === 1) || js && (m = /^(`)/.exec(s))) {
      const q = m[2] || '`', in1 = m[1]; r += m[0]; i += m[0].length;
      while (i < t.length && !t.startsWith(q, i)) {
        if (t[i] === '\\') { r += t.slice(i, i + 2); i += 2; continue; }
        if (in1 && py && t.startsWith('{{', i)) { r += '{{'; i += 2; continue; }
        const h = in1 && (py ? t[i] === '{' : t.startsWith('${', i)) ? (py ? 1 : 2) : 0;
        if (h) { const e = hole(i + h); if (e > 0) { r += t.slice(i, i + h) + rename(t.slice(i + h, e), l, f); i = e; continue; } }
        r += t[i++];
      }
      r += t.slice(i, i + q.length); i += q.length; continue;
    }
    if ((m = /^\d[\w.]*/.exec(s))) { r += m[0]; i += m[0].length; continue; }
    if ((m = R('^' + ID, 'u').exec(s))) { r += f(m[0], r, t.slice(i + m[0].length, i + m[0].length + 20)); i += m[0].length; continue; }
    r += t[i++];
  }
  return r;
}
function label(t, l, SD) {
  const N = new Map(), F = new Set(); for (const d of SD) if (d.k !== 'uc') N.set(d.n, N.has(d.n) ? wider(N.get(d.n), d.k) : d.k); for (const d of SD) if (d.fn) F.add(d.n);
  if (l === 'java') for (const [n, k] of N) if (k[0] !== 'u') N.delete(n);
  return rename(t, l, (n, a, b) => (n === 'x' && l === 'js' && (/^ => x\)/.test(b) && /split\(" "\)\.filter\($/.test(a) || /split\(" "\)\.filter\(x => $/.test(a)) ? n : LAB[N.get(n)] && !(/\.\s*$/.test(a) && PROP.has(n)) && !(/^\s*\(/.test(b) && !F.has(n)) ? LAB[N.get(n)] + n : n));
}
const LRE = R('^(_unsigned_short_|_unsigned_long_|_unsigned_|_short_|_long_)([\\p{L}_][\\p{L}\\p{N}_]*)$', 'u');
function unlabel(t, l) {
  const SD = [], seen = new Map(); const c = rename(t, l, (n, a, b) => { const m = LRE.exec(n); if (!m) return n; const o = seen.get(m[2]) || seen.set(m[2], { n: m[2], k: LABK[m[1]] }).get(m[2]); if (/\b(?:def|function|long|int)\s+$/.test(a) && /^\s*\(/.test(b)) o.fn = true; return m[2]; });
  SD.push(...seen.values()); return { c, SD };
}
const RAW = new Map(); let busy = false;
// memset(a, 0, sizeof(a)), memcpy(a, b, sizeof(b)) → petlje (jezici koji te funkcije nemaju)
const MEM = /\bmem(?:set|cpy|move)\s*\(/;
function memLow(c) {
  const m = mask(c, 'cpp'), ed = [];
  for (const x of m.matchAll(/(?<![\w.])(?:std\s*::\s*)?(memset|memcpy|memmove)\s*(?=\()/g)) {
    const o = x.index + x[0].length, e = endP(m, o); if (e < 0 || !/^\s*;/.test(m.slice(e + 1))) continue;
    let k = o + 1; const A = splitT(m.slice(o + 1, e)).map(q => { const r = c.slice(k, k + q.length).trim(); k += q.length + 1; return r; }); if (A.length !== 3 || !/^\w+$/.test(A[0])) continue;
    const pre = m.slice(0, x.index), decl = n => { let r = null; for (const y of pre.matchAll(new RegExp('\\b(int|long|short|double|float|char|bool)\\b((?:[^:;(){}=]|=\\s*\\{[^;]*\\}|=[^;,{]*)*?[\\s,*])' + n + '\\s*((?:\\[[^\\]]*\\])*)\\s*(?=[;,=)])', 'g'))) r = { t: y[1], d: [...y[3].matchAll(/\[([^\]]*)\]/g)].map(z => z[1].trim()) }; return r; };
    const D = decl(A[0]); if (!D) continue; let dims = null, f; const cp = x[1] !== 'memset', S = cp && /^\w+$/.test(A[1]) ? decl(A[1]) : null; if (cp && !S) continue;
    if ((f = /^sizeof\s*(?:\(\s*(\w+)\s*\)|(\w+))$/.exec(A[2]))) { const z = f[1] || f[2]; dims = z === A[0] ? D.d : S && z === A[1] ? S.d : null; }
    else if ((f = /^([\s\S]+?)\s*\*\s*sizeof\s*\([^()]*\)$/.exec(A[2])) || (f = /^sizeof\s*\([^()]*\)\s*\*\s*([\s\S]+)$/.exec(A[2]))) { if (D.d.length < 2) dims = [f[1]]; }
    if (!dims || !dims.length || !dims.every(Boolean)) continue;
    let v = A[1]; if (!cp) { const w = v === 'false' || v === "'\\0'" ? 0 : v === 'true' ? 1 : /^-?\d+$/.test(v) ? +v : NaN; if (D.t === 'char') { if (w === 0) v = "'\\0'"; else if (!/^'/.test(v) && !/^[A-Za-z_]\w*$/.test(v)) continue; } else if (Number.isNaN(w)) continue; else if (D.t === 'bool') v = w ? 'true' : 'false'; else if (/double|float/.test(D.t)) { if (w) continue; } else if (w && (w & 255) !== 255) { if (D.t !== 'int') continue; v = String(((w & 255) * 0x01010101) | 0); } else v = String(w ? -1 : 0); }
    if (D.t === 'char' && dims.length === 1 && (cp || v === "'\\0'")) { ed.push([x.index, e + 1, 'strcpy(' + A[0] + ', ' + (cp ? A[1] : '""') + ')']); continue; }
    // imena brojača koja se na tom mjestu ne koriste
    let t = pre.slice(pre.lastIndexOf('\n}') + 1), q; do { q = t; t = t.replace(/\{[^{}]*\}/g, ' ').replace(/\bfor\s*\([^(){}]*(?:\([^()]*\)[^(){}]*)*\)\s*(?!\s*(?:for|if|while)\b)[^;{}()]*(?:\([^()]*\)[^;{}()]*)*;/g, ' '); } while (q !== t);
    const V = ['i', 'j', 'k', 'r', 's', 'u', 'w', 'q', 'z', 'n1', 'n2', 'n3', 'n4'].filter(n => !new RegExp('\\b' + n + '\\b').test(t) && !A.some(a => new RegExp('\\b' + n + '\\b').test(a)) && !dims.includes(n)), I = dims.map((d, k) => '[' + V[k] + ']').join('');
    ed.push([x.index, e + 1, dims.map((d, k) => 'for (int ' + V[k] + ' = 0; ' + V[k] + ' < ' + d + '; ' + V[k] + '++) ').join('') + A[0] + I + ' = ' + (cp ? A[1] + I : v)]);
  }
  let r = '', p = 0; for (const [a, b, t] of ed) { r += c.slice(p, a) + t; p = b; } return r + c.slice(p);
}
// array<array<int, 2>, 2> g = {{{1, 2}, {3, 4}}}; → jedan par vitica po dimenziji (višak postaje razmak)
function arrBr(c) {
  if (!/\barray\s*</.test(c)) return c; const m = mask(c, 'cpp'), a = [...c];
  const tops = (o, e) => { const r = []; let k = o + 1; for (const q of splitT(m.slice(o + 1, e))) { const s = k + (q.length - q.trimStart().length); if (q.trim()) r.push([s, k + q.trimEnd().length - 1]); k += q.length + 1; } return r; };
  const dep = (o, e) => { let d = 0, x = 0; for (let k = o; k <= e; k++) { if (m[k] === '{') x = Math.max(x, ++d); else if (m[k] === '}') d--; } return x; };
  const go = (o, e, D) => { if (m[o] !== '{' || D < 1) return; const T = tops(o, e); if (T.length === 1 && m[T[0][0]] === '{' && dep(o, e) > D) { a[T[0][0]] = ' '; a[T[0][1]] = ' '; const n = tops(T[0][0], T[0][1]); n.forEach(x => go(x[0], x[1], D - 1)); return; } T.forEach(x => go(x[0], x[1], D - 1)); };
  for (const x of m.matchAll(/(?<![\w<])((?:(?:std\s*::\s*)?array\s*<\s*)+)(?:int|long|short|double|float|char|bool|string|unsigned|std\s*::\s*string)\b[^;(){}=&]*>\s*\w+\s*=?\s*(?=\{)/g)) { const o = x.index + x[0].length, e = endP(m, o); if (e > 0) go(o, e, x[1].match(/array/g).length); }
  return a.join('');
}
// sizeof(m) za matricu: broj redaka * broj stupaca * sizeof(tip)
function matSize(c) {
  if (!/\bsizeof\b/.test(c)) return c; const m = mask(c, 'cpp'); let r = '', p = 0;
  for (const x of m.matchAll(/(?<!\/\s*)\bsizeof\s*\(\s*(\w+)\s*\)(?!\s*\/)/g)) {
    let d = null; for (const y of m.slice(0, x.index).matchAll(new RegExp('\\b(int|long long|short|double|float|char|bool)\\b(?:[^:;(){}=]|=\\s*\\{[^;]*\\}|=[^;,{]*)*?[\\s,]' + x[1] + '\\s*((?:\\[[^\\[\\]]+\\]){2,})\\s*(?=[;,=])', 'g'))) d = y;
    if (d) { r += c.slice(p, x.index) + [...d[2].matchAll(/\[([^\]]*)\]/g)].map(z => (/^\w+$/.test(z[1].trim()) ? z[1].trim() : '(' + z[1] + ')')).join(' * ') + ' * sizeof(' + d[1] + ')'; p = x.index + x[0].length; }
  }
  return r + c.slice(p);
}
// static_cast<double>(a) → (double)a; pri izvođenju (run) duljina retka ostaje ista
function sCast(c, run) {
  if (!/\bstatic_cast\s*</.test(c)) return c; const m = mask(c, 'cpp'); let r = '', p = 0; const ed = [];
  for (const x of m.matchAll(/\bstatic_cast\s*<\s*((?:const\s+)?[\w:]+(?:[ \t]+\w+)*\s*&?)\s*>\s*(?=\()/g)) {
    const o = x.index + x[0].length, e = endP(m, o); if (e < 0) continue; const t = '(' + x[1].replace(/^const\s+|\s*&$/g, '').trim() + ')';
    if (run) { ed.push([x.index, o, t + ' '.repeat(Math.max(0, x[0].length - t.length))]); continue; }
    const v = c.slice(o + 1, e).trim(), at = /^(?:[\w.]+(?:\[[^\[\]]*\])*|'(?:[^'\\]|\\.)*'|\w+\([^()]*\))$/.test(v), n = /\w$/.test(m.slice(0, x.index)) ? ' ' : ''; ed.push([x.index, at ? o + 1 : o, n + t]); if (at) ed.push([e, e + 1, '']);
  }
  ed.sort((a, b) => a[0] - b[0]); for (const [a, b, t] of ed) { r += c.slice(p, a) + t; p = b; } return r + c.slice(p);
}
// (long long)a * b, static_cast<long long>(a), 1LL * a → __lg(a) * b; jezici bez cjelobrojnih tipova pretvorbu ne trebaju
function longCast(c, F, O) {
  const J = F === 'java' || F === 'cs', keep = /^(?:c|cpp|java|cs)$/.test(O), ed = [], M = () => { let q = mask(c, F); if (F === 'cs') for (const x of c.matchAll(/\$"(?:[^"\\\n]|\\.)*"/g)) for (const y of x[0].matchAll(/\{([^{}"]+)\}/g)) { const a = x.index + y.index + 1; q = q.slice(0, a) + y[1] + q.slice(a + y[1].length); } return q; }; let m = M();
  for (const x of m.matchAll(J ? /\(\s*long\s*\)\s*(?=[\w(])/g : /\(\s*(?:unsigned\s+|signed\s+)?long(?:\s+long)?(?:\s+int)?\s*\)\s*(?=[\w(])/g)) {
    if (/sizeof\s*$/.test(m.slice(0, x.index))) continue;
    const a = x.index + x[0].length; let j = a; if (m[j] === '(') { const e = endP(m, j); if (e < 0) continue; j = e + 1; } else j += /^\w+/.exec(m.slice(j))[0].length;
    for (;;) { if (m[j] === '(' || m[j] === '[') { const e = endP(m, j); if (e < 0) break; j = e + 1; } else { const q = /^(?:\.|->)[A-Za-z_]\w*/.exec(m.slice(j)); if (!q) break; j += q[0].length; } }
    ed.push([x.index, a, keep ? '__lg(' : '']); if (keep) ed.push([j, j, ')']);
  }
  for (const x of m.matchAll(/(?<![\w.])(\d+)(?:[uU]?[lL]{1,2}|[lL]{1,2}[uU]|[uU])\b/g)) { const L = keep && /l/i.test(x[0]) && (/[*\/%+-]\s*$/.test(m.slice(0, x.index)) || /^\s*[*\/%+-]/.test(m.slice(x.index + x[0].length))); ed.push([x.index, x.index + x[0].length, L ? '__lg(' + x[1] + ')' : x[1]]); }
  ed.forEach((x, i) => x.push(i)); ed.sort((a, b) => a[0] - b[0] || a[3] - b[3]); let r = '', p = 0; for (const [a, b, t] of ed) { r += c.slice(p, a) + t; p = b; } return r + c.slice(p);
}
function wrap(tr) {
  return (code, from, to, old) => {
    const F = from === 'ps' ? 'pseudo' : from, O = to === 'ps' ? 'pseudo' : to;
    const LB = /^(?:py|js|java)$/.test(F) && /(?<![\p{L}\p{N}_])_(?:unsigned|short|long)_[\p{L}_]/u.test(code);
    if (!busy && F !== O && /^(?:c|cpp)$/.test(F) && MEM.test(mask(String(code), F)) && !RAW.has(F + '\n' + String(code).trim())) {
      let r = null; if (/^(?:c|cpp)$/.test(O)) try { r = wrap(tr)(String(code).replace(/\bmem(set|cpy|move)(?=\s*\()/g, '__m$1'), from, to, old).replace(/\b__m(set|cpy|move)\b/g, 'mem$1'); const h = O === 'c' ? '#include <string.h>' : '#include <cstring>'; if (!r.includes(h)) r = r.replace(/^(?:#include[^\n]*\n)+/, w => w + h + '\n'); return r; } catch {}
      const c1 = memLow(String(code)); if (c1 !== code) return wrap(tr)(c1, from, to, old);
    }
    if (busy || F === O || (F === 'py' || F === 'js') && !LB) return tr(code, from, to, old);
    busy = true;
    try {
      const key = F + '\n' + String(code).trim(); const U = LB ? unlabel(String(code), F) : { c: code, SD: [] }; let c = RAW.has(key) ? RAW.get(key) : U.c, SD = F === 'py' || F === 'js' ? U.SD : decls(U.c, F);
      if (F === 'java') c = c.replace(/\.nextShort\(\)/g, '.nextInt()').replace(/\bShort\.(?:parseShort|valueOf)\(/g, 'Integer.parseInt(');
      if (F === 'java') for (const d of SD) { const u = U.SD.find(x => x.n === d.n); if (u) d.k = u.k; }
      if (/^(?:c|cpp|java|cs)$/.test(F)) { const c1 = longCast((F === 'c' || F === 'cpp') && !/^(?:c|cpp|pseudo)$/.test(O) ? matSize(F === 'cpp' ? arrBr(sCast(c)) : c) : F === 'cpp' ? arrBr(sCast(c)) : c, F, O); if (c1 !== c) { c = c1; SD = decls(c, F); if (F === 'java') for (const d of SD) { const u = U.SD.find(x => x.n === d.n); if (u) d.k = u.k; } } }
      const any = SD.some(d => d.k !== 'i') || F === 'pseudo' && has(code) || (F === 'c' || F === 'cpp') && /\b(?:short|long|unsigned)\b/.test(mask(code, F));
      if (!any) return tr(c, from, to, old);
      const LL = new Map(); if (F === 'c' || F === 'cpp') { c = canon(c); for (const d of SD) if (/^u?l$/.test(d.k)) { const w = (/unsigned/.test(d.w) ? 'unsigned ' : '') + ((d.w.match(/long/g) || []).length > 1 ? 'long long' : 'long'); if (!LL.has(d.k) || /long long/.test(w)) LL.set(d.k, w); } }
      // veličina varijable: u Javi i C#-u (te Pythonu i JavaScriptu) računa se iz deklariranog tipa
      if (/sizeof|veli[čc]inaod/.test(c) && !/^(?:c|cpp|pseudo)$/.test(O)) {
        const N = new Map(); for (const d of SD) if (!d.fn) N.set(d.n, N.has(d.n) && N.get(d.n).k !== d.k ? { k: 'i' } : d);
        let r = '', p = 0; for (const x of mask(c, F).matchAll(R(NB + '(sizeof|veličinaod|velicinaod)\\s*\\(\\s*(' + ID + ')\\s*\\)(?!\\s*/)'))) { const d = N.get(x[2]); if (!d || d.k === 'i' || d.arr && F !== 'pseudo' || !NAMES[F][d.k]) continue; r += c.slice(p, x.index) + (d.arr ? 'duljina(' + d.n + ') * ' : '') + x[1] + '(' + NAMES[F][d.k] + ')'; p = x.index + x[0].length; } c = r + c.slice(p);
      }
      if (LL.size > 1 && [...LL.values()].some(x => /long long/.test(x))) for (const k of LL.keys()) LL.set(k, (k[0] === 'u' ? 'unsigned ' : '') + 'long long');
      const out = tr(c, from, to, old); let r; try { r = O === 'py' || O === 'js' ? out : apply(out, O, SD, LL); if (/^(?:py|js|java)$/.test(O)) r = label(r, O, SD); } catch (x) { if (self.__zbTypDbg) throw x; r = out; }
      if (r !== out) { if (RAW.size > 60) RAW.delete(RAW.keys().next().value); RAW.set(O + '\n' + r.trim(), out); }
      return r;
    } finally { busy = false; }
  };
}
// veličinaod(veliki cijeli), veličinaod(x): broj bajtova po deklariranom tipu
const PT = { 'mali cijeli': 's', 'veliki cijeli': 'l', 'pozitivni cijeli': 'ui', 'pozitivni mali cijeli': 'us', 'pozitivni veliki cijeli': 'ul', 'pozitivni znak': 'uc' };
// ---- prelijevanje pri izvođenju u Javi, C#-u i pseudokodu: vrijednost koja ne stane u tip ide na drugi kraj raspona ----
const NW = { s: v => v << 16 >> 16, us: v => v & 65535, b: v => v << 24 >> 24, ub: v => v & 255, ui: v => v >>> 0 };
const NWR = { s: [-32768, 32767], us: [0, 65535], b: [-128, 127], ub: [0, 255], ui: [0, 4294967295] };
self.__nw = (v, k) => (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > Number.MAX_SAFE_INTEGER ? v : NW[k](Math.trunc(v)));
const OPS = { '=': (a, b) => b, '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => Math.trunc(a / b), '%': (a, b) => a % b, '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b, '<<': (a, b) => a << b, '>>': (a, b) => a >> b, '>>>': (a, b) => a >>> b };
self.__nwu = (o, i, op, b, k, post) => { const a = o[i], v = self.__nw(OPS[op](a, b), k); o[i] = v; return post ? a : v; };
self.__nwp = a => a;
const NCAST = { java: 'short|byte', cs: 'short|ushort|byte|sbyte|uint', pseudo: '(?:pozitivni|mali)[ \\t]+(?:mali[ \\t]+)?cijeli' };
const nkind = (w, l) => (l === 'pseudo' ? kind(w, l) : { short: 's', ushort: 'us', uint: 'ui', byte: l === 'cs' ? 'ub' : 'b', sbyte: 'b' }[w]);
const nany = (c, l) => R(NB + '(?:' + NCAST[l] + ')' + NA).test(mask(c, l));
// (short)x, mali cijeli(x) → pretvorba koja i prelijeva
function narrowCast(code, l) {
  if (!nany(code, l)) return code;
  const m = mask(code, l), P = l === 'pseudo', re = R(P ? NB + '(' + NCAST[l] + ')\\s*(?=\\()' : '\\(\\s*(' + NCAST[l] + ')\\s*\\)\\s*'), ins = [];
  for (const x of m.matchAll(re)) {
    const a = x.index + x[0].length; let j = a;
    if (m[j] === '(') { j = endP(m, j) + 1; if (!j) continue; }
    else { const w = /^[\p{L}_\d][\p{L}\p{N}_.]*/u.exec(m.slice(j)); if (!w) continue; j += w[0].length; while (m[j] === '(' || m[j] === '[') { const e = endP(m, j) + 1; if (!e) break; j = e; const q = /^\.[\p{L}_][\p{L}\p{N}_]*/u.exec(m.slice(j)); if (q) j += q[0].length; } }
    const f = '__nw_' + nkind(x[1], l) + '(';
    ins.push([x.index, a, P ? 'cijeli(' + f : '(int)' + f], [j, j, P ? '))' : ')']);
  }
  ins.sort((a, b) => a[0] - b[0]); let r = '', p = 0; for (const [a, b, t] of ins) { if (a < p) continue; r += code.slice(p, a) + t; p = b; } return r + code.slice(p);
}
for (const k of Object.keys(NW)) self['__nw_' + k] = v => self.__nw(v, k);
function narrow(js, code, l) {
  if (!nany(code, l)) return js;
  if (!self.acorn) importScripts('acorn.js');
  let ast; try { ast = acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, locations: true }); } catch { return js; }
  // deklaracije po retku; byte se čita istim putem kao short
  const m0 = mask(code, l), nl = [0]; for (let i = 0; i < m0.length; i++) if (m0[i] === '\n') nl.push(i + 1);
  const lineOf = i => { let a = 0, b = nl.length - 1; while (a < b) { const q = (a + b + 1) >> 1; if (nl[q] <= i) a = q; else b = q - 1; } return a + 1; };
  const D = decls(code, l).map(d => ({ n: d.n, k: d.k, arr: d.arr, fn: d.fn, at: d.at, L: lineOf(d.at) }));
  if (l !== 'pseudo') { const c2 = code.replace(/(?<![\w.])(?:sbyte|byte|short|ushort)(?!\w)/g, w => (w === 'byte' ? 'long' : w === 'sbyte' ? (l === 'cs' ? 'uint ' : w) : 'int'.padEnd(w.length))); for (const d of decls(c2, l)) { const w = code.slice(d.a).match(/^\w+/); if (w && /^s?byte$/.test(w[0])) D.push({ n: d.n, k: nkind(w[0], l), arr: d.arr, fn: d.fn, at: d.at, L: lineOf(d.at) }); } }
  // član strukture ili klase: najbliža otvorena { pripada strukturi
  const head = i => { let d = 0, q = 0; for (let k = i - 1; k >= 0; k--) { if (m0[k] === ')') q++; else if (m0[k] === '(') { if (!q) return false; q--; } else if (m0[k] === '}') d++; else if (m0[k] === '{') { if (!d) return /(?:struct|struktura|class|record)\s+[\p{L}_][\p{L}\p{N}_]*[^;{}()]*$/u.test(m0.slice(Math.max(0, k - 200), k)); d--; } } return false; };
  const fields = new Map(); for (const d of D) if (!d.fn && head(d.at)) { d.f = true; fields.set(d.n, fields.has(d.n) && fields.get(d.n).k !== d.k ? { k: 'i' } : d); }
  const ins = [], put = (a, b, t) => ins.push([a, b, t]), FN = /Function/;
  // što svaka funkcija deklarira
  const info = new Map(), kids = n => Object.values(n).flatMap(v => (Array.isArray(v) ? v : [v])).filter(v => v && typeof v.type === 'string');
  const own = f => { let r = info.get(f); if (r) return r; info.set(f, r = new Map()); const add = (p, w) => { if (!p) return; if (p.type === 'Identifier') (r.get(p.name) || r.set(p.name, []).get(p.name)).push(w || p.loc.start.line); else if (p.type === 'AssignmentPattern') add(p.left); else if (p.type === 'RestElement') add(p.argument); else if (p.type === 'ArrayPattern') p.elements.forEach(e => add(e)); };
    if (f.params) f.params.forEach(p => add(p)); const go = n => { if (n.type === 'VariableDeclarator') add(n.id); for (const c of kids(n)) if (!FN.test(c.type)) go(c); }; go(f.body && !Array.isArray(f.body) ? f.body : f); if (f.type === 'Program') for (const s of f.body) go(s); return r; };
  const find = (n, st) => {
    for (let q = st.length - 1; q >= 0; q--) {
      const f = st[q], o = own(f); if (!o.has(n.name)) continue; const a = f.loc.start.line, b = f.loc.end.line;
      let best = null; for (const d of D) if (d.n === n.name && !d.fn && (f.type === 'Program' ? !FNR.some(r => d.L >= r[0] && d.L <= r[1] && r[2].has(d.n)) && (!d.f || l !== 'pseudo') : d.L >= a && d.L <= b)) if (!best || d.L <= n.loc.start.line) best = d;
      return best;
    }
    return null;
  };
  const FNR = []; (function go(n) { if (FN.test(n.type)) FNR.push([n.loc.start.line, n.loc.end.line, own(n)]); kids(n).forEach(go); })(ast);
  const K = d => (d && NW[d.k] ? d.k : null);
  const type = (n, st) => { let dep = 0; while (n.type === 'MemberExpression' && n.computed) { n = n.object; dep++; } const d = n.type === 'Identifier' ? find(n, st) : n.type === 'MemberExpression' && n.property.type === 'Identifier' ? fields.get(n.property.name) : null; return K(d) && !!d.arr === dep > 0 ? K(d) : null; };
  const fits = (e, k) => { const v = e.type === 'Literal' ? e.value : e.type === 'UnaryExpression' && e.operator === '-' && e.argument.type === 'Literal' ? -e.argument.value : null; return e.type === 'Literal' && typeof v !== 'number' || v !== null && Number.isInteger(v) && v >= NWR[k][0] && v <= NWR[k][1]; };
  const wrapE = (e, k) => { if (e.type === 'ArrayExpression') { e.elements.forEach(x => x && wrapE(x, k)); return; } if (!fits(e, k) && !(e.type === 'CallExpression' && e.callee.name === '__dekl')) { put(e.start, e.start, '__nw('); put(e.end, e.end, ", '" + k + "')"); } };
  const pure = n => (n.type === 'Identifier' || n.type === 'Literal' || n.type === 'ThisExpression' || (n.type === 'MemberExpression' && pure(n.object) && (!n.computed || pure(n.property))) || (n.type === 'BinaryExpression' && pure(n.left) && pure(n.right)) || n.type === 'UnaryExpression' && pure(n.argument));
  const FD = new Map(); (function go(n) { if (n.type === 'FunctionDeclaration') FD.set(n.id.name, n); kids(n).forEach(go); })(ast);
  const retK = f => { if (!f || f.type !== 'FunctionDeclaration') return null; const d = D.find(d => d.fn && d.n === f.id.name && !d.arr && Math.abs(d.L - f.loc.start.line) < 2); return K(d); };
  (function go(n, st, par) {
    if (FN.test(n.type)) st = [...st, n];
    if (n.type === 'VariableDeclarator' && n.init && n.id.type === 'Identifier') { const d = find(n.id, st); if (K(d) && (!d.arr || n.init.type === 'ArrayExpression')) wrapE(n.init, d.k); }
    else if (n.type === 'AssignmentExpression' && n.left.type !== 'ArrayPattern') {
      const L = n.left, k = type(L, st), op = n.operator.slice(0, -1);
      if (!k && n.operator === '=' && n.right.type === 'ArrayExpression') { const d = L.type === 'Identifier' ? find(L, st) : L.type === 'MemberExpression' && !L.computed ? fields.get(L.property.name) : null; if (K(d) && d.arr) wrapE(n.right, d.k); }
      if (k && n.operator === '=') wrapE(n.right, k);
      else if (k && OPS[op]) {
        const t = js.slice(L.start, L.end), S = par && (par.type === 'ExpressionStatement' || par.type === 'ForStatement' && par.test !== n);
        if (pure(L)) { put(n.start, n.start, S ? '' : '('); put(L.end, n.right.start, ' = __nw(' + t + ' ' + op + ' ('); put(n.end, n.end, "), '" + k + "')" + (S ? '' : ')')); }
        else { put(L.start, L.start, '__nwu('); if (L.computed) { put(L.object.end, L.property.start, ', '); put(L.property.end, n.right.start, ", '" + op + "', "); } else put(L.object.end, n.right.start, ", '" + L.property.name + "', '" + op + "', "); put(n.end, n.end, ", '" + k + "')"); }
      }
    } else if (n.type === 'UpdateExpression') {
      const L = n.argument, k = type(L, st), op = n.operator[0], S = n.prefix || par && (par.type === 'ExpressionStatement' || par.type === 'ForStatement' && par.test !== n);
      if (k) {
        const t = js.slice(L.start, L.end);
        if (pure(L)) { const w = t + ' = __nw(' + t + ' ' + op + " 1, '" + k + "')"; put(n.start, n.end, S ? (par && par.type === 'ExpressionStatement' ? w : '(' + w + ')') : '__nwp(' + t + ', ' + w + ')'); return; }
        put(n.start, L.start, '__nwu('); const E = ", '" + op + "', 1, '" + k + "', " + !n.prefix + ')'; if (L.computed) { put(L.object.end, L.property.start, ', '); put(L.property.end, n.end, E); } else put(L.object.end, n.end, ", '" + L.property.name + "'" + E);
      }
    } else if (n.type === 'ReturnStatement' && n.argument) { const k = retK(st[st.length - 1]); if (k) wrapE(n.argument, k); }
    else if (l === 'pseudo' && n.type === 'CallExpression' && n.callee.type === 'Identifier' && FD.has(n.callee.name)) { const f = FD.get(n.callee.name); n.arguments.forEach((a, i) => { const p = f.params[i]; if (p && p.type === 'Identifier') { const d = find(p, [ast, f]); if (K(d) && !d.arr) wrapE(a, d.k); } }); }
    kids(n).forEach(c => go(c, st, n));
  })(ast, [ast], null);
  if (!ins.length) return js;
  // umetci na istom mjestu: vanjski izraz otvara prvi, a zatvara zadnji
  ins.forEach((x, i) => (x[3] = i)); ins.sort((a, b) => a[0] - b[0] || (a[1] > a[0]) - (b[1] > b[0]) || (/^[,)]/.test(b[2]) - /^[,)]/.test(a[2])) || (/^[,)]/.test(a[2]) ? b[3] - a[3] : a[3] - b[3]));
  let r = '', p = 0; for (const [a, b, t] of ins) { r += js.slice(p, a) + t; p = Math.max(p, b); } r += js.slice(p);
  try { acorn.parse(r, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); } catch { return js; }
  return r;
}
self.ZTip = { narrow, narrowCast, wrap, strip, has, decls, kind, SIZE, NAMES, ADJ, PT, mask, rename, sCast, arrBr, memLow };
self.psStrip = strip;
})();
