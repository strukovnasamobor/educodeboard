/* lst.js – liste promjenjive duljine (append, push, ArrayList, List) i funkcije nad tekstom (split, upper, replace …)
   iz Pythona, Jave, C#-a i JavaScripta. Program se čita u zajedničko stablo, odrede se tipovi i zapiše se kao C++ s vector i string,
   a dyn.js ga dalje prevodi u ostale jezike. */
(() => {
'use strict';
const bad = (m, l) => { const e = new Error(m + (l ? ' (redak ' + l + ')' : '')); e.lst = true; throw e; };
const T = (k, e) => (e !== undefined ? { k, e } : { k }), INT = T('int'), DBL = T('dbl'), BOOL = T('bool'), CHR = T('chr'), STR = T('str'), VOID = T('void'), vec = e => ({ k: 'vec', e: e || null });
const isV = t => !!t && t.k === 'vec', isN = t => !!t && /^(int|dbl|bool)$/.test(t.k), isTx = t => !!t && /^(str|chr)$/.test(t.k);
const same = (a, b) => a === b || !!a && !!b && a.k === b.k && (a.k !== 'vec' || same(a.e, b.e)) && (a.k !== 'tup' || a.ts.length === b.ts.length && a.ts.every((x, k) => same(x, b.ts[k])));
const isT = t => !!t && t.k === 'tup', tupT = ts => ({ k: 'tup', ts });
function join(a, b, l) {
  if (!a) return b; if (!b) return a; if (same(a, b)) return a;
  if (isV(a) && isV(b)) return vec(join(a.e, b.e, l));
  if (isT(a) && isT(b)) return a.ts.length === b.ts.length ? tupT(a.ts.map((x, k) => join(x, b.ts[k], l))) : bad('n-torke u istoj listi ili varijabli nemaju jednak broj vrijednosti', l);
  if (isN(a) && isN(b)) return a.k === 'dbl' || b.k === 'dbl' ? DBL : INT;
  if (isTx(a) && isTx(b)) return STR; if (a.k === 'chr' && b.k === 'int' || a.k === 'int' && b.k === 'chr') return a;
  return bad('ista varijabla ili lista sadrži vrijednosti različitih vrsta (' + tn(a) + ', ' + tn(b) + ')', l);
}
const tn = t => (!t ? '?' : { int: 'cijeli broj', dbl: 'decimalni broj', bool: 'logička vrijednost', chr: 'znak', str: 'tekst', void: 'bez vrijednosti', vec: 'lista', tup: 'n-torka' }[t.k]);
const op = (n, a, l, x) => ({ k: 'op', n, a, l, ...x }), num = (v, l) => ({ k: 'num', s: String(v), l }), str = (v, l) => ({ k: 'str', v, l });
const CMPO = /^(==|!=|<|>|<=|>=)$/;
const unesc = s => s.replace(/\\(u\{[\da-fA-F]+\}|u[\da-fA-F]{4}|x[\da-fA-F]{2}|\r?\n|.)/g, (m, c) => (/^u\{/.test(c) ? String.fromCodePoint(parseInt(c.slice(2, -1), 16)) : /^[ux][\da-fA-F]/.test(c) ? String.fromCharCode(parseInt(c.slice(1), 16)) : { n: '\n', t: '\t', r: '\r', 0: '\0', b: '\b' }[c] !== undefined ? { n: '\n', t: '\t', r: '\r', 0: '\0', b: '\b' }[c] : /^\r?\n$/.test(c) ? '' : c));

/* ---------- leksik ---------- */
// dijelovi teksta s vrijednostima: f"{x:.2f}", $"{x:F2}", `${x}` → [tekst | { src, spec }]
function parts(s, kind, raw) {
  const out = []; let cur = ''; const u = raw ? x => x : unesc;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && !raw) { cur += s.slice(i, i + 2); i++; continue; }
    if (kind === 'js' ? c === '$' && s[i + 1] === '{' : c === '{') {
      if (kind !== 'js' && s[i + 1] === '{') { cur += '{'; i++; continue; }
      let d = 0, j = i + (kind === 'js' ? 2 : 1), q = '', sp = -1; const a = j;
      for (; j < s.length; j++) { const z = s[j]; if (q) { if (z === '\\') j++; else if (z === q) q = ''; continue; } if (/["'`]/.test(z)) q = z; else if ('([{'.includes(z)) d++; else if (z === '}' && !d) break; else if (')]}'.includes(z)) d--; else if (z === ':' && !d && kind !== 'js' && sp < 0 && !(kind === 'cs' && /\?/.test(s.slice(a, j)))) sp = j; }
      if (cur) out.push(u(cur)); cur = ''; let src = s.slice(a, sp < 0 ? j : sp), spec = sp < 0 ? '' : s.slice(sp + 1, j), wd = '';
      if (kind === 'cs') { const w = /,\s*(-?\d+)\s*$/.exec(src); if (w) { wd = w[1]; src = src.slice(0, w.index); } }
      if (kind === 'py' && /=\s*$/.test(src) && !/[=!<>]=\s*$/.test(src)) { out.push(src); src = src.replace(/=\s*$/, ''); }
      if (kind === 'py') src = src.replace(/!s\s*$/, ''); out.push({ src, spec, wd }); i = j; continue;
    }
    if (kind !== 'js' && c === '}' && s[i + 1] === '}') { cur += '}'; i++; continue; }
    cur += c;
  }
  if (cur) out.push(u(cur)); return out;
}
function lex(code, from) {
  const PY = from === 'py', R = [], com = new Map(), blank = new Set(); let i = 0, line = 1, d = 0, bol = true; const ind = [0];
  code = code.replace(/\r/g, '').replace(/\t/g, '    '); code.split('\n').forEach((x, k) => { if (!x.trim()) blank.add(k + 1); });
  const P = (k, s, x) => R.push({ k, s, l: line, ...x }), n = code.length;
  while (i < n) {
    const c = code[i];
    if (PY && bol && !d) {
      const m = /^ */.exec(code.slice(i))[0].length, z = code[i + m]; if (z === '\n' || z === undefined) { i += m + 1; line++; continue; }
      if (z === '#') { let e = code.indexOf('\n', i); if (e < 0) e = n; com.set(line, { t: code.slice(i + m + 1, e).trim(), own: true, ind: m }); i = e + 1; line++; continue; }
      if (m > ind[ind.length - 1]) { ind.push(m); P('ind', ''); } while (m < ind[ind.length - 1]) { ind.pop(); P('ded', ''); } i += m; bol = false; continue;
    }
    if (c === '\n') { if (PY && !d && !bol) P('nl', ''); bol = PY && !d; i++; line++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (PY && c === '\\' && code[i + 1] === '\n') { i += 2; line++; continue; }
    if (PY && c === '#' || !PY && c === '/' && code[i + 1] === '/') { let e = code.indexOf('\n', i); if (e < 0) e = n; const own = !R.some(t => t.l === line && !/^(ind|ded|nl)$/.test(t.k)); com.set(line, { t: code.slice(i + (PY ? 1 : 2), e).trim(), own }); i = e; continue; }
    if (!PY && c === '/' && code[i + 1] === '*') { let e = code.indexOf('*/', i); if (e < 0) e = n; const t = code.slice(i + 2, e).replace(/^\s*\*+ ?/gm, '').trim(); t.split('\n').forEach((q, k) => com.set(line + k, { t: q.trim(), own: true })); line += code.slice(i, e).split('\n').length - 1; i = e + 2; continue; }
    let m = /^([fFrRbBuU]{0,2})("""|'''|"|')/.exec(code.slice(i, i + 5));
    if (PY && m) {
      const q = m[2], a = i + m[0].length; let e = a; while (e < n && !code.startsWith(q, e)) { if (code[e] === '\\') e++; e++; } if (e >= n) bad('tekst nije zatvoren', line);
      const s = code.slice(a, e), raw = /r/i.test(m[1]); if (/f/i.test(m[1])) P('fstr', '', { p: parts(s, 'py', raw) }); else P('str', raw ? s : unesc(s)); line += s.split('\n').length - 1; i = e + q.length; continue;
    }
    if (!PY && (m = /^(\$@|@\$|\$|@)?"/.exec(code.slice(i, i + 3)))) { const a = i + m[0].length, raw = /@/.test(m[1] || ''); let e = a, dd = 0; while (e < n && (code[e] !== '"' || dd)) { if (code[e] === '\\' && !raw) e++; else if (/\$/.test(m[1] || '')) { if (code[e] === '{') dd++; else if (code[e] === '}' && dd) dd--; } e++; } const s = code.slice(a, e); if (/\$/.test(m[1] || '')) P('fstr', '', { p: parts(s, 'cs', raw) }); else P('str', raw ? s : unesc(s)); i = e + 1; continue; }
    if (!PY && c === "'") { let e = i + 1; while (e < n && code[e] !== "'") { if (code[e] === '\\') e++; e++; } const s = unesc(code.slice(i + 1, e)); P(from === 'js' ? 'str' : 'chr', s); i = e + 1; continue; }
    if (c === '`') { let e = i + 1, dd = 0; while (e < n && (code[e] !== '`' || dd)) { if (code[e] === '\\') e++; else if (code[e] === '{' && (dd || code[e - 1] === '$')) dd++; else if (code[e] === '}' && dd) dd--; e++; } const s = code.slice(i + 1, e); P('fstr', '', { p: parts(s, 'js') }); line += s.split('\n').length - 1; i = e + 1; continue; }
    if ((m = /^(?:0[xX][\da-fA-F_]+|0[bB][01_]+|(?:\d[\d_]*\.?(?:\d[\d_]*)?|\.\d+)(?:[eE][+-]?\d+)?)[fFdDmMlL]?/.exec(code.slice(i, i + 40)))) { let s = m[0].replace(/_/g, ''); if (/\.$/.test(s) && /[\w]/.test(code[i + m[0].length] || '')) s = s.slice(0, -1), m[0] = m[0].slice(0, -1); i += m[0].length; if (/^0b/i.test(s)) s = String(parseInt(s.slice(2), 2)); if (!/^0x/i.test(s)) { if (/[fFdDmM]$/.test(s)) { s = s.slice(0, -1); if (!/[.e]/i.test(s)) s += '.0'; } s = s.replace(/[lL]$/, '').replace(/\.$/, '.0').replace(/^\./, '0.'); } P('num', s); continue; }
    if ((m = /^[\p{L}_$][\p{L}\p{N}_$]*/u.exec(code.slice(i, i + 100)))) { P('id', m[0]); i += m[0].length; continue; }
    if (from === 'js' && c === '/' && (!R.length || /^[(,=:[!&|?{};]$/.test(R[R.length - 1].s) && R[R.length - 1].k === 'op')) { let e = i + 1, q = false; while (e < n && (code[e] !== '/' || q)) { if (code[e] === '\\') e++; else if (code[e] === '[') q = true; else if (code[e] === ']') q = false; e++; } const fl = /^\w*/.exec(code.slice(e + 1))[0]; P('re', code.slice(i + 1, e), { fl }); i = e + 1 + fl.length; continue; }
    const o = (PY ? ['**=', '//=', '<<=', '>>=', '**', '//', '==', '!=', '<=', '>=', '<<', '>>', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '->', ':='] : ['>>>=', '===', '!==', '...', '**=', '<<=', '>>=', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '->', '::', '**']).find(x => code.startsWith(x, i)) || c;
    if ('([{'.includes(c)) d++; if (')]}'.includes(c)) d--; P('op', o); i += o.length;
  }
  if (PY) { if (!bol) P('nl', ''); while (ind.length > 1) { ind.pop(); P('ded', ''); } } P('eof', ''); return { T: R, com, blank };
}

/* ---------- izrazi: zajedničko ---------- */
const FP = src => ({ PY: 1, src });
function parser(L, from, C) {
  const PY = from === 'py', JS = from === 'js', JV = from === 'java', CS = from === 'cs'; let i = 0; const TT = L.T;
  const tk = (o = 0) => TT[Math.min(i + o, TT.length - 1)], is = (s, o = 0) => { const t = tk(o); return t.s === s && (t.k === 'op' || t.k === 'id'); }, eat = s => (is(s) ? (i++, true) : false);
  const need = s => { if (!eat(s)) bad('očekuje se ' + s + (tk().s ? ' umjesto ' + tk().s : ''), tk().l); }, ident = () => (tk().k === 'id' ? TT[i++].s : bad('očekuje se naziv', tk().l));
  const fstr = t => ({ k: 'fstr', p: t.p.map(x => (typeof x === 'string' ? x : { e: sub(x.src, t.l), spec: x.spec, wd: x.wd })), l: t.l });
  const sub = (src, l) => { const Z = lex(src.trim(), from); Z.T.forEach(t => (t.l = l)); return parser(Z, from, C).expr(); };
  /* tipovi u Javi i C#-u */
  const TY = { int: INT, long: INT, short: INT, byte: INT, Integer: INT, Long: INT, uint: INT, ulong: INT, double: DBL, float: DBL, Double: DBL, Float: DBL, decimal: DBL, boolean: BOOL, bool: BOOL, Boolean: BOOL, char: CHR, Character: CHR, String: STR, string: STR, void: VOID, StringBuilder: STR, Object: null, var: null, dynamic: null };
  let rf = false;
  const type = () => {
    rf = false;
    while (/^(final|const|ref|out|static|public|private|protected|internal|readonly)$/.test(tk().s)) { if (is('out')) bad('out se uz liste ne prevodi', tk().l); if (is('ref')) rf = true; i++; }
    if (tk().k !== 'id') return undefined; let n = ident(); while (is('.') && tk(1).k === 'id') { i++; n = ident(); } let t;
    if (is('<')) { if (!/^(ArrayList|List|LinkedList|Vector|IList|IEnumerable|Collection)$/.test(n)) return /^(Map|HashMap|Dictionary|Set|HashSet|TreeMap|TreeSet|SortedDictionary|Stack|Queue|Deque|ArrayDeque|PriorityQueue|Tuple|KeyValuePair|Func|Function)$/.test(n) ? bad(n + ' se zasad ne prevodi', tk().l) : undefined; i++; const e = is('>') ? null : type(); if (e === undefined) return undefined; if (!eat('>')) { if (tk().s === '>>') return undefined; return undefined; } t = vec(e); }
    else if (Object.hasOwn(TY, n)) t = TY[n]; else if (/^(Scanner|BufferedReader|InputStreamReader|Random)$/.test(n)) t = T('sc'); else return undefined;
    while (is('[') && (is(']', 1) || is(',', 1))) { i++; let k = 1; while (eat(',')) k++; need(']'); while (k--) t = vec(t); } eat('?'); return t;
  };
  const tryDecl = () => { const s = i; try { const t = type(); if (t !== undefined && tk().k === 'id' && /^(=|;|,|:|in|\)|\()$/.test(tk(1).s) && !/^(in|is|instanceof)$/.test(tk().s)) return { t }; } catch (x) { if (/zasad se ne|ne prevodi/.test(x.message)) throw x; } i = s; return null; };
  const args = end => { const a = []; a.kw = {}; while (!is(end)) { if (CS && is('ref')) i++; if (PY && tk().k === 'id' && is('=', 1)) { const n = ident(); i++; a.kw[n] = expr(); } else if (PY && eat('*')) a.push({ k: 'star', e: expr(), l: tk().l }); else if (eat('...')) a.push({ k: 'star', e: expr(), l: tk().l }); else { const e = expr(); if (PY && is('for')) a.push(comp(e)); else a.push(e); } if (!eat(',')) break; } need(end); return a; };
  // new Array(n).fill(x) → [x] * n;  Array.from({ length: n }, (_, i) => x) → [x for i in range(n)]
  const arrFrom = e => {
    if (!JS) return e; const o = e.o, a = e.a, l = e.l;
    if (e.n === 'fill' && o.k === 'op' && o.n === 'newarr' && a.length === 1 && /^(num|str|bool|un|id)$/.test(a[0].k)) return { k: 'bin', op: '*', a: { k: 'list', a: [a[0]], l }, b: o.a[0], l };
    if (e.n === 'from' && o.k === 'id' && o.n === 'Array' && a[0] && a[0].k === 'lenobj') { const f = a[1]; if (!f || f.k !== 'lam' || !f.e) bad('Array.from bez jednostavne funkcije se ne prevodi', l); return { k: 'comp', e: f.e, fs: [{ vs: [f.ps[1] || '_'], it: { k: 'op', n: 'range', a: [num(0, l), a[0].e, num(1, l)], l }, c: null }], l }; }
    return e;
  };
  const comp = e => { const fs = []; const l = tk().l; while (eat('for')) { const vs = [ident()]; while (eat(',')) vs.push(ident()); need('in'); const it = or(); let c = null; while (eat('if')) { const q = or(); c = c ? { k: 'bin', op: '&&', a: c, b: q, l } : q; } fs.push({ vs, it, c }); } return { k: 'comp', e, fs, l }; };
  const lamBody = () => { if (is('{')) { const l = tk().l, b = C.block(); if (b.length === 1 && b[0].k === 'return') return { e: b[0].e }; return { b, l }; } return { e: expr() }; };
  const isLam = () => { if (tk().k === 'id' && (is('=>', 1) || is('->', 1))) return true; if (!is('(')) return false; let d = 0, j = 0; for (; tk(j).k !== 'eof'; j++) { if (is('(', j)) d++; else if (is(')', j) && !--d) break; } return is('=>', j + 1) || is('->', j + 1); };
  const expr = () => {
    const l = tk().l;
    if (PY && eat('lambda')) { const ps = []; while (!is(':')) { ps.push(ident()); if (!eat(',')) break; } need(':'); return { k: 'lam', ps, e: expr(), l }; }
    if (!PY && isLam()) { const ps = []; if (eat('(')) { while (!is(')')) { if (!JS && tk(1).k === 'id') type(); ps.push(ident()); eat(','); } i++; } else ps.push(ident()); i++; return { k: 'lam', ps, ...lamBody(), l }; }
    if (JS && eat('function')) { if (tk().k === 'id') i++; need('('); const ps = []; while (!is(')')) { ps.push(ident()); eat(','); } i++; return { k: 'lam', ps, ...lamBody(), l }; }
    const a = or();
    if (PY && is('if')) { i++; const c = or(); need('else'); const b = expr(); return { k: 'cond', c, a, b, l }; }
    if (!PY && is('?') ) { i++; const x = expr(); need(':'); const y = expr(); return { k: 'cond', c: a, a: x, b: y, l }; }
    if (!PY && tk().k === 'op' && /^(=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|\*\*=|<<=)$/.test(tk().s)) { const o = TT[i++].s; return { k: 'asg', op: o, a, b: expr(), l }; }
    return a;
  };
  const LV = PY ? [['or'], ['and'], ['not'], ['in', 'not', 'is', '==', '!=', '<', '>', '<=', '>='], ['|'], ['^'], ['&'], ['<<', '>>'], ['+', '-'], ['*', '/', '//', '%']]
    : [['||', '??'], ['&&'], ['|'], ['^'], ['&'], ['==', '!=', '===', '!=='], ['<', '>', '<=', '>=', 'instanceof', 'is'], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  const lv = k => {
    if (k === LV.length) return un(); const l = tk().l;
    if (PY && k === 2) { if (eat('not')) return { k: 'un', op: '!', a: lv(2), l }; return lv(3); }
    let a = lv(k + 1);
    if (PY && k === 3) {
      let first = a, res = null;
      for (;;) {
        let o = null; if (is('not') && is('in', 1)) { i += 2; o = '!in'; } else if (is('in')) { i++; o = 'in'; } else if (is('is')) { i++; o = eat('not') ? '!=' : '=='; } else if (tk().k === 'op' && CMPO.test(tk().s)) o = TT[i++].s; if (!o) break;
        const b = lv(4), e = /in$/.test(o) ? (o === 'in' ? op('contains', [b, first], l) : { k: 'un', op: '!', a: op('contains', [b, first], l), l }) : { k: 'bin', op: o, a: first, b, l }; res = res ? { k: 'bin', op: '&&', a: res, b: e, l } : e; first = b;
      }
      return res || a;
    }
    for (;;) {
      const t = tk(); if (t.k === 'op' && t.s === '>' && is('>', 1) && !PY && LV[k].includes('>>') && tk(2).k !== 'op') { i += 2; a = { k: 'bin', op: '>>', a, b: lv(k + 1), l }; continue; }
      if (!((t.k === 'op' || /^(or|and)$/.test(t.s) && t.k === 'id') && LV[k].includes(t.s))) return a; i++;
      const o = { or: '||', and: '&&', '===': '==', '!==': '!=', '/': PY || JS ? 'div' : '/', '%': PY ? 'mod' : '%' }[t.s] || t.s; a = { k: 'bin', op: o, a, b: lv(k + 1), l };
    }
  };
  const or = () => lv(0);
  const un = () => {
    const t = tk(), l = t.l;
    if (t.k === 'op' && /^[-+!~]$/.test(t.s)) { i++; const a = un(); if (t.s === '-' && a.k === 'num') return { ...a, s: '-' + a.s }; return t.s === '+' ? (JS ? op('num', [a], l) : a) : { k: 'un', op: t.s, a, l }; }
    if (t.k === 'op' && /^(\+\+|--)$/.test(t.s)) { i++; return { k: 'inc', op: t.s, pre: true, a: un(), l }; }
    if (t.k === 'id' && /^(await|typeof)$/.test(t.s) && !PY) bad(t.s + ' se ne prevodi', l);
    if ((JV || CS) && is('(')) { const s = i; i++; let q; try { q = type(); } catch (x) { q = undefined; } if (q && is(')') && (tk(1).k !== 'op' || /^[(!~]$/.test(tk(1).s) || isN(q) && /^-$/.test(tk(1).s)) && tk(1).k !== 'eof') { i++; return op('cast', [un()], l, { t: q }); } i = s; }
    let a = post(); if (is('**')) { i++; a = { k: 'bin', op: '**', a, b: un(), l }; } return a;
  };
  const post = () => {
    let e = prim();
    for (;;) {
      const l = tk().l;
      if (eat('.') || eat('?.')) { const n = ident(); if (JV && is('<')) { while (!eat('>')) i++; } e = is('(') ? (i++, arrFrom({ k: 'meth', o: e, n, a: args(')'), l })) : { k: 'mem', o: e, n, l }; }
      else if (is('(') ) { i++; e = { k: 'call', f: e, a: args(')'), l }; }
      else if (is('[')) {
        i++; if (PY) { let a = is(':') ? null : expr(); if (is(':')) { const p = [a]; while (eat(':')) p.push(is(':') || is(']') ? null : expr()); need(']'); e = { k: 'slice', o: e, a: p[0], b: p[1], c: p[2], l }; continue; } need(']'); e = { k: 'idx', o: e, i: a, l }; }
        else { let a = eat('^') ? { k: 'bin', op: '-', a: op('len', [e], l), b: expr(), l } : expr(); while (eat(',')) { e = { k: 'idx', o: e, i: a, l }; a = expr(); } need(']'); e = { k: 'idx', o: e, i: a, l }; }
      }
      else if (!PY && tk().k === 'op' && /^(\+\+|--)$/.test(tk().s)) e = { k: 'inc', op: TT[i++].s, a: e, l };
      else if (CS && is('!') && !is('=', 1)) i++;
      else return e;
    }
  };
  const initL = l => { const a = []; while (!is('}')) { a.push(is('{') ? (i++, initL(tk().l)) : expr()); if (!eat(',')) break; } need('}'); return { k: 'list', a, l }; };
  const prim = () => {
    const t = TT[i++], l = t.l;
    if (t.k === 'num') return { k: 'num', s: t.s, l };
    if (t.k === 'str' || t.k === 'fstr') { let e = t.k === 'str' ? str(t.s, l) : fstr(t); while (PY && /^f?str$/.test(tk().k)) { const q = TT[i++], r = q.k === 'str' ? { p: [q.s] } : fstr(q); e = e.k === 'str' && q.k === 'str' ? str(e.v + q.s, l) : { k: 'fstr', p: [...(e.k === 'str' ? [e.v] : e.p), ...r.p], l }; } return e; }
    if (t.k === 'chr') return { k: 'chr', v: t.s, l }; if (t.k === 're') return { k: 're', s: t.s, fl: t.fl, l };
    if (t.s === '(' && t.k === 'op') { if (PY && is(')')) bad('prazna n-torka se ne prevodi', l); let e = expr(); if (PY && is('for')) e = comp(e); if (PY && is(',')) { const a = [e]; while (eat(',')) if (!is(')')) a.push(expr()); e = { k: 'tup', a, l }; } need(')'); return e.k === 'tup' ? e : { ...e, par: true }; }
    if (t.s === '[' && t.k === 'op') { if (eat(']')) return { k: 'list', a: [], l }; const e = PY || !is('...') ? expr() : (i++, { k: 'star', e: expr(), l }); if (PY && is('for')) { const c = comp(e); need(']'); return c; } const a = [e]; while (eat(',')) { if (is(']')) break; a.push(eat('...') || PY && eat('*') ? { k: 'star', e: expr(), l } : expr()); } need(']'); return { k: 'list', a, l }; }
    if (JS && t.s === '{' && t.k === 'op' && is('length') && is(':', 1)) { i += 2; const e = expr(); need('}'); return { k: 'lenobj', e, l }; }
    if (t.s === '{' && t.k === 'op') bad(PY ? 'rječnik i skup zasad se ne prevode' : 'objekt { … } zasad se ne prevodi', l);
    if (t.k === 'id') {
      if (/^(true|True|false|False)$/.test(t.s) && (PY ? /^[TF]/ : /^[tf]/).test(t.s)) return { k: 'bool', v: /^[tT]/.test(t.s), l };
      if (!PY && !JS && t.s === 'null' && (is(')') || is(','))) return { k: 'null', l };
      if (/^(None|null|undefined|this|self|super|yield)$/.test(t.s)) bad(t.s + ' se uz liste i funkcije nad tekstom ne prevodi', l);
      if (t.s === 'new') {
        if (JS) { const n = ident(); if (n !== 'Array') bad('new ' + n + ' se uz liste ne prevodi', l); const a = eat('(') ? args(')') : []; return a.length === 1 ? op('newarr', [a[0]], l, { t: null }) : { k: 'list', a, l }; }
        if (is('[')) { i++; need(']'); need('{'); return initL(l); }
        const s = i; let t0; const n0 = tk().s;
        // new int[n], new int[n][m], new int[n, m], new int[] { … }
        if (/^(int|long|double|float|char|bool|boolean|string|String|byte|short|Integer|Double|decimal)$/.test(n0) || /^List$/.test(n0) && CS || /^ArrayList$/.test(n0)) {
          const save = i; let q = null; if (Object.hasOwn(TY, n0)) { i++; q = TY[n0]; } else q = type();
          if (is('[') && !is(']', 1) && !is(',', 1)) { const ds = []; while (is('[') && !is(']', 1)) { i++; do ds.push(expr()); while (eat(',')); need(']'); } let k = 0; while (is('[') && is(']', 1)) { i += 2; k++; } while (k--) q = vec(q); return op('newarr', ds, l, { t: q }); }
          i = save;
        }
        t0 = type(); if (t0 === undefined) { i = s; bad('new ' + tk().s + ' se uz liste ne prevodi', l); }
        if (is('{')) { i++; return { ...initL(l), t: t0 }; } const a = eat('(') ? args(')') : []; if (is('{') && CS) { i++; return { ...initL(l), t: t0 }; }
        if (t0.k === 'sc') return { k: 'sc', l }; if (t0.k === 'str') return a.length && CS && a.length === 2 ? op('rep', [a[0], a[1]], l) : a.length ? op('str', [a[0]], l) : str('', l);
        return a.length && !(a[0].k === 'num') ? op('copy', [a[0]], l, { t: t0 }) : { k: 'list', a: [], l, t: t0 };
      }
      return { k: 'id', n: t.s, l };
    }
    return bad('neočekivano ' + (t.s ? '„' + t.s + '”' : 'mjesto kraja retka'), l);
  };
  return { get rf() { return rf; }, expr, or, tk, is, eat, need, ident, type, tryDecl, args, initL, get i() { return i; }, set i(v) { i = v; }, TT, sub };
}

/* ---------- naredbe: Python ---------- */
function pyProg(code) {
  const L = lex(code, 'py'), C = {}, p = parser(L, 'py', C), { tk, is, eat, need, ident, expr, or } = p, fns = [];
  const block = () => { need(':'); const b = []; if (tk().k === 'nl') { p.i++; if (tk().k !== 'ind') bad('očekuje se uvučeni blok', tk().l); p.i++; while (tk().k !== 'ded') st(b); p.i++; } else line(b); return b; };
  const targets = () => { const a = [tgt()]; while (eat(',')) { if (is('in')) break; a.push(tgt()); } return a; }, tgt = () => { if (eat('(')) { const a = targets(); need(')'); return a.length === 1 ? a[0] : { k: 'tup', a, l: tk().l }; } const l = tk().l; return { k: 'id', n: ident(), l }; };
  const line = b => { do { if (tk().k === 'nl') break; simple(b); } while (eat(';')); if (tk().k === 'nl') p.i++; else if (tk().k !== 'eof' && tk().k !== 'ded') bad('neočekivano „' + tk().s + '”', tk().l); };
  const list = () => { const l = tk().l, e = expr(); if (!is(',')) return e; const a = [e]; while (eat(',')) { if (tk().k === 'nl') break; a.push(expr()); } return { k: 'tup', a, l }; };
  const simple = b => {
    const t = tk(), l = t.l;
    if (eat('pass')) return b.push({ k: 'nop', l }); if (eat('break')) return b.push({ k: 'break', l }); if (eat('continue')) return b.push({ k: 'continue', l });
    if (eat('return')) return b.push({ k: 'return', e: /^(nl|eof|ded)$/.test(tk().k) || is(';') ? null : list(), l });
    if (eat('import') || eat('from')) { if (!/^(math|sys|typing|string|functools)$/.test(tk().s)) bad('modul ' + tk().s + ' se uz liste ne prevodi', l); while (tk().k !== 'nl' && tk().k !== 'eof' && !is(';')) p.i++; return; }
    if (eat('global')) { const n = [ident()]; while (eat(',')) n.push(ident()); return b.push({ k: 'global', n, l }); }
    if (eat('del')) { do { const e = or(); b.push({ k: 'del', e, l }); } while (eat(',')); return; }
    if (/^(try|with|class|raise|assert|async|yield|nonlocal)$/.test(t.s) && t.k === 'id') bad((t.s === 'class' ? 'klasa' : t.s) + ' se uz liste i funkcije nad tekstom zasad ne prevodi', l);
    let e = list();
    if (is(':') && e.k === 'id') { p.i++; const q = or(); if (!is('=')) return b.push({ k: 'nop', l }); void q; }
    const ta = [];
    while (eat('=')) { ta.push(e); e = list(); }
    if (ta.length) { if (ta.length > 1) { ta.reverse().forEach((x, k) => b.push({ k: 'asg', op: '=', a: x, b: k ? ta[k - 1] : e, l })); return; } return b.push({ k: 'asg', op: '=', a: ta[0], b: e, l }); }
    if (tk().k === 'op' && /^(\+|-|\*|\/|\/\/|%|\*\*|&|\||\^|<<|>>)=$/.test(tk().s)) { let o = p.TT[p.i++].s.slice(0, -1); o = { '/': 'div', '%': 'mod' }[o] || o; return b.push({ k: 'asg', op: o + '=', a: e, b: list(), l }); }
    b.push({ k: 'expr', e, l });
  };
  const st = b => {
    const l = tk().l;
    if (tk().k === 'nl') { p.i++; return; }
    if (tk().k === 'ind') bad('neočekivano uvlačenje', l);
    if (eat('if')) { const s = { k: 'if', c: expr(), a: block(), b: null, l }; b.push(s); let q = s; while (is('elif')) { const l2 = tk().l; p.i++; const z = { k: 'if', c: expr(), a: block(), b: null, l: l2 }; q.b = [z]; q = z; } if (eat('else')) q.b = block(); return; }
    if (eat('while')) { const s = { k: 'while', c: expr(), b: block(), l }; b.push(s); if (is('else')) bad('else uz petlju se ne prevodi', tk().l); return; }
    if (eat('for')) { const v = targets(); need('in'); const it = list(); const s = { k: 'each', v, it, b: block(), l }; b.push(s); if (is('else')) bad('else uz petlju se ne prevodi', tk().l); return; }
    if (eat('def')) { const n = ident(); need('('); const ps = []; while (!is(')')) { if (is('*')) bad('*args se ne prevodi', l); const q = { n: ident(), l }; if (eat(':')) or(); if (eat('=')) q.d = or(); ps.push(q); if (!eat(',')) break; } need(')'); if (eat('->')) or(); fns.push({ n, ps, l, b: block() }); return; }
    if (is('@')) bad('dekorator se ne prevodi', l);
    line(b);
  };
  const main = []; while (tk().k !== 'eof') st(main);
  return { fns, main, com: L.com, blank: L.blank };
}

/* ---------- naredbe: Java, C#, JavaScript ---------- */
function cProg(code, from) {
  const JS = from === 'js', CS = from === 'cs', L = lex(code, from), C = {}, p = parser(L, from, C), { tk, is, eat, need, ident, expr, tryDecl } = p, fns = [], globs = [], main = [];
  const semi = () => { if (!eat(';') && !JS) bad('nedostaje ;', tk().l); };
  const block = () => { need('{'); const b = []; while (!is('}')) { if (tk().k === 'eof') bad('nedostaje }', tk().l); st(b); } p.i++; return b; }; C.block = block;
  const body = () => { if (is('{')) return block(); const b = []; st(b); return b; };
  const declR = (t, b, l, kw) => { do { const n = ident(); let q = t; while (is('[') && is(']', 1)) { p.i += 2; q = vec(q); } let e = null; if (eat('=')) e = is('{') && !JS ? (p.i++, p.initL(l)) : expr(); b.push({ k: 'decl', n, t: q, e, l, kw }); } while (eat(',')); };
  const st = b => {
    const t = tk(), l = t.l;
    if (eat(';')) return; if (is('{')) { b.push({ k: 'block', b: block(), l }); return; }
    if (eat('if')) { need('('); const c = expr(); need(')'); const a = body(); b.push({ k: 'if', c, a, b: eat('else') ? body() : null, l }); return; }
    if (eat('while')) { need('('); const c = expr(); need(')'); b.push({ k: 'while', c, b: body(), l }); return; }
    if (eat('do')) { const q = body(); need('while'); need('('); const c = expr(); need(')'); semi(); b.push({ k: 'do', c, b: q, l }); return; }
    if (is('for') || is('foreach')) {
      p.i++; need('('); const s0 = p.i; let d = null, i0 = [];
      if (JS && /^(let|const|var)$/.test(tk().s)) { p.i++; if (is('[')) { p.i++; const v = [ident()]; while (eat(',')) v.push(ident()); need(']'); need('of'); const it = expr(); need(')'); b.push({ k: 'each', v: v.map(n => ({ k: 'id', n, l })), own: true, it, b: body(), l }); return; } if (is('of', 1) || is('in', 1)) { const n = ident(), of = is('of'); p.i++; const it = expr(); need(')'); b.push({ k: 'each', v: [{ k: 'id', n, l }], own: true, it: of ? it : op('range', [num(0, l), op('len', [it], l), num(1, l)], l), b: body(), l }); return; } p.i = s0; }
      if (!JS && (d = tryDecl())) { if (is(':', 1) || is('in', 1)) { const n = ident(); p.i++; const it = expr(); need(')'); b.push({ k: 'each', v: [{ k: 'id', n, l }], own: true, t: d.t, it, b: body(), l }); return; } declR(d.t, i0, l); }
      else if (JS && /^(let|const|var)$/.test(tk().s)) { p.i++; declR(null, i0, l, 'let'); } else while (!is(';')) { i0.push({ k: 'expr', e: expr(), l }); if (!eat(',')) break; }
      need(';'); const c = is(';') ? null : expr(); need(';'); const s = []; while (!is(')')) { s.push({ k: 'expr', e: expr(), l }); if (!eat(',')) break; } need(')'); b.push({ k: 'for', a: i0, c, s, b: body(), l }); return;
    }
    if (eat('switch')) { need('('); const c = expr(); need(')'); need('{'); const cs = []; while (!is('}')) { const v = []; let df = false; const l2 = tk().l; while (is('case') || is('default')) { if (eat('default')) df = true; else { p.i++; v.push(p.or()); while (eat(',')) v.push(p.or()); } if (is('->') || is('=>')) bad('switch sa strelicama se uz liste ne prevodi', l2); need(':'); } if (!v.length && !df) bad('očekuje se case', tk().l); const q = []; while (!is('case') && !is('default') && !is('}')) st(q); cs.push({ v, df, b: q, l: l2 }); } p.i++; b.push({ k: 'switch', c, cs, l }); return; }
    if (eat('return')) { b.push({ k: 'return', e: is(';') || is('}') ? null : expr(), l }); semi(); return; }
    if (eat('break')) { semi(); b.push({ k: 'break', l }); return; } if (eat('continue')) { semi(); b.push({ k: 'continue', l }); return; }
    if (JS && is('function')) { fn(l); return; }
    if (/^(try|throw|class|using|lock|import|async|record|enum|interface)$/.test(t.s) && t.k === 'id') bad((t.s === 'class' ? 'klasa' : t.s) + ' se uz liste i funkcije nad tekstom zasad ne prevodi', l);
    if (JS && /^(let|const|var)$/.test(t.s)) {
      p.i++; if (is('[') || is('{')) { if (is('{')) bad('{ … } u deklaraciji se ne prevodi', l); const a = expr(); semi(); if (a.k !== 'asg' || a.a.k !== 'list') bad('ovakva deklaracija se ne prevodi', l); a.a.a.forEach(x => b.push({ k: 'decl', n: x.n, t: null, e: null, l, kw: 'let' })); b.push({ k: 'expr', e: a, l }); return; }
      const s = []; declR(null, s, l, t.s); semi(); for (const x of s) if (x.e && x.e.k === 'lam' && b === main) fns.push({ n: x.n, ps: x.e.ps.map(n => ({ n, l })), b: x.e.b || [{ k: 'return', e: x.e.e, l }], l }); else if (x.e && x.e.k === 'call' && x.e.f.k === 'id' && x.e.f.n === 'require') continue; else b.push(x); return;
    }
    if (!JS) { const d = tryDecl(); if (d) { if (is('(', 1)) bad('funkcija unutar funkcije se ne prevodi', l); declR(d.t, b, l); semi(); return; } }
    const e = expr(); semi(); b.push({ k: 'expr', e, l });
  };
  const fn = l => { need('function'); const n = ident(); need('('); const ps = []; while (!is(')')) { const q = { n: ident(), l }; if (eat('=')) q.d = p.or(); ps.push(q); if (!eat(',')) break; } need(')'); fns.push({ n, ps, l, b: block() }); };
  if (JS) { while (tk().k !== 'eof') st(main); return { fns, main, globs, com: L.com, blank: L.blank }; }
  let top = false, cls = 0;
  const cl = () => {
    if (cls++) bad('više klasa se uz liste i funkcije nad tekstom zasad ne prevodi', tk().l); need('class'); ident(); if (is(':') || is('extends') || is('implements')) bad('nasljeđivanje se ne prevodi', tk().l); need('{');
    while (!eat('}')) {
      const l = tk().l; let stat = false; while (/^(public|private|protected|internal|static|final|const|readonly)$/.test(tk().s)) { if (/^(static|const)$/.test(tk().s)) stat = true; p.i++; }
      if (is('class') || is('struct') || is('record') || is('enum')) bad('klase i strukture se uz liste i funkcije nad tekstom zasad ne prevode', l);
      const t = p.type(); if (t === undefined) bad('klase se uz liste i funkcije nad tekstom zasad ne prevode', l); if (is('(')) bad('konstruktor se ne prevodi', l);
      if (is('(', 1)) { const n = ident(); need('('); const ps = []; while (!is(')')) { const q = p.type(), rf = p.rf; if (q === undefined) bad('tip parametra ' + tk().s + ' se ne prevodi', tk().l); let nn = ident(), q2 = q; while (is('[')) { p.i++; need(']'); q2 = vec(q2); } ps.push({ n: nn, t: q2, rf, l }); if (!eat(',')) break; } need(')'); if (is('throws')) while (!is('{')) p.i++; if (CS && is('=>')) { p.i++; const e = expr(); semi(); fns.push({ n, ps, ret: t, b: [{ k: t === VOID ? 'expr' : 'return', e, l }], l }); continue; } const b = block(); if (/^main$/i.test(n) && (CS ? n === 'Main' : true)) main.push(...b); else fns.push({ n, ps, ret: t, b, l }); }
      else { if (!stat) bad('klase s vlastitim podacima se uz liste zasad ne prevode', l); declR(t, globs, l); semi(); }
    }
  };
  while (tk().k !== 'eof') {
    if (is('import') || is('using') || is('package')) { const s = tk().s; void s; while (!eat(';')) p.i++; continue; }
    if (eat('namespace')) { while (!is('{') && !is(';')) p.i++; if (eat(';')) continue; p.i++; top = true; continue; }
    if (top && is('}')) { p.i++; top = false; continue; }
    const k = p.i; while (/^(public|static|internal|final|abstract)$/.test(tk().s)) p.i++; if (is('class')) { cl(); continue; } p.i = k;
    if (/^(struct|record|enum|interface)$/.test(tk().s)) bad('klase i strukture se uz liste i funkcije nad tekstom zasad ne prevode', tk().l);
    if (CS) { const s = p.i; while (/^static$/.test(tk().s)) p.i++; const t = p.type(); if (t !== undefined && tk().k === 'id' && is('(', 1)) { const n = ident(), l = tk().l; need('('); const ps = []; while (!is(')')) { const q = p.type(), rf = p.rf; ps.push({ n: ident(), t: q, rf, l }); if (!eat(',')) break; } need(')'); fns.push({ n, ps, ret: t, b: block(), l }); continue; } p.i = s; st(main); continue; }
    bad('neočekivano „' + tk().s + '”', tk().l);
  }
  return { fns, main, globs, com: L.com, blank: L.blank };
}

/* ---------- prevođenje u C++ ---------- */
const kids = e => { const r = []; if (!e) return r; for (const k of ['a', 'b', 'c', 'e', 'o', 'i', 'f']) { const x = e[k]; if (Array.isArray(x)) x.forEach(y => y && y.k && r.push(y)); else if (x && x.k && !(k === 'b' && e.k === 'lam')) r.push(x); } if (e.k === 'fstr') e.p.forEach(q => q.e && r.push(q.e)); if (e.k === 'comp') e.fs.forEach(q => { r.push(q.it); if (q.c) r.push(q.c); }); if (e.a && e.a.kw) r.push(...Object.values(e.a.kw)); return r; };
const walk = (e, f) => { if (!e) return; f(e); if (e.k === 'lam' && e.b) walkS(e.b, f); kids(e).forEach(x => walk(x, f)); };
const subB = s => (s.k === 'if' ? [s.a, s.b] : s.k === 'switch' ? s.cs.map(c => c.b) : /^(while|do|each|for|block)$/.test(s.k) ? [s.b] : []).filter(Boolean);
const heads = s => (s.k === 'if' || s.k === 'while' || s.k === 'do' ? [s.c] : s.k === 'each' ? [s.it] : s.k === 'for' ? [s.c, ...s.a.flatMap(heads), ...s.s.map(x => x.e)] : s.k === 'switch' ? [s.c, ...s.cs.flatMap(c => c.v)] : s.k === 'asg' ? [s.a, s.b] : [s.e]).filter(Boolean);
function walkS(b, f, g) { for (const s of b || []) { if (g) g(s); heads(s).forEach(e => walk(e, f)); subB(s).forEach(x => walkS(x, f, g)); } }

function toCpp(code, from) {
  // matrica čiji redci tek nastaju: [None] * r, new Array(r).fill(null)
  if (from === 'py') code = code.replace(/\[\s*None\s*\]\s*\*\s*(\w+(?:\.\w+|\([^()\n]*\))?|\([^()\n]*\))/g, '__nov($1)'); else if (from === 'js') code = code.replace(/(\bnew\s+Array\s*\([^()\n]*\))\s*\.\s*fill\s*\(\s*(?:null|undefined)\s*\)/g, '$1');
  const src0 = code; code = noRd(code, from); const RD = code !== src0;
  const PY = from === 'py', JS = from === 'js', JV = from === 'java', CS = from === 'cs', PR = PY ? pyProg(code) : cProg(code, from), { fns, com, blank } = PR; let main = PR.main;
  const F = new Map(), use = new Set(), sfs = new Set(), inc = new Set(['iostream']), prt = new Map(), glob = new Map(), RW = /^(int|double|float|char|bool|string|new|delete|class|struct|if|else|while|for|return|this|void|long|short|switch|case|default|cout|cin|endl|main|break|continue|const|auto|using|namespace|operator|public|private|signed|unsigned|static|register|union|enum|typedef|template|typename|vector|std|do|goto|extern|volatile|sizeof|try|catch|throw|inline|virtual|friend|protected|explicit|export|max|min|sort|find|count|reverse|swap|fill|abs|round|left|right|begin|end|size|and|or|not|xor)$/;
  // if __name__ == "__main__": main()
  if (PY) {
    main = main.flatMap(s => (s.k === 'if' && s.c.k === 'bin' && s.c.a.k === 'id' && s.c.a.n === '__name__' ? s.a : [s]));
    const m = fns.find(f => f.n === 'main'); if (m && !m.ps.length && main.length && main[main.length - 1].k === 'expr' && main[main.length - 1].e.k === 'call' && main[main.length - 1].e.f.n === 'main' && main.length === 1) { main = m.b; fns.splice(fns.indexOf(m), 1); }
  }
  for (const f of fns) { if (F.has(f.n)) bad('dvije funkcije istog imena (' + f.n + ') se uz liste ne prevode', f.l); F.set(f.n, f); f.ret = f.ret || null; f.vars = new Set(); f.out = RW.test(f.n) || SFN.test(f.n) ? f.n + '_' : f.n; }
  const M = { n: '', ps: [], b: main, ret: VOID, vars: new Set(), main: true }, all = [...fns, M]; let cur = M;
  const mkV = (n, t, x) => ({ n, t: t || null, fx: !!t, ...x, out: RW.test(n) || F.has(n) || SFN.test(n) ? n + '_' : n.replace(/\$/g, '_') });

  /* ----- čije je koje ime ----- */
  const names = (b, g) => { const r = new Set(); walkS(b, e => { if (e.k === 'id') r.add(e.n); if (e.k === 'comp') e.fs.forEach(q => q.vs.forEach(n => r.add(n))); }, s => { if (s.k === 'each') s.v.forEach(function q(x) { if (x.k === 'id') r.add(x.n); else if (x.k === 'tup') x.a.forEach(q); else walk(x, e => e.k === 'id' && r.add(e.n)); }); if (s.k === 'decl') r.add(s.n); }); void g; return r; };
  const LIB = /^(MidpointRounding|cmp_to_key|print|input|len|range|str|int|float|bool|list|sorted|reversed|sum|max|min|abs|round|map|filter|enumerate|zip|chr|ord|any|all|math|sys|pow|divmod|tuple|type|set|dict|open|Math|console|prompt|process|Number|String|parseInt|parseFloat|Array|Boolean|isNaN|System|Integer|Double|Character|Collections|Arrays|List|Console|Convert|Array|Comparator|Long|StringSplitOptions|Environment|Enumerable|Object|JSON|require|string|char|double|long|decimal|exit|quit|alert|undefined|NaN|Infinity|Character)$/;
  const bindE = (e, sc) => {
    if (!e) return;
    if (e.k === 'id') { let s = sc; while (s && !s.m.has(e.n)) s = s.up; if (s) e.v = s.m.get(e.n); else if (F.has(e.n)) e.fn = F.get(e.n); else if (e.n !== '__nov' && !/^z[ftildcn]a\d+$/.test(e.n) && !LIB.test(e.n) && !(RD && /^[rR]ijec$/.test(e.n))) bad('nepoznato ime ' + e.n, e.l); return; }
    if (e.k === 'comp') { const s = { up: sc, m: new Map() }; e.fs.forEach(q => { bindE(q.it, s); q.v = q.vs.map(n => { const v = mkV(n, null, { loop: true }); s.m.set(n, v); return v; }); if (q.c) bindE(q.c, s); }); bindE(e.e, s); return; }
    if (e.k === 'lam') { const s = { up: sc, m: new Map() }; e.v = e.ps.map(n => { const v = mkV(n, null, { loop: true }); s.m.set(n, v); return v; }); if (e.b) bindS(e.b, s); else bindE(e.e, s); return; }
    kids(e).forEach(x => bindE(x, sc));
  };
  const bindS = (b, sc0) => {
    const sc = PY ? sc0 : { up: sc0, m: new Map() };
    for (const s of b) {
      if (s.k === 'decl') { if (s.e) bindE(s.e, sc); s.v = mkV(s.n, s.t); s.v.d = s; sc.m.set(s.n, s.v); continue; }
      if (s.k === 'each') { bindE(s.it, sc); const s2 = { up: sc, m: new Map() }; const q = x => { if (x.k === 'tup') { x.a.forEach(q); return; } if (x.k !== 'id') bad('ovakva petlja for se ne prevodi', s.l); if (s.own || s.sep && s.sep.has(x.n)) { x.v = mkV(x.n, s.t, { loop: true }); s2.m.set(x.n, x.v); } else bindE(x, sc); }; s.v.forEach(q); bindS(s.b, s2); continue; }
      if (s.k === 'for') { const s2 = { up: sc, m: new Map() }; bindFor(s, s2); continue; }
      heads(s).forEach(e => bindE(e, sc)); subB(s).forEach(x => bindS(x, sc));
    }
  };
  const bindFor = (s, sc) => { for (const d of s.a) if (d.k === 'decl') { if (d.e) bindE(d.e, sc); d.v = mkV(d.n, d.t, { loop: true }); d.v.d = d; sc.m.set(d.n, d.v); } else bindE(d.e, sc); if (s.c) bindE(s.c, sc); s.s.forEach(x => bindE(x.e, sc)); bindS(s.b, sc); };
  // JavaScript: var i funkcije vide imena s vrha programa
  if (PY) {
    const tops = names(main), asgN = b => { const r = new Set(), g = new Set(), t = x => { if (x.k === 'id') r.add(x.n); else if (x.k === 'tup' || x.k === 'list') x.a.forEach(t); }; walkS(b, () => {}, s => { if (s.k === 'asg') t(s.a); if (s.k === 'each') s.v.forEach(t); if (s.k === 'global') s.n.forEach(n => g.add(n)); }); g.forEach(n => r.delete(n)); return { r, g }; }, mainA = asgN(main).r, gs = new Set();
    for (const f of fns) { const A = asgN(f.b), P = new Set(f.ps.map(q => q.n)); f.loc = A.r; for (const n of names(f.b)) if (!A.r.has(n) && !P.has(n) && mainA.has(n) && tops.has(n)) gs.add(n); A.g.forEach(n => gs.add(n)); }
    const gm = { up: null, m: new Map() }; gs.forEach(n => { const v = mkV(n, null, { glob: true }); gm.m.set(n, v); glob.set(n, v); });
    const go = (f, own) => {
      const sc = { up: gm, m: new Map() }; f.ps.forEach(q => { q.v = mkV(q.n, null, { par: true, fn: f }); sc.m.set(q.n, q.v); if (q.d) bindE(q.d, gm); });
      // varijabla petlje koja se koristi samo u svojoj petlji pripada toj petlji
      const EV = new Map(), ev = (n, k, s) => { if (!EV.has(n)) EV.set(n, []); EV.get(n).push({ k, s }); };
      const scan = (b, act) => {
        const see = (x, k) => { if (!act.has(x.n)) ev(x.n, k); }, rd = e => { const bn = new Set(); walk(e, x => { if (x.k === 'comp') x.fs.forEach(q => q.vs.forEach(n => bn.add(n))); if (x.k === 'lam') x.ps.forEach(n => bn.add(n)); }); walk(e, x => { if (x.k === 'id' && !bn.has(x.n)) see(x, 'r'); }); }, tg = x => { if (x.k === 'id') see(x, 'w'); else if (x.k === 'tup' || x.k === 'list') x.a.forEach(tg); else rd(x); };
        for (const s of b) {
          if (s.k === 'asg') { rd(s.b); if (s.op === '=') tg(s.a); else rd(s.a); } else heads(s).forEach(rd);
          if (s.k === 'each') { const a2 = new Set(act), q = x => { if (x.k === 'tup') x.a.forEach(q); else if (x.k === 'id' && !act.has(x.n)) { a2.add(x.n); ev(x.n, 'l', s); } }; s.v.forEach(q); scan(s.b, a2); } else subB(s).forEach(x => scan(x, act));
        }
      }; scan(f.b, new Set());
      EV.forEach((L, n) => { if (!gs.has(n)) L.forEach((x, k) => { if (x.k !== 'l') return; const y = L.slice(k + 1).find(z => z.k !== 'l'); if (!y || y.k === 'w') (x.s.sep = x.s.sep || new Set()).add(n); }); });
      for (const n of own) if (!sc.m.has(n) && !gs.has(n)) { const v = mkV(n, null, { fn: f }); sc.m.set(n, v); f.vars.add(v); }
      bindS(f.b, sc);
    };
    fns.forEach(f => go(f, f.loc)); go(M, mainA);
  } else {
    const gm = { up: null, m: new Map() }; for (const d of PR.globs || []) { if (d.e) bindE(d.e, gm); d.v = mkV(d.n, d.t, { glob: true }); gm.m.set(d.n, d.v); }
    // JavaScript: imena s vrha programa koja koriste funkcije su globalna
    if (JS) { const need = new Set(); fns.forEach(f => { const own = new Set(f.ps.map(q => q.n)); walkS(f.b, () => {}, z => { if (z.k === 'decl') own.add(z.n); if (z.k === 'each') z.v.forEach(function q(x) { if (x.k === 'id') own.add(x.n); else if (x.a) x.a.forEach(q); }); }); names(f.b).forEach(n => { if (!own.has(n)) need.add(n); }); }); const sc = { up: gm, m: new Map() }; const G = []; main = M.b = main.filter(s => { if (s.k === 'decl' && need.has(s.n)) { s.v = mkV(s.n, null, { glob: true }); gm.m.set(s.n, s.v); if (!s.e || /^(num|str|bool)$/.test(s.e.k) || s.e.k === 'list' && s.e.a.every(x => /^(num|str|bool)$/.test(x.k))) { G.push(s); return false; } G.push({ ...s, e: null }); s.k = 'asg'; s.op = '='; s.a = { k: 'id', n: s.n, l: s.l }; s.b = s.e; } return true; }); G.forEach(s => s.e && bindE(s.e, gm)); PR.globs = G; void sc; }
    fns.forEach(f => { const sc = { up: gm, m: new Map() }; f.ps.forEach(q => { q.v = mkV(q.n, q.t, { par: true, fn: f }); sc.m.set(q.n, q.v); if (q.d) bindE(q.d, gm); }); bindS(f.b, sc); }); bindS(M.b, { up: gm, m: new Map() });
  }

  /* ----- pozivi biblioteke → zajedničke radnje ----- */
  const KW = (a, n) => a.kw && a.kw[n], lib = e => (e.k === 'id' && !e.v && !e.fn ? e.n : e.k === 'mem' ? (x => x && x + '.' + e.n)(lib(e.o)) : '');
  const MS = { sqrt: 1, sin: 1, cos: 1, tan: 1, log: 1, exp: 1, log10: 1, atan: 1, fabs: 1 };
  const low = e => {
    if (!e || typeof e !== 'object') return e; if (e.k === 'op' && e.lw) return e;
    for (const k of ['a', 'b', 'c', 'e', 'o', 'i']) if (e[k] && e[k].k) e[k] = low(e[k]); else if (Array.isArray(e[k]) && !(e.k === 'lam' && k === 'b')) { const kw = e[k].kw; e[k] = e[k].map(low); if (kw) { e[k].kw = kw; for (const n in kw) kw[n] = low(kw[n]); } }
    if (e.k === 'lam' && e.b) lowS(e.b); if (e.k === 'fstr') e.p.forEach(q => { if (q.e) q.e = low(q.e); }); if (e.k === 'comp') e.fs.forEach(q => { q.it = low(q.it); if (q.c) q.c = low(q.c); });
    const l = e.l, a = e.a;
    if (e.k === 'slice') { if (e.c && !(e.c.k === 'num' && e.c.s === '1')) { if (e.c.k === 'num' && e.c.s === '-1' && !e.a && !e.b) return op('rev', [e.o], l); return op('step', [e.o, e.a, e.b, e.c], l); } return op('slice', [e.o, e.a || num(0, l), e.b], l); }
    if (e.k === 'mem') { const L = lib(e.o); if (L === 'Math' && /^(PI|E)$/.test(e.n) || L === 'math' && /^(pi|e)$/.test(e.n)) return num(/pi/i.test(e.n) ? '3.141592653589793' : '2.718281828459045', l); if (L === 'string' && e.n === 'Empty') return str('', l); if (/^(Integer|int)$/.test(L) && /^(MAX_VALUE|MaxValue)$/.test(e.n)) return num(2147483647, l); if (/^(Integer|int)$/.test(L) && /^(MIN_VALUE|MinValue)$/.test(e.n)) return { k: 'bin', op: '-', a: num(-2147483647, l), b: num(1, l), l }; if (/^(length|Length|Count)$/.test(e.n) && !lib(e.o)) return op('len', [e.o], l); return e; }
    if (PY && e.k === 'bin' && e.op === 'mod' && e.a.k === 'str') return pf([e.a, ...(e.b.k === 'tup' ? e.b.a : [e.b])], l);
    if (e.k === 'call') return call(e, l, a); if (e.k === 'meth') return meth(e, l, a);
    return e;
  };
  const call = (e, l, a) => {
    if (RD && e.f.k === 'id' && !e.f.fn && /^[rR]ijec$/.test(e.f.n) && !a.length) return op('tok', [], l, { t: STR });
    if (e.f.fn) { e.fn = e.f.fn; return e; } if (e.f.k !== 'id' || e.f.v) return bad('ovakav poziv se ne prevodi', l); const n = e.f.n, L1 = a.length;
    if (a.some(x => x.k === 'star') && n !== 'print') return bad('* u pozivu funkcije se ne prevodi', l);
    if (PY) switch (n) {
      case 'print': return op('print', a, l, { sep: KW(a, 'sep'), end: KW(a, 'end') }); case 'input': return op('input', a, l);
      case 'cmp_to_key': return op('cmpkey', [], l, { f: a[0] }); case 'len': return op('len', a, l); case 'str': return L1 ? op('str', a, l) : str('', l); case 'int': return L1 === 1 ? op('int', a, l) : L1 ? bad('int(…, baza) se ne prevodi', l) : num(0, l); case 'float': return op('flt', a, l); case 'bool': return { k: 'cond', c: a[0], a: { k: 'bool', v: true, l }, b: { k: 'bool', v: false, l }, l };
      case '__nov': return op('newarr', [a[0]], l, { t: null });
      case 'list': case 'tuple': if (n === 'tuple') bad('n-torka se uz liste ne prevodi', l); return L1 ? op('list', a, l) : { k: 'list', a: [], l }; case 'range': return op('range', L1 === 1 ? [num(0, l), a[0], num(1, l)] : [a[0], a[1], a[2] || num(1, l)], l);
      case 'sorted': return op('sorted', a, l, pyK(a, l)); case 'reversed': return op('rev', a, l); case 'sum': return op('sum', a, l); case 'any': case 'all': return op(n, a, l);
      case 'max': case 'min': if (KW(a, 'key')) bad(n + ' s key se ne prevodi', l); return op(n, a, l); case 'abs': return op('abs', a, l); case 'round': return op('round', a, l); case 'pow': return { k: 'bin', op: '**', a: a[0], b: a[1], l };
      case 'map': { const f = a[0]; if (f.k === 'id' && /^(int|float|str)$/.test(f.n) && !f.v) return op('mapT', [a[1]], l, { f: { int: 'int', float: 'flt', str: 'str' }[f.n] }); return op('map', [a[1], f], l); } case 'filter': return op('filter', [a[1], a[0]], l);
      case 'enumerate': case 'zip': return op(n, a, l); case 'chr': case 'ord': return op(n, a, l); case 'exit': case 'quit': return op('exit', [], l); case 'type': case 'set': case 'dict': case 'open': return bad(n + '() se uz liste i funkcije nad tekstom ne prevodi', l);
    }
    if (JS) switch (n) { case 'prompt': return op('input', a, l); case 'Number': return op('num', a, l); case 'parseInt': return op('int', [a[0]], l); case 'parseFloat': return op('flt', a, l); case 'String': return op('str', a, l); case 'alert': return op('print', a, l); case 'Boolean': return { k: 'cond', c: a[0], a: { k: 'bool', v: true, l }, b: { k: 'bool', v: false, l }, l }; case 'Array': return a.length === 1 ? op('newarr', [a[0]], l, { t: null }) : { k: 'list', a, l }; }
    if (/^z[ftildcn]a\d+$/.test(n)) return op('zo', a, l, { f: n });
    return bad('funkcija ' + n + ' se ne prevodi', l);
  };
  const plus = (a, b, l) => (a.k === 'num' && b.k === 'num' ? num(+a.s + +b.s, l) : a.k === 'num' && a.s === '0' ? b : { k: 'bin', op: '+', a, b, l });
  const lamOf = f => (f.k === 'lam' ? f : f.k === 'id' && f.fn ? { k: 'lam', v: f.fn.ps.map(q => mkV(q.n, null, { loop: true })), e: null, call: f.fn, l: f.l } : f.k === 'id' && /^(Number|String|parseInt|parseFloat|int|str|float|len)$/.test(f.n) && !f.v ? (() => { const v = mkV('x', null, { loop: true }), x = { k: 'id', n: 'x', v, l: f.l }; return { k: 'lam', v: [v], e: op({ Number: 'num', String: 'str', parseInt: 'int', parseFloat: 'flt', int: 'int', str: 'str', float: 'flt', len: 'len' }[f.n], [x], f.l), l: f.l }; })() : bad('ovakva funkcija kao argument se ne prevodi', f.l));
  // usporedba dvaju elemenata: (a, b) => a - b, b - a, a.x.compareTo(b.x), Comparator.reverseOrder()
  const pyK = (a, l) => { const k = KW(a, 'key'), rev = KW(a, 'reverse'); return k && k.k === 'op' && k.n === 'cmpkey' ? { ...cmpOf(k.f, l), ...(rev ? { rev } : {}) } : { key: k, rev }; };
  // proizvoljna usporedba (a, b) => … : izraz „a je ispred b” za sort u C++-u
  const lessOf = (e, x, y, l) => {
    const n1 = z => z && (z.k === 'un' && z.op === '-' && z.a.s === '1' || z.k === 'num' && z.s === '-1'), p1 = z => z && z.k === 'num' && z.s === '1', B = (o, a, b) => ({ k: 'bin', op: o, a, b, l }), sw = z => { const q = JSON.stringify; void q; const go = t => { if (!t || typeof t !== 'object') return t; if (Array.isArray(t)) return t.map(go); if (t.k === 'id') return t.v === x ? { ...t, v: y } : t.v === y ? { ...t, v: x } : t; const r = {}; for (const k in t) r[k] = k === 'v' || k === 'fn' ? t[k] : go(t[k]); return r; }; return go(z); };
    const two = z => (z.k === 'bin' && z.op === '-' ? [z.a, z.b] : z.k === 'meth' && /^(compareTo|CompareTo|localeCompare)$/.test(z.n) ? [z.o, z.a[0]] : z.k === 'meth' && z.n === 'compare' || z.k === 'op' && z.n === 'cmp' ? [z.a[0], z.a[1]] : null);
    const go = z => { if (z.k === 'cond') { if (n1(z.a)) return z.c; if (p1(z.a)) return sw(z.c); return { k: 'cond', c: z.c, a: go(z.a), b: go(z.b), l }; } if (z.k === 'bin' && z.op === '||') { const t = two(z.a); if (t) return B('||', B('<', ...t), B('&&', B('==', ...t), go(z.b))); } const t = two(z); return t ? B('<', ...t) : B('<', z, num(0, l)); };
    return go(e);
  };
  const cmpOf = (f, l) => { const p = f && (f.k === 'null' || f.k === 'id' && f.n === 'null' && !f.v) ? null : f; let r; try { r = cmpOf0(p, l); } catch (x) { if (!x.lst || !p) throw x; } if (r) return r; const q = lamOf(p); if (q.v.length !== 2 && !(q.call && q.call.ps.length === 2) || q.b) return bad('ovakva usporedba u sort se ne prevodi', l); if (q.e) return { cmp: { k: 'lam', v: q.v, e: lessOf(q.e, q.v[0], q.v[1], l), l } }; const v = ['a', 'b'].map(n => mkV(n, null, { loop: true })); return { cmp: { k: 'lam', v, e: { k: 'bin', op: '<', a: { k: 'call', fn: q.call, f: { k: 'id', n: q.call.n }, a: v.map(z => ({ k: 'id', n: z.n, v: z, l })), l }, b: num(0, l), l }, l } }; };
  const cmpOf0 = (f, l) => {
    // x < y ? -1 : x > y ? 1 : 0  →  x - y
    if (f && f.k === 'lam' && f.e && f.e.k === 'cond') { const q = f.e, c = q.c, m1 = x => x && (x.k === 'un' && x.op === '-' || x.k === 'neg') && (x.a || x.e).s === '1' || x && x.k === 'num' && x.s === '-1'; if (c.k === 'bin' && /^[<>]$/.test(c.op) && m1(q.a)) f = { ...f, e: c.op === '<' ? { k: 'bin', op: '-', a: c.a, b: c.b, l } : { k: 'bin', op: '-', a: c.b, b: c.a, l } }; }
    if (!f) return JS ? { js: true } : {}; const L = f.k === 'meth' ? lib(f.o) + '.' + f.n : f.k === 'mem' ? lib(f) : ''; if (/reverseOrder/.test(L)) return { rev: { k: 'bool', v: true } }; if (/naturalOrder|ompareOrdinal|^String\.compareTo$/.test(L)) return {};
    const q = lamOf(f); if (q.v.length !== 2 || !q.e) return bad('ovakva usporedba u sort se ne prevodi', l); const [x, y] = q.v; let A, B, e = q.e;
    if (e.k === 'bin' && e.op === '-') { A = e.a; B = e.b; } else if (e.k === 'meth' && /^(compareTo|CompareTo|localeCompare)$/.test(e.n)) { A = e.o; B = e.a[0]; } else if (e.k === 'meth' && e.n === 'compare') { A = e.a[0]; B = e.a[1]; } else if (e.k === 'op' && e.n === 'cmp') { A = e.a[0]; B = e.a[1]; } else return bad('ovakva usporedba u sort se ne prevodi', l);
    const has = (z, v) => { let r = false; walk(z, t => { if (t.k === 'id' && t.v === v) r = true; }); return r; }; if (has(A, x) && has(B, y) && !has(A, y)) return A.k === 'id' ? {} : { key: { k: 'lam', v: [x], e: A, l } }; if (has(A, y) && has(B, x) && !has(A, x)) return A.k === 'id' ? { rev: { k: 'bool', v: true } } : { key: { k: 'lam', v: [y], e: A, l }, rev: { k: 'bool', v: true } }; return bad('ovakva usporedba u sort se ne prevodi', l);
  };
  const csf = (a, l) => { // "{0} {1:F2}" → dijelovi
    const p = parts(a[0].v.replace(/\\/g, '\\\\'), 'cs').map(x => (typeof x === 'string' ? x : { e: a[1 + Number(x.src)] || bad('nedostaje vrijednost za {' + x.src + '}', l), spec: x.spec, wd: x.wd })); return { k: 'fstr', p, l };
  };
  const pf = (a, l) => { // printf, String.format
    const p = []; let k = 1, s = a[0].v; if (a[0].k !== 'str') bad('format mora biti tekst', l); s = s.replace(/%n/g, '\n'); let at = 0; for (const m of s.matchAll(/%(-?)(0?)(\d*)(?:\.(\d+))?([dfscbi%])/g)) { if (m.index > at) p.push(s.slice(at, m.index)); at = m.index + m[0].length; if (m[5] === '%') { p.push('%'); continue; } p.push({ e: a[k++] || bad('nedostaje vrijednost za ' + m[0], l), spec: (m[1] ? '<' : m[3] ? '>' : '') + m[2] + m[3] + (m[5] === 'f' ? '.' + (m[4] || 6) + 'f' : '') }); } if (at < s.length) p.push(s.slice(at)); return { k: 'fstr', p, l };
  };
  const meth = (e, l, a) => {
    const n = e.n, o = e.o, L = lib(o), Q = L + '.' + n;
    if (Q === 'String.fromCharCode') return op('chr', a, l); if (JV && Q === 'Collections.nCopies') return { k: 'bin', op: '*', a: { k: 'list', a: [a[1]], l }, b: a[0], l };
    if (CS && /^[sS]tring\.Compare(Ordinal)?$/.test(Q) && a.length === 2) return op('cmp', a, l);
    if (JV && n === 'matches' && a.length === 1 && a[0].k === 'str') return meth({ k: 'meth', o: { k: 're', s: '^' + a[0].v + '$', js: true }, n: 'test', a: [o], l }, l, [o]);
    if ((JS || o.js) && o.k === 're' && n === 'test' && a.length === 1) { const c = { '\\d': 'isdigit', '0-9': 'isdigit', 'a-zA-Z': 'isalpha', 'A-Za-z': 'isalpha', 'A-Z': 'isupper', 'a-z': 'islower', '\\s': 'isspace', 'a-zA-Z0-9': 'isalnum', 'A-Za-z0-9': 'isalnum' }, m = /^(\^?)\[?((?:\\[ds]|[aA0]-[zZ9])+)\]?(\+?)(\$?)$/.exec(o.s); if (!m || !c[m[2]] || !(m[1] && m[4]) && !(!m[1] && !m[4] && !m[3])) bad('regularni izraz se ne prevodi', l); return op(c[m[2]], a, l, m[1] ? {} : { one: true }); }
    if (CS && n === 'All' && a.length === 1 && a[0].k === 'mem' && /^char\.Is(Letter|Digit|LetterOrDigit|WhiteSpace)$/i.test(lib(a[0]))) return op({ letter: 'isalpha', digit: 'isdigit', letterordigit: 'isalnum', whitespace: 'isspace' }[a[0].n.slice(2).toLowerCase()], [o], l);
    if (CS && Q === 'Enumerable.Repeat') return { k: 'bin', op: '*', a: { k: 'list', a: [a[0]], l }, b: a[1], l };
    if (/^Math\.Round$/.test(Q)) a = a.filter(x => !(x.k === 'mem' && lib(x.o) === 'MidpointRounding'));
    if (a.some(x => x.k === 'star') && !/^(push|print|max|min)$/.test(n)) return bad('… u pozivu se ne prevodi', l);
    if (o.k === 'id' && o.v && o.v.t && o.v.t.k === 'sc' || o.k === 'sc') { if (n === 'skip') return o; if (n === 'nextLine' || n === 'readLine') return op('input', [], l); if (n === 'next') return op('tok', [], l, { t: STR }); if (/^next(Int|Long|Double|Float|Boolean)$/.test(n)) return op('tok', [], l, { t: /Int|Long/.test(n) ? INT : /Bool/.test(n) ? BOOL : DBL }); if (n === 'close') return op('nop', [], l); if (/^hasNext/.test(n)) return op('more', [], l, { t: /Line/.test(n) ? 'l' : /Int/.test(n) ? 'i' : 's' }); return bad('Scanner.' + n + ' se ne prevodi', l); }
    if (/^(Collections|Comparator)\.(reverseOrder|naturalOrder)$/.test(Q)) return e;
    if (L) {
      if (/^math\./i.test(Q)) { const m = n.toLowerCase(); if (m === 'fmod' && PY) return { k: 'bin', op: '%', a: a[0], b: a[1], l }; if (MS[m]) return op('math', a, l, { f: m }); if (/^(max|min)$/.test(m)) { if (a.length === 1 && a[0].k === 'star') return op(m, [a[0].e], l); return op(m, a, l); } if (m === 'abs') return op('abs', a, l); if (m === 'pow') return { k: 'bin', op: '**', a: a[0], b: a[1], l, d: true }; if (m === 'floor' || m === 'ceil' || m === 'ceiling') return op(m === 'floor' ? 'floor' : 'ceil', a, l); if (m === 'trunc' || m === 'truncate') return op('trunc', a, l); if (m === 'round') return op('round', a, l); if (m === 'floordiv') return { k: 'bin', op: '//', a: a[0], b: a[1], l }; if (m === 'floormod') return { k: 'bin', op: 'mod', a: a[0], b: a[1], l }; return bad(Q + ' se ne prevodi', l); }
      if (Q === 'console.log') return op('print', a, l, { js: true }); if (Q === 'process.stdout.write') return op('print', a, l, { end: str('', l) });
      if (Q === 'System.out.println') return op('print', a, l); if (Q === 'System.out.print') return op('print', a, l, { end: str('', l) }); if (/^System\.out\.(printf|format)$/.test(Q)) return op('print', [pf(a, l)], l, { end: str('', l) }); if (Q === 'String.format') return pf(a, l);
      if (/^Console\.Write(Line)?$/.test(Q)) return op('print', a.length > 1 && a[0].k === 'str' ? [csf(a, l)] : a, l, n === 'Write' ? { end: str('', l) } : {}); if (/^string\.Format$/i.test(Q) && CS) return csf(a, l); if (Q === 'Console.ReadLine') return op('input', [], l);
      if (/^(int|Convert|Integer|Long|long)\.(Parse|ToInt32|ToInt64|parseInt|parseLong|valueOf)$/.test(Q)) return op('int', a, l, { sc: n === 'ToInt32' }); if (/^(double|float|decimal|Convert|Double|Float)\.(Parse|ToDouble|ToDecimal|parseDouble|parseFloat|valueOf)$/.test(Q)) return op('flt', a, l);
      if (/^(Integer|Double|String|Character|Convert|Long|Boolean)\.(toString|valueOf|ToString)$/.test(Q)) return op('str', a, l); if (/^(Integer|Double|Long|String)\.compare$/.test(Q) || /^string\.Compare(Ordinal)?$/i.test(Q)) return op('cmp', a, l);
      if (/^(String|string)\.join$/i.test(Q)) return a.length === 2 ? op('join', [a[1], a[0]], l) : op('join', [{ k: 'list', a: a.slice(1), l }, a[0]], l); if (/^string\.IsNullOr(Empty|WhiteSpace)$/i.test(Q)) return { k: 'bin', op: '==', a: a[0], b: str('', l), l };
      if (/^(Character|char)\./.test(Q)) { const m = { isdigit: 'isdigit', isletter: 'isalpha', isalphabetic: 'isalpha', isletterordigit: 'isalnum', isuppercase: 'isupper', islowercase: 'islower', isupper: 'isupper', islower: 'islower', iswhitespace: 'isspace', touppercase: 'upper', tolowercase: 'lower', toupper: 'upper', tolower: 'lower', getnumericvalue: 'dig' }[n.toLowerCase()]; if (m === 'dig') return { k: 'bin', op: '-', a: a[0], b: { k: 'chr', v: '0', l }, l }; if (m) return op(m, a, l, { ch: true }); }
      if (/^(Collections|Arrays|Array)\./.test(Q)) { const c = n.toLowerCase(); if (c === 'sort') return a.length > 2 ? bad(Q + ' s rasponom se ne prevodi', l) : op('sort', [a[0]], l, cmpOf(a[1], l)); if (c === 'reverse') return op('reverse', a, l); if (c === 'max' || c === 'min') return op(c, a, l); if (c === 'swap') return op('swap', [{ k: 'idx', o: a[0], i: a[1], l }, { k: 'idx', o: a[0], i: a[2], l }], l); if (c === 'fill') return op('fill', a, l); if (c === 'tostring') return op('show', a, l); if (c === 'aslist' || c === 'of') return a.length === 1 && a[0].k !== 'num' && a[0].k !== 'str' && JV && c === 'aslist' && a[0].k === 'op' && /^(split|words)$/.test(a[0].n) ? a[0] : a.length === 1 && a[0].k !== 'num' && a[0].k !== 'str' && JV && c === 'aslist' && a[0].k === 'id' ? op('copy', a, l) : { k: 'list', a, l }; if (c === 'addall') return a.length === 2 ? op('extend', a, l) : op('push', a, l); if (c === 'indexof') return op('find', a, l); if (c === 'copyof') return op('resized', a, l); if (c === 'copyofrange') return op('slice', a, l); if (c === 'from') { if (a.length === 1) return op('list', a, l); const q = a[0]; void q; return bad('Array.from s funkcijom se ne prevodi', l); } if (c === 'isarray' || c === 'equals') return bad(Q + ' se ne prevodi', l); if (c === 'frequency') return op('count', a, l); }
      if (Q === 'List.of') return { k: 'list', a, l }; if (Q === 'Integer.sum') return { k: 'bin', op: '+', a: a[0], b: a[1], l }; if (/^sys\.(exit)$|^process\.exit$|^System\.exit$|^Environment\.Exit$/.test(Q)) return op('exit', [], l); if (/^sys\.std/.test(Q)) { if (Q === 'sys.stdin.readline') return op('input', [], l); if (Q === 'sys.stdin.read') return op('readall', [], l); if (Q === 'sys.stdout.write') return op('print', a, l, { end: str('', l) }); }
      if (/^str\.(maketrans)/.test(Q)) return bad(Q + ' se ne prevodi', l); if (L === 'Comparator') return { ...e }; return bad(Q + ' se ne prevodi', l);
    }
    const A = (nm, x) => op(nm, [o, ...a], l, x);
    switch (PY ? n : n.toLowerCase()) {
      // tekst
      case 'upper': case 'touppercase': case 'toupper': case 'toupperinvariant': case 'tolocaleuppercase': return op('upper', [o], l); case 'lower': case 'tolowercase': case 'tolower': case 'casefold': case 'tolowerinvariant': case 'tolocalelowercase': return op('lower', [o], l);
      case 'strip': case 'trim': if (a.length) bad(n + ' sa znakovima se ne prevodi', l); return op('strip', [o], l); case 'rstrip': case 'trimend': case 'trimstart': case 'lstrip': if (a.length && !(a[0].k === 'str' && /^[\s]*$/.test(a[0].v))) bad(n + ' sa znakovima se ne prevodi', l); return op('strip', [o], l);
      case 'capitalize': return op('cap', [o], l); case 'title': case 'center': case 'ljust': case 'rjust': case 'zfill': case 'padstart': case 'padend': case 'padleft': case 'padright': if (n === 'title' || n === 'center') bad(n + ' se ne prevodi', l); return op('pad', [o, a[0], a[1] || str(n === 'zfill' ? '0' : ' ', l)], l, { left: /^(rjust|zfill|padStart|PadLeft)$/.test(n) });
      case 'replace': case 'replaceall': if (a[0].k === 're') { if (!/^[^\\[\](){}.*+?^$|]$|^\\s\+?$/.test(a[0].s) || !/g/.test(a[0].fl)) bad('regularni izraz se ne prevodi', l); return op('replace', [o, str(/^\\s/.test(a[0].s) ? ' ' : a[0].s, l), a[1]], l); } if (JV && n === 'replaceAll' && a[0].k === 'str' && /[\\[\](){}.*+?^$|]/.test(a[0].v)) { if (/^\\s\+?$/.test(a[0].v)) return op('replace', [o, str(' ', l), a[1]], l); bad('regularni izraz se ne prevodi', l); } if (JS && n === 'replace') return op('repl1', [o, ...a], l); return op('replace', [o, a[0], a[1]], l);
      case 'split': { if (!a.length) return op('words', [o], l); let g = a[0]; if (g.k === 're') { if (/^\\s\+?$/.test(g.s)) return op('words', [o], l); if (/^\\?[^\\\w[\]()]$/.test(g.s)) g = str(g.s.slice(-1), l); else bad('regularni izraz se ne prevodi', l); } if (JV && g.k === 'str') { if (/^(\\s\+?| \+)$/.test(g.v)) return op('words', [o], l); g = str(g.v.replace(/^\[(.)\]$/, '$1').replace(/\\(.)/g, '$1'), l); } if (CS && a.length > 1 || CS && g.k === 'list') { if (a[1] && lib(a[1]) === 'StringSplitOptions.RemoveEmptyEntries') return g.k === 'chr' && g.v === ' ' || g.k === 'str' && g.v === ' ' || g.k === 'list' ? op('words', [o], l) : bad('Split s RemoveEmptyEntries prevodi se samo za razmak', l); if (g.k === 'list') g = g.a.length === 1 ? g.a[0] : bad('Split s više znakova se ne prevodi', l); } if (g.k === 'str' && g.v === '') return op('chars', [o], l); if (PY && a.length > 1) bad('split s ograničenjem se ne prevodi', l); return op('split', [o, g], l); }
      case 'splitlines': return op('split', [o, str('\n', l)], l, { lines: true }); case 'join': return PY ? op('join', [a[0], o], l) : op('join', [o, a[0] || str(',', l)], l);
      case 'find': if (!PY) { const f = lamOf(a[0]); return op('findif', [o], l, { f }); } return A('find'); case 'indexof': return A('find'); case 'rfind': case 'lastindexof': return A('rfind'); case 'index': return A('index');
      case 'count': if ((CS || JV) && !a.length) return op('len', [o], l); if (CS && a[0].k === 'lam') return op('countif', [o], l, { f: a[0] }); return A('count'); case 'startswith': return A('starts'); case 'endswith': return A('ends');
      case 'isdigit': case 'isnumeric': case 'isalpha': case 'isupper': case 'islower': case 'isspace': case 'isalnum': return op(n === 'isnumeric' ? 'isdigit' : n, [o], l);
      case 'contains': case 'includes': return A('contains'); case 'substring': return CS ? op('slice', [o, a[0], a[1] ? plus(a[0], a[1], l) : null], l, { ex: true }) : op('slice', [o, a[0], a[1] || null], l, { ex: JV }); case 'substr': return op('slice', [o, a[0], a[1] ? plus(a[0], a[1], l) : null], l);
      case 'slice': case 'sublist': return op('slice', [o, a[0] || num(0, l), a[1] || null], l); case 'getrange': return op('slice', [o, a[0], plus(a[0], a[1], l)], l);
      case 'getlength': { let b = o; for (let k = +((a[0] || {}).s || 0); k > 0; k--) b = { k: 'idx', o: b, i: num(0, l), l }; return op('len', [b], l); }
      case 'charat': case 'elementat': return { k: 'idx', o, i: a[0] || num(0, l), l }; case 'at': return { k: 'idx', o, i: a[0], l, py: true }; case 'charcodeat': case 'codepointat': return op('ord', [{ k: 'idx', o, i: a[0] || num(0, l), l }], l); case 'length': case 'size': return op('len', [o], l); case 'isempty': return op('empty', [o], l); case 'isblank': return op('empty', [op('strip', [o], l)], l);
      case 'repeat': return op('rep', [o, a[0]], l); case 'tochararray': case 'chars': return op('chars', [o], l); case 'equals': return { k: 'bin', op: '==', a: o, b: a[0], l }; case 'equalsignorecase': return { k: 'bin', op: '==', a: op('lower', [o], l), b: op('lower', [a[0]], l), l }; case 'compareto': case 'localecompare': return op('cmp', [o, a[0]], l); case 'concat': return op('cat', [o, ...a], l);
      case 'tostring': return a.length && CS && a[0].k === 'str' ? { k: 'fstr', p: [{ e: o, spec: a[0].v }], l } : a.length && JS ? bad('toString(baza) se ne prevodi', l) : op('str', [o], l); case 'tofixed': return op('dec', [o, a[0] || num(0, l)], l); case 'valueof': case 'intvalue': case 'doublevalue': return o; case 'format': return pyFmt(o, a, l); case 'deletecharat': return op('delAt', [o, a[0]], l, { mut: true });
      // liste
      case 'append': return o.k === 'op' && o.n === 'push' ? op('push', [...o.a, a[0]], l) : op('push', [o, a[0]], l); case 'push': return op('push', [o, ...a], l); case 'add': return a.length === 2 ? op('insert', [o, ...a], l) : op('push', [o, a[0]], l); case 'addlast': return A('push'); case 'addfirst': case 'unshift': return op('insert', [o, num(0, l), a[0]], l); case 'extend': case 'addrange': return A('extend'); case 'addall': return a.length > 1 ? bad('addAll s indeksom se ne prevodi', l) : A('extend');
      case 'pop': return a.length ? op('popAt', [o, a[0]], l) : op('pop', [o], l); case 'removelast': return op('pop', [o], l); case 'shift': case 'removefirst': return op('popAt', [o, num(0, l)], l); case 'removeat': return op('popAt', [o, a[0]], l); case 'removerange': return op('splice', [o, a[0], a[1]], l); case 'remove': return PY || CS ? op(CS && a.length === 2 ? 'cut' : 'remV', [o, ...a], l) : op('rem', [o, a[0]], l); case 'removeif': case 'removeall': return a[0].k === 'lam' ? op('remif', [o], l, { f: a[0] }) : bad(n + ' se ne prevodi', l);
      case 'insert': return A('insert'); case 'splice': return op('splice', [o, a[0], a[1] || null, ...a.slice(2)], l); case 'clear': return op('clear', [o], l); case 'copy': case 'clone': case 'tolist': case 'toarray': return op('copy', [o], l); case 'reverse': return op('reverse', [CS && a.length === 2 ? op('slice', [o, a[0], plus(a[0], a[1], l)], l) : o], l); case 'get': if (JV && !a.length) return o; return { k: 'idx', o, i: a[0], l }; case 'set': return { k: 'asg', op: '=', a: { k: 'idx', o, i: a[0], l }, b: a[1], l }; case 'fill': return A('fill');
      case 'sort': if (CS && a.length === 3) return op('sort', [op('slice', [o, a[0], plus(a[0], a[1], l)], l)], l, cmpOf(a[2], l)); return PY ? op('sort', [o], l, pyK(a, l)) : op('sort', [o], l, cmpOf(a[0], l)); case 'orderby': case 'orderbydescending': { const f = lamOf(a[0]); return op('sorted', [o], l, { key: f.e && f.e.k === 'id' ? null : f, rev: /desc/i.test(n) ? { k: 'bool', v: true } : null }); }
      case 'map': case 'select': return op('map', [o, a[0]], l); case 'filter': case 'where': return op('filter', [o, a[0]], l); case 'foreach': return op('foreach', [o, a[0]], l); case 'some': case 'any': return a.length ? op('any', [op('map', [o, a[0]], l)], l) : { k: 'un', op: '!', a: op('empty', [o], l), l }; case 'every': case 'all': return op('all', [op('map', [o, a[0]], l)], l); case 'reduce': return op('reduce', [o, a[0], a[1]], l);
      case 'sum': case 'max': case 'min': return op(n.toLowerCase(), a.length && !(JV && n !== 'sum') ? [op('map', [o, a[0]], l)] : [o], l); case 'average': return { k: 'bin', op: 'div', a: op('sum', [o], l), b: op('len', [o], l), l }; case 'first': return { k: 'idx', o, i: num(0, l), l }; case 'last': return { k: 'idx', o, i: num(-1, l), l, py: true }; case 'findindex': return op('findixif', [o], l, { f: lamOf(a[0]) });
      case 'maptoint': case 'maptodouble': case 'maptoobj': case 'maptolong': return a[0].k === 'lam' && !(a[0].e && a[0].e.k === 'id') ? op('map', [o, a[0]], l) : o; case 'getasint': case 'getasdouble': case 'orelse': case 'boxed': case 'asdoublestream': return o; case 'collect': return op('copy', [o], l); case 'limit': return op('slice', [o, num(0, l), a[0]], l); case 'skip': return op('slice', [o, a[0], null], l);
      case 'anymatch': return op('any', [op('map', [o, a[0]], l)], l); case 'allmatch': return op('all', [op('map', [o, a[0]], l)], l); case 'nonematch': return { k: 'un', op: '!', a: op('any', [op('map', [o, a[0]], l)], l), l };
      case 'stream': if (JV) return o;
      case 'keys': case 'entries': case 'values': if (n === 'entries') return op('enumerate', [o], l); return bad('.' + n + '() se ne prevodi', l);
    }
    return bad('.' + n + '() se ne prevodi', l);
  };
  const pyFmt = (o, a, l) => { if (o.k !== 'str') return bad('format mora biti tekst', l); let k = 0; const p = parts(o.v.replace(/\\/g, '\\\\'), 'py').map(x => (typeof x === 'string' ? x : { e: (x.src === '' ? a[k++] : /^\d+$/.test(x.src) ? a[+x.src] : KW(a, x.src)) || bad('nedostaje vrijednost za {}', l), spec: x.spec })); return { k: 'fstr', p, l }; };
  const lowS = b => { for (let k = 0; k < b.length; k++) { const s = b[k]; for (const q of ['a', 'b', 'c', 'e', 'it']) { if (s[q] && s[q].k) s[q] = low(s[q]); } if (s.k === 'for') { lowS(s.a); s.s.forEach(x => (x.e = low(x.e))); } if (s.k === 'switch') s.cs.forEach(c => (c.v = c.v.map(low))); subB(s).forEach(lowS); if (s.k === 'expr' && s.e.k === 'asg') { s.k = 'asg'; s.op = s.e.op === '/=' && JS ? 'div=' : s.e.op; s.a = s.e.a; s.b = s.e.b; delete s.e; } if (JS && s.k === 'asg' && s.op === '=' && s.a.k === 'op' && s.a.n === 'len') { s.k = 'expr'; s.e = s.b.k === 'num' && s.b.s === '0' ? op('clear', [s.a.a[0]], s.l) : op('lset', [s.a.a[0], s.b], s.l); delete s.a; delete s.b; delete s.op; } if (PY && s.k === 'asg' && s.op === '=' && s.a.k === 'op' && s.a.n === 'slice') { const w = JSON.stringify, id = z => w(z, (k, v) => (k === 'v' || k === 'l' ? undefined : v)), A = s.a.a, r = s.b; s.k = 'expr'; s.e = /^(rev|sorted)$/.test(r.k === 'op' && r.n) && id(r.a[0]) === id(s.a) ? (r.n === 'rev' ? op('reverse', [s.a], s.l) : op('sort', [s.a], s.l, { key: r.key, rev: r.rev, cmp: r.cmp })) : op('slset', [A[0], A[1], A[2], r], s.l); delete s.a; delete s.b; delete s.op; } } };
  all.forEach(f => { f.ps.forEach(q => q.d && (q.d = low(q.d))); lowS(f.b); }); (PR.globs || []).forEach(s => s.e && (s.e = low(s.e)));

  /* ----- tipovi ----- */
  let chg = false; const setV = (v, t, l) => { if (!t || t.k === 'void') return; if (v.fx && !(isV(v.t) && isV(t)) && v.t) return; const n = join(v.t, t, l); if (!same(n, v.t)) { v.t = n; chg = true; } };
  const setT = (e, t) => { // tip elementa liste iz append, insert, a[i] = …
    if (!e || !t) return; if (e.k === 'call' && e.fn && isV(t) && isV(e.fn.ret)) { const n = join(e.fn.ret, t, e.l); if (!same(n, e.fn.ret)) { e.fn.ret = n; chg = true; } return; } if (e.k === 'id' && e.v) setV(e.v, t, e.l); else if (e.k === 'idx') { const o = ty(e.o); if (!isTx(o)) setT(e.o, vec(t)); } else if (e.k === 'list' || e.k === 'op') e.nt = join(e.nt || null, t, e.l);
  };
  const LT = e => (e.a.length ? e.a.map(x => (x.k === 'star' ? (ty(x.e) || {}).e : ty(x))).reduce((a, b) => join(a, b, e.l), null) : null);
  const itT = (it, l) => { if (it.k === 'tup') it.k = 'list'; if (it.k === 'op' && it.n === 'range') { it.a.forEach(ty); return INT; } const t = ty(it); if (!t) return null; if (t.k === 'str') return CHR; if (isV(t)) return t.e; return bad('petlja se ne može kretati kroz ovu vrijednost (' + tn(t) + ')', l); };
  const eachT = (vs, it, l) => { // for i, x in enumerate(a); for a, b in zip(x, y)
    const set = (x, t) => { const v = x.k ? x.v : x; if (x.k === 'tup') { unp(x.a, t); return; } if (v) setV(v, t, l); };
    const unp = (xs, t) => { if (!t) return; if (!isT(t)) bad('raspakiranje u petlji se prevodi samo za n-torke', l); if (t.ts.length !== xs.length) bad('broj varijabli i vrijednosti nije isti', l); xs.forEach((x, k) => set(x, t.ts[k])); };
    if (vs.length === 1) return set(vs[0], itT(it, l));
    if (it.k === 'op' && it.n === 'enumerate' && vs.length === 2) { ty(it.a[1] || it.a.kw && it.a.kw.start); set(vs[0], INT); set(vs[1], itT(it.a[0], l)); return; } if (it.k === 'op' && it.n === 'zip' && vs.length === it.a.length) { it.a.forEach((x, k) => set(vs[k], itT(x, l))); return; } unp(vs, itT(it, l)); return;
  };
  const lamT = (f, ts) => { const q = lamOf(f); f.L = f.L || q; const z = f.L; ts.forEach((t, k) => z.v[k] && t && setV(z.v[k], t, f.l)); if (z.call) { z.call.ps.forEach((p, k) => ts[k] && setV(p.v, ts[k], f.l)); return z.call.ret; } if (z.b) return bad('funkcija od više naredbi kao argument se ne prevodi', f.l); return ty(z.e); };
  const ty = e => { if (!e) return null; const t = ty0(e); if (t) e.t0 = t; return e.t0 || null; };
  const ty0 = e => {
    const l = e.l, a = e.a;
    switch (e.k) {
      case 'raw': return e.t0;
      case 'num': return /[.eE]/.test(e.s) && !/^-?0x/i.test(e.s) ? DBL : INT; case 'str': case 'fstr': if (e.k === 'fstr') e.p.forEach(q => q.e && ty(q.e)); return STR; case 'chr': return CHR; case 'bool': return BOOL;
      case 'id': return e.v ? e.v.t : null; case 'sc': return T('sc'); case 'tup': return tupT(a.map(ty));
      case 'list': { if (e.a.length === 1 && e.a[0].k === 'star') { const q = ty(e.a[0].e); if (q && q.k === 'str') { const x = e.a[0].e; e.k = 'op'; e.n = 'chars'; e.a = [x]; return ty(e); } } const t = join(LT(e), e.nt && isV(e.nt) ? e.nt.e : null, l); if (e.t && isV(e.t)) return join(e.t, vec(t), l); return vec(t); }
      case 'comp': e.fs.forEach(q => { eachT(q.v, q.it, l); if (q.c) ty(q.c); }); return vec(ty(e.e));
      case 'cond': ty(e.c); return join(ty(a), ty(e.b), l); case 'un': ty(a); return e.op === '!' ? BOOL : ty(a); case 'inc': return ty(a); case 'asg': { const t = ty(e.b); if (a.k === 'idx') ty(a); setT(a, t); return ty(a); }
      case 'idx': { ty(e.i); const t = ty(e.o); return !t ? null : t.k === 'str' || JS && t.k === 'chr' && e.i.k === 'num' && e.i.s === '0' ? CHR : isV(t) ? t.e : isT(t) ? t.ts[tupI(e.i, t, l)] : bad('[ ] se ne može primijeniti na ovu vrijednost (' + tn(t) + ')', l); }
      case 'mem': return bad('.' + e.n + ' se ne prevodi', l); case 'lam': return null; case 're': return bad('regularni izraz se ne prevodi', l);
      case 'call': { const f = e.fn; if (a.length + Object.keys(a.kw || {}).length > f.ps.length) bad('funkcija ' + f.n + ' ima ' + f.ps.length + ' parametara', l); f.ps.forEach((p, k) => { const x = a[k] || a.kw && a.kw[p.n] || p.d; if (!x) bad('nedostaje argument ' + p.n + ' funkcije ' + f.n, l); const t = ty(x); if (t) setV(p.v, t, l); if (isV(p.v.t)) setT(x, p.v.t); }); return f.ret; }
      case 'bin': {
        let x = ty(a), y = ty(e.b); const o = e.op; if (/^(&&|\|\||\?\?)$/.test(o)) return x && y && x.k !== 'bool' && same(x, y) && !JV && !CS ? x : BOOL; if (CMPO.test(o)) { if (isV(x) && isV(y)) { setT(a, y); setT(e.b, x); } return BOOL; }
        if (o === '+') { if (x && y && (isTx(x) || isTx(y))) { if (x.k === 'chr' && y.k !== 'str' && !PY && !JS) return INT; if (y.k === 'chr' && x.k !== 'str' && !PY && !JS) return INT; if (PY && (isN(x) || isN(y))) bad('tekst i broj ne mogu se zbrojiti; koristi str()', l); return STR; } if (isV(x) || isV(y)) { if (JS || !PY) bad('zbrajanje lista se ne prevodi', l); return join(x, y, l); } if (x && y && (x.k === 'str' || y.k === 'str')) return STR; return !x || !y ? (x || y ? (isTx(x || y) ? STR : null) : null) : x.k === 'dbl' || y.k === 'dbl' ? DBL : INT; }
        if (o === '*' && (PY || a.k === 'list')) { if (isV(x) || isTx(x)) return x.k === 'chr' ? STR : x; if (isV(y) || isTx(y)) return y.k === 'chr' ? STR : y; } if (o === 'mod' && x && x.k === 'str') return bad('stari oblik ispisa % u ovom obliku se ne prevodi', l);
        if (!x || !y) return o === 'div' ? DBL : null; if (o === 'div') return DBL; if (o === '**') return !e.d && !JS && x.k !== 'dbl' && y.k !== 'dbl' || JS && x.k !== 'dbl' && e.b.k === 'num' && y.k === 'int' && !/^-/.test(e.b.s) ? INT : DBL; return x.k === 'dbl' || y.k === 'dbl' ? DBL : INT;
      }
      case 'op': return tyOp(e, a, l);
    }
    return bad('izraz se ne prevodi (' + e.k + ')', l);
  };
  const tupI = (i, t, l) => { const k = i.k === 'num' ? Number(i.s) : i.k === 'un' && i.op === '-' && i.a.k === 'num' ? -i.a.s : NaN, j = k < 0 ? k + t.ts.length : k; return Number.isInteger(j) && j >= 0 && j < t.ts.length ? j : bad('indeks n-torke mora biti broj manji od broja vrijednosti', l); };
  const tyOp = (e, a, l) => {
    if (e.n === 'contains' && a[0].k === 'tup') a[0].k = 'list';
    const t0 = a[0] && !/^(lam|star)$/.test(a[0].k) && !/^(enumerate|zip)$/.test(e.n) ? ty(a[0]) : null, rest = () => a.slice(1).forEach(x => x && x.k !== 'lam' && ty(x));
    switch (e.n) {
      case 'print': a.forEach(x => ty(x.k === 'star' ? x.e : x)); [e.sep, e.end].forEach(x => x && ty(x)); return VOID;
      case 'input': case 'str': case 'strip': case 'replace': case 'repl1': case 'join': case 'dec': case 'cap': case 'pad': case 'readall': case 'show': rest(); if (e.n === 'pad') return STR; return STR; case 'upper': case 'lower': return t0 && t0.k === 'chr' ? CHR : STR; case 'chr': return CHR; case 'tok': return e.t; case 'more': case 'starts': case 'ends': case 'contains': case 'empty': case 'isdigit': case 'isalpha': case 'isupper': case 'islower': case 'isspace': case 'isalnum': rest(); if (e.n === 'contains' && isV(t0)) setT(a[0], vec(ty(a[1]))); return BOOL;
      case 'zo': rest(); return { f: STR, t: STR, d: DBL, c: CHR }[e.f[1]] || INT; case 'len': case 'ord': case 'int': case 'find': case 'rfind': case 'index': case 'count': case 'cmp': case 'countif': case 'findixif': rest(); if (e.f) lamT(e.f, [t0 && t0.e]); return INT; case 'flt': return DBL; case 'num': return t0 && t0.k === 'dbl' ? DBL : INT; case 'math': return DBL; case 'floor': case 'ceil': case 'trunc': return CS && e.n !== 'trunc' || JV ? DBL : INT; case 'round': rest(); return a.length > 1 || CS ? DBL : INT; case 'abs': return t0; case 'cast': return e.t;
      case 'any': case 'all': return BOOL; case 'cat': rest(); if (isV(t0)) return a.map(ty).reduce((x, y) => join(x, y, l)); return STR;
      case 'max': case 'min': return a.length === 1 ? (isV(t0) ? t0.e : t0 && t0.k === 'str' ? CHR : null) : a.map(ty).reduce((x, y) => join(x, y, l)); case 'sum': return isV(t0) ? (t0.e && t0.e.k === 'bool' ? INT : t0.e) : null;
      case 'split': case 'words': rest(); return vec(STR); case 'chars': return vec(CHR); case 'list': return a[0].k === 'op' && a[0].n === 'range' ? vec(INT) : t0 && t0.k === 'str' ? vec(CHR) : t0; case 'range': a.forEach(ty); return vec(INT); case 'mapT': return vec({ int: INT, flt: DBL, str: STR }[e.f]); case 'map': return vec(lamT(a[1], [itT(a[0], l)])); case 'filter': { const q = itT(a[0], l); lamT(a[1], [q]); return vec(q); }
      case 'slice': rest(); return t0 && t0.k === 'chr' ? STR : t0; case 'step': case 'rev': case 'sorted': rest(); if (e.cmp) { const z = itT(a[0], l); lamT(e.cmp, [z, z]); } if (e.key) lamT(e.key, [itT(a[0], l)]); if (e.rev) ty(e.rev); return t0 && t0.k === 'str' ? (e.n === 'sorted' ? vec(CHR) : STR) : t0; case 'copy': return e.t ? join(e.t, t0, l) : t0 && t0.k === 'str' ? t0 : t0; case 'resized': rest(); return t0;
      case 'newarr': { let t = e.t; a.forEach(x => ty(x)); if (e.nt) { const q = a.reduce(z => (z && z.e) || null, e.nt); t = join(t, q, l); } a.forEach(() => (t = vec(t))); return t; }
      case 'rep': rest(); return t0 && isV(t0) ? t0 : STR; case 'findif': lamT(e.f, [t0 && t0.e]); return t0 && t0.e; case 'reduce': { const t = join(t0 && t0.e, a[2] ? ty(a[2]) : null, l); const r = lamT(a[1], [t, t0 && t0.e]); return join(t, r, l); }
      case 'push': if (t0 && t0.k === 'str') { rest(); return VOID; } a.slice(1).forEach(x => setT(a[0], x.k === 'star' ? ty(x.e) : vec(ty(x)))); rest0(a); return VOID; case 'insert': rest(); if (!(t0 && t0.k === 'str')) setT(a[0], vec(ty(a[2]))); return VOID; case 'fill': rest(); setT(a[0], vec(ty(a[1]))); return t0 || VOID; case 'extend': rest(); setT(a[0], ty(a[1]) && ty(a[1]).k === 'str' ? vec(CHR) : ty(a[1])); return VOID; case 'splice': rest(); a.slice(3).forEach(x => setT(a[0], vec(ty(x)))); return VOID;
      case 'pop': case 'popAt': rest(); return isV(t0) ? t0.e : null; case 'rem': rest(); return isV(t0) ? t0.e : null; case 'remV': case 'cut': rest(); if (CS && t0 && t0.k === 'str') return STR; return VOID; case 'remif': lamT(e.f, [t0 && t0.e]); return VOID; case 'foreach': lamT2(a[1], t0, l); return VOID; case 'reverse': return t0; case 'revr': rest(); return VOID; case 'slset': rest(); if (isV(ty(a[3]))) setT(a[0], ty(a[3]).e); return VOID; case 'lset': rest(); return VOID; case 'sort': if (e.cmp) lamT(e.cmp, [t0 && t0.e, t0 && t0.e]); if (e.key) lamT(e.key, [t0 && t0.e]); return t0; case 'swap': rest(); return VOID; case 'clear': case 'exit': case 'nop': case 'delAt': rest(); return VOID;
      case 'enumerate': ty(a[1] || a.kw && a.kw.start); return vec(tupT([INT, itT(a[0], l)])); case 'zip': return vec(tupT(a.map(x => itT(x, l))));
    }
    return bad(e.n + ' se ne prevodi', l);
  };
  const rest0 = a => a.slice(1).forEach(x => ty(x.k === 'star' ? x.e : x));
  const lamT2 = (f, t, l) => { const z = f.L = f.L || lamOf(f); if (z.v[0] && t) setV(z.v[0], t.k === 'str' ? CHR : t.e, l); if (z.v[1]) setV(z.v[1], INT, l); if (z.b) stT(z.b); else if (z.e) ty(z.e); else ty0Call(z, t); };
  const ty0Call = (z, t) => z.call.ps[0] && setV(z.call.ps[0].v, t && t.e, z.l);
  const stT = b => {
    for (const s of b) {
      if (s.k === 'decl') { if (s.e) { const t = ty(s.e); if (!s.t) setV(s.v, t, s.l); else if (isV(s.v.t) && isV(t)) { setV(s.v, t, s.l); setT(s.e, s.v.t); } } if (s.e && isV(s.v.t)) setT(s.e, s.v.t); }
      else if (s.k === 'asg') {
        if (s.a.k === 'tup' || s.a.k === 'list') { const A = s.a.a; if (s.b.k === 'tup' || s.b.k === 'list') { if (s.b.a.length !== A.length) bad('broj varijabli i vrijednosti nije isti', s.l); A.forEach((x, k) => { const t = ty(s.b.a[k]); if (x.k === 'idx') ty(x); setT(x, t); }); } else { const t = ty(s.b); A.forEach(x => { if (t && t.k === 'str') setT(x, CHR); else if (isV(t)) setT(x, t.e); }); if (isT(t)) { if (t.ts.length !== A.length) bad('broj varijabli i vrijednosti nije isti', s.l); A.forEach((x, k) => setT(x, t.ts[k])); } } }
        else { const t = ty(s.b), o = s.op.slice(0, -1); if (s.a.k === 'idx') ty(s.a); if (o === '') { setT(s.a, t); if (isV(ty(s.a))) setT(s.b, ty(s.a)); } else { const x = ty(s.a); if (isV(x) && PY && o === '+') setT(s.a, t && t.k === 'str' ? vec(CHR) : t); else if (o === 'div') setT(s.a, DBL); else if (t && x && !(isTx(x) && isN(t))) setT(s.a, isTx(x) && isTx(t) ? STR : t); } }
      }
      else if (s.k === 'each') { eachT(s.v, s.it, s.l); stT(s.b); }
      else if (s.k === 'return') { const f = cur; if (s.e && f !== M) { const t = ty(s.e); if (t) { const n = f.retF ? f.ret : join(f.ret, t, s.l); if (!same(n, f.ret)) { f.ret = n; chg = true; } if (isV(f.ret)) setT(s.e, f.ret); } } }
      else if (s.k === 'for') { stT(s.a); if (s.c) ty(s.c); s.s.forEach(x => stT([x])); stT(s.b); }
      else if (s.k === 'del') { ty(s.e.k === 'op' ? s.e.a[0] : s.e); }
      else { heads(s).forEach(ty); subB(s).forEach(stT); }
    }
  };
  const rtV = e => (e && e.k === 'id' ? e.v : null);
  fns.forEach(f => (f.retF = !!f.ret)); let pass = 0;
  do { chg = false; (PR.globs || []).forEach(s => stT([s])); for (const f of all) { cur = f; f.ps.forEach(q => q.d && setV(q.v, ty(q.d), q.l)); stT(f.b); } } while (chg && ++pass < 30);
  // funkcija koja se ne poziva: vrsta parametra iz njegove upotrebe
  { const un = fns.filter(f => f.ps.some(q => !q.v.t)); if (un.length) { un.forEach(f => { const L = new Set(); walkS(f.b, e => { const v = e.k === 'idx' ? rtV(e.o) : e.k === 'op' && /^(len|push|sort|sorted|reverse|insert|pop|popAt|sum|slice|splice|clear|contains)$/.test(e.n) ? rtV(e.a[0]) : null; if (v) L.add(v); }, s => { if (s.k === 'each' && s.it.k === 'id') L.add(s.it.v); }); f.ps.forEach(q => { if (!q.v.t) q.v.t = L.has(q.v) ? vec(INT) : INT; }); }); pass = 0; do { chg = false; for (const f of all) { cur = f; stT(f.b); } } while (chg && ++pass < 30); } }
  fns.forEach(f => { if (!f.ret) f.ret = VOID; });

  /* ----- mijenja li se varijabla (kopija ili referenca) ----- */
  const rootV = e => { while (e && /^(idx)$/.test(e.k)) e = e.o; return e && e.k === 'id' ? e.v : null; }, mut = new Set(), nas = new Map(), refs = [];
  const MUT = /^(push|insert|fill|extend|splice|pop|popAt|rem|remV|remif|reverse|sort|clear|delAt|revr|slset|lset)$/;
  all.forEach(f => walkS(f.b, e => { if (e.k === 'op' && MUT.test(e.n)) { const v = rootV(e.a[0]); if (v) mut.add(v); else if (e.a[0] && e.a[0].k === 'op' && e.a[0].n === 'slice' && /^(sort|reverse|clear|fill)$/.test(e.n)) { const v2 = rootV(e.a[0].a[0]); if (v2) mut.add(v2); } } if (e.k === 'op' && e.n === 'swap') { const v = rootV(e.a[0]); if (v) mut.add(v); } if (e.k === 'asg' || e.k === 'inc') { const v = rootV(e.a); if (v && e.a.k === 'idx') mut.add(v); else if (v) nas.set(v, (nas.get(v) || 0) + 1); } if (e.k === 'call') e.fn.ps.forEach((p, k) => { const v = e.a[k] && rootV(e.a[k]); if (v && isV(p.v.t)) refs.push([p.v, v]); }); }, s => { if (s.k === 'asg') (/^(tup|list)$/.test(s.a.k) ? s.a.a : [s.a]).forEach(x => { const v = rootV(x); if (v && (x.k === 'idx' || s.op !== '=' && isV(v.t))) mut.add(v); else if (v) nas.set(v, (nas.get(v) || 0) + 1); }); if (s.k === 'decl' && s.e) nas.set(s.v, (nas.get(s.v) || 0) + 1); if (s.k === 'del') { const v = rootV(s.e.k === 'op' ? s.e.a[0] : s.e); if (v) mut.add(v); } if (s.k === 'each' && s.v.length === 1 && s.v[0].v && isV(s.v[0].v.t)) { const v = rootV(s.it); if (v) refs.push([s.v[0].v, v]); } }));
  for (let c = true; c;) { c = false; refs.forEach(([p, v]) => { if (mut.has(p) && !mut.has(v)) { mut.add(v); c = true; } }); }

  /* ----- ispis u C++-u ----- */
  const taken = new Set([...F.keys()]); all.forEach(f => { names(f.b).forEach(n => taken.add(n)); f.ps.forEach(q => taken.add(q.n)); });
  const fresh = b => { let n = b, k = 2; while (taken.has(n) || RW.test(n)) n = b + k++; taken.add(n); return n; };
  const ct = (t, l) => { if (!t) return bad('vrsta podatka se ne može odrediti (prazna lista ili varijabla bez vrijednosti)', l); if (t.k === 'vec') { inc.add('vector'); return 'vector<' + ct(t.e || INT, l) + '>'; } if (t.k === 'tup') { inc.add(t.ts.length === 2 ? 'utility' : 'tuple'); return (t.ts.length === 2 ? 'pair<' : 'tuple<') + t.ts.map(x => ct(x, l)).join(', ') + '>'; } if (t.k === 'str') inc.add('string'); return { int: 'int', dbl: 'double', bool: 'bool', chr: 'char', str: 'string', void: 'void' }[t.k] || bad('ova vrsta podatka se ne prevodi', l); };
  const R = (s, p = 20) => ({ s, p }), W = (r, p) => (r.p < p ? '(' + r.s + ')' : r.s), sf = (n, a) => { sfs.add(n); inc.add('string'); return R(n + '(' + a.join(', ') + ')'); };
  const q1 = (s, q) => q + [...s].map(c => (c === '\n' ? '\\n' : c === '\t' ? '\\t' : c === '\r' ? '\\r' : c === '\0' ? '\\0' : c === '\\' || c === q ? '\\' + c : c)).join('') + q, qs = s => q1(s, '"'), qc = s => q1(s, "'");
  let pre = []; const nn = x => { x = x || {}; if (x.k === 'num') return !/^-/.test(x.s); if (x.k === 'op') return /^(len|ord|count|abs)$/.test(x.n); if (x.k === 'id') return !!(x.v && x.v.nn); if (x.k === 'bin' && /^(\+|\*|\/\/|mod|%|\/)$/.test(x.op)) return nn(x.a) && nn(x.b); return false; };
  const lit1 = e => e.k === 'str' && [...e.v].length === 1 && e.v.charCodeAt(0) < 128;
  const addN = (e, k) => { const r = ex(e); if (e.k === 'num') return String(Number(e.s) + k); if (!k) return r.s; const m = /^(.*) ([+-]) (\d+)$/.exec(r.s); if (m && r.p === 11 && !/[(]/.test(m[1])) { const v = (m[2] === '-' ? -1 : 1) * m[3] + k; return !v ? m[1] : m[1] + (v < 0 ? ' - ' : ' + ') + Math.abs(v); } return W(r, 11) + (k < 0 ? ' - ' : ' + ') + Math.abs(k); };
  // n-torka: {a, b}; vrijednost na mjestu k
  const tupE = (e, t) => R('{' + e.a.map((x, k) => (isV(t.ts[k]) ? (x.k === 'list' && !x.a.some(q => q.k === 'star') ? ex({ ...x, t: t.ts[k], t0: t.ts[k] }).s : hold(x)) : cvB(x, t.ts[k]).s)).join(', ') + '}');
  const cvB = (x, t) => (x.k === 'tup' && isT(t) ? tupE(x, t) : cv(x, t)); // unutar liste dovoljno je {a, b}
  const tupG = (s, t, k) => (t.ts.length === 2 ? s + (k ? '.second' : '.first') : 'get<' + k + '>(' + s + ')');
  const tupP = (s, t, out) => { out.push('"("'); t.ts.forEach((x, k) => { if (k) out.push('", "'); const v = tupG(s, t, k); if (isT(x)) tupP(v, x, out); else if (isV(x)) out.push({ v, t: x.e ? x : vec(INT) }); else if (isTx(x)) out.push('"\'"', v, '"\'"'); else if (x.k === 'bool') out.push('(' + v + ' ? "True" : "False")'); else out.push(v); }); out.push('")"'); return out; };
  // spojeni susjedni tekstovi u ispisu
  const mrg = a => { const r = []; a.forEach(x => { const z = r[r.length - 1]; if (typeof z === 'string' && typeof x === 'string' && /^"/.test(x) && /^"/.test(z)) r[r.length - 1] = z.slice(0, -1) + x.slice(1); else r.push(x); }); return r; };
  // naredbe za ispis dijelova; lista unutar n-torke ispisuje se svojom funkcijom
  const tupL = P => { const L = []; let c = []; const fl = () => { if (c.length) L.push('cout << ' + c.join(' << ') + ';'); c = []; }; mrg(P).forEach(x => { if (typeof x === 'string') c.push(x); else { fl(); L.push(prV(x.t) + '(' + x.v + ');'); } }); fl(); return L; };
  // vrijednost pretvorena u tip t
  const cv = (e, t) => {
    const f = ty(e); if (t && f && isT(t) && e.k === 'tup') { const n = fresh('par'), r = []; decl(n, t, e, r); pre.push(...r); return R(n); } if (!t || !f || same(f, t)) return ex(e);
    if (t.k === 'chr' && f.k === 'str') { if (e.k === 'str' && lit1(e)) return R(qc(e.v)); return R(W(ex(e), 14) + '[0]', 14); }
    if (t.k === 'str') { if (f.k === 'chr') return e.k === 'chr' ? R(qs(e.v)) : R('string(1, ' + ex(e).s + ')'); if (f.k === 'bool') return R(W(ex(e), 4) + ' ? ' + (PY ? '"True" : "False"' : CS ? '"True" : "False"' : '"true" : "false"'), 3); if (isN(f)) { inc.add('string'); return R('to_string(' + ex(e).s + ')'); } }
    if (t.k === 'int' && f.k === 'dbl') return R('(int)' + W(ex(e), 13), 13); if (isV(t) && isV(f) && e.k === 'list') { e.t = t; e.t0 = t; return ex(e); }
    return ex(e);
  };
  const vl = e => { const r = ex(e); return e.k === 'str' ? R('string(' + r.s + ')') : r; };
  const cnd = e => { const t = ty(e); if (t && e.k !== 'bin' && e.k !== 'un' || t && !/^bool$/.test(t.k)) { if (isV(t)) return R(W(ex(e), 14) + '.size() > 0', 9); if (t.k === 'str') return R(W(ex(e), 8) + ' != ""', 8); } if (e.k === 'bin' && /^(&&|\|\|)$/.test(e.op)) { const p = e.op === '&&' ? 5 : 4, A = cnd(e.a), B = cnd(e.b); return R((e.op === '||' && A.p === 5 ? '(' + A.s + ')' : W(A, p)) + ' ' + e.op + ' ' + (e.op === '||' && B.p === 5 ? '(' + B.s + ')' : W(B, p + 1)), p); } if (e.k === 'un' && e.op === '!') { const q = ty(e.a); if (isV(q)) return R(W(ex(e.a), 14) + '.size() == 0', 9); if (q && q.k === 'str') return R(W(ex(e.a), 8) + ' == ""', 8); return neg(e.a); } return ex(e); };
  const neg = e => { const o = { '==': '!=', '!=': '==', '<': '>=', '>': '<=', '<=': '>', '>=': '<' }; if (e.k === 'op' && e.n === 'contains') return contains(e, true); if (e.k === 'bin' && /^[!=]=$/.test(e.op)) return ex({ ...e, op: o[e.op], t0: BOOL }); return R('!' + W(cnd(e), 13), 13); };
  // vrijednost spremljena u varijablu (za petlje i algoritme)
  const hold = (e, nm = e.k === 'op' && /^(words|split)$/.test(e.n) ? 'dijelovi' : 'lista') => { if (e.k === 'id' && e.v || e.k === 'idx' && isV(ty(e))) return ex(e).s; const t = ty(e), n = fresh(nm); decl(n, t, e, pre); return n; };
  const contains = (e, no) => { const [o, x] = e.a, t = ty(o), l = e.l; if (o.k === 'list') { const v = o.a.map(y => W(ex({ k: 'bin', op: no ? '!=' : '==', a: x, b: y, l }), 8)); return R(v.join(no ? ' && ' : ' || '), no ? 5 : 4); } if (o.k === 'op' && o.n === 'range') { const r = R(W(ex(x), 9) + ' >= ' + W(ex(o.a[0]), 10) + ' && ' + W(ex(x), 9) + ' < ' + W(ex(o.a[1]), 10), 5); return no ? R('!(' + r.s + ')', 13) : r; } if (isV(t)) { inc.add('algorithm'); const s = hold(o); return R('find(' + s + '.begin(), ' + s + '.end(), ' + cv(x, t.e).s + ') ' + (no ? '==' : '!=') + ' ' + s + '.end()', 8); } sf('nadji', []); return R('nadji(' + ex(o).s + ', ' + cv(x, STR).s + ') ' + (no ? '==' : '!=') + ' -1', 8); };
  const idxS = (o, i, py) => { if (i.k === 'num' && /^-/.test(i.s) && (PY || py)) return W(ex(o), 14) + (isV(ty(o)) ? '.size()' : '.length()') + ' - ' + i.s.slice(1); if (PY && i.k === 'un' && i.op === '-') return W(ex(o), 14) + (isV(ty(o)) ? '.size()' : '.length()') + ' - ' + W(ex(i.a), 12); return cv(i, INT).s; };
  const bnd = (o, i) => (i ? idxS(o, i, JS) : W(ex(o), 14) + (isV(ty(o)) ? '.size()' : '.length()'));
  const fmtP = (e, spec, wd, l) => { // {x:.2f}, {x:5d}, {x:F2}, {x,5}
    let m, t = ty(e), f, w = wd ? String(Math.abs(wd)) : '', left = wd ? /^-/.test(wd) : null, z = false;
    if (CS) { if (!spec) f = null; else if ((m = /^[FfNn](\d*)$/.exec(spec))) f = m[1] || '2'; else if ((m = /^0\.(0+)$/.exec(spec))) f = String(m[1].length); else if ((m = /^D(\d+)$/.exec(spec))) { w = m[1]; z = true; left = false; } else bad('oblik ispisa :' + spec + ' se ne prevodi', l); }
    else { m = /^([<>^]?)(0?)(\d*)(?:\.(\d+))?([dfs%]?)$/.exec(spec || ''); if (!m || m[1] === '^' || m[5] === '%') bad('oblik ispisa :' + spec + ' se ne prevodi', l); w = m[3]; z = !!m[2]; f = m[5] === 'f' ? m[4] || '6' : m[4] || null; left = m[1] ? m[1] === '<' : t && isTx(t); }
    const r = f !== null && f !== undefined ? sf('decimale', [ex(e).s, f]) : ex(e); return { r, w, left, z, t: f ? STR : t };
  };
  const pieces = (e, out) => { const t = ty(e); if (e.k === 'fstr') { e.p.forEach(q => (typeof q === 'string' ? out.push({ s: q }) : q.spec || q.wd ? out.push({ f: fmtP(q.e, q.spec, q.wd, e.l) }) : pieces(q.e, out))); return out; } if (e.k === 'str') out.push({ s: e.v }); else if (e.k === 'bin' && e.op === '+' && t && t.k === 'str') { pieces(e.a, out); pieces(e.b, out); } else if (e.k === 'op' && e.n === 'str' && ty(e.a[0]) && !isV(ty(e.a[0])) && ty(e.a[0]).k !== 'bool' && !(isN(ty(e.a[0])) && false)) pieces(e.a[0], out); else if (e.k === 'op' && e.n === 'show') out.push({ e: e.a[0] }); else out.push({ e }); return out; };
  const prV = t => { const k = JSON.stringify(t); if (prt.has(k)) return prt.get(k).n; const n = fresh(prt.size ? 'ispisi_polje_' + { int: 'int', dbl: 'double', bool: 'bool', chr: 'char', str: 'string', vec: 'vector', tup: 'parova' }[t.e.k] : 'ispisi_polje'); const I = '    ', q = PY || JS ? "'" : '', el = t.e, L = ['void ' + n + '(' + ct(t) + ' &a)', '{', I + 'cout << "[";', I + 'for (int i = 0; i < a.size(); i++)', I + '{', I + I + 'if (i > 0)', I + I + I + 'cout << ", ";']; prt.set(k, { n, L }); if (isV(el)) L.push(I + I + prV(el) + '(a[i]);'); else if (isT(el)) L.push(...tupL(tupP('a[i]', el, [])).map(x => I + I + x)); else if (isTx(el) && q) L.push(I + I + 'cout << "\'" << a[i] << "\'";'); else if (el.k === 'bool') L.push(I + I + 'cout << (a[i] ? ' + (PY || CS ? '"True" : "False"' : '"true" : "false"') + ');'); else L.push(I + I + 'cout << a[i];'); L.push(I + '}', I + 'cout << "]";', '}'); if (isV(el) || isT(el)) { const x = prt.get(k); prt.delete(k); prt.set(k, x); } return n; };
  const outP = (P, nl, l) => { // dijelovi ispisa → naredbe cout
    const L = [], M2 = []; P.forEach(p => { const z = M2[M2.length - 1]; if (p.s !== undefined && z && z.s !== undefined) z.s += p.s; else M2.push({ ...p }); }); let c = []; const fl = nlx => { c = mrg(c); if (nlx && c.length === 0) L.push('cout << endl;'); else if (c.length) L.push('cout << ' + c.join(' << ') + (nlx ? ' << endl' : '') + ';'); c = []; };
    for (const p of M2) {
      if (p.s !== undefined) { if (p.s) c.push(qs(p.s)); continue; }
      if (p.f) { const f = p.f; if (f.w) { inc.add('iomanip'); c.push(...(f.left ? ['left'] : []), 'setw(' + f.w + ')', ...(f.z ? ["setfill('0')"] : [])); } c.push(W(f.r, 11), ...(f.w && f.left ? ['right'] : []), ...(f.w && f.z ? ["setfill(' ')"] : [])); continue; }
      const t = ty(p.e); if (isV(t)) { const n = prV(t.e ? t : vec(INT)), h = hold(p.e); fl(false); L.push(...pre.splice(0)); L.push(n + '(' + h + ');'); continue; }
      if (isT(t)) { const g = hold(p.e, 'par'); if (pre.length) { fl(false); L.push(...pre.splice(0)); } for (const x of tupP(g, t, [])) if (typeof x === 'string') c.push(x); else { fl(false); L.push(...pre.splice(0), prV(x.t) + '(' + x.v + ');'); } continue; }
      const cn = p.e.k === 'cond', r = cn ? null : ex(p.e); if (cn) { const x = ex({ ...p.e }); c.push('(' + x.s + ')'); } else if (t && t.k === 'bool') c.push('(' + W(r, 4) + ' ? ' + (PY || CS ? '"True" : "False"' : '"true" : "false"') + ')'); else c.push(W(r, 11));
    }
    fl(nl); return L;
  };
  const lamC = (f, l) => { const z = f.L || lamOf(f); if (z.b) bad('funkcija od više naredbi kao argument se ne prevodi', l); if (z.call) return x => ({ s: z.call.out + '(' + x + ')', p: 20 }); return (x, y) => { const o = [z.v[0] && z.v[0].out, z.v[1] && z.v[1].out]; if (z.v[0]) z.v[0].out = x; if (z.v[1] && y) z.v[1].out = y; const P = pre.length, r = ex(z.e); if (pre.length > P) bad('ovakav izraz unutar funkcije se ne prevodi', l); if (z.v[0]) z.v[0].out = o[0]; if (z.v[1]) z.v[1].out = o[1]; return r; }; };
  const lnm = (f, d) => { const z = f.L || lamOf(f); return z.v[0] ? z.v[0].out : d; };
  // petlja for iz Pythona i drugih jezika; vraća { h: zaglavlje, in: naredbe na početku tijela }
  const vt = v => (isV(v.t) ? ct(v.t) + ' &' : ct(v.t || INT) + ' ');
  const eachH = (vs, it, l) => {
    const V = vs.map(x => (x.k ? x.v : x)), out = V.filter(v => v && !v.loop), inn = []; const nmL = (v, d) => (v.loop ? v.out : fresh(v.n + 'k')); void d0;
    const post = (v, n) => { if (!v.loop) inn.push(v.out + ' = ' + n + ';'); }; void out;
    if (it.k === 'op' && it.n === 'range') { const [a, b, c] = it.a, v = V[0], n = nmL(v), s = c.k === 'num' ? Number(c.s) : null; v.nn = nn(a) && s > 0 && !nas.get(v); post(v, n); if (s === null) return { h: 'for (int ' + n + ' = ' + ex(a).s + '; ' + W(ex(c), 9) + ' > 0 ? ' + n + ' < ' + W(ex(b), 10) + ' : ' + n + ' > ' + W(ex(b), 10) + '; ' + n + ' += ' + ex(c).s + ')', inn }; return { h: 'for (int ' + n + ' = ' + ex(a).s + '; ' + n + (s < 0 ? ' > ' : ' < ') + W(cv(b, INT), 10) + '; ' + (s === 1 ? n + '++' : s === -1 ? n + '--' : n + (s < 0 ? ' -= ' : ' += ') + Math.abs(s)) + ')', inn }; }
    if (it.k === 'op' && (it.n === 'enumerate' && V.length === 2 || it.n === 'zip' && V.length === it.a.length)) { const zip = it.n === 'zip', s0 = zip ? null : eSt(it), L = (zip ? it.a : [it.a[0]]).map(x => hold(x)), n = zip || s0 ? fresh('i') : nmL(V[0]), ls = L.map((x, k) => x + (isV(ty(zip ? it.a[k] : it.a[0])) ? '.size()' : '.length()')); if (!zip) { if (s0) inn.push((V[0].loop ? 'int ' : '') + V[0].out + ' = ' + plusS(n, s0) + ';'); else post(V[0], n); V[0].nn = !s0 || nn(s0); } (zip ? vs : [vs[1]]).forEach((v, k) => bindT(v, L[k] + '[' + n + ']', ty(zip ? it.a[k] : it.a[0]).e, inn)); return { h: 'for (int ' + n + ' = 0; ' + ls.map(x => n + ' < ' + x).join(' && ') + '; ' + n + '++)', inn }; }
    if (it.k === 'op' && (it.n === 'rev' || it.n === 'copy') && it.n === 'rev') { const s = hold(it.a[0]), v = V[0], k = fresh('i'); inn.push((v.loop ? vt(v) : '') + v.out + ' = ' + s + '[' + k + '];'); return { h: 'for (int ' + k + ' = ' + s + (isV(ty(it.a[0])) ? '.size()' : '.length()') + ' - 1; ' + k + ' >= 0; ' + k + '--)', inn }; }
    if (V.length > 1) { const t = ty(it).e, s = hold(it), F1 = V.every((v, k) => v && v.loop && v.t && t.ts[k] && same(v.t, t.ts[k])) && new Set(V.map(v => v.out)).size === V.length; if (F1) return { h: 'for (auto [' + V.map(v => v.out).join(', ') + '] : ' + s + ')', inn }; const n = fresh('par'); vs.forEach((x, k) => bindT(x, tupG(n, t, k), t.ts[k], inn)); return { h: 'for (' + ct(t) + ' ' + n + ' : ' + s + ')', inn }; }
    const v = V[0], n = nmL(v), s = hold(it, ty(it) && ty(it).k === 'str' ? 'tekst' : 'lista'), t = ty(it).k === 'str' ? CHR : ty(it).e; post(v, n); if (v.loop && t && v.t && !same(t, v.t) && isTx(t)) { const m = fresh('z'); inn.push('string ' + n + ' = string(1, ' + m + ');'); return { h: 'for (char ' + m + ' : ' + s + ')', inn }; } return { h: 'for (' + (isV(t) ? ct(t) + ' &' : ct(t || INT, l) + ' ') + n + ' : ' + s + ')', inn };
  };
  // enumerate(a, 1) i enumerate(a, start=1)
  const eSt = e => { const s = e.a[1] || e.a.kw && e.a.kw.start; return !s || s.k === 'num' && Number(s.s) === 0 ? null : s; }, plusS = (n, s) => (s.k === 'num' && /^-/.test(s.s) ? n + ' - ' + s.s.slice(1) : n + ' + ' + W(ex(s), 12));
  const bindT = (x, s, t, inn) => { if (x.k === 'tup') { x.a.forEach((y, k) => bindT(y, tupG(s, t, k), t.ts[k], inn)); return; } const v = x.k ? x.v : x; inn.push((v.loop ? vt(v) : '') + v.out + ' = ' + s + ';'); };
  const d0 = 0;
  const IN = '    ', nest = (h, b) => (b.length === 1 && !/^\s/.test(b[0]) ? [h, IN + b[0]] : [h, '{', ...b.map(x => IN + x), '}']);
  // deklaracija s vrijednošću: vector iz raspona, comprehension, unosa …
  const decl = (n, t, e, L, isNew = true) => {
    const D = isNew ? ct(t, e && e.l) + ' ' : '', P = pre; pre = []; const put = (...x) => { L.push(...pre.splice(0), ...x); }, l = e && e.l; const clr = () => (isNew ? put(D + n + ';') : put(n + '.clear();'));
    const fin = () => { pre = P; };
    if (!e) { L.push(D + n + ({ int: ' = 0', dbl: ' = 0', bool: ' = false', chr: '', str: ' = ""' }[t.k] && isNew === 2 ? { int: ' = 0', dbl: ' = 0', bool: ' = false', str: ' = ""' }[t.k] || '' : '') + ';'); return fin(); }
    const o = e.k === 'op' ? e.n : '';
    if (o === 'int' || o === 'flt' || o === 'num') { const x = e.a[0]; if (x.k === 'op' && x.n === 'input') { if (isNew) L.push(D + n + ';'); if (x.a[0]) put(...outP(pieces(x.a[0], []), false, l)); put('cin >> ' + n + ';'); return fin(); } }
    if (o === 'input') { if (isNew) L.push(D + n + ';'); if (e.a[0]) put(...outP(pieces(e.a[0], []), false, l)); inc.add('string'); put('getline(cin >> ws, ' + n + ');'); return fin(); } if (o === 'tok') { if (isNew) L.push(D + n + ';'); put('cin >> ' + n + ';'); return fin(); }
    if (isV(t)) {
      if (e.k === 'list' && !e.a.length) { clr(); return fin(); }
      if (e.k === 'list' && e.a.some(x => x.k === 'star')) { clr(); e.a.forEach(x => { if (x.k === 'star') { const s = hold(x.e); put(n + '.insert(' + n + '.end(), ' + s + '.begin(), ' + s + '.end());'); } else put(n + '.push_back(' + cv(x, t.e).s + ');'); }); return fin(); }
      if (e.k === 'list') { const s = ex({ ...e, t, t0: t }).s; put(D + n + ' = ' + s + ';'); return fin(); }
      const fill = vfill(e, t); if (fill) { put(isNew ? D + n + fill + ';' : n + ' = ' + ct(t) + fill + ';'); return fin(); }
      // for … in …: vrijednosti jedna po jedna
      const chain = (fs, k, body) => { if (k === fs.length) return body(); const q = fs[k], P2 = pre; pre = []; const h = eachH(q.v, q.it, l), up = pre; pre = P2; if (k) { if (up.length) bad('ovakav izraz se ne prevodi', l); } else put(...up); let b = chain(fs, k + 1, body); if (q.c) { const P3 = pre; pre = []; const c = cnd(q.c).s, u = pre; pre = P3; b = [...u, ...nest('if (' + c + ')', b)]; } return nest(h.h, [...h.inn, ...b]); };
      const add = x => { const P2 = pre; pre = []; const r = []; const tt = ty(x); if (isV(tt) && !(x.k === 'id' || x.k === 'idx')) { const m = fresh('redak_'); decl(m, t.e, x, r); r.push(n + '.push_back(' + m + ');'); } else { const s = rd(x, t.e, r); r.push(...pre, n + '.push_back(' + s + ');'); } pre = P2; return r; };
      if (o === 'zip' || o === 'enumerate') { if (!e.a.length) bad('zip bez lista se ne prevodi', l); const s0 = o === 'enumerate' ? eSt(e) : null, A = (o === 'enumerate' ? [e.a[0]] : e.a).map(x => hold(x)), i = fresh('i'), at = (k, u) => { const w = ty(e.a[k]), g = A[k] + '[' + i + ']'; return isV(w) || u.k !== 'str' ? g : 'string(1, ' + g + ')'; }; clr(); put(...nest('for (int ' + i + ' = 0; ' + A.map((x, k) => i + ' < ' + x + (isV(ty(e.a[k])) ? '.size()' : '.length()')).join(' && ') + '; ' + i + '++)', [n + '.push_back({' + (o === 'zip' ? A.map((x, k) => at(k, t.e.ts[k])) : [s0 ? plusS(i, s0) : i, at(0, t.e.ts[1])]).join(', ') + '});'])); taken.delete(i); return fin(); }
      if (e.k === 'comp') { clr(); const b = chain(e.fs, 0, () => add(e.e)); put(...b); return fin(); }
      if (o === 'mapT') { const v = mkV('x', null, { loop: true }), it = e.a[0]; v.t = itT(it, l); v.out = fresh('x'); const x = op(e.f, [{ k: 'id', n: 'x', v, l }], l); clr(); put(...chain([{ v: [v], it, c: null }], 0, () => add(x))); taken.delete(v.out); return fin(); }
      if (o === 'map' || o === 'filter') { const f = e.a[1].L || lamOf(e.a[1]), v = f.v[0] || mkV('x'); if (!f.v[0]) v.out = fresh('x'); v.loop = true; if (f.v.length > 1) bad(o + ' s indeksom se ne prevodi', l); clr(); const id = { k: 'id', n: v.n, v, l }; if (!v.t) v.t = itT(e.a[0], l); const val = f.call ? { k: 'call', fn: f.call, f: { k: 'id', n: f.call.n }, a: [id], l } : f.e; if (o === 'map') put(...chain([{ v: [v], it: e.a[0] }], 0, () => add(val))); else put(...chain([{ v: [v], it: e.a[0], c: val }], 0, () => add(id))); return fin(); }
      if (o === 'range' || o === 'list' && e.a[0].k === 'op' && e.a[0].n === 'range') { const r = o === 'range' ? e : e.a[0], v = mkV('i', INT, { loop: true }); v.out = fresh('i'); clr(); put(...chain([{ v: [v], it: r }], 0, () => [n + '.push_back(' + v.out + ');'])); taken.delete(v.out); return fin(); }
      if (o === 'list' && ty(e.a[0]).k !== 'str') { decl(n, t, e.a[0], L, isNew); return fin(); } if (o === 'chars' || o === 'list') { const s = hold(e.a[0], 'tekst'); put((isNew ? D + n : n + ' = ' + ct(t)) + '(' + s + '.begin(), ' + s + '.end());'); return fin(); }
      if (o === 'split' || o === 'words') { put(D + n + ' = ' + (o === 'words' ? sf('rijeci', [TXT(e.a)]) : sf('podijeli', [TXT(e.a), TXT(e.a, 1)])).s + ';'); if (e.lines) put('if (' + n + '.back() == "")', IN + n + '.pop_back();'); return fin(); }
      if (o === 'copy') { put(D + n + ' = ' + ex(e.a[0]).s + ';'); return fin(); }
      if (o === 'sorted') { const S = e.a[0]; if (ty(S).k === 'str') { const s = hold(S, 'tekst'); put(D + n + '(' + s + '.begin(), ' + s + '.end());'); } else { decl(n, t, S, L, isNew); } put(...sortS(n, t, e)); return fin(); }
      if (o === 'rev') { const s = hold(e.a[0]); put((isNew ? D + n : n + ' = ' + ct(t)) + '(' + s + '.rbegin(), ' + s + '.rend());'); return fin(); }
      if (o === 'slice') { const s = hold(e.a[0]); put((isNew ? D + n : n + ' = ' + ct(t)) + '(' + s + '.begin()' + (e.a[1].k === 'num' && e.a[1].s === '0' ? '' : ' + ' + bw(bnd(e.a[0], e.a[1]))) + ', ' + (e.a[2] ? s + '.begin() + ' + bw(bnd(e.a[0], e.a[2])) : s + '.end()') + ');'); return fin(); }
      if (o === 'step') { const s = hold(e.a[0]), [, a, b, c] = e.a, i = fresh('i'); if (c.k !== 'num' || /^-/.test(c.s)) bad('ovakav isječak se ne prevodi', l); clr(); put(...nest('for (int ' + i + ' = ' + (a ? bnd(e.a[0], a) : '0') + '; ' + i + ' < ' + (b ? bnd(e.a[0], b) : s + '.size()') + '; ' + i + ' += ' + c.s + ')', [n + '.push_back(' + s + '[' + i + ']);'])); taken.delete(i); return fin(); }
      if (e.k === 'bin' && e.op === '+' || o === 'cat') { const X = o === 'cat' ? e.a : [e.a, e.b]; if (!isNew && X.some(x => rootV(x) && rootV(x).out === n)) { const m = fresh('nova'); decl(m, t, e, L); put(n + ' = ' + m + ';'); return fin(); } decl(n, t, X[0], L, isNew); X.slice(1).forEach(x => { if (x.k === 'list' && x.a.length === 1 && x.a[0].k !== 'star') put(n + '.push_back(' + cv(x.a[0], t.e).s + ');'); else { const s = hold(x); put(n + '.insert(' + n + '.end(), ' + s + '.begin(), ' + s + '.end());'); } }); return fin(); }
      if (o === 'resized') { decl(n, t, e.a[0], L, isNew); put(n + '.resize(' + ex(e.a[1]).s + ');'); return fin(); }
      if (o === 'fill') { decl(n, t, e.a[0], L, isNew); put(...stE(op('fill', [{ k: 'raw', s: n, t0: t }, e.a[1]], l))); return fin(); }
      if ((o === 'reverse' || o === 'sort') && !/^(id|idx)$/.test(e.a[0].k)) { decl(n, t, e.a[0], L, isNew); put(...stE({ ...e, a: [{ k: 'raw', s: n, t0: t }, ...e.a.slice(1)] })); return fin(); }
      if (o === 'reverse' || o === 'sort') { put(...stE(e)); put(D + n + ' = ' + ex(e.a[0]).s + ';'); return fin(); }
    }
    const s = (isNew ? cvB : cv)(e, t).s; if (isNew || s !== n) put(D + n + ' = ' + s + ';'); fin();
  };
  const bw = s => (/^[\w.()[\]]+$/.test(s) ? s : '(' + s + ')');
  // vector<T>(n, x) i ugniježđeni oblici: [0] * n, [[0] * m for _ in range(n)], new int[n][m]
  const vfill = (e, t) => {
    const dv = q => ({ int: '0', dbl: '0', bool: 'false', chr: "' '", str: '""' }[q.k]);
    if (e.k === 'op' && e.n === 'newarr') { const go = (k, q) => (k === e.a.length - 1 ? '(' + ex(e.a[k]).s + ')' : '(' + ex(e.a[k]).s + ', ' + ct(q.e) + go(k + 1, q.e) + ')'); return go(0, t); }
    if (e.k === 'op' && e.n === 'fill' && e.a[0].k === 'op' && e.a[0].n === 'newarr' && e.a[0].a.length === 1) return '(' + ex(e.a[0].a[0]).s + ', ' + cv(e.a[1], t.e).s + ')';
    if (e.k === 'bin' && e.op === '*') { const [q, n] = isV(ty(e.a)) ? [e.a, e.b] : [e.b, e.a]; if (q.k !== 'list' || q.a.length !== 1) return bad('ponavljanje se prevodi samo za listu s jednim elementom', e.l); const x = q.a[0]; if (isV(ty(x))) { const f = x.k === 'list' ? null : vfill(x, t.e); return '(' + ex(n).s + ', ' + (f ? ct(t.e) + f : ex({ ...x, t: t.e }).s) + ')'; } const s = cv(x, t.e).s; void dv; return '(' + ex(n).s + ', ' + s + ')'; }
    if (e.k === 'comp' && e.fs.length === 1 && !e.fs[0].c && e.fs[0].it.k === 'op' && e.fs[0].it.n === 'range') { const r = e.fs[0].it, v = e.fs[0].v[0]; let dep = false; walk(e.e, x => { if (x.k === 'id' && x.v === v || x.k === 'op' && /^(input|tok|pop)$/.test(x.n) || x.k === 'call') dep = true; }); if (dep || !(r.a[0].k === 'num' && r.a[0].s === '0' && r.a[2].k === 'num' && r.a[2].s === '1')) return null; const x = e.e; if (isV(ty(x))) { const f = x.k === 'list' ? (x.a.length ? null : '()') : vfill(x, t.e); return f ? '(' + ex(r.a[1]).s + (f === '()' ? '' : ', ' + ct(t.e) + f) + ')' : null; } return '(' + ex(r.a[1]).s + ', ' + cv(x, t.e).s + ')'; }
    return null;
  };
  const sortS = (n, t, e, R) => { inc.add('algorithm'); if (e.cmp) { const f = lamC(e.cmp, e.l), T1 = isV(t.e) || isT(t.e) || t.e.k === 'str' ? 'const ' + ct(t.e) + ' &' : ct(t.e) + ' ', vn = k => (e.cmp.v[k].n && !taken.has(e.cmp.v[k].n) ? e.cmp.v[k].n : fresh('xy'[k])), a = vn(0), b = vn(1); const s = f(a, b).s; taken.delete(a); taken.delete(b); return ['sort(' + (R || n + '.begin(), ' + n + '.end()') + ', [](' + T1 + a + ', ' + T1 + b + ') { return ' + s + '; });']; } if (R) { if (e.rev && !(e.rev.k === 'bool' && !e.rev.v)) e = { ...e, rev: null, dn: true }; if (!e.key) return ['sort(' + R + (e.dn ? ', greater<' + ct(t.e) + '>()' : '') + ');']; } const RV = e.rev && !(e.rev.k === 'bool' && !e.rev.v), rv = RV; if (e.rev && e.rev.k !== 'bool') bad('reverse mora biti True ili False', e.l); if (e.js && isN(t.e)) { /* sort() bez usporedbe u JavaScriptu uspoređuje kao tekst */ }if (e.key) { const f = lamC(e.key, e.l), rv = e.dn || RV, T1 = isV(t.e) || isT(t.e) ? 'const ' + ct(t.e) + ' &' : ct(t.e) + ' ', a = fresh('x'), b = fresh('y'), kt = (e.key.L || lamOf(e.key)).e, KT = kt && kt.k === 'tup', A = KT || f(a), B = KT || f(b); taken.delete(a); taken.delete(b); if (KT) { const G = kt.a.map(x => lamC({ k: 'lam', v: (e.key.L || lamOf(e.key)).v, e: x }, e.l)).map(g => [g(a), g(b)]), cs = G.map(([p, q], k) => (k < G.length - 1 ? W(p, 9) + ' != ' + W(q, 9) + ' ? ' : '') + W(p, 10) + (rv ? ' > ' : ' < ') + W(q, 10)); return ['sort(' + (R || n + '.begin(), ' + n + '.end()') + ', [](' + T1 + a + ', ' + T1 + b + ') { return ' + cs.join(' : ') + '; });']; } return ['sort(' + (R || n + '.begin(), ' + n + '.end()') + ', [](' + T1 + a + ', ' + T1 + b + ') { return ' + W(A, 9) + (rv ? ' > ' : ' < ') + W(B, 10) + '; });']; } return ['sort(' + n + (rv ? '.rbegin(), ' + n + '.rend());' : '.begin(), ' + n + '.end());')]; };
  // unos unutar izraza: a.append(int(input()))
  const rd = (e, t, r) => { if (e.k === 'op' && (e.n === 'tok' || e.n === 'input' || /^(int|flt|num)$/.test(e.n) && e.a[0].k === 'op' && e.a[0].n === 'input')) { const n = fresh(t.k === 'str' ? 'tekst' : 'broj'); taken.delete(n); decl(n, t.k === 'str' && ty(e).k !== 'str' ? ty(e) : t, e, r); return n; } return cvB(e, t).s; };
  const ex = e => {
    const l = e.l;
    switch (e.k) {
      case 'raw': return R(e.s); case 'num': return R(e.s, /^-/.test(e.s) ? 13 : 20); case 'str': return R(qs(e.v)); case 'chr': return R(qc(e.v)); case 'bool': return R(String(e.v)); case 'id': if (!e.v) bad('naziv ' + e.n + ' se ovdje ne prevodi', l); return R(e.v.out);
      case 'cond': { const t = ty(e); return R(W(cnd(e.c), 4) + ' ? ' + W(cv(e.a, t), 4) + ' : ' + W(cv(e.b, t), 3), 3); }
      case 'un': if (e.op === '!') return neg(e.a); return R(e.op + W(ex(e.a), 13), 13); case 'inc': return e.pre ? R(e.op + W(ex(e.a), 13), 13) : R(W(ex(e.a), 14) + e.op, 14);
      case 'asg': return R(W(ex(e.a), 13) + ' ' + e.op + ' ' + cv(e.b, ty(e.a)).s, 2);
      case 'tup': return cv(e, ty(e));
      case 'idx': if (isT(ty(e.o))) { const s = /^(id|idx|raw)$/.test(e.o.k) ? ex(e.o).s : hold(e.o, 'par'); return R(tupG(s, ty(e.o), tupI(e.i, ty(e.o), l)), 14); } if (JS && ty(e.o) && ty(e.o).k === 'chr') return ex(e.o); return R(W(vl(e.o), 14) + '[' + idxS(e.o, e.i, e.py) + ']', 14);
      case 'list': { const t = ty(e), u = e.t || t; return R('{' + e.a.map(x => (x.k === 'list' ? ex({ ...x, t: u.e, t0: u.e }).s : isV(u.e) && x.k !== 'id' && x.k !== 'idx' ? hold(x) : cvB(x, u.e).s)).join(', ') + '}'); }
      case 'comp': return R(hold(e)); case 'fstr': { const P = pieces(e, []); return cat(P, l); }
      case 'call': { const f = e.fn; return R(f.out + '(' + f.ps.map((p, k) => { const x = e.a[k] || e.a.kw && e.a.kw[p.n] || p.d; if (isV(p.v.t)) return hold(x); return cv(x, p.v.t).s; }).join(', ') + ')'); }
      case 'bin': return binE(e); case 'op': return opE(e, e.a, l);
    }
    return bad('izraz se ne prevodi', l);
  };
  const cat = (P, l) => { inc.add('string'); const S = P.filter(p => p.s !== '').map(p => { if (p.s !== undefined) return { s: qs(p.s), lit: true }; if (p.f) { if (p.f.w) bad('širina ispisa izvan naredbe za ispis se ne prevodi', l); if (p.f.t && p.f.t.k !== 'str') return { s: 'to_string(' + p.f.r.s + ')' }; return { s: p.f.r.s }; } const t = ty(p.e); if (isV(t)) bad('lista se ne može pretvoriti u tekst', l); const r = cv(p.e, STR); return { s: W(r, 12), lit: p.e.k === 'chr' }; }); if (!S.length) return R('""'); if (S.length === 1) return R(S[0].lit && P.length > 1 ? S[0].s : S[0].s); if (S[0].lit && S[1].lit) S[0].s = 'string(' + S[0].s + ')'; return R(S.map(x => x.s).join(' + '), 11); };
  const binE = e => {
    const l = e.l; let o = e.op, x = ty(e.a), y = ty(e.b);
    if (CMPO.test(o)) { const t = isTx(x) && isTx(y) && x.k !== y.k ? (x.k === 'chr' && lit1(e.b) || y.k === 'chr' && lit1(e.a) ? CHR : STR) : null; if (isTx(x) && isTx(y) && !t && e.a.k === 'str' && e.b.k === 'str') return R('string(' + qs(e.a.v) + ') ' + o + ' ' + qs(e.b.v), 8); if (e.b.k === 'op' && e.b.n === 'cmp' || e.a.k === 'op' && e.a.n === 'cmp' && e.b.k === 'num' && e.b.s === '0') { const [p, q] = e.a.a; return ex({ k: 'bin', op: o, a: p, b: q, l }); } if (x && y && (isTx(x) && isN(y) && x.k !== 'chr' || isN(x) && isTx(y) && y.k !== 'chr')) { if (JS && isTx(x)) return R('stoi(' + ex(e.a).s + ') ' + o + ' ' + ex(e.b).s, 8); return bad('usporedba teksta i broja', l); } const p = /=$|</.test(o) && /^[!=]=$/.test(o) ? 8 : 9, A = t ? cv(e.a, t) : ex(e.a), B = t ? cv(e.b, t) : ex(e.b); return R(W(A, p) + ' ' + o + ' ' + W(B, p + 1), p); }
    if (o === '&&' || o === '||' || o === '??') return cnd({ ...e, op: o === '??' ? '||' : o, t0: BOOL });
    if (o === '+' && ty(e) && ty(e).k === 'str') return cat(pieces(e, []).map(p => p), l); if (isV(ty(e))) return R(hold(e));
    if (o === '*' && PY && (isTx(x) || isTx(y))) return opE(op('rep', isTx(x) ? [e.a, e.b] : [e.b, e.a], l), isTx(x) ? [e.a, e.b] : [e.b, e.a], l);
    if (o === 'div') { const A = ex(e.a), B = ex(e.b); return x.k === 'dbl' || y.k === 'dbl' ? R(W(A, 12) + ' / ' + W(B, 13), 12) : e.b.k === 'num' ? R(W(A, 12) + ' / ' + e.b.s + '.0', 12) : R('(double)' + W(A, 13) + ' / ' + W(B, 13), 12); }
    if (o === '//') { const A = ex(e.a), B = ex(e.b); if (x.k === 'int' && y.k === 'int' && nn(e.a) && nn(e.b)) return R(W(A, 12) + ' / ' + W(B, 13), 12); inc.add('cmath'); const q = x.k === 'dbl' || y.k === 'dbl' ? R('floor(' + W(A, 12) + ' / ' + W(B, 13) + ')') : R('(int)floor((double)' + W(A, 13) + ' / ' + W(B, 13) + ')', 13); return q; }
    if (o === 'mod') { const A = ex(e.a), B = ex(e.b); if (x.k === 'dbl' || y.k === 'dbl') return bad('% nad decimalnim brojevima se ne prevodi', l); if (nn(e.a) && nn(e.b) || pmod(e)) return R(W(A, 12) + ' % ' + W(B, 13), 12); return R('((' + W(A, 12) + ' % ' + W(B, 13) + ') + ' + W(B, 12) + ') % ' + W(B, 13), 12); }
    if (o === '**') { inc.add('cmath'); const r = 'pow(' + ex(e.a).s + ', ' + ex(e.b).s + ')'; return ty(e).k === 'int' ? R('(int)' + r, 13) : R(r); }
    const p = { '+': 11, '-': 11, '*': 12, '/': 12, '%': 12, '<<': 10, '>>': 10, '&': 7, '^': 6, '|': 5.5 }[o]; if (!p) return bad('operator ' + o + ' se ne prevodi', l); const A = ex(e.a), B = ex(e.b); return R(W(A, p) + ' ' + o + ' ' + W(B, p + 1), p);
  };
  // x % 2 == 0 ne ovisi o predznaku
  const pmod = e => !!e.ev;
  all.forEach(f => walkS(f.b, e => { if (e.k === 'bin' && /^[!=]=$/.test(e.op) && e.a.k === 'bin' && e.a.op === 'mod' && e.b.k === 'num' && e.b.s === '0') e.a.ev = true; }));
  const TXT = (a, k = 0) => (a[k].k === 'str' ? qs(a[k].v) : cv(a[k], STR).s);
  const opE = (e, a, l) => {
    const t0 = a[0] ? ty(a[0]) : null, n = e.n, X = k => ex(a[k]).s;
    switch (n) {
      case 'len': return isT(t0) ? R(String(t0.ts.length)) : isV(t0) ? R(W(ex(a[0]), 14) + '.size()') : R(W(vl(a[0]), 14) + '.length()'); case 'empty': return isV(t0) ? R(W(ex(a[0]), 14) + '.size() == 0', 8) : R(W(ex(a[0]), 8) + ' == ""', 8);
      case 'upper': case 'lower': if (t0.k === 'chr') { inc.add('cctype'); return R('(char)to' + n + '(' + X(0) + ')', 13); } return sf(n === 'upper' ? 'velika_slova' : 'mala_slova', [TXT(a)]);
      case 'strip': return sf('bez_razmaka', [TXT(a)]); case 'replace': return sf('zamijeni', [TXT(a), TXT(a, 1), TXT(a, 2)]); case 'repl1': { const p = fresh('p'), s = hold2(a[0], 'tekst'), g = TXT(a, 1); sf('nadji', []); sf('dio', []); pre.push('int ' + p + ' = nadji(' + s + ', ' + g + ');'); return R('(' + p + ' < 0 ? ' + s + ' : dio(' + s + ', 0, ' + p + ') + ' + TXT(a, 2) + ' + dio(' + s + ', ' + p + ' + ' + (a[1].k === 'str' ? a[1].v.length : g + '.length()') + ', ' + s + '.length()))'); }
      case 'starts': return sf('pocinje_s', [TXT(a), TXT(a, 1)]); case 'ends': return sf('zavrsava_s', [TXT(a), TXT(a, 1)]); case 'contains': return contains(e, false); case 'split': return R(hold(e));
      case 'words': case 'chars': case 'list': case 'range': case 'mapT': case 'map': case 'filter': case 'sorted': case 'newarr': case 'resized': return R(hold(e)); case 'step': if (isV(t0)) return R(hold(e)); { const s = hold(a[0], 'tekst'), r = fresh('dio_teksta'), i = fresh('i'); if (a[3].k !== 'num' || /^-/.test(a[3].s)) bad('ovakav isječak se ne prevodi', l); pre.push('string ' + r + ' = "";', 'for (int ' + i + ' = ' + (a[1] ? bnd(a[0], a[1]) : '0') + '; ' + i + ' < ' + (a[2] ? bnd(a[0], a[2]) : s + '.length()') + '; ' + i + ' += ' + a[3].s + ')', IN + r + ' += ' + s + '[' + i + '];'); inc.add('string'); return R(r); }
      case 'rev': return isV(t0) ? R(hold(e)) : sf('obrnuto', [TXT(a)]); case 'copy': return isV(t0) ? ex(a[0]) : ex(a[0]);
      case 'join': { const el = t0.e; if (!el) bad('vrsta elemenata liste se ne može odrediti', l); if (el && el.k === 'str') return sf('spoji', [hold(a[0]), TXT(a, 1)]); const v = hold(a[0]), r = fresh('spojeno'), i = fresh('i'), g = TXT(a, 1); inc.add('string'); const b = []; if (g !== '""') b.push('if (' + i + ' > 0)', IN + r + ' += ' + g + ';'); b.push(r + ' += ' + (el.k === 'chr' ? v + '[' + i + ']' : 'to_string(' + v + '[' + i + '])') + ';'); pre.push('string ' + r + ' = "";', ...nest('for (int ' + i + ' = 0; ' + i + ' < ' + v + '.size(); ' + i + '++)', b)); taken.delete(i); return R(r); }
      case 'find': case 'index': if (isV(t0)) { inc.add('algorithm'); const s = hold(a[0]), r = 'find(' + s + '.begin(), ' + s + '.end(), ' + cv(a[1], t0.e).s + ') - ' + s + '.begin()'; if (n === 'index') return R(r, 11); const p = fresh('mjesto'); pre.push('int ' + p + ' = ' + r + ';', 'if (' + p + ' == ' + s + '.size())', IN + p + ' = -1;'); return R(p); } if (a[2]) { bad('traženje od zadanog mjesta se ne prevodi', l); } return sf('nadji', [TXT(a), TXT(a, 1)]);
      case 'rfind': if (isV(t0) || a[2]) return bad(PY ? 'rfind se ne prevodi' : 'lastIndexOf se ne prevodi', l); return sf('nadji_zadnji', [TXT(a), TXT(a, 1)]);
      case 'count': if (isV(t0)) { inc.add('algorithm'); const s = hold(a[0]); return R('count(' + s + '.begin(), ' + s + '.end(), ' + cv(a[1], t0.e).s + ')'); } return sf('broj_pojava', [TXT(a), TXT(a, 1)]);
      case 'slice': if (isV(t0)) return R(hold(e)); return sf('dio', [TXT(a), a[1] ? bnd(a[0], a[1]) : '0', bnd(a[0], a[2])]);
      case 'isdigit': case 'isalpha': case 'isupper': case 'islower': case 'isspace': case 'isalnum': if (!t0) bad('vrsta vrijednosti se ne može odrediti', l); if (e.one && t0.k !== 'chr') bad('regularni izraz se prevodi samo za jedan znak', l); if (t0.k === 'chr') { inc.add('cctype'); return R(n + '(' + X(0) + ')'); } if (n === 'isdigit') return sf('samo_znamenke', [TXT(a)]); if (n === 'isalpha') return sf('samo_slova', [TXT(a)]); if (n === 'isupper') { const s = TXT(a); return R(W(sf('velika_slova', [s]), 8) + ' == ' + s, 8); } if (n === 'islower') { const s = TXT(a); return R(W(sf('mala_slova', [s]), 8) + ' == ' + s, 8); } return bad(n + ' nad tekstom se ne prevodi', l);
      case 'cap': { const s = hold2(a[0], 'tekst'); return R(sf('velika_slova', [sf('dio', [s, '0', '1']).s]).s + ' + ' + sf('mala_slova', [sf('dio', [s, '1', s + '.length()']).s]).s, 11); }
      case 'pad': { const r = fresh('tekst'); pre.push('string ' + r + ' = ' + TXT(a) + ';', 'while (' + r + '.length() < ' + W(ex(a[1]), 10) + ')', IN + r + ' = ' + (e.left ? cv(a[2], STR).s + ' + ' + r : r + ' + ' + cv(a[2], STR).s) + ';'); inc.add('string'); return R(r); }
      case 'rep': if (isV(t0)) return R(hold(e)); inc.add('string'); if (lit1(a[0]) || t0.k === 'chr') return R('string(' + ex(a[1]).s + ', ' + cv(a[0], CHR).s + ')'); { const r = fresh('ponovljeno'), i = fresh('i'); pre.push('string ' + r + ' = "";', 'for (int ' + i + ' = 0; ' + i + ' < ' + W(ex(a[1]), 10) + '; ' + i + '++)', IN + r + ' += ' + X(0) + ';'); taken.delete(i); return R(r); }
      case 'str': if (t0.k === 'str') return ex(a[0]); if (isV(t0) && !PY && t0.e && t0.e.k === 'chr') return ex({ k: 'op', n: 'join', a: [a[0], str('', l)], l }); if (isV(t0)) return bad('lista se ne može pretvoriti u tekst', l); return cv(a[0], STR); case 'show': return bad('Arrays.toString se prevodi samo u naredbi za ispis', l); case 'dec': return sf('decimale', [X(0), X(1)]); case 'cat': { let r = a[0]; a.slice(1).forEach(x => (r = { k: 'bin', op: '+', a: r, b: x, l, t0: STR })); return ex(r); }
      case 'int': if (t0.k === 'str') { if (a[0].k === 'op' && a[0].n === 'input') return R(tmp(e)); inc.add('string'); return R('stoi(' + X(0) + ')'); } if (t0.k === 'chr') return R(W(ex(a[0]), 11) + " - '0'", 11); return t0.k === 'dbl' ? (e.sc ? (inc.add('cmath'), R('(int)round(' + X(0) + ')', 13)) : a[0].k === 'bin' && a[0].op === 'div' && ty(a[0].a).k === 'int' && ty(a[0].b).k === 'int' ? R(W(ex(a[0].a), 12) + ' / ' + W(ex(a[0].b), 13), 12) : R('(int)' + W(ex(a[0]), 13), 13)) : ex(a[0]);
      case 'flt': case 'num': if (t0.k === 'str') { if (a[0].k === 'op' && a[0].n === 'input') return R(tmp(e)); inc.add('string'); return R((n === 'num' ? 'stoi(' : 'stod(') + X(0) + ')'); } if (n === 'num') return t0.k === 'chr' ? R(W(ex(a[0]), 11) + " - '0'", 11) : ex(a[0]); return t0.k === 'dbl' ? ex(a[0]) : R('(double)' + W(ex(a[0]), 13), 13);
      case 'input': case 'tok': return R(tmp(e)); case 'chr': return R('(char)' + W(cv(a[0], INT), 13), 13); case 'ord': return R('(int)' + W(cv(a[0], CHR), 13), 13); case 'cast': return e.t.k === (t0 || {}).k ? ex(a[0]) : e.t.k === 'int' && t0.k === 'dbl' && a[0].k === 'op' && a[0].n === 'round' ? R('(int)' + W(ex(a[0]), 13), 13) : R('(' + ct(e.t) + ')' + W(ex(a[0]), 13), 13);
      case 'zo': return R(e.f + '(' + a.map((x, i) => X(i)).join(', ') + ')'); case 'math': inc.add('cmath'); return R(e.f + '(' + X(0) + ')'); case 'abs': inc.add(t0.k === 'dbl' ? 'cmath' : 'cstdlib'); return R((t0.k === 'dbl' ? 'fabs(' : 'abs(') + X(0) + ')'); case 'floor': case 'ceil': case 'trunc': { const q = a[0]; if (t0.k !== 'dbl') return ex(q); if (n !== 'ceil' && ty(e).k === 'int' && q.k === 'bin' && q.op === 'div' && ty(q.a).k === 'int' && ty(q.b).k === 'int') return n === 'trunc' ? R(W(ex(q.a), 12) + ' / ' + W(ex(q.b), 13), 12) : binE({ ...q, op: '//', t0: INT }); if (n === 'trunc') return R('(int)' + W(ex(q), 13), 13); inc.add('cmath'); return ty(e).k === 'int' ? R('(int)' + n + '(' + X(0) + ')', 13) : R(n + '(' + X(0) + ')'); }
      case 'round': inc.add('cmath'); if (a[1]) { const m = a[1].k === 'num' ? '1' + '0'.repeat(+a[1].s) : bad('broj decimala mora biti zadan brojem', l); return R('round(' + W(ex(a[0]), 12) + ' * ' + m + ') / ' + m + '.0', 12); } return t0.k !== 'dbl' ? ex(a[0]) : ty(e).k === 'int' ? R('(int)round(' + X(0) + ')', 13) : R('round(' + X(0) + ')');
      case 'max': case 'min': inc.add('algorithm'); if (a.length > 1 && ty(e).k === 'int' && a.some(x => iL(x) !== ex(x).s) && !a.every(x => x.k === 'op' && x.n === 'len')) return a.slice(1).reduce((x, y) => R(n + '(' + x.s + ', ' + iL(y) + ')'), R(iL(a[0]))); if (a.length === 1) { const s = hold(a[0], isV(t0) ? 'lista' : 'tekst'); return R('*' + n + '_element(' + s + '.begin(), ' + s + '.end())', 13); } { const t = ty(e); return a.slice(1).reduce((x, y) => R(n + '(' + x.s + ', ' + (t.k === 'dbl' && ty(y).k === 'int' ? (y.k === 'num' ? y.s + '.0' : '(double)' + W(ex(y), 13)) : cv(y, t).s) + ')'), t.k === 'dbl' && ty(a[0]).k === 'int' ? (a[0].k === 'num' ? R(a[0].s + '.0') : R('(double)' + W(ex(a[0]), 13), 13)) : cv(a[0], t)); }
      case 'sum': { inc.add('numeric'); const s = hold(a[0]); if (!isN(t0.e)) bad('sum se prevodi samo za brojeve', l); return R('accumulate(' + s + '.begin(), ' + s + '.end(), ' + (t0.e.k === 'dbl' ? '0.0' : '0') + ')'); }
      case 'any': case 'all': { const q = a[0]; let v, it, c, neg0 = n === 'all'; if (q.k === 'comp' && q.fs.length === 1 && !q.fs[0].c) { v = q.fs[0].v; it = q.fs[0].it; c = q.e; } else if (q.k === 'op' && q.n === 'map') { const f = q.a[1].L || lamOf(q.a[1]); v = f.v.slice(0, 1); it = q.a[0]; c = f.e || { k: 'call', fn: f.call, f: { k: 'id', n: f.call.n }, a: [{ k: 'id', n: v[0].n, v: v[0], l }], l }; } else { v = [mkV('x', BOOL, { loop: true })]; it = q; c = { k: 'id', n: 'x', v: v[0], l }; } const r = fresh(neg0 ? 'svi' : 'postoji'); const P = pre; const h = eachH(v, it, l); P.push('bool ' + r + ' = ' + neg0 + ';'); pre = []; const cc = neg0 ? neg(c) : cnd(c), u = pre; pre = P; P.push(...nest(h.h, [...h.inn, ...u, 'if (' + cc.s + ')', IN + r + ' = ' + !neg0 + ';'])); return R(r); }
      case 'countif': case 'findif': case 'findixif': { const f = e.f.L || lamOf(e.f), s = hold(a[0]), i = fresh('i'), el = lamC(e.f, l)(s + '[' + i + ']'); if (n === 'countif') { const r = fresh('broj'); pre.push('int ' + r + ' = 0;', ...nest('for (int ' + i + ' = 0; ' + i + ' < ' + s + '.size(); ' + i + '++)', ['if (' + el.s + ')', IN + r + '++;'])); void f; return R(r); } if (n === 'findixif') { const r = fresh('mjesto'); pre.push('int ' + r + ' = -1;', ...nest('for (int ' + i + ' = ' + s + '.size() - 1; ' + i + ' >= 0; ' + i + '--)', ['if (' + el.s + ')', IN + r + ' = ' + i + ';'])); return R(r); } return bad('.find s funkcijom se ne prevodi', l); }
      case 'reduce': { const r = fresh('ukupno'), f = lamC(a[1], l), s = hold(a[0]), i = fresh('i'), t = ty(e); pre.push(ct(t) + ' ' + r + ' = ' + (a[2] ? cv(a[2], t).s : s + '[0]') + ';'); const g = f(r, s + '[' + i + ']'); pre.push('for (int ' + i + ' = ' + (a[2] ? 0 : 1) + '; ' + i + ' < ' + s + '.size(); ' + i + '++)', IN + r + ' = ' + g.s + ';'); return R(r); }
      case 'pop': case 'popAt': { const s = ex(a[0]).s, r = fresh('zadnji'); if (n === 'pop' || a[1].k === 'num' && a[1].s === '-1') pre.push(ct(ty(e)) + ' ' + r + ' = ' + s + '[' + s + '.size() - 1];', s + '.pop_back();'); else { const i = idxS(a[0], a[1]); taken.delete(r); const q = fresh('izbaceni'); pre.push(ct(ty(e)) + ' ' + q + ' = ' + s + '[' + i + '];', s + '.erase(' + s + '.begin()' + (i === '0' ? '' : ' + ' + bw(i)) + ');'); return R(q); } return R(r); }
      case 'cmp': { const x = X(0), y = X(1); return R('(' + x + ' < ' + y + ' ? -1 : ' + x + ' > ' + y + ' ? 1 : 0)'); } case 'more': return bad('hasNext se uz liste prevodi samo kao uvjet petlje while', l); case 'cut': return R('dio(' + X(0) + ', 0, ' + X(1) + ') + ' + sf('dio', [X(0), W(ex(a[1]), 11) + ' + ' + W(ex(a[2]), 12), X(0) + '.length()']).s, 11); case 'rem': if (ty(a[1]).k === 'int') return opE({ ...e, n: 'popAt' }, a, l); return bad('remove kao dio izraza se ne prevodi', l); case 'sort': case 'reverse': if (n === 'reverse' && t0.k === 'str') return sf('obrnuto', [TXT(a)]); if (!/^(id|idx)$/.test(a[0].k)) return R(hold(e)); if (JS) { pre.push(...stE(e)); return ex(a[0]); } return bad(n + ' kao dio izraza se ne prevodi', l);
      case 'readall': return bad('sys.stdin.read() se ne prevodi', l);
    }
    return bad((n === 'push' || n === 'insert' ? 'dodavanje u listu' : n) + ' kao dio izraza se ne prevodi', l);
  };
  const tmp = e => { const t = ty(e), n = fresh(t.k === 'str' ? 'redak' : 'broj'), r = []; decl(n, t, e, r); pre.push(...r); return n; };
  const hold2 = (e, nm) => (e.k === 'id' ? ex(e).s : (() => { const n = fresh(nm), r = []; decl(n, STR, e, r); pre.push(...r); return n; })());
  // naredba koja je samo poziv
  const iL = x => { let q = false; walk(x, z => { if (z.k === 'op' && z.n === 'len') q = true; }); return q ? '(int)' + W(ex(x), 13) : ex(x).s; };
  const stE = e => {
    const L = [], P = pre; pre = []; const put = (...x) => { L.push(...pre.splice(0), ...x); }, a = e.a, l = e.l, t0 = e.k === 'op' && a[0] && !/^(print|enumerate|zip)$/.test(e.n) ? ty(a[0]) : null; const done = () => { L.push(...pre); pre = P; return L; };
    if (e.k !== 'op') { if (e.k === 'cond') { L.push('if (' + cnd(e.c).s + ')', ...stE(e.a).map(x => IN + x), 'else', ...stE(e.b).map(x => IN + x)); return done(); } if (e.k === 'str') return done(); if (e.k === 'asg' && isV(ty(e.a))) { decl(ex(e.a).s, ty(e.a), e.b, L, false); return done(); } const s = ex(e).s; put(s + ';'); return done(); }
    const s = t0 && /^(id|idx|raw)$/.test(a[0].k) ? ex(a[0]).s : null, need = () => s || hold(a[0]);
    // dio liste: v[a:b] = …, sort i reverse nad v.subList(a, b), v.slice(a, b)
    if (/^(sort|reverse|clear|fill)$/.test(e.n) && a[0].k === 'op' && a[0].n === 'slice' && !JS && isV(t0)) {
      const o = a[0], n = ex(o.a[0]).s, B0 = o.a[1].k === 'num' && o.a[1].s === '0' ? n + '.begin()' : n + '.begin() + ' + bw(bnd(o.a[0], o.a[1])), B1 = o.a[2] && !(o.a[2].k === 'op' && o.a[2].n === 'len' && ex(o.a[2].a[0]).s === n) ? n + '.begin() + ' + bw(bnd(o.a[0], o.a[2])) : n + '.end()';
      if (e.n === 'clear') { put(n + '.erase(' + B0 + ', ' + B1 + ');'); return done(); } inc.add('algorithm');
      if (e.n === 'fill') put('fill(' + B0 + ', ' + B1 + ', ' + cv(a[1], t0.e).s + ');'); else if (e.n === 'reverse') put('reverse(' + B0 + ', ' + B1 + ');'); else put(...sortS(n, t0, e, B0 + ', ' + B1)); return done();
    }
    if (e.n === 'lset') { put(s + '.resize(' + ex(a[1]).s + ');'); return done(); }
    if (e.n === 'slset') { const n = ex(a[0]).s, v = hold(a[3]), i = bnd(a[0], a[1]), at = n + '.begin()' + (i === '0' ? '' : ' + ' + bw(i)); put(n + '.erase(' + at + ', ' + (a[2] ? n + '.begin() + ' + bw(bnd(a[0], a[2])) : n + '.end()') + ');', n + '.insert(' + at + ', ' + v + '.begin(), ' + v + '.end());'); return done(); }
    switch (e.n) {
      case 'print': { const A = []; const sp = e.sep ? e.sep : null; a.forEach((x, k) => { if (k && !(sp && sp.k === 'str' && sp.v === '')) { if (sp) pieces(sp, A); else A.push({ s: ' ' }); } if (x.k === 'star') { if (a.length > 1 || sp) { const v = hold(x.e), i = fresh('i'), g = outP(sp ? pieces(sp, []) : [{ s: ' ' }], false, l)[0]; if (a.length > 1) bad('* uz druge vrijednosti u print se ne prevodi', l); put(...nest('for (int ' + i + ' = 0; ' + i + ' < ' + v + '.size(); ' + i + '++)', [...(g ? ['if (' + i + ' > 0)', IN + g] : []), 'cout << ' + v + '[' + i + '];'])); taken.delete(i); return; } const v = hold(x.e), i = fresh('i'); put('for (int ' + i + ' = 0; ' + i + ' < ' + v + '.size(); ' + i + '++)', IN + 'cout << ' + v + '[' + i + '] << " ";'); taken.delete(i); return; } pieces(x, A); }); let nl = true; if (e.end) { nl = e.end.k === 'str' && e.end.v === '\n'; if (!nl) pieces(e.end, A); } const last = A[A.length - 1]; if (!nl && last && last.s !== undefined && /\n$/.test(last.s) && !/\n./.test(last.s)) { last.s = last.s.slice(0, -1); nl = true; } const O = outP(A, nl, l); put(...O); return done(); }
      case 'push': if (t0.k === 'str') { put(...a.slice(1).map(x => s + ' += ' + (ty(x).k === 'chr' ? ex(x).s : cv(x, STR).s) + ';')); return done(); } a.slice(1).forEach(x => { if (x.k === 'star') { const v = hold(x.e); put(s + '.insert(' + s + '.end(), ' + v + '.begin(), ' + v + '.end());'); return; } const r = [], el = ty(a[0]).e; if (isV(el) && x.k !== 'id' && x.k !== 'idx' && x.k !== 'list') { const m = fresh('nova'); decl(m, el, x, r); put(...r, s + '.push_back(' + m + ');'); return; } if (isV(el) && x.k === 'list') { put(s + '.push_back(' + (x.a.length ? ex({ ...x, t: el, t0: el }).s : ct(el) + '()') + ');'); return; } const v = rd(x, el, r); put(...r, s + '.push_back(' + v + ');'); }); return done();
      case 'pop': put(need() + '.pop_back();'); return done(); case 'popAt': case 'rem': { if (e.n === 'rem' && ty(a[1]).k !== 'int') { inc.add('algorithm'); put(s + '.erase(find(' + s + '.begin(), ' + s + '.end(), ' + cv(a[1], t0.e).s + '));'); return done(); } if (a[1].k === 'num' && a[1].s === '-1') { put(s + '.pop_back();'); return done(); } const i = idxS(a[0], a[1]); put(s + '.erase(' + s + '.begin()' + (i === '0' ? '' : ' + ' + bw(i)) + ');'); return done(); }
      case 'remV': inc.add('algorithm'); put(s + '.erase(find(' + s + '.begin(), ' + s + '.end(), ' + cv(a[1], t0.e).s + '));'); return done();
      case 'insert': { if (t0.k === 'str') { put(s + ' = ' + (a[1].k === 'num' && a[1].s === '0' ? TXT(a, 2) + ' + ' + s : 'dio(' + s + ', 0, ' + ex(a[1]).s + ') + ' + TXT(a, 2) + ' + ' + sf('dio', [s, ex(a[1]).s, s + '.length()']).s) + ';'); return done(); } const i = idxS(a[0], a[1]), r = [], v = rd(a[2], ty(a[0]).e, r); put(...r, s + '.insert(' + s + '.begin()' + (i === '0' ? '' : ' + ' + bw(i)) + ', ' + v + ');'); return done(); }
      case 'extend': { const x = a[1]; if (x.k === 'list' && x.a.length < 4 && !x.a.some(q => q.k === 'star')) { put(...x.a.map(q => s + '.push_back(' + cv(q, t0.e).s + ');')); return done(); } const v = hold(x); if (v === s) bad('dodavanje liste samoj sebi se ne prevodi', l); put(s + '.insert(' + s + '.end(), ' + v + '.begin(), ' + v + '.end());'); return done(); }
      case 'splice': { const i = idxS(a[0], a[1], true), n = a[2]; if (i.includes('-') && !n) { put(s + '.resize(' + i + ');'); return done(); } const at = s + '.begin()' + (i === '0' ? '' : ' + ' + bw(i)); if (!n) put(s + '.resize(' + i + ');'); else if (n.k === 'num' && n.s === '1') put(s + '.erase(' + at + ');'); else if (!(n.k === 'num' && n.s === '0')) put(s + '.erase(' + at + ', ' + at + ' + ' + bw(ex(n).s) + ');'); a.slice(3).reverse().forEach(x => put(s + '.insert(' + at + ', ' + cv(x, t0.e).s + ');')); return done(); }
      case 'clear': put(t0.k === 'str' ? s + ' = "";' : s + '.clear();'); return done(); case 'reverse': if (t0.k === 'str') { put(s + ' = ' + sf('obrnuto', [s]).s + ';'); return done(); } inc.add('algorithm'); put('reverse(' + s + '.begin(), ' + s + '.end());'); return done(); case 'sort': if (e.js && isN(t0.e)) { /* isto kao brojevi */ } put(...sortS(need(), t0, e)); return done(); case 'fill': inc.add('algorithm'); put('fill(' + s + '.begin(), ' + s + '.end(), ' + cv(a[1], t0.e).s + ');'); return done(); case 'swap': inc.add('algorithm'); put('swap(' + ex(a[0]).s + ', ' + ex(a[1]).s + ');'); return done();
      case 'remif': { const f = lamC(e.f, l), i = fresh('i'); put(...nest('for (int ' + i + ' = ' + s + '.size() - 1; ' + i + ' >= 0; ' + i + '--)', ['if (' + f(s + '[' + i + ']').s + ')', IN + s + '.erase(' + s + '.begin() + ' + i + ');'])); taken.delete(i); return done(); }
      case 'foreach': { const z = a[1].L || lamOf(a[1]); if (z.v.length > 2) bad('forEach s tri parametra se ne prevodi', l); if (z.v.length === 2) { const h = eachH([z.v[1], z.v[0]], op('enumerate', [a[0]], l), l); put(...nest(h.h, [...h.inn, ...(z.b ? blk(z.b) : stE(z.e))])); return done(); } const v = z.v[0] || mkV('x', t0.e, { loop: true }); const h = eachH([v], a[0], l); put(...nest(h.h, [...h.inn, ...(z.b ? blk(z.b) : z.call ? [z.call.out + '(' + v.out + ');'] : stE(z.e))])); return done(); }
      case 'input': case 'tok': { if (JV && e.n === 'input') return done(); const r = []; decl(fresh('redak'), e.t || STR, e, r); put(...r); return done(); } case 'exit': if (cur !== M) { inc.add('cstdlib'); put('exit(0);'); } else put('return 0;'); return done(); case 'nop': return done(); case 'delAt': put(s + ' = ' + sf('dio', [s, '0', ex(a[1]).s]).s + ' + dio(' + s + ', ' + addN(a[1], 1) + ', ' + s + '.length());'); return done();
    }
    const q = ex(e).s; if (e.n === 'pop') return done(); put(q + ';'); return done();
  };

  /* ----- naredbe ----- */
  const comU = new Set(); let lastL = 0;
  const lead = (l, first, L) => { if (!l || l <= lastL) return; let c = false; for (let k = lastL + 1; k < l; k++) { const q = com.get(k); if (q && !comU.has(k)) { comU.add(k); if (!first && blank.has(k - 1) && !c && L.length) L.push(''); L.push('// ' + q.t); c = true; first = false; } } if (!c && !first && blank.has(l - 1) && L.length) L.push(''); lastL = Math.max(lastL, l); };
  const tail = (l, L, at) => { const q = com.get(l); if (q && !q.own && !comU.has(l) && L.length > at) { comU.add(l); L[at] += '  // ' + q.t; } };
  const blk = b => { const L = []; let first = true; const O = pre; pre = []; b.forEach((s, k) => { lead(s.l, first, L); const at = L.length; pre = []; const r = st(s, b, k); L.push(...pre, ...r); pre = []; if (L.length > at) first = false; tail(s.l, L, at); }); pre = O; return L; };
  const bod = b => { const L = blk(b); return L.length === 1 && !/^\s*\/\//.test(L[0]) ? L.map(x => IN + x) : ['{', ...L.map(x => (x ? IN + x : x)), '}']; };
  const asgS = (a, b, L, isNew) => { const t = ty(a), n = ex(a).s; if (isNew && isV(t) && b.k === 'id' && !JV0(b) && (mut.has(a.v) || mut.has(b.v)) && nas.get(a.v) === 1) { L.push(ct(t) + ' &' + n + ' = ' + ex(b).s + ';'); return; } decl(n, t, b, L, isNew ? true : false); }, JV0 = () => false;
  const swapQ = (A, B) => A.length === 2 && ex(A[0]).s === ex(B[1]).s && ex(A[1]).s === ex(B[0]).s;
  const st = s => {
    const l = s.l, L = [];
    switch (s.k) {
      case 'nop': case 'global': return []; case 'break': return ['break;']; case 'continue': return ['continue;']; case 'block': return ['{', ...blk(s.b).map(x => IN + x), '}'];
      case 'raw': return s.L;
      case 'decl': { const v = s.v; if (v.t && v.t.k === 'sc') return []; if (!s.e) { decl(v.out, v.t || (JS ? bad('vrsta varijable ' + s.n + ' se ne može odrediti', l) : null), null, L, true); return L; } if (isV(v.t) && s.e.k === 'id' && s.e.v && (mut.has(v) || mut.has(s.e.v)) && nas.get(v) === 1) return [ct(v.t) + ' &' + v.out + ' = ' + ex(s.e).s + ';']; if (/^const$/.test(s.kw || '') && /^(num|bool)$/.test(s.e.k)) { decl(v.out, v.t, s.e, L); L[L.length - 1] = 'const ' + L[L.length - 1]; return L; } decl(v.out, v.t, s.e, L); return L; }
      case 'asg': {
        if (s.a.k === 'tup' || s.a.k === 'list') {
          const A = s.a.a, B = s.b; if (B.k === 'tup' || B.k === 'list') { if (swapQ(A, B.a)) { inc.add('algorithm'); return ['swap(' + ex(A[0]).s + ', ' + ex(A[1]).s + ');']; } const N = A.map(x => new Set([rootV(x)])); const dep = B.a.some((b, k) => { let r = false; walk(b, x => { if (x.k === 'id') for (let j = 0; j < k; j++) if (N[j].has(x.v)) r = true; }); return r; }); if (dep) { const T1 = B.a.map((b, k) => { const n = fresh('novi'); decl(n, ty(A[k]), b, L); return n; }); A.forEach((x, k) => L.push(...(s.dv && s.dv.has(x.v) ? [ct(x.v.t) + ' '] : ['']).map(z => z + ex(x).s + ' = ' + T1[k] + ';'))); return L; } A.forEach((x, k) => asgS(x, B.a[k], L, s.dv && s.dv.has(x.v))); return L; }
          if (B.k === 'op' && (B.n === 'words' || B.n === 'mapT' || B.n === 'split' || B.n === 'map' && lamOf(B.a[1]).e && /^(int|flt|num|str)$/.test(lamOf(B.a[1]).e.n || ''))) { const w = B.n === 'mapT' || B.n === 'map' ? B.a[0] : B; if (w.k === 'op' && /^(words|split)$/.test(w.n) && w.a[0].k === 'op' && w.a[0].n === 'input' && (w.n === 'words' || w.a[1].v === ' ')) { if (s.dv) { const G = new Map(); s.dv.forEach(v => { const c = ct(v.t); G.set(c, [...(G.get(c) || []), v.out]); }); G.forEach((n, c) => L.push(c + ' ' + n.join(', ') + ';')); } if (w.a[0].a[0]) L.push(...outP(pieces(w.a[0].a[0], []), false, l)); L.push('cin >> ' + A.map(x => ex(x).s).join(' >> ') + ';'); return L; } }
          if (isT(ty(B))) { const t = ty(B); if (s.dv && A.every((x, k) => x.k === 'id' && s.dv.has(x.v) && same(x.v.t, t.ts[k]))) { const c = ex(B).s; return [...pre.splice(0), 'auto [' + A.map(x => x.v.out).join(', ') + '] = ' + c + ';']; } const h = hold(B, 'par'), z = pre.splice(0); return [...z, ...A.map((x, k) => (s.dv && s.dv.has(x.v) ? ct(x.v.t) + ' ' : '') + ex(x).s + ' = ' + tupG(h, t, k) + ';')]; }
          const P = pre; pre = []; const h = hold(B); L.push(...pre); pre = P; A.forEach((x, k) => L.push((s.dv && s.dv.has(x.v) ? ct(x.v.t) + ' ' : '') + ex(x).s + ' = ' + h + '[' + k + '];')); return L;
        }
        if (s.op === '=') { asgS(s.a, s.b, L, s.dv && s.dv.has(s.a.v)); return L; }
        let o = s.op.slice(0, -1); const t = ty(s.a), n = ex(s.a).s; if (isV(t)) return stE(op(o === '+' ? 'extend' : bad('operator ' + s.op + ' nad listom se ne prevodi', l), [s.a, s.b], l));
        if (t.k === 'str') { if (o !== '+') { asgS(s.a, { k: 'bin', op: o, a: s.a, b: s.b, l, par: true }, L, false); return L; } const x = ty(s.b); return [n + ' += ' + (x.k === 'chr' ? ex(s.b).s : cv(s.b, STR).s) + ';']; }
        if (/^(div|\/\/|mod|\*\*)$/.test(o)) { const u = ty(s.b); if (o === 'div') return [n + (t.k === 'dbl' ? ' /= ' : ' /= ') + ex(s.b).s + ';']; if (t.k === 'int' && u.k === 'int' && nn(s.b)) { if (o === '//' && /^[1-9]/.test(s.b.s || '')) return [n + ' /= ' + ex(s.b).s + ';']; } asgS(s.a, { k: 'bin', op: o, a: s.a, b: s.b, l }, L, false); return L; }
        const v = rd(s.b, ty(s.b), L); if ((v === '1' || v === '1.0') && /^[+-]$/.test(o)) return [n + o + o + ';']; return [...L, n + ' ' + o + '= ' + v + ';'];
      }
      case 'expr': if (s.e.k === 'op') return stE(s.e); return stE(s.e);
      case 'del': { const e = s.e; if (e.k === 'idx') return stE(op('popAt', [e.o, e.i], l)); if (e.k === 'op' && e.n === 'slice') { const n = ex(e.a[0]).s; return e.a[2] ? [n + '.erase(' + n + '.begin() + ' + bw(bnd(e.a[0], e.a[1])) + ', ' + n + '.begin() + ' + bw(bnd(e.a[0], e.a[2])) + ');'] : [n + '.resize(' + bnd(e.a[0], e.a[1]) + ');']; } return bad('del se ovdje ne prevodi', l); }
      case 'return': { if (!s.e) return [cur === M ? 'return 0;' : 'return;']; const t = cur.ret; if (isV(t) && s.e.k !== 'id') { const n = hold(s.e.k === 'list' ? { ...s.e, t, t0: t } : s.e, 'rezultat'); return ['return ' + n + ';']; } if (t.k === 'void') return [...stE(s.e), 'return;']; if (isT(t) && s.e.k === 'tup') return ['return ' + tupE(s.e, t).s + ';']; return ['return ' + cv(s.e, t).s + ';']; }
      case 'if': { const c = cnd(s.c).s, up = pre; pre = []; L.push(...up, 'if (' + c + ')', ...bod(s.a)); if (s.b && s.b.length) { if (s.b.length === 1 && s.b[0].k === 'if') { const q = st(s.b[0]); const x = q.findIndex(z => /^if \(/.test(z)); lastL = Math.max(lastL, s.b[0].l || 0); if (x === 0) { q[0] = 'else ' + q[0]; L.push(...q); } else L.push('else', '{', ...q.map(z => IN + z), '}'); } else L.push('else', ...bod(s.b)); } return L; }
      case 'while': { if (s.c.k === 'op' && s.c.n === 'more') { const f = s.b[0]; const x = f && (f.k === 'decl' ? f.e : f.k === 'asg' ? f.b : null); if (!x || x.k !== 'op' || !/^(tok|input)$/.test(x.n)) bad('hasNext se prevodi kad je čitanje prva naredba u petlji', l); const t = f.k === 'decl' ? f.v.out : ex(f.a).s; const r = x.n === 'tok' ? 'cin >> ' + t : 'getline(cin, ' + t + ')'; if (f.k === 'decl') L.push(ct(f.v.t) + ' ' + t + ';'); lastL = f.l; return [...L, 'while (' + r + ')', ...bod(s.b.slice(1))]; } const c = cnd(s.c), up = pre; pre = []; if (up.length) return ['while (true)', '{', ...up.map(x => IN + x), IN + 'if (!' + W(c, 13) + ')', IN + IN + 'break;', ...blk(s.b).map(x => IN + x), '}']; return ['while (' + c.s + ')', ...bod(s.b)]; }
      case 'do': { const b = blk(s.b), c = cnd(s.c).s, up = pre; pre = []; return ['do', '{', ...b.map(x => IN + x), ...up.map(x => IN + x), '} while (' + c + ');']; }
      case 'each': { const h = eachH(s.v, s.it, l), up = pre; pre = []; const b = bod(s.b); if (h.inn.length) { const i = b[0] === '{' ? b.slice(1, -1) : b; return [...up, h.h, '{', ...h.inn.map(x => IN + x), ...i, '}']; } return [...up, h.h, ...b]; }
      case 'for': { const one = x => (x.k === 'expr' ? ex(x.e).s : x.op === '=' ? ex(x.a).s + ' = ' + cv(x.b, ty(x.a)).s : ex(x.a).s + ' ' + (x.op === 'div=' ? '/=' : x.op) + ' ' + ex(x.b).s); let a = ''; if (s.a.length) { if (s.a[0].k === 'decl') { a = ct(s.a[0].v.t) + ' ' + s.a.map(d => { if (d.e && nn(d.e) && s.s.length === 1 && /\+/.test((s.s[0].e || {}).op || s.s[0].op || '')) d.v.nn = true; return d.v.out + (d.e ? ' = ' + cv(d.e, d.v.t).s : ''); }).join(', '); } else a = s.a.map(one).join(', '); } const c = s.c ? cnd(s.c).s : '', u = s.s.map(one).join(', '), up = pre; pre = []; if (up.length) bad('ovakav uvjet petlje for se ne prevodi', l); return ['for (' + a + '; ' + c + '; ' + u + ')', ...bod(s.b)]; }
      case 'switch': { const t = ty(s.c), c = ex(s.c).s, up = pre; pre = []; if (t.k === 'str') bad('switch nad tekstom se uz liste ne prevodi', l); return [...up, 'switch (' + c + ')', '{', ...s.cs.flatMap(q => [...q.v.map(x => IN + 'case ' + cv(x, t).s + ':'), ...(q.df ? [IN + 'default:'] : []), ...blk(q.b).map(x => IN + IN + x)]), '}']; }
    }
    return bad('naredba se ne prevodi', l);
  };

  /* ----- Python: gdje se varijabla deklarira ----- */
  if (PY) for (const f of all) {
    const occ = new Map(); const see = (v, p) => { if (!f.vars.has(v)) return; if (!occ.has(v)) occ.set(v, []); occ.get(v).push(p); };
    const go = (b, path) => b.forEach((s, k) => { const p = [...path, { b, s }]; heads(s).forEach(e => walk(e, x => { if (x.k === 'id' && x.v) see(x.v, p); })); if (s.k === 'each') { const q = x => (x.k === 'tup' ? x.a.forEach(q) : x.v && see(x.v, p)); s.v.forEach(q); } subB(s).forEach(x => go(x, p)); void k; }); go(f.b, []);
    occ.forEach((ps, v) => {
      let d = 0; while (ps.every(p => p[d] && p[d].b === ps[0][d].b) && (d + 1 < Math.min(...ps.map(p => p.length))) && ps.every(p => p[d].s === ps[0][d].s && p[d + 1].b === ps[0][d + 1].b)) d++;
      const at = ps[0].slice(0, d + 1), b = at[d].b, idx = Math.min(...ps.map(p => b.indexOf(p[d].s))); let S = b[idx], B = b; const own = x => (x.k === 'id' ? x.v === v : /^(tup|list)$/.test(x.k) && x.a.some(own)); let use0 = false; if (S.k === 'asg') walk(S.b, x => { if (x.k === 'id' && x.v === v) use0 = true; });
      if (S.k === 'asg' && S.op === '=' && own(S.a) && !use0) { (S.dv = S.dv || new Set()).add(v); return; }
      const lp = at.findIndex((q, k) => k < d && /^(while|each)$/.test(q.s.k)); if (lp >= 0) { B = at[lp].b; S = at[lp].s; }
      if (!v.t) return; B.splice(B.indexOf(S), 0, { k: 'raw', L: [], v, l: 0, dcl: true });
    });
    walkS(f.b, () => {}, s => { if (s.dcl) { const r = []; decl(s.v.out, s.v.t, null, r, 2); s.L = r; } });
  }

  /* ----- sve zajedno ----- */
  const fnT = f => { cur = f; lastL = f.l; const h = ct(f.ret) + ' ' + f.out + '(' + f.ps.map(q => { const v = q.v; if (!v.t) bad('vrsta parametra ' + q.n + ' funkcije ' + f.n + ' se ne može odrediti (funkcija se ne poziva)', f.l); return isV(v.t) ? ct(v.t) + ' ' + (nas.get(v) ? '' : '&') + v.out : ct(v.t) + ' ' + (q.rf ? '&' : '') + v.out; }).join(', ') + ')'; return h; };
  const G = []; for (const s of PR.globs || []) { if (s.v.t && s.v.t.k === 'sc') continue; pre = []; const r = []; decl(s.v.out, s.v.t, s.e || null, r); if (r.length > 1 || pre.length) bad('početna vrijednost varijable ' + s.n + ' izvan funkcije se ne prevodi', s.l); const q = s.v.t.k; if (!s.e && !isV(s.v.t)) r[0] = r[0].replace(';', q === 'str' ? ' = "";' : q === 'bool' ? ' = false;' : q === 'chr' ? ';' : ' = 0;'); G.push(...r); }
  glob.forEach(v => { const k = main.findIndex(s => s.k === 'asg' && s.op === '=' && s.a.k === 'id' && s.a.v === v), s = main[k], r = []; const ok = s && (/^(num|str|bool)$/.test(s.b.k) || s.b.k === 'list' && s.b.a.every(x => /^(num|str|bool)$/.test(x.k))) && !main.slice(0, k).some(z => { let u = false; walkS([z], x => { if (x.k === 'id' && x.v === v || x.k === 'call') u = true; }); return u; }); if (!v.t) return; if (ok) { decl(v.out, v.t, s.b, r); main.splice(k, 1); } else decl(v.out, v.t, null, r); G.push(...r); });
  // funkcije poredane tako da je pozvana prije pozivatelja
  const ord = [], seen = new Set(); let rec = new Set(); const vis = f => { if (seen.has(f)) return; seen.add(f); walkS(f.b, e => { const g = e.k === 'call' ? e.fn : e.k === 'id' ? e.fn : null; if (g) vis(g); }); ord.push(f); }; fns.forEach(vis); void rec;
  const fc = [], FL = ord.map(f => { const h = fnT(f), b = blk(f.b); const cm = []; for (let k = f.l - 1; com.has(k) && com.get(k).own && !comU.has(k); k--) { comU.add(k); cm.unshift('// ' + com.get(k).t); } return [...cm, h, '{', ...b.map(x => (x ? IN + x : x)), '}']; }); void fc;
  cur = M; lastL = Math.max(0, (main[0] || { l: 1 }).l - 1); if (!fns.length) lastL = 0; const mb = blk(main); for (const [k, q] of [...com].sort((x, y) => x[0] - y[0])) if (!comU.has(k) && q.own && k > lastL && PY) { mb.push('// ' + q.t); comU.add(k); }
  const HL = self.ZDyn.sfText([...sfs].filter(n => SFNS.includes(n))); if (/vector</.test(HL)) inc.add('vector'); if (sfs.has('decimale')) inc.add('cstdio');
  const PV = [...prt.values()].map(x => x.L.join('\n'));
  const ORD = ['iostream', 'iomanip', 'cstdio', 'cstdlib', 'cctype', 'cmath', 'algorithm', 'numeric', 'string', 'tuple', 'utility', 'vector'];
  return ORD.filter(x => inc.has(x)).map(x => '#include <' + x + '>').join('\n') + '\nusing namespace std;\n\n' + (G.length ? G.join('\n') + '\n\n' : '') + (HL ? HL + '\n\n' : '') + (PV.length ? PV.join('\n\n') + '\n\n' : '') + (FL.length ? FL.map(x => x.join('\n')).join('\n\n') + '\n\n' : '') + ['int main()', '{', ...mb.map(x => (x ? IN + x : x)), ...(/^return/.test(mb[mb.length - 1] || '') ? [] : [IN + 'return 0;']), '}'].join('\n') + '\n';
}
const SFNS = ['velika_slova', 'mala_slova', 'dio', 'nadji', 'nadji_zadnji', 'bez_razmaka', 'zamijeni', 'broj_pojava', 'pocinje_s', 'zavrsava_s', 'obrnuto', 'podijeli', 'rijeci', 'spoji', 'samo_znamenke', 'samo_slova', 'veliko_slovo', 'malo_slovo', 'decimale'], SFN = new RegExp('^(' + SFNS.join('|') + ')$');

/* ---------- treba li programu ovaj prevoditelj ---------- */
const msk = (s, from) => s.replace(from === 'py' ? /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|#[^\n]*/g : /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, m => (/^["']/.test(m) ? m[0] + ' '.repeat(Math.max(0, m.length - 2)) + m[0] : ' '.repeat(m.length)));
// čitač riječi kojim prijevod zamjenjuje cin >> x: rijec(), Rijec()
const RDR = {
  py: [/^(?:rijeci = \[\]|def rijec\(\):\n    global rijeci\n    while not rijeci:\n        rijeci = input\(\)\.split\(\)\n    return rijeci\.pop\(0\))[ \t]*$/gm, 2],
  js: [/^(?:let rijeci = \[\];|function rijec\(\) \{\s*while \(!rijeci\.length\) rijeci = prompt\(\)\.split\(" "\)\.filter\(x => x\);\s*return rijeci\.shift\(\);\s*\})[ \t]*$/gm, 2],
  cs: [/^[ \t]*(?:static string\[\] rijeci = new string\[0\];|static int rp = 0;|static string Rijec\(\)\s*\{\s*while \(rp >= rijeci\.Length\)\s*\{\s*rijeci = Console\.ReadLine\(\)\.Split\(' ', StringSplitOptions\.RemoveEmptyEntries\);\s*rp = 0;\s*\}\s*return rijeci\[rp\+\+\];\s*\})[ \t]*$/gm, 3]
};
// Python: zajednički čitač _ulaz/_poz; redak(True) i redak() su input()
const PYU = /^(?:_ulaz, _poz = sys\.stdin\.read\(\), 0|def (?:rijec|redak)\([^\n]*(?:\n {4}[^\n]*)+)[ \t]*$/gm;
const noPy = s => { if (!/^_ulaz, _poz = /m.test(s)) return s; let r = s.replace(PYU, m => m.replace(/[^\n]+/g, '')); r = r.replace(/(?<![\p{L}\p{N}_.])redak\((?:True)?\)/gu, 'input()'); if (/(?<![\p{L}\p{N}_])(?:_ulaz|_poz)(?![\p{L}\p{N}_])/u.test(r)) return s; if (!/(?<![\w.])re\./.test(r)) r = r.replace(/^import re[ \t]*$/m, ''); return r; };
const noRd = (s, from) => {
  if (from === 'py') { const r = noPy(s.replace(/\r/g, '')); if (r !== s.replace(/\r/g, '')) return r; }   const q = Object.hasOwn(RDR, from) && RDR[from]; if (!q || !/(?:rijec|Rijec)\(\)/.test(s)) return s; s = s.replace(/\r/g, ''); let n = 0; const r = s.replace(q[0], m => (n++, m.replace(/[^\n]+/g, ''))); return n === q[1] ? r : s; };
const RX = {
  py: /(?<![\w.])(?:enumerate|zip)\s*\(|\breturn\s*\[|=\s*\([^()=\n]*\[[^\n]*\)[ \t]*$|\b(?<t1>[A-Za-z_]\w*)\s*=\s*(?:["']|input\s*\(\s*(?:["'][^"'\n]*["'])?\s*\)[ \t]*\n)[^]*?\bin\s+\k<t1>\s*:|\bin\s+[A-Za-z_]\w*\s*:[^]*(?<![\w.])(?!(?:print|input|open|eval|int|float|ord)\b)[A-Za-z_]\w*\s*\((?:[^()\n]*,)?\s*["']|\[\s*None\s*\]\s*\*[^\n]*[\s\S]*\]\s*=\s*\[|(?<![\w.])(?<!\bdef\s)sum\s*\(|\.\s*(?:append|pop|insert|remove|extend|sort|index|count|upper|lower|strip|rstrip|lstrip|replace|find|startswith|endswith|isdigit|isalpha|isupper|islower|isalnum|isspace|capitalize|clear|reverse|zfill|ljust|rjust)\s*\(|["'\w]\s*\.\s*join\s*\(|\bsorted\s*\(|\breversed\s*\(|\benumerate\s*\(|\bzip\s*\(|\blist\s*\(|\[[^[\]\n]*:[^[\]\n]*\]|\[[^\]\n]*\bfor\b|\bin\s+["'(]|\b(?:if|while|and|or|not|return)\b[^\n#]*?\s(?:not\s+)?in\s|=\s*\[\s*\]|\bdel\s|\b(?:ord|chr)\s*\(|\b(?<t2>[A-Za-z_]\w*)\s*=\s*(?:["']|input\s*\(\s*(?:["'][^"'\n]*["'])?\s*\)[ \t]*\n)[^]*(?<![\w.])\k<t2>\s*\[|(?<![\w.])(?!(?:print|input|open|eval)\b)[A-Za-z_]\w*\s*\((?:[^()\n]*,)?\s*["'][^]*\w\s*\[|^[ \t]*def\b[^]*?\b(?!(?:print|input|open|eval)\b)[A-Za-z_]\w*\s*\((?:[^()\n]*,)?\s*["']/m,
  js: /\bof\s+["']|\b(?<t1>[A-Za-z_]\w*)\s*=\s*(?:["']|prompt\s*\([^()]*\)\s*;)[^]*?\bof\s+\k<t1>\s*\)|\bof\s+[A-Za-z_]\w*\s*\)[^]*(?<![\w.])(?!(?:prompt|alert|Number|parseInt|parseFloat|String)\b)[A-Za-z_]\w*\s*\((?:[^()\n]*,)?\s*["']|\.\s*fill\s*\(\s*null\s*\)[\s\S]*\]\s*=\s*(?:new\s+Array|\[)|\]\s*\.\s*sort\s*\(|\.\s*(?:push|pop|shift|unshift|splice|slice|toUpperCase|toLowerCase|trim|replace|replaceAll|split|join|indexOf|includes|startsWith|endsWith|substring|concat|reverse|filter|map|forEach|reduce|charCodeAt|codePointAt|fromCharCode|charAt)\s*\(|\b(?<t2>[A-Za-z_]\w*)\s*=\s*(?:["']|prompt\s*\([^()]*\)\s*;)[^]*(?<![\w.])\k<t2>\s*\[|(?<![\w.])(?!(?:prompt|alert|Number|parseInt|parseFloat|String)\b)[A-Za-z_]\w*\s*\((?:[^()\n]*,)?\s*["'][^]*\w\s*\[/,
  java: /\b\w+\s*\[\s*\]\s+\w+\s*=\s*\w+\s*\[[^\]\n]*\]\s*;|\b(?:ArrayList|List|LinkedList)\s*<|\.\s*(?:toUpperCase|toLowerCase|trim|strip|replace|split|indexOf|contains|startsWith|endsWith|substring|toCharArray|repeat)\s*\(|\(\s*char\s*\)|'[^']*'\s*[-+](?!\s*")|[-+]\s*'|\.\s*charAt\s*\(|\bCharacter\s*\.|\bchar\s+(\w+)\s*=[^;]*;[^]*(?:\b\1\s*(?:\+\+|--|[-+]=)|\(\s*int\s*\)\s*\1\b)/,
  cs: /\bforeach\s*\(\s*(?:const\s+)?(?:char|var)\s+\w+\s+in\b|\w\s*\.\s*ToString\s*\(\s*\)|\b\w+\s*\[\s*\]\s+\w+\s*=\s*\w+\s*\[[^\]\n]*\]\s*;|\bnew\s+\w+\s*\[[^\]\n]+\]\s*\[\s*\]|\bList\s*<|\.\s*(?:ToUpper|ToLower|Trim|Replace|Split|IndexOf|Contains|StartsWith|EndsWith|Substring|Insert|Remove)\s*\(|\bstring\s*\.\s*Join\s*\(|\bchar\s*\.\s*Is|\(\s*char\s*\)|'[^']*'\s*[-+](?!\s*")|[-+]\s*'|\bchar\s+(\w+)\s*=[^;]*;[^]*(?:\b\1\s*(?:\+\+|--|[-+]=)|\(\s*int\s*\)\s*\1\b)/,
};
self.ZLst = {
  uses: (code, from) => (self.__zbFrcL && Object.hasOwn(RX, from)) || Object.hasOwn(RX, from) && RX[from].test(msk(noRd(code, from), from)),
  toCpp,
};
})();
