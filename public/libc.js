/* EduCodeBoard: funkcije iz C i C++ biblioteka koje JSCPP nema (učitava ih runner.js) i poruke o nepoznatim imenima na hrvatskom */
/* ime funkcije → biblioteka (naziv u C++-u; u C-u <cmath> je <math.h> …); isti popis koriste i prijedlozi */
self.ZLib = (function () {
  const H = {
    cmath: 'sqrt cbrt pow exp exp2 expm1 log log2 log10 log1p fabs floor ceil round trunc rint nearbyint fmod remainder hypot sin cos tan asin acos atan atan2 sinh cosh tanh asinh acosh atanh fmax fmin fdim lround llround lrint isnan isinf isfinite signbit copysign tgamma lgamma erf M_PI M_E M_SQRT2 INFINITY NAN',
    cctype: 'isalpha isdigit isalnum isspace isblank isupper islower ispunct isxdigit iscntrl isgraph isprint toupper tolower',
    cstring: 'strlen strcpy strncpy strcat strncat strcmp strncmp strchr strrchr strstr strspn strcspn strpbrk strtok memset memcpy memmove memcmp',
    cstdlib: 'abs labs llabs atoi atof atol atoll strtol strtoll strtod rand srand qsort malloc calloc realloc free exit system RAND_MAX EXIT_SUCCESS EXIT_FAILURE',
    cstdio: 'printf scanf puts gets putchar getchar sprintf snprintf sscanf fopen fclose fread fwrite fprintf fscanf fgets fputs fgetc fputc feof ferror rewind fseek ftell remove rename perror FILE EOF stdin stdout stderr',
    ctime: 'time clock CLOCKS_PER_SEC time_t clock_t',
    climits: 'INT_MAX INT_MIN UINT_MAX LONG_MAX LONG_MIN LLONG_MAX LLONG_MIN CHAR_MAX CHAR_MIN SHRT_MAX SHRT_MIN CHAR_BIT',
    cfloat: 'DBL_MAX DBL_MIN DBL_EPSILON FLT_MAX FLT_MIN FLT_EPSILON DBL_DIG FLT_DIG',
    cassert: 'assert',
    iostream: 'cout cin cerr clog endl fixed scientific defaultfloat left right hex dec oct boolalpha noboolalpha showpos noshowpos uppercase nouppercase showbase noshowbase flush',
    iomanip: 'setprecision setw setfill setbase',
    fstream: 'ifstream ofstream fstream',
    string: 'string getline to_string stoi stol stoll stoul stof stod',
    vector: 'vector', array: 'array', utility: 'pair make_pair swap', tuple: 'tuple make_tuple get tie',
    algorithm: 'sort stable_sort partial_sort nth_element reverse min max min_element max_element minmax_element clamp swap iter_swap swap_ranges count count_if find find_if find_if_not all_of any_of none_of for_each transform fill fill_n generate copy copy_if copy_n unique remove remove_if replace replace_if rotate random_shuffle merge equal is_sorted adjacent_find binary_search lower_bound upper_bound next_permutation prev_permutation partition',
    numeric: 'accumulate iota gcd lcm inner_product partial_sum adjacent_difference',
    map: 'map multimap', set: 'set multiset', queue: 'queue priority_queue', stack: 'stack', deque: 'deque', unordered_map: 'unordered_map', unordered_set: 'unordered_set',
    functional: 'function greater less', limits: 'numeric_limits'
  };
  const CN = { cmath: 'math.h', cctype: 'ctype.h', cstring: 'string.h', cstdlib: 'stdlib.h', cstdio: 'stdio.h', ctime: 'time.h', climits: 'limits.h', cfloat: 'float.h', cassert: 'assert.h' };
  const of = {}; for (const h in H) for (const n of H[h].split(' ')) if (!Object.prototype.hasOwnProperty.call(of, n)) of[n] = h;
  // biblioteke uključene u kod (nazivi kao u C++-u)
  const inc = code => { const r = new Set(); for (const m of code.matchAll(/^[ \t]*#[ \t]*include\s*[<"]([\w.\/+]+)[>"]/gm)) { const k = Object.keys(CN).find(x => CN[x] === m[1]); if (/^bits\/stdc/.test(m[1])) Object.keys(H).forEach(h => r.add(h)); else r.add(k || m[1]); } return r; };
  return { H, CN, of, inc };
})();
/* Java: import static java.lang.Math.sqrt; → sqrt(x) je Math.sqrt(x) */
self.ZSImp = code => {
  const I = [...code.matchAll(/^[ \t]*import\s+static\s+java\s*\.\s*lang\s*\.\s*Math\s*\.\s*(\w+|\*)\s*;/gm)].map(m => m[1]); if (!I.length) return code;
  const N = I.includes('*') ? 'sqrt pow abs max min floor ceil round random sin cos tan asin acos atan atan2 sinh cosh tanh log log10 exp hypot cbrt signum toRadians toDegrees floorMod floorDiv rint PI E'.split(' ') : I;
  const own = n => new RegExp('\\b(?!return\\b|new\\b|else\\b)[\\w>\\]]+\\s+' + n + '\\s*' + (/^[A-Z]+$/.test(n) ? '[=;]' : '\\([^()]*\\)\\s*(?:throws[^{;]*)?\\{')).test(code), F = new Set(N.filter(n => !own(n)));
  return code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/.*|\/\*[\s\S]*?\*\/|^[ \t]*import\b.*|(?<![\w$.]|\.\s)([A-Za-z]\w*)(?![\w$])(?=(\s*\()?)/gm, (m, n, c) => (n && F.has(n) && (c || /^(?:PI|E)$/.test(n)) ? 'Math.' + n : m));
};
if (typeof importScripts === 'function') (function () {
  /* konstante: u kodu se zamjenjuju brojem (ako ih program sam ne definira) */
  const K = {
    M_PI: '3.14159265358979323846', M_E: '2.7182818284590452354', M_SQRT2: '1.41421356237309504880', INFINITY: '(1e308*10.0)', NAN: '(sqrt(-1.0))',
    INT_MAX: '2147483647', INT_MIN: '(-2147483647-1)', UINT_MAX: '4294967295u', LONG_MAX: '__zblm(0)', LONG_MIN: '__zblm(1)', LLONG_MAX: '__zblm(0)', LLONG_MIN: '__zblm(1)',
    CHAR_MAX: '127', CHAR_MIN: '(-128)', SCHAR_MAX: '127', SCHAR_MIN: '(-128)', UCHAR_MAX: '255', SHRT_MAX: '32767', SHRT_MIN: '(-32768)', USHRT_MAX: '65535', CHAR_BIT: '8',
    DBL_MAX: '1.7976931348623157e308', DBL_MIN: '2.2250738585072014e-308', DBL_EPSILON: '2.220446049250313e-16', FLT_MAX: '3.40282346638528860e38', FLT_MIN: '1.17549435e-38', FLT_EPSILON: '1.1920929e-7', DBL_DIG: '15', FLT_DIG: '6',
    EXIT_SUCCESS: '0', EXIT_FAILURE: '1', CLOCKS_PER_SEC: '1000000'
  };
  const LIM = { int: ['INT_MAX', 'INT_MIN'], long: ['LONG_MAX', 'LONG_MIN'], 'long long': ['LLONG_MAX', 'LLONG_MIN'], double: ['DBL_MAX', 'DBL_MIN'], float: ['FLT_MAX', 'FLT_MIN'], char: ['CHAR_MAX', 'CHAR_MIN'], short: ['SHRT_MAX', 'SHRT_MIN'] };
  const MAN = 'fixed|scientific|defaultfloat|left|right|hex|dec|oct|boolalpha|noboolalpha|showpos|noshowpos|uppercase|nouppercase|showbase|noshowbase|flush|ends';
  self.__zbLibPre = (code, m) => {
    const eds = [], put = (x, t) => eds.push([x.index, x.index + x[0].length, t]);
    const own = n => new RegExp('\\b(?:(?!return\\b|else\\b|case\\b)[A-Za-z_]\\w*\\s+|(?:int|long|short|char|float|double|bool|string|auto|void|unsigned)\\s*[*&][\\s*&]*)' + n + '\\s*(?:[=;,\\[({)])').test(m);
    self.__zbIds = new Set(m.match(/[A-Za-z_]\w*/g) || []); self.__zbInc = self.ZLib.inc(code.replace(/<bits>/, '<bits/stdc++.h>'));
    for (const x of m.matchAll(/(?<![\w.])[A-Z][A-Z_\d]+\b/g)) if (Object.prototype.hasOwnProperty.call(K, x[0]) && !own(x[0])) put(x, K[x[0]]);
    for (const x of m.matchAll(/\bnumeric_limits\s*<\s*((?:long\s+)?\w+)\s*>\s*::\s*(max|min|lowest|epsilon)\s*\(\s*\)/g)) { const t = LIM[x[1].replace(/\s+/g, ' ')]; if (t && !(x[1] === 'long' && x[2] === 'max')) put(x, x[2] === 'epsilon' ? K[x[1] === 'float' ? 'FLT_EPSILON' : 'DBL_EPSILON'] : x[2] === 'max' ? K[t[0]] : x[2] === 'lowest' && /double|float/.test(x[1]) ? '(-' + K[t[0]] + ')' : K[t[1]]); }
    for (const x of m.matchAll(/\btime\s*\(\s*(?:NULL|nullptr|0)\s*\)/g)) put(x, 'time(0)');
    for (const x of m.matchAll(/\b(?:time_t|clock_t)\b/g)) if (!own(x[0])) put(x, 'long');
    // max({a, b, c}) → max(a, max(b, c))
    for (const x of m.matchAll(/\b(max|min)\s*\(\s*\{([^{};]*)\}\s*\)/g)) {
      const a = x.index + x[0].indexOf('{') + 1, L = []; let d = 0, p = 0; for (let i = 0; i <= x[2].length; i++) { const c = x[2][i]; if (c === undefined || (c === ',' && !d)) { L.push(code.slice(a + p, a + i).trim()); p = i + 1; } else if ('(['.includes(c)) d++; else if (')]'.includes(c)) d--; }
      if (L.length > 1) put(x, L.reduceRight((r, y) => x[1] + '(' + y + ', ' + r + ')'));
    }
    for (const x of m.matchAll(/\b(max|min|gcd|lcm)\s*<\s*(?:long\s+)?\w+\s*>\s*(?=\()/g)) put(x, x[1]);
    // cout.precision(3); → cout << __zbprec(3);
    for (const x of m.matchAll(/\b(cout|cerr)\s*\.\s*(precision|width|fill)\s*(?=\(\s*[^\s)])/g)) put(x, x[1] + ' << __zb' + x[2]);
    for (const x of m.matchAll(/\b(cout|cerr)\s*\.\s*(setf|unsetf)\s*\(\s*(?:ios|ios_base)\s*::\s*(fixed|scientific|left|right|hex|dec|oct|boolalpha|showpos|uppercase|showbase)\s*(?:,[^()]*)?\)/g)) put(x, x[1] + ' << ' + (x[2] === 'unsetf' ? (/fixed|scientific/.test(x[3]) ? 'defaultfloat' : /hex|oct/.test(x[3]) ? 'dec' : 'no' + x[3]) : x[3]));
    for (const x of m.matchAll(/\b(cout|cerr)\s*\.\s*flush\s*\(\s*\)/g)) put(x, x[1] + ' << flush');
    self.__zbMan = new Set([...m.matchAll(new RegExp('<<\\s*(?:std\\s*::\\s*)?(' + MAN + ')\\b(?=\\s*(?:<<|;))', 'g'))].map(x => x[1]).concat([...m.matchAll(/\b(?:setf|unsetf)\s*\(\s*ios\w*\s*::\s*(\w+)/g)].flatMap(x => [x[1], 'no' + x[1], 'dec', 'defaultfloat'])).concat(/flush\s*\(/.test(m) ? ['flush'] : []).filter(n => !new RegExp('\\b(?:int|long|double|float|char|bool|string|auto|short|unsigned)\\b[^;{}()]*?\\b' + n + '\\s*[=;,\\[]').test(m)));
    return eds;
  };

  // veliki cijeli brojevi (64 bita) bez zaokruženih nula: 9223372036854775807
  self.__zbInt = v => (typeof v === 'number' && Math.abs(v) > 9007199254740991 && Number.isFinite(v) ? (v >= 9223372036854775807 && v < 1e19 ? '9223372036854775807' : BigInt(v).toString()) : v.toString());
  // zamjena ili dodavanje funkcije; ime koje program sam definira ostaje njegovo
  const def = (rt, n, f, t) => { if (self.__zbOwn && self.__zbOwn.has(n)) return; const g = rt.types[rt.getTypeSignature('global')]; if (g && g.handlers) delete g.handlers[n]; if (rt.scope[0].variables) delete rt.scope[0].variables[n]; rt.regFunc(f, 'global', n, ['?'], t); };
  const chp = (rt, x, w) => { if (!x || !x.v || !Array.isArray(x.v.target)) rt.raiseException(w + ': očekuje se niz znakova (char[])'); return x.v; };
  const cstr = (rt, x, w) => { const v = chp(rt, x, w), T = v.target; let i = v.position || 0, s = ''; for (; i < T.length && T[i].v !== 0; i++) s += String.fromCharCode(T[i].v); if (i >= T.length) rt.raiseException(w + ": niz znakova nema '\\0' na kraju"); return s; };
  const at = (rt, x, k) => rt.val(rt.arrayPointerType(rt.charTypeLiteral, x.v.target.length), rt.makeArrayPointerValue(x.v.target, k));
  const NUL = rt => rt.val(rt.normalPointerType(rt.charTypeLiteral), rt.nullPointerValue);
  const L = {
    cmath(rt) {
      const D = rt.doubleTypeLiteral, I = rt.intTypeLiteral, B = rt.boolTypeLiteral, f = (n, g, t) => def(rt, n, (r, _, ...a) => rt.val(t || D, g(...a.map(x => x.v))), t || D);
      f('fmax', Math.max); f('fmin', Math.min); f('fdim', (a, b) => Math.max(a - b, 0)); f('exp2', x => 2 ** x); f('expm1', Math.expm1); f('log1p', Math.log1p); f('asinh', Math.asinh); f('acosh', Math.acosh); f('atanh', Math.atanh);
      f('remainder', (a, b) => { const q = a / b, t = Math.abs(q % 1) === 0.5 ? 2 * Math.round(q / 2) : Math.round(q); return a - t * b; });
      f('copysign', (a, b) => Math.abs(a) * (b < 0 || Object.is(b, -0) ? -1 : 1)); f('isnan', x => (Number.isNaN(x) ? 1 : 0), B); f('isinf', x => (Math.abs(x) === Infinity ? 1 : 0), B); f('isfinite', x => (Number.isFinite(x) ? 1 : 0), B); f('signbit', x => (x < 0 || Object.is(x, -0) ? 1 : 0), B);
      const rn = x => Math.sign(x) * Math.round(Math.abs(x)); f('lround', rn, I); f('llround', rn, rt.longlongTypeLiteral || I); f('lrint', x => (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x)), I);
      const gam = x => { if (Number.isInteger(x) && x > 0 && x < 171) { let r = 1; for (let i = 2; i < x; i++) r *= i; return r; } if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gam(1 - x)); x--; const g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; let a = g[0]; for (let i = 1; i < 9; i++) a += g[i] / (x + i); const t = x + 7.5; return Math.sqrt(2 * Math.PI) * t ** (x + 0.5) * Math.exp(-t) * a; };
      f('tgamma', gam); f('lgamma', x => Math.log(Math.abs(gam(x)))); L.abs(rt);
    },
    abs(rt) { const g = (r, _, x) => rt.val(rt.isFloatType(x.t) ? rt.doubleTypeLiteral : /long/.test(x.t.name || '') ? x.t : rt.intTypeLiteral, Math.abs(x.v)); for (const n of ['abs', 'labs', 'llabs']) def(rt, n, g, rt.intTypeLiteral); },
    cctype(rt) { const I = rt.intTypeLiteral, f = (n, g) => def(rt, n, (r, _, x) => rt.val(I, g(x.v) ? 1 : 0), I); f('ispunct', c => c > 32 && c < 127 && !/[A-Za-z0-9]/.test(String.fromCharCode(c))); f('isgraph', c => c > 32 && c < 127); f('isprint', c => c > 31 && c < 127); f('isblank', c => c === 32 || c === 9); },
    cstring(rt) {
      const I = rt.intTypeLiteral, V = rt.voidTypeLiteral, C = rt.normalPointerType(rt.charTypeLiteral), ix = (n, g) => def(rt, n, (r, _, a, b) => { const s = cstr(rt, a, n), k = g(s, b); return k < 0 ? NUL(rt) : at(rt, a, (a.v.position || 0) + k); }, C);
      ix('strchr', (s, c) => (c.v ? s.indexOf(String.fromCharCode(c.v)) : s.length)); ix('strrchr', (s, c) => (c.v ? s.lastIndexOf(String.fromCharCode(c.v)) : s.length));
      ix('strstr', (s, t) => s.indexOf(cstr(rt, t, 'strstr'))); ix('strpbrk', (s, t) => { const z = cstr(rt, t, 'strpbrk'); return [...s].findIndex(c => z.includes(c)); });
      const wr = (a, k, s, w) => { const T = a.v.target; if (k + s.length >= T.length) rt.raiseException(w + ': tekst ne stane u polje od ' + T.length + ' znakova'); [...s].forEach((c, i) => { T[k + i].v = c.charCodeAt(0); }); T[k + s.length].v = 0; };
      def(rt, 'strncat', (r, _, a, b, n) => { const s = cstr(rt, a, 'strncat'); wr(a, (a.v.position || 0) + s.length, cstr(rt, b, 'strncat').slice(0, n.v), 'strncat'); return a; }, C);
      let tk = null; def(rt, 'strtok', (r, _, a, b) => {
        if (a.v && Array.isArray(a.v.target)) tk = { a, k: a.v.position || 0 }; if (!tk) return NUL(rt);
        const d = cstr(rt, b, 'strtok'), T = tk.a.v.target, isD = c => d.includes(String.fromCharCode(c)); let k = tk.k; while (T[k] && T[k].v && isD(T[k].v)) k++;
        if (!T[k] || !T[k].v) { tk = null; return NUL(rt); } const s = k; while (T[k] && T[k].v && !isD(T[k].v)) k++; const e = !T[k] || !T[k].v; if (T[k]) T[k].v = 0; const p = at(rt, tk.a, s); tk = e ? null : { a: tk.a, k: k + 1 }; return p;
      }, C);
      // mem…: broj bajtova → broj elemenata
      // matrica: redci su polja unutar polja, a u memoriji stoje jedan iza drugoga
      const flat = (x, w) => { const v = chp(rt, x, w), row = c => c && c.t && c.t.ptrType === 'array' && c.v && Array.isArray(c.v.target); if (!row(v.target[0])) return x; const T = [], go = c => { if (row(c)) c.v.target.forEach(go); else T.push(c); }; v.target.slice(v.position || 0).forEach(go); return { v: { target: T, position: 0 } }; };
      const cnt = (x, n, w) => { const T = chp(rt, x, w).target, k = x.v.position || 0; if (!T[k]) return 0; if (T[k].t.type !== 'primitive') return Math.round(n.v / 8); const z = Math.round(n.v / rt.getSizeByType(T[k].t)); if (k + z > T.length) rt.raiseException(w + ': izlaz izvan polja duljine ' + T.length); return z; };
      def(rt, 'memset', (r, _, a0, c, n) => { const a = flat(a0, 'memset'), z = cnt(a, n, 'memset'), T = a.v.target, k = a.v.position || 0, b = c.v & 255; for (let i = k; i < k + z; i++) { const t = T[i].t; if (t.type !== 'primitive') { if (b) rt.raiseException('memset: samo vrijednost 0'); T[i].v = rt.nullPointerValue || T[i].v; continue; } const s = rt.getSizeByType(t); T[i].v = rt.isFloatType(t) ? (b ? NaN : 0) : s === 1 ? (b > 127 && !/unsigned|bool/.test(t.name) ? b - 256 : b) : s === 4 ? (b * 0x01010101) | 0 : b === 255 ? -1 : b * 0x01010101; } return a0; }, V);
      const cp = w => (r, _, a0, b0, n) => { const a = flat(a0, w), b = flat(b0, w), z = cnt(b, n, w); cnt(a, n, w); const vs = b.v.target.slice(b.v.position || 0, (b.v.position || 0) + z).map(x => x.v); vs.forEach((x, i) => { a.v.target[(a.v.position || 0) + i].v = x; }); return a0; };
      def(rt, 'memcpy', cp('memcpy'), V); def(rt, 'memmove', cp('memmove'), V);
      def(rt, 'memcmp', (r, _, a, b, n) => { const z = cnt(a, n, 'memcmp'); for (let i = 0; i < z; i++) { const x = a.v.target[(a.v.position || 0) + i].v, y = (b.v.target[(b.v.position || 0) + i] || {}).v; if (x !== y) return rt.val(I, x < y ? -1 : 1); } return rt.val(I, 0); }, I);
    },
    cstdlib(rt) {
      L.abs(rt); const I = rt.intTypeLiteral, D = rt.doubleTypeLiteral, num = (n, g, t) => def(rt, n, (r, _, a, e, b) => { const [v, k] = g(cstr(rt, a, n), b ? b.v : 10); if (e && e.v && e.v.target && !Array.isArray(e.v.target)) e.v.target.v = at(rt, a, (a.v.position || 0) + k).v; return rt.val(t, v); }, t);
      const int = (s, b) => { const m = (b === 16 ? /^\s*[-+]?(?:0[xX])?[0-9a-fA-F]+/ : b === 8 ? /^\s*[-+]?[0-7]+/ : b === 2 ? /^\s*[-+]?[01]+/ : /^\s*[-+]?\d+/).exec(s); return m ? [parseInt(m[0], b || 10), m[0].length] : [0, 0]; };
      num('strtol', int, I); num('strtoll', int, I); num('atoll', int, I); num('strtod', s => { const m = /^\s*[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(s); return m ? [parseFloat(m[0]), m[0].length] : [0, 0]; }, D);
      def(rt, 'system', () => rt.val(I, 0), I);
    },
    cstdio(rt) {
      def(rt, '__zblm', (r, _, x) => rt.val(rt.longTypeLiteral, x.v ? -9223372036854775808 : 9223372036854775807), rt.longTypeLiteral);
      // snprintf(s, n, "%d", x): kao sprintf, ali najviše n - 1 znakova
      def(rt, 'snprintf', (r, _, s, n, ...a) => {
        if (!n.v && (!s.v || !Array.isArray(s.v.target))) return rt.val(rt.intTypeLiteral, rt.getStringFromCharArray(self.__zbFmtC(...a)).length); // snprintf(NULL, 0, …): samo duljina
        const T = chp(rt, s, 'snprintf').target, k = s.v.position || 0, b = self.__zbFmtC(...a);
        const t = rt.getStringFromCharArray(b), z = t.slice(0, Math.max(0, n.v - 1)); if (n.v > 0) { if (k + z.length >= T.length) rt.raiseException('snprintf: tekst ne stane u polje od ' + T.length + ' znakova'); [...z].forEach((c, i) => { T[k + i].v = c.charCodeAt(0); }); T[k + z.length].v = 0; }
        return rt.val(rt.intTypeLiteral, t.length);
      }, rt.intTypeLiteral);
    },
    ctime(rt) { const T = rt.longTypeLiteral; const t0 = performance.now(); def(rt, 'clock', () => rt.val(T, Math.round((performance.now() - t0) * 1000)), T); },
    cassert(rt) { def(rt, 'assert', (r, _, x) => { if (!x.v) rt.raiseException('assert: uvjet nije ispunjen'); }, rt.voidTypeLiteral); },
    string(rt) {
      const S = x => self.__zbStrOf(rt, x), num = (n, g, t) => def(rt, n, (r, _, x) => { const s = S(x), v = g(s); if (Number.isNaN(v)) rt.raiseException(n + ': „' + s + '” nije broj'); return rt.val(t, v); }, t);
      num('stol', s => parseInt(s, 10), rt.longTypeLiteral); num('stoll', s => parseInt(s, 10), rt.longTypeLiteral); num('stoul', s => parseInt(s, 10), rt.longTypeLiteral); num('stof', parseFloat, rt.doubleTypeLiteral);
    },
    // cout << fixed << setw(5) << left …
    man(rt, setters) {
      if (!rt.__zbM) {
        const T = rt.__zbM = rt.newClass('zbmanip', []);
        const use = function (M) {
          const c = this.c, t = M.t, prim = rt.isPrimitiveType(t); let y = null, num = false;
          if (prim && t.name.indexOf('char') >= 0) { if (M.v === 10 || M.v === 13) return M; y = String.fromCharCode(M.v); }
          else if (prim && t.name === 'bool') y = c.ba ? (M.v ? 'true' : 'false') : M.v ? '1' : '0';
          else if (prim && rt.isFloatType(t)) { num = true; const v = M.v, p = c.p; y = !Number.isFinite(v) ? (Number.isNaN(v) ? 'nan' : v < 0 ? '-inf' : 'inf') : c.f ? v.toFixed(Math.min(100, p === undefined ? 6 : p)) : c.s ? v.toExponential(p === undefined ? 6 : p).replace(/e([+-])(\d)$/, 'e$10$2') : self.__zbFmtG(v, p === undefined ? 6 : p || 1); if (c.sp && !/^[-n]/.test(y)) y = '+' + y; if (c.u) y = y.toUpperCase(); }
          else if (prim) { num = true; const v = M.v; if (c.b === 10 || c.b === undefined) y = (c.sp && v >= 0 ? '+' : '') + self.__zbInt(v); else { const n = rt.getSizeByType(t) * 8; y = BigInt.asUintN(n, BigInt(v)).toString(c.b); if (c.u) y = y.toUpperCase(); if (c.sb && v) y = (c.b === 16 ? (c.u ? '0X' : '0x') : '0') + y; } }
          else if (rt.isStringType(M)) y = rt.getStringFromCharArray(M);
          else if (t && t.type === 'class' && t.name === 'string') y = M.v.a.map(q => String.fromCharCode(q.v)).join('');
          else return M;
          if (c.w) { const f = c.fl || ' '; y = c.l ? y.padEnd(c.w, f) : y.padStart(c.w, f); c.w = 0; }
          return rt.makeCharArrayFromString(y);
        };
        rt.regOperator((r, o, x) => { if (!o.manipulators || !o.manipulators.zb) o.manipulators = { zb: true, c: {}, use }; x.v.f(o.manipulators.c); return o; }, rt.simpleType('ostream'), '<<', [T], rt.simpleType('ostream'));
        const M1 = { fixed: c => { c.f = true; c.s = false; }, scientific: c => { c.s = true; c.f = false; }, defaultfloat: c => { c.f = c.s = false; }, left: c => { c.l = true; }, right: c => { c.l = false; }, hex: c => { c.b = 16; }, dec: c => { c.b = 10; }, oct: c => { c.b = 8; }, boolalpha: c => { c.ba = true; }, noboolalpha: c => { c.ba = false; }, showpos: c => { c.sp = true; }, noshowpos: c => { c.sp = false; }, uppercase: c => { c.u = true; }, nouppercase: c => { c.u = false; }, showbase: c => { c.sb = true; }, noshowbase: c => { c.sb = false; }, flush() {}, ends() {} };
        for (const n in M1) if (self.__zbMan && self.__zbMan.has(n)) rt.scope[0].variables[n] = { t: T, v: { name: n, members: {}, f: M1[n] }, left: false };
        L.set(rt, { __zbprecision: 'p', __zbwidth: 'w', __zbfill: 'fl' });
      }
    },
    set(rt, names) { for (const n in names) { const k = names[n]; def(rt, n, (r, _, x) => ({ t: rt.__zbM, v: { name: n, members: {}, f(c) { c[k] = k === 'fl' ? String.fromCharCode(x.v) : x.v; } }, left: false }), rt.__zbM); } }
  };
  self.__zbLibs = () => {
    const J = self.JSCPP.includes, wrap = (k, f) => { const o = J[k], ld = o ? o.load : () => {}; J[k] = { load(rt) { const r = ld.apply(o || this, arguments); f(rt); return r; } }; };
    wrap('cmath', L.cmath); wrap('cctype', L.cctype); wrap('cstring', L.cstring); wrap('cstdlib', L.cstdlib); wrap('ctime', L.ctime); wrap('cstdio', L.cstdio); wrap('cassert', L.cassert); wrap('iostream', rt => { if (rt.__zbLb) return; rt.__zbLb = true; if (rt.__zbStrT) L.string(rt); L.man(rt); if (self.__zbInc.has('fstream')) J.fstream.load(rt); for (const h of ['cstdlib', 'ctime', 'cctype', 'cstdio']) if (!self.__zbInc.has(h) && self.ZLib.H[h].split(' ').some(n => n !== 'remove' && self.__zbIds.has(n))) { rt.config.loadedLibraries.push(h); J[h].load(rt); } def(rt, '__zblm', (r, _, x) => rt.val(rt.longTypeLiteral, x.v ? -9223372036854775808 : 9223372036854775807), rt.longTypeLiteral); });
    J.iomanip = { load(rt) { J.iostream.load(rt); L.set(rt, { setprecision: 'p', setw: 'w', setfill: 'fl', setbase: 'b' }); } };
    for (const k of ['climits', 'cfloat', 'cstdint', 'limits']) if (!J[k]) J[k] = { load() {} };
    // #include <bits/stdc++.h>: sve biblioteke
    J.bits = { load(rt) { for (const k of ['iostream', 'fstream', 'iomanip', 'cmath', 'cctype', 'cstring', 'cstdio', 'cstdlib', 'ctime', 'cassert', 'utility', 'algorithm', 'vector', 'numeric']) if (J[k] && !rt.config.loadedLibraries.includes(k)) { rt.config.loadedLibraries.push(k); J[k].load(rt); } } };
    const N = { ...self.ZLib.CN, cstdint: 'stdint.h' }; for (const k in N) J[N[k]] = J[k];
  };

  /* poruke */
  const Q = s => '„' + s + '”';
  const dist = (a, b) => { const D = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) D[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1); } return D[a.length][b.length]; };
  const KEY = new Set('if else while for do switch case break continue return int char float double void bool long short unsigned signed const auto true false struct class using namespace std include default sizeof new delete NULL nullptr main typedef template typename static public private this operator enum goto define'.split(' '));
  const near = (n, L) => { let b = null, d = n.length < 4 ? 2 : n.length < 7 ? 2 : 3; for (const x of L) if (x !== n) { const k = x.toLowerCase() === n.toLowerCase() ? 0.5 : dist(n, x); if (k < d) { d = k; b = x; } } return b; };
  const names = code => new Set((maskC(code).replace(/^[ \t]*#(?!\s*define).*$/gm, '').match(/[A-Za-z_]\w*/g) || []).filter(x => !KEY.has(x)));
  self.ZHint = {
    // nepoznato ime: biblioteka koja nedostaje ili slično ime iz programa
    unknown(n, code, lang) {
      const Z = self.ZLib, h = Object.prototype.hasOwnProperty.call(Z.of, n) ? Z.of[n] : null, I = Z.inc(code), hn = x => (lang === 'c' ? Z.CN[x] || x : x);
      if (h && !I.has(h) && !(lang === 'cpp' && I.has('iostream') && /^c(?:stdlib|time|ctype|stdio)$/.test(h))) return 'Ime ' + Q(n) + ' nije poznato: dodaj #include <' + hn(h) + '>.';
      const all = names(code); all.delete(n); const L = Object.keys(Z.of).filter(x => x.length > 2 && I.has(Z.of[x])), b = near(n, [...all].filter(x => x.length > 1)) || (n.length > 3 ? near(n, L) : null);
      return 'Ime ' + Q(n) + ' nije deklarirano.' + (b ? ' Misliš li ' + Q(b) + '?' : '');
    },
    msg(s, code, lang) {
      return String(s).replace(/variable (\w+) does not exist/, (w, n) => this.unknown(n, code, lang))
        .replace(/cannot find library: ([\w.\/]+)/, (w, n) => { const b = near(n, Object.keys(self.JSCPP.includes).filter(x => (lang === 'c' ? /\.h$/.test(x) : !/\.h$/.test(x) || /\.h$/.test(n)) && x !== 'foo')); return 'Biblioteka <' + n + '> nije podržana.' + (b ? ' Misliš li <' + b + '>?' : ''); })
        .replace(/no method (\w+) in \$global accepts (.*)/, (w, n, a) => 'Funkcija ' + Q(n) + ' ne prima ' + (a.trim() ? 'ovakve argumente (' + a.trim().replace(/,/g, ', ') + ')' : 'poziv bez argumenata') + '.')
        .replace(/variable (\w+) already defined|redefinition of variable (\w+)/, (w, a, b) => 'Ime ' + Q(a || b) + ' je već deklarirano.');
    },
    // ime koje se u programu pojavljuje samo jednom, a vrlo je slično deklariranom: vjerojatno krivo napisano
    typo(code, lang) {
      const m = maskC(code).replace(/^[ \t]*#.*$/gm, x => ' '.repeat(x.length)), T = [...m.matchAll(/[A-Za-z_]\w*|\d[\w.]*|->|::|<<|>>|\S/g)], cnt = new Map();
      if (/^[ \t]*#[ \t]*define/m.test(code) || /\b(?:enum|goto|class|template)\b/.test(m)) return null;
      for (const t of T) cnt.set(t[0], (cnt.get(t[0]) || 0) + 1);
      for (let i = 0; i < T.length; i++) {
        const n = T[i][0], p = (T[i - 1] || [''])[0], x = (T[i + 1] || [''])[0];
        if (!/^[A-Za-z_]/.test(n) || n.length < 4 || cnt.get(n) > 1 || KEY.has(n) || Object.prototype.hasOwnProperty.call(self.ZLib.of, n)) continue;
        if (!/^(?:[;{}(\[+\-\/%!<>|?)=]|<<|>>|return)$/.test(p) || /^[A-Za-z_*&:{}]/.test(x) || x === '::' || (x === '<' && p !== '(')) continue;
        if (p === '>' && !/^[;)=<>+\-\/%!|?]/.test(x)) continue;
        const b = near(n, [...cnt.keys()].filter(y => /^[A-Za-z_]\w{2,}$/.test(y) && !KEY.has(y) && cnt.get(y) > 0 && new RegExp('\\b(?!return\\b|else\\b)[A-Za-z_][\\w>]*[\\s*&>]+' + y + '\\s*[=;,()\\[{:]').test(m)));
        if (!b || dist(n, b) > (n.length > 7 ? 2 : 1)) continue;
        const pre = code.slice(0, T[i].index).split('\n'), c = pre[pre.length - 1].length;
        return { l: pre.length, c, c2: c + n.length, msg: 'Ime ' + Q(n) + ' nije deklarirano. Misliš li ' + Q(b) + '?' };
      }
      return null;
    }
  };
})();
