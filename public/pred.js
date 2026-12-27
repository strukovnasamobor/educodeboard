// EduCodeBoard: predlošci klasa (C++ template <typename T> class, pseudokod predložak <T> klasa).
// Za izvođenje i prijevod svaki korišteni tip dobiva svoju klasu (Stog<int> → Stog_int), a u C++-u i pseudokodu predložak se ponovno sastavlja.
(function () {
'use strict';
const L0 = l => (l === 'ps' ? 'pseudo' : l), toks = (c, l) => self.ZKonst.toks(c, l), ID = '(?<![\\p{L}\\p{N}_])', IE = '(?![\\p{L}\\p{N}_])';
const cut = (code, E) => { E = E.map((e, k) => [...e, k]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[3] - a[3]); for (const [a, b, s] of E) code = code.slice(0, a) + s + code.slice(b); return code; };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const lineOf = (code, i) => code.slice(0, i).split('\n').length;
class PErr extends Error { constructor(msg, i, e) { super(msg); this.i = i; this.e = e; } }
/* ---------- nazivi tipova ---------- */
const TY = [['unsigned', 'pozitivni'], ['long long', 'veliki cijeli'], ['short', 'mali cijeli'], ['int', 'cijeli'], ['double', 'decimalni'], ['float', 'realni'], ['string', 'znakovi'], ['char', 'znak'], ['bool', 'logički'], ['vector', 'vektor']];
const sw = (t, a, b) => { for (const r of TY) { const x = a === 'pseudo' ? r[1] : r[0], y = b === 'pseudo' ? r[1] : r[0]; t = t.replace(new RegExp(ID + x.replace(' ', '\\s+') + IE, 'gu'), y); } return t; };
const canon = (t, l) => { t = String(t).replace(/(?:std\s*::\s*)/g, ''); if (l === 'pseudo') t = sw(t.replace(/logicki/g, 'logički'), 'pseudo', 'cpp'); return t.replace(/\s+/g, ' ').replace(/\s*([<>,*&])\s*/g, '$1').replace(/\*/g, ' *').replace(/,/g, ', ').trim(); };
const local = (t, l) => (l === 'pseudo' ? sw(t, 'cpp', 'pseudo') : t);
const mang = t => t.replace(/\*/g, ' ptr ').replace(/-/g, 'm').trim().replace(/[^\p{L}\p{N}_]+/gu, '_').replace(/^_|_$/g, '');
const BASIC = /^(?:unsigned|(?:unsigned )?(?:long long|long|short|int)|double|float|char|bool)$/, ZERO = { string: '""', char: "'\\0'", bool: 'false' };
const has = (code, l) => { l = L0(l); return l === 'cpp' ? /(?<![\p{L}\p{N}_])template\s*</u.test(code) : l === 'pseudo' ? /(?<![\p{L}\p{N}_])predlo[žz]ak\s*</iu.test(code) : l === 'c' ? /\/\* template </.test(code) : false; };
const clo = (T, i) => { const o = T[i].s, c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let j = i; j < T.length; j++) { if (T[j].s === o) d++; else if (T[j].s === c && !--d) return j; } return T.length - 1; };
// tekst od „<” na mjestu i do para: [popis argumenata, mjesto iza „>”]
const angle = (s, i) => { let d = 0, q = i + 1; const A = []; for (let k = i; k < s.length; k++) { const c = s[k]; if (c === '<' || c === '(' || c === '[') d++; else if (c === '>' || c === ')' || c === ']') { if (!--d) { const x = s.slice(q, k).trim(); if (x || A.length) A.push(x); return [A, k + 1]; } } else if (c === ',' && d === 1) { A.push(s.slice(q, k).trim()); q = k + 1; } else if (/[;{}]/.test(c)) return null; } return null; };
/* ---------- predlošci u kodu ---------- */
function find(code, l) {
  const PS = l === 'pseudo', T = toks(code, l), S = j => (T[j] ? T[j].s : ''), C = new Map(), F = []; let d = 0;
  for (let j = 0; j < T.length; j++) {
    if (S(j) === '{') { d++; continue; } if (S(j) === '}') { d--; continue; }
    if (d || !(PS ? /^predlo[žz]ak$/i.test(S(j)) : S(j) === 'template') || S(j + 1) !== '<') continue;
    const g = angle(code, T[j + 1].i); if (!g) continue; let k = j + 1; while (T[k] && T[k].i < g[1]) k++;
    const P = g[0].map(p => { const [x, df] = p.split('='), m = x.trim().match(/^(?:(typename|class|tip)\s+)?(.*?)([\p{L}_][\p{L}\p{N}_]*)$/u); return m ? { n: m[3], val: !(m[1] || PS && !m[2].trim()), ty: m[2].trim(), def: df && df.trim() } : null; }); if (P.some(p => !p)) continue;
    const t = { P, a: T[j].i, b: T[k] ? T[k].i : code.length, j };
    if (PS ? /^(klasa|struktura)$/i.test(S(k)) : /^(class|struct)$/.test(S(k))) {
      let b = k + 2; while (T[b] && !/^[{;]$/.test(S(b))) b++; t.n = S(k + 1); t.ni = T[k + 1]; t.kw = S(k);
      if (S(b) === ';') { t.fwd = true; t.e = T[b].e; F.push(t); j = b; continue; } if (S(b) !== '{') continue;
      const z = clo(T, b); t.e = S(z + 1) === ';' ? T[z + 1].e : T[z].e; let q = b + 1, dd = 0; for (; q < z; q++) { if (S(q) === '(' || !PS && /^(private|public|protected)$/.test(S(q))) t.m = true; } if (/^(class|klasa)$/i.test(t.kw)) t.m = true; C.set(t.n, t); j = S(z + 1) === ';' ? z + 1 : z; continue;
    }
    let b = k; while (T[b] && !/^[{;]$/.test(S(b))) b++; const z = S(b) === '{' ? clo(T, b) : b; if (!T[z]) continue; t.e = T[z].e; t.h = T[b].i; t.fn = true; let o = k; while (o < b && S(o) !== '(') o++; t.n = /operator/.test(code.slice(T[k].i, T[b].i)) ? code.slice(T[k].i, T[b].i).match(/operator\s*([^\s(]+)/)[0].replace(/\s/g, '') : S(o - 1); F.push(t); j = z;
  }
  return { C, F };
}
// koji je parametar funkcije tipa klase n
const prmIx = (s, n) => { const o = s.indexOf('('), g = angle(s.replace(/[<>]/g, ' '), o); return Math.max(0, g ? g[0].findIndex(p => new RegExp(ID + esc(n) + IE, 'u').test(p)) : 0); };
const kw = l => (l === 'pseudo' ? 'predložak' : 'template');
function down(code, l) {
  l = L0(l); if (!/^(cpp|pseudo)$/.test(l) || !has(code, l)) return null; const { C, F } = find(code, l); if (![...C.values()].some(t => t.m)) return null;
  const FI = [], PS = l === 'pseudo', bad = [], IN = new Map(), ORD = [], RX = new RegExp(ID + '(' + [...C.keys()].map(esc).join('|') + ')' + IE, 'gu');
  const user = new Set(toks(code, l).filter(t => t.k === 'id').map(t => t.s)), clsEnd = new Map();
  { const T = toks(code, l); for (let j = 0; j < T.length; j++) if (/^(class|struct|klasa|struktura)$/i.test(T[j].s) && T[j + 1] && T[j + 1].k === 'id') { let b = j + 2; while (T[b] && !/^[{;()]$/.test(T[b].s)) b++; if (T[b] && T[b].s === '{') { const z = clo(T, b); clsEnd.set(T[j + 1].s, T[z].e + 1); } } }
  const safe = s => s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => (w[0] === '/' ? w.replace(/[^\n]/g, ' ') : w[0] + '\u0003'.repeat(w.length - 2) + w[0]));
  // T → tip, Stog<T> → Stog_int, Stog (unutar predloška) → Stog_int
  const expand = (s, env, me, off) => {
    if (env.size) { const m = safe(s), E = []; for (const x of m.matchAll(new RegExp('(\\.\\s*|->\\s*|::\\s*)?' + ID + '(' + [...env.keys()].map(esc).join('|') + ')' + IE + '(\\s*\\(\\s*\\))?', 'gu'))) { if (x[1]) continue; const v = env.get(x[2]), i = x.index, cn = canon(v, l); if (x[3] && (BASIC.test(cn) || cn === 'string')) E.push([i, i + x[0].length, ZERO[cn] || '0']); else E.push([i, i + x[2].length, v]); } s = cut(s, E); }
    for (let from = 0; ;) { const m = safe(s); RX.lastIndex = from; const x = RX.exec(m); if (!x) break; const i = x.index, k = i + x[1].length, t = C.get(x[1]), w = m.slice(k).match(/^\s*/)[0].length;
      if (/(?:\.|->)\s*$/.test(m.slice(0, i))) { from = k; continue; }
      if (m[k + w] === '<') { const g = angle(m, k + w); if (g) { const A = angle(s, k + w)[0].map(a => expand(a, new Map(), null)), n = inst(t, A, off === undefined ? null : off + i); s = s.slice(0, i) + n + s.slice(g[1]); from = i + n.length; continue; } }
      if (me && x[1] === me[0]) { s = s.slice(0, i) + me[1] + s.slice(k); from = i + me[1].length; continue; }
      if (off !== undefined && !(/(?:class|struct|klasa|struktura)\s*$/i.test(m.slice(0, i)))) bad.push({ i: off + i, e: off + k, msg: 'Klasa ' + x[1] + ' je predložak: navedi ' + (t.P.length > 1 ? 'tipove' : 'tip') + ', npr. ' + x[1] + '<' + t.P.map(p => (p.val ? '10' : PS ? 'cijeli' : 'int')).join(', ') + '>.' }); from = k; }
    return s;
  };
  const inst = (t, A, at) => {
    if (A.length > t.P.length && at !== null) bad.push({ i: at, e: at + t.n.length, msg: 'Predložak ' + t.n + ' prima ' + t.P.length + ' ' + (t.P.length === 1 ? 'tip' : 'tipa') + ', a navedeno je ' + A.length + '.' });
    A = t.P.map((p, i) => (A[i] !== undefined && A[i] !== '' ? A[i] : p.def || '')); const mis = A.some(a => !a) || false;
    if (mis) { if (at !== null) bad.push({ i: at, e: at + t.n.length, msg: 'Predložak ' + t.n + ' traži ' + t.P.length + ' ' + (t.P.length === 1 ? 'tip' : 'tipa') + ': ' + t.n + '<' + t.P.map(p => p.n).join(', ') + '>.' }); A = A.map((a, i) => a || (t.P[i].val ? '1' : PS ? 'cijeli' : 'int')); }
    t.P.forEach((p, i) => { if (p.val && !/^-?\w+$/.test(A[i]) && at !== null) bad.push({ i: at, e: at + t.n.length, msg: 'Parametar ' + p.n + ' predloška ' + t.n + ' mora biti broj.' }); });
    const cn = A.map(a => canon(a, l)), key = t.n + '<' + cn.join(', ') + '>'; if (IN.has(key)) return IN.get(key).n;
    let n = t.n + '_' + cn.map(mang).join('_'); while (user.has(n)) n += '_'; const q = { n, t, A, cn, env: new Map(t.P.map((p, i) => [p.n, A[i]])), pos: t.e, parts: [] }; IN.set(key, q); if (IN.size > 60) throw new PErr('Predložak ' + t.n + ' stvara previše klasa.', t.a, t.b);
    for (const a of A) for (const w of a.match(/[\p{L}_][\p{L}\p{N}_]*/gu) || []) { if (clsEnd.has(w)) q.pos = Math.max(q.pos, clsEnd.get(w)); for (const r of IN.values()) if (r.n === w) q.pos = Math.max(q.pos, r.pos); }
    const put = (a, b, env) => q.parts.push([a, expand(code.slice(a, b), env, [t.n, n])]); put(t.b, t.e, q.env);
    for (const f of F) { if (f.fwd) continue; const hd = safe(code.slice(f.b, f.h)), own = new RegExp(ID + esc(t.n) + '\\s*<([^<>]*)>\\s*::', 'u').exec(hd), x = own || new RegExp(ID + esc(t.n) + '\\s*<([^<>]*)>', 'u').exec(hd); if (!x) continue; const nm = x[1].split(',').map(z => z.trim()); if (nm.length !== t.P.length || nm.some(z => !f.P.some(p => p.n === z)) || f.P.length !== nm.length) { if (own || !f.err) { f.err = true; } continue; } f.used = true; const op = /^operator/.test(f.n); if (!own) (q.fn = q.fn || []).push(f.n); put(f.b, f.e, new Map(nm.map((z, i) => [z, A[i]]))); if (!own && !op) { const u = q.parts[q.parts.length - 1], n2 = f.n + '_' + cn.map(mang).join('_'); u[1] = u[1].replace(new RegExp(ID + esc(f.n) + '(?=\\s*\\()', 'gu'), n2); FI.push({ n: f.n, i: n2, c: n, k: prmIx(u[1], n) }); } }
    ORD.push(q); return n;
  };
  // ostatak programa bez predložaka
  const R = [...C.values(), ...F.filter(f => f.fwd || [...C.keys()].some(n => new RegExp(ID + esc(n) + '\\s*<', 'u').test(safe(code.slice(f.b, f.h || f.e)))))]; let rest = code; for (const t of R) rest = rest.slice(0, t.a) + rest.slice(t.a, t.e).replace(/[^\n]/g, ' ') + rest.slice(t.e);
  // greške se prijavljuju prema izvornom mjestu: svaki redak zasebno
  { let off = 0; rest = rest.split('\n').map(x => { const y = expand(x, new Map(), null, off); off += x.length + 1; return y; }).join('\n'); }
  for (const t of C.values()) if (![...IN.values()].some(q => q.t === t)) { inst(t, t.P.map(p => p.def || (p.val ? '5' : PS ? 'cijeli' : 'int')), null); }
  // poziv funkcije predloška: primjerak se bira prema klasi argumenta
  if (FI.length) { const call = s => { const nms = [...new Set(FI.map(f => f.n))], m = safe(s), E = [], ty = (w, at) => { let r = null; for (const x of m.slice(0, at).matchAll(new RegExp(ID + '(' + [...new Set(FI.map(f => f.c))].map(esc).join('|') + ')' + IE + '[^;(){}]*?' + ID + esc(w) + IE, 'gu'))) r = x[1]; return r; };
      for (const x of m.matchAll(new RegExp('((?:\\.|->)\\s*)?' + ID + '(' + nms.map(esc).join('|') + ')(\\s*<[^;(){}]*>)?\\s*\\(', 'gu'))) { if (x[1]) continue; const a = x.index, L = FI.filter(f => f.n === x[2]); let f = null; const g = angle(m.replace(/[{}]/g, ' ').slice(0, m.indexOf(';', a) < 0 ? m.length : m.indexOf(';', a)).replace(/[<>]/g, ' '), a + x[0].length - 1); const A = g ? g[0] : []; f = L.find(y => { const w = String(A[y.k] || '').trim(); return new RegExp('^' + esc(y.c) + '\\s*\\(').test(w) || ty((w.match(/^[*&]*([\p{L}_][\p{L}\p{N}_]*)/u) || [])[1] || '\u0001', a) === y.c; }) || (L.length === 1 ? L[0] : null); if (f) E.push([a, a + x[0].length - 1, f.i]); } return cut(s, E); };
    rest = call(rest); for (const q of ORD) for (const u of q.parts) u[1] = call(u[1]); }
  const AT = new Map(); for (const q of ORD) { const k = lineOf(code, Math.max(0, q.pos - 1)); AT.set(k, [...(AT.get(k) || []), q]); }
  const out = [], map = [0], RL = rest.split('\n'); const add = (s, n) => { out.push(s); map.push(n); };
  RL.forEach((x, i) => { add(x, i + 1); for (const q of AT.get(i + 1) || []) for (const [a, s] of q.parts) { const n0 = lineOf(code, a); s.split('\n').forEach((y, k) => add(y, n0 + k)); add('', n0 + s.split('\n').length - 1); } });
  return { code: out.join('\n'), map, bad, IN: ORD, FI, C, F, src: code, l, meta: metaOf(code, l, C, F, ORD) };
}
/* ---------- što je T, a što samo isti tip ---------- */
// pojave tipa (niz riječi A) u tekstu klase ili funkcije: { i, e, key }
function occ(text, l, A, cls) {
  const T = toks(text, l), S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id', W = toks(A, l).map(t => t.s), O = []; let d = 0, ctx = '', base = 0;
  { let j = 0; while (T[j] && !/^[{(]$/.test(S(j))) { if (/^(class|struct|klasa|struktura)$/i.test(S(j)) && id(j + 1)) cls = S(j + 1); j++; } if (S(j) === '{') base = 1; }
  for (let j = 0; j < T.length; j++) {
    const s = S(j); if (s === '{') d++; else if (s === '}') { d--; if (d === base) ctx = ''; }
    // naziv metode: prije „(” na razini klase
    if (d === base && !ctx && id(j)) { let q = j; while (T[q] && !/^[;{}=(]$/.test(S(q)) && S(q) !== 'operator') q++; if (S(q) === '(' && id(q - 1)) ctx = S(q - 1) === cls ? 'konstruktor' : S(q - 1); else if (S(q) === 'operator') ctx = 'operator'; }
    if (d === base && s === ';') ctx = '';
    if (!W.every((w, k) => S(j + k) === w) || /^(\.|->|::)$/.test(S(j - 1))) continue;
    let q = j + W.length; const nw = /^(new|novi)$/i.test(S(j - 1)); let key;
    while (/^(\*|&|const|konstanta|>)$/.test(S(q))) q++;
    if (nw) { let a = j; while (a > 0 && !/^[;{}]$/.test(S(a - 1)) && S(a) !== '=') a--; key = S(a) === '=' ? S(a - 1) === ']' ? 'new' : S(a - 1) : 'new'; }
    else key = id(q) ? S(q) : S(q) === '(' || S(q) === ')' ? '#' : '?';
    O.push({ i: T[j].i, e: T[j + W.length - 1].e, key: ctx && key !== ctx ? ctx + '.' + key : ctx ? key + '()' : key }); j += W.length - 1;
  }
  return O;
}
function metaOf(code, l, C, F, ORD) {
  const M = []; for (const t of C.values()) {
    const I = ORD.filter(q => q.t === t); if (!I.length) continue; const src = [code.slice(t.b, t.e), ...F.filter(f => f.used && new RegExp(ID + esc(t.n) + '\\s*<', 'u').test(code.slice(f.b, f.h))).map(f => code.slice(f.b, f.e).replace(new RegExp(ID + esc(t.n) + '\\s*<[^<>]*>\\s*::\\s*', 'gu'), ''))];
    M.push({ n: t.n, P: t.P.map(p => ({ n: p.n, val: p.val, ty: canon(p.ty, l), def: p.def && canon(p.def, l) })), str: /^str/i.test(t.kw), fn: [...new Set(I.flatMap(q => q.fn || []))], I: I.map(q => { const X = {}; t.P.forEach((p, k) => { if (p.val) return; for (const s of src) { for (const o of occ(s, l, q.A[k], t.n)) X[o.key] = q.cn[k]; if (t.P.findIndex((r, z) => !r.val && q.cn[z] === q.cn[k]) < k) for (const o of occ(s, l, p.n, t.n)) X[o.key] = p.n; } }); for (const [k, p] of t.P.entries()) if (!p.val) for (const s of src) for (const o of occ(s, l, p.n, t.n)) if (X[o.key] === q.cn[k]) delete X[o.key]; return { n: q.n, A: q.cn, X }; }) });
  } return M;
}
/* ---------- ponovno sastavljanje ---------- */
const show = q => q.t.n + '<' + q.A.join(', ') + '>';
// granice klase ili funkcije u tekstu
function blockOf(code, l, test) { const T = toks(code, l); let d = 0, s = 0; for (let j = 0; j < T.length; j++) { const t = T[j].s; if (t === '{') { if (!d && test(code.slice(T[s].i, T[j].i))) { const z = clo(T, j); return [T[s].i, T[z + 1] && T[z + 1].s === ';' ? T[z + 1].e : T[z].e]; } j = clo(T, j); if (T[j + 1] && T[j + 1].s === ';') j++; s = j + 1; } else if (t === ';' || /^po[čc]etak$/i.test(t)) { s = j + 1; } } return null; }
// najbolji je primjerak s malo iznimaka; tekst u C-u ima svoj zapis (strcpy), pa je zadnji
const rank = q => Object.keys(q.X).length + (q.A.some(a => /string/.test(a)) ? 1000 : 0);
function fold(code, l, M) {
  l = L0(l); const PS = l === 'pseudo', IX = new Map(); for (const m of M) for (const q of m.I) IX.set(q.n, [m, q]); if (!IX.size) return code;
  const word = new RegExp(ID + '(' + [...IX.keys()].sort((a, b) => b.length - a.length).map(esc).join('|') + ')' + IE, 'gu');
  const nm = n => { const [m, q] = IX.get(n); return m.n + '<' + q.A.map(a => local(a.replace(word, w => nm(w)), l)).join(', ') + '>'; };
  const head = m => kw(l) + ' <' + m.P.map(p => (p.val ? local(p.ty, l) + ' ' : PS ? '' : 'typename ') + p.n + (p.def ? ' = ' + local(p.def, l) : '')).join(', ') + '>\n';
  // tekst primjerka → tekst predloška
  const gen = (s, m, q) => { const E = []; const A = q.A.map(a => local(a, l)); m.P.forEach((p, k) => { if (p.val) { for (const t of toks(s, l)) { if (t.k === 'num' && t.s === A[k]) E.push([t.i, t.e, p.n]); } if (PS) for (const x of s.matchAll(/(?<![\p{L}\p{N}_])do (\d+)(?= činiti)/gu)) if (+x[1] === +A[k] - 1) E.push([x.index + 3, x.index + x[0].length, p.n + ' - 1']); return; } if (m.P.findIndex((r, z) => !r.val && q.A[z] === q.A[k]) < k) return; for (const o of occ(s, l, A[k], q.n)) { const x = q.X[o.key]; if (x === q.A[k] || x === undefined && /(?:^|\.)#$/.test(o.key) && BASIC.test(q.A[k]) && !new RegExp('^' + p.n).test('')) { if (x === q.A[k] || /#$/.test(o.key)) continue; } E.push([o.i, o.e, x && x !== q.A[k] ? x : p.n]); } }); return cut(s, E); };
  const drop = b => { let [a, e] = b; while (a > 0 && /[ \t]/.test(code[a - 1])) a--; while (code[e] === '\n') e++; code = code.slice(0, a) + code.slice(e); };
  for (const m of M) {
    const HD = q => h => new RegExp('^(?:' + (PS ? 'klasa|struktura' : 'class|struct') + ')\\s+' + esc(q.n) + IE, 'iu').test(h.trim()); let done = false;
    // najbolji je primjerak s tipom koji se u predlošku ne pojavljuje
    const L = [...m.I].sort((a, b) => rank(a) - rank(b));
    for (const q of L) { const b = blockOf(code, l, HD(q)); if (!b) continue; if (done) { drop(b); continue; } done = true; const s = gen(code.slice(...b), m, q).replace(new RegExp(ID + esc(q.n) + IE, 'gu'), m.n); code = code.slice(0, b[0]) + head(m) + s + code.slice(b[1]); }
    if (!PS) { const D = []; for (const q of L) code = code.replace(new RegExp('(^|\\n)([^\\n;{}()]*?' + ID + esc(q.n) + '::[\\p{L}_][\\p{L}\\p{N}_]*[^\\n;(){}]*(?:\\{[^{}]*\\})?;)(?=\\n|$)', 'gu'), (w, a, x) => { if (/^\s/.test(x)) return w; const ow = new RegExp(ID + esc(q.n) + '::', 'u'), nv = x.match(new RegExp(esc(q.n) + '::([\\p{L}\\p{N}_]+)', 'u'))[1], y = gen(x.replace(ow, ''), m, q).replace(new RegExp(ID + nv + IE, 'u'), m.n + '<' + m.P.map(p => p.n).join(', ') + '>::' + nv), k = y.replace(/=.*/, ''); if (!D.some(z => z.k === k)) D.push({ k, y }); return a; });
      if (D.length) { const b = blockOf(code, l, h => new RegExp('^template\\s*<[^\\n]*>\\s*(?:class|struct)\\s+' + esc(m.n) + IE).test(h.trim())); if (b) code = code.slice(0, b[1]) + D.map(z => '\n\n' + head(m) + z.y).join('') + code.slice(b[1]); } }
    for (const f of m.fn) { let dn = false; for (const q of L) for (;;) { const f2 = /^operator/.test(f) ? f : f + '_' + q.A.map(mang).join('_'); if (f2 !== f) code = code.replace(new RegExp(ID + esc(f2) + IE, 'gu'), f); const b = blockOf(code, l, h => new RegExp(ID + esc(f).replace(/^operator/, 'operator\\s*') + '\\s*\\(', 'u').test(h) && new RegExp(ID + esc(q.n) + IE, 'u').test(h)); if (!b) break; if (dn) { drop(b); continue; } dn = true; const s = gen(code.slice(...b), m, q).replace(new RegExp(ID + esc(q.n) + IE, 'gu'), m.n + '<' + m.P.map(p => p.n).join(', ') + '>'); code = code.slice(0, b[0]) + head(m) + s + code.slice(b[1]); } }
  }
  // Čvor<int> unutar predloška Lista<int> → Čvor<T>
  for (const m of M) { const b = blockOf(code, l, h => new RegExp('^' + kw(l) + '\\s*<[^\\n]*>\\s*(?:class|struct|klasa|struktura)\\s+' + esc(m.n) + IE, 'iu').test(h.trim())); if (!b) continue; const q = [...m.I].sort((a, b) => rank(a) - rank(b))[0], s = code.slice(...b).replace(word, w => { const [m2, r] = IX.get(w); return m2.n + '<' + r.A.map(a => { const k = q.A.indexOf(a); return k >= 0 ? m.P[k].n : local(a.replace(word, nm), l); }).join(', ') + '>'; }); code = code.slice(0, b[0]) + s + code.slice(b[1]); }
  return code.replace(word, w => nm(w));
}
/* ---------- C: podatak o predlošku u komentaru ---------- */
function note(code, M) {
  for (const m of M) for (const q of m.I) { const G = new Map(); for (const [k, v] of Object.entries(q.X)) if (!/#$|\?$/.test(k)) G.set(v, [...(G.get(v) || []), k]); const c = '/* template <' + m.P.map(p => (p.val ? p.ty : 'typename') + ' ' + p.n + (p.def ? ' = ' + p.def : '')).join(', ') + '> ' + (m.str ? 'struct ' : 'class ') + m.n + '<' + q.A.join(', ') + '>' + [...G].map(([v, L]) => '; ' + v + ': ' + L.join(', ')).join('') + (m.fn.length ? '; template: ' + m.fn.join(', ') : '') + ' */\n'; code = code.replace(new RegExp('(^|\\n)(typedef struct (?:_?' + esc(q.n) + ')?\\s*\\{[^{}]*\\}\\s*' + esc(q.n) + ';)', 'u'), (w, a, b) => a + c + b); }
  return code;
}
function read(code) {
  const M = new Map(), G = /\/\* template <([^\n]*?)> (class|struct) ([\p{L}_][\p{L}\p{N}_]*)<([^\n;]*)>((?:; [^\n]*?)?) \*\/\n(?=typedef struct[^{]*\{[^{}]*\}\s*([\p{L}_][\p{L}\p{N}_]*);)/gu;
  code = code.replace(G, (w, P, k, n, A, X, q) => { const ps = P.split(',').map(p => { const m = p.trim().match(/^(.*?)\s*([\p{L}_][\p{L}\p{N}_]*)(?:\s*=\s*(.*))?$/u); return m ? { n: m[2], val: m[1] !== 'typename' && m[1] !== 'class', ty: m[1], def: m[3] } : null; }); if (ps.some(p => !p)) return w; const g = angle('<' + A + '>', 0), x = {}, fn = []; if (!g || g[0].length !== ps.length) return w; for (const s of X.split('; ').filter(Boolean)) { const m = s.match(/^(.*?): (.*)$/); if (!m) continue; for (const y of m[2].split(', ')) if (m[1] === 'template') fn.push(y); else x[y] = m[1]; } if (!M.has(n)) M.set(n, { n, P: ps, str: k === 'struct', fn, I: [] }); M.get(n).I.push({ n: q, A: g[0], X: x }); return ''; });
  return M.size ? { code, M: [...M.values()] } : null;
}
/* ---------- izvođenje ---------- */
const deep = (x, f) => (typeof x === 'string' ? f(x) : Array.isArray(x) ? x.map(y => deep(y, f)) : x && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, deep(v, f)])) : x);
// spoj dviju pretvorbi: P (ovdje) pa KL (klase); src, dst: tekst prije i poslije P
function join(KL, P, back, hid) {
  const src = P.src.split('\n'), dst = P.code.split('\n'), ln = l => (P.map[l] === undefined ? l : P.map[l]), RL = new Map(); P.map.forEach((l, k) => { if (k && !RL.has(l)) RL.set(l, k); });
  const pos = e => { const l = ln(e.l) || 1, a = src[l - 1] || '', b = dst[e.l - 1] || ''; let p = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++; let q = 0; while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++; const mp = (c, en) => (c <= p ? c : b.length - c <= q ? a.length - (b.length - c) : en ? a.length - q : Math.min(p, Math.max(0, a.length - 1))), c = mp(e.c); return { ...e, l, c, ...(e.c2 === undefined ? {} : { c2: Math.max(c + 1, mp(e.c2, true)) }), msg: back(e.msg) }; };
  const uq = L => L.filter((x, i) => L.findIndex(y => y.l === x.l && y.c === x.c && y.msg === x.msg) === i), txt = s => (typeof s === 'string' ? back(s.replace(/^(\d+)(?=:\d)|(?<=\b[Rr]edak )\d+/g, n => ln(+n))) : s);
  const E0 = P.bad.map(x => { const l = lineOf(P.src, x.i), c = x.i - (P.src.lastIndexOf('\n', x.i - 1) + 1); return { l, c, c2: c + Math.max(1, x.e - x.i), msg: x.msg }; });
  const F = new Map([...KL.F].map(([k, v]) => [k, back(v)])), RF = new Map([...KL.F].map(([, v]) => [back(v), v])), HL = new Set([...KL.HL].map(ln));
  return { ...KL, ty: back, F, HL, err: uq([...E0, ...KL.err.map(pos)]), wn: uq(KL.wn.map(pos)), pos: e => pos(KL.pos(e)), msg: s => txt(KL.msg(s)), lab: f => back(KL.lab(f)), SV: new Map([...KL.SV].map(([k, [n, c]]) => [k, [n, back(c)]])),
    step: s => { s = KL.step(s); if (!s) return null; if (hid) { s = hid(s, ln); if (!s) return null; } if (s.l) s.l = ln(s.l); if (s.r) s.r = s.r.map(x => [ln(x[0]), ...deep(x.slice(1), back)]); if (s.v) s.v = deep(s.v, back); return s; },
    edit: e => { const m = String(e.f || '').match(/^(.*?)( #\d+)?$/), f = RF.get(m[1]); let g = e.f; if (f) g = f + (m[2] || ''); else if (e.f) { const u = [...KL.SV.values()].find(x => back(x[1]) === e.f); if (u) g = u[1]; } return KL.edit({ ...e, f: g }); } };
}
const backOf = (I, FI = []) => { const b0 = backOf0(I); if (!FI.length) return b0; const M = new Map(FI.map(f => [f.i, f.n])), re = new RegExp(ID + '(' + [...M.keys()].map(esc).join('|') + ')' + IE, 'gu'); return s => (typeof s === 'string' ? b0(s.replace(re, w => M.get(w))) : s); };
const backOf0 = I => { const by = new Map(I.map(q => [q.n, q])); if (!by.size) return s => s; const re = new RegExp(ID + '(' + [...by.keys()].sort((a, b) => b.length - a.length).map(esc).join('|') + ')' + IE, 'gu'); const f = s => s.replace(re, w => { const q = by.get(w); return q.t.n + '<' + q.A.map(f).join(', ') + '>'; }), g = new RegExp('(' + [...new Set(I.map(q => q.t.n))].map(esc).join('|') + ')(<[^:]*>)::(~?)\\1<[^:( ]*(?:, [^:( ]*)*>', 'gu'); return s => (typeof s === 'string' ? f(s).replace(g, '$1$2::$3$1') : s); };
/* ---------- predlošci za dijagram i prijedloge ----------
   isti broj znakova: predložak <T> → praznine, Stog<int> → jedna riječ (kodirane zagrade), Stog<T>:: → Stog   :: */
const EN = { '<': '\u10A0', '>': '\u10A1', ',': '\u10A2', ' ': '\u10A3', '*': '\u10A4', '&': '\u10A5' }, DE = Object.fromEntries(Object.entries(EN).map(([a, b]) => [b, a]));
const enc = s => s.replace(/[<>, *&]/g, c => EN[c]), dec = s => String(s).replace(/[\u10A0-\u10A5]/g, c => DE[c]);
function mask(code, l) {
  l = L0(l); if (!/^(cpp|pseudo)$/.test(l) || !has(code, l)) return null; const { C, F } = find(code, l), TP = new Map(), FT = [], BS = new Map(), E = [], sp = s => s.replace(/[^\n]/g, ' ');
  for (const t of [...C.values(), ...F]) { const h = code.slice(t.a, t.b), p = h.slice(h.indexOf('<'), h.lastIndexOf('>') + 1).replace(/\s+/g, ' ').replace(/^<\s+|\s+>$/g, w => w.trim()); E.push([t.a, t.b, sp(h)]); if (t.fwd) E.push([t.b, t.e, sp(code.slice(t.b, t.e))]); else if (t.fn) FT.push({ n: t.n, p, a: t.a }); else TP.set(t.n, p); }
  let s = cut(code, E); const m0 = s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => w.replace(/[^\n]/g, ' ')), RX = new RegExp(ID + '(' + [...C.keys()].map(esc).join('|') + ')\\s*(?=<)', 'gu'); if (!C.size) return { code: s, TP, FT, BS, dec, enc };
  let z = 0; for (const x of m0.matchAll(RX)) { if (x.index < z) continue; const k = x.index + x[0].length, g = angle(m0, k); if (!g) continue; const q = s.slice(x.index, g[1]), bf = m0.slice(0, x.index), own = l === 'cpp' && /^\s*::/.test(m0.slice(g[1])), bs = !own && bf.match(l === 'pseudo' ? /(?<![\p{L}\p{N}_])klasa\s+([\p{L}_][\p{L}\p{N}_]*)\s*(?:naslje[đd]uje|:)\s*(?:javn[oia]\s+)?$/iu : /\b(?:class|struct)\s+(\w+)\s*:\s*(?:public\s+)?$/); if (bs) BS.set(bs[1], q.replace(/\s+/g, ' ')); s = s.slice(0, x.index) + (own || bs ? x[1] + ' '.repeat(q.length - x[1].length) : /\n/.test(q) ? q : enc(q)) + s.slice(g[1]); z = g[1]; }
  return { code: s, TP, FT, BS, dec, enc };
}
self.ZPred = { mask, has, find, down, fold, note, read, join, backOf, canon, local, occ, blockOf, toks, cut, lineOf, PErr, angle };
const KL = self.ZKlase, run0 = KL.run, has0 = KL.has;
KL.run0 = run0;
KL.run = function (code, lang) {
  const l = L0(lang); let P = null; if (/^(cpp|pseudo)$/.test(l) && has(code, l)) { const c = l === 'pseudo' ? self.ZKonst.semi(code) : code; try { P = down(c, l); } catch (e) { if (!(e instanceof PErr)) throw e; const L = lineOf(c, e.i); return { code, err: [{ l: L, c: 0, c2: 8, msg: e.message }], wn: [], step: s => s, edit: e => e, msg: s => s, lab: f => f, pos: e => e, F: new Map(), HID: new Set(), SV: new Map(), HL: new Set(), M: [] }; } if (P) P.src = code; }
  if (!P) return run0(code, lang); const r = run0(P.code, lang); if (!r) return { code: P.code, err: [], wn: [], step: s => s, edit: e => e, msg: s => s, lab: f => f, pos: e => e, F: new Map(), HID: new Set(), SV: new Map(), HL: new Set(), M: [] }; return join(r, P, backOf(P.IN, P.FI));
};
/* ---------- prijevod ---------- */
const MEM = new Map(), nrm = s => String(s).replace(/\s+$/, '');
if (self.ZTranslate) { const tr = self.ZTranslate.translate; const f0 = KL.forget; KL.forget = () => { f0(); MEM.clear(); };
  self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
    const a = L0(F), b = L0(G); if (a === b || !has(code, a)) return tr(code, F, G, ...r); const key = b + '\u0001' + a + '\u0001' + nrm(code), old = MEM.get(key); if (old !== undefined) return old; let out, P = null;
    if (a === 'c') { const q = read(code); if (!q) return tr(code, F, G, ...r); out = tr(q.code, F, G, ...r); if (/^(cpp|pseudo)$/.test(b)) out = fold(out, b, q.M); }
    else { const c = a === 'pseudo' ? self.ZKonst.semi(String(code)) : code; try { P = down(c, a); } catch (e) { if (e instanceof PErr) throw new Error('redak ' + lineOf(c, e.i) + ': ' + e.message); throw e; } if (!P) return tr(code, F, G, ...r); if (P.bad.length) throw new Error('redak ' + lineOf(c, P.bad[0].i) + ': ' + P.bad[0].msg.replace(/\.$/, '')); const bk = backOf(P.IN, P.FI);
      try { out = tr(P.code, F, G, ...r); } catch (e) { throw Object.assign(new Error(bk(String(e.message).replace(/(?<=\b[Rr]edak )\d+/g, n => P.map[+n] || n))), { lst: e.lst, dyn: e.dyn }); }
      out = b === 'c' ? note(out, P.meta) : /^(cpp|pseudo)$/.test(b) ? fold(out, b, P.meta) : out; }
    if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(out), code); return out;
  }, tr); }
})();
