// EduCodeBoard: iznimke (try, throw, catch; pseudokod pokušaj, baci, uhvati).
// Izvođenje: C++, C i pseudokod dobivaju uvjete __zbtry/__zbcat koje JSCPP izvodi posebno (retci ostaju isti).
(function () {
'use strict';
const ID = '[\\p{L}_][\\p{L}\\p{N}_]*', B0 = '(?<![\\p{L}\\p{N}_.])', B1 = '(?![\\p{L}\\p{N}_])', X = (s, f = 'gu') => new RegExp(s, f);
const fail = (m, c, i) => { const e = new Error(m + (c === undefined ? '' : ' (redak ' + c.slice(0, i).split('\n').length + ')')); e.izn = true; throw e; };
const mask = code => code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => (w.length > 1 && /^["']/.test(w) ? w[0] + w.slice(1, -1).replace(/[^\n]/g, '.') + w[0] : w.replace(/[^\n]/g, ' ')));
const clo = (m, o) => { let d = 0; for (let i = o; i < m.length; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i]) && !--d) return i; } return -1; };
const split = s => { const m = mask(s), A = []; let d = 0, q = 0; for (let j = 0; j <= m.length; j++) { if (j === m.length || m[j] === ',' && !d) { A.push(s.slice(q, j).trim()); q = j + 1; } else if ('([{'.includes(m[j])) d++; else if (')]}'.includes(m[j])) d--; } return A.length === 1 && !A[0] ? [] : A; };
const edit = (c, E) => { E = E.map((e, i) => [...e, i]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[3] - a[3]); for (const [a, b, t] of E) c = c.slice(0, a) + t + c.slice(b); return c; };
// ugrađene iznimke C++-a: vrsta → osnovna vrsta
const STD = { exception: '', runtime_error: 'exception', range_error: 'runtime_error', overflow_error: 'runtime_error', underflow_error: 'runtime_error', logic_error: 'exception', invalid_argument: 'logic_error', out_of_range: 'logic_error', length_error: 'logic_error', domain_error: 'logic_error', bad_alloc: 'exception' };
const PS = { 'greška': 'exception', 'greska': 'exception', 'greška_izvođenja': 'runtime_error', 'greska_izvodenja': 'runtime_error', 'logička_greška': 'logic_error', 'logicka_greska': 'logic_error', 'neispravan_argument': 'invalid_argument', 'izvan_raspona': 'out_of_range', 'preljev': 'overflow_error' }, PSB = { exception: 'greška', runtime_error: 'greška_izvođenja', logic_error: 'logička_greška', invalid_argument: 'neispravan_argument', out_of_range: 'izvan_raspona', overflow_error: 'preljev', range_error: 'izvan_raspona', underflow_error: 'preljev', length_error: 'izvan_raspona', domain_error: 'neispravan_argument', bad_alloc: 'greška_izvođenja' };
const KW = { pseudo: { t: 'poku[šs]aj', c: 'uhvati', f: 'kona[čc]no', w: 'baci' }, py: { t: 'try', c: 'except', f: 'finally', w: 'raise' } }, kw = l => KW[l] || { t: 'try', c: 'catch', f: 'finally', w: 'throw' };
// baci kao naredba: na početku naredbe i bez zagrade iza riječi (metoda i funkcija smiju se zvati baci)
const bac = (m, i) => /(?:^|[;{}\n]|onda|ina[čc]e|[čc]initi|[čc]ini)\s*$/u.test(m.slice(Math.max(0, i - 80), i)) && !/^\s*[(=.,)]/.test(m.slice(i + 4));
const has = (code, l) => { const k = kw(l), m = l === 'py' ? pyMask(code) : mask(code); return l === 'py' ? /^[ \t]*(?:try[ \t]*:|raise(?!\w))/m.test(m) : l === 'c' ? /\b_throw\w*\s*\(|\bsetjmp\s*\(/.test(m) : l === 'pseudo' ? X(B0 + k.t + '\\s*\\{', 'u').test(m) || [...m.matchAll(X(B0 + k.w + B1))].some(x => bac(m, x.index)) : X(B0 + '(?:' + k.t + '\\s*\\{|' + k.w + '(?:' + B1 + '))', 'u').test(m); };
const pyMask = c => c.replace(/("""|''')[\s\S]*?\1|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|#[^\n]*/g, w => (w[0] === '#' ? w.replace(/./g, ' ') : w[0] + w.slice(1, -1).replace(/[^\n]/g, '.') + w[0]));
// svi pokušaji i bacanja u jeziku s vitičastim zagradama
function scan(code, l) {
  const k = kw(l), m = mask(code), TR = [], TH = [], ws = i => { while (/\s/.test(m[i] || '')) i++; return i; };
  for (const x of m.matchAll(X(B0 + '(' + k.t + ')(\\s*)(?=\\{)'))) {
    const o = x.index + x[0].length, z = clo(m, o); if (z < 0) fail('blok iza ' + x[1] + ' nije zatvoren', code, x.index); const t = { a: x.index, o, z, cs: [], fin: null }; let i = ws(z + 1);
    for (;;) {
      const c = X('(' + k.c + ')' + B1 + '\\s*', 'uy'); c.lastIndex = i; const y = c.exec(m);
      if (y) { let p = i + y[0].length, par = null; if (m[p] === '(') { const q = clo(m, p); par = code.slice(p + 1, q).trim(); p = ws(q + 1); } let when = null; const w = /^when\s*(?=\()/.exec(m.slice(p)); if (w) { const q = clo(m, p + w[0].length); when = code.slice(p + w[0].length, q + 1); p = ws(q + 1); } if (m[p] !== '{') fail('iza ' + y[1] + ' očekuje se {', code, i); const q = clo(m, p); if (q < 0) fail('blok iza ' + y[1] + ' nije zatvoren', code, i); t.cs.push({ a: i, o: p, z: q, par, when }); t.e = q + 1; i = ws(q + 1); continue; }
      const f = X('(' + k.f + ')\\s*(?=\\{)', 'uy'); f.lastIndex = i; const v = f.exec(m); if (v) { const p = i + v[0].length, q = clo(m, p); t.fin = { a: i, o: p, z: q }; t.e = q + 1; } break;
    }
    if (!t.cs.length && !t.fin) fail('iza bloka ' + x[1] + ' nedostaje ' + (l === 'pseudo' ? 'uhvati' : 'catch'), code, z); TR.push(t);
  }
  for (const x of m.matchAll(X(B0 + '(' + k.w + ')' + B1 + '\\s*'))) { if (l === 'pseudo' && !bac(m, x.index)) continue; let d = 0, j = x.index + x[0].length; const s = j; for (; j < m.length; j++) { if ('([{'.includes(m[j])) d++; else if (')]}'.includes(m[j])) d--; if (d < 0 || m[j] === ';' && !d || l === 'js' && m[j] === '\n' && !d) break; } TH.push({ a: x.index, s, e: j, x: code.slice(s, j).trim(), semi: m[j] === ';' }); }
  return { TR, TH, m };
}
// parametar bloka catch: vrsta i ime
function param(par, l) {
  if (par === null || par === '...' || par === '') return { ty: null, n: null };
  const x = X('^(?:const\\s+)?((?:std\\s*::\\s*)?' + ID + '(?:\\s+' + ID + ')*?)\\s*(\\*?)\\s*(&?)\\s*(?:(?<=[\\s&*])(' + ID + '))?$', 'u').exec(par); if (!x) return { ty: par.replace(/\s/g, ''), n: null };
  let ty = x[1].replace(/^std\s*::\s*/, '').replace(/\s+const$/, ''), n = x[4] || null; if (l === 'pseudo' && PS[ty] ) ty = PS[ty]; if (x[2]) ty += ' *'; return { ty, n, cn: /^const\b/.test(par), ref: !!x[3] };
}
const CLS = m => { const R = {}; for (const x of m.matchAll(X('(?:class|struct|klasa)\\s+(' + ID + ')(?:\\s+final)?\\s*(?:(?::|naslje(?:đ|d|dj)uje)\\s*(?:(?:public|private|protected|virtual)\\s+)*(?:std\\s*::\\s*)?(' + ID + '))?\\s*\\{', 'giu'))) R[x[1]] = x[2] || ''; return R; };
const up = (C, t) => { const s = new Set(); while (t && !s.has(t)) { s.add(t); t = t in C ? C[t] : STD[t] || ''; } return s; };
// C: zapis sa setjmp iz prijevoda (_try_1, _throw, _catch) izvodi se kao try, throw i catch; pomoćne funkcije se ne izvode
function runC(code) {
  let m = mask(code); const a = m.search(/typedef\s+struct\s+_Try\s*\{/); if (a < 0 || !/\bsetjmp\s*\(|\b_throw\w*\s*\(/.test(m)) return null; let z = a; const nl = s => s.replace(/[^\n]/g, '');
  for (const f of ['_rethrow', '_throw', '_throw_object', '_catch']) { const x = X('^[ \\t]*(?:void|int)\\s+' + f + '\\s*\\([^)]*\\)\\s*\\{', 'mu').exec(m); if (x) z = Math.max(z, clo(m, x.index + x[0].length - 1) + 1); }
  code = code.slice(0, a) + 'char _exception_message[200]; ' + nl(code.slice(a, z)) + code.slice(z); m = mask(code); const E = [], H = {}, put = (re, f) => { for (const x of m.matchAll(re)) { const t = f(x, code.slice(x.index, x.index + x[0].length)); if (t !== null) E.push([x.index, x.index + x[0].length, t]); } };
  for (const x of m.matchAll(/typedef\s+struct\s+_(\w+)\s*\{\s*(?:const\s+\w+\s*\*\s*_vptr;\s*)?(\w+)\s+_(?:public|private|protected)_(\w+);/g)) if (x[2] === x[3]) H[x[1]] = x[2];
  put(/^[ \t]*#[ \t]*include[ \t]*<setjmp\.h>/gm, () => ''); put(/\bvolatile\s+/g, () => ''); put(/_Try\s+_try_\d+\s*=\s*\{\s*_try\s*\};/g, () => ''); put(/(?<!\w)_try\s*=\s*(?:&_try_\d+|_try_\d+\.before);/g, () => '');
  put(/\bsetjmp\s*\(\s*_try_\d+\.place\s*\)\s*==\s*0/g, () => '__zbtry()'); put(/\b_rethrow\s*\(/g, () => '__zbrtw('); put(/(?<!\w)_throw\s*\(/g, () => '__zbthrow('); put(/\*\s*\(\s*\w[\w ]*\*\s*\)\s*_exception_object\b/g, () => '__zbval()'); put(/(?<=\))\s*_exception_object\b/g, x => (/\*\s*\(\s*\w[\w ]*\*\s*\)$/.test(m.slice(0, x.index)) ? null : '__zbobj()'));
  for (const x of m.matchAll(/(?<!\w)_throw_object\s*\(/g)) { const o = x.index + x[0].length - 1, q = clo(m, o), A = split(code.slice(o + 1, q)); E.push([x.index, q + 1, '__zbthrow(' + A[0] + ', ' + A[2] + ', ' + A[1] + ')']); }
  // blokovi catch: poruka iznimke
  for (const x of m.matchAll(/\bsetjmp\s*\(/g)) { let o = m.indexOf('{', x.index), i = clo(m, o) + 1; for (;;) { const y = /^\s*else(\s+if\s*\(\s*(_catch)\s*(?=\())?/.exec(m.slice(i)); if (!y) break; if (y[2]) { const p = i + y[0].lastIndexOf('_catch'); E.push([p, p + 6, '__zbcat']); } const p = m.indexOf('{', i); if (!/^\s*_rethrow/.test(m.slice(p + 1))) E.push([p + 1, p + 1, ' __zbcpy(_exception_message);']); i = clo(m, p) + 1; } }
  return { code: edit(code, E), H };
}
// Java i C#: vlastita iznimka (class X extends Exception) dobiva osnovnu klasu zbxException u istom retku
function runJ(code, l) {
  const m = mask(code), C = CLS(m.replace(/\bextends\b/g, ':')), D = Object.keys(C).filter(n => /(?:Exception|^Throwable|^Error)$/.test(C[n]) && !(C[n] in C)); if (!D.length) return null; const E = [], B = new Set(D.map(n => C[n]));
  for (const n of D) for (const x of m.matchAll(X('\\bclass\\s+' + n + '\\s*(?:extends|:)\\s*(?=' + C[n] + B1 + ')'))) E.push([x.index + x[0].length, x.index + x[0].length, 'zbx']);
  const at = m.search(/^[ \t]*(?:(?:public|internal|sealed|abstract|final)\s+)*(?:class|interface)\b/m);
  E.push([at, at, [...B].map(b => (l === 'java' ? 'class zbx' + b + ' { public String message; public zbx' + b + '() { message = null; } public zbx' + b + '(String p) { message = p; } public String getMessage() { return message; } public String toString() { return __zbxs(this); } } ' : 'class zbx' + b + ' { public string message; public zbx' + b + '() { message = null; } public zbx' + b + '(string p) { message = p; } public virtual string Message { get { return __zbxm(this); } } public override string ToString() { return __zbxs(this); } } ')).join('')]);
  return { code: edit(code, E), H: {} };
}
const jch = x => { const r = []; for (let p = Object.getPrototypeOf(x); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) if (p.constructor && p.constructor.name) r.push(p.constructor.name); return r; };
self.__zbxOwn = x => { if (!x || typeof x !== 'object' || x instanceof Error) return null; const r = jch(x); return r.some(n => /^zbx/.test(n)) ? r.map(n => n.replace(/^zbx/, '')) : null; };
self.__zbxm = x => (x.message === null || x.message === undefined ? "Exception of type '" + self.__zbxOwn(x)[0] + "' was thrown." : x.message);
self.__zbxs = x => { const n = self.__zbxOwn(x)[0], m = x.getMessage ? x.getMessage() : x.Message; return n + (m === null ? '' : ': ' + m); };
function run(code, l) {
  if (/^(?:java|cs)$/.test(l)) return runJ(code, l); if (l === 'c') return runC(code);
  if (!/^(?:cpp|pseudo)$/.test(l) || !has(code, l)) return null;
  const P = l === 'pseudo', S = scan(code, l), m = S.m, C0 = CLS(m), C = {}; for (const n in C0) C[n] = P && PS[C0[n]] ? PS[C0[n]] : C0[n];
  const own = n => n in C, der = Object.keys(C).filter(n => [...up(C, n)].some(b => b in STD)), OBJ = der.length > 0, E = [], need = new Set();
  const isO = t => own(t) || OBJ && t in STD, W = P ? 'znakovi' : 'string', N = P ? '\u0005' : ' ';
  // ugrađena vrsta u catch: dovoljna je poruka (bacanja iz at i stoi nemaju objekt)
  const OV = OBJ && (P ? X(B0 + 'nadjačana' + B1 + '[^\\n]*poruka\\s*\\(', 'u') : /\bchar\s*\*\s*what\s*\(|\bstring\s+what\s*\(/).test(m);
  const msgO = c => { const p = param(c.par, l); if (!OBJ || !(p.ty in STD) || own(p.ty) || !p.n || P && OV) return false; const b = m.slice(c.o, c.z); return [...b.matchAll(X(B0 + p.n + B1))].every(x => /^\s*\.\s*(?:what|poruka)\s*\(\s*\)/.test(b.slice(x.index + p.n.length))); };
  for (const t of S.TR) {
    const F = t.fin, o1 = P ? 'ako je ' : 'if (', o2 = P ? ' onda' : ')', els = P ? 'inače' : 'else';
    const sp = (a, o) => (P ? ' ' : code.slice(a, o).replace(/^\S+/, ''));
    E.push([t.a, t.o, (F ? o1 + '__zbfin()' + o2 + ' {' + N : '') + (t.cs.length ? o1 + '__zbtry()' + o2 + sp(t.a, t.o) : '')]); if (P && F && !t.cs.length) E.push([t.o, t.o + 1, '']), E.push([t.z, t.z + 1, '']);
    let all = false; for (const c of t.cs) {
      const p = param(c.par, l), n = p.n; if (!p.ty) all = true; let d = '';
      if (n) { const mo = msgO(c); if (!mo && isO(p.ty)) { d = P ? ' ' + p.ty + ' &' + n + ' = *(' + p.ty + ' *)__zbobj();' + N : ' ' + (p.cn ? 'const ' : '') + p.ty + ' &' + n + ' = *(' + p.ty + ' *)__zbobj();'; } else if (p.ty in STD) { d = ' ' + W + ' ' + n + ' = ' + (mo && OV ? '__zbhas() ? string(((exception *)__zbobj())->what()) : __zbmsg()' : '__zbmsg()') + ';' + (P ? N : ''); if (mo && OV) need.add('exception'); const bm = m.slice(c.o, c.z); for (const x of bm.matchAll(X(B0 + n + '(\\s*\\.\\s*(?:what|poruka)\\s*\\(\\s*\\))'))) E.push([c.o + x.index + n.length, c.o + x.index + x[0].length, '']); } else { const st = /^(?:char|znak) \*$/.test(p.ty); d = ' ' + (st ? W : p.ty) + ' ' + n + ' = ' + (st || /^(?:string|znakovi)$/.test(p.ty) ? '__zbmsg()' : '__zbval()') + ';' + (P ? N : ''); } if (P) d = N + d.trim(); }
      E.push([c.a, c.o + 1, els + ' ' + o1 + '__zbcat("' + (p.ty || '') + '")' + o2 + (P ? ' ' : (code.slice(c.a, c.o).match(/\n[ \t]*$/) || [' '])[0]) + '{' + d]);
    }
    const last = t.cs.length ? t.cs[t.cs.length - 1].z + 1 : t.z + 1; if (t.cs.length && !all) E.push([last, last, P ? N + els + ' {' + N + '__zbrtw();' + N + '}' : ' ' + els + ' { __zbrtw(); }']); if (F) E.push(P ? [last, F.o, N + '}' + N + els + ' '] : [F.a, F.o, '} ' + els + ' ' + sp(F.a, F.o)]);
  }
  const tyOf = (n, i) => { const x = [...m.slice(0, i).matchAll(X(B0 + '(' + ID + ')\\s*[&*]?\\s*' + n + '\\s*(?=[;,=(){])'))].map(x => x[1]).filter(t => isO(t)).pop(); return x || null; };
  for (const t of S.TH) {
    let x = t.x.replace(/^std\s*::\s*/, ''), y = X('^(' + ID + ')\\s*([({][\\s\\S]*[)}])$', 'u').exec(x), r; if (y && clo(mask(y[2]), 0) !== y[2].length - 1) y = null;
    if (!x) r = '__zbrtw()'; else { let ty = y ? (P && !own(y[1]) && PS[y[1]] ? (PS[y[1]] === 'exception' ? 'runtime_error' : PS[y[1]]) : y[1]) : null; const ar = y ? y[2].slice(1, -1).trim() : '';
      if (y && isO(ty)) { need.add(ty); r = '__zbthrow("' + ty + '", ' + (P ? 'novi ' : 'new ') + ty + '(' + ar + '))'; } else if (y && ty in STD) r = '__zbthrow("' + ty + '", ' + (ar || '""') + ')'; else { const q = X('^' + ID + '$', 'u').test(x) && tyOf(x, t.a); r = q ? '__zbthrow("' + q + '", &' + x + ')' : '__zbthrow("", ' + x + ')'; } }
    E.push([t.a, t.e, r]);
  }
  if (OBJ) { // ugrađene iznimke kao osnovne klase, u istom retku
    for (const n of der) for (const b of up(C, n)) if (b in STD) need.add(b); for (const t of S.TR) for (const c of t.cs) { const p = param(c.par, l); if (!msgO(c) && p.n && p.ty in STD && !own(p.ty)) for (const b of up(C, p.ty)) need.add(b); } for (const n of [...need]) for (const b of up(C, n)) if (b in STD && !own(b)) need.add(b);
    const T = Object.keys(STD).filter(n => need.has(n) && !own(n)), at = P ? 0 : (() => { const x = /^[ \t]*(?!#|\/\/|using\b)\S/gm, y = x.exec(m); return y ? y.index : 0; })();
    E.push([at, at, T.map(n => (P ? ('klasa ' + n + (STD[n] ? ' nasljeđuje ' + STD[n] : '') + '\n{\n' + (STD[n] ? '' : 'javni znakovi _poruka;\njavni konstruktor() : _poruka("exception")\n{\n}\n') + 'javni konstruktor(znakovi p) : ' + (STD[n] ? STD[n] : '_poruka') + '(p)\n{\n}\n' + (STD[n] ? '' : 'javna virtualna funkcija znakovi poruka()\n{\nvrati _poruka;\n}\n') + '}\n').replace(/\n/g, N) : 'class ' + n + (STD[n] ? ' : public ' + STD[n] : '') + ' { public: ' + (STD[n] ? '' : 'string _poruka; exception() : _poruka("std::exception") { } ') + n + '(string p) : ' + (STD[n] || '_poruka') + '(p) { }' + (STD[n] ? '' : ' virtual string what() const { return _poruka; }') + ' };')).join(' ') + ' ']);
    if (P) for (const x of m.matchAll(X('naslje(?:đ|d|dj)uje\\s+(' + ID + ')'))) if (PS[x[1]] && !own(x[1])) E.push([x.index + x[0].length - x[1].length, x.index + x[0].length, PS[x[1]]]);
    if (!P) for (const x of m.matchAll(/\bconst\s+char\s*\*\s*(?=what\s*\()/g)) E.push([x.index, x.index + x[0].length, 'string ']);
    for (const x of m.matchAll(X('\\)\\s*:\\s*(?=[^{;]*\\{)'))) { const z = m.indexOf('{', x.index), s = m.slice(x.index, z); for (const y of s.matchAll(X('(?<=[:,]\\s*)(?:std\\s*::\\s*)?(' + ID + ')(?=\\s*\\()'))) { if (P && PS[y[1]] && !own(y[1])) E.push([x.index + y.index, x.index + y.index + y[0].length, PS[y[1]]]); } }
  }
  if (!P) { for (const x of m.matchAll(/\s*\bnoexcept\b(?:\s*\([^()]*\))?/g)) E.push([x.index, x.index + x[0].length, '']); for (const x of m.matchAll(/^[ \t]*#[ \t]*include[ \t]*<(?:stdexcept|exception|new)>/gm)) E.push([x.index, x.index + x[0].length, '']); }
  // pseudokod: broj redaka mora ostati isti i kad je { u novom retku
  if (P) for (const x of E) { let k = code.slice(x[0], x[1]).split('\n').length - x[2].split('\n').length; while (k-- > 0) x[2] = /\u0005[^\u0005]*$/.test(x[2]) ? x[2].replace(/\u0005(?=[^\u0005]*$)/, '\n') : x[2] + '\n'; }
  const res = edit(code, E); if (!P) return { code: res, H: C };
  const map = [0]; let l0 = 1; res.split(/([\n\u0005])/).forEach((x, i) => { if (i % 2) { if (x === '\n') l0++; } else map.push(l0); }); return { code: res.replace(/\u0005/g, '\n'), H: C, map };
}
// ---------- JSCPP: izvođenje uvjeta __zbtry, __zbcat, __zbfin ----------
let H = {}, PSR = false; const set = (h, ps) => { H = h || {}; PSR = !!ps; };
const callee = n => { const e = n && n.Expression; return e && e.type === 'PostfixExpression_MethodInvocation' && e.Expression && e.Expression.type === 'IdentifierExpression' ? e.Expression.Identifier : ''; };
const inner = x => { const s = x && String(x.message || ''); if (!s || x.__zx) return null; const y = /^(?:\d+:\d+ )?(at|stoi|stod|stol|stoll|stof|substr|new)\b/.exec(s.replace(/^\d+:\d+\s*/, '')) || (PSR && /indeks -?\d+ je izvan|index out of bound|negative index/.test(s) ? [0, 'at'] : null); return y ? { ty: /^sto/.test(y[1]) ? 'invalid_argument' : 'out_of_range', msg: /^sto/.test(y[1]) ? y[1] : s.replace(/^\d+:\d+\s*/, '') } : null; };
function* unwind(p, rt, d) {
  while (rt.scope.length > d) { const V = rt.scope[rt.scope.length - 1].variables, K = Object.keys(V).reverse();
    for (const k of K) { const o = V[k]; if (!o || !o.t || o.t.type !== 'class' || !o.v || !o.v.__al || !o.v.members) continue; const f = rt.scope[0].variables[o.t.name + '__destruktor'] || rt.scope[0].variables[o.t.name + '__dt']; o.v.__al = false; if (!f) continue; const q = rt.val(rt.normalPointerType(o.t), rt.makeNormalPointerValue(o)), r = rt.getFunc(f.t, rt.makeOperatorFuncName('()'), [q.t])(rt, f, f, q); if (r && typeof r.next === 'function') yield* r; }
    rt.scope.length = Math.max(d, rt.scope.length - 1); }
}
self.__zbTryIs = n => { const c = callee(n); return c === '__zbtry' || c === '__zbfin'; };
self.__zbTryDo = function* (p, n, t) {
  const rt = p.rt, d = rt.scope.length, fv = (rt.__fv || []).length, ts = t.scope, sw = t.switch, fin = callee(n) === '__zbfin'; let F, bad = null;
  t.scope = 'SelectionStatement_if'; rt.enterScope(t.scope);
  try { F = yield* p.visit(p, n.Expression, t); F = yield* p.visit(p, n.Statement, t); }
  catch (x) { if (!x || x.__stop || x.__need || x.__exit !== undefined) throw x; let z = x.__zx; if (!z) { z = inner(x); if (!z) throw x; x.__zx = z; } bad = x; yield* unwind(p, rt, d + 1); if (rt.__fv) rt.__fv.length = fv; t.switch = sw; t.scope = 'SelectionStatement_if'; }
  if (fin) { const G = yield* p.visit(p, n.ElseStatement, t); if (G instanceof Array) { F = G; bad = null; } if (bad) throw bad; }
  else if (bad) { const old = rt.__zx; rt.__zx = bad; F = n.ElseStatement ? yield* p.visit(p, n.ElseStatement, t) : undefined; rt.__zx = old; }
  rt.exitScope(t.scope); t.scope = ts; return F;
};
// objekt je živ od kraja konstruktora do početka destruktora
self.__zbFnB = (n, a) => { if (/__destruktor$|__dt$/.test(n)) mark(a, false); };
self.__zbFnE = (n, a) => { if (/__konstruktor(?:_\w+)?$/.test(n)) mark(a, true); };
const mark = (a, v) => { const o = a && a.v && a.v.target; const q = Array.isArray(o) ? o[a.v.position] : o; if (q && q.v && q.v.members) Object.defineProperty(q.v, '__al', { value: v, configurable: true, writable: true, enumerable: false }); };
function load(rt, S) {
  const T = rt.boolTypeLiteral, b = v => rt.val(T, v ? 1 : 0), cur = () => rt.__zx && rt.__zx.__zx, reg = (n, f, r) => rt.regFunc(f, 'global', n, ['?'], r), nil = (n, f, r) => rt.regFunc(f, 'global', n, [], r);
  nil('__zbtry', () => b(1), T); nil('__zbfin', () => b(1), T);
  nil('__zbhas', () => b(!!(cur() && cur().obj)), T); reg('__zbcat', (r, _, x) => { const w = S.str(x), z = cur(); if (!z) return b(0); if (!w) return b(1); return b(up(H, z.ty).has(w) || z.ty === 'char *' && /^(?:string|znakovi)$/.test(w) && false || { znakovi: 'string', cijeli: 'int', decimalni: 'double', realni: 'double', znak: 'char', 'logički': 'bool' }[w] === z.ty || z.ty === 'string' && w === 'znak *'); }, T);
  if (S.T) nil('__zbmsg', () => S.mk(cur() ? cur().msg : ''), S.T); nil('__zbval', () => { const v = cur().val; return rt.val(v.t, v.v); }, rt.intTypeLiteral); nil('__zbobj', () => cur().obj, rt.voidPointerType);
  nil('__zbrtw', () => { if (!rt.__zx) rt.raiseException('throw; izvan bloka catch: nema iznimke koja bi se ponovno bacila'); throw rt.__zx; }, rt.voidTypeLiteral);
  const thr = z => { let e; try { rt.raiseException('Neuhvaćena iznimka ' + z.ty + (z.msg !== undefined && z.msg !== '' ? ': ' + z.msg : '') + '.'); } catch (x) { e = x; } e.__zx = z; throw e; };
  reg('__zbcpy', (r, _, x) => { const s = cur() ? String(cur().msg === undefined ? '' : cur().msg) : '', b = new TextEncoder().encode(s), A = x.v.target, p = x.v.position; for (let i = 0; i <= b.length && p + i < A.length; i++) A[p + i].v = i < b.length ? (b[i] > 127 ? b[i] - 256 : b[i]) : 0; }, rt.voidTypeLiteral);
  rt.regFunc((r, _, ty, v, ms) => { let t = S.str(ty); const z = { ty: t }; if (rt.isPointerType(v.t)) { const o = v.v.target, q = Array.isArray(o) ? o[v.v.position] : o; if (q && q.t && q.t.type === 'class') { const c = rt.__zbStCopy(q); c.left = true; z.obj = rt.val(rt.normalPointerType(c.t), rt.makeNormalPointerValue(c)); const f = o => { for (const k in o.v.members) { if (k === '_poruka') return S.str(o.v.members[k]); if (/^_(?:public|protected|private)_/.test(k) && o.v.members[k].v && o.v.members[k].v.members) { const y = f(o.v.members[k]); if (y !== undefined) return y; } } }; z.msg = ms ? S.str(ms) : f(c); if (!t) z.ty = c.t.name; thr(z); } if (ms && q) { z.val = rt.clone(q); z.msg = String(S.show(q)); thr(z); } }
    if (S.isT(v)) { z.msg = S.str(v); z.ty = t || (rt.isArrayType(v) && !PSR ? 'char *' : 'string'); } else { z.val = rt.clone(v); z.ty = t || rt.makeTypeString(v.t); z.msg = String(S.show(v)); } thr(z); }, 'global', '__zbthrow', ['?'], rt.voidTypeLiteral);
}
self.ZIzn = { run, set, load, has, scan, param, mask, clo, split, edit, STD, PS, PSB, up, CLS, pyMask, fail };
})();
