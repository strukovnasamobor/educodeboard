/* ---------- EduCodeBoard: funkcije iz Pythona koje drugi jezici nemaju ----------
   math.factorial, math.gcd, random.randint …: u prijevod se dodaje definicija funkcije koja nedostaje.
   Funkcije unutar funkcija izlaze iz njih, a u C i C++ dodaju se prototipovi funkcija koje se zovu prije definicije.
   Slučajni brojevi: rand() (C, C++, pseudokod), Math.random() (Java, JavaScript), random.random() (Python), new Random() (C#). */
(() => {
const T = self.ZTranslate; if (!T) return;
const f0 = T.translate, L0 = l => (l === 'ps' ? 'pseudo' : l), MEM = new Map(), nrm = s => String(s).replace(/\s+$/, '');
const fg = self.ZKlase && self.ZKlase.forget; if (fg) self.ZKlase.forget = () => { fg(); MEM.clear(); };
const RI = '1234567', RN = '24681357', RD = '0.7654321'; // oznake: a + b u randint, rand(), slučajan broj 0–1
const ID = '[\\p{L}_][\\p{L}\\p{N}_]*', B0 = '(?<![\\p{L}\\p{N}_.])', B1 = '(?![\\p{L}\\p{N}_])', X = (s, f = 'gu') => new RegExp(s, f);
const H = { // ime: [parametri, tijelo, što još treba]
  factorial: ['n', 'f = 1\nfor i in range(2, n + 1):\n    f *= i\nreturn f'],
  gcd: ['a, b', 'while b != 0:\n    t = a % b\n    a = b\n    b = t\nreturn a'],
  lcm: ['a, b', 'return a // gcd(a, b) * b', 'gcd'],
  comb: ['n, k', 'r = 1\nfor i in range(1, k + 1):\n    r = r * (n - k + i) // i\nreturn r'],
  perm: ['n, k', 'r = 1\nfor i in range(n - k + 1, n + 1):\n    r *= i\nreturn r'],
  isqrt: ['n', 'return int(math.sqrt(n))'],
  radians: ['x', 'return x * math.pi / 180'], degrees: ['x', 'return x * 180 / math.pi'],
  sum: ['l', 's = 0\nfor x in l:\n    s += x\nreturn s'],
  prod: ['l', 'p = 1\nfor x in l:\n    p *= x\nreturn p'],
  any: ['l', 'for x in l:\n    if x:\n        return True\nreturn False'], all: ['l', 'for x in l:\n    if not x:\n        return False\nreturn True'],
  randint: ['a, b', 'return ' + RI + ' + a + b'],
  uniform: ['a, b', 'return a + ' + RD + ' * (b - a)'],
  choice: ['l', 'return l[randint(0, len(l) - 1)]', 'randint'],
  shuffle: ['l', 'for i in range(len(l) - 1, 0, -1):\n    j = randint(0, i)\n    t = l[i]\n    l[i] = l[j]\n    l[j] = t', 'randint']
};
const MOD = { math: 'factorial gcd lcm comb perm isqrt radians degrees prod hypot log'.split(' '), random: 'randint uniform choice shuffle randrange random seed'.split(' ') }, BUI = ['any', 'all', 'divmod', 'max', 'min'];
// kod iste duljine bez komentara i teksta; izrazi u f-nizovima ostaju
const mask = s => s.replace(/#.*|([A-Za-z]{0,2})("{3}[\s\S]*?(?:"{3}|$)|'{3}[\s\S]*?(?:'{3}|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)/g, (m, p) => {
  const sp = x => x.replace(/[^\n]/g, ' '); if (p === undefined) return sp(m); if (!/f/i.test(p)) return '"' + sp(m.slice(1, -1)) + (m.length > 1 ? '"' : '');
  let o = '', d = 0; for (const c of m) { if (c === '{') { d++; o += ' '; } else if (c === '}') { d = Math.max(0, d - 1); o += ' '; } else o += d || c === '\n' ? c : ' '; } return o; });
const maskC = s => s.replace(/\/\/.*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, m => m.replace(/[^\n]/g, ' '));
const close = (m, i) => { let d = 0; for (; i < m.length; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i]) && --d === 0) return i; } return -1; };
const args = (s, m, a, z) => { const R = []; let d = 0, p = a; for (let i = a; i < z; i++) { const c = m[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) { R.push(s.slice(p, i).trim()); p = i + 1; } } if (s.slice(p, z).trim()) R.push(s.slice(p, z).trim()); return R; };
const par = x => (/^[\w.]+$/.test(x) ? x : '(' + x + ')');

