/* Zapisi brojeva (0x1F, 0b1011, 017, 1_000) i oblici ispisa i unosa (printf i scanf) u svim jezicima.
   Omotač oko svih prijevoda: oblik koji pojedini jezik nema na isti način (%x, %+d, %e, %2d%3d, %d:%d …) u izvornom programu
   zamijeni pozivom zfa1(x) (tekst) odnosno zia1() (učitana vrijednost), a poslije prijevoda upiše zapis ciljnog jezika.
   ZObl.fmt i ZObl.rd izvode iste oblike u pseudokodu. */
(() => {
const ID = '[\\p{L}_$][\\p{L}\\p{N}_$]*', L0 = l => (l === 'ps' ? 'pseudo' : l), fail = (m, l) => { throw new Error(m + (l ? ' (redak ' + l + ')' : '')); };

/* ---------- izvođenje jednog oblika (kao u C-u) ---------- */
const SPEC = /%([-+ #0]*)(\*|\d+)?(?:\.(\*|\d*))?(hh|h|ll|l|L|z|j|t)?([diuxXobeEfFgGsc%])/;
const pSpec = s => { const m = new RegExp('^' + SPEC.source + '$').exec(s); if (!m) return null; const S = { fl: [...new Set(m[1])].join(''), w: m[2], p: m[3] === '' ? '0' : m[3], len: m[4] || '', c: m[5] === 'i' ? 'd' : m[5] }; return S; };
const e2 = (s, up) => { s = s.replace(/e([+-])(\d)$/, 'e$10$2'); return up ? s.toUpperCase() : s; };
const fmt1 = (S, x, w, p) => {
  const has = c => S.fl.includes(c); if (S.w !== '*') w = S.w === undefined ? 0 : +S.w; if (S.p !== '*') p = S.p === undefined ? undefined : +S.p; let left = has('-'), sg = '', t; if (w < 0) { left = true; w = -w; } if (p < 0) p = undefined;
  const num = () => { let v = typeof x === 'string' && x.length === 1 && !/\d/.test(x) ? x.charCodeAt(0) : x === true ? 1 : x === false ? 0 : Number(x); return v; };
  if (S.c === 's') { t = String(x); if (p !== undefined) t = t.slice(0, p); }
  else if (S.c === 'c') t = typeof x === 'number' ? String.fromCharCode(x) : String(x).slice(0, 1);
  else if (/[duxXob]/.test(S.c)) {
    let v = Math.trunc(num()), n = v < 0; if (S.c === 'd') t = String(Math.abs(v)); else { if (n) v += v >= -(2 ** 31) ? 2 ** 32 : 0; n = false; t = v < 0 ? BigInt.asUintN(64, BigInt(v)).toString({ x: 16, X: 16, o: 8, u: 10, b: 2 }[S.c]) : v.toString({ x: 16, X: 16, o: 8, u: 10, b: 2 }[S.c]); }
    if (p !== undefined) t = t.padStart(p, '0'); if (S.c === 'X') t = t.toUpperCase(); if (has('#') && v) sg = S.c === 'o' ? '0' : /[xXb]/.test(S.c) ? '0' + S.c : ''; if (S.c === 'd') sg = n ? '-' : has('+') ? '+' : has(' ') ? ' ' : '';
  } else {
    const v = num(), n = v < 0 || Object.is(v, -0), a = Math.abs(v), g = /g/i.test(S.c); let q = p === undefined ? 6 : p; if (g && q === 0) q = 1; sg = n ? '-' : has('+') ? '+' : has(' ') ? ' ' : '';
    if (!isFinite(a)) t = isNaN(a) ? 'nan' : 'inf'; else if (/f/i.test(S.c)) t = a.toFixed(q); else if (!g) t = e2(a.toExponential(q), S.c === 'E'); else { const E = a === 0 ? 0 : +a.toExponential(q - 1).split('e')[1], z = s => (has('#') || !/\./.test(s) ? s : s.replace(/\.?0+$/, '')); if (E < -4 || E >= q) { const [m, x2] = a.toExponential(q - 1).split('e'); t = e2(z(m) + 'e' + x2, S.c === 'G'); } else t = z(a.toFixed(Math.max(0, q - 1 - E))); }
  }
  if (sg.length + t.length < w) { if (left) t = (sg + t).padEnd(w); else if (has('0') && !/[sc]/.test(S.c) && !(p !== undefined && /[duxXo]/.test(S.c))) t = sg + t.padStart(w - sg.length, '0'); else t = (sg + t).padStart(w); return t; }
  return sg + t;
};
// oblik("%5.2f kn", x): tekst s jednom ili više vrijednosti
const fmt = (f, ...a) => String(f).replace(new RegExp(SPEC.source, 'g'), m => { const S = pSpec(m); if (S.c === '%') return '%'; const w = S.w === '*' ? a.shift() : 0, p = S.p === '*' ? a.shift() : 0; if (!a.length) throw new Error('oblik: nedostaje vrijednost za ' + m); return fmt1(S, a.shift(), w, p); });

/* ---------- oblici unosa ---------- */
const RSP = /\s+|%%|%(\*?)(\d*)(hh|h|ll|l|L|z)?([dioxXuefgEGcs]|\[\^?\]?[^\]]*\])|[^\s]/g;
const inSet = (set, ch) => { let s = set.slice(1, -1), n = s[0] === '^'; if (n) s = s.slice(1); let r = false; for (let i = 0; i < s.length; i++) if (s[i + 1] === '-' && i + 2 < s.length) { if (ch >= s[i] && ch <= s[i + 2]) r = true; i += 2; } else if (s[i] === ch) r = true; return n ? !r : r; };
// IO: { get buf, set buf, more() } → { s: vrijednosti, end: kraj ulaza prije prve }
const rd = (f, IO) => {
  const R = [], T = [...f.matchAll(RSP)]; let any = false; const ws = () => { for (;;) { IO.buf = IO.buf.replace(/^\s+/, ''); if (IO.buf !== '') return true; if (!IO.more()) return false; } }, one = () => IO.buf !== '' || IO.more();
  for (let i = 0; i < T.length; i++) {
    const t = T[i]; if (/^\s/.test(t[0])) { if (i < T.length - 1) ws(); else IO.buf = IO.buf.replace(/^\s+/, ''); continue; }
    if (!t[4]) { if (t[0] === '%%') { ws(); } if (!one()) return { s: R, end: !any }; if (IO.buf[0] !== (t[0] === '%%' ? '%' : t[0])) return { s: R, end: false }; IO.buf = IO.buf.slice(1); continue; }
    const c = t[4], n = t[2] ? +t[2] : c === 'c' ? 1 : 1e9; if (/^[c[]/.test(c) ? !one() : !ws()) return { s: R, end: !any };
    if (c === 'c') while (IO.buf.length < n && IO.more());
    const b = IO.buf.slice(0, n); let m;
    if (c === 'c') m = b; else if (c[0] === '[') { let k = 0; for (;;) { while (k < IO.buf.length && k < n && inSet(c, IO.buf[k])) k++; if (k < IO.buf.length || k >= n || !IO.more()) break; } m = IO.buf.slice(0, k); }
    else m = (/[di]/.test(c) && c === 'd' || c === 'u' ? /^[-+]?\d+/ : c === 'i' ? /^[-+]?(?:0[xX][\da-fA-F]+|0[bB][01]+|\d+)/ : /[xX]/.test(c) ? /^[-+]?(?:0[xX](?=[\da-fA-F]))?[\da-fA-F]+/ : c === 'o' ? /^[-+]?[0-7]+/ : c === 's' ? /^\S+/ : /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/).exec(b);
    if (m && typeof m !== 'string') m = m[0]; if (!m) return { s: R, end: false }; IO.buf = IO.buf.slice(m.length); any = true; if (t[1]) continue;
    if (/[xXoi]/.test(c) && c.length === 1) { const g = m[0] === '-', d = m.replace(/^[-+]/, ''), B = /[xX]/.test(c) ? 16 : c === 'o' ? 8 : /^0[xX]/.test(d) ? 16 : /^0[bB]/.test(d) ? 2 : /^0\d/.test(d) ? 8 : 10; m = String((g ? -1 : 1) * parseInt(d.replace(B === 16 ? /^0[xX]/ : B === 2 ? /^0[bB]/ : /^/, ''), B)); }
    R.push(m);
  }
  return { s: R, end: false };
};

/* ---------- čitač: tekstovi, komentari i izrazi unutar f"…{x}…" ---------- */
// M je iste duljine kao kod: tekst je \u0001, komentar razmak, a vitice izraza u tekstu \u0002 i \u0003
const lx = (code, l) => {
  const M = [...Array(code.length)].map((_, i) => code[i]), S = [], n = code.length, bl = (a, b, c) => { for (; a < b; a++) if (M[a] !== '\n') M[a] = c; };
  const str = (i, end, o) => { // od prvog znaka teksta do iza navodnika; o: { h: vitica izraza, esc }
    const s = { a: i, H: [] }; let k = i; while (k < n) {
      if (o.esc && code[k] === '\\') { bl(k, k + 2, '\u0001'); k += 2; continue; }
      if (code.startsWith(end, k) && !(o.vq && code[k + 1] === '"')) break; if (o.vq && code[k] === '"') { bl(k, k + 2, '\u0001'); k += 2; continue; }
      if (end.length === 1 && end !== '`' && !o.vq && code[k] === '\n') break;
      if (o.h && code.startsWith(o.h, k)) { if (o.h === '{' && code[k + 1] === '{') { bl(k, k + 2, '\u0001'); k += 2; continue; } const a = k; bl(k, k + o.h.length, '\u0002'); k = run(k + o.h.length, o.h === '{'); const b = k; if (code[k] === ':' || code[k] === ',' || code[k] === '!') { let d = 0; while (k < n && !(code[k] === '}' && !d) && code[k] !== '\n') { if (code[k] === '{') { d++; M[k] = '\u0001'; k++; const z = run(k, true); k = z; continue; } if (code[k] === '}') d--; M[k] = '\u0001'; k++; } } M[k] = '\u0003'; k++; s.H.push({ a, b, z: k, x: a + o.h.length }); continue; }
      if (M[k] !== '\n') M[k] = '\u0001'; k++; }
    s.b = k; if (code.startsWith(end, k)) { bl(k, k + end.length, '\u0001'); k += end.length; } s.z = k; S.push(s); return k; };
  // običan kod; u izrazu teksta staje na } : , ! na vrhu
  const run = (i, hole) => {
    let d = 0; while (i < n) {
      const c = code[i], c2 = code.slice(i, i + 2);
      if (hole !== undefined && !d) { if (c === '}') return i; if (hole && (c === ':' && c2 !== '::' || c === ',' && l === 'cs' || c === '!' && c2 !== '!=')) return i; }
      if (/[([{]/.test(c)) d++; else if (/[)\]}]/.test(c)) d--;
      if (l === 'py' ? c === '#' : c2 === '//') { let k = i; while (k < n && code[k] !== '\n') k++; bl(i, k, ' '); i = k; continue; }
      if (l !== 'py' && c2 === '/*') { let k = code.indexOf('*/', i + 2); k = k < 0 ? n : k + 2; bl(i, k, ' '); i = k; continue; }
      if (/[\d]/.test(c) && !/[\w.]/.test(code[i - 1] || ' ')) { const m = /^\d[\w.]*(?:'[\da-fA-F]+)*\w*/.exec(code.slice(i, i + 80)); i += m[0].length; if (/[eE]$/.test(m[0]) && !/^0[xX]/.test(m[0]) && /[-+]/.test(code[i])) i++; continue; }
      const pr = M => { let k = i; while (k && /[\w$@]/.test(code[k - 1])) k--; return code.slice(k, i); };
      if (c === '"' || c === "'" || c === '`' && l === 'js') {
        const p = pr(); let q = c, o = { esc: true };
        if (l === 'py') { if (code.substr(i, 3) === c + c + c) q = c + c + c; if (/^\w{0,2}$/.test(p)) { if (/f/i.test(p)) o.h = '{'; if (/r/i.test(p)) o.esc = false; } } else if (l === 'js') { if (c === '`') o.h = '${'; } else if (l === 'cs' && c === '"') { if (/\$/.test(p)) o.h = '{'; if (/@/.test(p)) { o.esc = false; o.vq = true; } }
        bl(i, i + q.length, '\u0001'); const at = i; i = str(i + q.length, q, o); S[S.length - 1].o = at; S[S.length - 1].q = q; S[S.length - 1].f = !!o.h; continue; }
      if (l === 'js' && c === '/' && /(?:^|[(,=:[!&|?{};\n]|\breturn)\s*$/.test(code.slice(Math.max(0, i - 12), i))) { let k = i + 1, b = false; while (k < n && code[k] !== '\n' && (b || code[k] !== '/')) { if (code[k] === '\\') k++; else if (code[k] === '[') b = true; else if (code[k] === ']') b = false; k++; } bl(i, k + 1, '\u0001'); i = k + 1; continue; }
      i++; }
    return i; };
  run(0); return { M: M.join(''), S };
};
const clo = (m, i) => { const o = m[i], c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (; i < m.length; i++) if (m[i] === o) d++; else if (m[i] === c && !--d) return i; return -1; };
const opn = (m, i) => { const c = m[i], o = { ')': '(', ']': '[', '}': '{' }[c]; let d = 0; for (; i >= 0; i--) if (m[i] === c) d++; else if (m[i] === o && !--d) return i; return -1; };
// argumenti između zagrada: [{ a, b, s }]
const argsOf = (code, m, o) => { const e = clo(m, o), A = []; if (e < 0) return null; let d = 0, q = o + 1; for (let i = o + 1; i <= e; i++) { const c = m[i]; if (i === e || c === ',' && !d) { let a = q, b = i; while (a < b && /\s/.test(code[a])) a++; while (b > a && /\s/.test(code[b - 1])) b--; if (b > a) A.push({ a, b, s: code.slice(a, b) }); q = i + 1; } else if (/[([{\u0002]/.test(c)) d++; else if (/[)\]}\u0003]/.test(c)) d--; } return { A, e }; };
const ordE = (x, y) => x[0] - y[0] || x[1] - y[1] || (y[3] || 0) - (x[3] || 0), edit = (code, E) => { E.sort(ordE); let r = '', p = 0; for (const [a, b, t] of E) { if (a < p) continue; r += code.slice(p, a) + t; p = b; } return r + code.slice(p); };
const lineOf = (c, i) => c.slice(0, i).split('\n').length;

/* ---------- zapisi brojeva ---------- */
const NUM = /(?<![\p{L}\p{N}_$.]|\d')(0[xX][\da-fA-F](?:['_]?[\da-fA-F])*|0[bB][01](?:['_]?[01])*|0[oO][0-7](?:_?[0-7])*|\d(?:['_]?\d)*)(?![\da-zA-Z_]*\p{L}[\p{L}\p{N}]*\()/gu;
const nums = (code, l) => {
  const { M } = lx(code, l), R = []; for (const x of M.matchAll(NUM)) {
    const t = x[1], nx = M.slice(x.index + t.length, x.index + t.length + 2), fl = /^(?:\.\d|\.(?![\w.])|[eE][-+\d])/.test(nx) && !/^0[xX]/.test(t), d = t.replace(/['_]/g, ''), sep = d !== t; let b = 10, D = t;
    if (/^0[xX]/.test(t)) { b = 16; D = t.slice(2); } else if (/^0[bB]/.test(t)) { b = 2; D = t.slice(2); } else if (/^0[oO]/.test(t)) { b = 8; D = t.slice(2); } else if (!fl && /^0[0-7]+$/.test(d) && /^(?:c|cpp|java|js|pseudo)$/.test(l)) { b = 8; D = t.slice(1); }
    if (l === 'pseudo' && b === 10 && sep) continue; let v; try { v = (b === 10 ? BigInt(d) : b === 8 ? BigInt('0o' + D.replace(/['_]/g, '')) : BigInt(d)).toString(); } catch { continue; }
    R.push({ a: x.index, b: x.index + t.length, t, v, B: b, D, sep, fl, sp: b !== 10 || sep || b === 10 && !fl && /^0\d/.test(d) }); }
  return R; };
// Java: 0xFFFFFFFF je -1
const dec = (x, l, code) => (l === 'java' && x.B !== 10 && BigInt(x.v) > 0x7FFFFFFFn && !/[lL]/.test(code[x.b] || '') ? '(' + BigInt.asIntN(32, BigInt(x.v)) + ')' : x.fl ? x.t.replace(/['_]/g, '') : x.v);
const plainN = (code, l) => { const N = nums(code, l); if (!N.some(x => x.sp)) return null; return { code: edit(code, N.filter(x => x.sp).map(x => [x.a, x.b, dec(x, l, code)])), N }; };
const show = (x, l) => { const s = /^(?:js|py|java|cs)$/.test(l) ? '_' : l === 'cpp' ? "'" : '', D = x.D.replace(/['_]/g, s); return x.B === 16 ? '0x' + D : x.B === 2 ? '0b' + D : x.B === 8 ? (l === 'cs' ? x.v : (/^(?:js|py)$/.test(l) ? '0o' : '0') + D) : D; };
const putN = (out, l, N) => {
  const V = new Set(N.filter(x => x.sp && x.v.length > 0).map(x => x.v)), A = N.filter(x => V.has(x.v)), B = nums(out, l).filter(x => V.has(x.v) && !x.sp && !x.fl), n = A.length, k = B.length; if (!k || n * k > 4e6) return out;
  const T = Array.from({ length: n + 1 }, () => new Uint16Array(k + 1)); for (let i = n - 1; i >= 0; i--) for (let j = k - 1; j >= 0; j--) T[i][j] = A[i].v === B[j].v ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  const E = [], P = new Set(A.filter(x => !x.sp).map(x => x.v)), F = new Map(A.filter(x => x.sp).map(x => [x.v, x])); let i = 0, j = 0; const put = (b, x) => { if (x && x.sp && !x.fl) E.push([b.a, b.b, show(x, l)]); }, left = b => { if (!P.has(b.v) && +b.v > 9) put(b, F.get(b.v)); };
  while (j < k) { if (i < n && A[i].v === B[j].v) { put(B[j], A[i]); i++; j++; } else if (i < n && T[i + 1][j] >= T[i][j + 1]) i++; else { left(B[j]); j++; } }
  return edit(out, E); };

/* ---------- pomoćne funkcije koje se dodaju u prijevod ---------- */
const ind = (s, n) => s.split('\n').map(x => (x ? '    '.repeat(n) + x : x)).join('\n');
const H = {
  js: { oblik: `// ispis prema obliku kao printf: oblik("%8.3e", x)
function oblik(f, x) {
    const [, z, w, p, c] = /%([-+ #0]*)(\\d*)(?:\\.(\\d+))?(\\w)/.exec(f);
    const n = p === undefined ? 6 : Number(p);
    let s = Math.abs(x);
    if (c === "d") {
        s = String(s);
    } else if (/[xXob]/.test(c)) {
        s = (x >>> 0).toString({ x: 16, X: 16, o: 8, b: 2 }[c]);
    } else if (c === "f") {
        s = s.toFixed(n);
    } else if (/e/i.test(c)) {
        s = s.toExponential(n);
    } else {
        // %g: najviše n znamenki, bez nula na kraju
        s = Number(s.toPrecision(n || 1));
        s = s !== 0 && (s < 0.0001 || s >= 10 ** (n || 1)) ? s.toExponential() : String(s);
    }
    s = s.replace(/e([+-])(\\d)$/, "e$10$2");
    if (/[XEG]/.test(c)) {
        s = s.toUpperCase();
    }
    let znak = z.includes("#") ? "0" + (c === "o" ? "" : c) : "";
    if (!/[xXob]/.test(c)) {
        znak = x < 0 ? "-" : z.includes("+") ? "+" : z.includes(" ") ? " " : "";
    }
    if (z.includes("-")) {
        return (znak + s).padEnd(w);
    }
    return z.includes("0") ? znak + s.padStart(w - znak.length, "0") : (znak + s).padStart(w);
}` },
  java: { oblikG: `// oblik %g kao u C-u: najviše n znamenki, bez nula na kraju
static String oblikG(double x, int n) {
    String s = String.format("%." + (n - 1) + "e", x);
    int e = Integer.parseInt(s.substring(s.indexOf('e') + 1));
    String kraj = "";
    if (x != 0 && (e < -4 || e >= n)) {
        kraj = s.substring(s.indexOf('e'));
        s = s.substring(0, s.indexOf('e'));
    } else {
        s = String.format("%." + Math.max(0, n - 1 - e) + "f", x);
    }
    if (s.contains(".")) {
        while (s.endsWith("0")) {
            s = s.substring(0, s.length() - 1);
        }
        if (s.endsWith(".")) {
            s = s.substring(0, s.length() - 1);
        }
    }
    return s + kraj;
}` },
  c: { binarni_zapis: `// binarni zapis broja s najmanje w znamenki
char *_string_binarni_zapis(unsigned int n, int w)
{
    static char t[4][100];
    static int k = 0;
    int i = 99;
    k = (k + 1) % 4;
    t[k][i] = '\\0';
    while (n > 0 || w > 0)
    {
        i--;
        t[k][i] = (char)('0' + n % 2);
        n /= 2;
        w--;
    }
    return t[k] + i;
}` },
  cpp: { binarni_zapis: `// binarni zapis broja s najmanje w znamenki
string binarni_zapis(unsigned int n, int w)
{
    string t = "";
    while (n > 0 || w > 0)
    {
        t = (n % 2 == 1 ? "1" : "0") + t;
        n /= 2;
        w--;
    }
    return t;
}`, oblik: `// ispis prema obliku kao printf: oblik("%8.3e", x)
template <typename T>
string oblik(const char *f, T x)
{
    char t[100];
    snprintf(t, 100, f, x);
    return t;
}` },
};
// ucitaj("…"): čita jednu vrijednost kao scanf; dijelovi se dodaju samo ako su potrebni
const RH = (l, U) => {
  const L = [], js = l === 'js', py = l === 'py', java = l === 'java', cs = l === 'cs', I = '    ';
  if (py) {
    L.push('# čita sljedeću vrijednost prema obliku kao scanf', '_ulaz = ""', '', '', 'def _ucitaj_redak():', I + 'global _ulaz', I + 'try:', I + I + '_ulaz += input() + "\\n"', I + I + 'return True', I + 'except EOFError:', I + I + 'return False', '', '',
      'def _znak_ide(vrsta, z, t):',
      ...(U.set ? [I + 'if vrsta[0] == "[":', I + I + 'ima = False', I + I + 'i = 2 if vrsta[1] == "^" else 1', I + I + 'while i < len(vrsta) - 1:', I + I + I + 'if vrsta[i + 1] == "-" and i + 2 < len(vrsta) - 1:', I + I + I + I + 'ima = ima or vrsta[i] <= z <= vrsta[i + 2]', I + I + I + I + 'i += 3', I + I + I + 'else:', I + I + I + I + 'ima = ima or vrsta[i] == z', I + I + I + I + 'i += 1', I + I + 'return ima != (vrsta[1] == "^")'] : []),
      I + 'if vrsta == "s":', I + I + 'return not z.isspace()', I + 'if z in "+-":', I + I + 'return t == "" or vrsta in "feg" and t[-1] in "eE"',
      ...(U.base ? [I + 'if vrsta in "xXi" and z in "xX":', I + I + 'return t in ["0", "-0", "+0"]', I + 'if vrsta in "xX" or vrsta == "i" and t[:2] in ["0x", "0X"]:', I + I + 'return z in "0123456789abcdefABCDEF"', I + 'if vrsta == "o":', I + I + 'return z in "01234567"'] : []),
      I + 'return z.isdigit() or vrsta in "feg" and z in ".eE"', '', '',
      'def ucitaj(oblik):', I + 'global _ulaz', I + 'rezultat = ""', I + 'i = 0', I + 'while i < len(oblik):', I + I + 'z = oblik[i]', I + I + 'i += 1', I + I + 'if z == " ":', I + I + I + '_ulaz = _ulaz.lstrip()', I + I + I + 'while i < len(oblik) and _ulaz == "" and _ucitaj_redak():', I + I + I + I + '_ulaz = _ulaz.lstrip()', I + I + I + 'continue',
      I + I + 'if z != "%" or oblik[i] == "%":', I + I + I + 'if z == "%":', I + I + I + I + 'i += 1', I + I + I + 'if _ulaz == "":', I + I + I + I + '_ucitaj_redak()', I + I + I + 'if _ulaz[:1] != z:', I + I + I + I + 'break', I + I + I + '_ulaz = _ulaz[1:]', I + I + I + 'continue',
      I + I + 'preskoci = oblik[i] == "*"', I + I + 'if preskoci:', I + I + I + 'i += 1', I + I + 'sirina = 0', I + I + 'while oblik[i].isdigit():', I + I + I + 'sirina = sirina * 10 + int(oblik[i])', I + I + I + 'i += 1', I + I + 'vrsta = oblik[i:oblik.index("]", i + 2) + 1] if oblik[i] == "[" else oblik[i]', I + I + 'i += len(vrsta)',
      I + I + 'if vrsta != "c" and vrsta[0] != "[":', I + I + I + '_ulaz = _ulaz.lstrip()', I + I + 'while _ulaz == "" and _ucitaj_redak():', I + I + I + 'if vrsta != "c" and vrsta[0] != "[":', I + I + I + I + '_ulaz = _ulaz.lstrip()',
      ...(U.cn ? [I + I + 'if vrsta == "c" and sirina == 0:', I + I + I + 'sirina = 1', I + I + 'while vrsta == "c" and len(_ulaz) < sirina and _ucitaj_redak():', I + I + I + 'pass'] : []), I + I + 't = _ulaz[:' + (U.cn ? 'sirina' : '1') + '] if vrsta == "c" else ""', I + I + 'while vrsta != "c" and len(t) < len(_ulaz) and (sirina == 0 or len(t) < sirina) and _znak_ide(vrsta, _ulaz[len(t)], t):', I + I + I + 't += _ulaz[len(t)]', I + I + '_ulaz = _ulaz[len(t):]', I + I + 'if t == "":', I + I + I + 'break',
      ...(U.base ? [I + I + 'if vrsta in "xXoi":', I + I + I + 'b = 16 if vrsta in "xX" or "x" in t.lower() else 8 if vrsta == "o" or t.lstrip("+-")[0] == "0" else 10', I + I + I + 't = str(int(t, b))'] : []),
      I + I + 'if not preskoci:', I + I + I + 'rezultat = t', I + 'return rezultat');
    if (U.k) L.push('', '', '# čitanje više vrijednosti: nakon neuspjeha ostale zadržavaju staru vrijednost', '_ucitano = 0', '', '', 'def ucitaj_redom(oblik, staro, n):', I + 'global _ucitano', I + 'if n == 1:', I + I + '_ucitano = 0', I + 'if _ucitano != n - 1:', I + I + 'return staro', I + 't = ucitaj(oblik)', I + 'if t == "":', I + I + 'if n == 1 and _ulaz == "":', I + I + I + '_ucitano = -1', I + I + 'return staro', I + '_ucitano = n', I + 'return t');
    return L.join('\n'); }
  // js, java, cs: isti algoritam
  const S = java ? 'String' : cs ? 'string' : 'let', N = js ? 'let' : 'int', B = js ? 'let' : java ? 'boolean' : 'bool', st = js ? 'function ' : 'static ', len = x => x + (java ? '.length()' : cs ? '.Length' : '.length'), at = (s, i) => (java ? s + '.charAt(' + i + ')' : s + '[' + i + ']'), eq = js ? '===' : '==', ne = js ? '!==' : '!=', se = (a, b) => (java ? a + '.equals(' + b + ')' : a + ' ' + eq + ' ' + b), sn = (a, b) => (java ? '!' + a + '.equals(' + b + ')' : a + ' ' + ne + ' ' + b), from = (s, i) => s + (java ? '.substring(' : cs ? '.Substring(' : '.slice(') + i + ')', has = (s, z) => (java ? s + '.indexOf(' + z + ') >= 0' : cs ? s + '.IndexOf(' + z + ') >= 0' : s + '.includes(' + z + ')'), q = c => (js ? '"' + c + '"' : "'" + c + "'"), CH = js ? '' : 'char ', P = js ? '' : java ? 'String ' : 'string ', PI = js ? '' : 'int ', trim = java ? '_ulaz.stripLeading()' : cs ? '_ulaz.TrimStart()' : '_ulaz.trimStart()';
  const C = l => (cs ? [l.replace(/ \{$/, ''), '{'] : [l]), blk = (h, ...b) => [...C(h + ' {'), ...b.flat().map(x => (x ? I + x : x)), '}'], els = (h, b) => (cs ? [h, '{'] : null);
  const F = [
    '// čita sljedeću vrijednost prema obliku kao scanf',
    (js ? 'let' : 'static ' + S) + ' _ulaz = "";', '',
    ...blk(st + (js ? '' : B + ' ') + '_ucitajRedak()', java ? blk('if (!sc.hasNextLine())', 'return false;') : [(cs ? 'string' : 'const') + ' r = ' + (cs ? 'Console.ReadLine()' : 'prompt()') + ';', ...blk('if (r ' + eq + ' null)', 'return false;')], '_ulaz += ' + (java ? 'sc.nextLine()' : 'r') + ' + "\\n";', 'return true;'), '',
    ...blk(st + (js ? '' : B + ' ') + '_znakIde(' + P + 'vrsta, ' + CH + 'z, ' + P + 't)',
      U.set ? blk('if (' + at('vrsta', 0) + ' ' + eq + ' ' + q('[') + ')', B + ' ima = false;', B + ' ne = ' + at('vrsta', 1) + ' ' + eq + ' ' + q('^') + ';', N + ' i = ne ? 2 : 1;', blk('while (i < ' + len('vrsta') + ' - 1)', B + ' raspon = ' + at('vrsta', 'i + 1') + ' ' + eq + ' ' + q('-') + ' && i + 2 < ' + len('vrsta') + ' - 1;', 'ima = ima || (raspon ? z >= ' + at('vrsta', 'i') + ' && z <= ' + at('vrsta', 'i + 2') + ' : ' + at('vrsta', 'i') + ' ' + eq + ' z);', 'i += raspon ? 3 : 1;'), 'return ima ' + ne + ' ne;') : [],
      blk('if (' + se('vrsta', '"s"') + ')', 'return z ' + ne + ' ' + q(' ') + ' && z ' + ne + ' ' + q('\\n') + ' && z ' + ne + ' ' + q('\\t') + ';'),
      B + ' decimalni = ' + has('"feg"', 'vrsta') + ';',
      blk('if (z ' + eq + ' ' + q('+') + ' || z ' + eq + ' ' + q('-') + ')', 'return ' + se('t', '""') + ' || decimalni && ' + has('"eE"', at('t', len('t') + ' - 1')) + ';'),
      U.base ? [...blk('if (' + has('"xXi"', 'vrsta') + ' && (z ' + eq + ' ' + q('x') + ' || z ' + eq + ' ' + q('X') + '))', 'return ' + se('t', '"0"') + ' || ' + se('t', '"-0"') + ';'), ...blk('if (' + has('"xX"', 'vrsta') + ' || ' + se('vrsta', '"i"') + ' && (' + has('t', '"x"') + ' || ' + has('t', '"X"') + '))', 'return ' + has('"0123456789abcdefABCDEF"', 'z') + ';'), ...blk('if (' + se('vrsta', '"o"') + ')', 'return z >= ' + q('0') + ' && z <= ' + q('7') + ';')] : [],
      'return z >= ' + q('0') + ' && z <= ' + q('9') + ' || decimalni && ' + has('".eE"', 'z') + ';'), '',
    ...blk(st + (js ? '' : S + ' ') + 'ucitaj(' + P + 'oblik)', S + ' rezultat = "";', N + ' i = 0;',
      blk('while (i < ' + len('oblik') + ')', (js ? 'const' : 'char') + ' z = ' + at('oblik', 'i') + ';', 'i++;',
        blk('if (z ' + eq + ' ' + q(' ') + ')', '_ulaz = ' + trim + ';', blk('while (i < ' + len('oblik') + ' && ' + se('_ulaz', '""') + ' && _ucitajRedak())', '_ulaz = ' + trim + ';'), 'continue;'),
        blk('if (z ' + ne + ' ' + q('%') + ' || ' + at('oblik', 'i') + ' ' + eq + ' ' + q('%') + ')', blk('if (z ' + eq + ' ' + q('%') + ')', 'i++;'), blk('if (' + se('_ulaz', '""') + ')', '_ucitajRedak();'), blk('if (' + se('_ulaz', '""') + ' || ' + at('_ulaz', 0) + ' ' + ne + ' z)', 'break;'), '_ulaz = ' + from('_ulaz', 1) + ';', 'continue;'),
        B + ' preskoci = ' + at('oblik', 'i') + ' ' + eq + ' ' + q('*') + ';', blk('if (preskoci)', 'i++;'), N + ' sirina = 0;',
        blk('while (' + at('oblik', 'i') + ' >= ' + q('0') + ' && ' + at('oblik', 'i') + ' <= ' + q('9') + ')', 'sirina = sirina * 10 + ' + (js ? 'Number(oblik[i])' : '(' + at('oblik', 'i') + " - '0')") + ';', 'i++;'),
        N + ' kraj = ' + (U.set ? at('oblik', 'i') + ' ' + eq + ' ' + q('[') + ' ? oblik.' + (cs ? 'I' : 'i') + 'ndexOf(' + q(']') + ', i + 2) + 1 : ' : '') + 'i + 1;',
        (js ? 'const' : S) + ' vrsta = ' + (cs ? 'oblik.Substring(i, kraj - i)' : java ? 'oblik.substring(i, kraj)' : 'oblik.slice(i, kraj)') + ';', 'i = kraj;',
        B + ' razmaci = ' + sn('vrsta', '"c"') + ' && ' + at('vrsta', 0) + ' ' + ne + ' ' + q('[') + ';', blk('if (razmaci)', '_ulaz = ' + trim + ';'), blk('while (' + se('_ulaz', '""') + ' && _ucitajRedak())', blk('if (razmaci)', '_ulaz = ' + trim + ';')),
        ...(U.cn ? [...blk('if (' + se('vrsta', '"c"') + ' && sirina ' + eq + ' 0)', 'sirina = 1;'), B + ' ima = ' + se('vrsta', '"c"') + ';', ...blk('while (ima && ' + len('_ulaz') + ' < sirina)', 'ima = _ucitajRedak();')] : []),
        N + ' n = 0;', S + ' t = "";', blk('while (n < ' + len('_ulaz') + ' && (sirina ' + eq + ' 0 || n < sirina) && (' + se('vrsta', '"c"') + ' ? ' + (U.cn ? 'n < sirina' : 'n ' + eq + ' 0') + ' : _znakIde(vrsta, ' + at('_ulaz', 'n') + ', t)))', 't += ' + at('_ulaz', 'n') + ';', 'n++;'), '_ulaz = ' + from('_ulaz', 'n') + ';', blk('if (n ' + eq + ' 0)', 'break;'),
        U.base ? [B + ' hex = ' + has('"xX"', 'vrsta') + ' || ' + se('vrsta', '"i"') + ' && (' + has('t', '"x"') + ' || ' + has('t', '"X"') + ');', ...blk('if (hex)', js ? 't = String(parseInt(t, 16));' : java ? 't = String.valueOf(Integer.parseInt(t.replace("0x", "").replace("0X", ""), 16));' : 't = Convert.ToInt32(t.Replace("0x", "").Replace("0X", ""), 16).ToString();'), ...blk('if (' + se('vrsta', '"o"') + ' || ' + se('vrsta', '"i"') + ' && !hex && ' + (java ? "t.charAt(0) == '0'" : at('t', 0) + ' ' + eq + ' ' + q('0')) + ')', js ? 't = String(parseInt(t, 8));' : java ? 't = String.valueOf(Integer.parseInt(t, 8));' : 't = Convert.ToInt32(t, 8).ToString();')] : [],
        blk('if (!preskoci)', 'rezultat = t;')), 'return rezultat;')];
  if (U.k) F.push('', '// čitanje više vrijednosti: nakon neuspjeha ostale zadržavaju staru vrijednost', (js ? 'let' : 'static int') + ' _ucitano = 0;', '', ...blk(st + (js ? '' : S + ' ') + 'ucitajRedom(' + P + 'oblik, ' + (js ? '' : java ? 'Object ' : 'object ') + 'staro, ' + PI + 'n)', blk('if (n ' + eq + ' 1)', '_ucitano = 0;'), (js ? 'const' : S) + ' t = _ucitano ' + eq + ' n - 1 ? ucitaj(oblik) : "";', blk('if (' + se('t', '""') + ')', blk('if (n ' + eq + ' 1 && ' + se('_ulaz', '""') + ')', '_ucitano = -1;'), 'return ' + (js ? 'staro' : java ? 'String.valueOf(staro)' : 'staro.ToString()') + ';'), '_ucitano = n;', 'return t;'));
  return F.join('\n');
};
// pseudokod: učitaj("%d"), učitaj(":%d", staro, 2), učitano()
const psRd = IO => { let n0 = 0; return { n: () => n0, get: (k, f, old, n) => {
  if (n === 1) n0 = 0; if (n && n0 !== n - 1) return old; const r = rd(String(f), IO); if (!r.s.length) { if (!n && !/%[^*%]/.test(String(f).replace(/%%/g, ''))) return ''; if (!n && !r.end && /%\*?\d*\[[^\]]+\]$/.test(f)) return ''; if (!n) throw new Error(r.end ? 'Nema više ulaznih podataka (dopiši ih u polje Ulaz).' : 'Ulaz ne odgovara obliku „' + f + '”.'); if (n === 1 && r.end) n0 = -1; return old; } if (n) n0 = n; const v = r.s[r.s.length - 1];
  return k === 'i' || k === 'd' ? Number(v) : v; } }; };
const UC = /(?<![\p{L}\p{N}_])(?:(cijeli|decimalni)\s*\(\s*)?u[cč]itaj(?=\s*\()/gu;
const psBase = code => { if (!/(?<![\p{L}\p{N}_])cijeli\s*\([^;\n]*,\s*(?:2|8|16)\s*\)/u.test(code)) return code; let c = code; for (let g = 0; g < 500; g++) { const M = lx(c, 'pseudo').M, x = [...M.matchAll(/(?<![\p{L}\p{N}_])cijeli\s*\(/gu)].reverse().find(x => { const q = argsOf(c, M, x.index + x[0].length - 1); return q && q.A.length === 2 && /^(?:2|8|16)$/.test(q.A[1].s); }); if (!x) break; c = c.slice(0, x.index) + '__ucb(' + c.slice(x.index + x[0].length); } return c; };
const psPre = code0 => { const code = psBase(code0); if (!/u[cč]ita(?:j|no)\s*\(/u.test(code) || /funkcija[^\n(]*u[cč]ita(?:j|no)\s*\(/u.test(code)) return code; let c = code; for (let g = 0; g < 1000; g++) { const M = lx(c, 'pseudo').M; UC.lastIndex = 0; const x = UC.exec(M); if (!x) break; const o = M.indexOf('(', x.index + x[0].length), e = clo(M, o); if (e < 0) break; let z = e + 1, k = 's', t = '', y; if (x[1]) { if ((y = /^\s*\)/.exec(M.slice(z)))) { z += y[0].length; k = x[1] === 'cijeli' ? 'i' : 'd'; } else t = x[1] + '('; } else if ((y = /^\s*\[\s*0\s*\]/.exec(M.slice(z)))) { z += y[0].length; k = 'c'; } c = c.slice(0, x.index) + t + '__uc' + k + c.slice(o, e + 1) + c.slice(z); }
  return c.replace(/(?<![\p{L}\p{N}_])u[cč]itano(?=\s*\(\s*\))/gu, '__ucn'); };
// zapisi brojeva koje izvođenje ne poznaje: isti broj, iste duljine gdje je moguće
const jl = (x, l, code) => { let n = x.b; while (/[lLuU]/.test(code[n] || '')) n++; x.nu = dec(x, l, code).padEnd(n - x.a); x.b = n; return true; };
const run = (code, l) => { const F = /^(?:c|cpp|java|cs|pseudo)$/.test(l) && /(?<![\w.])(?:0\d|\d+['_]\d)|0[xXbB][\da-fA-F]+['_]/.test(code) || /^c(?:pp)?$/.test(l) && /\b0[bB][01]/.test(code) || /^(?:java|cs)$/.test(l) && /0[xXbB][\da-fA-F]{8}|0[xXbB][\da-fA-F]+[lLuU]/.test(code) ? nums(code, l).filter(x => l === 'c' || l === 'cpp' ? x.sep || x.B === 2 : l === 'java' || l === 'cs' ? /^0\d/.test(x.t) && !x.fl || x.B !== 10 && (/[lLuU]/.test(code[x.b] || '') || l === 'java' && BigInt(x.v) > 0x7FFFFFFFn) && jl(x, l, code) : /^0\d/.test(x.t) && !x.fl || x.sep) : []; return F.length ? edit(code, F.map(x => [x.a, x.b, x.nu ? x.nu : (x.fl ? x.t.replace(/['_]/g, '') : x.v).padEnd(x.b - x.a)])) : code; };
const baza = (s, b) => { const t = String(s).trim().replace(b === 16 ? /^([-+]?)0[xX]/ : b === 2 ? /^([-+]?)0[bB]/ : /^([-+]?)0[oO]/, '$1'), n = new RegExp(b === 16 ? '^[-+]?[0-9a-fA-F]+$' : b === 8 ? '^[-+]?[0-7]+$' : '^[-+]?[01]+$').test(t) ? parseInt(t, b) : NaN; if (isNaN(n)) throw new Error('cijeli("' + s + '", ' + b + '): tekst nije broj u toj bazi.'); return n; };
self.ZObl = { baza, psRd, psPre, run, fmt, fmt1, pSpec, rd, lx, clo, opn, argsOf, edit, ordE, lineOf, nums, plainN, putN, SPEC, RSP, H, RH, L0, fail, ID, ind };
})();
