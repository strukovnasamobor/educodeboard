// EduCodeBoard: klase u Javi, C#-u, JavaScriptu i Pythonu.
// C++ klasa svodi se na strukturu i funkcije (klase.js), prevede postojećim prevoditeljem i ovdje vraća u pravu klasu.
(function () {
'use strict';
const KL = self.ZKlase, VK = self.ZVek; if (!KL || !VK) return;
const NM = { java: 'Javu', cs: 'C#', js: 'JavaScript', py: 'Python' }, OO = /^(java|cs|js|py)$/, esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), W = '[\\p{L}\\p{N}_]', ID = '(?<!' + W + ')', IE = '(?!' + W + ')', lineOf = (c, i) => c.slice(0, i).split('\n').length;
const RX = (s, f) => new RegExp(s, f || 'gu');
const L0 = l => (l === 'ps' ? 'pseudo' : l);
class JErr extends Error { }
/* ---------- nazivi ---------- */
const RES = { java: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static super switch synchronized this throw throws transient try void volatile while', cs: 'abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void while', js: 'break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof let new return super switch this throw try typeof var void while with yield constructor', py: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self' };
const RS = Object.fromEntries(Object.entries(RES).map(([k, v]) => [k, new Set(v.split(' '))]));
const OPM = { plus: 'plus', minus: 'minus', mul: 'puta', div: 'podijeljeno', mod: 'ostatak', eq: 'jednako', ne: 'razlicito', lt: 'manje', gt: 'vece', le: 'manjeJednako', ge: 'veceJednako', assign: 'pridruzi', index: 'element', call: 'pozovi', out: 'ispisi', in: 'ucitaj', not: 'ne' };
const OPS = { '+': 'plus', '-': 'minus', '*': 'puta', '/': 'podijeljeno', '%': 'ostatak', '==': 'jednako', '!=': 'razlicito', '<': 'manje', '>': 'vece', '<=': 'manjeJednako', '>=': 'veceJednako', '=': 'pridruzi', '+=': 'plusJednako', '-=': 'minusJednako', '*=': 'putaJednako', '/=': 'podijeljenoJednako', '%=': 'ostatakJednako', '[]': 'element', '()': 'pozovi', '!': 'ne', '++': 'uvecaj', '--': 'umanji', '<<': 'ispisi', '>>': 'ucitaj', '&&': 'i', '||': 'ili' };
const PYO = { '+': '__add__', '-': '__sub__', '*': '__mul__', '/': '__truediv__', '%': '__mod__', '==': '__eq__', '!=': '__ne__', '<': '__lt__', '>': '__gt__', '<=': '__le__', '>=': '__ge__' };
/* ---------- tekst ---------- */
// kraj zagrade koja počinje na i (preskače navodnike)
const close = (s, i) => { const o = s[i], z = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0, q = null; for (; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === '`') { q = c; continue; } if (c === o) d++; else if (c === z && !--d) return i; } return -1; };
const split = s => { const R = []; let d = 0, q = null, p = 0, ang = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === '`') q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === '<' && /^<[\w.]+(?:\[\])*(?:, ?[\w.]+)*>/.test(s.slice(i))) ang++; else if (c === '>' && ang) ang--; else if (c === ',' && !d && !ang) { R.push(s.slice(p, i).trim()); p = i + 1; } } if (s.slice(p).trim()) R.push(s.slice(p).trim()); return R; };
const simple = s => { let d = 0, q = null; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === '`') { q = c; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (!d && /[^\p{L}\p{N}_.#$]/u.test(c)) return false; } return !/^(new|await)\b/.test(s); };
const par = s => (simple(s) ? s : '(' + s + ')');

/* ---------- C++ prije prijevoda: destruktori ---------- */
// destruktor koji samo oslobađa memoriju nepotreban je (memoriju čisti sam jezik); s ispisom se ne može prevesti
function noDtor(code, b) {
  let P; try { P = KL.parse(code, 'cpp'); } catch (e) { return code; } const E = []; const m = VK.mask(code);
  for (const c of P.C.values()) { const d = c.dtor; if (!d) continue; const bd = d.bo === undefined ? '' : m.slice(d.bo + 1, d.bz - 1), own = x => { const rest = x.replace(/\bdelete\s*(?:\[\s*\])?\s*[^;]*;/g, ';'); return rest; };
    const cnt = [...P.C.values()].flatMap(k => k.SF || []).find(f => RX(ID + esc(f.n) + '\\s*(?:\\+\\+|--|[-+*/]?=(?!=))|(?:\\+\\+|--)\\s*' + ID + esc(f.n) + IE, 'u').test(bd));
    if (/\b(?:cout|printf|puts|putchar)\b/.test(own(bd)) || cnt) throw new JErr('redak ' + lineOf(code, d.a) + ': destruktor klase ' + c.n + (cnt ? ' mijenja statički atribut ' + cnt.n : ' ispisuje tekst') + ', a ' + NM[b].replace(/u$/, 'a').replace('Javaa', 'Java').replace('Pythoa', 'Python') + ' nema destruktor koji se poziva na kraju bloka, pa bi ispis bio drukčiji');
    E.push([d.a, d.e]); if (d.out) E.push([d.out.a, d.out.e]); }
  // vector<Klasa> v(3): broj poziva konstruktora ovisi o jeziku
  for (const c of P.C.values()) { const V = RX('\\bvector\\s*<\\s*' + esc(c.n) + '\\s*>\\s*(?:[\\p{L}_][\\p{L}\\p{N}_]*\\s*)\\(\\s*(?!\\)|const\\b|vector\\b)|\\bvector\\s*<\\s*' + esc(c.n) + '[\\s\\S]*\\.\\s*(?:resize|assign)\\s*\\(', 'u').exec(m); if (!V || RX('^(?:' + [...P.C.keys(), 'int', 'double', 'string', 'float', 'char', 'bool'].map(esc).join('|') + ')\\s*[&*]?\\s*[\\p{L}_]', 'u').test(m.slice(V.index + V[0].length))) continue; const f = c.cts.find(x => x.bo !== undefined && (/\b(?:cout|printf|puts|putchar)\b/.test(m.slice(x.bo, x.bz)) || (c.SF || []).some(k => RX(ID + esc(k.n) + '\\s*(?:\\+\\+|--|[-+*/]?=(?!=))|(?:\\+\\+|--)\\s*' + ID + esc(k.n) + IE, 'u').test(m.slice(x.bo, x.bz))))); if (f) throw new JErr('redak ' + lineOf(code, V.index) + ': vektor stvara više objekata klase ' + c.n + ' odjednom, a njezin konstruktor ispisuje tekst ili mijenja statički atribut, pa bi rezultat bio drukčiji: dodaj objekte jedan po jedan'); }
  // vector kopira objekte u drugim trenucima nego C++, pa se ispis iz konstruktora kopije ne može ponoviti
  if (/\bvector\s*</.test(m)) for (const c of P.C.values()) if (RX('\\bvector\\s*<\\s*' + esc(c.n) + '\\s*>').test(m)) for (const f of [...c.cts.filter(x => x.P.length === 1 && RX(ID + esc(c.n) + '\\s*&').test(x.P[0].ty)), ...c.M.filter(x => x.op === '=')]) if (f.bo !== undefined && /\b(?:cout|printf|puts|putchar)\b/.test(m.slice(f.bo, f.bz))) throw new JErr('redak ' + lineOf(code, f.a) + ': ' + (f.ct ? 'konstruktor kopije' : 'operator =') + ' klase ' + c.n + ' ispisuje tekst, a vektor u jeziku ' + NM[b].replace(/u$/, 'a') + ' ne kopira objekte kao u C++-u, pa bi ispis bio drukčiji');
  for (const [a, e] of E.sort((x, y) => y[0] - x[0])) { let z = e; const q = code.slice(z).match(/^\s*;/); if (q) z += q[0].length; code = code.slice(0, a) + code.slice(a, z).replace(/[^\n]/g, '') + code.slice(z); }
  // dodjela s delete[] ostaje: brisanje polja u ovim jezicima nema učinka
  return code;
}

/* ---------- klase iz izlaza ---------- */
// metoda koja vraća referencu na broj ili tekst (int &operator[]): čitanje i zapisivanje postaju dvije metode
function refs(o) {
  let c = o.code; const S = [];
  for (const k of o.M) for (const m of k.M) { if (m.ct || m.dt) continue; const x = RX('^(const )?((?:int|double|float|char|bool|string|long long|unsigned|size_t)) \\* ?' + esc(m.f) + '\\(([^\\n]*)\\)\\s*\\{', 'mu').exec(c); if (!x) continue; const o0 = x.index + x[0].length - 1, z0 = close(c, o0); if (z0 < 0) continue; const bd = c.slice(o0 + 1, z0).replace(/^\s*\n/, '').replace(/^ +(?=\S[^\n]*$)/, '    ').replace(/\s+$/, ''); if (!/return &[^;]+;/.test(bd) || /return (?!&)/.test(bd)) continue;
    const g = m.f + '_postavi', w = x[2] + ' ' + m.f + '(' + x[3] + ')\n{\n' + bd.replace(/return &/g, 'return ') + '\n}\n'; S.push([k, m, x[1] ? null : g]);
    c = c.slice(0, x.index) + w + (x[1] ? '' : '\nvoid ' + g + '(' + x[3] + ', ' + x[2] + ' _v)\n{\n' + bd.replace(/return &([^;]+);/g, (z, e, i, s) => e + ' = _v;' + (s.slice(i).trim() === z.trim() ? '' : ' return;')).replace(/_v; return;/g, '_v;\n    return;') + '\n}\n') + c.slice(z0 + 1).replace(/^\n/, ''); }
  for (const [k, m, g] of S) { if (g) { const set = RX('(^|[;{}\\n])([ \\t]*)(\\()?\\*' + esc(m.f) + '\\('), st = []; let y;
    for (let n = 0; n < 2000 && (y = set.exec(c)); n++) { const o0 = y.index + y[0].length - 1, z = close(c, o0); let e = z + 1; if (y[3]) { if (c[e] !== ')') { set.lastIndex = e; continue; } e++; } const r = /^\s*(=|[-+*\/%]=|\+\+|--)(?!=)\s*/.exec(c.slice(e)); if (!r) { set.lastIndex = e; continue; } const A = c.slice(o0 + 1, z), z2 = c.indexOf(';', e), v = c.slice(e + r[0].length, z2).trim(), cur = m.f + '(' + A + ')'; const s = g + '(' + A + ', ' + (r[1] === '=' ? v : r[1] === '++' ? cur + ' + 1' : r[1] === '--' ? cur + ' - 1' : cur + ' ' + r[1][0] + ' ' + (/^[\p{L}\p{N}_.]+$/u.test(v) ? v : '(' + v + ')')) + ')'; const a = y.index + y[1].length + y[2].length; c = c.slice(0, a) + s + c.slice(z2); set.lastIndex = a + g.length; } void st; }
    for (let n = 0; n < 2000; n++) { const y2 = RX('(\\()?\\*(?=' + esc(m.f) + '\\()', 'u').exec(c); if (!y2) break; const p = y2.index + y2[0].length, z = close(c, p + m.f.length); if (y2[1] && c[z + 1] === ')' && !RX('[\\p{L}\\p{N}_]$', 'u').test(c.slice(0, y2.index))) c = c.slice(0, y2.index) + c.slice(p, z + 1) + c.slice(z + 2); else c = c.slice(0, y2.index + (y2[1] ? 1 : 0)) + c.slice(p); }
    if (RX('(?:>>\\s*|&)' + esc(m.f) + '\\(').test(c)) throw new JErr('upis u ' + (m.on || m.n) + ' preko reference ne prevodi se: učitaj vrijednost u varijablu pa je spremi');
    if (g) k.M.push({ ...m, n: m.n + '_postavi', on: null, f: g, np: m.np + 1, setOf: m }); }
  // ista metoda s const i bez njega (int &operator[](int i) i int operator[](int i) const): u ovim jezicima dovoljna je jedna
  const FT = f => { const x = RX('^[^\\n(;=]*?' + ID + esc(f) + '\\(([^\\n]*)\\)\\s*\\{', 'mu').exec(c); if (!x) return null; const i = x.index + x[0].length - 1, z = close(c, i); return z < 0 ? null : { a: x.index, e: z + 1, P: x[1].replace(/\bconst /g, ''), b: c.slice(i, z).replace(/return &/g, 'return ').replace(/(zb[A-Z])\d+/g, '$1').replace(/\s+/g, ' ') }; };
  for (const k of o.M) for (const m of [...k.M]) { if (m.ct || m.dt || m.setOf || !/_const$/.test(m.f)) continue; const d = k.M.find(x => x !== m && !x.setOf && !x.ct && !x.dt && x.f === m.f.slice(0, -6)); if (!d) continue; const A = FT(m.f), B = FT(d.f); if (!A || !B || A.P !== B.P || A.b !== B.b) continue; let e = A.e; while (c[e] === '\n') e++; c = c.slice(0, A.a) + c.slice(e); c = c.replace(RX(ID + esc(m.f) + '(?=\\()'), d.f); k.M.splice(k.M.indexOf(m), 1); }
  o.code = c;
}
const FRC = '// pristup za prijateljske funkcije';
function raise(out, b, o) {
  const IOE = b === 'java' && /\) throws IOException \{/.test(out); if (IOE) out = out.replace(/\) throws IOException \{/g, ') {');
  { const K = [...new Set([...out.matchAll(/(?<![\p{L}\p{N}_])_const_([\p{L}\p{N}_]+)/gu)].map(x => x[1]))]; if (K.length) out = out.replace(/^([ \t]*\u0002K)(.*)$/gm, (w, p, j) => { const q = JSON.parse(j); q.F.forEach(f => { for (const k of K) if (typeof f.d === 'string') f.d = f.d.replace(RX('(?<![\\p{L}\\p{N}_.])' + esc(k) + IE), '_const_' + k); }); return p + JSON.stringify(q); }); }
  if (RX(ID + '_friend_', 'u').test(VK.mask(o.src || ''))) throw new JErr('naziv koji počinje s _friend_ rezerviran je za prijevod prijateljskih funkcija; preimenuj ga'); const TO = b, JV = b === 'java', CS = b === 'cs', JS = b === 'js', PY = b === 'py', T4 = JV || CS, I = '    ', END = PY ? '' : ';', SELF = PY ? 'self' : 'this', MAIN = JV ? 'Main' : 'Program';
  const PC = o.C.values ? [...o.C.values()] : o.C, C = new Map(), src = o.src;
  const K = [...out.matchAll(/^[ \t]*\u0002K(.*)$/gm)].map(m => JSON.parse(m[1]));
  for (const c of o.M) { const k = K.find(x => x.n === c.n); if (!k) continue; C.set(c.n, { n: c.n, M: c, k, P: PC.find(x => x.n === c.n) || {}, base: c.base && c.base.n, fn: new Map(), st: [], cp: k.cp }); }
  for (const c of C.values()) { c.more = (c.M.base && c.M.base.more || []).filter(x => C.has(x)); c.ifs = []; }
  const anc = n => { const R = [], go = c => { if (!c || R.includes(c)) return; R.push(c); [c.base, ...c.more, ...c.ifs].forEach(x => go(C.get(x))); }; go(C.get(n)); return R; }, desc = n => [...C.values()].filter(c => c.n !== n && anc(c.n).some(x => x.n === n));
  /* funkcije */
  const FN = new Map(); // ime → { c, m, kind }
  for (const c of C.values()) {
    for (const m of c.M.M) FN.set(m.f, { c, m, kind: m.ct ? 'ct' : m.dt ? 'dt' : m.st ? 'st' : 'm' });
    for (const m of c.M.M.filter(m => m.ct)) { const x = m.cp ? '_copy' : m.f.slice(('_' + c.n + '_constructor').length); FN.set('_' + c.n + '_create' + x, { c, m, kind: 'new' }); FN.set('_' + c.n + '_new' + x, { c, m, kind: 'new' }); }
    if (!c.M.M.some(m => m.ct)) { FN.set('_' + c.n + '_create', { c, kind: 'new' }); FN.set('_' + c.n + '_new', { c, kind: 'new' }); }
    FN.set('_' + c.n + '_delete', { c, kind: 'del' });
  }
  // operatori izvan klase i prijateljske funkcije operatora
  for (const x of out.matchAll(RX(ID + '_(' + W + '+)_operator_(' + W + '+)(?=\\()'))) if (!FN.has(x[0])) { const c = [...C.keys()].sort((p, q) => q.length - p.length).find(n => x[0].startsWith('_' + n + '_operator_')); if (c) FN.set(x[0], { c: C.get(c), m: { f: x[0], n: 'operator_' + x[0].slice(('_' + c + '_operator_').length), acc: 'public', free: true }, kind: 'm' }); }
  const fnRe = n => (T4 ? RX('^    static (?:final )?([^\\n(=]*?) ?' + esc(n) + '\\(([^\\n]*)\\)' + (JV ? ' ' : '\\n    ') + '\\{\\n', 'mu') : JS ? RX('^function ' + esc(n) + '\\(([^\\n]*)\\) \\{\\n', 'mu') : RX('^def ' + esc(n) + '\\(([^\\n]*)\\):\\n', 'mu'));
  const cutFn = n => { const x = fnRe(n).exec(out); if (!x) return null; let e; const s = x.index + x[0].length; if (PY) { const z = /\n(?=[^\s])/.exec(out.slice(s)); e = z ? s + z.index : out.replace(/\s+$/, '').length; } else { const z = out.indexOf('\n' + (T4 ? I : '') + '}', s - 1); e = z; } const body = out.slice(s, Math.max(s, e)); let a = x.index, com = []; for (;;) { const p = out.lastIndexOf('\n', a - 2) + 1, l = out.slice(p, a - 1); if (a > 0 && /^\s*(?:\/\/|#(?!include))/.test(l)) { com.unshift(l.trim()); a = p; } else break; } let z = PY ? e : e + (T4 ? 6 : 2); while (out[z] === '\n') z++; out = out.slice(0, a) + out.slice(z); return { n, com, ret: T4 ? x[1].trim() : '', ps: split(T4 ? x[2] : x[1]), body: body.replace(/\s+$/, '').split('\n').map(l => (T4 ? l : l.trim() ? I + l : l)).filter((l, i, L) => L.length > 1 || l.trim()) }; };
  for (const [n, q] of FN) { const f = cutFn(n); if (!f) continue; if (q.kind === 'new' || q.kind === 'del' || q.kind === 'dt') continue; q.fn = f; q.c.fn.set(n, q); }
  for (const c of C.values()) for (const h of c.M.H || []) while (cutFn(h));
  /* prijateljske funkcije ostaju izvan klase: privatnim članovima pristupaju preko članova _friend_ime (Python: _Klasa__ime) */
  // prijateljska klasa: cijela klasa d smije do privatnih članova klase c
  const frK = (c, d) => c !== d && (c.P.frc || []).includes(d.n);
  function bridge() {
    const T = out.split('\n'), hd = T4 ? RX('^    (?:private |public )?static [^\\n(=;]*?(' + W + '+)\\(([^\\n]*)\\)(?: \\{)?$', 'u') : JS ? RX('^function (' + W + '+)\\(([^\\n]*)\\) \\{$', 'u') : RX('^def (' + W + '+)\\(([^\\n]*)\\):$', 'u'), at = [], H = new Map(); let cur = null;
    T.forEach((l, i) => { if (/^[ \t]*\u0002K/.test(l)) { at.push(undefined); return; } const m = hd.exec(l); if (m && !/^(?:main|Main)$/.test(m[1])) { cur = m[1]; H.set(cur, { i, np: split(m[2]).length }); } else if (T4 ? /^ {0,4}\S/.test(l) && !/^    [{}]$/.test(l) : /^\S/.test(l) && !/^\}/.test(l)) cur = null; at.push(cur || null); if (T4 ? /^    \}$/.test(l) : JS && /^\}/.test(l)) cur = null; });
    // metode prijateljskih klasa pretražuju se kao i prijateljske funkcije
    const T0 = T.length, FQ = []; for (const d of C.values()) if ([...C.values()].some(c => frK(c, d))) for (const q of d.fn.values()) { FQ.push({ q, a: T.length, n: q.fn.body.length }); q.fn.body.forEach(l => { T.push(l); at.push(q.m.f); }); }
    const clsAt = i => (i < T0 ? null : (FQ.find(x => i >= x.a && i < x.a + x.n) || { q: {} }).q.c), alien = (c, i) => { const d = clsAt(i); return !!d && !frK(c, d); };
    const FD = [...C.values()].flatMap(c => c.M.F.filter(f => f.acc !== 'public' && !/^_(?:public|private|protected)_/.test(f.n)).map(f => ({ c, f }))), KN = m => [...C.values()].filter(c => c.M.F.some(f => f.m === m));
    const body0 = new Map(), txt = n => { if (!body0.has(n)) { const x = RX('^[^\\n;=]*?' + ID + esc(n || 'main') + '\\([^\\n;]*\\)\\s*\\{[\\s\\S]*?^\\}', 'mu').exec(o.code); body0.set(n, x ? x[0] : ''); } return body0.get(n); };
    // klasa objekta ispred atributa
    const owner = (pre, m, fn, q) => { const L = KN(m); if (L.length === 1) return L[0]; const x = RX('(' + W + '+)((?:\\[[^\\]\\n]*\\])*)$', 'u').exec(pre); if (!x) return null; const u = /^_(?:public|private|protected)_(.*)$/.exec(x[1]); if (u && C.has(u[1]) && BS0.has(x[1])) return C.get(u[1]); if (x[1] === '_this' && q) return q.c; if (/[.)\]>]$/.test(pre.slice(0, x.index)) || u) return null; const y = RX(ID + '(' + [...C.keys()].sort((a, b) => b.length - a.length).map(esc).join('|') + ')\\s*>?[\\s*&]*(?:_ref_)?' + esc(x[1].replace(/^_ref_/, '')) + IE, 'u').exec(txt(fn)); return y ? C.get(y[1]) : null; };
    const BS0 = new Set([...C.values()].flatMap(c => c.M.F.filter(f => /^_(?:public|private|protected)_/.test(f.n)).map(f => f.m)));
    const op = new Set(), br = new Map(), fr = new Map(), cls = new Map(), reS = f => (f.st ? RX(ID + '(?:_const_)?' + esc(f.m) + IE) : RX('\\.' + esc(f.m) + IE)), key = (c, f) => c.n + '.' + f.m, add = (n, c) => (fr.get(n) || fr.set(n, new Set()).get(n)).add(c.n);
    // pristup iz drugih klasa
    for (const { c, f } of FD) for (const d of C.values()) if (d !== c && !frK(c, d) && !(f.acc === 'protected' && anc(d.n).includes(c))) for (const q of d.fn.values()) { const t = q.fn.body.join('\n'); for (const x of t.matchAll(reS(f))) { const w = f.st ? c : owner(t.slice(0, x.index), f.m, q.m.f, q); if (!w && !d.M.F.some(g => g.m === f.m) || w === c) op.add(key(c, f)); } }
    const bad = l => /^\s*global /.test(l), lines = [];
    // dodjela u Javi: gdje počinje objekt i je li cijela naredba
    const back = (l, p) => { let i = p; for (;;) { const c = l[i - 1]; if (c === ']' || c === ')') { let d = 0, j = i - 1; for (; j >= 0; j--) { if (/[\])]/.test(l[j])) d++; else if (/[\[(]/.test(l[j]) && !--d) break; } if (j < 0) return i; i = j; if (l[j] === '(' && !RX('[\\p{L}\\p{N}_]$', 'u').test(l.slice(0, j))) return i; continue; } if (c && RX('[\\p{L}\\p{N}_.]$', 'u').test(c)) { i--; continue; } return i; } };
    const setter = (l, a, z) => { const h = l.slice(0, a), t = l.slice(z); if (/\b(?:ref|out)\s+$|&\s*$/.test(h) && !/&&\s*$/.test(h)) return { bad: 1 }; const pr = /(\+\+|--)\s*$/.exec(h), x = pr ? null : /^\s*(\+\+|--|(?:<<|>>|[-+*\/%&|^])?=(?!=))\s*/.exec(t); if (!pr && !x) return null; const p = pr ? h.slice(0, pr.index) : h, st = (/(?:^|[;{}]|\belse|\))\s*$/.test(p) || /\bfor \($/.test(p)) && !/\((?:int|double|char|long|float|short|byte)\)\s*$/.test(p); let e = z + (x ? x[0].length : 0), v = ''; if (x && !/^(?:\+\+|--)$/.test(x[1])) { let d = 0, s = null, i = e; for (; i < l.length; i++) { const c = l[i]; if (s) { if (c === '\\') i++; else if (c === s) s = null; continue; } if (c === '"' || c === "'") s = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d--) break; } else if (!d && (c === ';' || c === ',')) break; } v = l.slice(e, i); e = i; } return { o: pr ? pr[1] : x[1], v, a: pr ? pr.index : a, e, st: st && /^\s*[;)]/.test(l.slice(e)) }; };
    const uses = []; T.forEach((l, i) => { const fn = at[i]; if (fn === undefined || bad(l)) return; for (const { c, f } of FD) if (!alien(c, i)) for (const x of l.matchAll(reS(f))) { if (f.st && (!fn || BS0.has(x[0]))) continue; const z = x.index + x[0].length, w = f.st ? c : owner(l.slice(0, x.index), f.m, fn); if (w && w !== c) continue; const s = PY ? null : setter(l, f.st ? x.index : back(l, x.index), z); uses.push({ c, f, i, fn, w, s }); } });
    for (const u of uses) { const k = key(u.c, u.f), pc = !u.w || !u.fn || PY && u.f.acc !== 'private' || u.s && (u.s.bad || JV && !u.s.st) || !PY && anc(u.c.n).concat(desc(u.c.n)).some(d => d !== u.c && d.M.F.some(f => f.n === u.f.n)); if (u.fn && u.w) add(u.fn, u.c); if (pc) op.add(k); else { const q = br.get(k) || { w: false }; if (u.s) q.w = true; br.set(k, q); } }
    // isti atribut u više klasa ima jedan naziv: ili su svi otvoreni ili nijedan
    if (!T4) for (const k of [...op]) { const m = k.slice(k.indexOf('.') + 1); for (const j of [...br.keys()]) if (j.slice(j.indexOf('.') + 1) === m) op.add(j); }
    for (const k of op) br.delete(k);
    // privatne metode koje poziva prijateljska funkcija
    for (const c of C.values()) for (const q of c.fn.values()) { const m = q.m; if (m.acc === 'public' || m.ct || m.dt || m.free || m.on || m.setOf || PY && m.acc !== 'private') continue; const re = RX(ID + esc(m.f) + '\\('); let n = 0, no = false; T.forEach((l, i) => { if (at[i] === undefined || alien(c, i) || !re.test(l)) return; if (at[i]) { n++; add(at[i], c); } else no = true; re.lastIndex = 0; }); if (n && !no && ![...C.values()].some(d => d !== c && !frK(c, d) && [...d.fn.values()].some(y => re.test(y.fn.body.join('\n'))))) m.br = true; }
    // zapisi friend u klasi
    for (const c of C.values()) for (const g of c.P.fr || []) if (!g.op) for (const [n, h] of H) { const n0 = n.replace(/^_(?:string|float|struct)_/, ''); if ((n0 === g.n || n0.startsWith(g.n + '_') && ![...H.keys()].includes(g.n)) && h.np === g.P.length) add(n, c); }
    void lines; void cls;
    const dbl = v => [...v.matchAll(RX(ID + W + '+', 'gu'))].some(x => /^\d+\.\d/.test(v.slice(x.index)) || RX('(?<![\\p{L}\\p{N}_])(?:double|float)\\s[\\s*&]*(?:_ref_)?' + esc(x[0].replace(/^_ref_/, '')) + IE, 'u').test(o.code)) || /\d\.\d|\bMath\.(?!floor|abs|max|min)|\(double\)/.test(v);
    const apply = () => {
      const get = (c, x) => (PY ? '_' + c.n.replace(/^_+/, '') + x.t : '_friend_' + x.f.n + (JV ? '()' : ''));
      const plain = l => { for (const x of F.values()) { const re = x.st ? RX(ID + '(?:_const_)?' + esc(x.f.m) + IE) : RX('\\.' + esc(x.f.m) + IE); l = l.replace(re, x.st ? x.c.n + '.' + x.t : '.' + x.t); } return l; };
      T.forEach((l, i) => { const fn = at[i]; if (!fn) return; const l0 = l; let cmp = false;
        for (let g = 0; g < 500; g++) { let B = null; for (const x of F.values()) if (x.br && !alien(x.c, i)) for (const y of l.matchAll(reS(x.f))) { if (!x.st && owner(l.slice(0, y.index), x.f.m, fn) !== x.c) continue; if (!B || y.index > B.y.index) B = { x, y }; } if (!B) break; const { x, y } = B, z = y.index + y[0].length, a = x.st ? y.index : back(l, y.index), E = x.st ? x.c.n : l.slice(a, y.index), n = get(x.c, x);
          const s = JV && setter(l, a, z); if (!s) { l = l.slice(0, y.index) + (x.st ? E : '') + '.' + n + l.slice(z); continue; }
          let v = s.v; if (s.o !== '=') { cmp = true; const o1 = s.o.replace(/=$/, '').slice(0, s.o.length === 2 && /^(?:\+\+|--)$/.test(s.o) ? 1 : 9), one = /^(?:\+\+|--)$/.test(s.o), ty = x.st ? (RX('^    static (?:final )?([^\\n=;]*?) ' + esc(x.f.m) + IE, 'mu').exec(out) || [])[1] : x.kf.ty; v = E + '.' + n + ' ' + o1 + ' ' + (one ? '1' : RX('^[\\p{L}\\p{N}_.]+$|^"[^"]*"$', 'u').test(v) || simple(v) ? v : '(' + v + ')'); if (/^(?:char|short|byte)$/.test(ty) || ty === 'float' && !one || /^(?:int|long)$/.test(ty) && !one && dbl(s.v)) v = '(' + ty + ') (' + v + ')'; }
          l = l.slice(0, s.a) + E + '.' + n.slice(0, -1) + v + ')' + l.slice(s.e); }
        if (l !== l0) { const m = /^\s*(.*);$/.exec(l0); if (cmp && m && !/;|\/\/|^for /.test(m[1])) l += '  // ' + plain(m[1]); T[i] = l; } });
      for (const [n, S] of fr) { const h = H.get(n); if (!h) continue; const sp = T4 ? I : ''; T[h.i] = sp + (PY ? '# friend ' + [...S].join(', ') : '/* friend ' + [...S].join(', ') + ' */') + '\n' + T[h.i]; }
      for (const x of FQ) x.q.fn.body = T.slice(x.a, x.a + x.n).join('\n').split('\n'); T.length = T0;
      out = T.join('\n'); };
    return { op, br, apply };
  }
  /* polja: naziv u ciljnom jeziku */
  const all0 = () => out + [...C.values()].map(c => [...c.fn.values()].map(q => q.fn.body.join('\n')).join('\n')).join('\n');
  const cpH = new Set(); for (const c of C.values()) if (c.cp && RX('\\.kopija\\(\\)').test(all0())) anc(c.n).forEach(x => { x.cp = true; cpH.add(x.n); }); else c.cp = false;
  for (const c of C.values()) if (c.M.M.some(m => m.cp)) c.ucp = true;
  const asn = /\.pridruzi\(/.test(all0()); const F = new Map(), BS = new Set();
  const out0 = out.replace(/^[ \t]*\u0002K.*$/gm, ''), FR = bridge();
  for (const c of C.values()) for (const f of c.M.F) { const kf = c.k.F.find(x => x.n === f.m); if (/^_(?:public|private|protected)_/.test(f.n)) { BS.add(f.m); continue; }
    let n = f.n; while (RS[b].has(n) || PY && /^(?:print|input|range|str|int|float|len|list)$/.test(n) && f.st) n += '_'; const br = FR.br.get(c.n + '.' + f.m), op = !br && FR.op.has(c.n + '.' + f.m); let acc = f.acc;
    if (JS) n = acc === 'public' ? n : acc === 'private' && !op && !cpH.has(c.n) ? '#' + n : '_' + n; if (PY) n = acc === 'public' ? n : acc === 'private' && !op ? '__' + n : '_' + n;
    if (JS && /^_/.test(n)) while ([...F.values()].some(x => x.t === n && x.c !== c && (anc(c.n).includes(x.c) || anc(x.c.n).includes(c)))) n = '_' + c.n + n;
    F.set(c.n + '.' + f.m, { c, f, kf, t: n, acc, op, br, st: f.st }); }
  FR.apply();
  const byM = new Map(); for (const x of F.values()) if (!byM.has(x.f.m) || true) byM.set(x.f.m, [...(byM.get(x.f.m) || []), x]);
  // ista oznaka u više klasa: JavaScript i Python mogu dobiti različite nazive, pa se svode na isti
  for (const [, L] of byM) if (L.length > 1 && new Set(L.map(x => x.t)).size > 1) { const t = L.map(x => x.t).find(t => !/^#|^__/.test(t)); for (const x of L) x.t = t; }
  /* nazivi metoda */
  const ovl = new Map(); for (const c of C.values()) for (const m of c.M.M) if (!m.ct && !m.dt) { const k = c.n + '.' + (m.on || m.n); ovl.set(k, (ovl.get(k) || 0) + 1); }
  const pm = (c, m) => { const L = [...(c.P.cts || []), ...(c.P.M || [])]; if (m.ct) return L.filter(x => x.ct)[c.M.M.filter(x => x.ct).indexOf(m)] || {}; const same = c.M.M.filter(x => (x.on || x.n) === (m.on || m.n) && !x.ct && !x.dt), S = (c.P.M || []).filter(x => (x.op ? 'operator' + x.op : x.n).replace(/\s+/g, '') === (m.on || m.n).replace(/\s+/g, '')); return S[same.indexOf(m)] || S[0] || {}; };
  const ON = new Map(Object.entries(self.ZOop.OPN)), opOf = m => (m.on ? (/^operator(?![\p{L}\p{N}_])/u.test(m.on) ? m.on.replace(/^operator\s*/, '') : '') : m.free ? ((x => { const k = [...ON].filter(([, v]) => x === v || x.startsWith(v + '_')).sort((p, q) => q[1].length - p[1].length)[0]; return k ? k[0] : x.startsWith('out') ? '<<' : x.startsWith('in') ? '>>' : ''; })(m.n.replace(/^operator_/, ''))) : '');
  // tipovi parametara iz svedenog programa
  const sig = f => { const x = RX('^[^\\n(;=]*?' + ID + esc(f) + '\\(([^\\n)]*)\\)\\s*\\{', 'mu').exec(o.code); return x ? split(x[1]).map(p => p.replace(RX('(' + W + '+)$', 'u'), '').trim()) : []; };
  // više osnovnih klasa: Python ih ima, a u Javi, C#-u i JavaScriptu druga može biti samo sučelje (bez atributa i tijela metoda)
  if (!PY && [...C.values()].some(c => c.more.length)) {
    const why = x => { const f = x.M.F.find(f => !f.st); if (f) return 'atribut ' + f.n; const ct = x.M.M.find(m => m.ct && !m.imp); if (ct) return 'konstruktor'; const m = x.M.M.find(m => !m.ct && !m.dt && !pm(x, m).pv); if (m) return 'tijelo metode ' + (m.on || m.n); const d = x.P.dtor; if (d && d.bo !== undefined && o.src && o.src.slice(d.bo + 1, d.bz - 1).trim()) return 'destruktor'; for (const b of [x.base, ...x.more].filter(Boolean)) { const w = why(C.get(b)); if (w) return w; } return ''; }, itf = x => { if (x.itf) return; x.itf = true; [x.base, ...x.more].filter(Boolean).forEach(b => itf(C.get(b))); };
    for (const c of C.values()) for (const b of c.more) { const w = why(C.get(b)); if (w) throw new JErr('klasa ' + c.n + ' nasljeđuje ' + [c.base, ...c.more].join(' i ') + ', a ' + { java: 'Java', cs: 'C#', js: 'JavaScript' }[TO] + ' nema višestruko nasljeđivanje. Klasa ' + b + ' ne može biti ni sučelje jer ima ' + w); if (T4) itf(C.get(b)); }
    if (T4) for (const c of C.values()) { c.ifs = [c.base, ...c.more].filter(b => b && C.get(b).itf); if (c.base && C.get(c.base).itf) { c.base = undefined; c.M.base = null; } c.more = []; }
  }
  const virt = (c, m) => { const p = pm(c, m); return !!(p.vt || p.ov || p.vir); };
  const mName = q => { const { c, m } = q; if (q.name) return q.name; const op = opOf(m); let n; if (m.setOf) { const g = FN.get(m.setOf.f); n = /^operator/.test(m.setOf.on || '') ? 'postavi' : 'postavi_' + mName(g); q.setx = g; } else if (op) { const un = (q.fn ? q.fn.ps.length : m.np + 1) === 1; if (m.free && q.fn && !RX(ID + esc(c.n) + IE).test(sig(m.f)[0] || '')) q.rev = true; n = op === '-' && un ? 'suprotno' : OPS[op] || 'operator'; const cnt = [...c.fn.values()].filter(x => opOf(x.m) === op && x !== q && (x.fn.ps.length === 1) === un).length; if (/^(?:\+\+|--)$/.test(op) && !un) n += 'Poslije'; if (cnt && !T4) n += '_' + m.f.split('_').pop(); q.op = op; q.un = un; } else { n = m.on || m.n; if (!T4 && ovl.get(c.n + '.' + n) > 1) n = m.f.slice(c.n.length + 2).replace(/^static_/, ''); if (!CS && !virt(c, m) && !m.st && anc(c.n).slice(1).some(a => a.M.M.some(x => (x.on || x.n) === (m.on || m.n)))) n += c.n; while (RS[b].has(n)) n += '_'; const tos = n === 'toString' && !m.st && m.acc === 'public' && q.fn && q.fn.ps.length === 1; if (CS && tos) n = 'ToString'; if (JV && /^(?:getClass|notify|notifyAll|wait|toString|finalize)$/.test(n) && !tos) n += '_'; }
    if (!op && m.acc === 'private' && !seenCall(c, m)) n = JS ? '#' + n : PY ? '__' + n : n; if (!op && m.acc === 'protected' && !T4) n = '_' + n; return (q.name = n); };
  const vani = (d, q) => !q || frK(d.c, q.c);
  const brN = (d, q) => (!d.m.br || !vani(d, q) ? mName(d) : PY ? '_' + d.c.n.replace(/^_+/, '') + mName(d) : '_friend_' + mName(d).replace(/^#/, ''));
  const seenCall = (c, m) => !m.br && RX(ID + esc(m.f) + '\\(').test(out) || [...C.values()].some(d => d !== c && !(m.br && frK(c, d)) && [...d.fn.values()].some(q => RX(ID + esc(m.f) + '\\(').test(q.fn.body.join('\n'))));
  for (const c of C.values()) c.cts = c.M.M.filter(m => m.ct && FN.get(m.f).fn);
  // JavaScript i Python imaju samo jedan konstruktor: više njih postaju metode konstruktor_…
  for (const c of C.values()) c.multi = !T4 && (c.cts.length > 1);
  if (!T4) { for (let g = 0; g < C.size; g++) for (const c of C.values()) if (c.multi) for (const x of [...anc(c.n), ...desc(c.n)]) if (x.cts.length && x !== c && (c.multi)) x.multi = true; }
  const ctN = q => 'konstruktor' + (q.m.cp ? '_kopije' : '') + (q.m.cp ? '' : q.m.f).slice(('_' + q.c.n + '_constructor').length);
  for (const q of FN.values()) if (q.fn && q.kind !== 'ct') mName(q);
  const NEW = (q, a) => (PY ? '' : 'new ') + q.c.n + (q.c.multi && q.m ? '().' + ctN(q) + '(' : '(') + a.join(', ') + ')';
  /* izrazi */
  const callRe = [...FN.keys()].sort((x, y) => y.length - x.length).map(esc).join('|');
  const upR = BS.size ? RX('\\.(?:' + [...BS].map(esc).join('|') + ')' + IE) : null, upd = s => (upR ? s.replace(upR, '') : s);
  const names = q => new Set((q ? [...q.fn.ps.map(p => p.match(RX('(' + W + '+)$', 'u'))[1]), ...[...q.fn.body.join('\n').matchAll(RX('(?<![.\\p{L}\\p{N}_])' + '(?:' + W + '|[\\]>])[\\]>]* +(' + W + '+) *(?==[^=]|;|:)'))].map(x => x[1])] : []));
  // tijelo klase zajedno s metodama definiranim izvan nje (string B::opis() { … })
  const BOD = new Map(), bodyOf = c => { let s = BOD.get(c.n); if (s === undefined) { s = src.slice(c.P.a, c.P.end); for (const x of src.matchAll(RX(ID + esc(c.n) + '\\s*::\\s*[~\\p{L}_][^;{}]*\\{'))) { let i = x.index + x[0].length, d = 1; for (; i < src.length && d; i++) d += src[i] === '{' ? 1 : src[i] === '}' ? -1 : 0; s += '\n' + src.slice(x.index + x[0].length, i); } BOD.set(c.n, s); } return s; };
  function rw(t, q, self) {
    const c = q && q.c, me = self || (q && !q.stat ? (q.kind === 'st' ? null : '_this') : null);
    if (callRe) { const re = RX(ID + '(' + callRe + ')\\('); for (let g = 0; g < 5000; g++) {
      const L = [...t.matchAll(re)]; if (!L.length) break; const x = L[L.length - 1], z = close(t, x.index + x[0].length - 1); if (z < 0) throw new JErr('izraz se ne može prevesti'); let a = split(t.slice(x.index + x[0].length, z)), r; const d = FN.get(x[1]), K1 = d.kind;
      const put = s => { t = t.slice(0, x.index) + s + t.slice(z + 1); };
      if (K1 === 'new') { put(NEW(d, a)); continue; }
      if (K1 === 'st') { const n = brN(d, q); put((T4 && c === d.c ? '' : d.c.n + '.') + n + '(' + a.join(', ') + ')'); continue; }
      if (K1 === 'del' || K1 === 'dt') { const ls = t.lastIndexOf('\n', x.index) + 1; let le = t.indexOf('\n', z); if (le < 0) le = t.length; t = t.slice(0, ls) + t.slice(le + 1); continue; }
      const o0 = a.shift() || '', base = upR && upR.test(o0); if (upR) upR.lastIndex = 0; const ob = upd(o0);
      if (K1 === 'ct') {
        const semi = t[z + 1] === ';' ? 1 : 0;
        if (ob === '_this' && c) { if (d.c !== c) { t = t.slice(0, x.index) + (PY ? (c.more.length ? d.c.n : 'super()') + '.' + (d.c.multi ? ctN(d) : '__init__') + '(' + (c.more.length ? 'self' + (a.length ? ', ' : '') : '') : d.c.multi ? 'super.' + ctN(d) + '(' : CS ? '\u0004base(' : 'super(') + a.join(', ') + ')' + t.slice(z + 1); continue; } put((PY ? 'self.' + ctN(d) : JS ? 'this.' + ctN(d) : CS ? '\u0004this' : 'this') + '(' + a.join(', ') + ')'); continue; }
        // Tocka t = new Tocka(); konstruktor(t, …) → Tocka t = new Tocka(…)
        const pv = t.slice(0, x.index), dr = RX('(^|\\n)([^\\n]*(?<![\\p{L}\\p{N}_.])' + esc(o0) + ' = )' + (PY ? 'None' : 'null') + END + '\\n[ \\t]*$', 'u').exec(pv);
        if (dr) { t = pv.slice(0, dr.index) + dr[1] + dr[2] + NEW(d, a) + t.slice(z + 1); continue; } void semi;
        put(ob + ' = ' + NEW(d, a)); continue;
      }
      const n = mName(d), op = d.op; let rc = ob;
      if (d.rev) { const w = s => (simple(s) ? s : '(' + s + ')'); if (CS || PY) { const s = w(ob) + ' ' + op + ' ' + w(a[0]); put(/(?:=|\breturn|\()\s*$/.test(t.slice(0, x.index)) && /^\s*(?:;|\n|\)|$)/.test(t.slice(z + 1)) ? s : '(' + s + ')'); } else put(d.c.n + '.' + n + '(' + [ob, ...a].join(', ') + ')'); continue; }
      if (c && q.kind === 'ct' && ob === '_this' && virt(d.c, d.m) && desc(c.n).some(y => y.M.M.some(m => !m.ct && !m.dt && (m.on || m.n) === (d.m.on || d.m.n)))) throw new JErr('konstruktor klase ' + c.n + ' poziva virtualnu metodu ' + (d.m.on || d.m.n) + ': u C++-u se pokreće verzija klase ' + c.n + ', a u ' + NM[b].replace(/u$/, 'i').replace('C#', 'C#-u').replace('JavaScript', 'JavaScriptu').replace('Python', 'Pythonu') + ' verzija izvedene klase');
      if (op && (CS || PY)) { const A = [ob, ...a], w = s => (simple(s) || /^"/.test(s) ? s : '(' + s + ')'); if (d.un && op === '-') { put('(-' + w(ob) + ')'); continue; } if (d.un && op === '!' && CS) { put('(!' + w(ob) + ')'); continue; } if (A.length === 2 && PYO[op]) { const l = t.slice(0, x.index), rr = t.slice(z + 1), bare = /(?:=|\breturn|\()\s*$/.test(l) && /^\s*(?:;|\n|\)|$)/.test(rr); const s = w(ob) + ' ' + op + ' ' + w(a[0]); put(bare ? s : '(' + s + ')'); continue; } if (op === '[]') { put(par(ob) + '[' + a.join(', ') + ']'); continue; } if (op === '()' && PY) { put(par(ob) + '(' + a.join(', ') + ')'); continue; } }
      if (d.setx && opOf(d.m.setOf) === '[]' && (CS || PY) && !(c && c === d.c && ob === '_this' && false)) { put(par(ob) + '[' + a.slice(0, -1).join(', ') + '] = ' + a[a.length - 1]); continue; }
      // d.Osnovna::ispis(): poziv točno te verzije
      if (base && ob !== '_this' && !op && desc(d.c.n).some(y => y.M.M.some(m => (m.on || m.n) === (d.m.on || d.m.n))) && RX('(?:\\.|->)\\s*' + esc(d.c.n) + '\\s*::\\s*' + esc(d.m.on || d.m.n) + '\\s*\\(', 'u').test(src)) { if (T4) throw new JErr('poziv ' + d.c.n + '::' + (d.m.on || d.m.n) + ' nad objektom izvedene klase ne prevodi se u ' + NM[b] + ': izvan klase uvijek se poziva nadjačana metoda'); put(PY ? d.c.n + '.' + n + '(' + [ob, ...a].join(', ') + ')' : d.c.n + '.prototype.' + n + '.call(' + [ob, ...a].join(', ') + ')'); continue; }
      const inh = c && ob === '_this' && d.c !== c && anc(c.n).includes(d.c);
      if (inh && base && RX(ID + '(?:' + anc(c.n).slice(1).map(a => esc(a.n)).join('|') + ')\\s*::\\s*' + (op ? 'operator' : esc(d.m.n)) + '', 'u').test(bodyOf(c)) && [c, ...desc(c.n), ...anc(c.n)].some(y => y !== d.c && y.M.M.some(m => (m.on || m.n) === (d.m.on || d.m.n)))) rc = PY ? 'super()' : CS ? 'base' : 'super';
      else if (ob === '_this' && T4) rc = ''; put((rc === 'super()' && c.more.length ? (a.unshift('self'), d.c.n + '.') : rc ? par(rc) + '.' : '') + (d.m.br && vani(d, q) ? brN(d, q) : n) + '(' + a.join(', ') + ')');
    } }
    // sliceanje: X._public_Lik.kopija()
    if (upR) t = t.replace(RX('((?:' + W + '|\\.|\\[[^\\]\\n]*\\])+)\\.(?:' + [...BS].map(esc).join('|') + ')\\.kopija\\(\\)'), (w, e) => { const y = w.slice(e.length + 1).split('.')[0].replace(/^_(?:public|private|protected)_/, ''); if (!T4) throw new JErr('dodjela izvedenog objekta varijabli tipa ' + y + ' (kopira se samo dio klase ' + y + ') ne prevodi se u ' + NM[b]); return 'new ' + y + '(' + e + ')'; });
    t = upd(t);
    const nm = new Set([...names(q)].flatMap(n => [n, String(n).replace(/^_ref_/, "")])), stF = x => { const pre = T4 && c === x.c && !nm.has(x.t) ? '' : x.c.n + '.'; return pre + x.t; };
    for (const x of F.values()) if (x.st) t = t.replace(RX(ID + '(?:_const_)?' + esc(x.f.m) + IE), () => stF(x));
    t = t.replace(/(?<![\p{L}\p{N}_])_this\.(_(?:public|private|protected)_[\p{L}\p{N}_]+)/gu, (w, m) => { const L = byM.get(m); if (!L) return w; const x = L.find(x => c && anc(c.n).includes(x.c)) || L[0]; return T4 ? (nm.has(x.t) ? 'this.' : '') + x.t : SELF + '.' + x.t; });
    if (T4) t = t.replace(RX('(?<![\\p{L}\\p{N}_])_this\\.(' + W + '+)'), (w, m) => (nm.has(m) ? w : m));
    t = t.replace(/\.(_(?:public|private|protected)_[\p{L}\p{N}_]+)/gu, (w, m) => { const L = byM.get(m); if (!L) return w; return '.' + (L.find(x => x.c === c) || L[0]).t; });
    for (const [m, L] of byM) if (/^_public_/.test(m) === false && false) void L;
    void me; return t.replace(RX(ID + '_ref_(?=' + W + ')'), '').replace(RX(ID + '_this' + IE), SELF);
  }
  /* sastavljanje klase */
  const text = [];
  for (const c of C.values()) {
    const L = [], abs = [...c.fn.values()].some(q => pm(c, q.m).pv) || anc(c.n).some(a => a !== c && [...a.fn.values()].some(q => pm(a, q.m).pv && !anc(c.n).slice(0, anc(c.n).indexOf(a)).some(y => [...y.fn.values()].some(z => (z.m.on || z.m.n) === (q.m.on || q.m.n))))) && false;
    const FL = c.k.F.filter(f => !BS.has(f.n)).map(f => F.get(c.n + '.' + f.n) || (() => { const x = { c, f: { m: f.n, n: f.n, acc: 'public' }, kf: f, t: f.n, acc: 'public' }; return x; })()), SF = [...F.values()].filter(x => x.c === c && x.st);
    const always = x => c.cts.length && c.cts.every(m => { const bd = FN.get(m.f).fn.body; return bd.some(l => RX('^' + I + I + '_this\\.' + esc(x.f.m) + ' = ', 'u').test(l) && !l.slice(l.indexOf('=')).includes('_this.' + x.f.m)) || bd.some(l => RX('^' + I + I + '_' + W + '+_constructor' + W + '*\\(_this\\.' + esc(x.f.m) + '[,)]', 'u').test(l)) || bd.some(l => RX('^' + I + I + '_' + esc(c.n) + '_constructor' + W + '*\\(_this[,)]', 'u').test(l)); });
    const A = x => (JV ? { public: 'public ', private: x.op ? '' : 'private ', protected: 'protected ' }[x.acc] : CS ? { public: 'public ', private: x.op ? 'internal ' : 'private ', protected: x.op ? 'protected internal ' : 'protected ' }[x.acc] : '');
    const cmt = x => { const N = []; if (x.op && x.acc === 'private' || JS && x.acc === 'private' && x.t[0] !== '#' ) N.push('private'); else if (JS && x.acc === 'protected' && !x.st) N.push('protected'); else if (PY && x.acc === 'private' && !/^__/.test(x.t)) N.push('private'); if (x.kf && x.kf.tr) N.push(x.kf.tr.trim()); return N.length ? '  ' + (PY ? '# ' : '// ') + N.join('; ') : ''; };
    const pvd = c.pvd = [];
    // statički atributi
    for (const x of SF) { const re = T4 ? RX('^    ((?:static|const|readonly|final) (?:final |readonly )?[^\\n=;]*?) ' + esc(x.f.m) + '( = [^\\n]*)?;\\n?', 'mu') : JS ? RX('^(?:let|const|var) ' + esc(x.f.m) + '( = [^\\n]*)?;\\n?', 'mu') : RX('^(?:_const_)?' + esc(x.f.m) + '( = [^\\n]*)\\n?', 'mu'), y = re.exec(out); if (!y) continue; out = out.slice(0, y.index) + out.slice(y.index + y[0].length); const v = rw(y[T4 ? 2 : 1] || '', { c, kind: 'st', fn: { ps: [], body: [] } });
      if (PY && RX(ID + esc(c.n) + '\\(').test(v)) { pvd.push(c.n + '.' + x.t.replace(/^__/, '_' + c.n + '__') + v); continue; } x.sty = y[1]; L.push(I + (T4 ? A(x) + y[1] + ' ' : JS ? 'static ' : '') + x.t + v + END + cmt(x)); }
    for (const x of FL) { const d = rw(x.kf.d, { c, kind: 'm', fn: { ps: [], body: [] } }), al = always(x); x.al = al; if (T4) L.push(I + A(x) + x.kf.ty + ' ' + x.t + (x.kf.nd && !al ? ' = ' + d : '') + ';' + cmt(x)); else if (JS) L.push(I + x.t + (al ? '' : ' = ' + d) + ';' + cmt(x)); }
    const gap = () => { if (L.length) L.push(''); };
    const psT = (q, k) => q.fn.ps.slice(k).map(p => p.replace(/^final /, '').replace(RX(ID + '_ref_(?=' + W + ')'), '')).join(', ');
    const body = q => rw(q.fn.body.join('\n'), q).split('\n').filter((l, i, X) => X.length > 1 || l.trim());
    const emit = (hd, B, pre) => { gap(); if (pre) L.push(...pre); if (PY) L.push(I + 'def ' + hd + ':', ...(B.some(l => l.trim()) ? B : [I + I + 'pass'])); else if (CS) L.push(I + hd, I + '{', ...B, I + '}'); else L.push(I + hd + ' {', ...B, I + '}'); };
    const pinit = () => FL.filter(x => !x.al).map(x => I + I + 'self.' + x.t + ' = ' + rw(x.kf.d, { c, kind: 'm', fn: { ps: [], body: [] } }) + cmt(x));
    // nadjačana metoda u C#-u i Javi mora biti jednako vidljiva kao u osnovnoj klasi
    const accF = q => { const n = q.m.on || q.m.n; if (q.m.st || q.m.ct || !q.m.vt && !anc(c.n).slice(1).some(a => a.M.M.some(m => (m.vt || m.pv || q.m.ov || m.acc !== 'private' && q.m.acc !== 'public') && !m.st && !m.ct && (m.on || m.n) === n))) return q.m.acc; const A = [...anc(c.n), ...desc(c.n)].flatMap(k => k.M.M.filter(m => !m.st && (m.on || m.n) === n).map(m => m.acc)); return A.includes('public') ? 'public' : A.includes('protected') ? 'protected' : q.m.acc; };
    const accM = (q, p) => (T4 ? (JV ? { public: 'public ', private: seenCall(c, q.m) ? '' : 'private ', protected: 'protected ' }[accF(q)] : { public: 'public ', private: seenCall(c, q.m) ? 'internal ' : 'private ', protected: 'protected ' }[accF(q)]) : '');
    const supI = (c, B) => (c.more.length ? [c.base, ...c.more].map(b => B.find(l => l.startsWith(I + I + b + '.__init__(self')) || (anc(b).some(x => x.cts.length || x.M.F.some(f => !f.st)) ? I + I + b + '.__init__(self)' : null)).filter(Boolean) : [I + I + 'super().__init__()']);
    /* konstruktori */
    if (!T4 && (c.multi || !c.cts.length)) { const bs = c.base && C.has(c.base); if (JS) { /* početne vrijednosti stoje uz atribute */ } else if (FL.length || bs) emit('__init__(self)', [...(bs ? supI(c, []) : []), ...pinit()]); }
    for (const m of c.cts) { const q = FN.get(m.f); let B = body(q), hd; const com = q.fn.com.map(l => I + l);
      if (T4) { const bi = B.findIndex(l => l.includes('\u0004')); let bs = ''; if (bi >= 0) { bs = ' : ' + B[bi].trim().replace('\u0004', '').replace(/;$/, ''); B.splice(bi, 1); if (/^ : base\(\)$/.test(bs)) bs = ''; } B = B.filter(l => !/^\s*super\(\);$/.test(l)); const vn = q.m.acc === 'private' && (re => re.test(out) || [...C.values()].some(d => d !== c && [...d.fn.values()].some(y => re.test(y.fn.body.join('\n')))))(RX(ID + '_' + esc(c.n) + '_(?:new|create)', 'u')); hd = (vn ? (CS ? 'internal ' : '') : accM(q)) + c.n + '(' + psT(q, 1) + ')' + bs; }
      else if (c.multi) { B.push(I + I + 'return ' + SELF + END); hd = ctN(q) + '(' + [...(PY ? ['self'] : []), ...(psT(q, 1) ? [psT(q, 1)] : [])].join(', ') + ')'; }
      else { hd = (PY ? '__init__' : 'constructor') + '(' + [...(PY ? ['self'] : []), ...(psT(q, 1) ? [psT(q, 1)] : [])].join(', ') + ')'; if (JS && c.base && C.has(c.base) && !B.some(l => /^\s*super\(/.test(l))) B.unshift(I + I + 'super();'); if (PY && c.more.length) { const S = supI(c, B); B = [...S, ...pinit(), ...B.filter(l => !S.includes(l))]; for (const x of FL) if (x.al && cmt(x)) { const i = B.findIndex(l => l.startsWith(I + I + 'self.' + x.t + ' = ')); if (i >= 0) B[i] += cmt(x); } } else if (PY) { const s = B.findIndex(l => /^\s*super\(\)\.__init__/.test(l)); if (s < 0 && c.base && C.has(c.base)) B.unshift(I + I + 'super().__init__()'); B.splice(s < 0 && !(c.base && C.has(c.base)) ? 0 : 1 + Math.max(0, s), 0, ...pinit()); for (const x of FL) if (x.al && cmt(x)) { const i = B.findIndex(l => l.startsWith(I + I + 'self.' + x.t + ' = ')); if (i >= 0) B[i] += cmt(x); } } }
      emit(hd, B, com); }
    /* metode */
    const cs2 = new Set();
    for (const q of [...c.fn.values()].filter(q => q.kind !== 'ct')) { const p = pm(c, q.m), n = mName(q), com = q.fn.com.map(l => I + l); let ps = psT(q, q.kind === 'st' ? 0 : 1), B; const impI = !q.m.free && anc(c.n).slice(1).some(a => a.itf && a.M.M.some(m => !m.ct && !m.dt && (m.on || m.n) === (q.m.on || q.m.n))); if (impI && T4) q.m.acc = 'public'; const over = !q.m.free && anc(c.n).slice(1).some(a => !(CS && a.itf) && a.M.M.some(m => !m.ct && !m.dt && (m.on || m.n) === (q.m.on || q.m.n) && virt(a, m)));
      if (q.rev) { const N1 = q.fn.ps.map(p => p.replace(/^final /, '').replace(RX(ID + '_ref_(?=' + W + ')'), '')), op = q.op; if (CS) { emit('public static ' + q.fn.ret + ' operator ' + op + '(' + N1.join(', ') + ')', body(q), com); cs2.add(op); q.cs = [N1[0].split(' ').pop(), N1[1]]; q.cs0 = N1[0]; } else if (PY) { const x = N1[0], y = N1[1]; emit('__r' + (PYO[op] || '__' + n + '__').slice(2) + '(self, ' + x + ')', body(q).map(l => l.replace(RX(ID + esc(y) + IE), 'self')), com); } else emit((JV ? 'public ' : '') + 'static ' + (JV ? q.fn.ret + ' ' : '') + n + '(' + N1.join(', ') + ')', body(q), com); continue; }
      const S0 = q.kind === 'st' ? '' : (q.fn.ps[0] || '').match(RX('(' + W + '+)$', 'u'))[1], selfN = S0 && S0 !== '_this' ? S0 : null; if (selfN) q.fn.body = q.fn.body.map(l => l.replace(RX(ID + esc(selfN) + IE), '_this'));
      if (c.itf) { gap(); L.push(I + q.fn.ret + ' ' + n + '(' + ps + ');'); continue; }
      if (p.pv) { if (JV) { gap(); L.push(I + accM(q) + 'abstract ' + q.fn.ret + ' ' + n + '(' + ps + ');'); } else if (CS) { gap(); L.push(I + accM(q) + 'abstract ' + q.fn.ret + ' ' + n + '(' + ps + ');'); } else if (PY) { c.pyabs = true; emit(n + '(' + ['self', ...(ps ? [ps] : [])].join(', ') + ')', [], [...com, I + '@abstractmethod']); } else emit(n + '(' + ps + ')', [I + I + 'throw new Error("Metoda ' + n + ' je apstraktna.");'], com); continue; }
      const op = q.op;
      if (CS && op && (PYO[op] && !q.un || op === '-' || op === '!' && q.un)) { const nm = names(q); let me = ['a', 'lijevi', 'lijevi_'].find(x => !nm.has(x)); B = body({ ...q, fn: { ...q.fn, body: q.fn.body.map(l => l.replace(RX(ID + '_this' + IE), '\u0005')) } }).map(l => l.split('\u0005').join(me)); for (const [k, v] of FN) void k, v; emit('public static ' + q.fn.ret + ' operator ' + op + '(' + c.n + ' ' + me + (ps ? ', ' + ps : '') + ')', B, com); cs2.add(op); q.cs = [me, ps]; continue; }
      B = body(q);
      // vlastita metoda kopija() koja vraća new K(*this) isto je što i metoda koju dodaje prijevod
      if (n === 'kopija' && !ps && c.cp && B.some(l => RX('(?:^|[^.' + 'A-Za-z0-9_])(?:(?:this|self)\\.)?kopija\\(\\)').test(l))) { if (!RX('^\\s*return (?:(?:this|self)\\.)?kopija\\(\\);?\\s*$').test(B.join('\n').trim())) throw new JErr('metoda kopija klase ' + c.n + ' ima isti naziv kao metoda koju dodaje prijevod; preimenuj je'); if (!T4) continue; B = [I + I + 'return new ' + c.n + '(this);']; c.ukop = true; }
      if (CS && op === '[]') { const sx = [...c.fn.values()].find(x => x.setx === q); emit('public ' + q.fn.ret + ' this[' + ps + ']', [I + I + 'get', I + I + '{', ...B.map(l => I + l), I + I + '}', ...(sx ? [I + I + 'set', I + I + '{', ...body(sx).map(l => (I + l).replace(/(?<![\p{L}\p{N}_])_v(?![\p{L}\p{N}_])/gu, 'value')), I + I + '}'] : [])], com); continue; }
      if (CS && q.setx && opOf(q.m.setOf) === '[]') continue; if (q.setx) { const L0 = [...c.fn.values()].map(x => x.name); B = B.map(l => l.replace(/(?<![\p{L}\p{N}_])_v(?![\p{L}\p{N}_])/gu, 'vrijednost')); ps = ps.replace(/_v$/, 'vrijednost'); void L0; }
      const nn = PY && q.setx && opOf(q.m.setOf) === '[]' ? '__setitem__' : PY && op && (PYO[op] && !q.un || op === '-' || op === '[]' || op === '()') ? (op === '-' && q.un ? '__neg__' : op === '[]' ? '__getitem__' : op === '()' ? '__call__' : PYO[op]) : n;
      if (T4) emit(accM(q) + (q.kind === 'st' ? 'static ' : '') + (CS ? (over || n === 'ToString' && ps === '' ? 'override ' : (p.vt || impI && desc(c.n).some(d => d.M.M.some(m => !m.ct && !m.dt && (m.on || m.n) === (q.m.on || q.m.n)))) && !q.m.st ? 'virtual ' : !impI && !q.m.st && !q.m.free && anc(c.n).slice(1).some(a => a.M.M.some(m => !m.ct && !m.dt && (m.on || m.n) === (q.m.on || q.m.n))) ? 'new ' : '') : '') + q.fn.ret + ' ' + n + '(' + ps + ')', B, [...com, ...(JV && over ? [I + '@Override'] : [])]);
      else if (JS) emit((q.kind === 'st' ? 'static ' : '') + n + '(' + ps + ')', B, com); else emit(nn + '(' + [...(q.kind === 'st' ? [] : ['self']), ...(ps ? [ps] : [])].join(', ') + ')', B, [...com, ...(q.kind === 'st' ? [I + '@staticmethod'] : []), ...(op && /^__\w+__$/.test(nn) && [...c.fn.values()].filter(y => y.op === op && !y.un === !q.un && y.fn && !y.setx && !y.rev).length > 1 ? ['# tip ' + (sig(q.m.f)[q.m.free ? 1 : 1] || '').replace(/\bconst\b|[&*\s]/g, '')] : [])]);
    }
    if (CS) for (const [x, y] of [['==', '!='], ['<', '>'], ['<=', '>=']]) for (const [s, d] of [[x, y], [y, x]]) if (cs2.has(s) && !cs2.has(d)) { const q = [...c.fn.values()].find(q => q.op === s); const [me, ps] = q.cs, p2 = ps.match(RX('(' + W + '+)$', 'u'))[1]; emit('public static bool operator ' + d + '(' + (q.cs0 || c.n + ' ' + me) + ', ' + ps + ')', [I + I + 'return ' + (/=$/.test(s) && /^[!=]/.test(s) ? '!(' + me + ' ' + s + ' ' + p2 + ')' : p2 + ' ' + s + ' ' + me) + ';']); cs2.add(d); }
    /* pristup za prijateljske funkcije: atributi ostaju privatni */
    if (!PY) { const B = [], F0 = [...FL, ...SF], par1 = n => (F0.some(x => x.t === n) ? 1 : 0);
      for (const x of F0) if (x.br) { const n = '_friend_' + x.f.n, ty = T4 ? (x.st ? (x.sty || '').replace(/^(?:static|const|final|readonly)(?: (?:static|final|readonly))* /, '') : x.kf.ty) : '', st = x.st ? 'static ' : '', o = x.st ? c.n + '.' : 'this.', w = x.br.w, vn = CS ? 'value' : 'v', g = T4 ? (x.st || x.t !== vn ? '' : '') + x.t : o + x.t, z = T4 ? (par1(vn) ? o : '') + x.t : o + x.t;
        if (JV) { B.push(st + ty + ' ' + n + '() { return ' + g + '; }'); if (w) B.push(st + 'void ' + n + '(' + ty + ' v) { ' + z + ' = v; }'); }
        else if (CS) B.push('internal ' + st + ty + ' ' + n + ' { get { return ' + g + '; }' + (w ? ' set { ' + z + ' = value; }' : '') + ' }');
        else { B.push(st + 'get ' + n + '() { return ' + g + '; }'); if (w) B.push(st + 'set ' + n + '(v) { ' + z + ' = v; }'); } }
      for (const q of c.fn.values()) if (q.m.br && q.kind !== 'ct') { const st = q.kind === 'st' ? 'static ' : '', P = q.fn.ps.slice(st ? 0 : 1), n = mName(q); B.push((CS ? 'internal ' : '') + st + (T4 ? q.fn.ret + ' ' : '') + '_friend_' + n.replace(/^#/, '') + '(' + psT(q, st ? 0 : 1) + ') { ' + (q.fn.ret === 'void' ? '' : 'return ') + (T4 ? '' : st ? c.n + '.' : 'this.') + n + '(' + P.map(p => p.replace(RX(ID + '_ref_(?=' + W + ')'), '').match(RX('(' + W + '+)$', 'u'))[1]).join(', ') + '); }'); }
      if (B.length) { gap(); L.push(I + FRC, ...B.map(l => I + l)); } }
    /* kopiranje */
    const need = c.cp, SL = PY ? 'self' : '', FC = FL.map(x => [x, x.kf.cp || '_this.' + x.f.m]), KN = ['k', 'o', 'drugi', 'izvor', 'original'].find(n => !FL.some(x => x.t === n || x.t === '_' + n)) || 'k', un = '\u0006', cx = { c, kind: 'm', fn: { ps: ['x _k'], body: [] } }, hasB = c.base && C.has(c.base);
    const src2 = e => rw(e.replace(/(?<![\p{L}\p{N}_])_this\./gu, '_k.'), cx).replace(/(?<![\p{L}\p{N}_])_k\./gu, KN + '.');
    if (need && !c.ucp) { if (T4) { if (!c.M.M.some(m => m.ct)) emit('public ' + c.n + '()', []); emit((CS ? 'public ' : '') + c.n + '(' + c.n + ' ' + KN + ')' + (CS && hasB ? ' : base(' + KN + ')' : ''), [...(JV && hasB ? [I + I + 'super(' + KN + ');'] : []), ...FC.map(([x, e]) => I + I + x.t + ' = ' + src2(e) + ';')]); } }
    if (need && c.ucp && !T4) emit('kopija(' + SL + ')', [I + I + 'return ' + NEW(FN.get(c.M.M.find(m => m.cp).f), [SELF]) + END]); else if (need) { if (T4 && c.ukop) ; else if (T4) emit((CS ? (hasB ? 'new ' : '') + 'public ' : 'public ') + c.n + ' kopija()', [I + I + 'return new ' + c.n + '(this);']); else { const D = FC.filter(([x, e]) => e !== '_this.' + x.f.m), dl = D.map(([x, e]) => I + I + 'k.' + x.t + ' = ' + rw(e, cx) + END); if (PY) { c.copy = true; emit('kopija(self)', hasB ? [I + I + 'k = super().kopija()', ...dl, I + I + 'return k'] : dl.length ? [I + I + 'k = copy.copy(self)', ...dl, I + I + 'return k'] : [I + I + 'return copy.copy(self)']); } else emit('kopija()', [hasB ? I + I + 'const k = super.kopija();' : I + I + 'const k = Object.assign(Object.create(Object.getPrototypeOf(this)), this);', ...dl, I + I + 'return k;']); } }
    if (asn && !c.M.M.some(m => m.on === 'operator=')) { const D = FC.map(([x, e]) => I + I + (T4 ? '' : SELF + '.') + x.t + ' = ' + src2(e) + END); if (RX('\\.pridruzi\\(').test(all0())) emit((T4 ? 'public void ' : '') + 'pridruzi(' + (PY ? 'self, ' : T4 ? c.n + ' ' : '') + KN + ')', [...(hasB ? [I + I + (PY ? 'super().' : CS ? 'base.' : 'super.') + 'pridruzi(' + KN + ')' + END] : []), ...D]); }
    void un; const bn = c.base && C.has(c.base) ? c.base : '', isAbs = [...c.fn.values()].some(q => pm(c, q.m).pv) || !!(c.P.abs && (c.P.abs === true || c.P.abs.length)); void abs;
    const hd = JV ? (c.itf ? 'interface ' : (isAbs ? 'abstract ' : '') + 'class ') + c.n + (bn ? ' extends ' + bn : '') + (c.ifs.length ? (c.itf ? ' extends ' : ' implements ') + c.ifs.join(', ') : '') + ' {' : CS ? (c.itf ? 'interface ' : (isAbs ? 'abstract ' : '') + 'class ') + c.n + (bn || c.ifs.length ? ' : ' + [bn, ...c.ifs].filter(Boolean).join(', ') : '') : JS ? 'class ' + c.n + (bn ? ' extends ' + bn : '') + (c.more.length ? ' /* , ' + c.more.join(', ') + ' */' : '') + ' {' + (isAbs ? ' // apstraktna' : '') : 'class ' + c.n + (bn ? '(' + [bn, ...c.more].join(', ') + ')' : isAbs ? '(ABC)' : '') + ':';
    while (L.length && !L[0].trim()) L.shift(); const KF = [...C.values()].filter(x => frK(x, c)).map(x => x.n); text.push([c, [...(KF.length ? [PY ? '# friend ' + KF.join(', ') : '/* friend ' + KF.join(', ') + ' */'] : []), hd, ...(CS ? ['{'] : []), ...(PY && !L.length ? [I + 'pass'] : L), ...(PY ? [] : ['}']), ...(pvd.length ? ['', ...pvd] : [])].join('\n')]);
  }
  /* ostatak programa */
  if (PY) for (const x of text) x[1] = pyOver(x[1], C);
  out = rw(out.replace(/^([ \t]*\u0002K).*$/gm, '$1'), null);
  if (T4) { let rest = out.replace(/^[ \t]*\u0002K.*\n+/gm, ''); let CT = text.map(x => x[1]);
    // obične strukture izlaze iz glavne klase da ih klase mogu koristiti
    const ST = []; rest = rest.replace(JV ? /^    static class (_struct_[^\n{]*) \{\n([\s\S]*?)\n    \}\n+/gm : /^    class ([^\n{]*)\n    \{\n([\s\S]*?)\n    \}\n+/gm, (w, n, bd) => { ST.push('class ' + n + (JV ? ' {' : '\n{') + '\n' + bd.replace(/^    /gm, '') + '\n}'); return ''; });
    const mb = [...rest.matchAll(/^    (?:public |private )?(?:static|const|readonly)(?: final| readonly)? [^\n=({;]*?(?<![\p{L}\p{N}_])([\p{L}_][\p{L}\p{N}_]*)\s*(\(|=|;)/gmu)].filter(x => !/^(main|Main)$/.test(x[1]));
    CT = CT.map(t => { for (const x of mb) t = t.replace(RX('(?<![\\p{L}\\p{N}_.])' + esc(x[1]) + IE + (x[2] === '(' ? '(?=\\()' : '(?!\\()')), (w, i) => { if (x[2] !== '(' && RX('(?:^|[(,;{]\\s*)[\\p{L}_][^\\n=;()]* ' + esc(x[1]) + '\\s*[,;=)]', 'mu').test(t)) return w; void i; x.used = true; return MAIN + '.' + w; }); return t; });
    if (CS) for (const x of mb) if (x.used) rest = rest.replace(x[0], w => w.replace(/^    (?:private )?/, '    public '));
    const at = rest.search(JV ? /^public class Main/m : /^class Program/m); out = rest.slice(0, at) + [...ST, ...CT].join('\n\n') + '\n\n' + rest.slice(at); }
  else { let i = 0; out = out.replace(/^[ \t]*\u0002K(.*)$/gm, () => text[i++][1]); if (PY) { const H = []; if ([...C.values()].some(c => c.pyabs)) H.push('from abc import ABC, abstractmethod'); if ([...C.values()].some(c => c.copy)) H.push('import copy'); if (!/@dataclass/.test(out)) out = out.replace(/^from dataclasses import [^\n]*\n+/m, ''); if (H.length) out = H.join('\n') + '\n' + (/^(?:import|from) /.test(out) ? '' : '\n') + out; out = out.replace(/\n{3,}(?=[^\n])/g, '\n\n'); } }
  if (PY) out = out.replace(/^([ \t]*)global ([^\n]*)\n/gm, (w, sp, g) => { const G = g.split(', ').filter(x => !/\./.test(x)); return G.length ? sp + 'global ' + G.join(', ') + '\n' : ''; });
  if (IOE) out = ioThr(out); out = kao(out, b);
  return out.replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
}
// dynamic_cast: _kao_Krug(p) → p instanceof Krug, p as Krug, isinstance(p, Krug)
function pyOver(s, C) {
  const T = s.split('\n'), G = new Map(); T.forEach((l, i) => { const m = /^    def (__\w+__)\(self, ([^)=]*)\):$/.exec(l); if (!m || m[1] === '__init__') return; let e = i + 1; while (e < T.length && (/^ {8}/.test(T[e]) || !T[e].trim())) e++; while (!T[e - 1].trim()) e--; (G.get(m[1]) || G.set(m[1], []).get(m[1])).push({ i, e, p: m[2] }); });
  const L = [...G.values()].filter(g => g.length > 1); if (!L.length) return s; const del = new Set(), rep = new Map();
  for (const g of L) { const K = g.map(m => m.i).map(i => /# tip (.*)$/.exec(T[i - 1] || '')); if (K.some(x => !x)) continue; const p0 = g[0].p, B = []; const A = g.map((m, k) => ({ m, t: K[k][1] })).sort((a, b) => (C.has(b.t) - C.has(a.t)) || (b.t === 'string') - (a.t === 'string'));
    A.forEach(({ m, t }, k) => { const b = T.slice(m.i + 1, m.e).map(l => l.replace(RX('(?<![\\p{L}\\p{N}_.])' + esc(m.p) + IE), p0)); if (k < A.length - 1) B.push('        if isinstance(' + p0 + ', ' + (C.has(t) ? t : t === 'string' ? 'str' : '(int, float)') + '):', ...b.map(l => (l.trim() ? '    ' + l : l)), ...(/^\s*return\b/.test(b[b.length - 1]) ? [] : ['            return'])); else B.push(...b); });
    g.forEach((m, k) => { for (let j = m.i - 1; j < m.e; j++) del.add(j); if (k && !T[m.e]) del.add(m.e); }); rep.set(g[0].i, [T[g[0].i], ...B]); }
  return T.flatMap((l, i) => (rep.has(i) ? rep.get(i) : del.has(i) ? [] : [l])).join('\n');
}
function kao(s, b) {
  const PY = b === 'py', N = new Set([...s.matchAll(/(?<![\p{L}\p{N}_])_kao_([\p{L}\p{N}_]+)/gu)].map(x => x[1])), J = new Set([...s.matchAll(/(?<![\p{L}\p{N}_])_je_([\p{L}\p{N}_]+)/gu)].map(x => x[1])); if (!N.size && !J.size) return s;
  const cut = n => { for (let k = 0; k < 50; k++) { const x = RX('^([ \\t]*)[^\\n=.]*(?<![\\p{L}\\p{N}_.])' + esc(n) + '\\([^\\n;]*?\\)[ \\t]*' + (PY ? ':' : '(?:\\{|\\n[ \\t]*\\{)') + '[ \\t]*\\n', 'mu').exec(s); if (!x || /\bif\b|\bwhile\b/.test(x[0])) return; let e; if (PY) { const q = RX('^(?:[ \\t]*\\n|' + x[1] + '[ \\t]+[^\\n]*(?:\\n|$))*', 'u').exec(s.slice(x.index + x[0].length)); e = x.index + x[0].length + q[0].length; } else { const q = s.indexOf('\n' + x[1] + '}', x.index + x[0].length - 1); e = q + x[1].length + 2; while (s[e] === '\n') e++; } s = s.slice(0, x.index).replace(/(?:^|(?<=\n))[ \t]*@\w+[ \t]*\n$/, '') + s.slice(e); s = s.replace(/\n\n(?=[ \t]*\})/g, '\n'); } };
  for (const n of N) cut('_kao_' + n);
  for (const n of N) for (;;) { const x = RX('(?:(?:Main|Program)\\.)?(?<![\\p{L}\\p{N}_])_kao_' + esc(n) + '\\(', 'u').exec(s); if (!x) break; const o = x.index + x[0].length - 1, z = close(s, o), a = s.slice(o + 1, z), v = simple(a) ? a : '(' + a + ')', w = b === 'cs' ? a + ' as ' + n : PY ? a + ' if isinstance(' + a + ', ' + n + ') else None' : v + ' instanceof ' + n + ' ? ' + (b === 'java' ? '(' + n + ') ' : '') + v + ' : null', full = /(?:[^=!<>]=|\breturn)\s*$/.test(s.slice(0, x.index)) && /^;|^\n/.test(s.slice(z + 1)); s = s.slice(0, x.index) + (full ? w : '(' + w + ')') + s.slice(z + 1); }
  for (const n of J) cut('_je_' + n);
  return s;
}
/* ---------- iz klase.js: svedeni C++ → ciljni jezik ---------- */
function out(code, b, tr, F, G, r) {
  code = noDtor(code, b); { const m = VK.mask(code); code = code.replace(/(^|\n)([ \t]*)(?:class|struct)\s+([\p{L}_][\p{L}\p{N}_]*)\s*;/gu, (w, q, sp, n, i) => (m.slice(i, i + w.length) === w && RX('\\b(?:class|struct)\\s+' + esc(n) + '\\b[^;{]*\\{', 'u').test(m) ? q : w)); }
  const o = KL.lower(code, 'cpp', false, b); if (!o) return null; o.bad = o.bad.filter(x => !/^Vektor objekata klase/.test(x.msg)); if (o.bad.length) throw new JErr('redak ' + lineOf(code, o.bad[0].i) + ': ' + o.bad[0].msg.replace(/\.$/, '')); o.src = code;
  refs(o); const D = self.ZDyn, oo = D.oo, fc = D.force; D.oo = new Map(o.M.map(c => [c.n, c.M.some(m => m.ct)])); D.force = true; let s; try { s = tr(o.code, 'cpp', G, ...r); } finally { D.oo = oo; D.force = fc; }
  return raise(s, b, o);
}
self.ZJez = { out, raise, noDtor };
if (!self.ZTranslate) return;
const tr0 = self.ZTranslate.translate, MEM = new Map(), nrm = s => String(s).replace(/\s+$/, ''), f0 = KL.forget; KL.forget = () => { f0(); MEM.clear(); }; self.ZJez.mem = k => MEM.get(k);
const hasK = c => { try { const P = KL.parse(c, 'cpp'); return [...P.C.values()].some(k => k.M.length || k.cts.length || k.dtor || k.SF.length || k.base || k.F.some(f => f.acc !== 'public' || f.def !== undefined)); } catch (e) { return KL.has(c, 'cpp'); } };
// Java: throws IOException uz metode koje rade s datotekama i one koje ih pozivaju
function ioThr(t) {
  const M = t.replace(/"(?:[^"\\\n]|\\.)*"|\/\/[^\n]*/g, q => ' '.repeat(q.length)), H = []; let cls = '';
  for (const m of M.matchAll(/^( *)((?:(?:public|private|protected|static|final|abstract) )*)(class (\w+)|(?:[\w<>\[\], ]+ )?(\w+)\([^()\n]*\))([^\n{;]*)\{$/gm)) { if (m[4]) { cls = m[4]; continue; } if (/^(?:if|for|while|switch|catch|return|else)$/.test(m[5]) || !m[1]) continue; const a = m.index + m[0].length, e = M.indexOf('\n' + m[1] + '}', a); H.push({ n: m[5], c: m[5] === cls, b: M.slice(a, e < 0 ? undefined : e), i: a - 2, t: false }); }
  for (const h of H) h.t = /new (?:Scanner\(new File|PrintWriter\(|FileReader|FileWriter|BufferedReader|RandomAccessFile|Data(?:In|Out)putStream)|\bFiles\.\w|\.(?:readLine|read|ready)\(/.test(h.b);
  for (let g = true; g;) { g = false; for (const h of H) if (!h.t && H.some(x => x.t && x !== h && new RegExp(x.c ? 'new ' + x.n + '\\(' : '(?<![\\w])' + x.n + '\\(').test(h.b))) h.t = g = true; }
  for (const h of H.filter(h => h.t && !/^(?:toString|equals|compareTo|hashCode)$/.test(h.n)).reverse()) t = t.slice(0, h.i) + ' throws IOException' + t.slice(h.i); return t;
}
self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
  const a = L0(F), b = L0(G); if (!OO.test(b) || !/^(cpp|c|pseudo)$/.test(a) || !KL.has(String(code), a) && !(a === 'c' && KL.fromC(String(code)).M.some(m => m.M.length))) return tr0(code, F, G, ...r);
  const key = b + '\u0001' + a + '\u0001' + nrm(code), old = MEM.get(key); if (old !== undefined) return old;
  let c = a === 'cpp' ? String(code) : tr0(code, F, 'cpp', ...r); if (!hasK(c)) return tr0(code, F, G, ...r);
  const s = tr0(c, 'cpp', G, ...r); if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(s), code); return s;
}, tr0);
})();