/* ---------- imena koja u ciljnom jeziku već nešto znače ---------- */
const WS = s => s.split(' '), KC = 'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false',
  KS = 'break case catch class const continue debugger default delete do double else enum export extends false final finally float for function if implements import in instanceof int interface let long new null package private protected public return short static super switch this throw true try typeof var void while with yield',
  LC = 'abs fabs pow sqrt cbrt exp log log2 log10 sin cos tan asin acos atan atan2 floor ceil round trunc fmod hypot rand srand random exit abort malloc free atoi atof printf scanf puts gets getchar putchar time clock div remainder rint system strlen strcpy strcmp strcat toupper tolower qsort remove rename signal select link index',
  RES = { c: WS(KC), cpp: WS(KC + ' asm catch class delete explicit export friend mutable namespace new operator private protected public template this throw try typename using virtual and or not xor nullptr wchar_t string cout cin endl std'),
    java: WS(KS + ' abstract boolean byte char native synchronized throws transient volatile goto String System Math Main Scanner'), js: WS(KS + ' arguments eval undefined console Math String Number Array Object prompt alert'),
    cs: WS(KS + ' abstract base bool byte char checked decimal delegate event explicit extern fixed foreach goto implicit internal is lock namespace object operator out override params readonly ref sbyte sealed sizeof string struct uint ulong unchecked unsafe ushort using virtual volatile Main Program Console Math String'),
    pseudo: WS(KS + ' cijeli decimalni znak tekst logički logicki ako onda inače inace dok za do od korakom ponavljaj činiti ciniti vrati funkcija početak pocetak kraj izlaz ulaz ispis istina laž laz klasa struktura novi vektor mod div prekini nastavi duljina sortiraj rand PI') },
  RFN = { c: LC, cpp: LC + ' max min swap sort reverse find count copy fill move distance rotate unique merge', java: '', js: '', cs: '', pseudo: 'rand abs pow sqrt sin cos tan log exp floor ceil round max min' },
  PBI = 'input print open eval int float str bool list dict set tuple len range sum max min abs round sorted reversed enumerate zip map filter any all chr ord hex oct bin pow divmod type next iter sqrt sin cos tan asin acos atan atan2 exp log log2 log10 floor ceil trunc fabs random rand exit ucitaj ucitaj_redom oblik read_format main null function var let undefined String Math console getchar printf scanf pow srand raise div rint sqr Main Program redak rijec'.split(' ');
