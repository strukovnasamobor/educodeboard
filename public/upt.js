// EduCodeBoard: unique_ptr. Program se svodi na obične pokazivače: make_unique → new, move(p) prenosi adresu i prazni p,
// a delete se poziva na kraju bloka u kojem je pokazivač nastao (isti redoslijed kao u C++-u).
(function () {
'use strict';
const K = () => self.ZKonst, L0 = l => (l === 'ps' ? 'pseudo' : l);
const mask = c => c.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => w.replace(/[^\n]/g, ' '));
const has = c => /\b(?:unique_ptr|shared_ptr|weak_ptr|make_unique|make_shared)\b|#\s*include\s*<memory>/.test(c) && /\b(?:unique_ptr|shared_ptr|weak_ptr|make_unique|make_shared)\s*<|#\s*include\s*<memory>/.test(mask(c));
const cut = (code, E) => { E = E.map((e, k) => [...e, k]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[3] - a[3]); for (const [a, b, s] of E) code = code.slice(0, a) + s + code.slice(b); return code; };
const KW = /^(?:if|else|for|while|do|switch|case|default|return|delete|break|continue|using|namespace|goto|try|catch|throw|new|sizeof|public|private|protected)$/;

// ~A() = default; → ~A() {}; nekorištene biblioteke <stdexcept> i <exception> ne smetaju izvođenju
const DF = /\)(\s*(?:noexcept\s*)?)=\s*default\s*;/g, hasD = c => /=\s*default\s*;/.test(c) && /\)\s*(?:noexcept\s*)?=\s*default\s*;/.test(mask(c));
const dflt = (code, run) => { const E = []; for (const x of mask(code).matchAll(DF)) E.push([x.index + 1, x.index + x[0].length, ' {}' + (run ? x[0].replace(/[^\n]/g, '') : '')]); return cut(code, E); };
function prep(code, izn) { if (hasD(code)) code = dflt(code, true); if (has(code)) code = lower(code, true); if (!izn && /#\s*include\s*<(?:stdexcept|exception)>/.test(code)) code = code.replace(/^([ \t]*)#\s*include\s*<(?:stdexcept|exception)>[ \t]*$/gm, ''); return code; }
function lower(code, run) {
  const T = []; for (const t of K().toks(code, 'cpp')) { if (t.s === '>>') T.push({ ...t, s: '>', e: t.i + 1, j2: true }, { ...t, s: '>', i: t.i + 1 }); else T.push(t); }
  const S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id', E = [], line = j => code.slice(0, (T[j] || T[T.length - 1] || { i: 0 }).i).split('\n').length;
  const fail = (j, m) => { const e = new Error(m + ' (redak ' + line(j) + ')'); e.izn = true; e.dyn = true; throw e; };
  const clo = i => { const o = S(i), c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let j = i; j < T.length; j++) { if (S(j) === o) d++; else if (S(j) === c && !--d) return j; } return T.length - 1; };
  const cloT = i => { let d = 0; for (let j = i; j < T.length; j++) { const s = S(j); if (s === '<') d++; else if (s === '>') { if (!--d) return j; } else if (/^[;{}]$/.test(s)) return -1; } return -1; };
  const txt = (a, b) => (b < a ? '' : code.slice(T[a].i, T[b].e)), inc = [...code.matchAll(/^[ \t]*#\s*include\s*<memory>[^\n]*\n?/gm)];
  for (let j = 0; j < T.length; j++) if (/^(?:shared_ptr|weak_ptr|make_shared)$/.test(S(j)) && S(j + 1) === '<') fail(j, 'tip ' + S(j) + ' zasad nije podržan: upotrijebi unique_ptr ili običan pokazivač');
  for (const m of inc) E.push([m.index, m.index + m[0].length, run ? m[0].replace(/[^\n]/g, '') : '']);
  const dt = /~\s*[A-Za-z_]/.test(mask(code)); if (dt && /\bthrow\b/.test(mask(code)) && /\bunique_ptr\s*</.test(mask(code))) { const j = T.findIndex(t => t.s === 'throw'); fail(j, 'pokazivač unique_ptr i iznimke zajedno, u programu s destruktorom, zasad nisu podržani'); }
  /* tipovi */
  // unique_ptr<T> ili vector<unique_ptr<T>> koji počinje u j: { k: 'u' | 'v', ty, arr, z }
  const typeAt = j => {
    if (S(j) === 'std' && S(j + 1) === '::') { const q = typeAt(j + 2); return q && { ...q, a: j }; }
    if (S(j) === 'unique_ptr' && S(j + 1) === '<') { const z = cloT(j + 1); if (z < 0) fail(j, 'nedovršen tip unique_ptr: piše se unique_ptr<Tip>'); let e = z - 1, arr = false; if (S(e) === ']' && S(e - 1) === '[') { arr = true; e -= 2; } for (let q = j + 2; q <= e; q++) if (S(q) === ',') fail(q, 'pokazivač unique_ptr s vlastitim brisanjem zasad nije podržan'); if (typeAt(j + 2)) fail(j, 'pokazivač unique_ptr na unique_ptr nije podržan'); return { k: 'u', ty: txt(j + 2, e), arr, a: j, z }; }
    if (/^(?:vector|map|set|list|array|pair|unordered_map|stack|queue|deque)$/.test(S(j)) && S(j + 1) === '<') { const z = cloT(j + 1); if (z < 0) return null; let q = null; for (let i = j + 2; i < z; i++) { q = typeAt(i); if (q) { if (S(j) !== 'vector' || i !== j + 2 || q.k !== 'u' || q.z !== z - 1) fail(i, 'pokazivač unique_ptr unutar spremnika podržan je samo kao vector<unique_ptr<Tip>>'); return { k: 'v', ty: q.ty, arr: q.arr, a: j, z }; } } }
    return null;
  };
  const tyS = t => (t.k === 'u' ? t.ty + ' *' : 'vector<' + t.ty + ' *>');
  // naziv iza tipa: preskače & i &&; vraća mjesto naziva
  const nameAt = z => { let q = z + 1, r = ''; while (/^(?:&|&&|const)$/.test(S(q))) { if (S(q) !== 'const') r += S(q); q++; } return { q, r }; };
  /* funkcije koje vraćaju unique_ptr i parametri koji ga preuzimaju; atributi klasa */
  const FR = new Map(), FP = new Map(), CLS = new Map(), AT = new Map();
  const classOf = j => { let r = null; for (const c of CLS.values()) if (j > c.b && j < c.e) r = c; return r; };
  for (let j = 0; j < T.length; j++) if (/^(?:class|struct)$/.test(S(j)) && id(j + 1) && S(j - 1) !== '<' && S(j - 1) !== ',') { let b = j + 2; while (T[b] && !/^[{;(]$/.test(S(b))) b++; if (S(b) === '{') CLS.set(S(j + 1), { n: S(j + 1), kw: S(j), j, b, e: clo(b), at: [] }); }
  const deep = (c, j) => { let d = 0; for (let q = c.b + 1; q < j; q++) { if (/^[{(]$/.test(S(q))) d++; else if (/^[})]$/.test(S(q))) d--; } return d; };
  for (let j = 0; j < T.length; j++) { const t = typeAt(j); if (!t) continue; const { q, r } = nameAt(t.z); if (id(q) && S(q + 1) === '(' && !KW.test(S(q))) { const z = clo(q + 1); if (/^(?:\{|;|const|override|noexcept)$/.test(S(z + 1)) && !(S(z + 1) === ';' && !classOf(j) && typeof inFn(j) === 'number')) FR.set(S(q), { ...t, r }); } if (id(q) && S(q + 1) === '::') { let y = q; while (S(y + 1) === '::') y += 2; if (S(y + 1) === '(') FR.set(S(y), { ...t, r }); }
    const c = classOf(j); if (c && !deep(c, j) && id(q) && S(q + 1) !== '(') for (let y = q; ;) { c.at.push({ n: S(y), ...t, j: y }); AT.set(S(y), t); let w = y + 1; if (S(w) === '=' || S(w) === '{') while (T[w] && !/^[;,]$/.test(S(w))) { if (/^[({]$/.test(S(w))) w = clo(w); w++; } if (S(w) !== ',') break; y = w + 1; } j = t.z; }
  function inFn(j) { let d = 0; for (let q = j - 1; q >= 0; q--) { if (S(q) === '}') d++; else if (S(q) === '{') { if (d) d--; else return CLS.size && [...CLS.values()].some(c => c.b === q) || S(q - 1) === 'std' ? null : q; } } return null; }
  /* opseg: varijable po blokovima */
  const B = []; let FN = null, cnt = 0;
  const look = n => { for (let i = B.length - 1; i >= 0; i--) { const v = [...B[i].V].reverse().find(v => v.n === n); if (v) return v; if (B[i].N && B[i].N.has(n)) return null; } return AT.has(n) ? { n, ...AT.get(n), at: true } : null; };
  // izraz [a, b]: je li to unique_ptr; vraća { ty, arr, v }
  const isU = (a, b) => {
    while (S(a) === '(' && clo(a) === b) { a++; b--; } if (a > b) return null; if (S(a) === 'this' && S(a + 1) === '->') a += 2;
    if (a === b && id(a)) { const v = look(S(a)); return v && v.k === 'u' && !v.n0 ? v : null; }
    if (S(b) === ']') { let q = b, d = 0; for (; q >= a; q--) { if (S(q) === ']') d++; else if (S(q) === '[' && !--d) break; } if (q === a + 1 || id(q - 1) && /^(?:\.|->)$/.test(S(q - 2))) { const v = a === q - 1 ? look(S(a)) : AT.get(S(q - 1)); return v && (v.k === 'v' || v.k === 'a') ? { ...v, k: 'u', el: true } : null; } return null; }
    if (S(b) === ')' && S(b - 1) === '(' && /^(?:back|front)$/.test(S(b - 2)) && S(b - 3) === '.') { const v = b - 4 === a ? look(S(a)) : AT.get(S(b - 4)); return v && v.k === 'v' ? { ...v, k: 'u', el: true } : null; }
    if (id(b) && /^(?:\.|->)$/.test(S(b - 1)) && AT.has(S(b)) && AT.get(S(b)).k === 'u') { for (let q = a; q < b; q++) if (/^(?:=|<<|>>|\+|-|==|!=|&&|\|\||\?|,|<|>)$/.test(S(q)) && !/^[[(]$/.test('')) { let d = 0, o = false; for (let y = a; y < b; y++) { if (/^[([]$/.test(S(y))) d++; else if (/^[)\]]$/.test(S(y))) d--; else if (!d && y === q) o = true; } if (o) return null; } return { ...AT.get(S(b)), n: S(b), at: true, el: true }; }
    return null;
  };
  const isV = (a, b) => { if (S(a) === 'this' && S(a + 1) === '->') a += 2; if (a === b && id(a)) { const v = look(S(a)); return v && v.k === 'v' ? v : null; } if (id(b) && /^(?:\.|->)$/.test(S(b - 1)) && AT.has(S(b)) && AT.get(S(b)).k === 'v') return { ...AT.get(S(b)), n: S(b), at: true, el: true }; return null; };
  // početak izraza koji završava u b (za x.get())
  const from = b => { let a = b; for (;;) { while (/^[)\]]$/.test(S(a))) { const c = S(a), o = c === ')' ? '(' : '['; let d = 0; for (; a >= 0; a--) { if (S(a) === c) d++; else if (S(a) === o && !--d) break; } if (id(a - 1) && !KW.test(S(a - 1)) || /^[)\]]$/.test(S(a - 1))) a--; else break; } if (/^(?:\.|->)$/.test(S(a - 1))) { a -= 2; continue; } return a; } };
  const splitA = (o, z) => { const R = []; let s = o + 1, d = 0; for (let j = o + 1; j <= z; j++) { if (j === z || S(j) === ',' && !d) { if (j > s) R.push([s, j - 1]); s = j + 1; } else if (/^[([{]$/.test(S(j))) d++; else if (/^[)\]}]$/.test(S(j))) d--; else if (S(j) === '<' && /^(?:make_unique|unique_ptr|vector|static_cast)$/.test(S(j - 1))) j = cloT(j); } return R; };
  const isMove = a => { const q = S(a) === 'std' && S(a + 1) === '::' ? a + 2 : a; return S(q) === 'move' && S(q + 1) === '(' && !/^(?:\.|->)$/.test(S(a - 1)) ? q : -1; };
  // prijepis izraza; M: premještene varijable [{ t: tekst, v }]
  function ex(a, b, M) {
    const L = []; const put = (x, y, s) => L.push([T[x].i, y >= x ? T[y].e : T[x].i, s]);
    for (let j = a; j <= b; j++) { const s = S(j);
      { const q = isMove(j); if (q >= 0) { const z = clo(q + 1), x = ex(q + 2, z - 1, M), u = isU(q + 2, z - 1), w = !u && isV(q + 2, z - 1); if (u || w) { if (!M) fail(j, 'move(' + txt(q + 2, z - 1) + ') ovdje nije podržan: napiši ga kao zasebnu naredbu'); M.push({ t: x, v: u || w, vec: !!w, j }); } put(j, z, x); j = z; continue; } }
      { const q = s === 'std' && S(j + 1) === '::' ? j + 2 : j; if (S(q) === 'make_unique' && S(q + 1) === '<') { const g = cloT(q + 1), o = g + 1; if (g < 0 || S(o) !== '(') fail(j, 'piše se make_unique<Tip>(…)'); const z = clo(o), ar = S(g - 1) === ']' && S(g - 2) === '[', ty = txt(q + 2, ar ? g - 3 : g - 1), A = splitA(o, z); if (ar && A.length !== 1) fail(j, 'make_unique<' + ty + '[]> prima broj elemenata'); chk(null, A); const X = A.map(([x, y]) => ex(x, y, M)); put(j, z, 'new ' + ty + (ar ? '[' + X[0] + ']' + (/^(?:int|double|float|bool|char|long|short|unsigned)\b/.test(ty) ? '()' : '') : '(' + X.join(', ') + ')')); j = z; continue; }
        const t = /^(?:std|unique_ptr|vector)$/.test(s) ? typeAt(j) : null; if (t && t.k === 'u' && /^[({]$/.test(S(t.z + 1))) { const o = t.z + 1, z = clo(o), A = splitA(o, z); if (A.length > 1) fail(j, 'pokazivač unique_ptr s vlastitim brisanjem zasad nije podržan'); put(j, z, A.length ? ex(A[0][0], A[0][1], M) : 'nullptr'); j = z; continue; } if (t) { put(j, t.z, tyS(t).trim()); j = t.z; continue; } if (s === 'make_unique') fail(j, 'piše se make_unique<Tip>(…)'); }
      if (id(j) && S(j + 1) === '(' && S(j - 1) === '.' && /^(?:get|release|reset|swap)$/.test(s)) { const f = from(j - 2), u = f >= a && isU(f, j - 2); if (u) { const z = clo(j + 1); if (s === 'get') { put(j - 1, z, ''); j = z; continue; } if (s === 'release') { if (!M) fail(j, 'release() ovdje nije podržan: napiši ga kao zasebnu naredbu'); M.push({ t: txt(f, j - 2), v: u, j }); put(j - 1, z, ''); j = z; continue; } fail(j, s + '() piše se kao zasebna naredba'); } }
      if (id(j) && S(j + 1) === '(' && !KW.test(s)) { const z = clo(j + 1); chk(j, splitA(j + 1, z)); }
    }
    return cut(txt(a, b), L.map(([x, y, s]) => [x - T[a].i, y - T[a].i, s]));
  }
  // unique_ptr se ne kopira: f(p), new C(p), v.push_back(p)
  function chk(j, A) { const P = j === null ? null : FP.get(S(j)), v = j !== null && /^(?:push_back|emplace_back|insert)$/.test(S(j)) && S(j - 1) === '.' ? isV(from(j - 2), j - 2) : null; A.forEach(([x, y], i) => { if ((v || P && P[i]) && isU(x, y)) copy(x, y); }); }
  const nw = (x, t) => { if (S(x) === 'new') fail(x, 'pokazivaču unique_ptr ne pridružuje se new: napiši make_unique<' + t.ty + (t.arr ? '[]' : '') + '>(…)'); };
  const copy = (x, y) => fail(x, 'pokazivač unique_ptr ne može se kopirati jer objekt ima samo jednog vlasnika: napiši move(' + txt(x, y) + ')');
  /* ispis zamjena */
  const ind = j => (code.slice(code.lastIndexOf('\n', T[j].i - 1) + 1, T[j].i).match(/^[ \t]*/) || [''])[0], NL = (L, i) => L.join(run ? ' ' : '\n' + i);
  const lone = j => { const p = S(j - 1); if (/^(?:else|do)$/.test(p)) return true; if (p !== ')') return false; let d = 0, q = j - 1; for (; q >= 0; q--) { if (S(q) === ')') d++; else if (S(q) === '(' && !--d) break; } return /^(?:if|for|while)$/.test(S(q - 1)); };
  let LN = { t: '', e: -9 }; const stmt = (a, e, L) => { const z = /^(.*) = nullptr;$/.exec(L[L.length - 1]); LN = { t: z ? z[1] : '', e }; if (L.length === 1 || !lone(a)) E.push([T[a].i, T[e].e, NL(L, ind(a))]); else { const i = ind(a); E.push([T[a].i, T[e].e, run ? '{ ' + L.join(' ') + ' }' : '{\n' + L.map(l => i + '    ' + l).join('\n') + '\n' + i + '}']); if (!run && ind(a).length && /^\s*$/.test(code.slice(code.lastIndexOf('\n', T[a].i - 1) + 1, T[a].i)) && i.length >= 4) { E[E.length - 1][0] = T[a].i - 4; E[E.length - 1][2] = '{\n' + L.map(l => i + l).join('\n') + '\n' + i.slice(4) + '}'; } } };
  const used = n => new RegExp('\\b' + n + '\\b').test(code), fresh = () => { if (run) return '_zun'; let n; do n = '_novi' + (cnt++ ? cnt : ''); while (used(n)); return n; };
  let EV = 'e'; while (used('_' + EV)) EV += '_';
  const del = (v, t) => { const r = del0(v, t); return run ? r.replace(/\b_i\b/g, '_zui') : r; }, del0 = (v, t) => { t = t || v.n; if (v.k === 'v') return 'for (int _i = 0; _i < ' + t + '.size(); _i++) ' + (run ? '{ ' : '{ ') + 'delete' + (v.arr ? '[]' : '') + ' ' + t + '[_i]; }'; if (v.k === 'a') return 'for (int _i = 0; _i < ' + v.cnt + '; _i++) { delete ' + t + '[_i]; }'; return 'delete' + (v.arr ? '[]' : '') + ' ' + t + ';'; };
  const fmt = (l, i) => { const m = /^(for \(.*?\)) \{ (.*) \}$/.exec(l); return m && !run ? [m[1], i + '{', i + '    ' + m[2], i + '}'].join('\n') : l; };
  // brisanja na kraju bloka b (i vanjskih do granice)
  const dels = (bs, skip) => { const L = []; for (const b of bs) for (const v of [...b.V].reverse()) if (v.own && !v.gone && !(skip || []).includes(v.n)) L.push(del(v)); return L; };
  const later = (v, j, blk) => { for (let q = j; q < blk.e; q++) if (S(q) === v.n && id(q) && !/^(?:\.|->|::)$/.test(S(q - 1))) return true; return false; };
  // nakon naredbe [a, e]: premještene varijable postaju prazne, osim ako se više ne koriste
  const after = (M, e, skip) => { const L = []; for (const m of M) { const v = m.v, b = B[B.length - 1]; if (m.vec) { L.push(m.t + '.clear();'); continue; } if (skip === m.t) continue; if (!run && v.own && !v.at && !v.el && m.t === v.n && b.V.includes(v) && !later(v, e + 1, b) && !lone(m.st)) { v.gone = true; continue; } L.push(m.t + ' = nullptr;'); } return L; };
  // U = izraz
  const assign = (a, u, tU, xa, xb, e) => { const M = [], base = tU.replace(/^\(|\)$/g, ''); if (xb >= xa && isU(xa, xb)) copy(xa, xb); if (S(xa - 1) === '=') nw(xa, u); const nul = xb < xa || xa === xb && /^(?:nullptr|NULL|0)$/.test(S(xa)), x = nul ? 'nullptr' : ex(xa, xb, M); M.forEach(m => { m.st = a; }); const D = del({ ...u, k: 'u' }, tU), was = LN.t === tU && LN.e === a - 1; if (was && !lone(a)) return stmt(a, e, [tU + ' = ' + x + ';', ...after(M, e)]); if (nul) return stmt(a, e, [D, tU + ' = nullptr;']); const self1 = M.some(m => m.t === tU); if (self1) return stmt(a, e, [tU + ' = ' + x + ';', ...after(M, e, tU)]);
    if (u.nul && !u.el && B[B.length - 1].V.includes(u) && !lone(a)) { u.nul = false; return stmt(a, e, [tU + ' = ' + x + ';', ...after(M, e)]); }
    if (M.some(m => new RegExp('^\\(?\\*?' + base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\)?(?:->|\\.|\\[)').test(m.t)) || dt && !(M.length === 1 && x === M[0].t)) { const n = fresh(), Q = [u.ty + ' *' + n + ' = ' + x + ';', ...after(M, e), D, tU + ' = ' + n + ';']; return run ? stmt(a, e, ['{ ' + Q.join(' ') + ' }']) : stmt(a, e, Q); }
    return stmt(a, e, [D, tU + ' = ' + x + ';', ...after(M, e)]); };
  /* parametri */
  const params = o => { const z = clo(o), V = []; for (const [a, b] of splitA(o, z)) { let j = a, cst = false; while (S(j) === 'const') { cst = true; j++; } const t = typeAt(j); if (!t) { V.push(null); continue; } const { q, r } = nameAt(t.z), n = id(q) && q <= b ? S(q) : ''; if (t.k === 'u') E.push([T[a].i, id(q) && q <= b ? T[q].i : T[b].e, t.ty + ' *' + (r === '&' && !cst ? '&' : '')]); else E.push([T[t.a].i, T[t.z].e, 'vector<' + t.ty + ' *>']); V.push({ n, ...t, own: r !== '&', prm: true }); } return V; };
  for (let j = 0; j < T.length; j++) if (id(j) && S(j + 1) === '(' && !KW.test(S(j)) && (id(j - 1) && !/^(?:return|new|else)$/.test(S(j - 1)) || /^(?:[*&>}:;{]|::|&&)$/.test(S(j - 1)))) { const z = clo(j + 1), P = splitA(j + 1, z).map(([a, b]) => { let q = a; while (S(q) === 'const') q++; const t = typeAt(q); return !!t && !/&/.test(nameAt(t.z).r) && id(nameAt(t.z).q); }); if (P.some(Boolean)) FP.set(S(j), P); }
  for (const c of CLS.values()) if (FP.has(c.n)) void 0;
  /* deklaracija: tip t, prvi naziv u q */
  const decl = (a, t, q, e, st) => { // unique_ptr<T> p = …, q;
    const out = [], M = [], add = []; for (let j = q; ;) { if (!id(j)) fail(a, 'iza unique_ptr<' + t.ty + '> nedostaje naziv varijable'); const n = S(j), v = { n, ...t, own: true, j }; let w = j + 1, i = '';
      if (S(w) === '[' && t.k === 'u') { const z = clo(w), c = txt(w + 1, z - 1); if (!/^\d+$/.test(c) || +c > 50) fail(j, 'polje pokazivača unique_ptr mora imati zadan broj elemenata'); v.k = 'a'; v.cnt = c; w = z + 1; i = '[' + c + '] = {' + Array(+c).fill('nullptr').join(', ') + '}'; if (S(w) === '=') fail(j, 'polje pokazivača unique_ptr puni se naredbama, npr. ' + n + '[0] = make_unique<' + t.ty + '>()'); }
      else if (S(w) === '=' || /^[({]$/.test(S(w))) { let x, y; if (S(w) === '=') { x = w + 1; y = x; let d = 0; while (y <= e && !(!d && /^[;,]$/.test(S(y)))) { if (/^[([{]$/.test(S(y))) d++; else if (/^[)\]}]$/.test(S(y))) d--; else if (S(y) === '<' && /^(?:make_unique|unique_ptr|vector)$/.test(S(y - 1))) { y = cloT(y); } y++; } w = y; y--; } else { const z = clo(w); x = w + 1; y = z - 1; if (t.k === 'v') { i = txt(w, z); w = z + 1; x = 1; y = 0; } else { w = z + 1; } }
        if (y >= x) { if (t.k === 'u') { if (isU(x, y)) copy(x, y); if (S(j + 1) === '=') nw(x, t); if (x === y && /^(?:nullptr|NULL)$/.test(S(x))) { i = ' = nullptr'; v.nul = true; } else i = ' = ' + ex(x, y, M); } else i = ' = ' + ex(x, y, M); } else if (t.k === 'u' && !i) { i = ' = nullptr'; v.nul = true; } }
      else if (t.k === 'u') { i = ' = nullptr'; v.nul = true; }
      out.push((t.k === 'u' ? '*' : '') + n + i); add.push(v); if (S(w) === ',') { j = w + 1; continue; } if (S(w) !== ';') fail(w, 'neočekivano „' + S(w) + '” u deklaraciji pokazivača unique_ptr'); break; }
    M.forEach(m => { m.st = a; }); if (st) fail(a, 'statički unique_ptr zasad nije podržan'); const L = after(M, e); B[B.length - 1].V.push(...add); if (B[B.length - 1].V.length) B[B.length - 1].U = true; stmt(a, e, [(t.k === 'u' ? t.ty + ' ' : 'vector<' + t.ty + ' *> ') + out.join(', ') + ';', ...L]); };
  // tip vrijednosti koju daje izraz (za auto)
  const autoT = (x, y) => { const m = isMove(x); if (m >= 0 && clo(m + 1) === y) { const u = isU(m + 2, y - 1) || isV(m + 2, y - 1); return u && { k: u.k === 'v' && !u.el ? 'v' : 'u', ty: u.ty, arr: u.arr }; } const q = S(x) === 'std' ? x + 2 : x; if (S(q) === 'make_unique') { const g = cloT(q + 1), ar = S(g - 1) === ']'; return { k: 'u', ty: txt(q + 2, ar ? g - 3 : g - 1), arr: ar }; } if (S(y) === ')') { let o = y, d = 0; for (; o > x; o--) { if (S(o) === ')') d++; else if (S(o) === '(' && !--d) break; } const f = FR.get(S(o - 1)); if (f && !f.r) return { k: f.k, ty: f.ty, arr: f.arr }; } return null; };
  const stEnd = a => { let d = 0, j = a; for (; T[j]; j++) { const u = S(j); if (!d && u === ';') return j; if (/^[([{]$/.test(u)) d++; else if (/^[)\]}]$/.test(u)) { if (!d) return j - 1; d--; } } return j - 1; };
  const plain = (a, b, M) => { const x = ex(a, b, M); if (x !== txt(a, b)) E.push([T[a].i, T[b].e, x]); };
  /* tijelo bloka */
  function block(o, V, o2) { // o: {
    const e = clo(o), b = { o, e, V: V || [], N: new Set(), ...o2 }; B.push(b); let j = o + 1, end = false;
    while (j < e) { end = false; const r = one(j); end = r.end; j = r.j; }
    let L = dels([b]); if (L.length && !end && !b.sw) { const i = ind(e) + '    '; const at = T[e].i, ls = code.lastIndexOf('\n', at - 1) + 1; if (run) E.push([at, at, L.join(' ') + ' ']); else if (/^\s*$/.test(code.slice(ls, at))) E.push([ls, ls, L.map(l => i + fmt(l, i) + '\n').join('')]); else E.push([at, at, L.join(' ') + ' ']); }
    B.pop(); return { j: e + 1, end };
  }
  const outer = f => { const R = []; for (let i = B.length - 1; i >= 0; i--) { R.push(B[i]); if (f(B[i])) break; } return R; };
  function one(a) { // jedna naredba od a: { j: iza nje, end: skok izvan bloka }
    const s = S(a); if (s === ';') return { j: a + 1 }; if (s === '{') { const r = block(a); return { j: r.j }; }
    if (/^(?:if|while|switch)$/.test(s) && S(a + 1) === '(') { const z = clo(a + 1); plain(a + 2, z - 1, null); if (S(z + 1) === ';') return { j: z + 2 }; if (S(z + 1) === '{') { const r = block(z + 1, [], { loop: s === 'while', brk: s === 'switch', sw: false }); return { j: r.j }; } const n = one(z + 1); return { j: n.j }; }
    if (s === 'for' && S(a + 1) === '(') { const z = clo(a + 1); let c = -1, d = 0; for (let q = a + 2; q < z; q++) { if (/^[([{]$/.test(S(q))) d++; else if (/^[)\]}]$/.test(S(q))) d--; else if (!d && S(q) === ':') { c = q; break; } else if (S(q) === ';') break; } const V = [];
      if (c >= 0) { const v = isV(c + 1, z - 1); if (v) { const n = c - 1; let ref = false; for (let q = a + 2; q < n; q++) if (/^&&?$/.test(S(q))) ref = true; if (!ref) fail(a + 2, 'pokazivač unique_ptr ne može se kopirati: u petlji napiši auto &' + S(n)); E.push([T[a + 2].i, T[n].e, v.ty + ' *' + S(n)]); V.push({ n: S(n), k: 'u', ty: v.ty, arr: v.arr, own: false }); } else plain(c + 1, z - 1, null); } else plain(a + 2, z - 1, null);
      if (S(z + 1) === '{') { const r = block(z + 1, V, { loop: true }); return { j: r.j }; } B.push({ o: z, e: stEnd(z + 1), V, N: new Set(), loop: true }); const n = one(z + 1); B.pop(); return { j: n.j }; }
    if (s === 'else') return { j: one(a + 1).j }; if (s === 'do') { const n = S(a + 1) === '{' ? block(a + 1, [], { loop: true }) : one(a + 1); const z = clo(n.j + 1); plain(n.j + 2, z - 1, null); return { j: z + 2 }; }
    if (s === 'try' && S(a + 1) === '{') return { j: block(a + 1).j }; if (s === 'catch' && S(a + 1) === '(') return { j: block(clo(a + 1) + 1).j };
    if (s === 'case' || s === 'default') { let q = a; while (S(q) !== ':') q++; return { j: q + 1 }; }
    const e = stEnd(a);
    if (s === 'break' || s === 'continue') { const L = dels(outer(b => b.loop || b.brk && s === 'break')); if (L.length) stmt(a, e, [...L.map(l => fmt(l, ind(a))), s + ';']); return { j: e + 1, end: true }; }
    if (s === 'return') { const M = [], bs = outer(b => b.fn), x0 = a + 1, y0 = e - 1; if (y0 < x0) { const L = dels(bs); if (L.length) stmt(a, e, [...L.map(l => fmt(l, ind(a))), 'return;']); return { j: e + 1, end: true }; }
      const u = isU(x0, y0) || isV(x0, y0), R = FN && FN.ret; if (u && R && !R.r) { if (u.at || u.el || !u.own) copy(x0, y0); const L = dels(bs, [u.n]); if (L.length) stmt(a, e, [...L.map(l => fmt(l, ind(a))), 'return ' + txt(x0, y0) + ';']); return { j: e + 1, end: true }; }
      const x = ex(x0, y0, M), sk = M.filter(m => !m.v.at && !m.v.el).map(m => m.t), L = dels(bs, sk), post = M.filter(m => m.v.at || m.v.el).map(m => m.t + (m.vec ? '.clear();' : ' = nullptr;')); if (!L.length && !post.length) { if (x !== txt(x0, y0)) E.push([T[x0].i, T[y0].e, x]); return { j: e + 1, end: true }; }
      const smp = !post.length && (x0 === y0 || S(x0) === '-' && T[x0 + 1].k === 'num' && x0 + 1 === y0); if (smp) stmt(a, e, [...L.map(l => fmt(l, ind(a))), 'return ' + x + ';']); else { const n = run ? '_zur' : used('_rezultat') ? '_rezultat_' : '_rezultat', ty = R ? tyS(R) : FN && FN.ty; if (!ty) fail(a, 'ovaj return zasad nije podržan uz unique_ptr: spremi vrijednost u varijablu'); stmt(a, e, [ty + (/\*$/.test(ty) ? '' : ' ') + n + ' = ' + x + ';', ...post, ...L.map(l => fmt(l, ind(a))), 'return ' + n + ';']); } return { j: e + 1, end: true }; }
    if (s === 'throw') { return { j: e + 1, end: true }; }
    // deklaracije
    { let q = a, st = false; while (/^(?:const|static|constexpr)$/.test(S(q))) { if (S(q) === 'static') st = true; q++; } const t = typeAt(q); if (t && !/^[({]$/.test(S(t.z + 1))) { const n = nameAt(t.z); if (n.r) { if (S(n.q + 1) !== '=') fail(a, 'referenca mora dobiti vrijednost'); const x = ex(n.q + 2, e - 1, null); E.push([T[a].i, T[e].e, (t.k === 'v' ? 'vector<' + t.ty + ' *> &' : t.ty + ' *') + S(n.q) + ' = ' + x + ';']); B[B.length - 1].V.push({ n: S(n.q), ...t, own: false }); return { j: e + 1 }; } decl(a, t, t.z + 1, e, st); return { j: e + 1 }; }
      if (S(q) === 'auto') { let w = q + 1, r = false; while (/^&&?$/.test(S(w))) { r = true; w++; } if (id(w) && S(w + 1) === '=') { const u = isU(w + 2, e - 1); if (u && !r) copy(w + 2, e - 1); if (u) { E.push([T[a].i, T[e].e, u.ty + ' *' + S(w) + ' = ' + ex(w + 2, e - 1, null) + ';']); B[B.length - 1].V.push({ n: S(w), k: 'u', ty: u.ty, arr: u.arr, own: false }); return { j: e + 1 }; } const t = autoT(w + 2, e - 1); if (t) { decl(a, t, w, e, st); return { j: e + 1 }; } } }
      if (id(q) && id(q + 1) && !KW.test(S(q))) { B[B.length - 1].N.add(S(q + 1)); if (dt && CLS.has(S(q)) && new RegExp('~\\s*' + S(q) + '\\b').test(code) && outer(b => b.fn)[0].V.some(v => v.own && !v.gone && v.k)) fail(q, 'objekt klase s destruktorom deklariran nakon pokazivača unique_ptr zasad nije podržan: deklariraj ga prije njega'); } }
    // pridruživanje
    { let d = 0, eq = -1; for (let q = a; q < e; q++) { if (/^[([{]$/.test(S(q))) d++; else if (/^[)\]}]$/.test(S(q))) d--; else if (!d && S(q) === '=') { eq = q; break; } }
      if (eq > a) { const u = isU(a, eq - 1); if (u) { assign(a, u, ex(a, eq - 1, null), eq + 1, e - 1, e); return { j: e + 1 }; } const v = isV(a, eq - 1); if (v) { const M = [], x = ex(eq + 1, e - 1, M); M.forEach(m => { m.st = a; }); if (isV(eq + 1, e - 1)) copy(eq + 1, e - 1); stmt(a, e, [fmt(del(v, txt(a, eq - 1)), ind(a)), txt(a, eq - 1) + ' = ' + x + ';', ...after(M, e)]); return { j: e + 1 }; } } }
    // p.reset(…), v.pop_back(), v.clear() …
    if (S(e) === ';' && S(e - 1) === ')') { let o = e - 1, d = 0; for (; o > a; o--) { if (S(o) === ')') d++; else if (S(o) === '(' && !--d) break; } const f = S(o - 1), r = S(o - 2) === '.' && from(o - 3) === a ? [a, o - 3] : null, u = r && isU(...r), v = r && !u && isV(...r);
      if (u && f === 'reset') { assign(a, u, ex(r[0], r[1], null), o + 1, e - 2, e); return { j: e + 1 }; }
      if (u && f === 'release') { stmt(a, e, [txt(...r) + ' = nullptr;']); return { j: e + 1 }; }
      if (u && f === 'swap') { E.push([T[a].i, T[e].e, 'swap(' + txt(...r) + ', ' + ex(o + 1, e - 2, null) + ');']); return { j: e + 1 }; }
      if (v) { const t = txt(...r), D = 'delete' + (v.arr ? '[] ' : ' '); if (f === 'pop_back') { stmt(a, e, [D + t + '.back();', t + '.pop_back();']); return { j: e + 1 }; } if (f === 'clear') { stmt(a, e, [fmt(del(v, t), ind(a)), t + '.clear();']); return { j: e + 1 }; }
        if (f === 'erase') { const x = txt(o + 1, e - 2).replace(/\s+/g, ' '), bg = t + '.begin()'; if (!x.startsWith(bg) || x.includes(',')) fail(o - 1, 'erase uz unique_ptr zasad je podržan samo kao ' + t + '.erase(' + t + '.begin() + i)'); const i = x === bg ? '0' : x.slice(bg.length).replace(/^ ?\+ ?/, ''); stmt(a, e, [D + t + '[' + i + '];', t + '.erase(' + x + ');']); return { j: e + 1 }; }
        if (/^(?:resize|assign)$/.test(f)) fail(o - 1, f + ' nad vektorom pokazivača unique_ptr zasad nije podržan'); if (f === 'emplace_back') { chk(o - 1, splitA(o, e - 1)); const M = [], x = ex(o + 1, e - 2, M); M.forEach(m => { m.st = a; }); stmt(a, e, [t + '.push_back(' + x + ');', ...after(M, e)]); return { j: e + 1 }; } } }
    const M = [], x = ex(a, S(e) === ';' ? e - 1 : e, M); M.forEach(m => { m.st = a; }); if (M.length) stmt(a, e, [x + ';', ...after(M, e)]); else if (x !== txt(a, S(e) === ';' ? e - 1 : e)) E.push([T[a].i, T[S(e) === ';' ? e - 1 : e].e, x]);
    return { j: e + 1 };
  }
  /* cijeli program */
  const typeRange = (a, b) => { for (let j = a; j < b; j++) { const t = typeAt(j); if (t) { E.push([T[t.a].i, T[t.z].e + (/^ $/.test(code[T[t.z].e] || '') && t.k === 'u' ? 1 : 0), tyS(t)]); j = t.z; } } };
  function func(h, o, c) { // h: početak zaglavlja, o: ( parametara
    const z = clo(o); let q = z + 1; const nm = S(o - 1), dtor = S(o - 2) === '~', cl = c || (S(o - (dtor ? 3 : 2)) === '::' ? CLS.get(S(o - (dtor ? 4 : 3))) : null); typeRange(h, o); const r = FR.get(nm), V = params(o).filter(v => v && v.n); while (/^(?:const|override|final|noexcept)$/.test(S(q))) q++;
    const F0 = FN; FN = { ret: r && !dtor ? r : null, ty: r ? null : txt(h, o - 1).replace(/\s*(?:[\p{L}\p{N}_]+\s*::\s*)?~?[\p{L}\p{N}_]+\s*$/u, '').replace(/^(?:\s*(?:virtual|static|inline|explicit)\s+)+/, '').trim() };
    if (dtor && cl && cl.at.length && S(q) === '=' && S(q + 1) === 'default') { cl.dt = true; const i = ind(h), L = cl.at.slice().reverse().map(v => del({ ...v, own: true })); E.push([T[z].e, T[q + 2].e, run ? ' { ' + L.join(' ') + ' }' : '\n' + i + '{\n' + L.map(l => i + '    ' + fmt(l, i + '    ') + '\n').join('') + i + '}']); FN = F0; return q + 3; }
    if (S(q) === ':') { // lista inicijalizacije
      B.push({ o: q, e: q, V, N: new Set(), fn: true }); q++; const M = []; while (id(q) && /^[({]$/.test(S(q + 1))) { const y = clo(q + 1), t = cl && cl.at.find(v => v.n === S(q)); if (t && y > q + 2 && isU(q + 2, y - 1)) copy(q + 2, y - 1); if (y > q + 2) { chk(q, splitA(q + 1, y)); const x = ex(q + 2, y - 1, M); if (x !== txt(q + 2, y - 1)) E.push([T[q + 2].i, T[y - 1].e, x]); } q = y + 1; if (S(q) === ',') q++; else break; } B.pop();
      if (S(q) === '{') { const e = clo(q), L = []; for (const m of M) { if (!run && m.v.prm && !later(m.v, q, { e })) m.v.gone = true; else L.push(m.t + (m.vec ? '.clear();' : ' = nullptr;')); } if (L.length) E.push([T[q].e, T[q].e, run ? ' ' + L.join(' ') : L.map(l => '\n' + ind(e) + '    ' + l).join('')]); } }
    if (S(q) !== '{') { FN = F0; while (T[q] && S(q) !== ';') q++; return q + 1; }
    if (dtor && cl) { cl.dt = true; V.push(...cl.at.map(v => ({ ...v, own: true }))); } const r2 = block(q, V, { fn: true }); FN = F0; return r2.j;
  }
  function top(j, z, c) { let h = j; while (j < z) { const s = S(j);
      if (s === ';' || c && s === ':' && /^(?:public|private|protected)$/.test(S(j - 1))) { if (s === ';' && !c) { for (let q = h; q < j; q++) { const t = typeAt(q); if (t && /^(?:=|;|\(|\{)$/.test(S(t.z + 2)) && !FR.has(S(t.z + 1))) fail(q, 'globalni unique_ptr zasad nije podržan: deklariraj ga u funkciji'); if (t) q = t.z; } } j++; h = j; continue; }
      if (/^(?:class|struct)$/.test(s) && id(j + 1)) { const k = CLS.get(S(j + 1)); if (k && k.j === j) { top(k.b + 1, k.e, k); if (k.at.length && !k.dt && !new RegExp('\\b' + k.n + '\\s*::\\s*~').test(code)) dtorIn(k); j = k.e + 1; h = S(j) === ';' ? ++j : j; continue; } }
      if (c) { const at = c.at.find(v => v.j === j); if (at) { const L = c.at.filter(v => v.a === at.a), e = stEnd(j); if (at === L[0]) { const P = L.map(v => { let y = v.j + 1, i = ''; if (S(y) === '=') { let d = 0; const x = y + 1; for (y = x; y <= e && !(!d && /^[;,]$/.test(S(y))); y++) { if (/^[([{]$/.test(S(y))) d++; else if (/^[)\]}]$/.test(S(y))) d--; } i = ' = ' + ex(x, y - 1, null); } return (v.k === 'u' ? '*' + v.n + (i || ' = nullptr') : v.n + i); }); E.push([T[at.a].i, T[e].e, (at.k === 'u' ? at.ty + ' ' : 'vector<' + at.ty + ' *> ') + P.join(', ') + ';']); } j = e + 1; h = j; continue; } }
      if (s === '(' && id(j - 1) && !KW.test(S(j - 1)) || s === '(' && S(j - 1) === ')') { j = func(h, j, c); h = j; continue; }
      if (s === '{') { j = clo(j) + 1; if (S(j) === ';') j++; h = j; continue; }
      j++; } }
  function dtorIn(k) { const L = k.at.slice().reverse().map(v => del({ ...v })); let acc = k.kw === 'struct' ? 'public' : 'private'; for (let q = k.b + 1, d = 0; q < k.e; q++) { if (S(q) === '{') d++; else if (S(q) === '}') d--; else if (!d && /^(?:public|private|protected)$/.test(S(q)) && S(q + 1) === ':') acc = S(q); } const at = T[k.e].i, i = ind(k.e); E.push([at, at, run ? (acc === 'public' ? '' : 'public: ') + '~' + k.n + '() { ' + L.join(' ') + ' } ' : (/\n[ \t]*$/.test(code.slice(0, at)) ? '\n' : '\n') + (acc === 'public' ? '' : i + 'public:\n') + i + '    ~' + k.n + '()\n' + i + '    {\n' + L.map(l => i + '        ' + fmt(l, i + '        ') + '\n').join('') + i + '    }\n' + i]); }
  if (run && !inc.length && !/#\s*include\s*<bits\/stdc/.test(code)) fail(T.findIndex(t => /^(?:unique_ptr|make_unique)$/.test(t.s)), 'za unique_ptr treba biblioteka: #include <memory>');
  if (T.some(t => /^(?:unique_ptr|make_unique)$/.test(t.s))) top(0, T.length, null);
  else for (let j = 0; j < T.length; j++) { const q = isMove(j); if (q >= 0) { const z = clo(q + 1); E.push([T[j].i, T[q + 1].e, ''], [T[z].i, T[z].e, '']); } }
  return cut(code, E);
}
/* ---------- prijevod: izvorni zapis s unique_ptr pamti se za povratak u C++ ---------- */
if (self.ZTranslate && self.ZTranslate.translate) {
  const t0 = self.ZTranslate.translate, MEM = new Map(), nrm = s => String(s).replace(/\s+$/, ''), KL = self.ZKlase; if (KL && KL.forget) { const f = KL.forget; KL.forget = () => { f(); MEM.clear(); }; }
  self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
    const a = L0(F), b = L0(G); if (a === b) return t0(code, F, G, ...r);
    // Pas(…) { string t = ""; t = i + "!"; *this = Zivotinja(t); } → Pas(…) : Zivotinja(i + "!")
    if (a === 'c' && b === 'cpp' && MEM.get(a + '\u0001' + nrm(code)) === undefined) { const t = t0(code, F, G, ...r); return typeof t === 'string' ? t.replace(/\)\n([ \t]*)\{\n\s*string (\w+) = "";\n\s*\2 = ([^;\n]*);\n\s*\*this = (\w+)\(([^;\n]*)\);\n/g, (w, i, v, e, B, A) => { const R = new RegExp('\\b' + v + '\\b', 'g'); return (A.match(R) || []).length === 1 && !/^\s*"/.test(e) ? ') : ' + B + '(' + A.replace(R, () => e) + ')\n' + i + '{\n' : w; }) : t; }
    const src = a === 'cpp' && (has(String(code)) || hasD(String(code))) ? String(code) : MEM.get(a + '\u0001' + nrm(code)); if (src === undefined) return t0(code, F, G, ...r); if (b === 'cpp') return src;
    const t = a === 'cpp' ? t0(((c) => (has(c) ? lower(c, false) : c))(dflt(src, false)), 'cpp', G, ...r) : t0(code, F, G, ...r); if (MEM.size > 200) MEM.clear(); MEM.set(b + '\u0001' + nrm(t), src); return t;
  }, t0);
}
self.ZUpt = { has, lower, prep };
})();
