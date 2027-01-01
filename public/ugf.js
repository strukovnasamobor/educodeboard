/* ---------- EduCodeBoard: ugrađene funkcije i konstante u prijevodu ----------
   Izrazi koje prevoditelj ne poznaje prije prijevoda zapisuju se poznatim izrazima istog jezika: Integer.max(a, b) → Math.max(a, b),
   fmax(a, b), Math.toRadians(x), Math.Log(a, b), s.Insert(i, t) … Ako u prijevodu ipak ostane tuđe ime (Integer.parseInt, isalpha …),
   program se prevodi preko potpunijeg prevoditelja (lst.js, dyn.js). INT_MAX = Integer.MAX_VALUE = int.MaxValue.
   Kolekcije: rječnik i skup izvedeni iz petlje (Python), objekt kao rječnik (JavaScript), lista lista. */
(() => {
const T = self.ZTranslate; if (!T) return;
const f0 = T.translate, L0 = l => (l === 'ps' ? 'pseudo' : l), MEM = new Map(), nrm = s => String(s).replace(/\s+$/, '');
const fg = self.ZKlase && self.ZKlase.forget; if (fg) self.ZKlase.forget = () => { fg(); MEM.clear(); };
const sp = m => m.replace(/[^\n]/g, ' ');
const mask = (s, l) => (l === 'py' ? s.replace(/#.*|([A-Za-z]{0,2})("{3}[\s\S]*?(?:"{3}|$)|'{3}[\s\S]*?(?:'{3}|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)/g, (m, p) => {
  if (p === undefined) return sp(m); if (!/f/i.test(p)) return '"' + sp(m.slice(1, -1)) + (m.length > 1 ? '"' : ''); let o = '', d = 0; for (const c of m) { if (c === '{') { d++; o += ' '; } else if (c === '}') { d = Math.max(0, d - 1); o += ' '; } else o += d || c === '\n' ? c : ' '; } return o; })
  : s.replace(/\/\/.*|\/\*[\s\S]*?\*\/|([$@]{0,2})("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)/g, (m, p, q) => { if (q === undefined) return sp(m);
    if (l === 'cs' && p.includes('$') || l === 'js' && q[0] === '`') return m.replace(l === 'js' ? /\$\{([^{}]*)\}|[^\n]/g : /\{([^{}]*)\}|[^\n]/g, (x, i) => (i === undefined ? ' ' : ' '.repeat(x.length - i.length - 1) + i + ' ')); return p + '"' + sp(q.slice(1, -1)) + '"'; }));
const close = (m, i) => { let d = 0; for (; i < m.length; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i]) && --d === 0) return i; } return -1; };
const args = (s, m, a, z) => { const R = []; let d = 0, p = a; for (let i = a; i < z; i++) { const c = m[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) { R.push(s.slice(p, i).trim()); p = i + 1; } } if (s.slice(p, z).trim()) R.push(s.slice(p, z).trim()); return R; };
const P = x => (/^[\w.]+$|^"[^"]*"$|^[\w.]+\([\w., ]*\)$|^[\w.]+\[\w+\]$/.test(x) ? x : '(' + x + ')'), pure = x => !/\+\+|--|[^=!<>]=(?!=)|\b(?:next\w*|read\w*|input|prompt|pop|poll|shift|ReadLine|rand|random|getchar|Next\w*)\s*\(/.test(x);
const sgn = (x, d) => (pure(x) ? '(' + P(x) + ' > 0 ? 1' + d + ' : ' + P(x) + ' < 0 ? -1' + d + ' : 0' + d + ')' : null);
const BIG = '2147483647', LNG = '9223372036854775807';