// ime iz Pythona → ime u ciljnom jeziku (samo ona koja treba štititi)
function names(m, b) {
  const N = new Map(), R = new Set([...(RES[b] || []), 'var', 'let', 'function', 'null', ...(b === 'js' ? [] : ['namespace', 'using', 'base', 'sizeof', 'String'])]), F = new Set([...R, ...(RFN[b] || '').split(' ')]), all = new Set([...m.matchAll(X(B0 + ID + B1))].map(x => x[0])), add = (n, bad) => { let z = n; if (bad) { z = n + '_'; while (all.has(z)) z += '_'; } N.set(n, z); };
  for (const x of m.matchAll(X('^def\\s+(' + ID + ')\\s*\\(([^)]*)\\)', 'gmu'))) { const n = x[1]; if (n === 'main' && !x[2].trim() || N.has(n)) continue; if (F.has(n) || n === 'main') add(n, true); else if (PBI.includes(n)) add(n, false); }
  const V = new Set(); for (const x of m.matchAll(X('^[ \\t]*(' + ID + '(?:\\s*,\\s*' + ID + ')*)\\s*=(?!=)|\\bfor\\s+(' + ID + '(?:\\s*,\\s*' + ID + ')*)\\s+in\\b|\\bdef\\s+' + ID + '\\s*\\(([^)]*)\\)', 'gmu'))) for (const q of (x[1] || x[2] || x[3] || '').split(',')) V.add(q.replace(/[:=].*/s, '').trim());
  const cls = new Set([...m.matchAll(X('\\bself\\s*\\.\\s*(' + ID + ')'))].map(x => x[1])); // polja objekta prevode se zasebno
  for (const n of V) if (R.has(n) && !N.has(n) && !cls.has(n)) add(n, true);
  return N;
}

/* ---------- Python: funkcije definirane u funkcijama ---------- */
function lift(s) {
  for (let g = 0; g < 30; g++) {
    const L = s.split('\n'), M = mask(s).split('\n'), ind = i => /^\s*/.exec(M[i])[0].length, end = i => { let k = i + 1, z = i + 1; for (; k < L.length; k++) { if (!M[k].trim()) { if (L[k].trim() && /^\s*/.exec(L[k])[0].length > ind(i)) z = k + 1; continue; } if (ind(k) <= ind(i)) break; z = k + 1; } return z; };
    let done = true;
    for (let i = 0; i < L.length; i++) {
      const h = X('^(\\s+)def\\s+(' + ID + ')\\s*\\(([^)]*)\\)[^:]*:', 'u').exec(M[i]); if (!h) continue;
      let o = i - 1; while (o >= 0 && !(M[o].trim() && ind(o) < ind(i) && /^\s*(?:def|class)\b/.test(M[o]))) o--;
      if (o < 0 || /^\s*class\b/.test(M[o]) || /^\s*@/.test(M[i - 1] || '')) continue;
      const z = end(i), oz = end(o), body = M.slice(i + 1, z).join('\n'), rest = M.slice(o + 1, i).concat(M.slice(z, oz)).join('\n'), n = h[2]; if (/\b(?:nonlocal|lambda)\b/.test(body) || X('^\\s+def\\s', 'mu').test(body)) continue;
      if (X(B0 + n + B1 + '(?!\\s*\\()', 'u').test(rest + body)) continue; // funkcija kao vrijednost
      const asg = (t, v) => X('(?:^|[;:])[ \\t]*(?:' + ID + '\\s*,\\s*)*' + v + '\\s*(?:,\\s*' + ID + '\\s*)*(?:[-+*/%]|//|\\*\\*)?=(?!=)|\\bfor\\s+(?:' + ID + '\\s*,\\s*)*' + v + B1 + '[^\\n]*?\\bin\\b', 'mu').test(t);
      const P = h[3].split(',').map(x => x.replace(/[:=].*/s, '').trim()).filter(Boolean), hp = (/\(([^)]*)\)/.exec(M[o]) || ['', ''])[1].split(',').map(x => x.replace(/[:=].*/s, '').trim()).filter(Boolean);
      const cap = [...new Set([...body.matchAll(X(B0 + ID + B1))].map(x => x[0]))].filter(v => v !== n && !P.includes(v) && !asg(body, v) && (hp.includes(v) || asg(rest, v)));
      if (h[3].includes('=') && cap.length) continue;
      const nm = X('^def\\s+' + n + B1, 'mu').test(M.join('\n')) ? n + '_' : n, call = t => { let m = mask(t), q = 0, r = ''; for (const x of m.matchAll(X(B0 + n + '(?=\\s*\\()'))) { const k = m.indexOf('(', x.index); r += t.slice(q, x.index) + nm + t.slice(x.index + n.length, k + 1); q = k + 1; if (cap.length && !/\bdef\s+$/.test(m.slice(0, x.index))) { const e = close(m, k), em = !m.slice(k + 1, e).trim(); r += cap.join(', ') + (em ? '' : ', '); } else if (cap.length) r += cap.join(', ') + (P.length ? ', ' : ''); } return r + t.slice(q); };
      const w = ind(i), fn = L.slice(i, z).map(x => (x.slice(0, w).trim() ? x : x.slice(w))), out = L.slice(o, i).concat(L.slice(z, oz));
      const dd = ind(o) ? null : 1; if (!dd) continue; if (!M.slice(o + 1, i).concat(M.slice(z, oz)).join('').trim()) out.push(' '.repeat(w) + 'pass');
      while (fn.length && !fn[fn.length - 1].trim()) fn.pop();
      s = L.slice(0, o).concat(call(fn.join('\n')).split('\n'), [''], call(out.join('\n')).split('\n'), L.slice(oz)).join('\n'); done = false; break;
    }
    if (done) return s;
  }
  return s;
}

