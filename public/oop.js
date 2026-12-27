// EduCodeBoard: operatori, prijatelji, više metoda istog imena, nasljeđivanje i virtualne metode.
// down: program se svodi na klase kakve poznaje klase.js (objekt osnovne klase je atribut _public_Lik, operator je metoda operator_plus);
// up: isti zapis vraća se u uobičajeni oblik.
(function () {
'use strict';
const OPN = { '+': 'plus', '-': 'minus', '*': 'times', '/': 'div', '%': 'mod', '==': 'eq', '!=': 'ne', '<': 'lt', '>': 'gt', '<=': 'le', '>=': 'ge', '=': 'assign', '+=': 'add_assign', '-=': 'sub_assign', '*=': 'mul_assign', '/=': 'div_assign', '%=': 'mod_assign', '[]': 'index', '!': 'not', '<<': 'out', '>>': 'in' };
const NOP = Object.fromEntries(Object.entries(OPN).map(([a, b]) => [b, a])); Object.assign(NOP, { negative: '-', inc: '++', dec: '--', inc_post: '++', dec_post: '--' });
const UW = '\\p{L}\\p{N}_', NI = '(?<![' + UW + '])', NE = '(?![' + UW + '])', esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cut = (code, E) => { E = E.map((e, k) => [...e, k]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[3] - a[3]); for (const [a, b, s] of E) code = code.slice(0, a) + s + code.slice(b); return code; };
const clo = (T, i) => { const o = T[i].s, c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let j = i; j < T.length; j++) { if (T[j].s === o) d++; else if (T[j].s === c && !--d) return j; } return T.length - 1; };
// mjesto u novom tekstu → mjesto u starom
const back = E => { const L = E.map((e, k) => [...e, k]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[3] - b[3]); return p => { let d = 0; for (const [a, b, s] of L) { const na = a + d; if (p < na) break; if (p < na + s.length) return Math.min(a + (p - na < b - a ? p - na : 0), b); d += s.length - (b - a); } return p - d; }; };

/* ---------- izrazi ---------- */
const PRC = { ',': 0, '=': 1, '+=': 1, '-=': 1, '*=': 1, '/=': 1, '%=': 1, '<<=': 1, '>>=': 1, '&=': 1, '|=': 1, '^=': 1, '?': 2, '||': 3, 'ILI': 3, '&&': 4, 'I': 4, '|': 5, '^': 6, '&': 7, '==': 8, '!=': 8, '<': 9, '>': 9, '<=': 9, '>=': 9, '<<': 10, '>>': 10, '+': 11, '-': 11, '*': 12, '/': 12, '%': 12, 'DIV': 12, 'MOD': 12 };
function grammar(T, PS) {
  const S = j => (T[j] ? T[j].s : ''), id = j => !!T[j] && T[j].k === 'id';
  const KWS = PS ? /^(?:ako|onda|ina[čc]e|dok|za|do|[čc]initi|[čc]ini|korakom|vrati|ispis|izlaz|ulaz|obri[šs]i|po[čc]etak|kraj|je|funkcija|potprogram|prekini|nastavi|I|ILI|DIV|MOD)$/ : /^(?:if|else|for|while|do|switch|case|default|return|delete|break|continue|using|namespace|const|static|struct|class|template|goto|try|catch|throw)$/;
  const bop = j => { const s = S(j); if (!T[j]) return null; if (T[j].k === 'id') { if (!PS) return null; const u = s.toUpperCase(); return /^(ILI|DIV|MOD)$/.test(u) || s === 'I' ? u : null; } return s in PRC && s !== ',' ? s : null; };
  const list = (o, z) => { const A = []; let j = o + 1; while (j < z) { const n = ex(j, 1); if (!n) return null; A.push(n); j = n.b + 1; if (S(j) === ',') { j++; continue; } if (j < z) return null; } return A; };
  const N = (k, a, b, o) => ({ k, a, b, ...o });
  function prim(i) {
    const t = T[i], s = S(i); if (!t) return null;
    if (t.k === 'str' || t.k === 'num') { let b = i; while (t.k === 'str' && T[b + 1] && T[b + 1].k === 'str') b++; return N('lit', i, b); }
    if (s === '(') { const z = clo(T, i);
      let q = i + 1; while (/^(const|konstanta)$/.test(S(q))) q++; if (id(q)) { let y = q, n = S(q); while (id(y + 1)) { y++; n += ' ' + S(y); } let p = 0; while (S(y + 1) === '*') { y++; p++; } if (y + 1 === z && T[z + 1] && (p ? T[z + 1].k !== 'op' || /^[(&*]$/.test(S(z + 1)) : /^(int|double|float|char|long|short|bool|unsigned)( |$)/.test(n) && (T[z + 1].k !== 'op' || /^[(&*-]$/.test(S(z + 1))))) { const x = un(z + 1); if (x) return N('cast', i, x.b, { ty: n, p, x }); } }
      const x = ex(i + 1, 1); if (!x || x.b + 1 !== z) return null; return N('paren', i, z, { x }); }
    if (s === '{') { const z = clo(T, i), A = list(i, z); return A && N('init', i, z, { A }); }
    if (!id(i) || KWS.test(s)) return null;
    if (/^(new|novi)$/i.test(s) && id(i + 1)) { let b = i + 1, st = 0; while (S(b + 1) === '*') { b++; st++; } if (S(b + 1) === '<') return null; if (S(b + 1) === '[') { const z = clo(T, b + 1), x = ex(b + 2, 1); let e = z; if (S(z + 1) === '{') e = clo(T, z + 1); return N('new', i, e, { c: S(i + 1), st, arr: x }); } if (/^[({]$/.test(S(b + 1))) { const z = clo(T, b + 1), A = list(b + 1, z); return A && N('new', i, z, { c: S(i + 1), st, A, o: b + 1 }); } return N('new', i, b, { c: S(i + 1), st, A: [], o: -1 }); }
    if (/^(static_cast|dynamic_cast|const_cast|reinterpret_cast)$/.test(s) && S(i + 1) === '<') { let g = i + 2; while (T[g] && S(g) !== '>') g++; if (S(g + 1) !== '(') return null; const z = clo(T, g + 1), x = ex(g + 2, 1); if (!x || x.b + 1 !== z) return null; let q = i + 2; while (S(q) === 'const') q++; let p = 0; for (let y = q; y < g; y++) if (S(y) === '*') p++; return N('cast', i, z, { ty: S(q), p, x, cw: s }); }
    if (S(i + 1) === '::' && id(i + 2)) return N('qual', i, i + 2, { c: s, n: S(i + 2), ni: i + 2 });
    if (S(i + 1) === '<') { let g = i + 2, ok = true; for (; T[g] && S(g) !== '>'; g++) if (!(id(g) || /^[*&,]$|^::$/.test(S(g)))) { ok = false; break; } if (ok && S(g + 1) === '(' && /^(vector|vektor|max|min|pair|make_pair|swap)$/.test(s)) { const z = clo(T, g + 1), A = list(g + 1, z); return A && N('tmpl', i, z, { A }); } }
    return N('id', i, i, { n: s });
  }
  function post(n) {
    for (;;) { const j = n.b + 1, s = S(j);
      if (s === '(' ) { const z = clo(T, j), A = list(j, z); if (!A) return null; n = N('call', n.a, z, { f: n, A, o: j }); }
      else if (s === '[') { const z = clo(T, j), x = ex(j + 1, 1); if (!x || x.b + 1 !== z) return null; n = N('idx', n.a, z, { x: n, i: x }); }
      else if (s === '.' || s === '->') { if (id(j + 1) && S(j + 2) === '::' && id(j + 3)) n = N('mem', n.a, j + 3, { x: n, op: s, n: S(j + 3), ni: j + 3, q: S(j + 1) }); else if (id(j + 1)) n = N('mem', n.a, j + 1, { x: n, op: s, n: S(j + 1), ni: j + 1 }); else return null; }
      else if (s === '++' || s === '--') n = N('post', n.a, j, { x: n, op: s });
      else return n; }
  }
  function un(i) { const s = S(i); if (/^(!|-|\+|\*|&|~|\+\+|--)$/.test(s) || PS && /^ne$/i.test(s) && T[i].k === 'id') { const x = un(i + 1); return x && N('un', i, x.b, { op: /^ne$/i.test(s) ? '!' : s, x }); } const p = prim(i); return p && (p.k === 'cast' ? p : post(p)); }
  function ex(i, m) {
    let l = un(i); if (!l) return null;
    for (;;) { const o = bop(l.b + 1); if (!o || PRC[o] < m) return l; const p = PRC[o], j = l.b + 1;
      if (o === '?') { const x = ex(j + 1, 1); if (!x || S(x.b + 1) !== ':') return null; const y = ex(x.b + 2, 1); if (!y) return null; l = N('cond', l.a, y.b, { c: l, x, y }); continue; }
      const r = ex(j + 1, p === 1 ? 1 : p + 1); if (!r) return null; l = N('bin', l.a, r.b, { op: o, l, r, oi: j }); }
  }
  return { ex, un, S, id, KWS };
}

/* ---------- svođenje ---------- */
// mode: run (izvođenje, retci ostaju), c, cpp, pseudo (odredište prijevoda)
function down(code, lang, mode, K) {
  const PS = lang === 'pseudo', P = K.parse(code, lang), C0 = P.C, run = mode === 'run', VT = run || mode === 'c', bad = [], warn = []; if (!C0.size) return null;
  const T0 = P.T, say0 = (i, e, msg) => bad.push({ i, e, msg }), E1 = [], tk = K.tkey, all = c => [...c.cts, ...(c.dtor ? [c.dtor] : []), ...c.M];
  const KC = t => C0.get(String(t || '').replace(new RegExp(NI + '(?:const|konstanta)' + NE, 'gu'), '').replace(/[&\s]/g, ''));
  const wPub = (c, t) => (PS ? 'javna ' + t : (c.kw === 'struct' ? '' : 'public: ') + t), J = PS ? ' ' : ' ';
  // naslijeđene klase
  for (const c of C0.values()) if (c.base) { const b = C0.get(c.base.n); if (!b || b === c) { say0(c.base.i, c.base.e, b ? 'Klasa ne može naslijediti samu sebe.' : 'Klasa ' + c.base.n + ' ne postoji.'); c.base = null; } else if (b.a > c.a) { say0(c.base.i, c.base.e, 'Klasa ' + b.n + ' mora biti napisana prije klase ' + c.n + '.'); c.base = null; } else c.up = b; }
  const chain = c => { const L = []; for (let x = c; x; x = x.up) L.push(x); return L; }, derives = (d, b) => d !== b && chain(d).includes(b), subs = c => [...C0.values()].filter(x => chain(x).includes(c));
  const sg = m => m.P.map(tk).join(','), info = { ren: {}, refs: new Set(), fr: {}, base: {}, vt: {}, cls: {} };
  // nazivi: operatori i više metoda istog imena
  const opName = (op, np) => (op === '-' && np === 0 ? 'negative' : /^(\+\+|--)$/.test(op) ? (op === '++' ? 'inc' : 'dec') + (np ? '_post' : '') : OPN[op]);
  const isRef = m => /&\s*$/.test(String(m.ret).replace(/^(?:funkcija|potprogram)\s*/i, ''));
  for (const c of C0.values()) {
    c.nn = new Map(); const G = new Map(); for (const m of c.M) { m.bn = m.op ? 'operator_' + opName(m.op, m.P.length) : m.n; if (m.op && !opName(m.op, m.P.length)) { say0(m.nm.i, m.nm.e, 'Operator ' + m.op + ' zasad nije podržan.'); m.bn = 'operator_x'; } G.set(m.bn, [...(G.get(m.bn) || []), m]); }
    for (const [n, L] of G) for (const m of L) { let s = n; if (L.length > 1) { const same = L.filter(o => sg(o) === sg(m)); const k = same.length === L.length ? '' : m.P.map(tk).join('_'); s = n + (k ? '_' + k : '') + (same.length > 1 && m.cst ? '_const' : ''); } m.nn = s; m.disp = m.n; c.nn.set(s, m); }
    // zadana dodjela kad je atribut ili osnovna klasa ima svoju
  }
  for (const c of C0.values()) c.leak = !!(c.dtor && c.dtor.bo !== undefined && c.F.some(f => f.p) && /(?<![\p{L}\p{N}_])(?:delete|obri[šs]i)(?![\p{L}\p{N}_])/iu.test(code.slice(c.dtor.bo, c.dtor.bz)));
  const asg = c => c.M.some(m => m.op === '='), needAs = new Set(); for (const c of C0.values()) if (!asg(c) && !c.noas && (c.up && (asg(c.up) || needAs.has(c.up)) || c.F.some(f => !f.p && KC(f.ty) && (asg(KC(f.ty)) || needAs.has(KC(f.ty)))))) needAs.add(c);
  // virtualne metode
  for (const c of C0.values()) { c.virt = new Map(); for (const x of chain(c).reverse()) for (const m of x.M) { const k = m.n + '|' + sg(m) + (m.cst ? '|c' : ''); if (c.virt.has(k)) { const o = c.virt.get(k); if (x === c) { m.vir = true; m.root = o.root; } c.virt.set(k, { ...o, m, c: x }); } else if (m.vt) { if (x === c) { m.vir = true; m.root = { c: x, m }; } c.virt.set(k, { root: m.root || { c: x, m }, m, c: x }); } }
    for (const m of c.M) if (m.ov && !(m.vir && m.root.c !== c)) say0(m.nm.i, m.nm.e, 'Metoda ' + m.n + ' označena je s ' + (PS ? 'nadjačana' : 'override') + ', a osnovna klasa nema virtualnu metodu ' + m.n + ' s istim parametrima.');
    for (const m of c.M) { const v = !m.vir && !m.ov && c.virt.get(m.n + '|' + sg(m) + (m.cst ? '' : '|c')); if (v && v.c !== c) warn.push({ i: m.nm.i, e: m.nm.e, msg: 'Metoda ' + m.n + ' ne nadjačava virtualnu metodu klase ' + v.root.c.n + ' jer se razlikuje u ' + (PS ? 'konstantna' : 'const') + '.' }); }
    for (const m of c.M) if (m.op === '=' && m.bo !== undefined && isRef(m) && !/(?<![\p{L}\p{N}_])(?:return|vrati)(?![\p{L}\p{N}_])/iu.test(code.slice(m.bo, m.bz))) say0(m.nm.i, m.nm.e, 'operator= treba vratiti ' + (PS ? '*ovaj.' : '*this.'));
    c.vdt = chain(c).some(x => x.dtor && x.dtor.vt); c.isV = c.virt.size > 0 || c.vdt; c.abs = [...c.virt.values()].filter(v => v.m.pv); }
  for (const c of C0.values()) c.vroot = c.isV ? chain(c).filter(x => x.isV).pop() : null;
  const V0 = [...C0.values()].filter(c => c.isV), vid = c => V0.indexOf(c) + 1, vset = c => (run ? String(vid(c)) : 'zbvt_' + c.n + '()');
  for (const c of C0.values()) { info.base[c.n] = c.base ? { n: c.base.n, acc: c.base.acc } : null; for (const m of c.M) if (m.nn !== m.n) info.ren[c.n + '.' + m.nn] = m.n; }
  // zaglavlja klasa
  const last = [...C0.values()].reduce((a, c) => (c.end > a.end ? c : a)), tail = [], sepR = run ? (PS ? '\n\u0002' : ' ') : '\n';
  const retT = m => String(m.ret).replace(/^(?:funkcija|potprogram)\s*/i, '').trim(), zero = (t) => { t = t.trim(); return /^(void|)$/.test(t) ? '' : /\*$/.test(t) ? 'NULL' : /^(string|znakovi|std::string)$/.test(t) ? '""' : KC(t) ? null : '0'; };
  for (const c of C0.values()) {
    const ins = [], b0 = c.b + 1; if (c.base) { E1.push([c.base.a, c.base.z, code.slice(c.base.a, c.base.z).replace(/[^\n]/g, '')]); ins.push(wPub(c, '').replace(/javna $/, 'javni ') + c.base.n + ' _public_' + c.base.n + ';'); }
    const isCt = c.cts.length > 0;
    if (VT && c.vroot === c) ins.push(wPub(c, '').replace(/javna $/, 'javni ') + (PS ? 'cijeli' : 'int') + ' _vptr;');
    if (VT && c.isV && !isCt) ins.push(wPub(c, '').replace(/javna $/, 'javni ') + (PS ? 'konstruktor' : c.n) + '()' + (PS ? sepR : ' ') + '{' + (PS ? sepR : ' ') + '_vptr = ' + vset(c) + ';' + (PS ? sepR : ' ') + '}');
    if (needAs.has(c)) { const sl = PS ? sepR : ' '; ins.push(wPub(c, PS ? 'funkcija ' : '') + c.n + ' *operator_assign(' + (PS ? 'konstanta ' : 'const ') + c.n + ' &_o)' + sl + '{' + sl + (c.base ? '_public_' + c.base.n + ' = _o._public_' + c.base.n + ';' + sl : '') + c.F.map(f => (f.dm ? (PS ? 'za _i = 0 do ' + (/^\d+$/.test(f.ds.slice(1, -1)) ? +f.ds.slice(1, -1) - 1 : f.ds.slice(1, -1) + ' - 1') + ' činiti' + sl + '{' + sl : 'for (int _i = 0; _i < ' + f.ds.slice(1, -1) + '; _i++) { ') + f.n + '[_i] = _o.' + f.n + '[_i];' + sl + '}' : f.n + ' = _o.' + f.n + ';')).join(sl) + sl + (PS ? 'vrati *ovaj' : 'return *this') + ';' + sl + '}'); info.impAs = [...(info.impAs || []), c.n]; info.refs.add(c.n + '.operator_assign'); }
    if (VT) for (const v of c.virt.values()) if (v.root.c === c) { const m = v.root.m, rt = retT(m); ins.push(wPub(c, (PS ? (m.cst ? 'konstantna ' : '') + 'funkcija ' : '') + (rt ? rt + ' ' : '') + 'virtual_' + m.nn + '(' + m.P.map((p, x) => p.ty + ' ' + (p.n || 'a' + x) + '[]'.repeat(p.dm)).join(', ') + ')' + (m.cst && !PS ? ' const' : '') + ';')); stub(c, m, rt); }
    if (VT && c.vroot === c && c.vdt) { ins.push(wPub(c, (PS ? 'funkcija ' : 'void ') + 'virtual_destructor();')); const D = subs(c); tail.push((PS ? 'funkcija ' : 'void ') + c.n + '::virtual_destructor()' + sepR + '{' + sepR + (run ? D.filter(x => x !== c).map(x => (PS ? 'ako je _vptr == ' + vid(x) + ' onda' + sepR + '{' + sepR : 'if (_vptr == ' + vid(x) + ') { ') + 'zbdt_' + x.n + '((' + x.n + ' *)' + (PS ? 'ovaj' : 'this') + ');' + sepR + (PS ? 'vrati;' : 'return;') + sepR + '}' + sepR).join('') + 'zbdt_' + c.n + '(' + (PS ? 'ovaj' : 'this') + ');' + sepR : '') + '}'); }
    const lab = !PS && c.kw !== 'struct'; if (ins.length) E1.push([b0, b0, (run ? sepR : '\n') + ins.join(run ? sepR : '\n') + (lab ? ' private:' : '') + (run ? '' : '\n')]);
    // članovi
    for (const m of all(c)) {
      const spec = (a, b) => { const t = code.slice(a, b); return PS ? t.replace(/(?<![\p{L}\p{N}_])(?:virtualn[iao]|apstraktn[iao]|nadja[čc]an[iao])\s+/giu, w => w.replace(/[^\n]/g, '')) : t.replace(/\bvirtual\s+/g, w => w.replace(/[^\n]/g, '')); };
      const h1 = m.out ? m.a : m.a, he = m.ct || m.dt ? null : m;
      if (m.pv && VT) { const part = c.parts.find(x => x.m === m); E1.push([part.a, part.e, code.slice(part.a, part.e).replace(/[^\n]/g, '')]); continue; }
      const vx0 = m.vx; if (m.pv) { const part = c.parts.find(x => x.m === m), rt = retT(m), z = zero(rt), Q = PS ? 'vrati ' : 'return '; m.vx = 0; E1.push([vx0, part.e, (m.cst && !PS ? ' const' : '') + '\n    {\n' + (z === null ? '        ' + rt + ' _t;\n        ' + Q + '_t;\n' : z ? '        ' + Q + z + ';\n' : '') + '    }']); }
      const pt = c.parts.find(x => x.m === m), dcl = pt && m.dn ? m.dn : null;
      // deklaracija u klasi
      const hd = (a, nm, vx, sx) => { let t = spec(a, nm.i); if (isRef(m)) t = t.replace(/&\s*$/, '*'); if (t !== code.slice(a, nm.i)) E1.push([a, nm.i, t]); if (!m.ct && !m.dt && m.nn !== nm.s) E1.push([nm.i, nm.e, m.nn]); if (!PS && vx) { const z = code.slice(vx).match(/^(\s*const)?((?:\s*(?:override|final|noexcept))+)/); if (z) E1.push([vx + (z[1] || '').length, vx + z[0].length, z[2].replace(/[^\n]/g, '')]); } };
      hd(m.a, m.dn || m.nm, m.vx); if (m.out) hd(m.oh === undefined ? m.out.a : m.oh, m.nm, 0);
      if (isRef(m)) info.refs.add(c.n + '.' + m.nn); if (/_post$/.test(m.nn) && m.P.length && !m.P[0].ty) for (const e of m.dn && m.out ? [m.P[0].e, m.pd] : [m.P[0].e]) if (e) E1.push([e, e, ' _n0']);
      if (VT && c.isV && m.ct && m.bo !== undefined && !(m.il || []).some(x => x.n === c.n)) E1.push([m.bo + 1, m.bo + 1, ' _vptr = ' + vset(c) + ';']);
      if (VT && c.isV && m.dt && m.bo !== undefined && c.vdt && [...c.virt.values()].some(v => new RegExp(NI + esc(v.m.n) + '\\s*\\(', 'u').test(code.slice(m.bo, m.bz)))) E1.push([m.bo + 1, m.bo + 1, ' _vptr = ' + vset(c) + ';']);
    }
    // = delete uz dodjelu, prijatelji
    for (const m of c.fr || []) { const f = { n: m.n, op: m.op, P: m.P, ret: m.ret, c, m }; if (m.bo === undefined) { E1.push([m.a, m.e, code.slice(m.a, m.e).replace(/[^\n]/g, '')]); (c.frn = c.frn || []).push(m.n + '|' + sg(m)); (info.fr[c.n] = info.fr[c.n] || []).push({ n: m.n, op: m.op, P: m.P.map(tk), txt: code.slice(m.a, m.e) }); }
      else { (c.frn = c.frn || []).push(m.n + '|' + sg(m)); (info.fr[c.n] = info.fr[c.n] || []).push({ n: m.n, op: m.op, P: m.P.map(tk), inn: true });
        const a0 = m.a + (code.slice(m.a, m.e).match(PS ? /^(?:(?:javn|privatn|za[šs]ti[ćc]en|prijateljsk)\p{L}+\s+)+/iu : /^friend\s+/) || [''])[0].length;
        if (run) { c.frin = c.frin || []; E1.push([m.a, a0, 'static ']); if (PS) E1[E1.length - 1][2] = 'javna statička '; m.stat = true; } else { const g = code.slice(m.a, m.e); E1.push([m.a, m.e, '']); (c.late = c.late || []).push([a0, m.e]); } } }
  }
  function stub(c, m, rt) {
    const D = subs(c).filter(x => x !== c || !m.pv), PR = m.P.map((p, x) => p.ty + ' ' + (p.n || 'a' + x) + '[]'.repeat(p.dm)).join(', '), AR = m.P.map((p, x) => p.n || 'a' + x).join(', '), z = zero(rt), Q = PS ? 'vrati ' : 'return ', vo = !PS && rt === 'void' || PS && !rt;
    const fin = x => { const v = x.virt.get(m.n + '|' + sg(m) + (m.cst ? '|c' : '')); return v && !v.m.pv ? v.c : null; };
    let B = ''; if (run) { for (const x of D) { const o = fin(x); if (!o || x === c) continue; const call = '((' + x.n + ' *)' + (PS ? 'ovaj' : 'this') + ')->' + o.n + '::' + m.n + '(' + AR + ')'; B += (PS ? 'ako je _vptr == ' + vid(x) + ' onda' + sepR + '{' + sepR : 'if (_vptr == ' + vid(x) + ') { ') + (vo && !PS ? call + '; return;' : Q + call + ';') + sepR + '}' + sepR; }
      const o = !m.pv && fin(c); if (o) B += (vo && !PS ? '' : Q) + o.n + '::' + m.n + '(' + AR + ');' + sepR; else if (!vo && z !== null) B += Q + z + ';' + sepR; } else if (z !== null && z !== '') B = Q + z + ';' + sepR; else if (z === null) B = rt + ' _t;' + sepR + Q + '_t;' + sepR;
    tail.push((PS ? 'funkcija ' : '') + (rt ? rt + ' ' : '') + c.n + '::virtual_' + m.nn + '(' + PR + ')' + (m.cst && !PS ? ' const' : '') + sepR + '{' + sepR + B + '}');
  }
  // slobodni operatori i prijatelji izvan klase
  const FO = [], S0 = j => (T0[j] ? T0[j].s : ''); { let d = 0; for (let j = 0; j < T0.length; j++) { const s = S0(j); if (!d && s === 'operator' && S0(j - 1) !== '::' && ![...C0.values()].some(c => T0[j].i > c.a && T0[j].i < c.end)) { let q = j + 1; while (T0[q] && S0(q) !== '(') q++; const z = clo(T0, q), op = code.slice(T0[j].e, T0[q].i).replace(/\s+/g, ''); let h = j; while (h > 0 && !/^[;}]$/.test(S0(h - 1)) && !/\n\s*#[^\n]*\n\s*$/.test(code.slice(T0[h - 1].e, T0[h].i))) h--; FO.push(free(op, T0[h].i, T0[j].i, T0[q].i, T0[z].e, S0(z + 1) === '{' ? [T0[z + 1].i, T0[clo(T0, z + 1)].e] : null, K.params(T0, code, q + 1, z), code.slice(T0[h].i, T0[j].i).trim())); j = z; continue; } if (s === '{') d++; else if (s === '}') d--; } }
  for (const c of C0.values()) for (const m of c.fr || []) if (m.op && m.bo !== undefined) { const f = free(m.op, m.a, m.nm.i, m.po, m.pz, [m.bo, m.bz], m.P, m.ret, c); f.in = c; FO.push(f); }
  function free(op, a, i, po, pz, bd, PP, ret, c1) {
    ret = ret.replace(/^(?:funkcija|potprogram)\s*/i, '').replace(/^friend\s+/, ''); const io = op === '<<' && (PP.length === 2 || PS && PP.length === 1) || op === '>>' && (PP.length === 2 || PS && PP.length === 1), PC = PP.find(p => KC(p.ty)), c = PC && KC(PC.ty); if (!c) { say0(i, po, 'Operator ' + op + ' mora imati barem jedan parametar tipa klase.'); return { P: PP, op }; }
    const n1 = opName(op, io ? 1 : PP.length - 1), dup = FO.filter(f => f.c === c && f.n1 === n1).length || !io && c.M.some(m => m.bn === 'operator_' + n1) || !io && !KC(PP[0].ty); let nn = '_' + c.n + '_operator_' + n1 + (dup ? '_' + PP.map(tk).join('_') : '');
    if (c1 && run) nn = 'operator_' + n1 + (dup ? '_' + PP.map(tk).join('_') : '');
    const f = { key: PP.map(tk).join(','), op, c, n1, nn, P: PP, io, bd, ret, rf: !io && /&\s*$/.test(ret), po, pz };
    if (io) { const st = PP.length === 2 ? PP[0].n : null, p = PP[PP.length - 1]; f.P = [p]; f.os = st; const pre = code.slice(a, i); E1.push([i, pz, nn + '(' + p.ty + p.n + ')' + code.slice(i, pz).replace(/[^\n]/g, '')]); if (st) { const k = pre.search(/(?:std\s*::\s*)?[io]stream\s*&/); if (k >= 0) E1.push([a + k, a + k + pre.slice(k).match(/^(?:std\s*::\s*)?[io]stream\s*&\s*/)[0].length, 'void ']); if (bd) for (const t of T0) if (t.k === 'id' && t.i > bd[0] && t.e < bd[1] && t.s === st) { const k = T0.indexOf(t); if (S0(k - 1) === 'return' && S0(k + 1) === ';') { let last = S0(k + 2) === '}' && T0[k + 2].e === bd[1]; E1.push([T0[k - 1].i, T0[k + 1].e, last ? '' : 'return;']); } else if (S0(k - 1) === 'return') { E1.push([T0[k - 1].i, t.e, op === '<<' ? 'cout' : 'cin']); } else E1.push([t.i, t.e, op === '<<' ? 'cout' : 'cin']); } } }
    else { const pre = code.slice(a, i); if (/&\s*$/.test(pre)) E1.push([a + pre.search(/&\s*$/), i, '*']); E1.push([i, po, nn]); if (f.rf) info.refs.add(nn); }
    if (c1 && run) { f.call = c1.n + '::' + nn; f.nn = nn; }
    info.ren[f.call ? c1.n + '.' + nn : nn] = 'operator' + op; return f;
  }
  // obične funkcije s rezultatom referencom
  { let d = 0; for (let j = 0; j < T0.length; j++) { const s = S0(j); if (!d && s === '&' && T0[j + 1] && T0[j + 1].k === 'id' && S0(j + 1) !== 'operator' && S0(j + 2) === '(' && S0(clo(T0, j + 2) + 1) === '{' && ![...C0.values()].some(c => T0[j].i > c.a && T0[j].i < c.end)) { E1.push([T0[j].i, T0[j].e, '*']); info.refs.add(S0(j + 1)); } if (s === '{') d++; else if (s === '}') d--; } }
  if (tail.length || [...C0.values()].some(c => c.late)) { for (const c of C0.values()) if (c.late) { E1.push([c.end, c.end, '\n\n' + c.late.map(([a, b]) => { const L = E1.filter(e => e[0] >= a && e[1] <= b && !(e[2] === '' && e[0] <= a && e[1] >= b)); return cut(code.slice(a, b), L.map(e => [e[0] - a, e[1] - a, e[2]])).replace(/\n {4}/g, '\n'); }).join('\n\n')]); }
    if (tail.length) { let e = last.end; for (const c of C0.values()) for (const m of all(c)) if (m.out) e = Math.max(e, m.out.e); for (const f of FO) if (f.bd) e = Math.max(e, f.bd[1]); E1.push([e, e, (run ? (PS ? '\n\u0002' : ' ') : '\n\n') + tail.join(run ? (PS ? '\n\u0002' : ' ') : '\n\n')]); } }
  // izmjene unutar premještenih prijatelja već su u njihovom tekstu
  const moved = [...C0.values()].flatMap(c => c.late || []); const E1b = E1.filter(e => !moved.some(([a, b]) => e[0] >= a && e[1] <= b));
  if (bad.length) return { code, bad, warn, map: p => p, P, info };
  const code1 = cut(code, E1b), map1 = back(E1b);
  const r = pass2(code1, lang, { ...{ PS, run, mode, C0, info, FO, bad, warn, K, chain, derives, vid, KC, sg, needAs, VT, vset } });
  const map = p => map1(r.map(p)); for (const x of r.bad) { x.i = map1(x.i); x.e = Math.max(x.i + 1, map1(x.e)); } for (const x of r.warn) if (x.p1) { x.i = map1(x.i); x.e = Math.max(x.i + 1, map1(x.e)); }
  return { code: r.code, bad: [...bad, ...r.bad], warn: [...warn, ...r.warn], map, P, info, C0, FO, vid: Object.fromEntries(V0.map(c => [vid(c), c.n])) };
}

/* ---------- izrazi: tipovi, operatori, pretvorbe ---------- */
function pass2(code, lang, X) {
  const { PS, run, C0, info, FO, K, chain, derives, VT } = X, V = K.env(code, lang); if (!V) return { code, map: p => p, bad: [], warn: [] };
  const { T, own, ty, dty, FR, FP, C, at, cls } = V, G = grammar(T, PS), { S, id, KWS } = G, E = [], bad = [], warn = [], say = (j, msg) => bad.push({ i: T[j].i, e: T[j].e, msg });
  const src = n => code.slice(T[n.a].i, T[n.b].e), raw = n => (n.o === undefined || n.o === null ? src(n) : n.o), I = (n, p = 0, a = 0) => ({ n, p, a });
  const val = n => (n.ref ? '*' + (/^(call|id|mem|idx)$/.test(n.k) || n.pfx ? raw(n) : '(' + raw(n) + ')') : raw(n));
  const rb = (n, kids) => { kids = kids.filter(([c, t]) => t !== src(c)); if (!kids.length) return null; const a = T[n.a].i; return cut(code.slice(a, T[n.b].e), kids.map(([c, t]) => [T[c.a].i - a, T[c.b].e - a, t])); };
  const cn = t => (t && !t.p && !t.a && C.has(t.n) ? t.n : null), cp = t => (t && (t.p === 1 && !t.a || t.a === 1 && !t.p) && C.has(t.n) ? t.n : null), up = (c, b) => { const L = []; for (let x = C0.get(c); x && x.n !== b; x = x.up) L.push('_public_' + x.up.n); return L.join('.'); }, der = (d, b) => d && b && d !== b && derives(C0.get(d), C0.get(b));
  let W = null, st = null, F = null; // metoda, naredba, funkcija
  const mCls = () => W && C0.get(W.c.n), THIS = PS ? 'ovaj' : 'this';
  const friendOf = c => (F && F.fo && (C0.get(c).frn || []).some(k => k === F.fo) || W && ((C0.get(c).frc || []).includes(W.c.n) || W.c.n === c || W.fr === c));
  const see = (j, o, m, viaThis) => { if (m.acc === 'public' || friendOf(o.n)) return; const me = mCls(); if (m.acc === 'protected' && me && chain(me).includes(o)) return; const what = m.acc === 'private' ? 'privatni' : 'zaštićeni', nm = m.disp || m.n; say(j, me && chain(me).includes(o) && me !== o ? nm + ' je privatni član klase ' + o.n + ': klasa ' + me.n + ' ne može mu pristupiti.' : nm + ' je ' + what + ' član klase ' + o.n + '.'); };
  // pretraživanje člana kroz osnovne klase
  const field = (c, n) => { for (const x of chain(C0.get(c))) { const f = [...x.F, ...x.SF].find(f => f.n === n); if (f) return { o: x, f }; if (x.M.some(m => m.n === n)) return null; } if (n === '_vptr') { const r = C0.get(c).vroot; return r && { o: r, f: { n, ty: PS ? 'cijeli' : 'int', p: 0, dm: 0, acc: 'public' } }; } if (/^_public_/.test(n)) for (const x of chain(C0.get(c))) if (x.up && n === '_public_' + x.up.n) return { o: x, f: { n, ty: x.up.n, p: 0, dm: 0, acc: 'public' } }; return null; };
  const meths = (c, n) => { for (const x of chain(C0.get(c))) { const L = x.M.filter(m => m.n === n); if (X.needAs.has(x) && n === 'operator=') return { o: x, L: [{ n, op: '=', nn: 'operator_assign', acc: 'public', P: [{ ty: (PS ? 'konstanta ' : 'const ') + x.n + ' &', n: '_o' }], ret: x.n + ' &', c: x, imp: true }] }; if (L.length) return { o: x, L }; if (x.F.some(f => f.n === n)) return null; } return null; };
  const ptT = p => ty(p.ty, 0, p.dm), isRf = p => /&\s*$/.test(p.ty), canCtor = (c, t) => t && !C.has(t.n) && C.get(c) && C.get(c).cts.some(m => !m.cp && m.P.length >= 1 && m.P.filter(p => p.def === undefined).length <= 1 && V.fit(V.kind(t), m.P[0]) !== Infinity);
  const score = (n, p) => { const q = ptT(p), t = n.t; if (!t) return 1; if (cn(q)) { if (cn(t)) return cn(t) === cn(q) ? (/^(const|konstanta)/.test(p.ty.trim()) ? .1 : 0) : der(cn(t), cn(q)) ? 1 : Infinity; return canCtor(cn(q), t) ? 5 : Infinity; } if (cp(q) && cp(t)) return cp(t) === cp(q) ? 0 : der(cp(t), cp(q)) ? 1 : Infinity; const k = V.kind(t); if (n.lit === 'str' && k) { if (PS && n.k === 'lit' && /^"(?:\\.|[^"\\])"/.test(code.slice(T[n.a].i, T[n.a].i + 4)) && /(?<![\p{L}\p{N}_])znak(?![\p{L}\p{N}_])/u.test(p.ty) && !p.dm) return .5; return V.fit({ k: 'str' }, p); } return V.fit(k, p); };
  const choose = (L, A, cobj) => { const R = L.filter(m => A.length <= m.P.length && A.length >= m.P.filter(p => p.def === undefined).length).map(m => [A.reduce((s, a, i) => s + score(a, m.P[i]), 0) + (cobj === undefined || !!m.cst === !!cobj ? 0 : cobj ? 1000 : .01), m]).sort((a, b) => a[0] - b[0]); return R; };
  const tn = t => (t && t.n ? t.n + '*'.repeat(t.p) + '[]'.repeat(t.a) : 'vrijednost');
  const simple = n => /^(id|mem|idx|call|paren)$/.test(n.k) || n.pfx;
  // privremeni objekt: Tocka _temp1 = …; ispred naredbe
  let TN = 0; const hasD = c => chain(C0.get(c)).some(x => x.dtor || x.F.some(f => !f.p && C0.has(f.ty) && hasD(f.ty)));
  const temp = n => { const c = cn(n.t); if (run && !hasD(c)) return n; if (!st || st.no) { say(n.a, 'Objekt klase ' + c + ' bez imena ne može se koristiti ' + (st && st.no || 'na ovom mjestu') + ': najprije ga spremi u varijablu.'); return n; } const v = '_temp' + ++TN; st.tmp.push([v, c, n]); return { k: 'id', a: n.a, b: n.b, o: v, t: I(c), lv: 1, tv: 1 }; };
  // objekt nad kojim se poziva metoda
  const recv = n => { if (n.k === 'un' && n.op === '*' && !n.o) return [simple(n.x) ? raw(n.x) : '(' + raw(n.x) + ')', '->']; if (n.k === 'un' && n.op === '*' && n.inr) return [n.inr, '->']; if (cn(n.t) && !n.ref && !n.lv) n = temp(n); return [simple(n) ? raw(n) : '(' + raw(n) + ')', n.ref || n.t && n.t.p ? '->' : '.']; };
  const isCls = c => C0.has(c);
  // pretvorba vrijednosti u tip q
  const conv = (n, q, rf, j) => {
    if (!q || !n.t) return val(n); const c = cn(q), d = cn(n.t);
    if (n.k === 'init' || n.k === 'cond' && !c) return raw(n);
    if (c) {
      if (d === c) { if (rf && !n.lv && !n.ref) { const t = temp(n); return val(t); } return val(n); }
      if (d && der(d, c)) { if (!rf && C0.get(c).isV) n.slice = c; const u = up(d, c); if (!n.lv && !n.ref && (rf || hasD(d))) n = temp(n); if (n.k === 'un' && n.op === '*') { const r = recv(n); return r[0] + r[1] + u; } return (simple(n) ? raw(n) : '(' + raw(n) + ')') + (n.ref ? '->' : '.') + u; }
      if (!d && canCtor(c, n.t)) { const m = { k: 'call', a: n.a, b: n.b, o: c + '(' + val(n) + ')', t: I(c), ct: 1 }; return rf ? val(temp(m)) : m.o; }
      if (d) { say(n.a, 'Vrijednost klase ' + d + ' nije klase ' + c + (der(c, d) ? ': objekt osnovne klase ne može se pretvoriti u ' + c : '') + '.'); }
      return val(n);
    }
    const P1 = q.p === 1 && !q.a && C.has(q.n) ? q.n : null, D1 = cp(n.t); if (P1 && D1 && P1 !== D1) { if (der(D1, P1)) return pc(n, D1, P1); if (n.k !== 'cast') say(n.a, 'Pokazivač na klasu ' + D1 + ' ne može pokazivati na objekt klase ' + P1 + (der(P1, D1) ? ': potrebna je pretvorba (' + P1 + ' *)' : '') + '.'); }
    return val(n);
  };
  const pc = (n, d, b) => { if (n.k === 'un' && n.op === '&') { const x = n.x; if (x.lv && simple(x)) return '&' + raw(x) + '.' + up(d, b); } return '(' + b + ' *)' + (simple(n) || n.k === 'new' || n.k === 'un' ? raw(n) : '(' + raw(n) + ')'); };
  const args = (A, P) => A.map((a, i) => (P && P[i] ? conv(a, ptT(P[i]), isRf(P[i]), a.a) : val(a)));
  const mark = (n, k) => { n.lit = k; return n; };
  const obj = (f, c) => (f.p || f.dm ? 0 : 1);
  function callM(n, o, L, A, rx, pre, cobj, qual, j) { // rx: [tekst, op] ili null (this)
    const R = choose(L, A, cobj), m = R.length && R[0][0] < Infinity ? R[0][1] : null; if (!m) { const nm = L[0].disp || L[0].n; if (L.length === 1) { const a = L[0], z = a.P.filter(p => p.def === undefined).length; say(j, A.length < z || A.length > a.P.length ? 'Metoda ' + nm + ' prima ' + (z < a.P.length ? z + ' do ' : '') + a.P.length + ' ' + (a.P.length === 1 ? 'argument' : 'argumenata') + ', a poslano je ' + A.length + '.' : 'Metoda ' + nm + ' ne prima argumente tipa ' + A.map(x => tn(x.t)).join(', ') + '.'); } else say(j, 'Klasa ' + o.n + ' nema metodu ' + nm + ' za ' + (A.length ? 'argumente tipa ' + A.map(x => tn(x.t)).join(', ') : 'poziv bez argumenata') + '.'); n.t = null; return n; }
    if (R.length > 1 && R[1][0] === R[0][0] && L.length > 1 && !m.cst === !R[1][1].cst) say(j, 'Poziv odgovara više metoda ' + (m.disp || m.n) + ' klase ' + o.n + '.');
    see(j, o, m); const vir = VT && m.vir && !qual && (rx ? rx[1] === '->' || rx[2] || /^\(\*/.test(rx[0]) : true), ow = vir ? m.root.c : o, nn = vir ? 'virtual_' + m.root.m.nn : m.nn || m.n;
    if (!vir && m.pv && qual) say(j, 'Metoda ' + m.n + ' klase ' + o.n + ' je apstraktna: nema što pozvati.');
    const from = rx ? rx[3] : mCls().n, u = m.st ? '' : up(from, ow.n); let h;
    if (m.st) h = rx || from !== ow.n ? ow.n + '::' : ''; else h = rx ? rx[0] + rx[1] + (u ? u + '.' : '') : u ? u + '.' : '';
    n.o = h + nn + '(' + args(A, m.P).join(', ') + ')'; const rt = PS ? (m.imp ? I(o.n) : V.rty(C.get(o.n), C.get(o.n) && C.get(o.n).M.find(z => z.n === (m.nn || m.n)) || m)) : ty(m.ret); n.k = n.k === 'call' ? 'call' : 'call'; n.t = rt; n.ref = info.refs.has(o.n + '.' + (m.nn || m.n)); if (n.ref) { n.t = I(rt.n, Math.max(0, m.imp ? 0 : cntP(m)), 0); n.lv = 1; } if (!n.o || n.o === src(n)) n.o = null; return n;
  }
  const cntP = m => (String(m.ret).match(/\*/g) || []).length;
  const opM = (n, op, l, r) => { // operator kao metoda ili slobodna funkcija
    const c = cn(l.t), nm = 'operator' + op, M = c && meths(c, nm), A = r ? [r] : [];
    const Fr = FO.filter(f => f.op === op && !f.io && f.P.length === A.length + 1), full = [l, ...A], RF = Fr.map(f => [full.reduce((s, a, i) => s + score(a, f.P[i]), 0), f]).filter(x => x[0] < Infinity).sort((a, b) => a[0] - b[0]);
    const ML = M && M.L.filter(m => m.P.length === A.length), RM = ML && ML.length ? choose(ML, A, isC(l)) : [];
    if (RM.length && RM[0][0] < Infinity && !(RF.length && RF[0][0] < RM[0][0])) { const x = recv(l); return callM({ k: 'call', a: n.a, b: n.b }, M.o, ML, A, [x[0], x[1], x[1] === '->' || refv(l), c], '', isC(l), false, n.oi || n.a); }
    if (RF.length) { const f = RF[0][1], q = { k: 'call', a: n.a, b: n.b, o: (f.call || f.nn) + '(' + args(full, f.P).join(', ') + ')', t: ty(f.ret) }; if (f.rf) { q.ref = true; q.lv = 1; } return q; }
    return null;
  };
  // referenca (parametar tipa klase) može pokazivati na objekt izvedene klase
  const refv = n => n.k === 'id' && !n.tv && (d => !!d && d.ref)(own.get(T[n.a].i)) || !!n.ref || n.k === 'paren' && refv(n.x), isC = n => { if (n.k === 'id' && !n.tv) { const d = own.get(T[n.a].i); return d ? /(?:^|\s)(?:const|konstanta)\s/.test(String(d.ty) + ' ') || !!d.c : n.fld ? !!(W && W.m.cst) : false; } if (n.k === 'un' && n.op === '*' && n.x.k === 'id' && n.x.n === THIS) return !!(W && W.m.cst); if (n.k === 'mem') return isC(n.x); if (n.k === 'paren') return isC(n.x); return false; };
  function t(n) { // tip i novi zapis izraza
    switch (n.k) {
      case 'lit': { const c = code[T[n.a].i]; n.t = c === '"' ? I('string') : c === "'" ? I('char') : /^0x/i.test(S(n.a)) || !/[.eEfF]/.test(S(n.a)) ? I('int') : I('double'); if (c === '"') n.lit = 'str'; return n; }
      case 'id': {
        if (n.n === THIS) { if (W) { n.t = I(W.c.n, 1); } return n; } if (/^(true|false|istina|la[žz])$/i.test(n.n)) { n.t = I('bool'); return n; } if (/^(NULL|nullptr)$/.test(n.n)) { n.t = null; return n; }
        const d = own.get(T[n.a].i); if (d && d.fn) { n.t = dty(d); n.lv = 1; return n; }
        if (W && W.il) { const p = W.m.P.find(p => p.n === n.n); if (p) { n.t = ptT(p); n.lv = 1; return n; } }
        if (W) { const f = field(W.c.n, n.n); if (f) { see(n.a, f.o, f.f); n.t = ty(f.f.ty, f.f.p, f.f.dm); n.lv = 1; n.fld = 1; if (f.o.n !== W.c.n) n.o = f.f.st ? f.o.n + '::' + n.n : up(W.c.n, f.o.n) + '.' + n.n; return n; } }
        if (d) { n.t = dty(d); n.lv = 1; } return n; }
      case 'qual': { if (n.c === 'std') return n; if (!C0.has(n.c)) return n; const f = field(n.c, n.n); if (f) { see(n.ni, f.o, f.f); n.t = ty(f.f.ty, f.f.p, f.f.dm); n.lv = 1; if (f.f.st) { if (f.o.n !== n.c) n.o = f.o.n + '::' + n.n; } else if (W && chain(mCls()).includes(f.o)) { const u = up(W.c.n, f.o.n); n.o = u ? u + '.' + n.n : (PS ? 'ovaj' : 'this') + '->' + n.n; } } return n; }
      case 'paren': { t(n.x); n.t = n.x.t; n.lv = n.x.lv; n.ref = false; if (n.x.k === 'un' && n.x.op === '*' && n.x.inr) n.inr = n.x.inr; n.o = rb(n, [[n.x, val(n.x)]]); return n; }
      case 'init': { n.A.forEach(t); n.o = rb(n, n.A.map(a => [a, val(a)])); return n; }
      case 'tmpl': { n.A.forEach(t); n.o = rb(n, n.A.map(a => [a, val(a)])); return n; }
      case 'cond': { t(n.c); t(n.x); t(n.y); n.t = n.x.t; n.o = rb(n, [n.c, n.x, n.y].map(a => [a, val(a)])); return n; }
      case 'cast': { t(n.x); n.t = I(n.ty, n.p); if (n.cw === 'dynamic_cast') say(n.a, 'dynamic_cast zasad nije podržan.'); const s = cp(n.x.t); if (n.p === 1 && C.has(n.ty) && s && s !== n.ty && !der(s, n.ty) && !der(n.ty, s)) say(n.a, 'Klase ' + s + ' i ' + n.ty + ' nisu povezane nasljeđivanjem.'); n.pfx = 0; if (n.cw && n.p === 1 && C.has(n.ty)) n.o = '(' + n.ty + ' *)' + (simple(n.x) ? raw(n.x) : '(' + raw(n.x) + ')'); else n.o = rb(n, [[n.x, val(n.x)]]); return n; }
      case 'new': { if (n.A) n.A.forEach(t); if (n.arr) t(n.arr); n.t = I(n.c, 1 + n.st); if (!n.st && C0.has(n.c)) { abs(n.a + 1, n.c); if (n.A && n.A.length) { const m = ctor(n.c, n.A); const L = m ? args(n.A, m.P) : n.A.map(val); n.o = rb(n, n.A.map((a, i) => [a, L[i]])); return n; } } n.o = rb(n, [...(n.A || []), ...(n.arr ? [n.arr] : [])].map(a => [a, val(a)])); return n; }
      case 'idx': { t(n.x); t(n.i); const c = cn(n.x.t); if (c) { const q = opM({ a: n.a, b: n.b, oi: n.x.b + 1 }, '[]', n.x, n.i); if (q) return Object.assign(n, q, { x: null }); if (!bad.length) say(n.x.b + 1, 'Klasa ' + c + ' nema operator [].'); return n; } if (n.x.t) n.t = n.x.t.a ? { ...n.x.t, a: n.x.t.a - 1 } : n.x.t.p ? { ...n.x.t, p: n.x.t.p - 1 } : I('char'); n.lv = 1; n.o = rb(n, [[n.x, n.x.ref ? '(' + val(n.x) + ')' : raw(n.x)], [n.i, val(n.i)]]); return n; }
      case 'mem': { t(n.x); const c = n.x.t && !n.x.t.a && C0.has(n.x.t.n) && n.x.t.p < 2 ? n.x.t.n : null; if (n.x.t && n.x.t.p && n.op === '.' && c) say(n.x.b + 1, src(n.x) + ' je pokazivač: umjesto . piše se ->'); else if (c && !n.x.t.p && n.op === '->') say(n.x.b + 1, src(n.x) + ' nije pokazivač: umjesto -> piše se .');
        const r = c && (cn(n.x.t) ? recvF(n.x) : [simple(n.x) ? raw(n.x) : '(' + raw(n.x) + ')', '->']); if (c) { const f = field(n.q || c, n.n); if (f) { see(n.ni, f.o, f.f); n.t = ty(f.f.ty, f.f.p, f.f.dm); n.lv = 1; const u = up(c, f.o.n); if (f.f.st) n.o = f.o.n !== c ? f.o.n + '::' + n.n : null; else if (u || n.x.o || n.x.ref || n.q) n.o = r[0] + r[1] + (u ? u + '.' : '') + n.n; n.rcv = r; return n; } n.rcv = r; n.cl = c; if (!meths(c, n.n)) { const q = K.near(n.n, chain(C0.get(c)).flatMap(x => [...x.F.map(f => f.n), ...x.M.filter(m => !m.op).map(m => m.n)])); say(n.ni, 'Klasa ' + c + ' nema ' + (S(n.b + 1) === '(' ? 'metodu ' : 'atribut ') + n.n + '.' + (q ? ' Misliš li ' + q + '?' : '')); n.err = 1; } return n; }
        const o = n.x.t && cls(n.x.t.n), f = o && !n.x.t.a && o.F.find(f => f.n === n.n); if (f) { n.t = ty(f.ty, f.p, f.dm); } n.lv = 1; n.o = rb(n, [[n.x, n.x.ref ? '(' + val(n.x) + ')' : raw(n.x)]]); return n; }
      case 'call': return call(n);
      case 'post': case 'un': {
        t(n.x); const c = cn(n.x.t);
        if (n.op === '*' && n.k === 'un') { if (n.x.ref && !n.x.t.p && c) { /* *ovaj */ } if (n.x.k === 'id' && n.x.n === THIS) { n.t = I(W ? W.c.n : ''); n.lv = 1; return n; } if (c) { const q = opM(n, '*', n.x, null); if (q) return Object.assign(n, q, { x: null }); } if (n.x.t) n.t = n.x.t.p ? { ...n.x.t, p: n.x.t.p - 1 } : n.x.t.a ? { ...n.x.t, a: n.x.t.a - 1 } : null; n.lv = 1; const r = val(n.x); n.inr = simple(n.x) && !n.x.ref ? r : '(' + r + ')'; n.o = rb(n, [[n.x, r]]); return n; }
        if (n.op === '&' && n.k === 'un') { n.t = n.x.t && { ...n.x.t, p: n.x.t.p + 1 }; if (n.x.ref) { n.o = raw(n.x); n.pfx = 1; } else n.o = rb(n, [[n.x, raw(n.x)]]); return n; }
        if (c) { const post = n.k === 'post', op = n.op, q = opM(n, op, n.x, post ? { k: 'lit', a: n.b, b: n.b, o: '0', t: I('int') } : null); if (q) return Object.assign(n, q, { x: null }); say(n.k === 'post' ? n.b : n.a, 'Klasa ' + c + ' nema operator ' + (op === '!' && PS ? '!' : op) + '.'); return n; }
        n.t = n.op === '!' ? I('bool') : n.x.t; n.o = rb(n, [[n.x, n.x.ref ? (n.k === 'post' ? '(' + val(n.x) + ')' : val(n.x)) : raw(n.x)]]); return n; }
      case 'bin': return bin(n);
    }
    return n;
  }
  const recvF = n => (n.lv || n.ref || run && !n.ct && !hasD(cn(n.t)) ? (n.k === 'un' && n.op === '*' ? [n.inr || (simple(n.x) ? raw(n.x) : '(' + raw(n.x) + ')'), '->'] : [simple(n) ? raw(n) : '(' + raw(n) + ')', n.ref ? '->' : '.']) : recv(n));
  const abs = (j, c) => { const x = C0.get(c); if (x && x.abs.length) say(j, 'Klasa ' + c + ' je apstraktna: ne može se napraviti objekt.' + (x.abs[0].root.c !== x ? ' Nedostaje metoda ' + x.abs[0].m.n + '.' : '')); };
  const ctor = (c, A) => { const cl = C.get(c); if (!cl) return null; if (A.length === 1 && cn(A[0].t) && (cn(A[0].t) === c || der(cn(A[0].t), c))) return { P: [{ ty: 'const ' + c + ' &', n: 'x', dm: 0 }] }; const R = choose(cl.cts.filter(m => !m.cp), A); return R.length && R[0][0] < Infinity ? R[0][1] : null; };
  function call(n) {
    const f = n.f; n.A.forEach(t);
    if (f.k === 'mem') { t(f); if (f.cl && !f.err) { const M = meths(f.q || f.cl, f.n); if (!M) return n; const v = f.x.t.p || refv(f.x); return callM(n, M.o, M.L, n.A, [f.rcv[0], f.rcv[1], v, f.cl], '', f.x.t.p ? undefined : isC(f.x), !!f.q, f.ni); }
      const e = f.x.t && (f.x.t.a ? { ...f.x.t, a: f.x.t.a - 1 } : null), g = /^(push_back|insert|push|dodaj)$/.test(f.n) && e; n.o = rb(n, [[f, raw(f)], ...n.A.map(a => [a, g ? conv(a, e, false) : val(a)])]); if (e && /^(back|front|at|zadnji|prvi)$/.test(f.n)) { n.t = e; n.lv = 1; } else if (/^(size|length|duljina|veli[čc]ina)$/.test(f.n)) n.t = I('int'); return n; }
    if (f.k === 'qual' && C0.has(f.c)) { const M = meths(f.c, f.n); if (!M) { say(f.ni, 'Klasa ' + f.c + ' nema metodu ' + f.n + '.'); return n; } if (M.L.every(m => m.st)) { const q = callM(n, M.o, M.L, n.A, ['', '', false, f.c], '', undefined, true, f.ni); return q; } if (!W || !chain(mCls()).includes(M.o)) { say(f.ni, 'Metoda ' + f.n + ' nije statička: poziva se nad objektom.'); return n; } return callM(n, M.o, M.L, n.A, null, '', undefined, true, f.ni); }
    if (f.k === 'id') {
      const s = f.n, dt = /^zbdt_(.+)$/.exec(s); if (dt) { n.o = s + '(' + n.A.map(val).join(', ') + ')'; return n; }
      if (C0.has(s)) { if (!(own.get(T[f.a].i) || {}).fn) { abs(f.a, s); n.t = I(s); n.ct = 1; const m = ctor(s, n.A), L = m ? args(n.A, m.P) : n.A.map(val); n.o = rb(n, n.A.map((a, i) => [a, L[i]])); return n; } }
      if (W) { const M = !(PS && s === 'duljina' && n.A.length === 1) && meths(W.c.n, s); if (M) { if (W.m.st && !M.L.some(m => m.st)) { say(f.a, 'Statička metoda ' + W.m.n + ' ne može pozvati ' + s + ' jer nema objekt.'); return n; } return callM(n, M.o, M.L, n.A, null, '', W.m.cst, false, f.a); } }
      const g = FP.get(s); if (g) { const L = args(n.A, g.P); g.P.forEach((p, i) => { if (n.A[i] && n.A[i].slice) (X.slices = X.slices || new Set()).add(s + '|' + p.n + '|' + n.A[i].slice); }); n.o = rb(n, n.A.map((a, i) => [a, L[i]])); n.t = info.refs.has(s) ? ((r => ({ ...r, p: Math.max(0, r.p - 1) }))(ty(g.ret))) : PS ? V.FR.get(s) || null : ty(g.ret); if (info.refs.has(s)) { n.ref = true; n.lv = 1; } return n; }
      if (X.frf && X.frf.has(s)) { const q = X.frf.get(s); n.o = q.c.n + '::' + s + '(' + args(n.A, q.P).join(', ') + ')'; n.t = ty(q.ret); return n; }
      if (/^(sqrt|pow|korijen|pot|fabs)$/.test(s)) n.t = I('double'); else if (/^(abs|strlen|duljina)$/.test(s)) n.t = I('int'); else if (/^to_string$/.test(s)) n.t = I('string');
    } else t(f);
    n.o = rb(n, [[f, raw(f)], ...n.A.map(a => [a, val(a)])]); return n;
  }
  function bin(n) {
    const op = n.op; if (op === '<<' || op === '>>') { let l = n; while (l.k === 'bin' && l.op === op) l = l.l; if (l.k === 'id' && /^(cout|cin|cerr)$/.test(l.n) || l.k === 'qual' && l.c === 'std' || l.t0 === 'st') return stream(n, op); }
    t(n.l); t(n.r); const a = cn(n.l.t), b = cn(n.r.t);
    if (a || b) {
      if (op === '=' && a) { const M = C0.get(a).M.some(m => m.n === 'operator=') || X.needAs.has(C0.get(a)) ? opM(n, '=', n.l, n.r) : null; if (C0.get(a).noas) say(n.oi, 'Objektu klase ' + a + ' ne može se dodijeliti vrijednost: operator = je zabranjen (= delete).'); else if (!M && C0.get(a).leak) warn.push({ p1: 1, i: T[n.oi].i, e: T[n.oi].e, msg: 'Klasa ' + a + ' oslobađa memoriju u destruktoru, a nema operator=: nakon dodjele oba objekta dijele istu memoriju.' }); if (M) return Object.assign(n, M, { l: null, r: null, asg: 1 }); const v = conv(n.r, I(a), false); n.o = rb(n, [[n.l, val(n.l)], [n.r, v]]); n.t = I(a); if (n.r.slice && VT) st && st.post.push(raw(n.l) + '._vptr = ' + X.vset(C0.get(n.r.slice)) + ';'); return n; }
      if (!/^(&&|\|\||I|ILI|=)$/.test(op)) { const o2 = { DIV: '/', MOD: '%' }[op] || op; const M = opM(n, o2, n.l, n.r) ; if (M) return Object.assign(n, M, { l: null, r: null }); say(n.oi, !a ? 'Klasa ' + b + ' nema operator ' + o2 + ' za ' + tn(n.l.t) + ' i ' + tn(n.r.t) + '.' : 'Klasa ' + a + ' nema operator ' + o2 + (n.r.t ? ' za ' + a + ' i ' + tn(n.r.t) : '') + '.'); return n; }
    }
    if (op === '=') { n.t = n.l.t; n.lv = 1; n.o = rb(n, [[n.l, val(n.l)], [n.r, conv(n.r, n.l.t, false)]]); return n; }
    if (/^(==|!=|<|>|<=|>=|&&|\|\||I|ILI)$/.test(op)) { n.t = I('bool'); const p = cp(n.l.t), q = cp(n.r.t); if (p && q && p !== q && /^[=!]=$/.test(op)) { n.o = rb(n, der(p, q) ? [[n.l, pc(n.l, p, q)], [n.r, val(n.r)]] : [[n.l, val(n.l)], [n.r, der(q, p) ? pc(n.r, q, p) : val(n.r)]]); return n; } }
    else { const k = [n.l, n.r].map(x => V.kind(x.t)); n.t = k.some(x => x && x.k === 'str') ? I('string') : k[0] && k[0].k === 'ptr' ? n.l.t : k.some(x => x && x.k === 'dec') ? I('double') : k.every(x => x) ? I('int') : null; }
    n.o = rb(n, [[n.l, val(n.l)], [n.r, val(n.r)]]); return n;
  }
  const outF = (c, op) => { for (const x of chain(C0.get(c))) { const f = FO.find(f => f.io && f.op === op && f.c === x); if (f) return f; } return null; };
  function stream(n, op) { // cout << a << t << endl;
    const L = []; let l = n; while (l.k === 'bin' && l.op === op) { L.unshift(l.r); l = l.l; } const head = raw(l), out = []; let cur = []; const flush = () => { if (cur.length) out.push(head + cur.map(x => ' ' + op + ' ' + x).join('')); cur = []; }; let any = false;
    for (const x of L) { t(x); const c = cn(x.t); if (c) { const f = outF(c, op); if (!f) { say(x.a, 'Klasa ' + c + ' nema operator ' + op + '.'); continue; } flush(); any = true; out.push((f.call || f.nn) + '(' + conv(x, I(f.c.n), isRf(f.P[0]) , x.a) + ')'); } else cur.push(val(x)); }
    if (!any) { n.o = rb(n, L.map(x => [x, val(x)])); return n; } flush(); n.o = out.join('; '); n.multi = out.length > 1; return n; }
  /* naredbe */
  const inCls = p => [...C.values()].find(c => p >= c.a && p < c.end), nlS = PS && run ? ' ' : ' ';
  X.frf = new Map(); if (run) for (const c of C0.values()) for (const m of c.fr || []) if (m.stat && !m.op) X.frf.set(m.n, { c, P: m.P, ret: String(m.ret).replace(/^(?:funkcija|potprogram)\s*/i, '') });
  const stEnd = a => { let d = 0, j = a; for (; T[j]; j++) { const u = S(j); if (!d && u === ';') return j; if ('([{'.includes(u)) d++; else if (')]}'.includes(u)) { if (!d) return j - 1; d--; } } return j - 1; };
  const lone = j => { const p = S(j - 1); if (p === 'else' || PS && /^(onda|ina[čc]e|[čc]initi|do)$/i.test(p)) return true; if (p !== ')') return false; let q = j - 1, d = 0; while (q >= 0) { if (S(q) === ')') d++; else if (S(q) === '(' && !--d) break; q--; } return /^(if|for|while)$/.test(S(q - 1)); };
  const begin = (j, no) => { st = { j, tmp: [], post: [], no, out: [] }; return st; };
  // kraj naredbe: privremeni objekti ispred, uništavanje iza nje
  const end = (e, text, a0) => { // [a0, e] tokeni zamijenjeni tekstom
    const s = st; st = null; const pre = s.tmp.map(([v, c, n]) => c + ' ' + v + (n.ct && /^\s*[\p{L}\p{N}_]+\s*\(/u.test(n.o || src(n)) ? (n.o || src(n)).replace(/^\s*[\p{L}\p{N}_]+\s*/u, '').replace(/^\(\s*\)$/, '') : ' = ' + val(n)) + ';'), po = [...s.post, ...[...s.tmp].reverse().filter(([v, c]) => hasD(c)).map(([v, c]) => 'zbkill(' + v + ');')];
    const ind = run ? (PS ? '\n\u0002' : ' ') : '\n' + (code.slice(code.lastIndexOf('\n', T[a0].i - 1) + 1, T[a0].i).match(/^[ \t]*/) || [''])[0], semi = S(e) === ';', multi = pre.length || po.length || s.multi, W1 = multi && lone(a0);
    if (!multi && text === null) return; const body = text === null ? code.slice(T[a0].i, T[semi ? e - 1 : e].e) : text; E.push([T[a0].i, T[e].e, (W1 ? '{' + (PS ? ind : ' ') : '') + [...pre, (run && !PS ? body : s.multi && PS ? body.replace(/; \u0004/g, ';' + ind) : body.replace(/; (?=(?:cout|cin|_\p{L}))/gu, ';' + ind)) + ';', ...(s.ret ? [] : po)].join(ind) + (W1 ? (PS ? ind : ' ') + '}' : '')]); };
  const V1 = V.BD;
  const setCtx = p => { const b = V1.find(b => p > b.a && p < b.e); if (b) { W = { c: b.c, m: b.m, il: b.il }; const fr = run && b.m.st && [...C0.values()].find(c => c.n === b.c.n && (c.fr || []).some(m => m.stat && (m.op ? FO.some(f => f.in === c && f.nn === b.m.n) : m.n === b.m.n))); W.fr = fr ? b.c.n : null; if (fr) W = { ...W, friend: true }; F = { ret: b.m.ret, n: b.m.n, ref: info.refs.has(b.c.n + '.' + b.m.n), c: b.c, m: b.m }; return b; } W = null; const f = V.FL.find(f => p > f.a && p < f.e); if (f) { const o = FO.find(q => q.nn === f.n); F = { ret: f.ret, n: f.n, ref: info.refs.has(f.n), f }; const P = o ? (o.io && o.os ? 'operator' + o.op + '|' + [o.op === '<<' ? 'ostream' : 'istream', ...o.P.map(K.tkey)].join(',') : 'operator' + o.op + '|' + o.P.map(K.tkey).join(',')) : f.n + '|' + f.P.map(K.tkey).join(','); F.fo = P; return f; } F = null; return null; };
  const full = (i, tgt, rf) => { const n = G.ex(i, 1); if (!n) return null; t(n); return n; };
  const upd = (n, s) => { if (s !== src(n)) E.push([T[n.a].i, T[n.b].e, s]); };
  // lista inicijalizacije: Lik("k") → _public_Lik("k")
  for (const b of V1) if (b.il) { W = { c: b.c, m: b.m, il: true }; F = null; const c0 = C0.get(b.c.n); for (const x of b.m.il) { begin(x.j, 'u listi inicijalizacije'); const isB = c0.up && x.n === c0.up.n; if (isB) E.push([T[x.j].i, T[x.j].e, '_public_' + x.n]); const A = []; let j = x.o + 1; while (j < x.z) { const n = full(j); if (!n) break; A.push(n); j = n.b + 1; if (S(j) === ',') j++; else break; } const f = c0.F.find(f => f.n === x.n), ct = isB ? x.n : f && !f.p && !f.dm && C0.has(f.ty) ? f.ty : x.n === c0.n ? x.n : null; if (ct) { const m = ctor(ct, A), L = m ? args(A, m.P) : A.map(val); A.forEach((a, i) => upd(a, L[i])); } else A.forEach(a => upd(a, conv(a, f && ty(f.ty, f.p, f.dm), false))); if (!isB && !f && x.n !== c0.n && chain(c0).some(y => y !== c0 && (y.F.some(f => f.n === x.n) || y.n === x.n))) say(x.j, chain(c0).some(y => y.n === x.n) ? x.n + ' nije neposredna osnovna klasa klase ' + c0.n + '.' : 'Atribut ' + x.n + ' pripada klasi ' + chain(c0).find(y => y.F.some(f => f.n === x.n)).n + ': postavlja ga njezin konstruktor.'); st = null; }
    }
  for (const b of V1) if (!b.il && b.m.ct && !b.m.imp) { const c0 = C0.get(b.c.n); if (c0.up && !(b.m.il || []).some(x => x.n === c0.up.n || x.n === c0.n)) { const cs = c0.up.cts.filter(m => !m.cp); if (cs.length && !cs.some(m => m.P.every(p => p.def !== undefined))) say(at.get(b.m.nm.i) || at.get(b.a), 'Klasa ' + c0.up.n + ' nema konstruktor bez parametara: u listi inicijalizacije pozovi ' + (PS ? 'konstruktor' : c0.n) + '(…) : ' + c0.up.n + '(…).'); } }
  const declAt = i => { // deklaracija koja počinje u i: vraća mjesto naziva
    if (!id(i) || KWS.test(S(i)) && !/^(const|static)$/.test(S(i))) return -1; let j = i; while (id(j) && (T[j + 1] && (T[j + 1].k === 'id' || /^[*&<]$|^::$/.test(S(j + 1))))) { if (S(j + 1) === '<') { let d = 0, q = j + 1; for (; T[q]; q++) { if (S(q) === '<') d++; else if (S(q) === '>') { if (!--d) break; } else if (S(q) === '>>') { d -= 2; if (d <= 0) break; } else if (/^[;(){}]$/.test(S(q))) return -1; } j = q; } else if (S(j + 1) === '::') { j += 2; continue; } j++; while (/^[*&]$/.test(S(j))) j++; if (!id(j)) return -1; const d = own.get(T[j].i); if (d && d.i === T[j].i) return j; } return -1; };
  let mainOn = !PS;
  for (let i = 0; i < T.length;) {
    const s = S(i), p = T[i].i; if (PS && /^po[čc]etak$/i.test(s)) { mainOn = 2; i++; continue; }
    const c = inCls(p), ctx = setCtx(p); if (c && !(ctx && ctx.c === c && !ctx.il)) { const nx = V1.filter(b => !b.il && b.a >= p && b.a < c.end).sort((a, b) => a.a - b.a)[0]; const nt = nx ? at.get(nx.a) + 1 : T.findIndex(t => t.i >= c.end); i = nt < 0 ? T.length : Math.max(nt, i + 1); continue; }
    if (ctx && ctx.il) { i++; continue; }
    if (!ctx && !(PS && mainOn === 2)) { const j = declAt(i); if (j < 0 || S(j + 1) === '(' && S(clo(T, j + 1) + 1) === '{') { if (S(i) === '(') { i = clo(T, i) + 1; continue; } i++; continue; } i = decl(i, j); continue; }
    if (T[i].k === 'op' && /^[;{}:,)]$/.test(s)) { i++; continue; }
    if (!PS && /^(if|while|switch)$/.test(s) && S(i + 1) === '(') { const cl = clo(T, i + 1), els = S(i - 1) === 'else', dw = s === 'while' && S(i - 1) === '}'; begin(i, s === 'while' || els ? 'u uvjetu' : 0); const n = G.ex(i + 2, 1); if (n) { t(n); const x = val(n); if (st.tmp.some(([v, c]) => hasD(c))) say(n.a, 'Objekt bez imena klase koja ima destruktor ne može se koristiti u uvjetu: najprije ga spremi u varijablu.'); if (st.tmp.length) { const ind = '\n' + (code.slice(code.lastIndexOf('\n', p - 1) + 1, p).match(/^[ \t]*/) || [''])[0]; E.push([p, p, st.tmp.map(([v, c, n]) => c + ' ' + v + ' = ' + val(n) + ';').join(ind) + ind]); } upd(n, x); } st = null; i = cl + 1; continue; }
    if (!PS && s === 'for' && S(i + 1) === '(') { const cl = clo(T, i + 1); let j = i + 2; begin(i, 'u zaglavlju petlje'); while (j < cl) { if (S(j) === ';') { j++; continue; } const q = declAt(j); if (q >= 0) { const d = own.get(T[q].i); if (S(q + 1) === ':') { const n = full(q + 2); if (n) upd(n, val(n)); break; } if (S(q + 1) === '=') { const n = full(q + 2); if (n) { upd(n, conv(n, dty(d), false)); j = n.b + 1; if (S(j) === ',') j++; continue; } } j = q + 1; continue; } const n = full(j); if (!n) { j++; continue; } upd(n, val(n)); j = n.b + 1; if (S(j) === ',') j++; } st = null; i = cl + 1; continue; }
    if (PS && /^(ako|dok)$/i.test(s) || PS && s === 'je') { let j = i + 1; if (/^je$/i.test(S(j))) j++; const lo = /^dok$/i.test(s), els = /^ina[čc]e$/i.test(S(i - 1)); begin(i, lo || els ? 'u uvjetu' : 0); const n = G.ex(j, 1); if (n) { t(n); const x = val(n); if (st.tmp.some(([v, c]) => hasD(c))) say(n.a, 'Objekt bez imena klase koja ima destruktor ne može se koristiti u uvjetu: najprije ga spremi u varijablu.'); if (st.tmp.length) { const ind = run ? '\n\u0002' : '\n' + (code.slice(code.lastIndexOf('\n', p - 1) + 1, p).match(/^[ \t]*/) || [''])[0]; E.push([p, p, st.tmp.map(([v, c, n]) => c + ' ' + v + ' = ' + val(n) + ';' + ind).join('')]); } upd(n, x); i = n.b + 1; } else i = j; st = null; continue; }
    if (/^(return|vrati)$/i.test(s) && !(PS && own.has(p))) { const e = stEnd(i); begin(i); st.ret = 1; const n = S(i + 1) === ';' ? null : G.ex(i + 1, 1); if (n && F) { t(n); let x; if (F.ref) x = n.ref ? raw(n) : n.k === 'un' && n.op === '*' ? raw(n.x) : '&' + (simple(n) ? raw(n) : '(' + raw(n) + ')'); else { const rt = PS ? (String(F.ret).replace(/^(?:funkcija|potprogram)\s*/i, '').trim() ? ty(String(F.ret).replace(/^(?:funkcija|potprogram)\s*/i, '')) : null) : ty(F.ret); x = n.multi ? raw(n) : conv(n, rt, false); } if (n.multi && F.f) { const a = i; end(e, x, i); i = e + 1; continue; } if (S(e) === ';' && (st.tmp.length || lone(i) && 0)) end(e, s + ' ' + x, i); else { st = null; upd(n, x); } } st = null; i = (n ? n.b : i) + 1; continue; }
    if (/^(delete|obri[šs]i)$/i.test(s) && !own.has(p)) { let j = i + 1; if (S(j) === '[') j = clo(T, j) + 1; begin(i); const n = G.ex(j, 1); if (n) { t(n); const c = cp(n.t); if (c && n.t.p === 1 && !(S(i + 1) === '[')) { const x = C0.get(c); if (!x.vdt && [...C0.values()].some(d => derives(d, x) && hasD(d.n)) && !hasD(c) || !x.vdt && [...C0.values()].some(d => derives(d, x) && d.dtor)) warn.push({ i: T[i].i, e: T[n.b].e, p1: 1, msg: 'Destruktor klase ' + c + ' nije virtualan: ' + s + ' ' + src(n) + ' ne poziva destruktor izvedene klase.' }); } upd(n, val(n)); i = n.b + 1; } else i = j; st = null; continue; }
    if (PS && /^(ispis|ulaz|izlaz)$/i.test(s) && !(own.has(p))) { const op = /^ulaz$/i.test(s) ? '>>' : '<<'; begin(i); let j = i + 1; const L = []; while (T[j]) { const n = G.ex(j, 1); if (!n) break; t(n); L.push(n); j = n.b + 1; if (S(j) === ',') { j++; continue; } break; } const some = L.some(n => cn(n.t)); if (!some) { const X2 = L.map(n => val(n)); if (st.tmp.length && S(j) === ';') { end(j, rb({ a: i, b: j - 1 }, L.map((n, k) => [n, X2[k]])) || code.slice(p, T[j - 1].e), i); i = j + 1; continue; } L.forEach((n, k) => upd(n, X2[k])); st = null; i = Math.max(j, i + 1); continue; } const out = []; let cur = []; const nl = /^izlaz$/i.test(s), fl = z => { if (cur.length) out.push((nl && !z ? 'ispis' : s) + ' ' + cur.join(', ')); else if (z && nl) out.push(s); cur = []; }; for (const n of L) { const c = cn(n.t); if (!c) { cur.push(val(n)); continue; } const f = outF(c, op); if (!f) { say(n.a, 'Klasa ' + c + ' nema operator ' + op + '.'); continue; } fl(); out.push((f.call || f.nn) + '(' + conv(n, I(f.c.n), isRf(f.P[0])) + ')'); } fl(1); st.multi = out.length > 1; end(S(j) === ';' ? j : j - 1, out.join('; \u0004'), i); i = S(j) === ';' ? j + 1 : j; continue; }
    if (PS && /^za$/i.test(s)) { let j = i + 1; begin(i, 'u zaglavlju petlje'); while (T[j] && !/^[čc]ini(ti)?$/i.test(S(j)) && S(j) !== '{') { if (/^(do|korakom|u|iz)$/i.test(S(j))) { j++; continue; } const q = declAt(j); if (q >= 0) { j = q; } const n = G.ex(j, 1); if (!n) { j++; continue; } t(n); upd(n, val(n)); j = n.b + 1; } st = null; i = j; continue; }
    const dj = declAt(i); if (dj >= 0) { i = decl(i, dj); continue; }
    begin(i); const n = G.ex(i, 1); if (!n) { st = null; i++; continue; } t(n); const e = n.b + 1, x = n.multi || n.k !== 'bin' && !n.ref ? raw(n) : n.asg || n.ref ? raw(n) : val(n); if (n.multi) st.multi = true;
    if (S(e) === ';' && (st.tmp.length || st.post.length || n.multi)) end(e, x, i); else { if (st.tmp.length) say(i, 'Privremeni objekt ovdje nije podržan.'); st = null; upd(n, x); } i = e;
  }
  function decl(i, j) { // Tocka c = a + b, d(1, 2);
    const e = stEnd(i); begin(i); st.decl = 1; const s0 = st; let k = j, first = true; const KE = [], glob = !F && !(PS && mainOn === 2);
    const d0 = own.get(T[j].i), tc = cn(dty(d0)); let arr = false;
    while (T[k] && k <= e) { const d = own.get(T[k].i); let q = k + 1; while (S(q) === '[') q = clo(T, q) + 1; const y = d ? dty(d) : null, c = cn(y), u = S(q); if (c && !d.ptr && !d.ref || y && y.a && !y.p && C0.has(y.n) && !y.vp && !/</.test(String(d.ty))) abs(k, y.n);
      if (u === '=') { const n = G.ex(q + 1, 1); if (!n) break; t(n); if (n.k === 'init' && y && y.a) { const el = { ...y, a: y.a - 1 }; for (const a of n.A) KE.push([a, conv(a, el, false)]); } else { const x = conv(n, y, d.ref); KE.push([n, d.ref && y ? x : x]); if (n.slice && VT) s0.post.push(d.name + '._vptr = ' + X.vset(C0.get(n.slice)) + ';'); } k = n.b + 1; }
      else if (u === '(' || u === '{') { const z = clo(T, q), A = []; let j = q + 1; while (j < z) { const n = G.ex(j, 1); if (!n) break; t(n); A.push(n); j = n.b + 1; if (S(j) === ',') j++; else break; } if (c) { const m = ctor(c, A), L = m ? args(A, m.P) : A.map(val); A.forEach((a, i) => { KE.push([a, L[i]]); if (a.slice && VT) s0.post.push(d.name + '._vptr = ' + X.vset(C0.get(a.slice)) + ';'); }); } else A.forEach(a => KE.push([a, conv(a, y && y.a && u === '{' ? { ...y, a: y.a - 1 } : y && !y.a ? y : null, false)])); k = z + 1; }
      else if (u === ':') { k = q + 1; const n = G.ex(k, 1); if (n) { t(n); KE.push([n, val(n)]); k = n.b + 1; } }
      else k = q;
      if (S(k) === ',') { k++; while (/^[*&]$/.test(S(k))) k++; continue; } break; }
    const K1 = KE.filter(([c, x]) => x !== src(c)); if (glob && s0.tmp.length) say(i, 'Privremeni objekt izvan funkcije nije podržan: najprije ga spremi u varijablu.');
    if ((s0.tmp.length || s0.post.length) && S(k) === ';') { st = s0; end(k, rb({ a: i, b: k - 1 }, K1) || code.slice(T[i].i, T[k - 1].e), i); } else { st = null; for (const [c, x] of K1) E.push([T[c.a].i, T[c.b].e, x]); }
    return Math.max(k, j + 1);
  }
  // vrijednost izvedene klase poslana u parametar osnovne klase
  for (const k of X.slices || []) { const [f, p, c] = k.split('|'), g = FP.get(f); if (VT && g) E.push([g.a + 1, g.a + 1, ' ' + p + '._vptr = ' + X.vset(C0.get(c)) + ';']); }
  const seen = new Set(), ub = bad.filter(b => { const k = b.i + b.msg; if (seen.has(k)) return false; seen.add(k); return true; });
  return { code: cut(code, E), map: back(E), bad: ub, warn };
}

/* ---------- oblici koje prevoditelj ne poznaje ---------- */
// *f(x), f(x)->a, return &x, (Lik *)p  ↔  f(x)[0], f(x)[0].a, zbadr(x), zbup_Lik(p)
const PTY = [['cijeli', 'int'], ['decimalni', 'double'], ['znakovi', 'string'], ['znak', 'char'], ['logički', 'bool'], ['konstanta', 'const']];
const tyx = (t, to) => { if (to === 'pseudo') for (const [a, b] of PTY) t = t.replace(new RegExp(NI + b + NE, 'gu'), a).replace(/\bfloat\b/g, 'decimalni').replace(/^void$/, ''); else { for (const [a, b] of PTY) t = t.replace(new RegExp(NI + a + NE, 'giu'), b); t = t.replace(/(?<![\p{L}\p{N}_])logicki(?![\p{L}\p{N}_])/giu, 'bool'); if (to === 'c') t = t.replace(/\b(?:std\s*::\s*)?string\b/g, 'char *'); } return t; };
const heads = (T, code, PS) => { const L = [], S = j => (T[j] ? T[j].s : ''); let d = 0; for (let j = 0; j < T.length; j++) { const s = S(j); if (!d && T[j].k === 'id' && S(j + 1) === '(') { const z = clo(T, j + 1); if (S(z + 1) === '{') { let h = j; while (h > 0 && !/^[;}]$/.test(S(h - 1)) && !(PS && /^(funkcija|potprogram)$/i.test(S(h - 1))) && !/\n\s*#[^\n]*\n\s*$/.test(code.slice(T[h - 1].e, T[h].i)) && T[h - 1].k !== 'num') h--; L.push({ n: s, j, h, ret: code.slice(T[h].i, T[j].i).trim(), o: j + 1, z, b: z + 1, e: clo(T, z + 1) }); } j = z; continue; } if (s === '{') d++; else if (s === '}') d--; } return L; };
function pre(code, lang, RF, cls, toks, dyn) {
  const PS = lang === 'pseudo', T = toks(code, lang), G = grammar(T, PS), S = G.S, E = [], H = heads(T, code, PS), HJ = new Set(H.map(h => h.j)), rets = new Map(); for (const h of H) if (/\*\s*$/.test(h.ret)) rets.set(h.n, h.ret);
  for (let j = 0; j < T.length; j++) {
    const s = S(j), un = j && (T[j - 1].k === 'op' && !/^[)\]]$/.test(S(j - 1)) || /^(return|vrati|ispis|je|onda|I|ILI|ne|DIV|MOD)$/i.test(S(j - 1)));
    if (!dyn && s === '*' && un && RF.has(S(j + 1)) && S(j + 2) === '(') { const z = clo(T, j + 2); E.push([T[j].i, T[j].e, ''], [T[z].e, T[z].e, '[0]']); }
    if (!dyn && RF.has(s) && S(j + 1) === '(' && !HJ.has(j)) { const z = clo(T, j + 1); if (S(z + 1) === '->') E.push([T[z + 1].i, T[z + 1].e, '[0].']); }
    if (!dyn && /^(return|vrati)$/i.test(s) && S(j + 1) === '&') { let z = j + 1; while (T[z] && S(z) !== ';') z++; E.push([T[j + 1].i, T[j + 1].e, 'zbadr('], [T[z].i, T[z].i, ')']); }
    if (s === '(' && cls.has(S(j + 1)) && S(j + 2) === '*' && S(j + 3) === ')' && !HJ.has(j - 1)) { const n = G.un(j + 4); if (n) { E.push([T[j].i, T[j + 3].e, 'zbup_' + S(j + 1) + '('], [T[n.b].e, T[n.b].e, ')']); } }
  }
  code = cut(code, E); if (dyn) {
    // pomoćne funkcije i najave: prevoditelj funkciju mora vidjeti prije poziva
    const Z = [...new Set([...code.matchAll(/(?<![\p{L}\p{N}_])zb(?:up|vt)_[\p{L}\p{N}_]+/gu)].map(m => m[0]))], def = n => (n.startsWith('zbup_') ? (PS ? 'funkcija ' : '') + n.slice(5) + ' *' + n + '(' + n.slice(5) + ' *p)\n{\n    ' + (PS ? 'vrati' : 'return') + ' NULL;\n}\n' : (PS ? 'funkcija cijeli ' : 'int ') + n + '()\n{\n    ' + (PS ? 'vrati' : 'return') + ' 0;\n}\n');
    const T = toks(code, lang), S = j => (T[j] ? T[j].s : ''), at = new Map(); let d = 0; for (let j = 0; j < T.length; j++) { if (!d && /^(struct|struktura)$/i.test(S(j)) && S(j + 2) === '{') { const z = clo(T, j + 2); at.set(S(j + 1), T[S(z + 1) === ';' ? z + 1 : z].e); } if (!d && S(j) === 'typedef' && S(j + 1) === 'struct') { const b = S(j + 2) === '{' ? j + 2 : j + 3; if (S(b) === '{') { const z = clo(T, b); at.set(S(z + 1), T[z + 2] ? T[z + 2].e : T[z].e); j = z + 1; continue; } } if (S(j) === '{') d++; else if (S(j) === '}') d--; }
    const H = heads(T, code, PS), first = H.length ? T[H[0].h].i : 0, I = [], ln = p => code.lastIndexOf('\n', p - 1) + 1; const add = (p, t) => I.push([p, p, t]);
    for (const n of Z) if (n.startsWith('zbvt_')) { const p = Math.min(first, ...[...at.keys()].map(k => ln(code.search(new RegExp('(?:struct|struktura)\\s+' + k + NE, 'u'))))); add(ln(p), def(n) + '\n'); } else if (at.has(n.slice(5))) add(at.get(n.slice(5)), '\n\n' + def(n));
    for (const h of H) { if (h.n === 'main') continue; const u = T.findIndex(t => t.k === 'id' && t.s === h.n); if (u < 0 || u >= h.j) continue; const sig = (PS && h.h === h.j ? 'void ' : '') + code.slice(T[h.h].i, T[h.z].e), nd = [...at.keys()].filter(k => new RegExp(NI + k + NE, 'u').test(sig)).map(k => at.get(k)); add(nd.length ? Math.max(...nd) : ln(first), nd.length ? '\n' + sig + ';' : sig + ';\n'); }
    code = cut(code, I); }
  const cst = new Map(); { const T = toks(code, lang); for (const h of heads(T, code, PS)) { const L = []; let q = h.o + 1; for (let j = q, d = 0; j <= h.z; j++) { if (j === h.z || T[j].s === ',' && !d) { L.push(/^(const|konstanta)$/i.test((T[q] || {}).s) && /^_ref_/.test((T[j - 1] || {}).s)); q = j + 1; } else if ('([{<'.includes(T[j].s)) d++; else if (')]}>'.includes(T[j].s)) d--; } if (L.some(x => x)) cst.set(h.n, L); } }
  return { code, rets, cst };
}
function post(code, lang, RF, rets, src, toks, cst) {
  const PS = lang === 'pseudo'; { const T = toks(code, lang), E = heads(T, code, PS).filter(h => /^zb(up|vt)_/.test(h.n)).map(h => { let a = T[h.h].i, e = T[h.e].e; const l = code.lastIndexOf('\n', a - 1) + 1; a = l; while (/\s/.test(code[e] || '')) e++; return [a, e, '']; }); code = cut(code, E).replace(/(?:^|\n)[^\n;{}=(]*zb(?:up|vt)_[\p{L}\p{N}_]+\([^;{}\n]*\);(?=\n)/gu, w => (/^\n\s/.test(w) ? w : '')); }
  for (let g = 0; g < 400; g++) {
    const T = toks(code, lang), S = j => (T[j] ? T[j].s : ''); let E = null;
    for (let j = T.length - 1; j >= 0 && !E; j--) { const s = S(j); if (S(j + 1) !== '(') continue;
      if (s === 'zbadr') { const z = clo(T, j + 1); E = [[T[j].i, T[j + 1].e, '&'], [T[z].i, T[z].e, '']]; }
      else if (s.startsWith('zbup_')) { const z = clo(T, j + 1); let k = j + 2, bin = false, d = 0; for (; k < z; k++) { if ('([{'.includes(S(k))) d++; else if (')]}'.includes(S(k))) d--; else if (!d && T[k].k === 'op' && !/^(\.|->|&|\*)$/.test(S(k))) bin = true; } const sf = /^(->|\[|\.)$/.test(S(z + 1)) && S(j - 1) !== '('; E = [[T[j].i, T[j + 1].e, (sf ? '(' : '') + '(' + s.slice(5) + ' *)' + (bin ? '(' : '')], [T[z].i, T[z].e, (bin ? ')' : '') + (sf ? ')' : '')]]; }
      else if (RF.has(s.replace(/^_string_/, ''))) { const z = clo(T, j + 1); if (S(z + 1) === '[' && S(z + 2) === '0' && S(z + 3) === ']') { const nx = S(z + 4); if (nx === '.') E = [[T[z + 1].i, T[z + 4].e, '->']]; else { const w = /^(\[|\+\+|--)$/.test(nx) && !(S(j - 1) === '(' && nx === ')'); E = [[T[j].i, T[j].i, w ? '(*' : '*'], [T[z + 1].i, T[z + 3].e, w ? ')' : '']]; } } } }
    if (!E) break; code = cut(code, E);
  }
  { const T = toks(code, lang), E = []; for (let j = 1; j < T.length - 1; j++) if (T[j].s === '&' && (T[j - 1].k === 'op' && !/^[)\]]$/.test(T[j - 1].s) || /^(return|vrati)$/i.test(T[j - 1].s))) { const st = T[j + 1].s === '*' ? j + 2 : j + 1; if (T[st] && RF.has(T[st].s) && T[st + 1] && T[st + 1].s === '(' && (st === j + 2 || !/^(\[|->|\.)$/.test((T[clo(T, st + 1) + 1] || {}).s))) E.push([T[j].i, T[st].i, '']); } code = cut(code, E); }
  if (PS || lang === 'cpp') code = code.replace(/(?<![\p{L}\p{N}_])(_this|_ref_[\p{L}\p{N}_]+)\[0\]\.(?=[\p{L}_])/gu, '$1->').replace(/(?<![\p{L}\p{N}_])\(\*(_this|_ref_[\p{L}\p{N}_]+)\)\.(?=[\p{L}_])/gu, '$1->');
  // tip rezultata funkcija koje vraćaju pokazivač
  const T = toks(code, lang), H = heads(T, code, PS), E = []; for (const h of H) { const n0 = h.n.replace(/^_string_/, ''), r = rets.get(n0) || rets.get(h.n); if (!r) continue; const t = tyx(r.replace(/\s*\*\s*$/, ''), lang) + ' *'; E.push([T[h.h].i, T[h.j].i, t.replace(/\* \*$/, '**')]); }
  for (const h of H) { const L = cst && cst.get(h.n.replace(/^_string_/, '')); if (!L) continue; let q = h.o + 1, k = 0; for (let j = q, d = 0; j <= h.z; j++) if (j === h.z || T[j].s === ',' && !d) { if (L[k] && !/^(const|konstanta)$/i.test(T[q].s) && T[j - 1].s.startsWith('_ref_')) E.push([T[q].i, T[q].i, PS ? 'konstanta ' : 'const ']); k++; q = j + 1; } else if ('([{<'.includes(T[j].s)) d++; else if (')]}>'.includes(T[j].s)) d--; }
  return cut(code, E);
}
/* ---------- C: tablica virtualnih metoda ---------- */
const body = (code, n) => { const m = new RegExp('(?:^|\\n)([^\\n;{}()=]*?)' + NI + n + '\\(([^;{}]*?)\\)[^;{}]*\\{', 'u').exec(code); return m; };
function vtC(code, D, toks) {
  const C0 = D.C0, V = [...C0.values()].filter(c => c.isV); if (!V.length) return code; const chain = c => { const L = []; for (let x = c; x; x = x.up) L.push(x); return L; };
  const sgn = (c, nn, acc) => { for (const q of ['', 'string_']) { const f = '_' + c.n + '_' + (acc && acc !== 'public' ? acc + '_' : '') + q + nn, m = body(code, f); if (m) return { f, ret: m[1].trim(), P: m[2] }; } return null; };
  // privremene funkcije _Lik_virtual_povrsina se izbacuju
  for (;;) { const T = toks(code, 'c'), H = heads(T, code, false), h = H.find(h => /^_.*_(?:string_)?virtual_/.test(h.n) && V.some(c => h.n.startsWith('_' + c.n + '_'))); if (!h) break; const sl = code.slice(T[h.h].i, T[h.z].e); (D.slot = D.slot || new Map()).set(h.n, { ret: h.ret, P: code.slice(T[h.o].e, T[h.z].i) }); let e = T[h.e].e; while (/\s/.test(code[e] || '')) e++; code = code.slice(0, T[h.h].i) + code.slice(e); }
  code = code.replace(new RegExp('(?:^|\\n)[^\\n;{}=]*' + NI + '_[' + UW + ']+_virtual_[' + UW + ']+\\([^;{}\\n]*\\);(?=\\n)', 'gu'), w => (/^\n(?:\S)/.test(w) && !/^\n(?:return|_)/.test(w) ? '' : w));
  const slots = r => { const L = []; for (const c of V.filter(c => c.vroot === r)) for (const v of c.virt.values()) if (v.root.c === c && !L.some(x => x.k === v.root.m)) L.push({ c, k: v.root.m, nn: v.root.m.nn, m: v.root.m }); return L; };
  const slotT = s => { const q = ['', 'string_'].map(p => [(D.slot || new Map()).get('_' + s.c.n + '_' + p + 'virtual_' + s.nn), p]).find(x => x[0]); return q ? { ret: q[0].ret, P: q[0].P, st: q[1] } : { ret: 'void', P: s.c.n + ' *_this', st: '' }; };
  const rP = (P, cst, t) => P.replace(/^\s*(?:const\s+)?[\p{L}\p{N}_]+\s*\*\s*_this/u, (cst ? 'const ' : '') + t + '_this'), ptrs = P => P.split(',').map(p => p.trim().replace(/\s*[\p{L}_][\p{L}\p{N}_]*\s*((?:\[[^\]]*\])*)$/u, (w, a) => (a ? ' *' : ''))).join(', ');
  // pozivi: _Lik_virtual_povrsina(p) → p->_vptr->povrsina(p)
  for (let g = 0; g < 200; g++) { const T = toks(code, 'c'); let i = -1, c = null; for (let j = T.length - 1; j >= 0; j--) if (T[j].k === 'id' && T[j + 1] && T[j + 1].s === '(' && /_(?:string_)?virtual_/.test(T[j].s) && (c = V.find(c => new RegExp('^_' + c.n + '_(?:string_)?virtual_', 'u').test(T[j].s)))) { i = j; break; } if (i < 0) break;
    const z = clo(T, i + 1); let q = i + 2, d = 0; while (q < z && !(T[q].s === ',' && !d)) { if ('([{'.includes(T[q].s)) d++; else if (')]}'.includes(T[q].s)) d--; q++; } let a = code.slice(T[i + 2].i, T[q - 1].e), pth = ''; for (let x = c; x !== c.vroot; x = x.up) pth += '_public_' + x.up.n + '.'; const nm = T[i].s.replace(new RegExp('^_' + c.n + '_(string_)?virtual_', 'u'), ''); a = a.replace(/^&\s*\*\s*(?=[\p{L}_])/u, ''); const rc = /^&/.test(a) ? a.slice(1) + '.' : (/^\(/.test(a) ? '(' + a + ')' : a) + '->'; code = code.slice(0, T[i].i) + rc + pth + '_vptr->' + nm + code.slice(T[i].e); }
  code = code.replace(/(?<=[(,=]\s*)&\*(?=[\p{L}_][\p{L}\p{N}_]*\s*[,);])/gu, '');
  // struktura s tablicom, tablice klasa
  for (const c of [...V].reverse()) {
    const x = new RegExp('typedef struct _' + c.n + '\\s*\\{[^{}]*\\}\\s*' + c.n + ';', 'u').exec(code); if (!x) continue; const r = c.vroot; let e = x.index + x[0].length, add = '';
    if (!c.abs.length) { const L = [], pro = []; const S = slots(r); if (r.vdt) { L.push([c === r ? '' : '(void (*)(' + r.n + ' *))', '_' + c.n + '_destructor']); pro.push('void _' + c.n + '_destructor(' + c.n + ' *_this);'); }
      for (const s of S) { const has = chain(c).includes(s.c), v = has && [...c.virt.values()].find(v => v.root.m === s.k); if (!v) { L.push(['', 'NULL']); continue; } const t = slotT(s), f = '_' + v.c.n + '_' + (v.m.acc !== 'public' ? v.m.acc + '_' : '') + t.st + v.m.nn, q = body(code, f); if (q) { const own = rP(q[2], s.m.cst, v.c.n + ' *'); L.push([v.c === s.c ? '' : '(' + t.ret.trim() + (/\*$/.test(t.ret) ? '' : ' ') + '(*)(' + ptrs(rP(t.P, s.m.cst, s.c.n + ' *')) + '))', f]); pro.push(q[1].trim().replace(/([^*])$/, '$1 ') + f + '(' + q[2].replace(/\s*\/\*[\s\S]*?\*\//g, '') + ');'); } else L.push(['', 'NULL']); }
      code = code.slice(0, e) + '\n\n' + pro.join('\n') + (pro.length ? '\n\n' : '') + 'const _' + r.n + '_vtable _' + c.n + '_virtual = {' + L.map(x => x.join('')).join(', ') + '};' + code.slice(e); }
    if (c === r) { const S = slots(r), F = [...(r.vdt ? ['void (*destructor)(struct _' + r.n + ' *_this);'] : []), ...S.map(s => { const t = slotT(s); return t.ret.trim() + (/\*$/.test(t.ret.trim()) ? '' : ' ') + '(*' + s.nn + ')(' + rP(t.P, s.m.cst, 'struct _' + s.c.n + ' *') + ');'; })];
      const fw = [...new Set([r.n, ...S.map(s => s.c.n)])].map(n => 'struct _' + n + ';').join('\n'); code = code.slice(0, x.index) + fw + '\n\ntypedef struct _' + r.n + '_vtable\n{\n    ' + F.join('\n    ') + '\n} _' + r.n + '_vtable;\n\n' + code.slice(x.index).replace(/\bint _vptr;/, 'const _' + r.n + '_vtable *_vptr;'); }
  }
  { const sn = new Set(); code = code.replace(/(?<=^|\n)[\p{L}][^\n;{}=]*\([^;{}\n]*\);\n/gu, w => { const k = w.replace(/\s+/g, ' ').replace(/ \)/, ')'); if (sn.has(k)) return ''; sn.add(k); return w; }).replace(/\n{3,}/g, '\n\n'); }
  for (const c of V) code = c.abs.length ? code.replace(new RegExp('\\n[^\\n]*zbvt_' + c.n + '\\(\\);', 'gu'), '') : code.replace(new RegExp('zbvt_' + c.n + '\\(\\)', 'gu'), '&_' + c.n + '_virtual');
  return code;
}
/* ---------- izvođenje C-a s tablicama virtualnih metoda ---------- */
// p->_vptr->povrsina(p) izvodi se kao poziv funkcije koja prema klasi objekta bira pravu; retci ostaju isti
function runC(code, toks) {
  if (!/_vptr\s*->/.test(code) && !/\b_vptr\b/.test(code)) return null; const bl = s => s.replace(/[^\n]/g, ''), T = toks(code, 'c'), S = j => (T[j] ? T[j].s : ''), E = [], VT = new Map(), OB = [], H = heads(T, code, false), at = new Map(); let d = 0;
  for (let j = 0; j < T.length; j++) { const s = S(j); if (!d && s === 'struct' && S(j + 2) === ';' && S(j - 1) !== 'typedef') { E.push([T[j].i, T[j + 2].e, '']); j += 2; continue; }
    if (!d && s === 'typedef' && S(j + 1) === 'struct') { const b = S(j + 2) === '{' ? j + 2 : j + 3; if (S(b) !== '{') continue; const z = clo(T, b), n = S(z + 1); if (/_vtable$/.test(n)) { const L = []; for (let k = b + 1; k < z; k++) if (S(k) === '(' && S(k + 1) === '*') { let h = k; while (h - 1 > b && S(h - 1) !== ';') h--; const o = k + 4, q = clo(T, o); L.push({ n: S(k + 2), ret: code.slice(T[h].i, T[k].i).trim(), P: code.slice(T[o].e, T[q].i).replace(/\bstruct\s+_/g, '') }); k = q; } VT.set(n, L); E.push([T[j].i, T[z + 2].e, bl(code.slice(T[j].i, T[z + 2].e))]); j = z + 2; continue; } at.set(n, T[z + 2].e); j = z + 2; continue; }
    if (!d && VT.has(s) && S(j + 2) === '=') { const z = clo(T, j + 3), L = []; let a = j + 4, dd = 0; for (let k = a; k <= z; k++) { if (k === z || S(k) === ',' && !dd) { L.push(S(k - 1)); a = k + 1; } else if (S(k) === '(') dd++; else if (S(k) === ')') dd--; } OB.push({ n: S(j + 1), t: s, L }); const h = S(j - 1) === 'const' ? j - 1 : j; E.push([T[h].i, T[z + 1].e, bl(code.slice(T[h].i, T[z + 1].e))]); j = z + 1; continue; }
    if (s === '{') d++; else if (s === '}') d--; }
  if (!VT.size) return null; const disp = new Map(), nr = n => OB.findIndex(o => o.n === n) + 1;
  for (let j = 0; j < T.length; j++) { if (E.some(e => T[j].i >= e[0] && T[j].i < e[1])) continue; const s = S(j);
    if (s === '_vptr' && S(j - 1) === '*' && VT.has(S(j - 2))) { const h = S(j - 3) === 'const' ? j - 3 : j - 2; E.push([T[h].i, T[j].i, 'int ']); continue; }
    if (s === '&' && nr(S(j + 1))) { E.push([T[j].i, T[j + 1].e, String(nr(S(j + 1)))]); continue; }
    if (s === '_vptr' && S(j + 1) === '->' && S(j + 3) === '(') { let k = j - 1, x = j - 1; while (/^(\.|->)$/.test(S(k))) { k--; while (S(k) === ']' || S(k) === ')') { let dd = 0; for (; k >= 0; k--) { if (S(k) === ']' || S(k) === ')') dd++; else if ((S(k) === '[' || S(k) === '(') && !--dd) break; } if (T[k - 1] && T[k - 1].k === 'id' && !/^return$/.test(S(k - 1))) k--; else break; } x = k; k--; } const n = S(j + 2); disp.set(n, 1); E.push([T[x].i, T[j + 2].e, '_v__' + n]); }
  }
  // funkcije koje biraju metodu
  let pro = '', defs = ''; const last = new Map(); for (const [t, L] of VT) L.forEach((q, i) => { if (!disp.has(q.n)) return; const c = (q.P.match(/^\s*(?:const\s+)?([\p{L}\p{N}_]+)/u) || [])[1], sig = q.ret + ' _v__' + q.n + '(' + q.P + ')', A = q.P.split(',').slice(1).map(p => (p.match(/([\p{L}_][\p{L}\p{N}_]*)\s*(?:\[[^\]]*\]\s*)*$/u) || [])[1]);
    const pt = /_vptr/.test(((code.match(new RegExp('typedef struct _' + c + '\\s*\\{([^{}]*)\\}', 'u')) || [])[1] || '')) ? '' : (() => { let p = '', x = c; for (let g = 0; g < 9; g++) { const b = (code.match(new RegExp('typedef struct _' + x + '\\s*\\{([^{}]*)\\}', 'u')) || [])[1] || ''; if (/_vptr/.test(b)) break; const m = b.match(/_public_([\p{L}\p{N}_]+)\s*;/u); if (!m) break; p += '_public_' + m[1] + '.'; x = m[1]; } return p; })();
    let B = ''; for (const o of OB) if (o.t === t && o.L[i] && o.L[i] !== 'NULL') { const h = H.find(h => h.n === o.L[i]), k = h && (code.slice(T[h.o].e, T[h.z].i).match(/^\s*(?:const\s+)?([\p{L}\p{N}_]+)/u) || [])[1]; if (!k) continue; const call = o.L[i] + '(' + [k === c ? '_this' : '(' + k + ' *)_this', ...A].join(', ') + ')'; B += ' if (_this->' + pt + '_vptr == ' + nr(o.n) + ') { ' + (/^void$/.test(q.ret) ? call + '; return;' : 'return ' + call + ';') + ' }'; }
    pro = at.get(c); if (pro) last.set(pro, (last.get(pro) || '') + ' ' + sig + ';'); defs += ' ' + sig + ' {' + B + ' }'; });
  for (const [p, t] of last) E.push([p, p, t]); let out = cut(code, E); const mi = out.search(/(?:^|\n)[ \t]*int\s+main\s*\(/); out = mi >= 0 ? out.slice(0, mi) + defs + out.slice(mi) : out + defs;
  const val = v => (typeof v === 'string' ? v.replace(/("?_vptr"?: )(-?\d+)/g, (w, a, n) => a + (OB[n - 1] ? '&' + OB[n - 1].n : '?')) : v), id = x => x, hid = f => /^_v__/.test(f);
  const dl = out.slice(0, out.indexOf(' _v__', mi)).split('\n').length; let lastV = ''; return { code: out, step: s => { if (s.l === dl) { if (s.r) lastV = s.r[s.r.length - 1][1]; return null; } if (s.r) { s.r = s.r.map(x => (hid(x[1]) ? (lastV ? [x[0], lastV, ...x.slice(2)] : null) : x)).filter(x => x && x[0] !== dl); if (!s.r.length) delete s.r; } if (s.v) s.v = s.v.filter(x => !hid(String(x[2] || ''))).map(x => { const y = [...x]; y[1] = val(y[1]); return y; }); return s; }, edit: id, lab: id, pos: id, msg: s => (typeof s === 'string' ? s.replace(/_v__(?=[\p{L}_])/gu, '') : s), err: [], HID: new Set(), SV: new Map(), HL: new Set(), F: new Map(), vt: true };
}
/* ---------- povratak ---------- */
const opOf = n => { const m = String(n).match(/^(?:_([\p{L}\p{N}_]+?)_)?operator_(.+)$/u); if (!m) return null; const k = Object.keys(NOP).sort((a, b) => b.length - a.length).find(k => m[2] === k || m[2].startsWith(k + '_')); return k ? { op: NOP[k], k, c: m[1] || null } : null; };
// podaci o programu koji se iz zapisa sa strukturama ne vide
const meta = o => { const cls = new Map(), ren = new Map(), D = o.D; for (const c of D.C0.values()) { const M = new Map(); for (const m of c.M) { M.set(m.nn, { vt: m.vt, ov: m.ov, pv: m.pv }); if (!m.op && m.nn !== m.n) ren.set(m.nn, m.n); } const fr = (o.info.fr[c.n] || []).map(x => { if (!x.op) return { f: x.n, inn: x.inn }; const f = D.FO.find(f => f.op === x.op && f.key === x.P.join(',')); return f && { f: f.nn, inn: x.inn }; }).filter(Boolean); cls.set(c.n, { M, dvt: !!(c.dtor && c.dtor.vt), dov: !!(c.dtor && c.dtor.ov), fr, frc: c.frc || [] }); }
  return { cls, ren, refs: new Set([...o.info.refs].map(n => n.replace(/^.*\./, ''))), imp: new Set(o.info.impAs || []), os: new Map(D.FO.filter(f => f.os).map(f => [f.nn, f.os])) }; };
const PP2 = { '||': 1, 'ILI': 1, '&&': 2, 'I': 2, '==': 6, '!=': 6, '=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, 'DIV': 10, 'MOD': 10 };
function up(code, lang, MT, K) {
  const PS = lang === 'pseudo', TH = PS ? 'ovaj' : 'this', NEW = () => { const T = K.toks(code, lang); return { T, S: j => (T[j] ? T[j].s : '') }; };
  const back1 = (T, j) => { // početak izraza koji završava tokenom j
    const S = j => (T[j] ? T[j].s : ''); for (;;) { while (/^[)\]]$/.test(S(j))) { const o = S(j) === ')' ? '(' : '[', c = S(j); let d = 0; while (j >= 0) { if (S(j) === c) d++; else if (S(j) === o && !--d) break; j--; } if (j > 0 && (/^[)\]]$/.test(S(j - 1)) || T[j - 1].k === 'id' && !/^(return|vrati|ispis|izlaz|je|onda|if|while|for|dok|ako|ulaz|I|ILI|ne|DIV|MOD|do|=)$/i.test(S(j - 1)))) j--; else return j; } if (/^(\.|->|::)$/.test(S(j - 1))) { j -= 2; continue; } if (/^(new|novi)$/.test(S(j - 1))) j--; return j; } };
  const P0 = K.parse(code, lang), C = P0.C, chain = c => { const L = []; for (let x = c; x && !L.includes(x); x = x.base ? C.get(x.base.n) : null) L.push(x); return L; }, inC = p => [...C.values()].find(c => p > c.b && p < c.e) || null;
  const has = (c, n) => c.F.some(f => f.n === n) || c.SF.some(f => f.n === n) || c.M.some(m => m.n === n);
  // klasa u čijem je tijelu mjesto p (i za metode izvan klase)
  const ownC = p => { for (const c of C.values()) if (p > c.b && p < c.e) return c; for (const c of C.values()) for (const m of [...c.M, ...c.cts, ...(c.dtor ? [c.dtor] : [])]) if (m.out && p >= m.out.a && p < m.out.e) return c; return null; };
  const step = f => { for (let g = 0; g < 2000; g++) { const { T, S } = NEW(), E = f(T, S); if (!E) return; code = cut(code, E); } };
  // 1. privremeni objekti: Tocka _temp1 = a.zbroj(b); … _temp1 …
  step((T, S) => { for (let i = 0; i < T.length; i++) if (/^_temp\d+$/.test(S(i))) { const v = S(i), ds = [], us = []; T.forEach((t, j) => { if (t.s === v) us.push(j); }); let ini = -1; for (const j of us) if (/^[=(]$/.test(S(j + 1)) && (C.has(S(j - 1)) || /^[;{},]$/.test(S(j - 1)) || /^(početak|pocetak|onda|else|inače|činiti)$/i.test(S(j - 1)))) { ini = j; break; }
      const E = []; const line = (a, b) => { let p = T[a].i, q = T[b].e; const l = code.lastIndexOf('\n', p - 1) + 1, r = code.slice(q).match(/^[ \t]*(?=\n|$)/); if (/^[ \t]*$/.test(code.slice(l, p)) && r) { p = Math.max(0, l - 1); q += r[0].length; } else while (/[ \t]/.test(code[q] || '')) q++; E.push([p, q, '']); };
      for (const j of us) if (j !== ini && /^[;,]$/.test(S(j + 1)) && (C.has(S(j - 1)) || S(j - 1) === ',')) { let h = j; while (h > 0 && !/^[;{}]$/.test(S(h - 1)) && !/^po[čc]etak$/i.test(S(h - 1)) && S(h) !== '(') h--; if (!C.has(S(h))) continue; ds.push(j); if (S(j - 1) === ',') E.push([T[j - 1].i, T[j].e, '']); else if (S(j + 1) === ',') E.push([T[j].i, T[j + 2].i, '']); else line(h, j + 1); }
      if (ini < 0) { if (E.length) return E; continue; } const c = C.has(S(ini - 1)) ? S(ini - 1) : null; let z = ini; while (T[z] && S(z) !== ';') { if ('([{'.includes(S(z))) z = clo(T, z); z++; } let x = S(ini + 1) === '=' ? code.slice(T[ini + 2].i, T[z - 1].e) : (c || '') + code.slice(T[ini + 1].i, T[z - 1].e);
      const rest = us.filter(j => j !== ini && !ds.includes(j)); line(c ? ini - 1 : ini, z); const G = grammar(T, PS), nx = S(ini + 1) === '=' ? G.ex(ini + 2, 1) : null, simple = !nx || /^(id|call|mem|idx|paren|lit)$/.test(nx.k); for (const j of rest) E.push([T[j].i, T[j].e, simple || /^[(,=]$/.test(S(j - 1)) && /^[),;]$/.test(S(j + 1)) ? x : '(' + x + ')']); return E; } return null; });
  // 2. atribut osnovne klase: k._public_Lik.ispis() → k.ispis() ili k.Lik::ispis()
  step((T, S) => { for (let i = T.length - 1; i >= 0; i--) { if (!/^_public_./.test(S(i)) || !C.has(S(i).slice(8))) continue; let a = i, z = i; while (/^(\.|->)$/.test(S(a - 1)) && /^_public_./.test(S(a - 2)) && C.has(S(a - 2).slice(8))) a -= 2; const X = C.get(S(z).slice(8)), path = []; for (let j = a; j <= z; j += 2) path.push(S(j).slice(8)); if (S(z + 1) === '(' ) return [[T[z].i, T[z].e, S(z).slice(8)]];
      const dot = /^(\.|->)$/.test(S(a - 1)) ? S(a - 1) : '', rb = dot ? back1(T, a - 2) : -1; let R = null; const own = ownC(T[a].i);
      if (!dot || rb === a - 2 && S(rb) === TH) R = own; else if (rb === a - 2) { const n = S(rb), D = K.scan(code, lang, true).D.find(d => d.name === n && (d.i === T[rb].i || d.uses.includes(T[rb].i))), q = D && [...C.keys()].find(c => new RegExp(NI + c + NE, 'u').test(String(D.ty))); R = q && C.get(q); }
      const fits = c => { const L = chain(c).slice(1).map(x => x.n); return path.every((n, k) => L[k] === n); }; if (!R || !fits(R)) R = [...C.values()].filter(fits).sort((x, y) => chain(x).length - chain(y).length)[0]; const mb = /^(\.|->)$/.test(S(z + 1));
      if (mb) { const n = S(z + 2), L = R ? chain(R) : [], hid = L.slice(0, Math.max(0, L.indexOf(X))).some(c => has(c, n)); return [[T[a].i, T[z + 2].i, hid && !/^zbv_/.test(n) ? X.n + '::' : '']]; }
      const amp = (dot ? S(rb - 1) : S(a - 1)) === '&' && (T[(dot ? rb : a) - 2] || { k: 'op' }).k === 'op' && !/^[)\]]$/.test(S((dot ? rb : a) - 2)) || (dot ? S(rb - 1) : S(a - 1)) === '&' && /^(return|vrati)$/i.test(S((dot ? rb : a) - 2));
      if (!dot) return amp ? [[T[a - 1].i, T[z].e, TH]] : [[T[a].i, T[z].e, '*' + TH]]; if (dot === '.') return [[T[a - 1].i, T[z].e, '']]; const o = code.slice(T[rb].i, T[a - 2].e); return amp ? [[T[rb - 1].i, T[z].e, o]] : [[T[rb].i, T[z].e, '*' + o]]; } return null; });
  code = code.replace(/(?<=(?:\.|->)|(?<![\p{L}\p{N}_]))zbv_(?=[\p{L}\p{N}_]+\()/gu, (w, i) => (/(?:^|[;{}]\s*|\n)(?:[^\n;{}()=]*[\p{L}\p{N}_*&>]\s+\**|[^\n;{}()=]*::)$/u.test(code.slice(Math.max(0, i - 200), i)) && !/(?:return|vrati|ispis|izlaz|je|do|I|ILI|NE|DIV|MOD|<<|,)\s*$/.test(code.slice(0, i)) ? w : ''));
  // 3. (Lik *)q → q
  step((T, S) => { for (let i = T.length - 1; i >= 0; i--) if (S(i) === '(' && C.has(S(i + 1)) && S(i + 2) === '*' && S(i + 3) === ')' && !(T[i - 1] && T[i - 1].k === 'id' && !/^(return|vrati|ispis|izlaz)$/i.test(S(i - 1))) && T[i + 4] && !/^[;,)]$/.test(S(i + 4)) && !T[i].no) { const X = C.get(S(i + 1)); if (![...C.values()].some(c => c !== X && chain(c).includes(X))) continue; const n = S(i + 4); let R = null; if (n === TH) R = ownC(T[i].i); else if (/^(new|novi)$/.test(n)) R = C.get(S(i + 5)); else { const D = K.scan(code, lang, true).D.find(d => d.name === n && d.uses.includes(T[i + 4].i)), q = D && [...C.keys()].find(c => new RegExp(NI + c + NE, 'u').test(String(D.ty))); R = q && C.get(q); if (q && (/^(\.|->)$/.test(S(i + 5)))) R = null; } if (R && !chain(R).includes(X)) continue; const E = [[T[i].i, T[i + 4].i, '']]; if (S(i - 1) === '(' && S(i + 5) === ')' && !(T[i - 2] && T[i - 2].k === 'id' && !/^(return|vrati)$/i.test(S(i - 2)))) E.push([T[i - 1].i, T[i - 1].e, ''], [T[i + 5].i, T[i + 5].e, '']); return E; } return null; });
  // 4. funkcije koje vraćaju referencu
  const RF = MT.refs, pw = /^(return|vrati|ispis|izlaz|ulaz|je|onda|I|ILI|ne|DIV|MOD|do|else|ina[čc]e|[čc]initi|po[čc]etak)$/i; { const { T, S } = NEW(), E = [], G = grammar(T, PS), hd = new Set();
    const FL = []; { let d = 0; for (let j = 0; j < T.length; j++) { if (RF.has(S(j)) && S(j + 1) === '(') { const z = clo(T, j + 1); let b = z + 1; if (S(b) === 'const') b++; if (/^[{;]$/.test(S(b)) && (S(j - 1) === '*' && (T[j - 2] || {}).k === 'id' || S(j - 1) === '::')) { hd.add(j); if (S(b) === '{') FL.push([b, clo(T, b)]); const q = S(j - 1) === '::' ? j - 3 : j - 1; if (S(q) === '*') E.push([T[q - 1].e, T[q + 1].i, ' &']); } } } }
    for (let j = 0; j < T.length; j++) { if (!RF.has(S(j)) || S(j + 1) !== '(' || hd.has(j)) continue; const z = clo(T, j + 1), a = back1(T, j), pv = S(a - 1), pu = a < 2 || T[a - 2].k === 'op' && !/^[)\]]$/.test(S(a - 2)) || pw.test(S(a - 2)); if (S(z + 1) === '->') { E.push([T[z + 1].i, T[z + 1].e, '.']); continue; } if (pv === '*' && pu) { E.push([T[a - 1].i, T[a - 1].e, '']); if (S(a - 2) === '(' && S(z + 1) === ')' && !(T[a - 3] && (T[a - 3].k === 'id' && !pw.test(S(a - 3)) || /^[)\]]$/.test(S(a - 3))))) E.push([T[a - 2].i, T[a - 2].e, ''], [T[z + 1].i, T[z + 1].e, '']); continue; } if (/^[(,=]$/.test(pv)) E.push([T[a].i, T[a].i, '&']); }
    for (const [b, e] of FL) for (let j = b; j < e; j++) if (/^(return|vrati)$/i.test(S(j)) && S(j + 1) !== ';') { let z = j + 1; while (T[z] && S(z) !== ';') { if ('([{'.includes(S(z))) z = clo(T, z); z++; } const n = G.ex(j + 1, 1); if (S(j + 1) === '&') E.push([T[j + 1].i, T[j + 1].e, '']); else if (n && n.k === 'call' && RF.has(n.f.n)) continue; else E.push([T[j + 1].i, T[j + 1].i, n && /^(bin|cond)$/.test(n.k) ? '*(' : '*'], ...(n && /^(bin|cond)$/.test(n.k) ? [[T[z - 1].e, T[z - 1].e, ')']] : [])); }
    code = cut(code, E); }
  // 5. više metoda istog imena
  if (MT.ren.size) { const { T, S } = NEW(); code = cut(code, T.filter((t, j) => t.k === 'id' && MT.ren.has(t.s) && S(j + 1) === '(').map(t => [t.i, t.e, MT.ren.get(t.s)])); }
  // 6. operatori
  const isH = (T, S, j) => { const z = clo(T, j + 1); let b = z + 1; if (S(b) === 'const') b++; return S(b) === '{' && !/^(if|while|for)$/.test(S(j)) || S(b) === ';' && T[j - 1] && (T[j - 1].k === 'id' && !pw.test(S(j - 1)) || S(j - 1) === '*' && (T[j - 2] || {}).k === 'id' && !pw.test(S(j - 2)) && S(j - 3) !== '=' || S(j - 1) === '&' && (T[j - 2] || {}).k === 'id' && !pw.test(S(j - 2))) || PS && /^funkcija$/i.test(S(j - 1)) || S(j - 1) === '::' && S(b) === '{'; };
  const top = (T, a, b) => { let d = 0, m = 99, u = false; for (let j = a; j <= b; j++) { const s = T[j].s; if ('([{'.includes(s)) d++; else if (')]}'.includes(s)) d--; else if (!d) { const bin = j > a && !(T[j - 1].k === 'op' && !/^[)\]]$/.test(T[j - 1].s)) && PP2[T[j].k === 'id' ? (PS ? s : '') : s]; if (bin && !(T[j].k === 'id' && !/^(ILI|I|DIV|MOD)$/.test(s))) m = Math.min(m, bin); else if (/^[?:]$/.test(s)) m = 0; else if (j === a && (/^[-!*&]$/.test(s) || /^ne$/.test(s))) u = true; } } return m === 99 && u ? 11 : m; };
  step((T, S) => { for (let j = T.length - 1; j >= 0; j--) { if (T[j].k !== 'id' || S(j + 1) !== '(' || S(j - 1) === '::' || isH(T, S, j)) continue; const o = opOf(S(j)); if (!o || /^(<<|>>)$/.test(o.op)) continue; const z = clo(T, j + 1), G = grammar(T, PS), A = []; { let q = j + 2, d = 0, h = q; for (; q <= z; q++) { if (q === z || S(q) === ',' && !d) { if (q > h) A.push([h, q - 1]); h = q + 1; } else if ('([{'.includes(S(q))) d++; else if (')]}'.includes(S(q))) d--; } }
      let a = j, L, l0 = 99; const tx = ([p, q]) => code.slice(T[p].i, T[q].e); if (o.c && !/^(\.|->)$/.test(S(j - 1))) { L = tx(A[0]); l0 = top(T, ...A[0]); A.shift(); } else if (/^(\.|->)$/.test(S(j - 1))) { a = back1(T, j); L = code.slice(T[a].i, T[j - 2].e); if (S(j - 1) === '->') { L = '*' + L; l0 = 11; } else if (S(a) === '(' && clo(T, a) === j - 2) { L = L.slice(1, -1); l0 = top(T, a + 1, j - 3); } } else { L = '*' + TH; l0 = 11; }
      const w = (t, need) => (need ? '(' + t + ')' : t), op = o.op, asn = /^(=|[-+*\/%]=)$/.test(op) && op !== '==' && !/^[<>!]=$/.test(op); let p, x; const Rr = A[0] && tx(A[0]), rp = A[0] ? top(T, ...A[0]) : 99;
      if (op === '[]') { p = 20; x = w(L, l0 < 12) + '[' + Rr + ']'; } else if (/^(\+\+|--)$/.test(op)) { const pt = /_post/.test(o.k); p = pt ? 20 : 11; x = pt ? w(L, l0 < 12) + op : op + w(L, l0 < 11); } else if (o.k === 'negative') { p = 11; x = '-' + w(L, l0 <= 11); } else if (op === '!') { p = 11; x = (PS ? 'ne ' : '!') + w(L, l0 <= 11); } else if (asn) { p = 0.5; x = L + ' ' + op + ' ' + Rr; } else { p = PP2[op]; x = w(L, l0 < p) + ' ' + op + ' ' + w(Rr, rp <= p); }
      const pv = S(a - 1), nx = S(z + 1), pk = T[a - 1], bn = t => PP2[t], pb = pk && (pk.k === 'op' || PS && /^(I|ILI|DIV|MOD)$/.test(pv)) ? bn(pv) : 0, un = pk && (/^(!|&|~)$/.test(pv) || /^[-*]$/.test(pv) && (!T[a - 2] || T[a - 2].k === 'op' && !/^[)\]]$/.test(S(a - 2)) || pw.test(S(a - 2))) || PS && /^ne$/i.test(pv));
      const need = p < 20 && (un ? p <= 11 && !(p === 11) : asn ? /^[-+*\/%<>]$|^(==|!=|<=|>=|<<|>>|&&|\|\|)$/.test(pv) || false : pb && pv !== '=' && pb >= p) || p < 20 && /^(\.|->|\[|\+\+|--)$/.test(nx) || p < 11 && !asn && nx !== '=' && (T[z + 1] && T[z + 1].k === 'op' || /^(I|ILI|DIV|MOD)$/.test(nx)) && bn(nx) > p || asn && T[z + 1] && T[z + 1].k === 'op' && bn(nx) && nx !== '=';
      return [[T[a].i, T[z].e, w(x, need)]]; } return null; });
  // 7. ispis i učitavanje objekata, spajanje podijeljenih naredbi
  { const { T, S } = NEW(), E = []; for (let j = 0; j < T.length; j++) { const o = T[j].k === 'id' && S(j + 1) === '(' && opOf(S(j)); if (!o || !/^(<<|>>)$/.test(o.op) || isH(T, S, j)) continue; const z = clo(T, j + 1), io = o.op === '<<'; E.push([T[j].i, T[j + 1].e, (PS ? (io ? 'ispis ' : 'ulaz ') : (io ? 'cout << ' : 'cin >> ')) + '\u0003'], [T[z].i, T[z].e, '']); } if (E.length) { code = cut(code, E);
      const re = PS ? /(\n[ \t]*)(ispis|ulaz) ([^\n;]*(?:"[^"\n]*"[^\n;]*)*);\1(ispis|izlaz|ulaz)\b ?([^\n]*);(?=[ \t]*(?:\n|$))/ : /(\n[ \t]*)(cout <<|cin >>) ([^\n]*);\1(cout <<|cin >>) ([^\n]*);(?=[ \t]*(?:\n|$))/, bad = s => /;(?=(?:[^"]*"[^"]*")*[^"]*$)/.test(s); let from = 0; for (let g = 0; g < 1000; g++) { const m = re.exec(code.slice(from)); if (!m) break; const io = /^(cin|ulaz)/.test(m[2]), io2 = /^(cin|ulaz)/.test(m[4]), sep = PS ? ', ' : (io ? ' >> ' : ' << '), nl = !PS && !io && /(?:<< endl|\\n")$/.test(m[3]); if (io !== io2 || nl || bad(m[3]) || bad(m[5]) || !/\u0003/.test(m[3] + m[5])) { from += m.index + 1; continue; } code = code.slice(0, from + m.index) + m[1] + (PS ? m[4] : m[2]) + ' ' + m[3] + (m[5] ? sep + m[5] : '') + ';' + code.slice(from + m.index + m[0].length); } code = code.replace(/\u0003/g, ''); } }
  // 8. virtualne metode, prijatelji, zadana dodjela
  { const P = K.parse(code, lang), E = []; for (const c of P.C.values()) { const q = MT.cls.get(c.n); if (!q) continue; const pos = m => { if (!PS) return m.a; const w = code.slice(m.a).match(/^(?:javn|privatn|za[šs]ti[ćc]en)\p{L}+\s+/iu); return m.a + (w ? w[0].length : 0); };
      for (const m of c.M) { const v = q.M.get(m.n) || q.M.get(m.n.replace(/^operator(?=\W)/, 'operator_')) || [...q.M].filter(([k, v]) => MT.ren.get(k) === m.n && k === m.n + (m.P.length ? '_' + m.P.map(K.tkey).join('_') : '') + (/_const$/.test(k) ? '_const' : '')).map(x => x[1])[0]; const kill = m => { if (!m.out) return; let e = m.out.e; while (/\s/.test(code[e] || '')) e++; E.push([m.out.a, e, '']); }; if (m.n === 'operator_assign' && MT.imp.has(c.n) || /^zbv_/.test(m.n)) { kill(m); let e = m.e, a = m.a; while (/\s/.test(code[a - 1])) a--; while (/[ \t]/.test(code[e] || '')) e++; E.push([a, e, '']); continue; } if (!v) continue; if (v.vt || v.pv) E.push([pos(m), pos(m), PS ? (v.pv ? 'apstraktna ' : 'virtualna ') : 'virtual ']); if (v.ov) { if (PS) E.push([pos(m), pos(m), 'nadjačana ']); else { const w = code.slice(m.vx).match(/^\s*const(?!\w)/); E.push([m.vx + (w ? w[0].length : 0), m.vx + (w ? w[0].length : 0), ' override']); } } if (v.pv) { kill(m); const w = code.slice(m.vx).match(/^\s*const(?!\w)/), a = m.vx + (w ? w[0].length : 0); E.push([a, m.e, (PS ? '' : ' = 0') + ';']); } }
      if (c.dtor && q.dvt) E.push([pos(c.dtor), pos(c.dtor), PS ? 'virtualni ' : 'virtual ']);
      // prijatelji
      const T = P.T, H = heads(T, code, PS).filter(h => T[h.j].i > c.a || true), L = []; for (const f of q.frc) L.push((PS ? 'prijateljska klasa ' : 'friend class ') + f + ';'); const PF = PS ? 'prijateljska ' : 'friend ', cp = (a, b) => code.slice(a, b);
      for (const f of q.fr) { const h = H.find(h => h.n === f.f); if (!h) continue; let a = T[PS && h.h && /^(funkcija|potprogram)$/i.test(T[h.h - 1].s) ? h.h - 1 : h.h].i; if (f.inn && q.fr1 !== f && !MT.used) { let e = T[h.e].e; while (/\s/.test(code[e] || '')) e++; E.push([a, e, '']); L.push(PF + cp(a, T[h.e].e).replace(/\n(?=[^\n])/g, '\n    ')); } else L.push(PF + cp(a, T[h.z].e) + ';'); }
      if (L.length) { let e = c.e; while (/\s/.test(code[e - 1])) e--; const pub = PS || c.kw === 'struct' || !/(?:^|\n)\s*(?:private|protected):(?![\s\S]*\n\s*public:)/.test(code.slice(c.b, c.e)); E.push([e, e, '\n\n' + L.map(l => '    ' + l).join('\n\n')]); } }
    code = cut(code, E).replace(/\n{3,}/g, '\n\n'); }
  // 9. nazivi operatora u zaglavljima
  { const { T, S } = NEW(), E = []; for (let j = 0; j < T.length; j++) { if (T[j].k !== 'id' || S(j + 1) !== '(') continue; const o = opOf(S(j)); if (!o) continue; const z = clo(T, j + 1); let b = z + 1; if (S(b) === 'const') b++;
      if (/^(<<|>>)$/.test(o.op) && !PS) { const os = MT.os.get(S(j)) || (o.op === '<<' ? 'os' : 'is'), st = o.op === '<<' ? 'ostream' : 'istream', q = S(j - 1) === 'void' ? j - 1 : j; E.push([T[q].i, T[j + 1].e, st + ' &operator' + o.op + '(' + st + ' &' + os + ', ']); if (S(b) === '{') { const y = clo(T, b); for (let k = b; k < y; k++) { if (S(k) === (o.op === '<<' ? 'cout' : 'cin')) E.push([T[k].i, T[k].e, os]); if (S(k) === 'return' && S(k + 1) === ';') E.push([T[k].i, T[k].e, 'return ' + os]); } const l = code.lastIndexOf('\n', T[y].i), ind = code.slice(l + 1, T[y].i); E.push([l, l, '\n' + ind + '    return ' + os + ';']); } continue; }
      E.push([T[j].i, T[j].e, 'operator' + o.op]); if (/_post/.test(o.k)) E.push([T[j + 1].e, T[z].i, PS ? 'cijeli' : 'int']); }
    code = cut(code, E); }
  return code;
}
// najave metoda u C++-u i pseudokodu nisu potrebne
const unpro = (code, M) => { for (const c of M) code = code.replace(new RegExp('(?:^|\\n)[\\p{L}_][^\\n;{}=()]*' + NI + '_' + c.n + '_[' + UW + ']+\\([^;{}\\n]*\\);(?=\\n)', 'gu'), w => (/^\n(?:return|vrati)/.test(w) ? w : '')); return code; };
// C: ono čega u jeziku nema piše se u komentar uz funkciju
const REFOP = /^(index|assign|\w+_assign|inc|dec)$/;
function noteC(code, o, toks) {
  const T = toks(code, 'c'), E = [], N = new Map(), add = (f, t) => N.set(f, (N.get(f) || '') + ' /* ' + t + ' */'), cl = [...o.D.C0.values()]; for (const n of o.info.impAs || []) add('_' + n + '_operator_assign', 'zadani operator='); for (const c of cl) if (c.isV && !c.cts.length) add('_' + c.n + '_constructor', 'zadani konstruktor');
  for (const c of cl) for (const m of c.M) if (o.info.refs.has(c.n + '.' + m.nn) && !(m.op && REFOP.test(m.nn.replace(/^operator_/, '')))) add('_' + c.n + '_' + (m.acc !== 'public' ? m.acc + '_' : '') + m.nn, 'referenca'); for (const n of o.info.refs) if (!n.includes('.') && !(opOf(n) && REFOP.test(opOf(n).k))) add(n, 'referenca');
  const MT = meta(o); for (const [n, q] of MT.cls) { for (const f of q.fr) add(f.f, 'friend ' + n); if (q.frc.length) { const m = new RegExp('\\}\\s*' + n + ';', 'u').exec(code); if (m) E.push([m.index + m[0].length, m.index + m[0].length, ' /* ' + q.frc.map(f => 'friend class ' + f).join(', ') + ' */']); } }
  for (const h of heads(T, code, false)) { const t = N.get(h.n) || N.get(h.n.replace(/^_string_/, '')) || N.get(h.n.replace(/(_(?:private_|protected_)?)string_/, '$1')); if (t) E.push([T[h.z].e, T[h.z].e, t]); } return cut(code, E);
}
// C → zapis sa strukturama bez tablica virtualnih metoda; podaci o operatorima, nasljeđivanju i prijateljima
function cUp(code, toks) {
  const m0 = [...code.replace(/\/\*[^\n]*?\*\//g, w => w.replace(/[{}]/g, ' ')).matchAll(/\btypedef\s+struct\s+_([\p{L}\p{N}_]+)\s*\{[^{}]*\}\s*\1\s*;/gu)].map(m => m[1]).filter(n => !/_vtable$/.test(n)), CL = new Map(m0.map(n => [n, { M: new Map(), dvt: false, dov: false, fr: [], frc: [] }])), MT = { cls: CL, ren: new Map(), refs: new Set(), imp: new Set(), os: new Map() }; if (!CL.size) return null;
  const mk = (n, k) => { const q = CL.get(n); if (!q.M.has(k)) q.M.set(k, {}); return q.M.get(k); }, clsOf = f => [...CL.keys()].filter(n => f.startsWith('_' + n + '_')).sort((a, b) => b.length - a.length)[0], bare = (f, c) => f.slice(c.length + 2).replace(/^(?:private_|protected_)?(?:string_)?/, '');
  let on = /_public_[\p{L}]|_operator_|\/\* (?:referenca|friend )/u.test(code) || self.ZKlase.rkl(code.replace(/^.*\b_[\p{L}\p{N}_]+_[\p{L}\p{N}_]+\(.*$/gmu, ''), [...CL.keys()]);
  code = code.replace(/(\}\s*([\p{L}\p{N}_]+);) \/\* (friend class [^*]*) \*\//gu, (w, a, n, l) => { if (CL.has(n)) CL.get(n).frc.push(...l.split(',').map(x => x.trim().slice(13))); return a; });
  { const T = toks(code, 'c'), E = []; for (const h of heads(T, code, false)) { const a = T[h.z].e, t = code.slice(a, T[h.b].i), c = clsOf(h.n), n0 = h.n.replace(/^_string_/, ''); const st = t.replace(/ ?\/\* (referenca|zadani operator=|friend ([\p{L}\p{N}_]+)) \*\//gu, (w, k, f) => { if (k === 'referenca') MT.refs.add(c && T[h.z - 1] && code.slice(T[h.o].i, a).includes('_this') ? bare(h.n, c) : n0); else if (f) { if (CL.has(f)) CL.get(f).fr.push({ f: n0 }); } else MT.imp.add(c); return ''; }); if (st !== t) E.push([a, T[h.b].i, st]); const o = c && opOf(h.n.replace(new RegExp('^_' + c + '_(?:private_|protected_)?'), '')); if (o && REFOP.test(o.k) && /\*\s*$/.test(h.ret)) MT.refs.add(code.slice(T[h.o].i, a).includes('_this') ? bare(h.n, c) : n0); }
    code = cut(code, E); }
  // više metoda istog imena
  { const T = toks(code, 'c'), G = new Map(), ty = p => { let t = p.replace(/\/\*[\s\S]*?\*\//g, '').trim(), n = (t.match(/([\p{L}_][\p{L}\p{N}_]*)\s*((?:\[[^\]]*\]\s*)*)$/u) || []); t = t.slice(0, n.index).trim().replace(/\b(?:const|struct)\b\s*/g, ''); if (/^_string_/.test(n[1]) && /^char/.test(t)) return 'string'; if (/^_ref_/.test(n[1])) t = t.replace(/\*\s*$/, ''); return (t.trim() + (n[2] || '').replace(/\[[^\]]*\]/g, '*').trim()).trim(); };
    for (const h of heads(T, code, false)) { const c = clsOf(h.n); if (!c) continue; const A = []; let d = 0, q = h.o + 1; for (let j = q; j <= h.z; j++) if (j === h.z || T[j].s === ',' && !d) { if (j > q) A.push(code.slice(T[q].i, T[j - 1].e)); q = j + 1; } else if ('([{'.includes(T[j].s)) d++; else if (')]}'.includes(T[j].s)) d--; const st = !/_this$/.test(A[0] || ''), n = bare(h.n, c), k = K0({ P: (st ? A : A.slice(1)).map(p => ({ ty: ty(p) })) }); (G.get(c) || G.set(c, []).get(c)).push({ n, k, cst: /^const/.test(A[0] || '') }); }
    for (const L of G.values()) for (const x of L) { if (opOf(x.n) || /^(constructor|destructor|create|new|delete|copy|static)/.test(x.n)) continue; const b = [x.n.replace(/_const$/, ''), x.n].map(n => (x.k && n.endsWith('_' + x.k) ? n.slice(0, -x.k.length - 1) : !x.k && n !== x.n ? n : null)).find(b => b); if (b && L.filter(y => y !== x && (y.n === b || y.k && (y.n === b + '_' + y.k || y.n === b + '_' + y.k + '_const') || y.n === b + '_const')).length) { MT.ren.set(x.n, b); on = true; } } }
  // tablice virtualnih metoda
  const VT = new Map(); code = code.replace(/typedef struct _([\p{L}\p{N}_]+)_vtable\s*\{([^{}]*)\}\s*_\1_vtable;\s*/gu, (w, n, b) => { VT.set(n, [...b.matchAll(/([^;]*?)\(\*([\p{L}\p{N}_]+)\)\(([^;]*)\);/gu)].map(m => ({ ret: m[1].trim(), n: m[2], P: m[3], c: (m[3].match(/struct _([\p{L}\p{N}_]+)/u) || [])[1] }))); return ''; });
  if (VT.size) { on = true; const L = [...VT.values()].flat(), D = new Set(heads(toks(code, 'c'), code, false).map(h => h.n)); code = code.replace(/(?:^|\n)struct _[\p{L}\p{N}_]+;(?=\n)/gu, '').replace(/(?:^|\n)const _[\p{L}\p{N}_]+_vtable _[\p{L}\p{N}_]+_virtual\s*=\s*\{[^{}]*\};(?=\n)/gu, '').replace(/\n[ \t]*const _[\p{L}\p{N}_]+_vtable \*_vptr;/gu, '').replace(/\n[^\n;{}]*_vptr = &_[\p{L}\p{N}_]+_virtual;/gu, '');
    const fn = s => { for (const a of ['', 'private_', 'protected_']) for (const q of ['', 'string_']) { const f = '_' + s.c + '_' + a + q + s.n; if (D.has(f)) return f; } return null; }; const miss = new Map(), used = new Set();
    for (const s of L) { if (s.n === 'destructor') { CL.get(s.c).dvt = true; continue; } if (!CL.has(s.c)) continue; mk(s.c, s.n).vt = true; let f = fn(s); if (!f) { f = '_' + s.c + '_' + (/^(?:const )?char\s*\*$/.test(s.ret) ? 'string_' : '') + s.n; mk(s.c, s.n).pv = true; miss.set(s, f); } s.f = f; for (const n of CL.keys()) if (n !== s.c && [...D].some(g => g.replace(/_(?:private_|protected_)?(?:string_)?(?=[^_]*$)/, '_') === '_' + n + '_' + s.n || clsOf(g) === n && bare(g, n) === s.n)) { let up = n, ok = false; for (let i = 0; i < 9 && up; i++) { up = (code.match(new RegExp('typedef struct _' + up + '\\s*\\{[^{}]*?_public_([\\p{L}\\p{N}_]+);', 'u')) || [])[1]; if (up === s.c) { ok = true; break; } } if (ok) mk(n, s.n).ov = true; } }
    for (let g = 0; g < 300; g++) { const T = toks(code, 'c'), S = j => (T[j] ? T[j].s : ''); let j = -1; T.forEach((t, i) => { if (t.s === '_vptr' && S(i + 1) === '->' && S(i + 3) === '(') j = i; }); if (j < 0) break; const z = clo(T, j + 3); let a = j - 2; for (;;) { while (/^[)\]]$/.test(S(a))) { const c = S(a), o = c === ')' ? '(' : '['; let d = 0; while (a >= 0) { if (S(a) === c) d++; else if (S(a) === o && !--d) break; a--; } if (T[a - 1] && T[a - 1].k === 'id' && !/^return$/.test(S(a - 1))) a--; else break; } if (/^(\.|->)$/.test(S(a - 1))) { a -= 2; continue; } break; }
      const s = L.find(x => x.n === S(j + 2)); code = code.slice(0, T[a].i) + (s && s.n === 'destructor' ? '_' + s.c + '_destructor' : s && s.c ? (used.add(s), s.f.slice(0, -s.n.length) + 'zbv_' + s.n) : S(j + 2)) + code.slice(T[j + 2].e); if (z < 0) break; }
    // apstraktne metode: privremeno tijelo
    for (const s of used) if (!miss.has(s)) miss.set(s, null); for (const [s, f0] of [...miss].reverse()) for (const f of [used.has(s) && s.f.slice(0, -s.n.length) + 'zbv_' + s.n, f0].filter(Boolean)) { const nx = L.slice(L.indexOf(s) + 1).find(x => x.c === s.c && x.f && D.has(x.f)), T = toks(code, 'c'), H = heads(T, code, false).filter(h => clsOf(h.n) === s.c); let at; const hn = nx && H.find(h => h.n === nx.f); if (hn) at = T[hn.h].i; else { const q = H.filter(h => /_(constructor|copy|destructor)/.test(h.n)); if (q.length) { const l = q[q.length - 1]; at = T[l.e].e; while (/\s/.test(code[at] || '')) at++; } else { const k = new RegExp('\\}\\s*' + s.c + ';', 'u').exec(code); at = k.index + k[0].length; while (/\s/.test(code[at] || '')) at++; } }
      const r = s.ret, isC = CL.has(r); code = code.slice(0, at) + r + (/\*$/.test(r) ? '' : ' ') + f + '(' + s.P.replace(/\bstruct _/g, '') + ')\n{\n' + (r === 'void' ? '' : isC ? '    ' + r + ' _t;\n    return _t;\n' : '    return ' + (/char\s*\*$/.test(r) ? '""' : /\*$/.test(r) ? 'NULL' : '0') + ';\n') + '}\n\n' + code.slice(at); }
  }
  return on ? { code: code.replace(/\n{3,}/g, '\n\n').replace(/^\n+/, ''), MT } : null;
}
const K0 = m => m.P.map(p => self.ZKlase.tkey(p)).join('_');
self.ZOop = { noteC, cUp, unpro, runC, up, meta, opOf, down, grammar, OPN, NOP, cut, clo, back, pre, post, vtC, heads, tyx };
})();