/* ---------- pozivi: izraz istog jezika koji prevoditelji poznaju ---------- */
const mm = f => (a, b, M) => (a.length === 2 ? (f === 'fmax' && M === 'c' ? pure(a[0] + a[1]) && '(' + P(a[0]) + ' > ' + P(a[1]) + ' ? ' + a[0] + ' : ' + a[1] + ')' : f === 'fmin' && M === 'c' ? pure(a[0] + a[1]) && '(' + P(a[0]) + ' < ' + P(a[1]) + ' ? ' + a[0] + ' : ' + a[1] + ')' : f.slice(1) + '(' + a.join(', ') + ')') : null);
const CALLS = {
  c: [[/(?<![\w.])(fmaxf?|fminf?)\s*(?=\()/, (n, a, b) => (b === 'cpp' ? null : mm(n.slice(0, 4))(a, b, 'c'))], [/(?<![\w.])(l?lround|lrint)\s*(?=\()/, (n, a) => '(int)' + (n === 'lrint' ? 'rint' : 'round') + '(' + a[0] + ')'], [/(?<![\w.])(hypot)\s*(?=\()/, (n, a, b) => (/^(cs|pseudo)$/.test(b) && pure(a.join()) ? 'sqrt(' + a.map(x => P(x) + ' * ' + P(x)).join(' + ') + ')' : null)], [/(?<![\w.])(cbrt)\s*(?=\()/, (n, a, b) => (b === 'pseudo' ? 'pow(' + a[0] + ', 1.0 / 3)' : null)]],
  java: [[/(?<![\w.])Math\s*\.\s*(toRadians|toDegrees)\s*(?=\()/, (n, a) => '(' + P(a[0]) + (n === 'toRadians' ? ' * Math.PI / 180)' : ' * 180 / Math.PI)')], [/(?<![\w.])(?:Math|Integer)\s*\.\s*(signum)\s*(?=\()/, (n, a, b, w) => sgn(a[0], /^Math/.test(w) ? '.0' : '')],
    [/(?<![\w.])(?:Integer|Double|Long)\s*\.\s*(max|min)\s*(?=\()/, (n, a) => 'Math.' + n + '(' + a.join(', ') + ')'], [/(?<![\w.])(?:Integer|Double|Long)\s*\.\s*(sum)\s*(?=\()/, (n, a) => '(' + a.join(' + ') + ')'],
    [/(?<![\w.])Integer\s*\.\s*(bitCount)\s*(?=\()/, (n, a) => 'Integer.toBinaryString(' + a[0] + ').replace("0", "").length()']],
  cs: [[/(?<![\w.])Math\s*\.\s*(Sign)\s*(?=\()/, (n, a) => sgn(a[0], '')], [/(?<![\w.])Math\s*\.\s*(Log)\s*(?=\()/, (n, a) => (a.length === 2 ? '(Math.Log(' + a[0] + ') / Math.Log(' + a[1] + '))' : null)], [/(?<![\w.])(?:string|String)\s*\.\s*(Concat)\s*(?=\()/, (n, a) => (a.length > 1 && a.some(x => x[0] === '"') ? '(' + a.join(' + ') + ')' : null)],
    [/(?<![\w.])(?:string|String)\s*\.\s*(IsNullOrEmpty)\s*(?=\()/, (n, a) => '(' + a[0] + ' == "")'], [/(?<![\w.])Convert\s*\.\s*(ToChar)\s*(?=\()/, (n, a) => '(char)' + P(a[0])], [/(?<![\w.])Convert\s*\.\s*(ToInt32)\s*(?=\()/, (n, a) => (/^'(?:[^'\\]|\\.)'$/.test(a[0]) ? '(int)' + a[0] : null)]],
  js: [[/(?<![\w.])Math\s*\.\s*(sign)\s*(?=\()/, (n, a) => sgn(a[0], '')], [/(?<![\w.])(?:Number\s*\.\s*)?(isNaN)\s*(?=\()/, (n, a) => (pure(a[0]) ? '(' + P(a[0]) + ' != ' + P(a[0]) + ')' : null)], [/(?<![\w.])Number\s*\.\s*(isInteger)\s*(?=\()/, (n, a) => '(' + P(a[0]) + ' % 1 == 0)'],
    [/(?<![\w.])Math\s*\.\s*(max|min)\s*(?=\()/, (n, a, b) => (a.length > 2 && /^(?:c|cpp|java|cs)$/.test(b) && !a.some(x => x.startsWith('...')) ? a.slice(1).reduce((x, y) => 'Math.' + n + '(' + x + ', ' + y + ')', a[0]) : null)]],
  py: [], pseudo: []
};
CALLS.js.push([/(?<![\w.])Math\s*\.\s*(max|min)\s*(?=\(\s*\.\.\.\[)/, (n, a) => { const x = /^\.\.\.\[([^[\]{}()"'`]*,[^[\]{}()"'`]*)\]$/.exec(a[0]); if (a.length > 1 || !x) return null; const A = x[1].split(',').map(y => y.trim()); return A.slice(1).reduce((p, y) => 'Math.' + n + '(' + p + ', ' + y + ')', A[0]); }]);
const hyp = (M, S) => [[new RegExp('(?<![\\w.])Math\\s*\\.\\s*(hypot|Hypot)\\s*(?=\\()'), (n, a, b) => (a.length === 2 && pure(a.join()) && /^(?:cs|pseudo)$/.test(b) ? 'Math.' + S + '(' + a.map(x => P(x) + ' * ' + P(x)).join(' + ') + ')' : null)], [new RegExp('(?<![\\w.])Math\\s*\\.\\s*(cbrt|Cbrt)\\s*(?=\\()'), (n, a, b) => (b === 'pseudo' ? 'Math.' + (S === 'Sqrt' ? 'Pow' : 'pow') + '(' + a[0] + ', 1.0 / 3)' : null)]];
CALLS.java.push(...hyp(0, 'sqrt')); CALLS.js.push(...hyp(0, 'sqrt')); CALLS.cs.push(...hyp(0, 'Sqrt'));
CALLS.c.push([/(?<![\w.])(isxdigit|ispunct)\s*(?=\()/, (n, a, b) => (/^(?:c|cpp)$/.test(b) || !pure(a[0]) ? null : n === 'ispunct' ? '(' + P(a[0]) + " > ' ' && " + P(a[0]) + " <= '~' && !isalnum(" + a[0] + '))' : '(isdigit(' + a[0] + ') || ' + P(a[0]) + " >= 'a' && " + P(a[0]) + " <= 'f' || " + P(a[0]) + " >= 'A' && " + P(a[0]) + " <= 'F')")]);
CALLS.cpp = [...CALLS.c.slice(1), [/(?<![\w.])(fmaxf?|fminf?)\s*(?=\()/, (n, a) => (a.length === 2 ? n.slice(1, 4) + '(' + a.join(', ') + ')' : null)], [/(?<![\w.])(?:std\s*::\s*)?(max|min)\s*(?=\()/, (n, a, b) => { if (a.length !== 1 || a[0][0] !== '{') return null; const m = mask(a[0], 'cpp'), A = args(a[0], m, 1, a[0].length - 1); return A.length > 1 ? A.slice(1).reduce((x, y) => n + '(' + x + ', ' + y + ')', A[0]) : null; }]];

const strVar = (m, n) => new RegExp('(?<![\\w.])(?:string|String)\\s+(?:\\w+\\s*(?:=[^;,]*)?,\\s*)*' + n + '\\b(?!\\s*\\()').test(m);
function calls(s, a, b) {
  const own = n => new RegExp((a === 'js' ? '\\bfunction\\s+' : '\\b(?!return\\b|else\\b|new\\b)\\w+[\\s*&]+') + n + '\\s*\\([^;{}]*\\)\\s*\\{').test(mask(s, a));
  for (const [re, f] of CALLS[a] || []) {
    const RE = new RegExp(re.source, 'g'); let at = Infinity;
    for (let g = 0; g < 500; g++) { const m = mask(s, a); let h = null; for (const x of m.matchAll(RE)) { if (x.index >= at) break; h = x; } if (!h) break; at = h.index; const o = m.indexOf('(', at + h[0].length - 1), e = close(m, o); if (e < 0 || /^(?:c|cpp)$/.test(a) && own(h[1])) continue; const A = args(s, m, o + 1, e); if (!A.length) continue; const r = f(h[1], A, b, h[0]); if (r) s = s.slice(0, at) + r + s.slice(e + 1); }
  }
  if (a === 'c' && b === 'cpp') { // printf("%c", toupper(z)): cout ispisuje znak samo uz (char)
    let at = Infinity; for (let g = 0; g < 300; g++) { const m = mask(s, a); let h = null; for (const x of m.matchAll(/(?<![\w.])printf\s*(?=\()/g)) { if (x.index >= at) break; h = x; } if (!h) break; at = h.index; const o = at + h[0].length, e = close(m, o); if (e < 0) continue; const A = args(s, m, o + 1, e), S = [...A[0].matchAll(/%(?:%|[-+ 0#]*[\d.]*(?:hh|h|ll|l)?([a-zA-Z]))/g)].filter(x => x[1]); let f = false; if (A.some(x => /^(?:to(?:upper|lower))\s*\(/.test(x)) && !/%\S*\*/.test(A[0])) S.forEach((x, i) => { if (x[1] === 'c' && /^to(?:upper|lower)\s*\(/.test(A[i + 1] || '')) { A[i + 1] = '(char)' + A[i + 1]; f = true; } }); if (f) s = s.slice(0, o + 1) + A.join(', ') + s.slice(e); }
  }
  if (a === 'js') {
    s = s.replace(/(?<![\w\])"'`.])\[([^[\]{}()"'`\n]+)\]\.length\b/g, (x, y) => String(y.split(',').length));
    if (b !== 'js') s = swap(s, a, '\\bNumber\\s*\\.\\s*MAX_SAFE_INTEGER\\b', '9007199254740991');
    if (/^(?:c|java|cs)$/.test(b)) s = s.replace(/(?<![\w.)\]])(\w+)\.pad(Start|End)\((\w+), ("[^" \n]"|'[^' \n]')\)/g, (x, v, w, n, z) => { const r = z + '.repeat(Math.max(0, ' + n + ' - ' + v + '.length))'; return '(' + (w === 'Start' ? r + ' + ' + v : v + ' + ' + r) + ')'; });
  }
  if (a === 'cs') { // s.Insert(i, t), s.Remove(i) nad tekstom
    let at = Infinity; for (let g = 0; g < 200; g++) { const m = mask(s, a); let h = null; for (const x of m.matchAll(/(?<![\w.])(\w+)\s*\.\s*(Insert|Remove)\s*(?=\()/g)) { if (x.index >= at) break; h = x; } if (!h) break; at = h.index; if (!strVar(m, h[1])) continue; const o = m.indexOf('(', at + h[0].length - 1), e = close(m, o); if (e < 0) continue; const A = args(s, m, o + 1, e), v = h[1];
      const r = h[2] === 'Insert' && A.length === 2 && pure(A[0]) ? '(' + v + '.Substring(0, ' + A[0] + ') + ' + P(A[1]) + ' + ' + v + '.Substring(' + A[0] + '))' : h[2] === 'Remove' && A.length === 1 ? v + '.Substring(0, ' + A[0] + ')' : null; if (r) s = s.slice(0, at) + r + s.slice(e + 1); }
    s = s.replace(/(?<![\w.])(\d+)\.ToString\(\)/g, 'Convert.ToString($1)');
  }
  return s;
}

/* ---------- konstante ---------- */
const CS = { MAX: { c: '\\bINT_MAX\\b', cpp: '\\bINT_MAX\\b|\\b(?:std\\s*::\\s*)?numeric_limits\\s*<\\s*int\\s*>\\s*::\\s*max\\s*\\(\\s*\\)', java: '\\bInteger\\s*\\.\\s*MAX_VALUE\\b', cs: '\\b(?:int|Int32)\\s*\\.\\s*MaxValue\\b' }, MIN: { c: '\\bINT_MIN\\b', cpp: '\\bINT_MIN\\b|\\b(?:std\\s*::\\s*)?numeric_limits\\s*<\\s*int\\s*>\\s*::\\s*min\\s*\\(\\s*\\)', java: '\\bInteger\\s*\\.\\s*MIN_VALUE\\b', cs: '\\b(?:int|Int32)\\s*\\.\\s*MinValue\\b' },
  LMAX: { c: '\\bLL?ONG_MAX\\b', cpp: '\\bLL?ONG_MAX\\b', java: '\\bLong\\s*\\.\\s*MAX_VALUE\\b', cs: '\\b(?:long|Int64)\\s*\\.\\s*MaxValue\\b' } };
const OUT = { MAX: { c: 'INT_MAX', cpp: 'INT_MAX', java: 'Integer.MAX_VALUE', cs: 'int.MaxValue' }, MIN: { c: 'INT_MIN', cpp: 'INT_MIN', java: 'Integer.MIN_VALUE', cs: 'int.MinValue' }, LMAX: { c: 'LLONG_MAX', cpp: 'LLONG_MAX', java: 'Long.MAX_VALUE', cs: 'long.MaxValue' } };
function swap(s, l, re, t) { const m = mask(s, l); let o = '', p = 0; for (const x of m.matchAll(new RegExp('(?<![\\w.])(?:' + re + ')', 'g'))) { o += s.slice(p, x.index) + t; p = x.index + x[0].length; } return o + s.slice(p); }
function consts(s, a) { const U = new Set(); if (s.includes(BIG) || s.includes(LNG)) { for (const k of Object.keys(CS)) if (CS[k][a]) s = swap(s, a, CS[k][a], k === 'MAX' ? BIG : k === 'MIN' ? '(-' + BIG + ' - 1)' : LNG); return [s, U]; }
  for (const k of Object.keys(CS)) if (CS[k][a]) { const t = swap(s, a, CS[k][a], k === 'MAX' ? BIG : k === 'MIN' ? '(-' + BIG + ' - 1)' : LNG); if (t !== s) { U.add(k); s = t; } } return [s, U]; }
function unconst(o, b, U) {
  if (!U.size) return o; const C = b === 'c' || b === 'cpp';
  if (U.has('MIN')) o = o.replace(/(?<![\w\]])\(-2147483647 - 1\)|-2147483647 - 1\b/g, OUT.MIN[b] || '-2147483648');
  if (U.has('LMAX') && OUT.LMAX[b]) o = o.replace(/\b9223372036854775807(?:LL?)?\b/gi, OUT.LMAX[b]); if (U.has('MAX') && OUT.MAX[b]) o = o.replace(/\b2147483647\b/g, OUT.MAX[b]);
  if (b === 'c' && U.has('LMAX')) o = o.replace(/(\bprintf\("[^"\n%]*)%d([^"\n%]*",\s*LLONG_MAX\s*\))/g, '$1%lld$2');
  if (C && /\b(?:INT_M|LLONG_M)/.test(o)) { const h = b === 'c' ? 'limits.h' : 'climits'; if (!o.includes('<' + h + '>')) { const L = o.split('\n'); let k = 0; L.forEach((x, i) => { if (/^\s*#\s*include\b/.test(x)) k = i + 1; }); L.splice(k, 0, '#include <' + h + '>'); o = L.join('\n'); } } return o;
}

/* ---------- kolekcije: oblici koje prevoditelji poznaju ---------- */
const CMP = /^([ \t]*)([A-Za-z_]\w*)\s*=\s*\{\s*(.+?)\s+for\s+(.+?)\s+in\s+(.+)\}[ \t]*$/;
function colPy(s, b) {
  const L = s.split('\n'), M = mask(s, 'py').split('\n'), o = [];
  L.forEach((x, i) => {
    const h = CMP.exec(M[i]); if (!h || /\bfor\b/.test(h[5])) { o.push(x); return; }
    const z = x.indexOf('{'), e = x.lastIndexOf('}'), bd = x.slice(z + 1, e), mb = M[i].slice(z + 1, e), f = mb.search(/\bfor\b/), hd = bd.slice(0, f).trim(), rest = bd.slice(f); let d = 0, c = -1, mh = mb.slice(0, f); for (let k = 0; k < mh.length; k++) { if ('([{'.includes(mh[k])) d++; else if (')]}'.includes(mh[k])) d--; else if (mh[k] === ':' && !d && c < 0) c = k; }
    const mr = M[i].slice(z + 1, e).slice(f), q = mr.search(/\bif\b/), lo = (q < 0 ? rest : rest.slice(0, q)).trim(), w = h[1], n = h[2]; if (q >= 0 && /\bif\b/.test(mr.slice(q + 2))) { o.push(x); return; }
    o.push(w + n + (c < 0 ? ' = set()' : ' = {}'), w + lo + ':'); let u = w + '    '; if (q >= 0) { o.push(u + rest.slice(q).trim() + ':'); u += '    '; }
    o.push(u + (c < 0 ? n + '.add(' + hd + ')' : n + '[' + bd.slice(0, c).trim() + '] = ' + bd.slice(c + 1, f).trim()));
  });
  s = o.join('\n');
  // len(t) za n-torku zadanu popisom vrijednosti
  const m = mask(s, 'py'); for (const x of m.matchAll(/^([A-Za-z_]\w*)\s*=\s*\(/gm)) { const k = x.index + x[0].length - 1, e = close(m, k), n = args(s, m, k + 1, e).length; if (e < 0 || n < 3 || m.slice(e + 1).split('\n')[0].trim() || [...m.matchAll(new RegExp('^[ \\t]*' + x[1] + '\\s*=(?!=)|\\bfor\\b[^\\n]*\\b' + x[1] + '\\b[^\\n]*\\bin\\b', 'gm'))].length !== 1) continue; s = swap(s, 'py', 'len\\s*\\(\\s*' + x[1] + '\\s*\\)', String(n)); }
  // print(len(a), a.pop()): vrijednosti redom, svaka u svojem ispisu
  if (/\.\s*(?:pop|popleft)\s*\(/.test(m)) s = s.split('\n').map(x => { const mx = mask(x, 'py'), h = /^([ \t]*)print\s*\(/.exec(mx); if (!h) return x; const e = close(mx, h[0].length - 1); if (e < 0 || mx.slice(e + 1).trim()) return x; const A = args(x, mx, h[0].length, e), k = A.findIndex(y => /\.\s*(?:pop|popleft)\s*\(/.test(mask(y, 'py'))); if (k < 1 && !(k === 0 && A.length > 1) || A.some(y => /^\w+\s*=(?!=)|^\*/.test(y)) || A.every((y, i) => i === k || /^(?:["'].*["']|\d+)$/.test(y))) return x; return A.map((y, i) => h[1] + 'print(' + y + (i < A.length - 1 ? ', end=" ")' : ')')).join('\n'); }).join('\n');
  return s;
}
function colJs(s) {
  let m = mask(s, 'js');
  // console.log(a.length, a.pop()): vrijednosti redom
  if (/\.\s*(?:pop|shift)\s*\(/.test(m)) s = s.split('\n').map(x => { const mx = mask(x, 'js'), h = /^([ \t]*)console\s*\.\s*log\s*\(/.exec(mx); if (!h) return x; const e = close(mx, h[0].length - 1); if (e < 0 || !/^\s*;?\s*$/.test(mx.slice(e + 1))) return x; const A = args(x, mx, h[0].length, e); if (A.length < 2 || !A.some(y => /\.\s*(?:pop|shift)\s*\(/.test(mask(y, 'js')))) return x; return A.map((y, i) => h[1] + (i < A.length - 1 ? 'process.stdout.write(' + P(y) + ' + " ");' : 'console.log(' + y + ');')).join('\n'); }).join('\n');
  // m.forEach((v, k) => …) nad mapom → petlja
  for (let g = 0; g < 50; g++) {
    m = mask(s, 'js'); const x = /(^|\n)([ \t]*)(\w+)\s*\.\s*forEach\s*\(\s*(?:\(\s*(\w+)\s*(?:,\s*(\w+)\s*)?\)|(\w+))\s*=>\s*/.exec(m); if (!x || !new RegExp('\\b' + x[3] + '\\s*=\\s*new\\s+Map\\b').test(m)) break;
    const o = m.indexOf('(', m.indexOf('forEach', x.index)), e = close(m, o), b = x.index + x[0].length; if (e < 0) break; const t = s.slice(b, e).trim(), v = x[4] || x[6], z = /^\s*;/.exec(m.slice(e + 1)), B = /^\{/.test(t); if (B && /\breturn\b/.test(m.slice(b, e))) break;
    s = s.slice(0, x.index) + x[1] + x[2] + 'for (const ' + (x[5] ? '[' + x[5] + ', ' + v + '] of ' + x[3] : v + ' of ' + x[3] + '.values()') + ') ' + (B ? t : '{\n' + x[2] + '    ' + t + ';\n' + x[2] + '}') + s.slice(e + 1 + (z ? z[0].length : 0));
  }
  // objekt kao rječnik: for (k in d), Object.keys(d), "a" in d, delete d.a
  m = mask(s, 'js');
  for (const x of [...m.matchAll(/(?:^|\n)([ \t]*)(let|const|var)\s+(\w+)\s*=\s*\{/g)]) {
    const n = x[3]; if (!new RegExp('\\bin\\s+' + n + '\\b|\\bObject\\s*\\.\\s*(?:keys|values|entries)\\s*\\(\\s*' + n + '\\s*\\)|\\bdelete\\s+' + n + '\\b|\\b' + n + '\\s*\\[').test(m)) continue;
    const mk = mask(s, 'js'), D = new RegExp('(^|\\n)([ \\t]*)' + x[2] + '\\s+' + n + '\\s*=\\s*\\{').exec(mk); if (!D) continue; const k = D.index + D[0].length - 1, e = close(mk, k); if (e < 0) continue; const A = args(s, mk, k + 1, e), KV = A.map(y => /^(?:(\w+)|("[^"]*"|'[^']*'))\s*:\s*([\s\S]+)$/.exec(y)); if (KV.some(y => !y || /^\{|=>|^function\b/.test(y[3]))) continue; const semi = /^\s*;/.exec(mk.slice(e + 1));
    const q = y => y[2] || (/^\d+$/.test(y[1]) ? y[1] : '"' + y[1] + '"'); s = s.slice(0, D.index) + D[1] + D[2] + x[2] + ' ' + n + ' = {};' + KV.map(y => '\n' + D[2] + n + '[' + q(y) + '] = ' + y[3] + ';').join('') + s.slice(e + 1 + (semi ? semi[0].length : 0));
    let mm2 = mask(s, 'js'), o = '', p = 0; for (const y of mm2.matchAll(new RegExp('(?<![\\w.])' + n + '\\s*\\.\\s*(?!hasOwnProperty\\b)([A-Za-z_]\\w*)(?!\\s*\\()', 'g'))) { o += s.slice(p, y.index) + n + '["' + y[1] + '"]'; p = y.index + y[0].length; } s = o + s.slice(p);
    s = s.replace(new RegExp('\\b' + n + '\\s*\\.\\s*hasOwnProperty\\s*\\(([^()]*)\\)', 'g'), '($1 in ' + n + ')'); m = mask(s, 'js');
  }
  return s;
}

// C#: LinkedList bez čvorova kao lista
function linked(s0) {
  // l.AddRange(new List<T> { a, b }); → l.Add(a); l.Add(b);
  const s = s0.replace(/^([ \t]*)(\w+)\.AddRange\(\s*new\s+(?:List\s*<[^<>]*>\s*(?:\(\s*\))?|\w*\s*\[\s*\])\s*\{([^{}\n]*)\}\s*\);/gm, (x, w, n, t) => args(t, mask(t, 'cs'), 0, t.length).map(y => w + n + '.Add(' + y + ');').join('\n'));
  const m = mask(s, 'cs'), N = new Set([...m.matchAll(/\bLinkedList\s*<[^;=(){}]*>\s+(\w+)/g)].map(x => x[1])); if (!N.size || /\bLinkedListNode\b|\.\s*(?:Next|Previous|AddBefore|AddAfter|Find|FindLast)\b/.test(m)) return s;
  let o = swap(s, 'cs', 'LinkedList(?=\\s*<)', 'List'); for (const n of N) { const R = '(?<![\\w.])' + n + '\\s*\\.\\s*', r = (x, y) => { o = o.replace(new RegExp(R + x, 'g'), y); }; r('AddLast\\s*\\(', n + '.Add('); r('AddFirst\\s*\\(', n + '.Insert(0, '); r('RemoveFirst\\s*\\(\\s*\\)', n + '.RemoveAt(0)'); r('RemoveLast\\s*\\(\\s*\\)', n + '.RemoveAt(' + n + '.Count - 1)'); r('First(?:\\.Value\\b|\\(\\))', n + '[0]'); r('Last(?:\\.Value\\b|\\(\\))', n + '[' + n + '.Count - 1]'); }
  return o;
}

// C++: for (auto p : m["a"]) → map<…> p_mapa = m["a"]; for (auto p : p_mapa)
function inner(s) {
  const L = s.split('\n'), M = mask(s, 'cpp').split('\n'), all = M.join('\n'); let last = '{';
  const o = L.map((x, i) => {
    const h = /^([ \t]*)for\s*\(([^;:()]*?[\w\]])\s*:\s*((\w+)\s*\[[^\[\]]*\])\s*\)/.exec(M[i]), ok = /[;{}]\s*$/.test(last); if (M[i].trim()) last = M[i]; if (!h || !ok || /&/.test(h[2])) return x;
    const d = new RegExp('\\bmap\\s*<\\s*[\\w ]+,\\s*((?:map|set)\\s*<[^<>]*>)\\s*>\\s*&?\\s*' + h[4] + '\\b').exec(all); if (!d) return x; let n = (/(\w+)\s*$/.exec(h[2]) || [, 'p'])[1] + '_' + d[1].slice(0, 3); while (new RegExp('\\b' + n + '\\b').test(all)) n += '1';
    const at = M[i].indexOf(h[3], h[1].length); return h[1] + d[1] + ' ' + n + ' = ' + x.slice(at, at + h[3].length) + ';\n' + x.slice(0, at) + n + x.slice(at + h[3].length);
  });
  return o.join('\n');
}

/* ---------- što je u prijevodu ostalo strano ---------- */
const CT = 'is(?:alpha|digit|alnum|upper|lower|space|xdigit|punct)|to(?:upper|lower)';
function left(o, b, src) {
  const m = mask(o, b), own = n => new RegExp('\\b(?:def|function|funkcija|int|void|bool|boolean|char|string|String|double)\\s+' + n + '\\s*\\(').test(m);
  const t = (re, k = 1) => [...m.matchAll(new RegExp(re, 'g'))].some(x => !own(x[k] || x[0]));
  if (b !== 'java' && t('(?<![\\w.])(Integer|Double|Long|Character|Boolean)\\s*\\.')) return true;
  if (b !== 'cs' && t('(?<![\\w.])(Convert)\\s*\\.')) return true;
  if (/^(?:c|cpp|py|pseudo)$/.test(b) && t('(?<![\\w.])(Math|Number|String|Object)\\s*\\.')) return true;
  if (!/^(?:c|cpp)$/.test(b) && t('(?<![\\w.])(' + CT + ')\\s*\\(')) return true;
  if (b === 'c' && t('(?<![\\w.])(' + CT + ')\\s*\\(') && !/ctype\.h/.test(o)) return true;
  if (b === 'cpp' && /(?<!\w)(?:is\w+|to(?:upper|lower))\s*\(\s*"/.test(o)) return true;
  if (/^(?:c|cpp|py|pseudo)$/.test(b) && /\.\s*(?:isEmpty|concat|equalsIgnoreCase|lastIndexOf|LastIndexOf|toString|ToString|charAt|toUpperCase|at\s*\(\s*-)\b/.test(m)) return true;
  if (/^(?:c|cpp|java|cs|pseudo)$/.test(b) && /\{\s*"[^"\n]*"\s*:/.test(m)) return true;
  if (b === 'c' && /=\s*new\b/.test(m) || /\bLinkedList\s*\(/.test(m)) return true;
  if (b !== 'cpp' && /\.\s*rfind\s*\(/.test(m) && b !== 'py') return true;
  if (b === 'js' && /(?<![\w.])String\s*\.\s*(?!fromCharCode|raw)\w/.test(m)) return true;
  if (/\(int\)\s*'|\bord\b/.test(src) && /(?:\(int\)|int\s*\(|cijeli\s*\(|Number\s*\(|trunc\s*\()\s*["'](?![\d"'])/.test(o) && !/^(?:cpp|java|cs)$/.test(b)) return true;
  if (/^(?:java|cs|js)$/.test(b) && /\.\s*(?:LastIndexOf|equalsIgnoreCase|isEmpty|concat)\s*\(/.test(m) && !(b === 'java' || b === 'cs' && !/equalsIg|isEmpty|concat/.test(m) || b === 'js' && !/LastIn|equalsIg|isEmpty/.test(m))) return true;
  if (/(?:for\s*\(\s*int\s+\w+\s*:\s*(\w+)\s*\))/.test(m) && new RegExp('\\b\\w+(?:\\s+|\\[\\]\\[\\]\\s+)' + /for\s*\(\s*int\s+\w+\s*:\s*(\w+)\s*\)/.exec(m)[1] + '\\s*\\[[^\\]]*\\]\\s*\\[|\\[\\]\\[\\]\\s+' + /for\s*\(\s*int\s+\w+\s*:\s*(\w+)\s*\)/.exec(m)[1] + '\\b').test(m)) return true;
  return false;
}
// C nema for (x : polje): lista lista u kojoj se prolazi po recima
const rows = s => { const m = mask(s, 'py'), h = /^[ \t]*for\s+(\w+)\s+in\s+(\w+)\s*:/m; for (const x of m.matchAll(new RegExp(h.source, 'gm'))) if (new RegExp('^[ \\t]*' + x[2] + '\\s*=\\s*\\[\\s*\\[', 'm').test(m) && new RegExp('\\bprint\\s*\\(\\s*' + x[1] + '\\s*\\)').test(m)) return true; return false; };

// (int)'A' ostaje pretvorba znaka, a ne teksta; <ctype.h> uz isdigit, toupper …
function post(o, a, b) {
  if (b === 'c' && /(?<!\w)(?:is(?:alpha|digit|alnum|upper|lower|space|xdigit|punct)|to(?:upper|lower))\s*\(/.test(mask(o, 'c')) && !/ctype\.h/.test(o)) { const L = o.split('\n'); let k = 0; L.forEach((x, i) => { if (/^\s*#\s*include\b/.test(x)) k = i + 1; }); L.splice(k, 0, '#include <ctype.h>'); o = L.join('\n'); }
  if (b === 'py' && !/\bdef kopija\b/.test(o)) o = o.replace(/\.kopija\(\)/g, '.copy()');
  if (/^(?:java|cs)$/.test(b)) o = o.replace(/\b(\w+)\.[kK]opija\(\)/g, (x, v) => { const d = new RegExp('\\b((?:TreeMap|HashMap|TreeSet|HashSet|SortedDictionary|Dictionary|SortedSet)<[^;=()]*>) ' + v + '\\b').exec(o); return d ? 'new ' + (b === 'java' ? d[1].replace(/<.*/, '<>') : d[1]) + '(' + v + ')' : x; });
  if (b === 'c') o = o.replace(/(?<!\w)(is(?:alpha|digit|alnum|upper|lower|space|xdigit|punct)|to(?:upper|lower))\("([^"\\])"\)/g, "$1('$2')");
  const Z = `(?:"([^"\\\\\\d])"|'([^'\\\\\\d])')`, sw = (re, f) => { o = o.replace(new RegExp(re + Z + '\\s*\\)', 'g'), (m, x, y) => f(x || y)); };
  if (/^(?:cpp|c|java|cs)$/.test(b)) o = o.replace(/\(int\)\s*"([^"\\\d])"/g, "(int) '$1'");
  if (b === 'c') sw('\\batoi\\(\\s*', z => "(int) '" + z + "'"); if (b === 'cpp') sw('\\bstoi\\(\\s*', z => "(int) '" + z + "'"); if (b === 'java') sw('\\bInteger\\.parseInt\\(\\s*', z => "(int) '" + z + "'"); if (b === 'cs') sw('(?:\\bint\\.Parse|\\bConvert\\.ToInt32)\\(\\s*', z => "(int) '" + z + "'");
  if (b === 'js') sw('\\b(?:parseInt|Number|Math\\.trunc)\\(\\s*', z => '"' + z + '".charCodeAt(0)'); if (b === 'py') sw('\\bint\\(\\s*', z => 'ord("' + z + '")'); if (b === 'pseudo') sw('(?<![\\p{L}])cijeli\\(\\s*'.replace('\\p{L}', 'a-z'), z => "kod_znaka('" + z + "')");
  return o;
}
const ICH = { cpp: /\(int\)\s*'/, c: /\(int\)\s*'/, java: /\(int\)\s*'/, cs: /\(int\)\s*'|ToInt32\s*\(\s*'/ };
const tr = function (c0, F, G, ...r) {
  const a = L0(F), b = L0(G), src = String(c0); if (a === b) return f0(c0, F, G, ...r);
  const old = MEM.get(b + '\u0001' + a + '\u0001' + nrm(src)); if (old !== undefined) return old;
  let c = src, U = new Set(); try { c = calls(c, a, b); [c, U] = consts(c, a); if (a === 'py') c = colPy(c, b); else if (a === 'js') c = colJs(c); } catch { c = src; U = new Set(); }
  const force = s => { const l0 = self.__zbFrcL, d0 = self.__zbFrcD; self.__zbFrcL = true; self.__zbFrcD = a === 'c' || a === 'cpp'; try { return f0(s, F, G, ...r); } finally { self.__zbFrcL = l0; self.__zbFrcD = d0; } };
  const go = (s, alt) => { let o, er = null; try { o = a === 'py' && rows(s) ? force(s) : f0(s, F, G, ...r); } catch (x) { er = x; } if (typeof o === 'string' && !left(o, b, src)) return o; if ((a === 'cs' || a === 'cpp') && !alt) { const q = a === 'cs' ? linked(s) : inner(s); if (q !== s) try { const r = go(q, true); if (!left(r, b, src)) return r; } catch { /* vrijedi prva greška */ } } if (er && !/ne prevodi|nepoznato ime/.test(er.message)) throw er; try { const q = force(s); if (typeof q === 'string' && (er || !left(q, b, src))) return q; } catch (x) { if (!er && a === 'py' && /\{\s*"[^"\n]*"\s*:/.test(mask(o, b))) er = x; /* inače vrijedi prvi prijevod */ } if (!er && a === 'py' && b !== 'py' && /^(?:c|cpp|java|cs|pseudo)$/.test(b) && /\{\s*"[^"\n]*"\s*:/.test(mask(o, b))) er = new Error('rječnik unutar liste se ne prevodi: koristi klasu ili rječnik rječnika'); if (er) throw er; return o; };
  let out; if (c === src) out = go(src); else try { out = go(c); } catch (x) { out = f0(c0, F, G, ...r); U = new Set(); }
  if (typeof out !== 'string') return out; const o1 = unconst(ICH[a] && (ICH[a].test(src) || b === 'c' || /opija\(\)/.test(out)) ? post(out, a, b) : out, b, U); if (c === src && o1 === out) return out;
  if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(o1), src); return o1;
};
T.translate = Object.assign(tr, f0);
})();