/* ---------- Python: pozivi funkcija iz biblioteka ---------- */
function calls(s, b, U, more = []) {
  let m = mask(s); const al = { math: [], random: [] }, bare = new Map();
  for (const x of m.matchAll(/^[ \t]*import\s+(.+)$/gm)) for (const q of x[1].split(',')) { const w = /^\s*(math|random)(?:\s+as\s+(\w+))?\s*$/.exec(q); if (w) al[w[1]].push(w[2] || w[1]); }
  for (const x of m.matchAll(/^[ \t]*from\s+(math|random)\s+import\s+(.+)$/gm)) for (const q of x[2].replace(/[()]/g, '').split(',')) { const w = /^\s*(\*|\w+)(?:\s+as\s+(\w+))?\s*$/.exec(q); if (!w) continue; if (w[1] === '*') { for (const n of MOD[x[1]]) bare.set(n, n); } else if (MOD[x[1]].includes(w[1])) bare.set(w[2] || w[1], w[1]); }
  for (const n of [...BUI, ...more]) bare.set(n, n);
  const own = n => X('\\bdef\\s+' + n + B1 + '|^[ \\t]*' + n + '\\s*=(?!=)', 'mu').test(m);
  for (const n of [...bare.keys()]) if (own(n)) bare.delete(n);
  const nm = {}, nameOf = n => nm[n] || (nm[n] = own(n) ? n + '_' : n), use = n => { U.add(n); if (H[n][2]) use(H[n][2]); return nameOf(n); };
  const RE = X(B0 + '(?:(' + [...al.math, ...al.random, '\u0001'].join('|') + ')\\s*\\.\\s*)?(' + ID + ')\\s*(?=\\()'); let k = 0;
  // zamjena od zadnjeg poziva prema prvom: unutarnji se pozivi obrađuju prije vanjskih
  for (let g = 0, at = Infinity; g < 2000; g++) {
    m = mask(s); let h = null; for (const x of m.matchAll(RE)) { if (x.index >= at) break; h = x; } if (!h) break; at = h.index;
    const md = h[1] && (al.math.includes(h[1]) ? 'math' : 'random'), n = md ? h[2] : bare.get(h[2]); if (!n || md && !MOD[md].includes(n) || /\b(?:def|class)\s+$/.test(m.slice(0, at))) continue;
    const o = at + h[0].length, e = close(m, o); if (e < 0) continue; const A = args(s, m, o + 1, e); let r = null;
    const ls = s.lastIndexOf('\n', at) + 1, line = m.slice(ls, at), gen = A.length === 1 && /\bfor\b/.test(m.slice(o + 1, e)) && !/^\s*\[/.test(m.slice(o + 1, e));
    if (n === 'max' || n === 'min') {
      let a = A; if (a.length === 1 && /^\[.*\]$/s.test(a[0]) && !/\bfor\b/.test(a[0])) { const q = mask(a[0]); if (close(q, 0) === q.length - 1) a = args(a[0], q, 1, a[0].length - 1); }
      if (a.some(x => /^\w+\s*=(?!=)|^\*/.test(x)) || a === A && a.length < 3) continue; if (a.length < 2) { r = a[0]; if (!r) continue; } else r = /^(?:c|cpp|java|cs)$/.test(b) ? a.slice(1).reduce((x, y) => n + '(' + x + ', ' + y + ')', a[0]) : n + '(' + a.join(', ') + ')';
    }
    else if (n === 'divmod') { if (A.length !== 2) continue; const t = par(A[0]) + ' // ' + par(A[1]) + ', ' + par(A[0]) + ' % ' + par(A[1]); r = /,[^=]*=\s*$/.test(line) && !m.slice(e + 1).split('\n')[0].trim() ? t : '(' + t + ')'; }
    else if (n === 'log') { if (A.length !== 2) continue; const f = md ? h[1] + '.log' : h[2]; r = '(' + f + '(' + A[0] + ') / ' + f + '(' + A[1] + '))'; }
    else if (n === 'hypot') { if (A.length !== 2 || !/^(?:cs|pseudo)$/.test(b)) continue; U.add('\u0001math'); r = 'math.sqrt(' + A.map(x => par(x) + ' * ' + par(x)).join(' + ') + ')'; }
    else if (n === 'random') { if (A.length) continue; r = RD; }
    else if (n === 'seed') { r = 'pass'; if (line.trim()) continue; }
    else if (n === 'randrange') { if (A.length > 2 || !A.length) continue; const z = A[A.length - 1], y = /^\d+$/.test(z) ? String(z - 1) : par(z) + ' - 1'; r = use('randint') + '(' + (A.length === 2 ? A[0] : '0') + ', ' + y + ')'; }
    else if (n === 'perm' && A.length === 1) r = use('factorial') + '(' + A[0] + ')';
    else if ((n === 'gcd' || n === 'lcm') && A.length > 2) r = A.slice(1).reduce((x, y) => use(n) + '(' + x + ', ' + y + ')', A[0]);
    else if (n === 'choice' && A.length === 1 && (/^[A-Za-z]{0,2}["']/.test(A[0]) || /^\w+$/.test(A[0]) && X('^[ \\t]*' + A[0] + '\\s*=\\s*(?:"|\'|input\\b|str\\b)', 'mu').test(m))) r = A[0] + '[' + use('randint') + '(0, len(' + A[0] + ') - 1)]';
    else if (H[n]) {
      if (A.length !== H[n][0].split(',').length || A.some(x => /^\w+\s*=(?!=)|^\*/.test(x))) continue; let a = A, pre = '';
      // popis napisan u pozivu: C, C++ i Java trebaju ga u varijabli
      if (H[n][0] === 'l' && (gen || /^\[|^range\b|^list\b|^\(/.test(A[0]))) { const l0 = /^\s*/.exec(s.slice(ls))[0]; if (/^\s*(?:while|elif|def|class)\b/.test(line) || /\blambda\b/.test(line)) continue; do k++; while (X(B0 + 'l' + k + B1, 'u').test(m)); pre = l0 + 'l' + k + ' = ' + (gen ? '[' + A[0] + ']' : A[0]) + '\n'; a = ['l' + k]; }
      r = use(n) + '(' + a.join(', ') + ')'; if (pre) { s = s.slice(0, ls) + pre + s.slice(ls, at) + r + s.slice(e + 1); at += pre.length; continue; }
    }
    if (r === null) continue; s = s.slice(0, at) + r + s.slice(e + 1);
  }
  const D = Object.keys(H).filter(n => U.has(n)).map(n => 'def ' + nameOf(n) + '(' + H[n][0] + '):\n' + H[n][1].split('\n').map(x => '    ' + x).join('\n').replace(/\b(gcd|randint)\(/g, (q, w) => nameOf(w) + '('));
  U.nm = nm; if (!D.length && !U.size) return s;
  // iza zadnjeg uvoza na početku programa
  const L = s.split('\n'), M = mask(s).split('\n'); let at = 0; for (let i = 0; i < L.length; i++) { if (/^(?:import|from)\b/.test(M[i])) at = i + 1; else if (M[i].trim() && !/^\s*"\s*"\s*$/.test(M[i])) break; }
  const im = !/^[ \t]*import\s[^\n]*\bmath\b(?!\s+as)/m.test(m) && (D.some(d => /\bmath\./.test(d)) || U.has('\u0001math')) ? ['import math'] : [];
  L.splice(at, 0, ...im, ...(D.length ? ['', D.join('\n\n'), ''] : [])); return L.join('\n');
}

/* ---------- slučajni brojevi i mod u prijevodu ---------- */
function finish(o, b, U, seed) {
  const C = b === 'c' || b === 'cpp', nm = U && U.nm || {};
  if (U && U.has('gcd')) o = o.replace(/^(\s*)t (=|←) (?:\(\(a % b\) \+ b\) % b|Math\.floorMod\(a, b\)|[^;\n]*\ba\b[^;\n]*\bb\b[^;\n]*)(;?)$/m, (m, s, q, e) => s + 't ' + q + ' a ' + (b === 'pseudo' ? 'mod' : '%') + ' b' + e);
  const rnd = o.includes(RI) || o.includes(RN) || o.includes(RD); if (!rnd && !seed) return o;
  const I = { c: 'a + rand() % (b - a + 1)', cpp: 'a + rand() % (b - a + 1)', java: 'a + (int) (Math.random() * (b - a + 1))', js: 'a + Math.floor(Math.random() * (b - a + 1))', cs: 'new Random().Next(a, b + 1)', pseudo: 'a + rand() mod (b - a + 1)' }[b];
  const N = { c: 'rand()', cpp: 'rand()', java: '(int) (Math.random() * 32768)', js: 'Math.floor(Math.random() * 32768)', cs: 'new Random().Next(32768)', pseudo: 'rand()', py: 'random.randint(0, 32767)' }[b];
  const D = { c: '(rand() / (RAND_MAX + 1.0))', cpp: '(rand() / (RAND_MAX + 1.0))', java: 'Math.random()', js: 'Math.random()', cs: 'new Random().NextDouble()', pseudo: '(rand() / 32768.0)', py: 'random.random()' }[b];
  if (I) o = o.split(RI + ' + a + b').join(I); o = o.split(RN).join(N).replace(/(= |return |vrati )?0\.7654321(;)?/g, (m, p, e) => (p && e && D[0] === '(' ? p + D.slice(1, -1) + e : (p || '') + D + (e || '')));
  const top = (re, line) => { const L = o.split('\n'); let k = 0; L.forEach((x, i) => { if (re.test(x)) k = i + 1; }); L.splice(k, 0, line); if (!k && L[1] && L[1].trim()) L.splice(1, 0, ''); o = L.join('\n'); };
  if (b === 'py' && !/^import\s[^\n]*\brandom\b/m.test(o)) top(/^(?:import|from)\s/, 'import random');
  if (C && /\bmain\s*\(/.test(o)) { const z = b === 'c' ? ['stdlib.h', 'time.h'] : ['cstdlib', 'ctime']; for (const h of z) if (!o.includes('<' + h + '>')) top(/^\s*#\s*include\b/, '#include <' + h + '>'); if (!/\bsrand\s*\(/.test(o)) o = o.replace(/^([ \t]*)(int main\s*\([^)]*\)\s*\{[ \t]*\n)([ \t]*)/m, (m, s, h, i) => s + h + i + 'srand(time(0));\n' + i); }
  return o;
}

/* ---------- C i C++: prototipovi funkcija koje se zovu prije definicije ---------- */
function protos(o) {
  const m = maskC(o), F = []; let d = 0, st = 0;
  for (let i = 0; i < m.length; i++) {
    if (m[i] === '{') { if (!d) { const h = /(?:^|\n)((?:template\s*<[^>]*>\s*)?(?!struct\b|class\b|enum\b|union\b|typedef\b|namespace\b)[\p{L}_][^\n;{}=#]*?[\s*&]([\p{L}_][\p{L}\p{N}_]*)\s*\(([^{};]*)\))\s*$/u.exec(m.slice(st, i)); if (h) { const a = st + h.index + h[0].indexOf(h[1]); F.push({ n: h[2], a, h: a + h[1].length, b: i, z: 0 }); } } d++; }
    else if (m[i] === '}') { if (!--d) { const f = F[F.length - 1]; if (f && !f.z) f.z = i; st = i + 1; } } else if (m[i] === ';' && !d) st = i + 1;
  }
  const P = F.filter((f, i) => f.n !== 'main' && !/^(?:static|inline|extern)\b/.test(m.slice(f.a)) && F.slice(0, i).some(g => g.z && X(B0 + f.n + '\\s*\\(', 'u').test(m.slice(g.b, g.z))) && !X('^[^\\n{}=]*[\\s*&]' + f.n + '\\s*\\([^{}]*\\)\\s*;', 'mu').test(m.slice(0, F[0].a)));
  if (!P.length) return o;
  // tip u zaglavlju definiran je tek iza prve funkcije: prototip ondje ne bi bio ispravan
  const late = [...m.slice(F[0].a).matchAll(/^(?:typedef\s+)?(?:struct|class|enum)\s+([\p{L}_][\p{L}\p{N}_]*)/gmu)].map(x => x[1]), Q = P.filter(f => !late.some(t => X(B0 + t + B1, 'u').test(m.slice(f.a, f.h)))); if (!Q.length) return o;
  const txt = Q.map(f => o.slice(f.a, f.h).replace(/\s*\n\s*/g, x => (/^template/.test(o.slice(f.a, f.h)) ? x : ' ')) + ';').join('\n');
  for (const f of [...Q].reverse()) { const h = o.slice(f.a, f.h); let r = '', k = 0; const mh = maskC(h); for (const x of mh.matchAll(/\s*=\s*/g)) { let e = x.index + x[0].length, q = 0; while (e < mh.length - 1 && (q || mh[e] !== ',')) { if ('([{<'.includes(mh[e])) q++; else if (')]}>'.includes(mh[e])) q--; e++; } r += h.slice(k, x.index); k = e; } if (k) o = o.slice(0, f.a) + r + h.slice(k) + o.slice(f.h); }
  return o.slice(0, F[0].a) + txt + '\n\n' + o.slice(F[0].a);
}

const tr = function (c0, F, G, ...r) {
  const a = L0(F), b = L0(G); if (a === b) return f0(c0, F, G, ...r);
  const src = String(c0), old = MEM.get(b + '\u0001' + a + '\u0001' + nrm(src)); if (old !== undefined) return old;
  if (src.includes(RI) || src.includes(RN) || src.includes(RD)) return f0(c0, F, G, ...r);
  let c = src, cu = src, U = null, seed = false, back = null;
  if (a === 'py') {
    // imena s našim slovima u zaglavljima funkcija
    const m = mask(c), all = new Set([...m.matchAll(X(B0 + ID + B1))].map(x => x[0])), V = new Map(), N = new Map(), NN = names(m, b); // V: ime → zamjena, N: zamjena → ime u prijevodu
    const put = (n, z, base) => { let t = base + '_zhr'; while (all.has(t) || N.has(t)) t += 'x'; V.set(n, t); N.set(t, z); };
    for (const [n, z] of NN) put(n, z, n.replace(/[^\w]/g, 'x'));
    if (/\b(?:def|class|for|global)\b[^\n]*[^\x00-\x7f]/.test(m)) for (const n of all) if (/[^\x00-\x7f]/.test(n) && !V.has(n)) put(n, n, n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w]/g, 'x'));
    if (N.size) { let o = '', p = 0; for (const x of m.matchAll(X('(?<![\\p{L}\\p{N}_])' + ID + B1))) if (V.has(x[0]) && !(NN.has(x[0]) && /\.\s*$/.test(m.slice(0, x.index)))) { o += c.slice(p, x.index) + V.get(x[0]); p = x.index + x[0].length; } c = o + c.slice(p); back = N; }
    if (/^[ \t]+def\s/m.test(c)) c = lift(c);
    U = new Set(); cu = c; c = calls(c, b, U);
  } else if (/\brand\s*\(\s*\)|\bMath\s*\.\s*random\s*\(\s*\)|\bnew\s+Random\s*\(\s*\)\s*\.\s*Next/.test(src)) {
    const m = maskC(c), E = [], put = (re, t) => { for (const x of m.matchAll(re)) E.push([x.index, x.index + x[0].length, t]); };
    if (a === 'c' || a === 'cpp') { put(/(?<![\w.>])(?:std\s*::\s*)?rand\s*\(\s*\)\s*\/\s*(?:\(\s*(?:double|float)\s*\)\s*RAND_MAX\b|\(\s*RAND_MAX\s*\+\s*1\.0*\s*\))/g, RD); put(/\(\s*(?:double|float)\s*\)\s*rand\s*\(\s*\)\s*\/\s*RAND_MAX\b/g, RD); put(/(?<![\w.>])(?:std\s*::\s*)?rand\s*\(\s*\)/g, RN); }
    else if (a === 'pseudo') put(/(?<![\p{L}\p{N}_.])rand\s*\(\s*\)/gu, RN);
    else if (a === 'cs') { put(/\bnew\s+Random\s*\(\s*\)\s*\.\s*NextDouble\s*\(\s*\)/g, RD); put(/\bnew\s+Random\s*\(\s*\)\s*\.\s*Next\s*\(\s*32768\s*\)/g, RN); }
    else put(/\bMath\s*\.\s*random\s*\(\s*\)/g, RD);
    E.sort((x, y) => x[0] - y[0] || y[1] - x[1]); let o = '', p = 0; for (const [x, y, t] of E) if (x >= p) { o += c.slice(p, x) + t; p = y; } c = o + c.slice(p);
    if (a === 'c' || a === 'cpp') c = c.replace(/^[ \t]*srand\s*\([^;\n]*\)\s*;[ \t]*\n/gm, () => { seed = true; return ''; }).replace(/^[ \t]*#\s*include\s*<(?:ctime|time\.h|cstdlib|stdlib\.h)>[ \t]*\n/gm, x => (/time/.test(x) && /\b(?:time|clock)\s*\(/.test(maskC(c)) ? x : /stdlib/.test(x) ? x : ''));
  }
  const C = b === 'c' || b === 'cpp';
  let out = f0(c, F, G, ...r); if (typeof out !== 'string') return out; const o0 = out;
  // sum(polje) koji prijevod nije znao zapisati: dodaje se i ta funkcija
  if (U && !/\bdef\s+sum\b/.test(mask(c)) && X(B0 + 'sum\\s*\\(', 'u').test(b === 'cs' ? out.replace(/\$"[^"\n]*"/g, q => q.replace(/(^|\})[^{}]*/g, ' ')) : maskC(out))) { U.clear(); const c2 = calls(cu, b, U, ['sum']); if (U.has('sum')) { c = c2; out = f0(c, F, G, ...r); } }
  if (U && U.size || c !== src) out = finish(out, b, U, false);
  if (C) out = protos(out);
  if (back) for (const [t, n] of back) out = out.replace(X('(?<![\\p{L}\\p{N}])' + t + '(?![\\p{L}\\p{N}])'), () => n).split(t).join(n);
  if (out === o0 && c === src) return out;
  if (MEM.size > 200) MEM.clear(); MEM.set(a + '\u0001' + b + '\u0001' + nrm(out), src); return out;
};
T.translate = Object.assign(tr, f0);
})();
