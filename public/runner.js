// 64-bitni sustav (LP64, kao gcc na Linuxu): long i pokazivač imaju 8 bajtova
// zapis cjelobrojnog tipa: unsigned long int → unsigned long, unsigned → unsigned int, signed char → char …
const intName = n => { n = n.trim().replace(/\s+/g, ' '); if (/\b(?:double|float|bool|string|char)\b/.test(n)) return n.replace(/\b(?:un)?signed\b ?/g, '').trim(); if (n && !/^(?:(?:unsigned|signed|long|short|int)\b ?)+$/.test(n)) return n; const l = (n.match(/long/g) || []).length; return (/unsigned/.test(n) ? 'unsigned ' : '') + (/short/.test(n) ? 'short' : l > 1 ? 'long long' : l ? 'long' : 'int'); };
const LIM64 = () => ({
  long: { max: 9223372036854775807, min: -9223372036854775808, bytes: 8 },
  'unsigned long': { max: 18446744073709551615, min: 0, bytes: 8 },
  pointer: { max: undefined, min: undefined, bytes: 8 }
});
// EduCodeBoard runner: executes one program per message and streams output back.
const PYODIDE = new URL('py/', self.location.href).href;
let py = null;
importScripts('lang.js', 'obl.js');
importScripts('tipovi.js', 'pok.js');
importScripts('libc.js');
importScripts('members.js');
importScripts('names.js');
importScripts('files.js');
importScripts('konst.js');
importScripts('stat.js');
importScripts('poruke.js', 'izn.js', 'oop.js', 'klase.js', 'vek.js', 'pred.js', 'ugn.js', 'ovl.js', 'zad.js', 'lis.js', 'mapr.js', 'upt.js', 'red.js', 'lam.js', 'rjr.js');
// preopterećene funkcije dobivaju zasebne nazive samo tijekom izvođenja; poruke i koraci nose prave
let OVB = null, UPV = false; const post0 = self.postMessage; self.postMessage = (m, ...r) => { if (m && m.t === 'trace' && m.steps && UPV) for (const s of m.steps) if (s.v) s.v = s.v.filter(x => !/^\*?_zu[nri]$/.test(x[0])); return post0.call(self, OVB && m && m.t !== 'out' ? OVB(m) : m, ...r); };
let IZJ = false; // Java i C# s iznimkama: provjera indeksa polja
let IZ = false, IZM = null, IZH = null, IZS = ''; // program s iznimkama; redak pripremljenog koda → redak izvornog
// koraci u ugrađenim klasama iznimaka se ne prikazuju, a uhvaćeni objekt nema oznaku mjesta
const izHide = m => { const Z = IZS.split('\n'); let P = null, hid = false; const R = new RegExp('^(?:' + IZH.join('|') + ')::', 'u'); return { ...m, steps: m.steps.filter(s => { if ((s.v || []).some(x => R.test(x[2] || ''))) { hid = true; return false; } const t = (Z[s.l - 1] || '').trim(); if (t === '{') return false; const same = P && P.l === s.l && P.o === s.o && JSON.stringify(P.v) === JSON.stringify(s.v); if (same && (hid || /^\}?\s*(?:catch|uhvati|except)\b/.test(t))) return false; hid = false; P = s; return true; }).map(s => (s.v.some(x => / &\?$/.test(x[1])) ? { ...s, v: s.v.map(x => (/^\{.*\} &\?$/s.test(x[1]) ? [x[0], x[1].slice(0, -3), ...x.slice(2)] : x)) } : s)) }; };
self.postMessage = (f => (m, ...r) => f(IZ && IZH && m && m.t === 'trace' ? izHide(m) : m, ...r))(self.postMessage);
self.postMessage = (f => (m, ...r) => f(IZM && m && m.t !== 'out' ? izBack(m) : m, ...r))(self.postMessage);
const izL = l => IZM[l] || l, izS = s => (typeof s === 'string' ? s.replace(/^(\d+)(?=:\d+)/, (w, l) => izL(+l)).replace(/([Rr]edak |line )(\d+)/g, (w, a, l) => a + izL(+l)) : s);
function izBack(m) { if (m.t === 'trace') { const S = []; for (const s of m.steps) S.push({ ...s, l: s.l ? izL(s.l) : s.l, ...(s.r ? { r: s.r.map(x => [izL(x[0]), ...x.slice(1)]) } : {}) }); return { ...m, err: izS(m.err), steps: S }; } if (m.t === 'err') return { ...m, s: izS(m.s) }; return m; }
let KLV = null; // klase u programu koji se izvodi
let STV = null; // statičke varijable funkcija u programu koji se izvodi
// cout << decimalni broj: kao u C++-u (%g, 6 značajnih znamenki): 1.33333, 2.5, 1e+06, 1e-05
self.__zbFmtG = (x, p) => {
  if (Number.isNaN(x)) return 'nan';
  if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
  if (x === 0) return Object.is(x, -0) ? '-0' : '0';
  const ex = +x.toExponential(p - 1).split('e')[1];
  const trim = t => (t.includes('.') ? t.replace(/0+$/, '').replace(/\.$/, '') : t);
  if (ex < -4 || ex >= p) { const [m, e] = x.toExponential(p - 1).split('e'); return trim(m) + 'e' + (+e < 0 ? '-' : '+') + String(Math.abs(+e)).padStart(2, '0'); }
  return trim(x.toFixed(Math.max(0, p - 1 - ex)));
};
// Java: Math.floorDiv / Math.floorMod (dijeljenje i ostatak prema dolje)
Math.floorDiv = (a, b) => { if (b === 0) throw new Error('ArithmeticException: / by zero'); return Math.floor(a / b); };
Math.floorMod = (a, b) => { if (b === 0) throw new Error('ArithmeticException: / by zero'); return ((a % b) + b) % b; };

// Java i C#: cjelobrojno dijeljenje nulom
const TRUNC = Math.trunc, truncZ = x => { if (typeof x === 'number' && !Number.isFinite(x)) throw XL === 'cs' ? new ZExc('DivideByZeroException') : new ZExc('ArithmeticException', '/ by zero'); return TRUNC(x); };
let sink = null, sinkLen = 0;
/* zajednički ulaz i izlaz: CV.at[k] = koliko je znakova bilo ispisano kad je program pročitao k-ti redak ulaza.
   Položaj čitanja gleda se prije svakog ispisa, pa vrijedi za sve jezike jednako. */
let CV = null;
const cvInit = t => { const S = []; let p = 0; for (const l of t.replace(/\r/g, '').split('\n')) { S.push(p); p += l.length + 1; } if (/\n$/.test(t) || !t) S.pop(); CV = { S, at: [], n: 0, N: t.replace(/\r/g, '').length }; self.__zbCinV = null; };
const cvPos = () => { const c = self.__zbCinV, a = c && typeof c.v.buf === 'string' ? CV.N - c.v.buf.length : 0, b = self.__zbScanf ? CV.N - String(self.__zbScanf()).length : 0; return Math.max(inPos, a, b); };
const cvPoll = () => { if (!CV) return; const p = CV.at.length < CV.S.length ? cvPos() : 0; while (CV.at.length < CV.S.length && p > CV.S[CV.at.length]) CV.at.push(CV.n); };
const inLines = t => { const L = t.length ? t.replace(/\r/g, '').split('\n') : []; if (CV && CV.conv && L.length && L[L.length - 1] === '') L.pop(); return L; };
const out = s => { s = String(s); if (CV) { cvPoll(); CV.n += s.length; } if (sink) { sink.push(s); sinkLen += s.length; } else postMessage({ t: 'out', s }); };
const err = s => { if (CV) { cvPoll(); CV.n += String(s).length; } postMessage({ t: 'err', s: String(s) }); };

/* ---------- datoteke bloka ----------
   program ne dira datoteke računala: čita i piše u spremište FS (naziv → sadržaj) koje stranica
   pošalje prije izvođenja i dobije natrag nakon njega; log = promjene redom (za izvođenje korak po korak):
   ['a', naziv, dodano], ['s', naziv, cijeli sadržaj], ['d', naziv] */
const FS = {
  m: new Map(), log: [], rd: {}, wd: {}, op: [], ed: [], k: 0, used: false,
  init(o, bin) { const B = new Set(bin || []); this.m = new Map(Object.entries(o || {}).map(([k, t]) => [k, { t: B.has(k) ? String(t) : String(t).replace(/\r\n?/g, '\n') }])); this.b0 = B; this.log = []; this.rd = {}; this.wd = {}; this.op = []; this.ed = []; this.k = 0; this.used = false; this.wr = new Set(); this.bin = new Set(); },
  name: n => String(n).replace(/^(?:\.\/)+/, ''),
  // otvaranje: r čitanje, w pisanje, app dodavanje, trunc brisanje sadržaja, mk stvaranje
  open(n, o) {
    n = this.name(n); this.used = true; if (o.b) this.bin.add(n);
    let nd = this.m.get(n);
    if (!nd && (!o.mk || !n || /\/$/.test(n))) return null;
    if (!nd) { nd = { t: '' }; this.m.set(n, nd); this.log.push(['s', n, '']); this.wr.add(n); }
    else if (o.trunc) { if (nd.t) this.log.push(['s', n, '']); nd.t = ''; this.wr.add(n); }
    const f = { n, nd, r: !!o.r, w: !!o.w, app: !!o.app, pos: o.ate ? nd.t.length : 0, eof: false, fail: false };
    if (f.r && !f.w) { this.rd[n] = 0; delete this.wd[n]; } else if (!f.r) { delete this.rd[n]; this.wd[n] = f.app ? nd.t.length : f.pos; }
    else if (f.app) { if (!(n in this.rd)) this.wd[n] = nd.t.length; } else if (!(n in this.rd) && !(n in this.wd) || o.trunc) { delete this.wd[n]; this.rd[n] = f.pos; }
    this.op.push(f); return f;
  },
  put(f, s) {
    const nd = f.nd, live = this.m.get(f.n) === nd; if (f.app) f.pos = nd.t.length;
    if (f.pos >= nd.t.length) { s = '\0'.repeat(f.pos - nd.t.length) + s; nd.t += s; f.pos = nd.t.length; if (live && s) { const L = this.log[this.log.length - 1]; if (L && L[0] === 'a' && L[1] === f.n && !this.lock) L[2] += s; else this.log.push(['a', f.n, s]); this.lock = false; } }
    else { nd.t = nd.t.slice(0, f.pos) + s + nd.t.slice(f.pos + s.length); f.pos += s.length; if (live) this.log.push(['s', f.n, nd.t]); }
    this.wr.add(f.n); if (f.r) delete this.rd[f.n]; this.wd[f.n] = f.pos;
  },
  at(f, p) { f.pos = p; if (f.r) { this.rd[f.n] = p; delete this.wd[f.n]; } else this.wd[f.n] = p; },
  del(n) { n = this.name(n); this.used = true; if (!this.m.delete(n)) return false; this.log.push(['d', n]); this.wr.add(n); return true; },
  ren(a, b) { a = this.name(a); b = this.name(b); this.used = true; const nd = this.m.get(a); if (!nd) return false; this.m.delete(a); this.m.set(b, nd); this.log.push(['d', a], ['s', b, nd.t]); this.wr.add(a).add(b); return true; },
  // oznaka stanja za korak: broj promjena i pročitani dio datoteka
  // promjena sadržaja iz kartice u koraku k: otvorene datoteke nastavljaju s istog mjesta u novom sadržaju
  edit(n, t) {
    n = this.name(n); const nd = this.m.get(n); if (!nd) return false; const o = nd.t; if (o === t) return true; nd.t = t; this.wr.add(n); this.log.push(['s', n, t]);
    const L = Math.min(o.length, t.length); let a = 0, z = 0; while (a < L && o[a] === t[a]) a++; while (z < L - a && o[o.length - 1 - z] === t[t.length - 1 - z]) z++;
    const e = o.length - z, mv = (p, w) => (w && p === o.length ? t.length : p > a ? (p >= e ? p + t.length - o.length : Math.min(p, t.length - z)) : p);
    for (const f of this.op) if (f.nd === nd) { f.pos = mv(f.pos, f.w); if (f.r && !f.fail) f.eof = false; }
    if (n in this.rd) this.rd[n] = mv(this.rd[n]); if (n in this.wd) this.wd[n] = mv(this.wd[n], true);
    if (nd.pend) nd.pend = Math.min(nd.pend, t.length); return true;
  },
  mark(s) { for (const e of this.ed) if (e.k === this.k) { this.used = true; this.edit(e.file, e.v); } this.k++; if (this.used) { s.f = this.log.length; s.fr = { ...this.rd }; s.fw = { ...this.wd }; this.lock = true; } return s; },
  post() { if (this.used) postMessage({ t: 'files', files: Object.fromEntries([...this.m].map(([k, x]) => [k, x.t])), wr: [...this.wr], bin: [...this.bin] }); }
};
// program koristi datoteke (u jezicima u kojima ih ploča podržava)
const usesFiles = (lang, code) => {
  if (lang === 'pseudo') return !!psFiles(code);
  if (lang === 'c' || lang === 'cpp') return /\b(?:[io]?fstream|FILE)\b/.test(maskC(code));
  if (lang === 'java') return /\b(?:File|FileReader|FileWriter|FileInputStream|FileOutputStream|Files)\b|\bnew\s+PrintWriter\s*\(\s*"/.test(maskC(code).replace(/^\s*import\b.*$/gm, ''));
  if (lang === 'cs') return /\bFile\s*\.\s*[A-Z]|\b(?:StreamReader|StreamWriter|FileInfo|FileStream)\b/.test(maskC(code));
  if (lang === 'js') return /\brequire\s*\(\s*["'](?:node:)?fs(?:\/promises)?["']|\bfrom\s+["'](?:node:)?fs(?:\/promises)?["']/.test(code.replace(/\/\*[\s\S]*?\*\/|(?:^|\s)\/\/.*/g, ' '));
  if (lang !== 'py') return false;
  code = code.replace(/(["'])\1\1[\s\S]*?\1{3}|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
  if (self.__zbInl) return /(?<![\w.])open\s*\(/.test(code.replace(/#.*/g, ''));
  return /(?<![\w.])open\s*\(|\bio\s*\.\s*open\s*\(|\bPath\s*\(|\bos\s*\.\s*(?:remove|rename|path|listdir|mkdir)\b/.test(code.replace(/#.*/g, ''));
};

function show(v) {
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'string') return v;
  if (typeof v === 'function') return v.toString();
  if (v instanceof Error) return v.name + ': ' + v.message;
  if (v instanceof ZBuf) return v.__buf;
  if (v instanceof Map) return 'Map(' + v.size + ') {' + [...v].map(([k, x]) => show(k) + ' => ' + show(x)).join(', ') + '}';
  if (v instanceof Set) return 'Set(' + v.size + ') {' + [...v].map(show).join(', ') + '}';
  if (typeof v === 'object') { try { return JSON.stringify(v); } catch { return String(v); } }
  return String(v);
}

// slova čćžšđ u imenima (C, C++, Java, C#): zamjenjuju se samo tijekom izvođenja; w = true: jedno slovo za jedno (provjera sintakse)
const encIds = (code, w) => (/\$@?"/.test(code) ? csInterp(code, (b, h) => '\u0001' + h.replace('"', '') + encHoles(b, w) + '\u0001') : code).replace(/\u0001[^\u0001]*\u0001|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[^\x00-\x7f]/g, m => (m[0] === '\u0001' ? m.slice(1, -1).replace(/^\$@?/, '$&"') + '"' : m.length > 1 || !/\p{L}/u.test(m) ? m : w ? 'x' : '_u' + m.charCodeAt(0).toString(16) + '_'));
const encHoles = (b, w) => { let r = '', d = 0, a = 0; for (let i = 0; i < b.length; i++) { const c = b[i]; if (!d) { if (c === '\\') { r += c + (b[++i] || ''); continue; } if (c === '{') { if (b[i + 1] === '{') { r += '{{'; i++; continue; } d = 1; a = i + 1; } r += c; continue; } if (c === '"' || c === "'") { let j = i + 1; while (j < b.length && b[j] !== c) j += b[j] === '\\' ? 2 : 1; i = j; } else if (c === '{') d++; else if (c === '}' && !--d) r += encIds(b.slice(a, i), w) + '}'; } return r; };
const decIds = s => s.replace(/_u([0-9a-f]{2,4})_/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
let ENC = false;
const hrRun = (s, lang, code) => { const r = hrRun0(s, lang, code); return self.ZUI ? self.ZPor.run(r, lang, self.ZUI) : r; };
const hrRun0 = (s, lang, code) => (lang === 'c' || lang === 'cpp' ? self.ZHint.msg(s, code, lang) : lang === 'js' ? s.replace(/Assignment to constant variable\./, 'Konstanta se ne može mijenjati.') : s);
// provjera sintakse programa s iznimkama: redak i stupac iz pripremljenog koda natrag u izvorni
const izPos = (E, a, b) => { const A = a.split('\n'), B = b.split('\n'), out = [], had = new Set();
  for (const e of E) { const L = A[e.l - 1] || '', l = IZM && IZM[e.l] || e.l, O = B[l - 1] || '', t = L.slice(e.c, e.c2), r = { ...e, l };
    if (L !== O && t) { let k = 0, i = -1; for (let q = L.indexOf(t); q >= 0 && q < e.c; q = L.indexOf(t, q + 1)) k++; const P = []; for (let q = O.indexOf(t); q >= 0; q = O.indexOf(t, q + 1)) P.push(q); if (P.length) { i = P[Math.min(k, P.length - 1)]; r.c = i; r.c2 = i + t.length; } else { r.c = O.search(/\S|$/); r.c2 = Math.max(r.c + 1, O.trimEnd().length); } }
    const key = r.l + ':' + r.msg; if (!had.has(key)) { had.add(key); out.push(r); } }
  return out; };
// pogreška u zapisu: umjesto sirove poruke parsera prikazuje se ona koju daje provjera koda (s retkom)
onmessage = async e => {
  const d = e.data; self.ZUI = d && d.ui || '';
  if (!d || !d.ui || d.check || typeof d.code !== 'string') return handle(e);
  const P = self.postMessage, post = m => P.call(self, m), hold = []; let syn = false;
  const txt = m => (m.t === 'err' ? m.s : m.t === 'trace' ? m.err : null);
  self.postMessage = m => { const s = m && txt(m); if (!syn && typeof s === 'string' && (self.ZPor.syn(s) || d.lang === 'js' && self.ZPor.js(s))) syn = true; if (syn) hold.push(m); else post(m); };
  try { await handle(e); } finally { self.postMessage = P; }
  if (!syn) return;
  let g = null; self.postMessage = m => { if (m.t === 'check') g = m; };
  try { await handle({ data: { check: true, id: 0, lang: d.lang, code: d.code } }); } catch { /* ostaje izvorna poruka */ } finally { self.postMessage = P; }
  const x = g && (g.errs || []).filter(q => !q.w)[0];
  for (const m of hold) { const s = txt(m); if (x && typeof s === 'string' && (self.ZPor.syn(s) || self.ZPor.js(s))) m[m.t === 'err' ? 's' : 'err'] = 'Redak ' + x.l + ': ' + x.msg; post(m); }
};
const handle = async e => {
  self.ENP = !!(e.data && e.data.en);
  let { code, input } = e.data;
  const lang = e.data.lang === 'ps' ? 'pseudo' : e.data.lang; PSX = lang === 'pseudo';
  const SRC0 = IZS = code;
  if (lang === 'java' && typeof code === 'string') code = self.ZSImp(code);
  if (lang === 'cpp' && typeof code === 'string' && self.ZRjr.has(code)) code = self.ZRjr.app(code); if (lang === 'cpp' && typeof code === 'string') code = self.ZRjr.veze(code, e.data.check);
  if (typeof code === 'string') { code = self.ZObl.run(code, lang); if (lang === 'pseudo') code = self.ZObl.psPre(code); }
  { let z = null; try { if (lang === 'pseudo' && self.ZMapR.has(code)) { const q = self.ZMapR.run(code); if (!e.data.check) code = q; } UPV = lang === 'cpp' && self.ZUpt.has(code); if (lang === 'cpp') code = self.ZUpt.prep(self.ZRed.prep(self.ZLam.prep(code)), self.ZIzn.has(code, lang) || e.data.check); z = self.ZIzn.run(code, lang); } catch (x) { if (!x || !x.izn) throw x;
      const m = String(x.message).replace(/ \(redak (\d+)\)$/, ''), l = +(/ \(redak (\d+)\)$/.exec(x.message) || [0, 1])[1], M = m[0].toUpperCase() + m.slice(1) + '.';
      if (e.data.check) { const L = code.split('\n')[l - 1] || '', c = L.search(/\S|$/); postMessage({ t: 'check', id: e.data.id, errs: [{ l, c, c2: Math.max(c + 1, tokEnd(L, c)), msg: M }], py: lang === 'py' }); return; }
      const em = 'Redak ' + l + ': ' + M; if (e.data.trace) postMessage({ t: 'trace', steps: [], out: '', err: em, need: false, ee: null }); else { postMessage({ t: 'start' }); err(em); } postMessage({ t: 'done', ok: false, ms: 0 }); return; }
    IZJ = /^(?:java|cs)$/.test(lang) && self.ZIzn.has(code, lang); IZ = !!z && /^(?:c|cpp|pseudo)$/.test(lang); IZM = z && z.map || null; { const N = [...Object.keys(self.ZIzn.STD), ...Object.values(self.ZIzn.PSB)].filter(n => !new RegExp('(?:class|struct|klasa)\\s+' + n + '(?![\\p{L}\\p{N}_])', 'u').test(code)); IZH = IZ ? N : null; } self.ZIzn.set(z && z.H, lang === 'pseudo'); if (z) code = z.code; }
  { const z = self.ZZad.run(code, lang, e.data.check); if (z) code = z; }
  const LE = lang === 'cpp' ? [...self.ZRed.lib(code), ...self.ZLis.check(code)] : []; // list: l[i], it + 1 … ne prevode se ni u pravom C++-u
  // promjena konstante: program se ne pokreće (JavaScript to javlja tek kad dođe do te naredbe)
  if (!e.data.check && lang !== 'js') {
    const KL = self.ZKlase.run(code, lang), kc = KL ? KL.code : code, B = (KL && KL.err[0]) || (B0 => (B0 && KL ? KL.pos(B0) : B0))(self.ZKonst.check(kc, lang)[0] || self.ZStat.check(kc, lang)[0]) || LE[0];
    if (B) { const m = 'Redak ' + B.l + ': ' + B.msg; if (e.data.trace) postMessage({ t: 'trace', steps: [], out: '', err: m, need: false, ee: null }); else { postMessage({ t: 'start' }); err(m); } postMessage({ t: 'done', ok: false, ms: 0 }); return; }
  }
  if (lang === 'cpp' && !e.data.check) code = self.ZLis.deref(code);
  ENC = false; KLV = null; self.zbVis = null;
  if (/^(c|cpp|java|cs)$/.test(lang) && /[^\x00-\x7f]/.test(code)) { const x = encIds(code, e.data.check); ENC = x !== code && !e.data.check; code = x; }
  OVB = null; if (!e.data.check && lang === 'cpp') { const o = self.ZOvl.run(code); if (o) { code = o.code; OVB = o.back; } }
  if (!e.data.check && (/^(cpp|pseudo)$/.test(lang) || lang === 'c' && /\benum\b/.test(code) && !/\b_vptr\b/.test(code))) { KLV = self.ZKlase.run(code, lang); if (KLV) code = KLV.code; self.zbVis = KLV && KLV.vis ? KLV.vis(lang === 'pseudo') : null; }
  if (!e.data.check && lang === 'c' && /\b_vptr\b/.test(code)) { if (/\benum\b/.test(code)) try { code = self.ZKlase.enumC(code); } catch { /* poruku daje JSCPP */ } KLV = self.ZOop.runC(code, self.ZKonst.toks); if (KLV) code = KLV.code; }
  if (lang === 'pseudo' && !e.data.check) code = psFNorm(self.ZKonst.blank(code));
  if (!e.data.check && lang === 'cpp' && /\btemplate\b/.test(code) && /\bstatic\b/.test(code)) self.zbForRun = c => { if (!self.ZDyn) importScripts('dyn.js'); return self.ZDyn.forRun(c); };
  STV = e.data.check ? null : self.ZStat.prep(code, lang); if (STV) code = STV.code;
  if (lang === 'js') code = jsMod(code);
  if (/^(java|cs|js)$/.test(lang)) { XL = lang; OPENW = new Set(); Math.trunc = lang === 'js' ? TRUNC : truncZ; }
  // provjera sintakse (zaseban radnik, program se ne izvodi)
  if (e.data.check) { let errs = []; try { errs = await checkSyntax(lang, lang === 'cpp' ? cTern(code) : code); if (LE.length) errs = [...errs.filter(x => !LE.some(y => y.l === x.l)), ...LE].sort((x, y) => x.l - y.l || x.c - y.c); if (code !== SRC0) errs = izPos(errs, code, SRC0); } catch (x) { errs = []; } postMessage({ t: 'check', id: e.data.id, errs, py: lang === 'py' }); return; }
  const t0 = performance.now();
  let ok = true;
  FS.init(e.data.files, e.data.bin);
  self.__zbInl = !!e.data.inline;
  if (e.data.inline && usesFiles(lang, code)) { err('Datoteke rade samo u blok kodu: pretvori ovaj kod u blok kod.'); postMessage({ t: 'done', ok: false, ms: 0 }); return; }
  inPos = 0; self.__zbScanf = null; cvInit(input); CV.conv = !!(e.data.conv || e.data.inline); CV.eof = !!e.data.eof; CV.wait = !!e.data.conv && !CV.eof;
  // ponovljeno izvođenje nastavlja isti sat, da srand(time(0)) da iste brojeve
  if (e.data.now && lang !== 'py') { const D = Date, p0 = performance.now(), n = () => e.data.now + Math.floor(performance.now() - p0); const Z = class extends D { constructor(...a) { if (a.length) super(...a); else super(n()); } }; Z.now = n; self.Date = Z; }
  if (lang === 'cpp') code = cTern(code);
  if (e.data.trace) {
    // ponovljeno izvođenje (promjena ulaza ili varijable) mora dati iste slučajne brojeve
    let a = (e.data.seed || 12345) >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return trace(lang, code, input, e.data.edits || [], e.data.seed || 12345);
  }
  // inline kod: kad ponestane ulaza, program se zaustavlja i traži novi redak (stranica ga zatim pokreće ponovno)
  // blok koda: stranica tada prelazi u izvođenje korak po korak i čeka upis u Ulaz
  self.__zbNeed = e.data.conv ? (CV.wait ? { __need: true } : null) : e.data.inline || !(readsToEnd(lang, code) && /\S/.test(input)) ? { __need: true } : null;
  if (self.__zbNeed && !CV.conv) input = needInput(lang, code, input);
  if (CV.conv && lang !== 'py') { let a = e.data.seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  try {
    if (lang === 'py') await runPy(code, input, CV.conv ? e.data.seed : null);
    else {
      postMessage({ t: 'start' });
      if (lang === 'js') runJs(code, input);
      else if (lang === 'java') runJava(code, input);
      else if (lang === 'cs') runCs(code, input);
      else if (lang === 'pseudo') runPseudo(code, input);
      else runCpp(code, input);
    }
  } catch (x) {
    if (x && x.__need) postMessage({ t: 'need', end: readsToEnd(lang, e.data.code) });
    else { ok = false; let m = String(x && x.message || x); if (STV) m = STV.msg(m); if (KLV) m = KLV.msg(m); err(hrRun(ENC ? decIds(m) : m, lang, e.data.code)); }
  }
  if (OPENW.size) { const w = filesEnd(); if (w && ok) err(w); }
  FS.post();
  cvPoll(); postMessage({ t: 'done', ok, i: inPos, at: CV.at, ms: Math.round(performance.now() - t0) });
};

/* ---------- Python (Pyodide) ---------- */
// datoteke bloka su u mapi /zb virtualnog diska Pyodidea: prije izvođenja upisuju se, nakon njega čitaju
const PYD = '/zb', pyErrno = s => s.replace(/\[Errno (44|31|20)\]/g, (m, n) => '[Errno ' + { 44: 2, 31: 21, 20: 17 }[n] + ']');
function pyWalk(d, f) { for (const n of py.FS.readdir(d)) { if (n === '.' || n === '..') continue; const p = d + '/' + n; if (py.FS.isDir(py.FS.stat(p).mode)) { pyWalk(p, f); f(p, true); } else f(p, false); } }
function pyFsIn(code) {
  const F = py.FS;
  F.chdir('/'); if (F.analyzePath(PYD).exists) pyWalk(PYD, (p, d) => (d ? F.rmdir(p) : F.unlink(p))); else F.mkdir(PYD);
  for (const [n, x] of FS.m) { try { const p = PYD + '/' + n.replace(/^\/+/, ''), k = p.lastIndexOf('/'); F.mkdirTree(p.slice(0, k)); F.writeFile(p, FS.b0.has(n) && !/[^\x00-\xff]/.test(x.t) ? Uint8Array.from(x.t, c => c.charCodeAt(0)) : x.t); } catch (e) { /* neispravan naziv */ } }
  F.chdir(PYD); FS.used = usesFiles('py', code); for (const m of code.matchAll(/\bopen\s*\(\s*(["'])([^"'\n]+)\1\s*,\s*(?:mode\s*=\s*)?["'][rwax+]*b/g)) FS.bin.add(FS.name(m[2]));
}
// zapisi bez close() spremaju se na kraju programa kao u pravom Pythonu
const pyTxt = (n, b) => { const raw = () => { let s = ''; for (const c of b) s += String.fromCharCode(c); return s; }; if (FS.bin.has(n)) return raw(); try { return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/\r\n/g, '\n'); } catch (e) { FS.bin.add(n); return raw(); } };
function pyFsOut() {
  if (!FS.used) return;
  try { py.runPython('import gc, io\nfor _o in gc.get_objects():\n    try:\n        if isinstance(_o, (io.TextIOWrapper, io.BufferedWriter, io.BufferedRandom)) and not _o.closed and _o.writable(): _o.flush()\n    except Exception: pass\n', { globals: py.globals.get('dict')() }); } catch (e) { /* već zatvoreno */ }
  const m = new Map(); pyWalk(PYD, (p, d) => { if (!d) m.set(p.slice(PYD.length + 1), { t: pyTxt(p.slice(PYD.length + 1), py.FS.readFile(p)) }); });
  for (const [k, x] of m) if (!FS.m.has(k) || FS.m.get(k).t !== x.t) FS.wr.add(k);
  for (const k of FS.m.keys()) if (!m.has(k)) FS.wr.add(k);
  FS.m = new Map([...[...FS.m.keys()].filter(k => m.has(k)).map(k => [k, m.get(k)]), ...[...m].filter(([k]) => !FS.m.has(k))]);
}
async function runPy(code, input, seed = null) {
  await loadPy();
  postMessage({ t: 'start' });
  pyFsIn(code);
  const lines = inLines(input);

  py.setStdin({ stdin: () => { if (!lines.length) return undefined; const l = lines.shift(); inPos = Math.min(CV.N, inPos + l.length + 1); cvPoll(); return l; }, autoEOF: true });
  const dec = new TextDecoder();
  py.setStdout({ write: b => { out(pyErrno(dec.decode(b, { stream: true }))); return b.length; } });
  py.setStderr({ write: b => { err(dec.decode(b, { stream: true })); return b.length; } });
  const g = py.globals.get('dict')();
  if (seed !== null) py.runPython('import random as _r\n_r.seed(' + (seed >>> 0) + ')\ndel _r');
  try { py.runPython(code, { globals: g }); }
  catch (x) {
    try { py.runPython('import sys\nsys.stdout.flush()'); } catch {}
    const m = String(x.message || x);
    if (self.__zbNeed && /\bEOFError\b/.test(m)) throw self.__zbNeed;
    const i = m.indexOf('File "<exec>"');
    const tail = (i >= 0 ? m.slice(i) : m).trim();
    throw new Error('Traceback (most recent call last):\n  ' + pyErrno(tail));
  } finally { pyFsOut(); try { py.runPython('import sys\nsys.stdout.flush()\nsys.stderr.flush()'); } catch {} g.destroy && g.destroy(); }
}

async function loadPy() {
  if (py) return;
  postMessage({ t: 'loading' });
  try {
    importScripts(PYODIDE + 'pyodide.js');
    // the standard library is stored as base64 text (an artifact cannot serve .zip files)
    const r = await fetch(PYODIDE + 'python_stdlib.txt');
    if (!r.ok) throw new Error('python_stdlib ' + r.status);
    const b = atob((await r.text()).trim()), bin = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) bin[i] = b.charCodeAt(i);
    const stdLibURL = URL.createObjectURL(new Blob([bin], { type: 'application/zip' }));
    py = await loadPyodide({ indexURL: PYODIDE, stdLibURL });
  }
  catch (x) { throw new Error(navigator.onLine === false ? 'Python još nije spremljen za rad bez interneta. Poveži se s internetom i pokreni ga jednom.' : 'Python se nije mogao učitati (' + (x.message || x) + ').'); }
}

/* ---------- JavaScript ---------- */
// koliko je znakova ulaza program već pročitao (za oznaku u polju Ulaz pri izvođenju korak po korak)
let inPos = 0;
function reader(input) {
  const lines = inLines(input), n = input.replace(/\r/g, '').length;
  let at = 0;
  // prompt("Tekst: ") ispiše tekst kao Pythonov input("Tekst: ")
  return msg => {
    if (msg !== undefined && msg !== null) out(String(msg));
    if (!lines.length && self.__zbNeed) throw self.__zbNeed;
    if (!lines.length) return null;
    const l = lines.shift(); at = Math.min(n, at + l.length + 1); inPos = at; return l;
  };
}
function runJs(code, input) {
  const rd = reader(input);
  const log = (...a) => out(a.map(show).join(' ') + '\n');
  const con = { log, info: log, debug: log, warn: log, error: (...a) => err(a.map(show).join(' ') + '\n'), table: x => log(x) };
  const proc = { stdout: { write: x => out(String(x)) }, exit: c => { throw { __exit: c }; }, argv: ['node', 'program.js'], env: {}, platform: 'linux', on() {} };
  try { new Function('console', 'prompt', 'input', 'readline', 'process', ...JSN, code)(con, rd, rd, rd, proc, jsRequire(input, rd), {}, {}); jsDrain(); }
  catch (x) { if (x && x.__exit !== undefined) return; if (x && x.h) throw new Error('Error: ' + x.message + x.h); throw x; }
}
const JSN = ['require', 'module', 'exports'];

/* ---------- C / C++ (JSCPP interpreter) ---------- */

/* ---------- std::string za JSCPP (C++) ----------
   vrijednost: { members: {}, a: [znakovi kao char vrijednosti] } */
const isStrT = t => !!(t && t.type === 'class' && t.name === 'string');
let PSX = false; // izvodi se pseudokod
const zCut = s => { if (PSX) while (s.v.a.length && s.v.a[s.v.a.length - 1].v === 0) s.v.a.pop(); return s; }; // znak '\0' na kraju nije dio teksta
function strOf(rt, x) {
  if (isStrT(x.t)) return zCut(x).v.a.map(c => String.fromCharCode(c.v)).join('');
  if (rt.isStringType && rt.isArrayType(x) && rt.isCharType(x.t.eleType)) return rt.getStringFromCharArray(x);
  if (rt.isPrimitiveType(x) && rt.isCharType(x.t)) return String.fromCharCode(x.v);
  rt.raiseException('vrijednost ' + rt.makeValueString(x) + ' nije tekst (string)');
}
const strChars = (rt, js) => [...js].map(ch => rt.val(rt.charTypeLiteral, ch.charCodeAt(0), true));
function mkStr(rt, js) { return { t: rt.__zbStrT, v: { members: {}, a: strChars(rt, js) }, left: false }; }
self.__zbMkStr = mkStr; self.__zbStrOf = strOf;
self.__zbStrCast = (rt, p) => mkStr(rt, strOf(rt, p));
self.__zbStrCastable = (rt, a, b) => (isStrT(a) || isStrT(b)) && [a, b].every(t => isStrT(t) || (rt.isPointerType(t) && rt.isCharType(t.eleType || t.targetType)) || (rt.isPrimitiveType(t) && rt.isCharType(t)));
// "tekst" + s, 'a' + s: lijevo nije string
self.__zbStrBin = (rt, op, l, r) => {
  if (!isStrT(r.t) || isStrT(l.t) || !/^(\+|==|!=|<|>|<=|>=)$/.test(op)) return null;
  if (!((rt.isArrayType(l) && rt.isCharType(l.t.eleType)) || (rt.isPrimitiveType(l) && rt.isCharType(l.t)))) return null;
  const a = strOf(rt, l), b = strOf(rt, r);
  if (op === '+') return mkStr(rt, a + b);
  const c = a < b ? -1 : a > b ? 1 : 0, B = v => rt.val(rt.boolTypeLiteral, v ? 1 : 0);
  if (op === '==') return B(c === 0); if (op === '!=') return B(c !== 0);
  if (op === '<') return B(c < 0); if (op === '>') return B(c > 0); if (op === '<=') return B(c <= 0); if (op === '>=') return B(c >= 0);
  return null;
};
// adresa pokazivača: izmišljena 64-bitna (kao na Linuxu), stalna za istu varijablu; elementi polja redom po veličini
function zbAddr(rt, x, nil) {
  const m = rt.__zbAddr || (rt.__zbAddr = { map: new WeakMap(), next: 0x7ffd5e8c3a10 });
  const at = o => { if (!m.map.has(o)) { m.map.set(o, m.next); m.next += 0x40; } return m.map.get(o); };
  const v = x.v; let a = 0;
  if (v && v.target && typeof v.target === 'object') {
    if (Array.isArray(v.target)) { const el = v.target[0]; let sz = 4; try { if (el && el.t) sz = rt.getSize(el); } catch { } a = at(v.target) + (v.position || 0) * sz; }
    else a = at(v.target);
  }
  return a ? '0x' + a.toString(16) : nil;
}
// printf("%p", p): izvorni kod piše %s i __zbaddr(p)
function zbAddrFn(rt) {
  if (rt.__zbAddrFn) return; rt.__zbAddrFn = true;
  rt.regFunc((r, _, x) => rt.makeCharArrayFromString(x && x.t && rt.isPointerType(x.t) ? zbAddr(rt, x, '(nil)') : '(nil)'), 'global', '__zbaddr', ['?'], rt.normalPointerType(rt.charTypeLiteral));
}
// v[i], pop_back, erase nad vektorom objekata klase (vek.js)
function zbVanFn(rt) {
  if (rt.__zbVanFn) return; rt.__zbVanFn = true;
  rt.regFunc((r, _, i, n, w) => { const PS = self.zbVis && self.zbVis.ps, k = w.v; rt.raiseException(n.v === 0 && k ? (PS ? (k === 1 ? 'makniZadnji' : 'izbaci') : k === 1 ? 'pop_back' : 'erase') + ': ' + (PS ? 'vektor' : 'vector') + ' je prazan' : (k === 2 ? (PS ? 'izbaci' : 'erase') + ': mjesto ' : k === 3 ? (PS ? 'umetni' : 'insert') + ': mjesto ' : (PS ? '' : 'operator[]: ') + 'indeks ') + i.v + ' je izvan ' + (PS ? 'vektora' : 'vectora') + ' duljine ' + n.v); }, 'global', 'zb_van', [rt.intTypeLiteral, rt.intTypeLiteral, rt.intTypeLiteral], rt.voidTypeLiteral);
}
self.__zbStringLoad = rt => {
  zbVanFn(rt);
  if (rt.__zbStrT) return;
  const T = rt.__zbStrT = { type: 'class', name: 'string' };
  const I = n => rt.val(rt.intTypeLiteral, n), B = v => rt.val(rt.boolTypeLiteral, v ? 1 : 0), S = x => strOf(rt, x);
  // pseudokod: upis znaka odmah iza kraja teksta produljuje tekst (b[i] = … u praznom tekstu)
  const idx = (s, i, what) => { const k = i.v; if (PSX) zCut(s); if (PSX && what === 'operator[]' && k === s.v.a.length) s.v.a.push(...strChars(rt, '\0')); if (!(k >= 0 && k < s.v.a.length)) rt.raiseException(what + ': indeks ' + k + ' je izvan teksta duljine ' + s.v.a.length); return k; };
  const op = f => ({ default: f });
  const cmp = f => op((r, a, b) => { const x = S(a), y = S(b); return B(f(x < y ? -1 : x > y ? 1 : 0)); });
  const handlers = {
    'o(=)': op((r, l, x) => { if (!l.left) rt.raiseException('lijevo od = mora biti varijabla'); l.v = { members: {}, a: strChars(rt, S(x)) }; return l; }),
    'o(+=)': op((r, l, x) => { l.v.a.push(...strChars(rt, S(x))); return l; }),
    'o(+)': op((r, a, b) => mkStr(rt, S(a) + S(b))),
    'o(==)': cmp(c => c === 0), 'o(!=)': cmp(c => c !== 0), 'o(<)': cmp(c => c < 0), 'o(>)': cmp(c => c > 0), 'o(<=)': cmp(c => c <= 0), 'o(>=)': cmp(c => c >= 0),
    'o([])': op((r, s, i) => s.v.a[idx(s, i, 'operator[]')]),
    // &s (adresa; reference se izvode kao pokazivači)
    'o(&)': op((r, x, y) => { if (y !== undefined) rt.raiseException('& nije definiran za string'); return rt.val(rt.normalPointerType(T), rt.makeNormalPointerValue(x)); })
  };
  const methods = {
    length: s => I(zCut(s).v.a.length), size: s => I(zCut(s).v.a.length), empty: s => B(!s.v.a.length),
    at: (s, i) => s.v.a[idx(s, i, 'at')],
    front: s => s.v.a[0], back: s => s.v.a[s.v.a.length - 1],
    substr: (s, p, n) => { const t = S(s), a = p ? p.v : 0; if (a > t.length) rt.raiseException('substr: početak ' + a + ' je izvan teksta'); return mkStr(rt, n ? t.substr(a, n.v) : t.substr(a)); },
    find: (s, x, p) => I(S(s).indexOf(S(x), p ? p.v : 0)),
    rfind: (s, x) => I(S(s).lastIndexOf(S(x))),
    push_back: (s, c) => { s.v.a.push(rt.val(rt.charTypeLiteral, c.v, true)); },
    pop_back: s => { s.v.a.pop(); },
    append: (s, x) => { s.v.a.push(...strChars(rt, S(x))); return s; },
    insert: (s, p, x) => { if (rt.isPointerType(p.t)) { const k = p.v.position; s.v.a.splice(k, 0, rt.val(rt.charTypeLiteral, x.v, true)); return rt.val(p.t, rt.makeArrayPointerValue(s.v.a, k)); } s.v.a.splice(p.v, 0, ...strChars(rt, S(x))); return s; },
    erase: (s, p, n) => { if (p && rt.isPointerType(p.t)) { const k = p.v.position; s.v.a.splice(k, n ? n.v.position - k : 1); return rt.val(p.t, rt.makeArrayPointerValue(s.v.a, k)); } const a = p ? p.v : 0; s.v.a.splice(a, n ? n.v : s.v.a.length - a); return s; },
    clear: s => { s.v.a.length = 0; },
    c_str: s => rt.makeCharArrayFromString(S(s)),
    compare: (s, x) => { const a = S(s), b = S(x); return I(a < b ? -1 : a > b ? 1 : 0); },
    // iteratori: pokazivač na znakove (reverse(s.begin(), s.end()), sort, *it)
    begin: s => rt.val(rt.arrayPointerType(rt.charTypeLiteral, s.v.a.length), rt.makeArrayPointerValue(s.v.a, 0)),
    end: s => rt.val(rt.arrayPointerType(rt.charTypeLiteral, s.v.a.length), rt.makeArrayPointerValue(s.v.a, s.v.a.length)),
    rbegin: s => { const a = s.v.a, r = s.v.rv, q = r && r.length === a.length && r.every((x, i) => x === a[a.length - 1 - i]) ? r : (s.v.rv = a.slice().reverse()); return rt.val(rt.arrayPointerType(rt.charTypeLiteral, a.length), rt.makeArrayPointerValue(q, 0)); },
    rend: s => { const p = methods.rbegin(s); return rt.val(p.t, rt.makeArrayPointerValue(p.v.target, s.v.a.length)); }
  };
  for (const [n, f] of Object.entries(methods)) handlers[n] = { functions: { '#default': (r, self, ...a) => { const v = f(self, ...a); return v === undefined ? rt.val(rt.voidTypeLiteral, undefined) : v; } }, reg: {}, '#default': true };
  rt.types[rt.getTypeSignature(T)] = { father: 'object', cConstructor(r, v) { v.v.members = {}; v.v.a = []; }, handlers };
  // jedna funkcija za sve brojeve: double ima 6 decimala kao u C++
  rt.regFunc((r, _, x) => mkStr(rt, /float|double/.test(rt.makeTypeString(x.t)) ? x.v.toFixed(6) : String(x.v)), 'global', 'to_string', [rt.intTypeLiteral], T);
  if (!self.__zbOwn || !self.__zbOwn.has('stoi')) for (const f of ['stoi', 'stol']) rt.regFunc((r, _, x, p, b) => { const s = x.t.type === 'class' ? S(x) : strOf(rt, x), z = b ? b.v : 10, n = parseInt(z === 2 ? s.replace(/^\s*0[bB]/, 'x') : s, z); if (isNaN(n)) rt.raiseException(f + ': „' + s + '” nije broj'); return I(n); }, 'global', f, ['?'], rt.intTypeLiteral);
  rt.regFunc((r, _, x) => { const n = parseFloat(S(x)); if (isNaN(n)) rt.raiseException('stod: „' + S(x) + '” nije broj'); return rt.val(rt.primitiveType('double'), n); }, 'global', 'stod', [T], rt.primitiveType('double'));
  // string("abc"), string(3, '*'), string(); string(s, od, koliko), string("abc", koliko)
  const sSub = (x, c, n) => { if (isStrT(x.t) || n) { const t = S(x); if (c.v < 0 || c.v > t.length) rt.raiseException('string: početak ' + c.v + ' je izvan teksta duljine ' + t.length); return t.slice(c.v, n ? c.v + Math.max(0, n.v) : undefined); } return S(x).slice(0, Math.max(0, c.v)); };
  rt.regFunc((r, _, x, c, n) => mkStr(rt, x && c && !rt.isPointerType(c.t) && (isStrT(x.t) || rt.isPointerType(x.t) || rt.isArrayType(x.t)) ? sSub(x, c, n) : !x ? '' : c && !rt.isPointerType(x.t) ? String.fromCharCode(c.v).repeat(Math.max(0, x.v)) : c && rt.isPointerType(x.t) ? x.v.target.slice(x.v.position, c.v.position).map(z => String.fromCharCode(z.v)).join('') : S(x)), 'global', '__zbstr', ['?'], T);
  // getline(cin, s)
  const cin = rt.scope[0].variables.cin;
  if (cin) rt.regFunc((r, _, c, s) => {
    let b = c.v.buf;
    if (self.__zbNeed && !b.length) throw self.__zbNeed;
    c.v.eofbit = b.length === 0;
    const k = b.indexOf('\n'), line = k < 0 ? b : b.slice(0, k);
    c.v.buf = k < 0 ? '' : b.slice(k + 1);
    c.v.failbit = c.v.eofbit;
    s.v = { members: {}, a: strChars(rt, line.replace(/\r$/, '')) };
    return c;
  }, 'global', 'getline', [cin.t, T], cin.t);
  // cin.ignore(), cin.ignore(n), cin.ignore(n, '\n'): preskače n znakova (zadano 1) ili do znaka delim (uključivo)
  if (cin) {
    // cin.get(c): jedan znak, i razmak i novi redak
    rt.regFunc((r, c, x) => {
      const b = c.v.buf; if (self.__zbNeed && !b.length) throw self.__zbNeed;
      c.v.eofbit = c.v.failbit = !b.length;
      if (b.length) { x.v = rt.val(x.t, b.charCodeAt(0)).v; c.v.buf = b.slice(1); }
      return c;
    }, cin.t, 'get', [rt.charTypeLiteral], cin.t);
    const ign = (r, c, n, d) => {
      let b = c.v.buf, k = n ? Math.max(0, n.v) : 1;
      if (self.__zbNeed && !b.length && k > 0) throw self.__zbNeed;
      const ch = d ? String.fromCharCode(d.v) : null;
      let i = 0;
      while (i < b.length && i < k) { i++; if (ch !== null && b[i - 1] === ch) break; }
      c.v.buf = b.slice(i);
      return c;
    };
    rt.regFunc((r, c, n, d) => ign(r, c, n, d), cin.t, 'ignore', ['?'], cin.t);
  }
  // !cin, cin.eof(), cin.fail(), cin.good(), cin.clear()
  if (cin) {
    const H = rt.types[rt.getTypeSignature(cin.t)].handlers, me = { eof: x => B(!x.v.buf.length), fail: x => B(x.v.failbit), good: x => B(!x.v.failbit && x.v.buf.length), clear: x => { x.v.failbit = x.v.eofbit = false; } };
    if (!H['o(!)']) H['o(!)'] = { default: (r, x) => B(x.v.failbit) };
    for (const n in me) if (!H[n]) H[n] = { functions: { '#default': (r, x) => me[n](x) || rt.val(rt.voidTypeLiteral, undefined) }, reg: {}, '#default': true };
  }
  self.__zbPairLoad && self.__zbPairLoad(rt);
  // cout << pokazivač: adresa (izmišljena, ali stalna za istu varijablu; elementi polja redom)
  if (rt.scope[0].variables.cout && !rt.scope[0].variables.cerr) for (const n of ['cerr', 'clog']) rt.scope[0].variables[n] = { t: rt.scope[0].variables.cout.t, v: { ostream: rt.config.stdio, members: {} }, left: false };
  if (rt.scope[0].variables.cin) self.__zbCinV = rt.scope[0].variables.cin;
  const co = rt.scope[0].variables.cout, oh = co && rt.types[rt.getTypeSignature(co.t)];
  const h = oh && oh.handlers && oh.handlers['o(<<)'];
  if (h && !h.__zbPtr) {
    const base = h.default;
    h.default = function (r, l, x) {
      if (PSX && x && x.t && isStrT(x.t)) zCut(x);
      if (x && x.t && rt.isPointerType(x.t) && !(rt.isArrayType(x) && rt.isCharType(x.t.eleType))) {
        l.v.ostream.write(zbAddr(rt, x, '0'));
        return l;
      }
      return base.apply(this, arguments);
    };
    h.__zbPtr = true;
  }
};

/* ---------- std::pair i std::tuple za JSCPP (C++)
   jedna klasa pair (first, second) i jedna tuple (_0, _1, …); tipovi iz izvornog koda
   dolaze kao tekst (__as, __pdef) pa se članovi pretvaraju u navedene tipove ---------- */
const isPT = t => !!(t && t.type === 'class' && (t.name === 'pair' || t.name === 'tuple'));
// tipovi unutar < … > na najvišoj razini
function typeArgs(t) {
  const i = t.indexOf('<'); if (i < 0) return [];
  const res = []; let d = 0, a = i + 1;
  for (let k = i + 1; k < t.length; k++) {
    const c = t[k];
    if (c === '<') d++; else if (c === '>') { if (!d) { res.push(t.slice(a, k).trim()); break; } d--; } else if (c === ',' && !d) { res.push(t.slice(a, k).trim()); a = k + 1; }
  }
  return res;
}
self.__zbPairLoad = rt => {
  if (rt.__zbPairT) return;
  self.__zbStringLoad && self.__zbStringLoad(rt);
  const P = rt.__zbPairT = { type: 'class', name: 'pair' }, U = rt.__zbTupT = { type: 'class', name: 'tuple' };
  const keys = x => Object.keys(x.v.members);
  const lv = x => { x.left = true; return x; };
  const isChars = x => rt.isArrayType(x) && rt.isCharType(x.t.eleType);
  const copy = x => rt.__zbIsV && rt.__zbIsV(x.t) ? rt.__zbVecCopy(x) : isStrT(x.t) ? mkStr(rt, strOf(rt, x)) : isPT(x.t) ? mk(x.t, keys(x).map(k => x.v.members[k])) : isChars(x) ? mkStr(rt, strOf(rt, x)) : rt.val(x.t, x.v);
  rt.__zbPairCopy = x => copy(x);
  const mk = (T, vals) => {
    const m = {}, ks = T === P ? ['first', 'second'] : vals.map((_, i) => '_' + i);
    if (T === P && vals.length !== 2) rt.raiseException('pair ima točno dva člana (zadano ' + vals.length + ')');
    vals.forEach((v, i) => { m[ks[i]] = lv(copy(v)); });
    return { t: T, v: { members: m }, left: false };
  };
  const prim = n => {
    n = intName(n.replace(/\bconst\b/g, ' ')); if (/^(?:unsigned )?(?:short|long|long long|unsigned|int)$/.test(n)) return rt.primitiveType(n);
    if (/^(int|double|float|char|bool)$/.test(n)) return rt.primitiveType(n);
    return null;
  };
  // vrijednost x pretvorena u tip zadan tekstom (int, double, string, pair<…>, tuple<…>)
  const conv = (x, tn) => {
    tn = (tn || '').trim();
    if (/^__zbv\d/.test(tn)) return rt.__zbVecConv(x, tn);
    if (/^string$/.test(tn)) return mkStr(rt, strOf(rt, x));
    if (/^(pair|tuple)\s*</.test(tn)) {
      if (!isPT(x.t)) rt.raiseException('vrijednost ' + rt.makeValueString(x) + ' nije ' + tn);
      const ta = typeArgs(tn), ks = keys(x);
      if (ta.length !== ks.length) rt.raiseException(tn + ' ima ' + ta.length + ' člana, a zadano je ' + ks.length);
      return mk(/^pair/.test(tn) ? P : U, ks.map((k, i) => conv(x.v.members[k], ta[i])));
    }
    const pt = prim(tn);
    if (pt && (rt.isPrimitiveType(x.t))) return rt.cast(pt, x);
    return copy(x);
  };
  const def = tn => {
    tn = tn.trim();
    if (/^__zbv\d/.test(tn)) return rt.__zbVecDef(tn);
    if (/^string$/.test(tn)) return mkStr(rt, '');
    if (/^(pair|tuple)\s*</.test(tn)) return mk(/^pair/.test(tn) ? P : U, typeArgs(tn).map(def));
    return rt.val(prim(tn) || rt.intTypeLiteral, 0);
  };
  rt.__zbPairDef = def; rt.__zbPairConv = conv;
  const S = x => strOf(rt, x);
  // usporedba član po član (kao u C++: prvo first, pa second …)
  const cmpv = (a, b) => {
    if (isPT(a.t) && isPT(b.t)) { const ka = keys(a), kb = keys(b); for (let i = 0; i < Math.min(ka.length, kb.length); i++) { const c = cmpv(a.v.members[ka[i]], b.v.members[kb[i]]); if (c) return c; } return ka.length - kb.length; }
    if (isStrT(a.t) || isStrT(b.t) || isChars(a) || isChars(b)) { const x = S(a), y = S(b); return x < y ? -1 : x > y ? 1 : 0; }
    return a.v < b.v ? -1 : a.v > b.v ? 1 : 0;
  };
  const B = v => rt.val(rt.boolTypeLiteral, v ? 1 : 0), op = f => ({ default: f });
  rt.__zbCmp = cmpv;
  const cmp = f => op((r, a, b) => B(f(cmpv(a, b))));
  const handlers = {
    'o(=)': op((r, l, x) => {
      if (!l.left) rt.raiseException('lijevo od = mora biti varijabla');
      if (x.t.name === '__zbbr') x = rt.__zbLike(l, x);
      if (!isPT(x.t)) rt.raiseException('vrijednost ' + rt.makeValueString(x) + ' nije ' + l.t.name);
      const old = l.v.members, ks = keys(x), m = {};
      ks.forEach(k => { const o = old[k], v = x.v.members[k]; m[k] = lv(!o ? copy(v) : isStrT(o.t) ? mkStr(rt, S(v)) : isPT(o.t) ? copy(v) : rt.isPrimitiveType(o.t) && rt.isPrimitiveType(v.t) ? rt.val(o.t, rt.cast(o.t, v).v) : copy(v)); });
      l.v = { members: m };
      return l;
    }),
    'o(==)': cmp(c => c === 0), 'o(!=)': cmp(c => c !== 0), 'o(<)': cmp(c => c < 0), 'o(>)': cmp(c => c > 0), 'o(<=)': cmp(c => c <= 0), 'o(>=)': cmp(c => c >= 0),
    'o(&)': op((r, x, y) => { if (y !== undefined) rt.raiseException('& nije definiran za ' + x.t.name); return rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x)); })
  };
  // vrijednosni tip kao u C++: prijenos u funkciju, povrat i pridruživanje kopiraju
  const oc = rt.cast.bind(rt);
  rt.cast = (t, v) => isPT(t) && v && isPT(v.t) ? copy(v) : oc(t, v);
  for (const T of [P, U]) rt.types[rt.getTypeSignature(T)] = { father: 'object', cConstructor(r, v) { v.v.members = {}; }, handlers };
  rt.regFunc((r, _, ...a) => mk(P, a), 'global', 'make_pair', ['?'], P);
  rt.regFunc((r, _, ...a) => mk(U, a), 'global', 'make_tuple', ['?'], U);
  rt.regFunc((r, _, x, ...ts) => conv(x, (x.t === P ? 'pair<' : 'tuple<') + ts.map(S).join(',') + '>'), 'global', '__as', ['?'], P);
  rt.regFunc((r, _, k, ...ts) => def(S(k) + '<' + ts.map(S).join(',') + '>'), 'global', '__pdef', ['?'], P);
  // polje parova promjenjive duljine (pair<…> a[n];): svaki element dobiva početni par
  rt.regFunc((r, _, a, k, ...ts) => { const arr = a.v.target, ty = S(k) + '<' + ts.map(S).join(',') + '>'; for (let i = a.v.position; i < arr.length; i++) arr[i] = lv(def(ty)); return rt.val(rt.voidTypeLiteral, undefined); }, 'global', '__pfill', ['?'], rt.voidTypeLiteral);
  // get<i>(t): sam član (može stajati lijevo od =)
  rt.regFunc((r, _, x, i) => {
    if (!isPT(x.t)) rt.raiseException('get<' + i.v + '> traži pair ili tuple');
    const ks = keys(x); if (!(i.v >= 0 && i.v < ks.length)) rt.raiseException('get<' + i.v + '>: ' + x.t.name + ' ima ' + ks.length + ' člana');
    return x.v.members[ks[i.v]];
  }, 'global', '__get', ['?'], rt.intTypeLiteral);
  // tie(a, b) = t  →  __tie(t, &a, &b)
  rt.regFunc((r, _, x, ...ps) => {
    if (!isPT(x.t)) rt.raiseException('tie traži pair ili tuple');
    const ks = keys(x); if (ps.length !== ks.length) rt.raiseException('tie: ' + ps.length + ' varijable, a ' + x.t.name + ' ima ' + ks.length + ' člana');
    ps.forEach((p, i) => {
      const tg = p.v && p.v.target; if (!tg || !('v' in tg)) return;
      const v = x.v.members[ks[i]];
      tg.v = isStrT(tg.t) ? mkStr(rt, S(v)).v : isPT(tg.t) ? copy(v).v : rt.isPrimitiveType(tg.t) && rt.isPrimitiveType(v.t) ? rt.cast(tg.t, v).v : copy(v).v;
    });
    return rt.val(rt.voidTypeLiteral, undefined);
  }, 'global', '__tie', ['?'], rt.voidTypeLiteral);
};
// tekst pair/tuple vrijednosti za tablicu: (1, "ana")
function pairShow(o, vs) { return '(' + Object.keys(o.v.members).map(k => { const m = o.v.members[k]; return isPT(m.t) ? pairShow(m, vs) : vs(m); }).join(', ') + ')'; }

/* izvorni kod: pair<…>/tuple<…> postaju pair/tuple uz pretvorbu u navedene tipove; retci ostaju isti */
// lambde ([](…){…}, [&], [=], [&x, y], auto ime = [..](…){…};) → imenovane funkcije
// ispred funkcije u kojoj su; uhvaćene varijable postaju dodatni parametri; retci ostaju isti
function cppLambdas(code) {
  self.__zbLamN = {};
  if (!/\[[\w\s&=,]*\]\s*(?:\(|\{|mutable)/.test(code)) return code;
  { const m0 = maskC(code); const E = []; for (const x of m0.matchAll(/(?<=[(,={<?:;&|]\s*|\breturn\s+)\[([\w\s&=,]*)\](?=\s*(?:mutable\s*)?\{)/g)) E.push([x.index + x[0].length, x.index + x[0].length, '()']); if (E.length) code = edit(code, E); }
  const FK = t => !!(self.__zbVecs && (self.__zbVecs.find(d => d.name === t.replace(/c$/, '')) || {}).l === 'function'), KW = new Set('return if else for while do switch case break continue true false const auto int double float char bool long short unsigned signed void string pair tuple make_pair make_tuple get sizeof new delete this nullptr struct class static cout cin endl first second std mutable'.split(' '));
  const TYR = '(?:const\\s+)?(?:unsigned\\s+|signed\\s+)?(?:long\\s+long|long|int|short|double|float|char|bool|string|auto|__zbv\\d+c?|(?:pair|tuple)\\s*<(?:[^<>;]|<[^<>;]*>)*>' + (self.__zbStructs || []).map(d => '|' + d.name).join('') + ')';
  const matchB = (m, i, o, c) => { let d = 0; for (; i < m.length; i++) { if (m[i] === o) d++; else if (m[i] === c && --d === 0) return i; } return -1; };
  const splitTop = s => { const r = []; let d = 0, a = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if ('<([{'.includes(c)) d++; else if ('>)]}'.includes(c)) d--; else if (c === ',' && !d) { r.push(s.slice(a, i)); a = i + 1; } } if (s.slice(a).trim()) r.push(s.slice(a)); return r.map(x => x.trim()); };
  const tyArgs = ty => { const i = ty.indexOf('<'); return i < 0 ? [] : splitTop(ty.slice(i + 1, ty.lastIndexOf('>'))); };
  const bare = ty => ty.replace(/\bconst\b/g, '').replace(/\s+/g, ' ').trim();
  // zadnja deklaracija varijable name u tekstu t: { ty, dims } ili null
  const declOf = (t, name) => {
    const re = new RegExp('(?<![\\w.])(' + TYR + ')\\s*(?:[*&]\\s*)?(?:\\w+\\s*(?:\\[[^\\]]*\\]\\s*)*(?:=[^,;]*)?,\\s*[*&]?\\s*)*\\b' + name + '\\s*((?:\\[[^\\]]*\\]\\s*)*)(?=[=;,){])', 'g');
    let r = null; for (const x of maskC(t).matchAll(re)) r = { ty: bare(x[1]) === 'auto' ? 'int' : bare(x[1]), dims: (x[2].match(/\[[^\]]*\]/g) || []) };
    return r;
  };
  let n = 0;
  for (let guard = 0; guard < 50; guard++) {
    const m = maskC(code);
    let f = null; for (const x of m.matchAll(/(?:((?:[(,={<?:;&|]|\breturn\b|<<)\s*)|\b(auto\s+(\w+)\s*=\s*))\[([\w\s&=,]*)\]\s*\(/g)) { const e = matchB(m, x.index + x[0].length - 1, '(', ')'); if (e > 0 && /^\s*(?:mutable\s*)?(?:->\s*[^{;]+?)?\s*\{/.test(m.slice(e + 1))) { f = x; break; } }
    if (!f) break;
    if (!f[2] && /\bauto\s+\w+\s*=\s*$/.test(m.slice(0, f.index + f[1].length))) { const y = /\bauto\s+(\w+)\s*=\s*$/.exec(m.slice(0, f.index + f[1].length)); const z = matchB(m, matchB(m, f.index + f[0].length - 1, '(', ')') + 1 + m.slice(matchB(m, f.index + f[0].length - 1, '(', ')') + 1).indexOf('{'), '{', '}'); if (/^\s*;/.test(m.slice(z + 1))) { const o = f; f = Object.assign([m.slice(y.index, o.index + o[0].length), undefined, y[0], y[1], o[4]], { index: y.index }); } }
    const named = f[3] || null, ls = f.index + (f[1] || f[2]).length, ps = f.index + f[0].length - 1, pe = matchB(m, ps, '(', ')');
    if (pe < 0) break;
    const ar = /^\s*(?:mutable\s*)?(?:->\s*([^{]+?))?\s*\{/.exec(m.slice(pe + 1));
    if (!ar) break;
    const bs = pe + 1 + ar[0].length - 1, be = matchB(m, bs, '{', '}');
    if (be < 0) break;
    let B = be + 1;
    if (named) { const sc = /^\s*;/.exec(m.slice(B)); if (!sc) break; B += sc[0].length; }
    const A = named ? f.index : ls;
    // početak funkcije u kojoj je lambda (iza zadnjeg ; ili } na razini 0) i dubina
    let d = 0, top = 0;
    for (let i = 0; i < A; i++) { const ch = m[i]; if (ch === '#' && !d) { while (i < A && m[i] !== '\n') i++; top = i + 1; continue; } if (ch === '{') d++; else if (ch === '}') { d--; if (!d) top = i + 1; } else if (ch === ';' && !d) top = i + 1; }
    for (;;) { if (top < A && /\s/.test(code[top])) top++; else if (code.startsWith('/*@0:0*/', top)) top += 8; else break; }
    const region = code.slice(top, A), body = code.slice(bs, be + 1), bodyM = maskC(body);
    const name = '__lambda' + (n++);
    const tyOfArg = e => {
      e = e.trim(); let x;
      if (/^"/.test(e)) return 'string';
      if (/^'/.test(e)) return 'char';
      if (/^-?\d+\.\d*|^-?\d*\.\d+/.test(e)) return 'double';
      if (/^-?\d+$/.test(e)) return 'int';
      if ((x = /^(\w+)\s*(\[[^\]]*\]\s*)*$/.exec(e))) { const dd = declOf(region, x[1]); if (dd) return dd.ty; }
      return 'int';
    };
    // tip elemenata za auto parametre: sort(A, …, lambda) ili prvi poziv ime(…)
    let autoTys = [];
    if (!named) {
      let dd = 0, k = ls - 1;
      for (; k >= 0; k--) { const ch = m[k]; if (')]}'.includes(ch)) dd++; else if ('([{'.includes(ch)) { if (!dd) break; dd--; } }
      const callee = (/(\w+)\s*$/.exec(m.slice(0, k)) || [])[1];
      if (k >= 0 && /^(sort|stable_sort)$/.test(callee || '')) { const a0 = splitTop(code.slice(k + 1, ls))[0], dd2 = a0 && /^\w+$/.test(a0) && declOf(region, a0); if (dd2) autoTys = [dd2.ty, dd2.ty]; }
    } else {
      const tail = maskC(code.slice(B)), s1 = new RegExp('\\b(?:sort|stable_sort)\\s*\\(\\s*(\\w+)[^;]*\\b' + named + '\\b').exec(tail);
      if (s1) { const dd2 = declOf(region, s1[1]); if (dd2) autoTys = [dd2.ty, dd2.ty]; }
      else { const c1 = new RegExp('(?<![\\w.])' + named + '\\s*\\(').exec(tail); if (c1) { const cs = B + c1.index + c1[0].length - 1, ce = matchB(maskC(code), cs, '(', ')'); if (ce > 0) autoTys = splitTop(code.slice(cs + 1, ce)).map(tyOfArg); } }
    }
    // parametri lambde
    const env = {}, params = splitTop(code.slice(ps + 1, pe).replace(/\/\*@[\d:]+\*\//g, '')).map((p, i) => {
      const q = /^(.*?)\s*([&*]?)\s*(\w+)\s*((?:\[[^\]]*\]\s*)*)$/.exec(p);
      if (!q) return p;
      let ty = q[1];
      if (/\bauto\b/.test(ty)) ty = ty.replace(/\bauto\b/, autoTys[i] || 'int');
      env[q[3]] = bare(ty);
      return ty + ' ' + q[2] + q[3] + q[4];
    });
    // uhvaćene varijable: slobodna imena iz tijela deklarirana u funkciji oko lambde
    const caps = [], capList = f[4].trim();
    if (capList) {
      const items = capList.split(',').map(s => s.trim()).filter(Boolean);
      const def = items.includes('&') ? '&' : items.includes('=') ? '=' : null, expl = {};
      for (const it of items) { const q = /^(&?)\s*(\w+)$/.exec(it); if (q) expl[q[2]] = q[1] ? '&' : '='; }
      const seen = new Set();
      for (const x of bodyM.matchAll(/(?<![\w.])(?<!->)(?<!::)([A-Za-z_]\w*)\b(\s*\()?/g)) {
        const id = x[1];
        if (seen.has(id) || KW.has(id) || id in env || x[2] && !FK((declOf(region, id) || { ty: '' }).ty)) continue;
        seen.add(id);
        const mode = expl[id] || def;
        if (!mode || declOf(body, id)) continue;
        const dd = declOf(region, id);
        if (!dd) continue;
        env[id] = dd.ty;
        const arr = dd.dims.length > 0, pt = /^(pair|tuple)\b/.test(dd.ty);
        const mut = /^\s*mutable\b/.test(ar[0]), md = new RegExp('(?<![\\w.])' + id + '\\s*(?:(?:[-+*/%]|<<)?=(?!=)|\\+\\+|--|\\.\\s*(?:push|pop|clear|insert|erase|append|resize))|(?:\\+\\+|--|>>)\\s*' + id + '\\b').test(maskC(code.slice(B)));
        const ref = mode === '&' && !arr && !pt || mode === '=' && mut && !arr, snap = named && mode === '=' && !arr && (mut || md) ? '__cap' + (n - 1) + '_' + id : null;
        caps.push({ id, snap, ty: dd.ty, param: arr ? dd.ty + ' ' + id + '[]' + dd.dims.slice(1).join('') : dd.ty + (ref ? ' &' : ' ') + id, ref, val: mode === '=' });
      }
    }
    for (const x of bodyM.matchAll(/(?<![\w.])([A-Za-z_]\w*)\b/g)) if (!(x[1] in env)) { const dd = declOf(body, x[1]); if (dd) env[x[1]] = dd.ty; }
    // povratni tip
    let ret = (ar[1] || '').trim();
    if (!ret) {
      const r = /\breturn\b([^;]*);/.exec(bodyM), e0 = r ? r[1].trim() : '', e = /\?/.test(e0) ? e0.slice(e0.indexOf('?') + 1).split(':').map(z => z.trim()).sort((a, b) => /^\d+$/.test(a) - /^\d+$/.test(b))[0] : e0;
      let y;
      if (!e) ret = 'void';
      else if (/[<>]=?|==|!=|&&|\|\||^!|\btrue\b|\bfalse\b/.test(e)) ret = 'bool';
      else if (/^\w+$/.test(e) && env[e]) ret = env[e];
      else if ((y = /^(\w+)\s*\(/.exec(e)) && matchB(e, y[0].length - 1, '(', ')') === e.length - 1 && !(y[1] in env) && (y = new RegExp('(?:^|[;}\\n])\\s*(' + TYR + ')\\s+' + y[1] + '\\s*\\([^;{}]*\\)\\s*\\{').exec(maskC(code)))) ret = bare(y[1]);
      else if ((y = /^(\w+)\s*\.\s*(first|second)$/.exec(e)) && env[y[1]]) ret = tyArgs(env[y[1]])[y[2] === 'first' ? 0 : 1] || 'int';
      else if (/"/.test(e) || (e.match(/\w+/g) || []).some(w => env[w] === 'string')) ret = 'string';
      else if (/\d\.\d|\.\d/.test(e) || (e.match(/\w+/g) || []).some(w => /double|float/.test(env[w] || ''))) ret = 'double';
      else ret = 'int';
    }
    let bodyT = body; for (const c of caps) if (c.ref && FK(c.ty)) bodyT = bodyT.replace(new RegExp('(?<![\\w."])' + c.id + '\\s*\\(', 'g'), '(' + c.id + ')(');
    const flat = (ret + ' ' + name + '(' + params.concat(caps.map(c => c.param)).join(', ') + ') ' + '\u0004').replace(/\/\/[^\n]*/g, '').replace(/\s*\n\s*/g, ' ').replace('\u0004', () => {
      // oznake /*@redak:stupac*/: korak po korak označava stvarni redak tijela lambde
      const ls0 = code.lastIndexOf('\n', bs - 1) + 1, mk = [...code.slice(ls0, bs).matchAll(/\/\*@(\d+):(\d+)\*\//g)].pop(), L0 = mk && +mk[1] ? +mk[1] : code.slice(0, bs).split('\n').length, c0 = mk && +mk[1] ? +mk[2] + bs - ls0 - mk.index - mk[0].length : bs - ls0;
      return bodyT.split('\n').map((s, i) => { s = s.replace(/^((?:[^"\n]|"(?:[^"\\\n]|\\.)*")*?)\/\/.*$/, '$1'); const t = s.trim(); return t || !i ? '/*@' + (L0 + i) + ':' + (i ? s.length - s.trimStart().length : c0) + '*/' + t : ''; }).filter(Boolean).join(' ');
    }) + ' /*@0:0*/ '; self.__zbLamN[name] = named || (/\bfunction\s*<[^;]*>\s*(\w+)\s*=\s*$/.exec(region) || /__zbv\d+\s+(\w+)\s*=\s*$/.exec(region) || [])[1] || 'lambda';
    const passArgs = caps.map(c => (c.ref ? '&' : '') + (c.snap || c.id)).join(', '), callArgs = caps.map(c => c.snap || c.id).join(', '), snaps = caps.filter(c => c.snap).map(c => c.ty + ' ' + c.snap + ' = ' + c.id + '; ').join('');
    // lambda kao vrijednost function<…>: funkcija s uhvaćenim varijablama; algoritmi primaju ime funkcije i uhvaćene varijable
    const cloT = '__zbclo(' + [name, ...caps.map(c => (c.ref && !c.val ? '&' : '') + (c.snap || c.id))].join(', ') + ')', algAt = (t, i) => { let q = 0; for (let k = i - 1; k >= 0; k--) { const ch = t[k]; if (')]}'.includes(ch)) q++; else if ('([{'.includes(ch)) { if (q) { q--; continue; } if (ch !== '(') return false; const c = /(\.\s*)?(\w+)\s*$/.exec(t.slice(0, k)); return !!c && (c[1] ? /^(?:sort|remove_if|unique|merge)$/.test(c[2]) : new RegExp('^(?:' + ALGS + '|__zsortd|qsort)$').test(c[2]) || !self.__zbVecNeed && !cpCt(code).includes('function')); } else if (ch === ';' && !q) return false; } return false; };
    const nl = (code.slice(A, B).match(/\n/g) || []).length;
    let tail = code.slice(B);
    if (named) {
      // uporabe imena do kraja funkcije: poziv ime(x, y) → __lambdaN(x, y, uhvaćene); ime kao argument → __lambdaN, &uhvaćene
      const tm = maskC(tail); let dd = d, end = tm.length;
      for (let i = 0; i < tm.length; i++) { if (tm[i] === '{') dd++; else if (tm[i] === '}' && --dd <= 0) { end = i; break; } }
      const eds = [];
      for (const x of tm.slice(0, end).matchAll(new RegExp('(?<![\\w.])' + named + '\\b(\\s*\\()?', 'g'))) {
        if (x[1]) { const cs = x.index + x[0].length - 1, ce = matchB(tm, cs, '(', ')'); eds.push([x.index, x.index + named.length, name]); if (ce > 0 && callArgs) eds.push([ce, ce, (tm.slice(cs + 1, ce).trim() ? ', ' : '') + callArgs]); }
        else eds.push([x.index, x.index + named.length, algAt(tm, x.index) ? name + (passArgs ? ', ' + passArgs : '') : cloT]);
      }
      tail = edit(tail, eds);
    }
    let head = code.slice(top, A), at = snaps;
    if (!named) { const im = /^\s*\(/.exec(maskC(tail));
      if (im) { const tm = maskC(tail), ce = matchB(tm, im[0].length - 1, '(', ')'); at = name; if (callArgs) tail = tail.slice(0, ce) + (tm.slice(im[0].length, ce).trim() ? ', ' : '') + callArgs + tail.slice(ce); }
      else if (algAt(m, A)) at = name + (passArgs ? ', ' + passArgs : ''); else { at = cloT; const sf = /(__zbv\d+)\s+(\w+)\s*=\s*$/.exec(head); if (sf && caps.some(c => c.id === sf[2])) head = head.slice(0, sf.index) + sf[1] + ' ' + sf[2] + '; ' + sf[2] + ' = '; } }
    code = code.slice(0, top) + flat + head + at + '\n'.repeat(nl) + tail;
  }
  return code;
}
// auto x = izraz: tip se uzima iz vrijednosti pri izvođenju (__zbauto)
self.__zbAutoT = (rt, T, x) => { let t = T; while (t && t.type === 'pointer' && t.ptrType === 'normal') t = t.targetType; if (!t || t.name !== '__zbauto') return T; if (!x || !x.t || x.t.name === 'void') rt.raiseException('auto traži početnu vrijednost'); return x.t; };
function cppPairs(code) { return cppPairs0(code).replace(/\bauto\b(?=\s*(?:[*&]\s*)*\w+\s*=(?!=))/g, (x, i, s) => (/["'\/]/.test(s.slice(s.lastIndexOf('\n', i) + 1, i)) && maskC(s.slice(s.lastIndexOf('\n', i) + 1, i + 4)).slice(-4) !== 'auto' ? x : '__zbauto')); }
// pair<…>(a, b), pair<…>{a, b} kao izraz → make_pair(a, b)
function cppPairTmp(code) {
  if (!/\b(?:pair|tuple)\s*</.test(code)) return code;
  for (let from = 0; ; ) {
    const m = maskC(code), re = /(?:[=(,{<?:]|\breturn)\s*((?:std\s*::\s*)?(pair|tuple)\s*)</g; re.lastIndex = from; const x = re.exec(m); if (!x) return code; from = x.index + 1;
    let d = 0, k = x.index + x[0].length - 1; for (; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>' && !--d) break; else if (/[;{}]/.test(m[k])) { k = m.length; } }
    const w = /^\s*([({])/.exec(m.slice(k + 1)); if (!w) continue; const o = k + w[0].length, a = x.index + x[0].length - 1 - x[1].length; let c = o, n = 0; d = 0;
    for (; c < m.length; c++) { if ('([{'.includes(m[c])) d++; else if (')]}'.includes(m[c]) && !--d) break; else if (m[c] === ',' && d === 1) n++; }
    if (c >= m.length || /\bfunction\s*<\s*$/.test(m.slice(0, a))) continue; const e = !/\S/.test(m.slice(o + 1, c)); if (e && /<[^>]*</.test(m.slice(a, k + 1))) continue;
    const t = e ? '__pdef("' + x[2] + '", ' + typeArgs(code.slice(a, k + 1).replace(/std\s*::\s*/g, '')).map(z => '"' + z.trim() + '"').join(', ') + ')' : (n ? 'make_' + x[2] : '') + '(' + code.slice(o + 1, c) + ')';
    code = code.slice(0, a) + t + code.slice(c + 1);
  }
}
function cppPairs0(code) {
  code = cppLambdas(cppCtad(cppPairTmp(code)));
  let m = maskC(code);
  // pokazivač na par: q->first → (*q).first
  if (/->\s*(?:first|second)\b/.test(m) && /\bpair\s*</.test(m)) { const Q = new Set([...m.matchAll(/\bpair\s*<[^;(){}]*>\s*\*\s*(?:const\s+)?(\w+)/g)].map(x => x[1])); for (let x, f = 0; ;) { const re = /(?<![\w.>])(\w+)\s*->\s*(?=(?:first|second)\b)/g; re.lastIndex = f; if (!(x = re.exec(m))) break; f = x.index + 1; if (!Q.has(x[1])) continue; code = code.slice(0, x.index) + '(*' + x[1] + ').' + code.slice(x.index + x[0].length); m = maskC(code); } }
  if (!/\b(pair|tuple|make_pair|make_tuple|tie)\b|\bget\s*</.test(m)) return code;
  let eds = [];
  const bal = (i, o, c) => { let d = 0; for (let k = i; k < m.length; k++) { if (m[k] === o) d++; else if (m[k] === c && --d === 0) return k; } return -1; };
  const parts = (a, b) => { const r = []; let d = 0, s = a; for (let k = a; k < b; k++) { const ch = m[k]; if ('([{<'.includes(ch)) d++; else if (')]}>'.includes(ch)) d--; else if (ch === ',' && !d) { r.push([s, k]); s = k + 1; } } r.push([s, b]); return r; };
  // get<i>(x) → __get(x, i)
  for (const g of m.matchAll(/\bget\s*<\s*(\d+)\s*>\s*\(/g)) { const o = g.index + g[0].length - 1, c = bal(o, '(', ')'); if (c < 0) continue; eds.push([g.index, o + 1, '__get('], [c, c, ', ' + g[1]]); }
  // tie(a, b) = izraz;  →  __tie(izraz, &a, &b);
  for (const t of m.matchAll(/\btie\s*\(/g)) {
    const o = t.index + t[0].length - 1, c = bal(o, '(', ')'), eq = /^\s*=(?!=)/.exec(m.slice(c + 1)); if (c < 0 || !eq) continue;
    const st = c + 1 + eq[0].length, semi = m.indexOf(';', st); if (semi < 0) continue;
    const vars = parts(o + 1, c).map(([x, y]) => code.slice(x, y).trim()).map(v => v === 'ignore' ? '0' : '&' + v);
    eds.push([t.index, semi, '__tie(' + code.slice(st, semi).trim() + ', ' + vars.join(', ') + ')']);
  }
  // tipovi varijabli i povratni tipovi funkcija (pair<…>/tuple<…>) za auto
  const vT = {}, fT = {};
  for (const x of m.matchAll(/\b(pair|tuple)\s*</g)) {
    let d = 0, e = -1; for (let k = x.index + x[0].length - 1; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>' && --d === 0) { e = k; break; } else if (';{}'.includes(m[k])) break; }
    if (e < 0) continue;
    const nm = /^\s*&?\s*(\w+)\s*(\()?/.exec(m.slice(e + 1)); if (!nm) continue;
    (nm[2] ? fT : vT)[nm[1]] = code.slice(x.index, e + 1).replace(/\s+/g, ' ');
  }
  const tyOf = ex => { ex = ex.trim(); let k; if ((k = /^(\w+)(?:\s*\[[^\]]*\])*$/.exec(ex)) && vT[k[1]]) return vT[k[1]]; if ((k = /^(\w+)\s*\(/.exec(ex)) && fT[k[1]]) return fT[k[1]]; return null; };
  // auto [x, y] = izraz;  →  T1 x = __get(izraz, 0); T2 y = __get(izraz, 1);
  for (const sb of m.matchAll(/\b(?:const\s+)?auto\s*(&?)\s*\[([^\]]*)\]\s*=/g)) {
    const st = sb.index + sb[0].length, semi = m.indexOf(';', st); if (semi < 0) continue;
    const ex = code.slice(st, semi).trim(), ns = sb[2].split(',').map(x => x.trim()), ta = typeArgs(tyOf(ex) || ''), rf = sb[1] && !/^const/.test(sb[0]) ? '&' : '';
    eds.push([sb.index, semi, ns.map((n, i) => (ta[i] || 'auto') + ' ' + rf + n + ' = __get(' + ex + ', ' + i + ')').join('; ')]);
  }
  // auto p = make_pair(…) / make_tuple(…) / funkcija koja vraća pair/tuple
  for (const au of m.matchAll(/\bauto(\s+)(\w+)\s*=\s*([^;]*)/g)) {
    const ex = code.slice(au.index + au[0].length - au[3].length, au.index + au[0].length);
    const t = /^\s*make_pair\b/.test(ex) ? 'pair' : /^\s*make_tuple\b/.test(ex) ? 'tuple' : tyOf(ex);
    if (t) eds.push([au.index, au.index + 4, t]);
  }
  code = edit(code, noOverlap(eds)); m = maskC(code); eds = [];
  const q = t => '"' + t.replace(/\s+/g, ' ').trim() + '"';
  const tlist = t => typeArgs(t).map(q).join(', ');
  // { a, {b, c} } → make_pair(a, make_pair(b, c)) prema tipu
  const brace = (a, b, ty) => {
    const ta = typeArgs(ty), ps = parts(a + 1, b);
    return 'make_' + (/^pair/.test(ty) ? 'pair' : 'tuple') + '(' + ps.map(([x, y], i) => {
      const t = code.slice(x, y), j = t.search(/\S/);
      if (j >= 0 && t[j] === '{' && /^(pair|tuple)\s*</.test(ta[i] || '')) { const e = bal(x + j, '{', '}'); return t.slice(0, j) + brace(x + j, e, ta[i]) + code.slice(e + 1, y); }
      return t;
    }).join(',') + ')';
  };
  const expr = (a, b, ty) => { // izraz za vrijednost navedenog tipa
    const t = code.slice(a, b), j = t.search(/\S/);
    if (j >= 0 && m[a + j] === '{') { const e = bal(a + j, '{', '}'); if (e >= 0 && e < b) return t.slice(0, j) + '__as(' + brace(a + j, e, ty) + ', ' + tlist(ty) + ')' + code.slice(e + 1, b); }
    if (/^\s*__zbel\(|^\s*\w[\w.\s]*(?:\[[^\]]*\]\s*)*$/.test(t) && !/^\s*\d/.test(t) && /&\s*\w+\s*=?\s*$/.test(code.slice(Math.max(0, a - 60), a))) return t; // for (auto &p : m)
    return ' __as(' + t.trim() + ', ' + tlist(ty) + ')';
  };
  const fnRet = []; // [od, do, tip] tijela funkcija koje vraćaju pair/tuple
  for (const x of m.matchAll(/\b(pair|tuple)\s*</g)) {
    const a = x.index, lt = a + x[0].length - 1; let d = 0, e = -1;
    for (let k = lt; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>' && --d === 0) { e = k; break; } else if (';{}'.includes(m[k])) break; }
    if (e < 0) continue;
    if (eds.some(([p, r]) => a >= p && a < r)) continue; // unutar već obrađenog tipa
    const ty = code.slice(a, e + 1).replace(/\s+/g, ' ');
    eds.push([a, e + 1, x[1]]);
    // što slijedi: ime i deklaracija, funkcija ili parametar
    const rest = m.slice(e + 1), nm = /^(\s*&?\s*)(\w+)\s*/.exec(rest);
    if (!nm) continue;
    const p0 = e + 1 + nm[0].length, ch = m[p0];
    let depth = 0; for (let k = 0; k < a; k++) { if (m[k] === '(') depth++; else if (m[k] === ')') depth--; }
    if (depth > 0 && !/^\s*for\b/.test(m.slice(m.lastIndexOf('(', a) - 4, a))) continue; // parametar funkcije
    if (ch === '(') {
      const c = bal(p0, '(', ')'), after = m.slice(c + 1);
      if (/^\s*(const\s*)?\{/.test(after)) { const ob = c + 1 + after.indexOf('{'); fnRet.push([ob, bal(ob, '{', '}'), ty]); continue; }
      if (/^\s*;/.test(after) && /^\s*$|^\s*(\w[\w\s<>,:*&]*\s[\s*&]*\w+\s*(,|$))/.test(m.slice(p0 + 1, c))) continue; // prototip
      eds.push([p0, c + 1, '= __as(make_' + x[1] + '(' + code.slice(p0 + 1, c) + '), ' + tlist(ty) + ')']);
      continue;
    }
    // deklaratori do ;  (pair<int,int> a, b = {1, 2};)
    const semi = (() => { let dd = 0; for (let k = e + 1; k < m.length; k++) { const c = m[k]; if ('([{'.includes(c)) dd++; else if (')]}'.includes(c)) dd--; else if (c === ';' && !dd) return k; } return -1; })();
    if (semi < 0) continue;
    for (const [s0, s1] of parts(e + 1, semi)) {
      const dm = /^(\s*&?\s*)(\w+)\s*/.exec(m.slice(s0, s1)); if (!dm) continue;
      // polje parova: pair<int, int> a[3] = {{1, 2}, {3, 4}};  i  pair<int, int> a[3];
      const am = /^\s*\[\s*(\d*)\s*\]\s*/.exec(m.slice(s0 + dm[0].length, s1));
      if (am) {
        const ab = s0 + dm[0].length + am[0].length;
        if (m[ab] === '=' ) {
          const ob = m.indexOf('{', ab), cb2 = ob >= 0 ? bal(ob, '{', '}') : -1;
          if (ob >= 0 && cb2 >= 0 && cb2 < s1) { for (const [x0, x1] of parts(ob + 1, cb2)) if (/\S/.test(m.slice(x0, x1))) eds.push([x0, x1, expr(x0, x1, ty)]); }
        } else if (/^\s*$/.test(m.slice(ab, s1)) && am[1]) {
          eds.push([s1, s1, ' = {' + Array.from({ length: +am[1] }, () => '__pdef(' + q(x[1]) + ', ' + tlist(ty) + ')').join(', ') + '}']);
        }
        continue;
      }
      // duljina zadana izrazom (pair<…> a[n];): elementi se popunjavaju odmah iza deklaracije, u istom retku
      const vm = /^\s*\[([^\]]+)\]\s*$/.exec(m.slice(s0 + dm[0].length, s1));
      if (vm && parts(e + 1, semi).length === 1) {
        eds.push([semi + 1, semi + 1, ' __pfill(' + dm[2] + ', ' + q(x[1]) + ', ' + tlist(ty) + ');']);
        continue;
      }
      const after = s0 + dm[0].length;
      if (m[after] === '=') eds.push([after + 1, s1, expr(after + 1, s1, ty)]);
      else if (m[after] === '{') { const c = bal(after, '{', '}'); eds.push([after, c + 1, '= __as(' + brace(after, c, ty) + ', ' + tlist(ty) + ')']); }
      else if (after >= s1 || /^\s*$/.test(m.slice(after, s1))) eds.push([s1, s1, ' = __pdef(' + q(x[1]) + ', ' + tlist(ty) + ')']);
    }
  }
  const inEd = (x, y) => eds.some(([p, r]) => x < Math.max(r, p + 1) && y > p);
  const stEnd = a => { let dd = 0; for (let k = a; k < m.length; k++) { const c = m[k]; if ('([{'.includes(c)) dd++; else if (')]}'.includes(c)) { if (!dd) return k; dd--; } else if ((c === ';' || c === ',') && !dd) return k; } return -1; };
  // p = {a, b};  (p je par ili n-torka)
  for (const x of m.matchAll(/\b(\w+)\s*(?:\[[^\[\];]*\]\s*)*=(?!=)\s*(?=\{)/g)) {
    const ty = vT[x[1]]; if (!ty) continue;
    const prev = m.slice(0, x.index).replace(/\s+$/, '').slice(-1);
    if (prev === '.' || prev === '>' && /-$/.test(m.slice(0, x.index).replace(/\s+$/, '').slice(0, -1))) continue;
    const a = x.index + x[0].length, e = stEnd(a); if (e < 0 || inEd(a, e)) continue;
    eds.push([a, e, expr(a, e, ty)]);
  }
  // f({a, b}): argument za parametar tipa pair/tuple
  const fP = {};
  for (const h of m.matchAll(/\b(\w+)\s*\(([^;{}()]*)\)\s*(?:const\s*)?\{/g)) {
    if (/^(if|for|while|switch|catch)$/.test(h[1])) continue;
    const o = h.index + h[0].indexOf('('), ps = parts(o + 1, o + 1 + h[2].length);
    const ts = ps.map(([x, y]) => { const t = code.slice(x, y).trim(), k = /^(?:const\s+)?((?:pair|tuple)\s*<[\s\S]*>)/.exec(t); return k ? k[1].replace(/\s+/g, ' ') : null; });
    if (ts.some(Boolean)) fP[h[1]] = ts;
  }
  for (const c of m.matchAll(/\b(\w+)\s*\(/g)) {
    const ts = fP[c[1]]; if (!ts) continue;
    const o = c.index + c[0].length - 1, cl = bal(o, '(', ')'); if (cl < 0) continue;
    if (/^\s*(const\s*)?\{/.test(m.slice(cl + 1))) continue; // zaglavlje funkcije
    parts(o + 1, cl).forEach(([x, y], i) => { if (ts[i] && /^\s*\{/.test(m.slice(x, y)) && !inEd(x, y)) eds.push([x, y, expr(x, y, ts[i])]); });
  }
  // return u funkciji koja vraća pair/tuple
  for (const [ob, cb, ty] of fnRet) for (const r of m.slice(ob, cb).matchAll(/\breturn\b/g)) {
    const a = ob + r.index + 6, semi = m.indexOf(';', a); if (semi < 0 || semi > cb) continue;
    // ; unutar zagrada
    let dd = 0, end = -1; for (let k = a; k < cb; k++) { const c = m[k]; if ('([{'.includes(c)) dd++; else if (')]}'.includes(c)) dd--; else if (c === ';' && !dd) { end = k; break; } }
    if (end > a && /\S/.test(m.slice(a, end))) eds.push([a, end, expr(a, end, ty)]);
  }
  return edit(code, noOverlap(eds));
}
// izmjene bez preklapanja (vanjska, raniji početak, ima prednost)
function noOverlap(eds) {
  eds.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const ok = []; let end = -1;
  for (const d of eds) if (d[0] >= end || (d[0] === d[1] && d[0] === end)) { ok.push(d); end = Math.max(end, d[1]); }
  return ok;
}


/* ---------- std::vector i std::array (C++) za JSCPP ----------
   vector<T> u kodu postaje ime tipa __zbvK (popis u __zbVecs), a svaki tip je zasebna JSCPP klasa;
   elementi su u v.v.a (isti oblik kao polje), pa su iteratori obični pokazivači na elemente; retci ostaju isti */
self.__zbVecs = null;
const VRE = /__zbv\d+c?\b/g;
const vecText = s => (self.__zbVecs ? String(s).replace(VRE, n => { const d = self.__zbVecs.find(q => q.name === n.replace(/c$/, '')); return d ? d.text : n; }).replace(/__zbbr\b/g, '{ … }').replace(/__zbn\b/g, 'size') : s);
const ALGS = 'sort|stable_sort|partial_sort|nth_element|reverse|min_element|max_element|minmax_element|count|count_if|find|find_if|find_if_not|accumulate|fill|fill_n|iota|copy|copy_if|copy_n|unique|remove|remove_if|replace|replace_if|binary_search|lower_bound|upper_bound|next_permutation|prev_permutation|for_each|all_of|any_of|none_of|transform|is_sorted|rotate|equal|swap_ranges|merge|partition|stable_partition|adjacent_find|partial_sum|inner_product|adjacent_difference|generate|set_union|set_intersection|set_difference|set_symmetric_difference|includes|is_permutation|__zbmaxl|inserter|distance|advance|next|prev|begin|end|size';
// spremnici koje program koristi: map i set samo uz odgovarajuće zaglavlje
const cpCt = m => { const i = [...m.matchAll(/#[ \t]*include[ \t]*<[ \t]*(map|set|unordered_map|unordered_set|queue|stack|deque|functional|bits)\b/g)].map(x => x[1]), a = i.includes('bits'), own = n => new RegExp('\\b(?:class|struct)\\s+' + n + '\\b').test(m);
  return ['vector', 'array', 'list', 'forward_list', ...(a || i.includes('map') ? ['map', 'multimap'] : []), ...(a || i.includes('set') ? ['set', 'multiset'] : []), ...(a || i.includes('unordered_map') ? ['unordered_map'] : []), ...(a || i.includes('unordered_set') ? ['unordered_set'] : []), ...(a || i.includes('queue') ? ['queue', 'priority_queue'] : []), ...(a || i.includes('stack') ? ['stack'] : []), ...(a || i.includes('deque') || i.includes('queue') || i.includes('stack') ? ['deque'] : []), 'function'].filter(n => !own(n)).join('|'); };
// tuple<int, vector<int>> t = {1, {2, 3}}: ugniježđena lista dobiva svoj tip, {1, vector<int>{2, 3}}
function tupVec(code) {
  const m = maskC(code); if (!/\b(?:pair|tuple)\s*<[^;(){}]*\bvector\s*</.test(m)) return code;
  const ins = [], T = '(?:std\\s*::\\s*)?(?:pair|tuple|vector)\\s*<', ang = i => { let d = 0; for (; i < m.length; i++) { if (m[i] === '<') d++; else if (m[i] === '>') { if (!--d) return i; } else if (/[;{}]/.test(m[i])) return -1; } return -1; };
  const args = t => { const a = t.indexOf('<'), L = []; let d = 0, p = a + 1; for (let k = a + 1; k < t.length - 1; k++) { if (/[<(]/.test(t[k])) d++; else if (/[>)]/.test(t[k])) d--; else if (t[k] === ',' && !d) { L.push(t.slice(p, k).trim()); p = k + 1; } } L.push(t.slice(p, t.length - 1).trim()); return L; };
  const kind = t => (/^(?:std\s*::\s*)?(pair|tuple|vector)\s*</.exec(t || '') || [])[1];
  const go = (o, t, tup) => { const k = kind(t); if (!k) return; if (tup && k === 'vector') ins.push([o, t.replace(/std\s*::\s*/g, '')]); const A = args(t); let d = 0, i = 0, st = true; for (let p = o; p < m.length; p++) { const c = m[p]; if (/[({[]/.test(c)) { if (d === 1 && c === '{' && st) go(p, k === 'vector' ? A[0] : A[i], k !== 'vector'); d++; if (d > 1) st = false; } else if (/[)}\]]/.test(c)) { if (!--d) return; } else if (d === 1 && c === ',') { i++; st = true; } else if (d === 1 && /\S/.test(c)) st = false; } };
  const V = Object.create(null); for (const x of m.matchAll(new RegExp('\\b' + T, 'g'))) { const e = ang(x.index + x[0].length - 1); if (e < 0) continue; const t = code.slice(x.index, e + 1), y = /^\s*&?\s*(\w+)\s*(=\s*)?(\{)?/.exec(m.slice(e + 1)); if (!y || !/\b(?:pair|tuple)\s*<.*\bvector\s*</.test(t)) continue; V[y[1]] = t; if (y[3]) go(e + y[0].length, t, false); }
  for (const x of m.matchAll(/\b(\w+)\s*(?:\.\s*push_back\s*\(\s*|=\s*)\{/g)) if (V[x[1]] && !/[>&]\s*$/.test(m.slice(0, x.index))) go(x.index + x[0].length - 1, /push_back/.test(x[0]) ? args(V[x[1]])[0] : V[x[1]], false);
  let r = code; for (const [p, t] of ins.sort((a, b) => b[0] - a[0])) r = r.slice(0, p) + t + r.slice(p); return r;
}
function cppVec(code) { code = tupVec(code);
  self.__zbVecs = null;
  let m = maskC(code);
  self.__zbHasIo = /#\s*include\s*<(?:iostream|bits)/.test(code);
  // funkcije koje program sam definira i one koje poziva
  self.__zbOwn = new Set([...m.matchAll(/(?:^|[;{}>\n])\s*(?!return\b|else\b)[\w:<>,\s*&]*?[\w>*&]\s+[*&]*(\w+)\s*\([^(){};]*\)\s*(?:const\s*)?\{/g)].map(x => x[1]));
  self.__zbUse = new Set([...m.matchAll(/\b(\w+)\s*\(/g)].map(x => x[1]));
  // for (tip x : izraz) koji nije pretvoren ranije (ZDyn.forRun), usporedbe greater<>() i iteratori idu i bez vectora
  const CT = cpCt(m), RC = (s, f) => new RegExp(s.replace('#', CT), f), hasV = RC('\\b(?:#)\\s*<').test(m), hasA = new RegExp('\\b(?:' + ALGS + ')\\s*\\(').test(m), hasR = /\bfor\s*\([^;{}]*[^:]:[^:]/.test(m);
  self.__zbVecNeed = false;
  const hasB = self.__zbHasIo && /\b(?:struct|class)\b/.test(m) && /[\w\])]\s*=\s*\{/.test(m);
  if (!hasV && !hasA && !hasR && !hasB) return code; code = cppPairTmp(code); m = maskC(code);
  const nl = s => '\n'.repeat((s.match(/\n/g) || []).length);
  const cut = (a, b, t) => { const miss = nl(code.slice(a, b)).length - nl(t).length; if (miss > 0) t += '\n'.repeat(miss); code = code.slice(0, a) + t + code.slice(b); m = maskC(code); return a + t.length; };
  const close = a => { const o = m[a], c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let k = a; k < m.length; k++) { if (m[k] === o) d++; else if (m[k] === c && --d === 0) return k; } return -1; };
  const closeT = a => { let d = 0; for (let k = a; k < m.length; k++) { const c = m[k]; if (c === '<') d++; else if (c === '>') { if (--d === 0) return k; } else if (c === ';' || c === '{' || c === '}') return -1; } return -1; };
  const ws = k => { while (/\s/.test(m[k] || '')) k++; return k; };
  for (let x; (x = /\bstd\s*::\s*/.exec(m)); ) { code = code.slice(0, x.index) + ' '.repeat(x[0].length).replace(/ /g, (c, i) => (x[0][i] === '\n' ? '\n' : ' ')) + code.slice(x.index + x[0].length); m = maskC(code); }
  // greater<int>() i less<int>() → usporedba
  for (let x; (x = /\b(greater|less|greater_equal|less_equal)\s*<\s*([^<>;{}()]*(?:<[^<>;{}()]*>)?[^<>;{}()]*)>\s*(?:\(\s*\)|\{\s*\})/.exec(m)); ) { const t = x[2].trim() || 'auto'; cut(x.index, x.index + x[0].length, '[](' + t + ' a, ' + t + ' b) { return a ' + { greater: '>', less: '<', greater_equal: '>=', less_equal: '<=' }[x[1]] + ' b; }'); }
  // plus, multiplies u accumulate
  for (let x; (x = /\b(multiplies|plus|minus)\s*<\s*(\w*)\s*>\s*(?:\(\s*\)|\{\s*\})/.exec(m)); ) { const t = x[2] || 'auto'; cut(x.index, x.index + x[0].length, '[](' + t + ' a, ' + t + ' b) { return a ' + { multiplies: '*', plus: '+', minus: '-' }[x[1]] + ' b; }'); }
  // sort(v.rbegin(), v.rend()) → silazno
  for (let x; (x = /\b(sort|stable_sort)\s*\(\s*([\w.\[\]]+)\s*\.\s*rbegin\s*\(\s*\)\s*,\s*\2\s*\.\s*rend\s*\(\s*\)\s*\)/.exec(m)); ) cut(x.index, x.index + x[0].length, '__zsortd(' + x[2] + '.begin(), ' + x[2] + '.end())');
  // typedef vector<int> VI;  using VI = vector<int>;
  for (let x; (x = RC('\\btypedef\\s+(?=(?:#)\\s*<)').exec(m)); ) { const o = m.indexOf('<', x.index), e = closeT(o); if (e < 0) break; const q = /^\s*(\w+)\s*;/.exec(m.slice(e + 1)); if (!q) break; const t = code.slice(x.index + x[0].length, e + 1), z = e + 1 + q[0].length; cut(x.index, z, ' '.repeat(z - x.index)); code = code.slice(0, z) + code.slice(z).replace(new RegExp('\\b' + q[1] + '\\b', 'g'), t); m = maskC(code); }
  for (let x; (x = RC('\\busing\\s+(\\w+)\\s*=\\s*(?=(?:#)\\s*<)').exec(m)); ) { const o = m.indexOf('<', x.index), e = closeT(o); if (e < 0) break; const z = m.indexOf(';', e) + 1; if (!z) break; const t = code.slice(x.index + x[0].length, e + 1); cut(x.index, z, ' '.repeat(z - x.index)); code = code.slice(0, z) + code.slice(z).replace(new RegExp('\\b' + x[1] + '\\b', 'g'), t); m = maskC(code); }
  const V = [], norm = t => t.trim().replace(/\s+/g, ' ');
  const reg = (kind, inner) => {
    // unutarnji vector<…>
    for (let g = 0; g < 20; g++) { const x = RC('\\b(#)\\s*<').exec(inner); if (!x) break; let d = 0, k = x.index + x[0].length - 1; for (; k < inner.length; k++) { if (inner[k] === '<') d++; else if (inner[k] === '>' && --d === 0) break; } inner = inner.slice(0, x.index) + reg(x[1], inner.slice(x.index + x[0].length, k)) + inner.slice(k + 1); }
    let n = null, el = norm(inner);
    if (/(?:map|set)$/.test(kind)) { // map<K, V>: elementi su parovi poredani po ključu; set<K>: poredani elementi
      const A = []; let d = 0, c = ''; for (const h of el) { if (h === '<' || h === '(') d++; else if (h === '>' || h === ')') d--; if (h === ',' && !d) { A.push(norm(c)); c = ''; } else c += h; } A.push(norm(c));
      const mp = /map$/.test(kind), K = A[0].replace(/^const /, ''), vv = mp ? (A[1] || '').replace(/^struct /, '').replace(/^size_t$/, 'int') : null, cp = A[mp ? 2 : 1]; let ds = false, cf;
      if (cp) { const g = /^greater\s*<[^<>]*(?:<[^<>]*>)?\s*>$/.test(cp); if (!g && !/^less\s*</.test(cp)) { if (/^unordered/.test(kind) || !/^\w+$/.test(cp)) throw new Error('0:1 ' + kind + ': usporedba može biti less, greater ili struktura s operatorom ()'); cf = cp; } ds = g; }
      const e2 = mp ? 'pair<' + K + ', ' + vv + '>' : K; let q = V.find(z => z.el === e2 && z.l === kind && z.ds === ds && z.cf === cf);
      if (!q) { const sh = t => t.replace(VRE, z => V.find(q => q.name === z).text); V.push(q = { name: '__zbv' + V.length, el: e2, n: null, l: kind, mp, st: !mp, un: /^unordered/.test(kind), mu: /multi/.test(kind), ds, cf, k: K, vv, text: kind + '<' + sh(K) + (mp ? ', ' + sh(vv) : '') + (cf ? ', ' + cf : ds ? ', greater<' + sh(K) + '>' : '') + '>' }); }
      return q.name;
    }
    let ds, cf; if (/^(?:queue|stack|priority_queue)$/.test(kind)) { // drugi argument je spremnik, treći usporedba
      const A = []; let d = 0, c = ''; for (const h of el) { if (h === '<' || h === '(') d++; else if (h === '>' || h === ')') d--; if (h === ',' && !d) { A.push(norm(c)); c = ''; } else c += h; } A.push(norm(c)); el = A[0];
      if (kind === 'priority_queue') { const cp = A[2] || ''; if (/^greater\s*</.test(cp)) ds = true; else if (cp && !/^less\s*</.test(cp)) { if (!/^\w+$/.test(cp)) throw new Error('0:1 priority_queue: usporedba može biti less, greater ili struktura s operatorom ()'); cf = cp; } } }
    if (kind === 'array') { const j = el.lastIndexOf(','); n = norm(el.slice(j + 1)); el = norm(el.slice(0, j)); }
    el = el.replace(/^const /, '').replace(/^struct /, '').replace(/^size_t$/, 'int');
    const l = /list$|^(?:queue|stack|priority_queue|deque|function)$/.test(kind) && kind; let d = V.find(q => q.el === el && q.n === n && q.l === l && q.ds === ds && q.cf === cf);
    if (!d) { const show = el.replace(VRE, z => V.find(q => q.name === z).text); V.push(d = { name: '__zbv' + V.length, el, n, l, ds, cf, ad: /queue$|^stack$/.test(kind), text: kind + '<' + show + (n !== null ? ', ' + n : '') + (ds || cf ? ', vector<' + show + '>, ' + (cf || 'greater<' + show + '>') : '') + '>' }); }
    return d.name;
  };
  // predložak s pokazivačem: V() → NULL
  for (let x; (x = /(?<=[,({=]\s*)\w+\s*\*\s*\(\s*\)/.exec(m)); ) cut(x.index, x.index + x[0].length, '(' + x[0].replace(/\s*\(\s*\)$/, '') + ')NULL');
  for (let from = 0; ; ) {
    const re = RC('\\b(#)\\s*<', 'g'); re.lastIndex = from; const x = re.exec(m); if (!x) break;
    if (/#\s*include\s*$/.test(m.slice(Math.max(0, x.index - 20), x.index))) { from = x.index + x[0].length; continue; }
    const e = closeT(x.index + x[0].length - 1); if (e < 0) { from = x.index + x[0].length; continue; }
    from = cut(x.index, e + 1, reg(x[1], code.slice(x.index + x[0].length, e)));
  }
  if (V.length) self.__zbVecs = V;
  const elOf = n => V.find(q => q.name === n).el;
  // vector<int>::iterator → int *
  for (let x; (x = /\b(__zbv\d+)\s*::\s*((?:const_)?(?:reverse_)?iterator|value_type|size_type)\b/.exec(m)); ) {
    const z = cut(x.index, x.index + x[0].length, /iter/.test(x[2]) ? elOf(x[1]) + ' *' : x[2] === 'size_type' ? 'int' : elOf(x[1]));
    // it = v.begin(), kraj = v.end(): zvjezdica treba svakom imenu
    if (/iter/.test(x[2]) && /^\s*\w+\s*[=,]/.test(m.slice(z))) { const C = []; let d = 0; for (let k = z; k < m.length; k++) { const ch = m[k]; if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) { if (!d) { C.length = 0; break; } d--; } else if (ch === ';') break; else if (ch === ',' && !d) C.push(k); } for (const k of C.reverse()) if (/^,\s*\w+\s*[=,;]/.test(m.slice(k))) cut(k, k + 1, ', *'); }
  }
  // const vector<int> &v: čita se bez kopiranja
  for (let x; (x = /\bconst\s+(__zbv\d+)\s*&\s*(?=\w+\s*[,)])/.exec(m)); ) cut(x.index, x.index + x[0].length, x[1] + 'c ');
  for (let x; (x = /\bconst\s+(?=__zbv\d+\b)/.exec(m)); ) cut(x.index, x.index + x[0].length, '');
  // { a, { b, c } } → __zbbr(a, __zbbr(b, c)); isto i Ime{a, b}
  const br = (a, b) => { // tekst izraza
    let t = code.slice(a, b), k = maskC(t);
    for (let x; (x = /(?:\b(?!return\b)[A-Za-z_]\w*\s*)?\{/.exec(k)); ) {
      const o = x.index + x[0].length - 1; let d = 0, z = o; for (; z < k.length; z++) { if (k[z] === '{') d++; else if (k[z] === '}' && --d === 0) break; }
      if (z >= k.length) break; const pre = k.slice(0, x.index);
      // tijelo lambde ostaje
      if (/[)\]]\s*(?:mutable\s*)?(?:->\s*\w*\s*)?$/.test(pre) || /->\s*$/.test(pre)) { k = k.slice(0, o) + '\u0001' + k.slice(o + 1, z) + '\u0001' + k.slice(z + 1); const body = k.slice(o + 1, z).replace(/[{}]/g, '\u0001'); k = k.slice(0, o + 1) + body + k.slice(z); continue; }
      t = t.slice(0, x.index) + '__zbbr(' + t.slice(o + 1, z) + ')' + t.slice(z + 1); k = maskC(t);
    }
    return t;
  };
  const IL = n => n + '_il(';
  // privremeni vector<int>(3, 7), vector<int>{1, 2}
  for (let from = 0; ; ) {
    const re = /\b(__zbv\d+)\s*([({])/g; re.lastIndex = from; const x = re.exec(m); if (!x) break;
    const o = x.index + x[0].length - 1, c = close(o); if (c < 0) break;
    const t = x[2] === '{' ? IL(x[1]) + br(o + 1, c).trim() + ')' : x[1] + '_mk(' + code.slice(o + 1, c) + ')';
    cut(x.index, c + 1, t); from = x.index + x[1].length + 3;
  }
  // deklaracije: v(5, 1), v{1, 2}, v = {1, 2}, v[3] …
  const vars = new Map(), params = new Map(), rets = [];
  const TYARG = new RegExp('^\\s*$|^\\s*(?:const\\s+)?(?:(?:unsigned|long|short|int|double|float|char|bool|string|void|auto|__zbv\\d+c?|pair|tuple)\\b|\\w+\\s*[&*]*\\s+[&*]*\\w+)');
  for (let from = 0; ; ) {
    const re = /\b(__zbv\d+)(c?)\s+(?=\w)|\b(__zbv\d+)(c?)\s*[&*]+\s*(?=\w)/g; re.lastIndex = from; const x = re.exec(m); if (!x) break;
    const n = x[1] || x[3], c0 = x[2] || x[4]; let k = x.index + x[0].length; from = k;
    const nm = /^\w+/.exec(m.slice(k))[0], a = ws(k + nm.length);
    if (m[a] === '(' && x[1]) {
      const c = close(a); if (c < 0) continue; const arg = m.slice(a + 1, c);
      const w0 = /^\s*(?:const\s+)?([A-Za-z_]\w*)\s*[&*]*\s+[&*]*\w+/.exec(arg) || /^\s*(\d)/.exec(arg), nt = w0 && !/^(?:const|unsigned|long|short|int|double|float|char|bool|string|void|auto|pair|tuple|__zbv\d+c?)$/.test(w0[1]) && (/\d/.test(w0[1][0]) || !new RegExp('\\b(?:struct|class|enum|typename)\\s+' + w0[1] + '\\b').test(m));
      if (TYARG.test(arg) && !nt) { const b = ws(c + 1); if (m[b] === '{') rets.push({ n, name: nm }); continue; }
    }
    if (c0 || !x[1]) { vars.set(nm, n); continue; }
    // parametar funkcije
    if ((m[a] === ',' || m[a] === ')') && (() => { let d = 0; for (let q = x.index - 1; q >= 0; q--) { const ch = m[q]; if (ch === ')' || ch === ']') d++; else if (ch === '(' || ch === '[') { if (!d) return true; d--; } else if (/[;{}]/.test(ch)) return false; } return false; })()) { vars.set(nm, n); continue; }
    // popis varijabli
    for (;;) {
      const q = /^\w+/.exec(m.slice(k)); if (!q) break; vars.set(q[0], n); let e = ws(k + q[0].length);
      while (m[e] === '[') { const c = close(e); if (c < 0) break; e = ws(c + 1); }
      if (m[e] === '(') { const c = close(e); e = cut(e, c + 1, ' = ' + n + '_mk(' + br(e + 1, c) + ')'); }
      else if (m[e] === '{') { const c = close(e); e = cut(e, c + 1, ' = ' + IL(n) + br(e + 1, c).trim() + ')'); }
      else if (m[e] === '=') { const s = ws(e + 1); if (m[s] === '{') { const c = close(s); if (m[ws(k + q[0].length)] === '[') { // polje vectora
        const ps = split(s + 1, c); let t = ps.map(([y, z]) => { const w = ws(y); return m[w] === '{' ? IL(n) + br(w + 1, close(w)).trim() + ')' : code.slice(y, z); }).join(', '); e = cut(s + 1, c, t) + 1; }
      else e = cut(s, c + 1, IL(n) + br(s + 1, c).trim() + ')'); } }
      let d = 0; for (; e < m.length; e++) { const ch = m[e]; if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) { if (!d) break; d--; } else if (!d && (ch === ',' || ch === ';')) break; }
      if (m[e] !== ',') break; k = ws(e + 1);
    }
  }
  function split(a, b) { const r = []; let d = 0, s = a; for (let k = a; k < b; k++) { const c = m[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) { r.push([s, k]); s = k + 1; } } if (m.slice(s, b).trim()) r.push([s, b]); return r; }
  // v = {1, 2};  m[i] = {1, 2};
  for (const [nm, n] of vars) for (let from = 0; ; ) {
    const re = new RegExp('(?<![\\w.])' + nm + '\\s*((?:\\[[^\\[\\]]*\\]\\s*)*)=\\s*\\{', 'g'); re.lastIndex = from; const x = re.exec(m); if (!x) break; from = x.index + nm.length;
    const o = x.index + x[0].length - 1, c = close(o), MP = V.find(q => q.name === n); if (MP && MP.mp && (x[1].match(/\[/g) || []).length === 1 && c > 0) { const i0 = m.indexOf('[', x.index); cut(x.index, c + 1, nm + '.insert_or_assign(' + code.slice(i0 + 1, close(i0)) + ', ' + (/^__zbv\d+$/.test(MP.vv) ? IL(MP.vv) : '__zbbr(') + br(o + 1, c).trim() + '))'); continue; } let t = n; for (let i = (x[1].match(/\[/g) || []).length; i > 0 && /^__zbv/.test(t || ''); i--) t = elOf(t);
    if (c > 0) cut(o, c + 1, /^__zbv\d+$/.test(t) ? IL(t) + br(o + 1, c).trim() + ')' : code.slice(o, c + 1));
  }
  // return {…} iz funkcije koja vraća vector
  for (const r of rets) {
    const x = new RegExp('\\b' + r.n + '\\s+' + r.name + '\\s*\\([^()]*\\)\\s*\\{').exec(m); if (!x) continue; let o = x.index + x[0].length - 1;
    for (let from = o; ; ) { const e = close(o), re = /\breturn\s*\{/g; re.lastIndex = from; const y = re.exec(m); if (!y || y.index > e) break; const s = y.index + y[0].length - 1, c = close(s); cut(s, c + 1, ' ' + IL(r.n) + br(s + 1, c).trim() + ')'); from = y.index + 6; }
  }
  // funkcije s parametrom vector: f({1, 2})
  const fP = {};
  for (const h of m.matchAll(/\b(\w+)\s*\(([^;{}()]*)\)\s*(?:const\s*)?[{;]/g)) { const ps = h[2].split(',').map(p => (/^\s*(?:const\s+)?(__zbv\d+)c?\b\s*&?\s*\w*/.exec(p) || [])[1] || null); if (ps.some(Boolean) && !fP[h[1]]) fP[h[1]] = ps; }
  for (const f in fP) for (let from = 0; ; ) { const re = new RegExp('(?<![\\w.])' + f + '\\s*\\(', 'g'); re.lastIndex = from; const x = re.exec(m); if (!x) break; const o = x.index + x[0].length - 1; from = o; const c = close(o); if (c < 0) continue; const ps = split(o + 1, c); for (let i = ps.length - 1; i >= 0; i--) { const s = ws(ps[i][0]); if (fP[f][i] && m[s] === '{') cut(s, close(s) + 1, IL(fP[f][i]) + br(s + 1, close(s)).trim() + ')'); } }
  // v.push_back({…}), v.insert(it, {…}), m[i].push_back({…})
  if (V.length) for (let from = 0; ; ) { const re = /\.\s*(push_back|push|insert|insert_after|assign|push_front|resize|emplace_back|emplace|insert_or_assign|find|count|contains|lower_bound|upper_bound|equal_range|erase|at)\s*\(/g; re.lastIndex = from; const x = re.exec(m); if (!x) break; const o = x.index + x[0].length - 1; from = o; const c = close(o); if (c > 0 && /\{/.test(m.slice(o, c))) cut(o + 1, c, br(o + 1, c)); }
  for (let from = 0; ; ) { const re = /\b(?:max|min)\s*\(\s*\{/g; re.lastIndex = from; const x = re.exec(m); if (!x) break; const o = x.index + x[0].length - 1, c = close(o); from = o; if (c < 0) continue; cut(o, c + 1, '__zbbr(' + code.slice(o + 1, c) + ')'); }
  // v[i] = {a, b};  v.back() = {…};  o.p = {…};  (par, n-torka ili struktura): tip određuje lijeva strana
  if (V.length || hasB) for (let from = 0; ; ) {
    const re = /(^|[;{}):]|\belse\b)(\s*)((?:\(\s*\*\s*\w+\s*\)|\*?\s*[A-Za-z_]\w*)\s*(?:\[(?:[^\[\];{}]|\[[^\[\];{}]*\])*\]\s*|(?:\.|->)\s*\w+\s*(?:\([^();{}]*\)\s*)?)*)=\s*\{/g; re.lastIndex = from; const x = re.exec(m); if (!x) break; const o = x.index + x[0].length - 1, c = close(o); from = o;
    if (c > 0 && /^\s*;/.test(m.slice(c + 1))) cut(o, c + 1, '__zbbr(' + br(o + 1, c).trim() + ')');
  }
  // vidi li se deklaracija s mjesta a na mjestu b (blokovi i parametri)
  const vis = (a, b) => { let d = 0, p = 0; for (let k = a; k < b; k++) { const c = m[k]; if (c === '(') p++; else if (c === ')') { if (--p < 0) { while (k < b && m[k] !== '{' && m[k] !== ';') k++; if (m[k] === ';') return false; const e = close(k); return e < 0 || e > b; } } else if (c === '{') d++; else if (c === '}' && --d < 0) return false; } return true; };
  // for (tip x : izraz) naredba → petlja s indeksom
  let g = 0;
  for (let from = 0; ; ) {
    const re = /\bfor\s*\(/g; re.lastIndex = from; const x = re.exec(m); if (!x) break; const o = x.index + x[0].length - 1; from = o; const c = close(o); if (c < 0) continue;
    let d = 0, q = -1; for (let k = o + 1; k < c; k++) { const ch = m[k]; if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--; else if (!d && (ch === ';' || ch === '?')) { q = -2; break; } else if (!d && ch === ':' && m[k + 1] !== ':' && m[k - 1] !== ':') { q = k; break; } } if (q < 0) continue;
    const D = /^\s*(const\s+)?([\s\S]*?)(&{0,2})\s*(\w+)\s*$/.exec(code.slice(o + 1, q)) || /^\s*(const\s+)?(auto)\s*(&{0,2})\s*(\[\s*\w+(?:\s*,\s*\w+)*\s*\])\s*$/.exec(code.slice(o + 1, q)); if (!D) continue;
    let ex = code.slice(q + 1, c).trim(), pre = ''; const id = '__zbr' + (++g), au = /^\s*auto\s*$/.test(D[2]);
    const root = (/^(\w+)$/.exec(ex) || [])[1], near = root && [...m.slice(0, x.index).matchAll(new RegExp('\\b(__zbv\\d+)c?\\s*&?\\s*(?:\\w+\\s*,\\s*)*' + root + '(?!\\w)', 'g'))].filter(z => vis(z.index, x.index)).pop(), vt = root && (near && vars.get(root) !== near[1] && /^__zbv\d+c?$/.test(vars.get(root) || '') ? near[1] : vars.get(root));
    if (/^\{/.test(ex)) { const z = maskC(ex), els = z.slice(1, -1); const T = au ? (/"/.test(els) ? 'string' : /'/.test(els) ? 'char' : /\./.test(els) ? 'double' : 'int') : D[2].trim(); if (!V.some(w => w.el === T && w.n === null && !w.l)) V.push({ name: '__zbv' + V.length, el: T, n: null, text: 'vector<' + T + '>' }); self.__zbVecs = V; pre = V.find(w => w.el === T && w.n === null && !w.l).name + ' __zbl' + g + ' = ' + V.find(w => w.el === T && w.n === null && !w.l).name + '_il(' + ex.slice(1, -1) + '); '; ex = '__zbl' + g; }
    else if (/\(/.test(ex)) { pre = 'auto __zbl' + g + ' = ' + ex + '; '; ex = '__zbl' + g; }
    // kraj tijela
    let b = ws(c + 1), e; const one = m[b] !== '{';
    if (!one) e = close(b); else { let dd = 0; e = b; const stm = k => { k = ws(k); if (m[k] === '{') return close(k); const h = /^(for|while|if)\s*(?=\()/.exec(m.slice(k)); if (h) { let z = stm(close(k + h[0].length) + 1); const el = /^\s*else\b/.exec(m.slice(z + 1)); if (h[1] === 'if' && el) z = stm(z + 1 + el[0].length); return z; } for (let i = k; i < m.length; i++) { if ('([{'.includes(m[i])) dd++; else if (')]}'.includes(m[i])) dd--; else if (m[i] === ';' && !dd) return i; } return m.length; }; e = stm(b); }
    const et = vt ? elOf(vt) : null, ty = au && et ? et : D[2].trim(), ref = D[3] && !D[1];
    const kd = vt ? V.find(q => q.name === vt.replace(/c$/, '')) : null, mpAny = V.some(q => q.mp !== undefined), SB = D[4][0] === '[' && D[4].slice(1, -1).split(',').map(z => z.trim()), TU = et && /^tuple\b/.test(et), PA = SB && et && /^(?:pair|tuple)\b/.test(et) ? typeArgs(et) : ['auto', 'auto'], dc = SB ? SB.map((n, i) => PA[i] + (ref || D[3] ? ' &' : ' ') + n + ' = ' + (TU ? 'get<' + i + '>(' : '') + '__zbel(' + ex + ', ' + id + ')' + (TU ? ')' : '.' + ['first', 'second'][i]) + ';').join(' ') : (kd ? kd.mp !== undefined : mpAny) ? ty + (ref ? ' &' : ' ') + D[4] + ' = __zbel(' + ex + ', ' + id + ');' : ty + (ref ? ' &' : ' ') + D[4] + ' = ' + ex + '[' + id + '];';
    const body = (one ? ' ' + code.slice(c + 1, e + 1) : code.slice(b + 1, e)), hd = pre ? '{ ' + pre : '', tl = pre ? ' }' : '';
    cut(x.index, e + 1, hd + 'for (int ' + id + ' = 0; ' + id + ' < __zbn(' + ex + '); ' + id + '++) ' + nl(code.slice(x.index, b)) + '{ ' + dc + body + ' }' + tl);
    from = x.index + hd.length + 4;
  }
  // m.begin()->first → (*m.begin()).first
  if (V.some(q => q.mp !== undefined)) for (let x; (x = /(?:\.|->)\s*(?:c?r?begin|find|lower_bound|upper_bound)\s*\(/g, [...m.matchAll(x)].find(y => { let d = 0, k = y.index + y[0].length - 1; for (; k < m.length; k++) { if (m[k] === '(') d++; else if (m[k] === ')' && !--d) break; } const w = /^\s*->/.exec(m.slice(k + 1)); if (!w) return false; let i = y.index; for (;;) { while (i > 0 && /[)\]]/.test(m[i - 1])) { let e = 0; for (i--; i >= 0; i--) { if (')]'.includes(m[i])) e++; else if ('(['.includes(m[i]) && !--e) break; } } while (i > 0 && /[\w$]/.test(m[i - 1])) i--; if (m[i - 1] === '.') i--; else if (m.slice(i - 2, i) === '->') i -= 2; else break; } cut(k + 1, k + 1 + w[0].length, ').'); cut(i, i, '(*'); return true; })); ) ;
  // it->first i kad nema struktura
  if (!/\bstruct\b/.test(m) && /->\s*(?:first|second|size|push_back|begin|end|length)\b/.test(m)) for (let x; (x = /(?<![\w.>])((?:\w+\s*\.\s*)*\w+)\s*->\s*(?=\w)/.exec(m)); ) cut(x.index, x.index + x[0].length, '(*' + x[1] + ').');
  self.__zbVecNeed = V.length > 0 || /\b__zb(?:n|br)\b/.test(m);
  return code;
}
self.__zbVecLoad = rt => {
  if (rt.__zbVecOn) return; rt.__zbVecOn = true;
  self.__zbPairLoad(rt);
  const I = n => rt.val(rt.intTypeLiteral, n), B = v => rt.val(rt.boolTypeLiteral, v ? 1 : 0), VOID = () => rt.val(rt.voidTypeLiteral, undefined), err = t => rt.raiseException(t);
  const V = self.__zbVecs || [], T = {}, by = {}; for (const d of V) { by[d.name] = d; T[d.name] = { type: 'class', name: d.name }; T[d.name + 'c'] = { type: 'class', name: d.name + 'c' }; }
  const BR = { type: 'class', name: '__zbbr' };
  const isV = t => !!(t && t.type === 'class' && by[t.name]), isB = t => t === BR, isS = t => !!(rt.__zbIsS && rt.__zbIsS(t));
  rt.__zbIsV = isV; rt.__zbFnS = o => { if (!o || !o.t || !isV(o.t) || by[o.t.name.replace(/c$/, '')].l !== 'function') return null; const f = o.v && o.v.fn, n = f && f.f.v && f.f.v.name; return !f ? 'prazno' : n && !(self.__zbLamN || {})[n] ? String(n) : 'lambda'; }; rt.__zbIsM = t => { const d = t && t.type === 'class' && by[t.name.replace(/c$/, '')]; return d && d.mp !== undefined ? (d.mp ? 2 : 1) : 0; }; rt.__zbVecEl = t => by[t.name].el;
  const lv = x => { x.left = true; return x; };
  const oc = rt.clone;
  const copy = x => {
    if (isV(x.t)) return { t: x.t, v: { members: {}, a: x.v.a.map(e => lv(copy(e))), ...(x.v.fn ? { fn: x.v.fn } : {}) }, left: false };
    if (isStrT(x.t)) return mkStr(rt, strOf(rt, x)); if (isPT(x.t) || isS(x.t)) return rt.__zbStCopy ? (isS(x.t) ? rt.__zbStCopy(x) : rt.__zbPairCopy(x)) : rt.__zbPairCopy(x);
    return rt.val(x.t, x.v);
  };
  rt.__zbVecCopy = copy; rt.__zbVecTy = t => tyOf(by[t.name].el); rt.__zbPush = (s, x) => { s.v.a.push(elc(s, x)); };
  const PT = n => { n = intName(n.replace(/\bconst\b/g, ' ')); if (/^(?:unsigned )?(?:short|long|long long|unsigned|int)$/.test(n)) return rt.primitiveType(n); return /^(int|double|float|char|bool)$/.test(n) ? rt.primitiveType(n) : null; };
  const tyOf = tn => { const p = /^(.*?)\s*\*\s*$/.exec(tn); if (p) return rt.normalPointerType(tyOf(p[1])); if (T[tn]) return T[tn]; if (tn === 'string') return rt.__zbStrT; if (/^pair\b/.test(tn)) return rt.__zbPairT; if (/^tuple\b/.test(tn)) return rt.__zbTupT; const q = PT(tn); if (q) return q; if (rt.__zbSt && rt.__zbSt[tn]) return rt.__zbSt[tn].t; return err('nepoznat tip ' + vecText(tn) + ' u vectoru'); };
  // početna vrijednost elementa: 0, "", prazan vector …
  const def = tn => {
    if (by[tn]) return mk(by[tn], []);
    if (/\*\s*$/.test(tn)) return rt.val(tyOf(tn), rt.makeNormalPointerValue(null));
    if (/^(pair|tuple)\b/.test(tn) || tn === 'string') return rt.__zbPairDef(tn);
    const q = PT(tn); if (q) return rt.val(q, 0);
    const o = rt.defaultValue(tyOf(tn), true); self.__zbZero(o); return o;
  };
  // function<R(A)>: vrijednost je funkcija ili lambda s uhvaćenim varijablama (fn: { f, caps })
  const CLO = { type: 'class', name: '__zbclosure' }, isF = d => d && d.l === 'function', fnOf = x => { if (x.t === CLO || x.v && x.v.fn) return x.v.fn; if (rt.isFunctionType(x.t) && x.v && x.v.target !== undefined) return { f: x, caps: [] }; if (rt.isPointerType(x.t) && x.v && x.v.target && x.v.target.t && rt.isFunctionType(x.v.target.t)) return { f: x.v.target, caps: [] }; return null; };
  const callClo = function* (r, s, _, ...A) {
    const c = s.v.fn; if (!c) err('function je prazan: prije poziva dodijeli mu funkciju ili lambdu'); let f = c.f.v.target; if (f && typeof f !== 'function' && f.v) f = f.v.target; const P = c.f.v.args || [], d = by[String(s.t.name).replace(/c$/, '')];
    const X = [...A, ...c.caps]; if (P.length && P[0] !== '?' && P.length !== X.length) err('funkcija prima ' + (P.length - c.caps.length) + ' argumenata, a poslano je ' + A.length);
    let g = f(r, null, ...X.map((x, i) => { const p = P[i]; if (p && p.type === 'pointer' && p.ptrType === 'normal' && !rt.isPointerType(x.t)) return rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x)); return x; })); if (g && typeof g.next === 'function') g = yield* g;
    const R = d && (/^(.*?)\(/.exec(d.el) || [])[1]; if (!R || !g) return g; if (R.trim() === 'void') return VOID(); return conv(g, R.trim());
  };
  const conv = (x, tn) => {
    if (isF(by[tn])) { if (isB(x.t)) { if (x.v.items.length > 1) err('function prima samo jednu funkciju'); x = x.v.items[0]; } const o = { t: T[tn], v: { members: {}, a: [] }, left: false }; if (!x) return o; const fn = isV(x.t) && !isF(by[x.t.name.replace(/c$/, '')]) ? null : fnOf(x); if (fn) o.v.fn = fn; else if (!(isV(x.t) || rt.isPointerType(x.t) && !(x.v && x.v.target))) err('vrijednost nije funkcija ni lambda'); return o; }
    if (isB(x.t)) {
      const L = x.v.items;
      if (by[tn]) return il(by[tn], L);
      if (/^(pair|tuple)\b/.test(tn)) { const ta = typeArgs(tn); if (L.length !== ta.length) err(tn + ' ima ' + ta.length + ' člana, a zadano je ' + L.length); return rt.__zbPairConv({ t: /^pair/.test(tn) ? rt.__zbPairT : rt.__zbTupT, v: { members: Object.fromEntries(L.map((v, i) => [/^pair/.test(tn) ? ['first', 'second'][i] : '_' + i, isB(v.t) ? conv(v, ta[i]) : v])) } }, tn); }
      if (rt.__zbSt && rt.__zbSt[tn]) {
        const o = def(tn), ms = Object.keys(o.v.members), fs = rt.__zbSt[tn].def.fields; if (L.length > ms.length) err('previše početnih vrijednosti za ' + tn);
        L.forEach((v, i) => { const f = fs[i], q = o.v.members[ms[i]]; if (rt.isArrayType(q)) { const src = isB(v.t) ? v.v.items : v.v.target; src.forEach((z, k) => { if (k < q.v.target.length) q.v.target[k].v = rt.cast(q.v.target[k].t, z).v; }); q.v.target.forEach(self.__zbZero); } else if (f.ptr) { const c = rt.cast(q.t, v); q.t = c.t; q.v = c.v; } else q.v = conv(v, f.type).v; });
        return o;
      }
      if (L.length === 1) return conv(L[0], tn); if (!L.length) return def(tn); err('{ … } nije vrijednost tipa ' + vecText(tn));
    }
    if (by[tn]) { if (!isV(x.t) || (x.t.name !== tn && (by[x.t.name].el !== by[tn].el || by[x.t.name].l !== by[tn].l || by[x.t.name].ds !== by[tn].ds))) err('vrijednost nije ' + by[tn].text); const c = copy(x); c.t = T[tn]; return c; }
    if (/^(pair|tuple)\b/.test(tn)) return rt.__zbPairConv(x, tn);
    if (tn === 'string') return mkStr(rt, strOf(rt, x));
    if (rt.isClassType(x.t)) { if (!isS(x.t) || x.t.name !== tn) err('vrijednost ' + (isS(x.t) ? x.t.name : vecText(x.t.name)) + ' ne može u vector<' + vecText(tn) + '>'); return copy(x); }
    const t = tyOf(tn), c = rt.cast(t, x); return rt.isPointerType(t) ? { t: c.t, v: c.v, left: false } : rt.val(t, c.v);
  };
  // map i set: elementi poredani po ključu, bez ponavljanja (unordered_: redom dodavanja)
  const keyE = (d, e) => (d.mp ? e.v.members.first : e), kcmp = (d, a, b) => (d.cf ? (callF(d.cf, a, b) ? -1 : callF(d.cf, b, a) ? 1 : 0) : (d.ds ? -1 : 1) * cmp(a, b)), ksam = (d, a, b) => (d.cf ? !kcmp(d, a, b) : eqv(a, b));
  const kpos = (d, a, k) => { if (d.un) { const i = a.findIndex(e => eqv(keyE(d, e), k)); return i < 0 ? [a.length, false] : [i, true]; } let i = 0; while (i < a.length && kcmp(d, keyE(d, a[i]), k) < 0) i++; return [i, i < a.length && !kcmp(d, keyE(d, a[i]), k)]; };
  const upos = (d, a, k) => { let i = 0; while (i < a.length && kcmp(d, keyE(d, a[i]), k) <= 0) i++; return i; };
  const mnorm = (d, a) => { const R = []; for (const e of a) { const k = keyE(d, e); if (d.mu) R.splice(upos(d, R, k), 0, e); else { const [i, h] = kpos(d, R, k); if (!h) R.splice(i, 0, e); } } return R; };
  // priority_queue: elementi stoje redom kojim izlaze (prvi je top)
  const pbef = (d, x, y) => (d.cf ? callF(d.cf, y, x) : (d.ds ? -1 : 1) * cmp(x, y) > 0), pput = (d, a, e) => { let i = a.length; while (i > 0 && pbef(d, e, a[i - 1])) i--; a.splice(i, 0, e); }, pnorm = (d, a) => { const R = []; for (const e of a) pput(d, R, e); return R; };
  const callF = (n, x, y) => { let f; try { f = rt.readVar(n); } catch { err('usporedba ' + n + ' nije struktura s operatorom ()'); } return !!(self.__zbCall(rt, f, tl(x), tl(y)) || {}).v; };
  const wrap = (d, a) => ({ t: T[d.name], v: { members: {}, a: d.mp !== undefined ? mnorm(d, a) : d.l === 'priority_queue' ? pnorm(d, a) : a }, left: false });
  const lim = n => { if (!(n >= 0) || n > 2e6) err('neispravna duljina vectora: ' + n); return n; };
  const N = d => (d.n === null ? null : lim(/^\d+$/.test(d.n) ? +d.n : rt.readVar(d.n).v));
  const isIt = x => !!(x && x.t && rt.isPointerType(x.t) && x.v && Array.isArray(x.v.target));
  const rng = (a, b, w) => { if (!isIt(a) || !isIt(b)) err(w + ': očekuju se početak i kraj (v.begin(), v.end())'); if (a.v.target !== b.v.target) err(w + ': početak i kraj nisu iz istog polja'); const s = a.v.position, e = b.v.position; if (e < s) { if (a.v.rev) return a.v.target.slice(e, s).reverse(); err(w + ': kraj je ispred početka'); } return a.v.target.slice(s, e); };
  function il(d, L) { const n = N(d), a = L.map(x => lv(conv(x, d.el))); if (n !== null) { if (a.length > n) err('previše početnih vrijednosti za ' + d.text); while (a.length < n) a.push(lv(def(d.el))); } return wrap(d, a); }
  function mk(d, A) {
    if (isF(d)) return conv(A[0] || { t: BR, v: { items: [] } }, d.name);
    const n = N(d); if (n !== null) return il(d, A.length === 1 && isB(A[0].t) ? A[0].v.items : A);
    if (!A.length) return wrap(d, []);
    if (A.length === 1 && isV(A[0].t)) return conv(A[0], d.name); if (A.length === 1 && isB(A[0].t)) return il(d, A[0].v.items);
    if (isIt(A[0]) && A.length === 2) return wrap(d, rng(A[0], A[1], 'vector').map(x => lv(conv(x, d.el))));
    const k = lim(rt.cast(rt.intTypeLiteral, A[0]).v), a = []; for (let i = 0; i < k; i++) a.push(lv(A[1] ? conv(A[1], d.el) : def(d.el))); return wrap(d, a);
  }
  // { … } pridruženo postojećem objektu o: oblik i tipovi kao u o
  rt.__zbLike = (o, x) => {
    if (!isB(x.t)) return x; const L = x.v.items; if (!isPT(o.t)) return conv(x, o.t.name);
    const ks = Object.keys(o.v.members), n = o.t.name; if (L.length && L.length !== ks.length) err(n + ' ima ' + ks.length + ' člana, a zadano je ' + L.length);
    const zero = z => (isPT(z.t) ? { t: z.t, v: { members: Object.fromEntries(Object.keys(z.v.members).map(k => [k, zero(z.v.members[k])])) } } : rt.isPrimitiveType(z.t) ? rt.val(z.t, 0) : isStrT(z.t) ? mkStr(rt, '') : conv({ t: BR, v: { items: [] } }, z.t.name));
    return { t: o.t, v: { members: Object.fromEntries(ks.map((k, i) => { const z = o.v.members[k], v = L[i]; return [k, !v ? zero(z) : !isB(v.t) ? v : isPT(z.t) || z.t.type === 'class' && !isStrT(z.t) ? rt.__zbLike(z, v) : v.v.items.length ? v.v.items[0] : zero(z)]; })) }, left: false };
  };
  const rvs = s => { const a = s.v.a, r = s.v.rv; if (r && r.length === a.length && r.every((x, i) => x === a[a.length - 1 - i])) return r; return (s.v.rv = a.slice().reverse()); };
  const it = (s, k) => rt.val(rt.arrayPointerType(tyOf(by[s.t.name].el), s.v.a.length), rt.makeArrayPointerValue(s.v.a, k));
  const pos = (s, p, w, last) => { if (!isIt(p) || p.v.target !== s.v.a) err(w + ': očekuje se iterator tog vectora (npr. v.begin() + i)'); const k = p.v.position; if (!(k >= 0 && (last ? k <= s.v.a.length : k < s.v.a.length))) err(w + ': mjesto ' + k + ' je izvan vectora duljine ' + s.v.a.length); return k; };
  const at = (s, i, w) => { const k = rt.cast(rt.intTypeLiteral, i).v; if (!(k >= 0 && k < s.v.a.length)) err((w || 'operator[]') + ': indeks ' + k + ' je izvan vectora duljine ' + s.v.a.length); const e = s.v.a[k]; if (e.t.type !== 'class') { e.array = s.v.a; e.arrayIndex = k; } return e; };
  const nonE = (s, w) => { if (!s.v.a.length) err(w + ': vector je prazan'); };
  const fixed = (s, w) => { if (by[s.t.name].n !== null) err(w + ' ne postoji za ' + by[s.t.name].text + ' (duljina je stalna)'); };
  const elc = (s, x) => lv(conv(x, by[s.t.name].el));
  const M = {
    size: s => I(s.v.a.length), empty: s => B(!s.v.a.length), capacity: s => I(s.v.cap = Math.max(s.v.cap || 0, s.v.a.length)), max_size: () => I(2147483647),
    at: (s, i) => at(s, i, 'at'), front: s => { nonE(s, 'front'); return s.v.a[0]; }, back: s => { nonE(s, 'back'); return s.v.a[s.v.a.length - 1]; },
    push_back: (s, x) => { fixed(s, 'push_back'); s.v.a.push(elc(s, x)); },
    emplace_back: (s, ...x) => { fixed(s, 'emplace_back'); s.v.a.push(x.length === 1 ? elc(s, x[0]) : elc(s, { t: BR, v: { members: {}, items: x } })); },
    pop_back: s => { fixed(s, 'pop_back'); nonE(s, 'pop_back'); s.v.a.pop(); },
    clear: s => { fixed(s, 'clear'); s.v.a.length = 0; },
    resize: (s, n, x) => { fixed(s, 'resize'); const k = lim(n.v), a = s.v.a; if (k < a.length) a.length = k; while (a.length < k) a.push(x ? elc(s, x) : lv(def(by[s.t.name].el))); },
    reserve: (s, n) => { fixed(s, 'reserve'); s.v.cap = Math.max(s.v.cap || 0, n.v); }, shrink_to_fit: s => { s.v.cap = 0; },
    assign: (s, ...A) => { fixed(s, 'assign'); s.v.a.splice(0, s.v.a.length, ...mk(by[s.t.name], A).v.a); },
    fill: (s, x) => { s.v.a.forEach(e => { e.v = conv(x, by[s.t.name].el).v; }); },
    insert: (s, p, ...A) => { fixed(s, 'insert'); const k = pos(s, p, 'insert', true);
      // {{…}, {…}}: popis objekata ako se sam {…} ne može pretvoriti u jedan element
      if (A.length === 1 && isB(A[0].t) && A[0].v.items.length && A[0].v.items.every(x => isB(x.t) || x.t && x.t.name === by[s.t.name].el)) { let ok = true; try { elc(s, A[0]); } catch { ok = false; } if (!ok) { s.v.a.splice(k, 0, ...A[0].v.items.map(x => elc(s, x))); return it(s, k); } }
      const L = A.length === 1 ? (isB(A[0].t) && !(by[s.t.name].el.match(/^(pair|tuple|__zbv)/) || (rt.__zbSt && rt.__zbSt[by[s.t.name].el])) ? A[0].v.items : [A[0]]) : isIt(A[0]) ? rng(A[0], A[1], 'insert') : Array.from({ length: lim(A[0].v) }, () => A[1]); s.v.a.splice(k, 0, ...L.map(x => elc(s, x))); return it(s, k); },
    emplace: (s, p, ...x) => M.insert(s, p, x.length === 1 ? x[0] : { t: BR, v: { members: {}, items: x } }),
    erase: (s, p, q) => { fixed(s, 'erase'); const k = pos(s, p, 'erase', !!q); s.v.a.splice(k, q ? Math.max(0, pos(s, q, 'erase', true) - k) : 1); return it(s, k); },
    swap: (s, o) => { const a = s.v.a.splice(0), b = o.v.a.splice(0); s.v.a.push(...b); o.v.a.push(...a); },
    data: s => it(s, 0), begin: s => it(s, 0), end: s => it(s, s.v.a.length), cbegin: s => it(s, 0), cend: s => it(s, s.v.a.length),
    // obrnuti iterator pokazuje na iste elemente poredane unatrag
    rbegin: s => rt.val(rt.arrayPointerType(tyOf(by[s.t.name].el), s.v.a.length), rt.makeArrayPointerValue(rvs(s), 0)), rend: s => rt.val(rt.arrayPointerType(tyOf(by[s.t.name].el), s.v.a.length), rt.makeArrayPointerValue(rvs(s), s.v.a.length)),
    crbegin: s => M.rbegin(s), crend: s => M.rend(s)
  };
  const cmp0 = rt.__zbCmp, cmp = (a, b) => { if (isV(a.t) && isV(b.t)) { const x = a.v.a, y = b.v.a; for (let i = 0; i < Math.min(x.length, y.length); i++) { const c = cmp(x[i], y[i]); if (c) return c; } return x.length - y.length; } if (isS(a.t) || isS(b.t)) { const n = (isS(a.t) ? a : b).t.name; for (const fn of ['_' + n + '_operator_lt', n + '__operator_lt']) { let f; try { f = rt.readVar(fn); } catch { continue; }
      const L = (p, q) => (fn[0] === '_' ? !!(self.__zbCall(rt, f, tl(p), tl(q)) || {}).v : opl(f, p, q)); return L(a, b) ? -1 : L(b, a) ? 1 : 0; } } if (isS(a.t) || isS(b.t)) err('struktura ' + (isS(a.t) ? a : b).t.name + ' nema usporedbu <; zadaj funkciju usporedbe ili operator<'); return cmp0(a, b); };
  const opl = (f, p, q) => { const r = f.__zbRef; f.__zbRef = false; try { const P = x => rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x)); return !!(self.__zbCall(rt, f, P(p), tl(q)) || {}).v; } finally { f.__zbRef = r; } };
  rt.__zbCmp = cmp;
  const op = f => ({ default: f }), cm = f => op((r, a, b) => { if (!isV(b.t)) err('vector se može usporediti samo s vectorom'); return B(f(cmp(a, b))); });
  const eqv = (a, b) => { if (isV(a.t)) return isV(b.t) && a.v.a.length === b.v.a.length && a.v.a.every((x, i) => eqv(x, b.v.a[i])); return cmp(a, b) === 0; };
  const H = {
    'o([])': op((r, s, i) => at(s, i)),
    'o(=)': op((r, l, x) => { if (!l.left) err('lijevo od = mora biti varijabla'); const c = conv(x, l.t.name); l.v.a.splice(0, l.v.a.length, ...(c.v.a)); return l; }),
    'o(==)': op((r, a, b) => B(eqv(a, b))), 'o(!=)': op((r, a, b) => B(!eqv(a, b))), 'o(<)': cm(c => c < 0), 'o(>)': cm(c => c > 0), 'o(<=)': cm(c => c <= 0), 'o(>=)': cm(c => c >= 0),
    'o(&)': op((r, x, y) => { if (y !== undefined) err('& nije definiran za vector'); return rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x)); })
  };
  const meth = (H, M) => { for (const [n, f] of Object.entries(M)) H[n] = { functions: { '#default': (r, s, ...a) => { const v = f(s, ...a); return v === undefined ? VOID() : v; } }, reg: {}, '#default': true }; };
  meth(H, M);
  /* std::list: elementi su također u v.a, a iteratori ostaju na svom elementu. Svaka promjena zato pomiče sve postojeće iteratore
     (u varijablama, strukturama i poljima); iterator na izbrisani element pokazuje na __del i prijavljuje grešku. */
  const GONE = []; GONE.__del = true;
  { const HP = rt.types.pointer_array.handlers; for (const k of ['o(*)', 'o(->)', 'o(++)', 'o(--)', 'o(+)', 'o(-)']) if (HP[k] && V.some(d => d.l)) { const f = HP[k].default; HP[k] = { ...HP[k], default(r, p, ...a) { if (p && p.v && p.v.target && p.v.target.__del) err('iterator pokazuje na izbrisani element liste; nastavi s iteratorom koji vraća erase: it = l.erase(it)'); return f.call(this, r, p, ...a); } }; } }
  const its = (as, f) => {
    const seen = new Set(), go = (x, d) => {
      if (!x || !x.v || d > 6 || seen.has(x)) return; seen.add(x);
      if (x.t && rt.isPointerType(x.t)) { if (as.includes(x.v.target)) { if (!seen.has(x.v)) { seen.add(x.v); x.v = Object.assign(Object.create(Object.getPrototypeOf(x.v)), x.v); seen.add(x.v); f(x.v); } } else if (rt.isArrayType(x) && Array.isArray(x.v.target) && rt.isPointerType(x.t.eleType || {})) x.v.target.forEach(e => go(e, d + 1)); return; }
      if (x.v.members) for (const k in x.v.members) go(x.v.members[k], d + 1); if (Array.isArray(x.v.a) && x.v.a.length && !/^(int|double|float|char|bool|string)$/.test((by[(x.t || {}).name] || {}).el || '')) x.v.a.forEach(e => go(e, d + 1));
    };
    for (const sc of rt.scope) for (const k in sc.variables) go(sc.variables[k], 0);
  };
  const mut = (s, L, o, B) => { // novi redoslijed elemenata liste s (i liste o)
    const A = s.v.a, a0 = A.slice(), b0 = o && o.v.a.slice(), at = new Map(L.map((e, i) => [e, [A, i]])); if (o) B.forEach((e, i) => at.set(e, [o.v.a, i]));
    its(o ? [A, o.v.a] : [A], p => { if (p.position < 0) return; const src = p.target === A ? a0 : b0, own = p.target === A ? [A, L.length] : [o.v.a, B.length], q = p.position >= src.length ? own : at.get(src[p.position]); if (q) { p.target = q[0]; p.position = q[1]; } else { p.target = GONE; p.position = 0; } });
    A.splice(0, A.length, ...L); if (o) o.v.a.splice(0, o.v.a.length, ...B);
  };
  const ins = (s, k, L) => { const n = L.length; its([s.v.a], p => { if (p.position >= k) p.position += n; }); s.v.a.splice(k, 0, ...L); return it(s, k); };
  const del = (s, k, n) => { its([s.v.a], p => { if (p.position >= k + n) p.position -= n; else if (p.position >= k) { p.target = GONE; p.position = 0; } }); s.v.a.splice(k, n); return it(s, k); };
  const lpos = (s, p, w, last) => { if (isIt(p) && p.v.target.__del) err(w + ': iterator pokazuje na izbrisani element'); if (!isIt(p) || p.v.target !== s.v.a) err(w + ': očekuje se iterator te liste'); const k = p.v.position; if (!(k >= 0 && (last ? k <= s.v.a.length : k < s.v.a.length))) err(w + ': iterator je na kraju liste (end())'); return k; };
  const nonL = (s, w) => { if (!s.v.a.length) err(w + ': lista je prazna'); };
  const many = (s, A, w) => (A.length === 1 ? (isB(A[0].t) && !(by[s.t.name].el.match(/^(pair|tuple|__zbv)/) || (rt.__zbSt && rt.__zbSt[by[s.t.name].el])) ? A[0].v.items : [A[0]]) : isIt(A[0]) ? rng(A[0], A[1], w) : Array.from({ length: lim(rt.cast(rt.intTypeLiteral, A[0]).v) }, () => A[1])).map(x => elc(s, x));
  const lcall = (f, ...a) => !!(self.__zbCall(rt, f, ...a) || {}).v, tl = x => ({ t: x.t, v: x.v, left: true }), one = (s, x) => (x.length === 1 ? elc(s, x[0]) : elc(s, { t: BR, v: { members: {}, items: x } }));
  const less = (f, ex) => (f ? (x, y) => lcall(f, tl(x), tl(y), ...ex) : (x, y) => cmp(x, y) < 0), same = (s, o, w) => { if (!o || !isV(o.t) || !by[o.t.name].l) err(w + ': očekuje se lista'); };
  const ML = { ...M,
    front: s => { nonL(s, 'front'); return s.v.a[0]; }, back: s => { nonL(s, 'back'); return s.v.a[s.v.a.length - 1]; },
    push_back: (s, x) => { ins(s, s.v.a.length, [elc(s, x)]); }, push_front: (s, x) => { ins(s, 0, [elc(s, x)]); },
    emplace_back: (s, ...x) => { ins(s, s.v.a.length, [one(s, x)]); }, emplace_front: (s, ...x) => { ins(s, 0, [one(s, x)]); },
    pop_back: s => { nonL(s, 'pop_back'); del(s, s.v.a.length - 1, 1); }, pop_front: s => { nonL(s, 'pop_front'); del(s, 0, 1); }, clear: s => { mut(s, []); },
    resize: (s, n, x) => { const k = lim(n.v), a = s.v.a; if (k < a.length) del(s, k, a.length - k); else ins(s, a.length, Array.from({ length: k - a.length }, () => (x ? elc(s, x) : lv(def(by[s.t.name].el))))); },
    assign: (s, ...A) => { mut(s, mk(by[s.t.name], A).v.a); },
    insert: (s, p, ...A) => { const k = lpos(s, p, 'insert', true); return ins(s, k, many(s, A, 'insert')); }, emplace: (s, p, ...x) => ins(s, lpos(s, p, 'emplace', true), [one(s, x)]),
    erase: (s, p, q) => { const k = lpos(s, p, 'erase', !!q); return del(s, k, q ? Math.max(0, lpos(s, q, 'erase', true) - k) : 1); },
    sort: (s, f, ...ex) => { const l = less(f, ex); mut(s, s.v.a.slice().sort((x, y) => (l(x, y) ? -1 : l(y, x) ? 1 : 0))); }, reverse: s => { mut(s, s.v.a.slice().reverse()); },
    remove: (s, x) => { const v = conv(x, by[s.t.name].el), n = s.v.a.length; mut(s, s.v.a.filter(e => !eqv(e, v))); return I(n - s.v.a.length); },
    remove_if: (s, f, ...ex) => { const n = s.v.a.length; mut(s, s.v.a.filter(e => !lcall(f, tl(e), ...ex))); return I(n - s.v.a.length); },
    unique: (s, f, ...ex) => { const n = s.v.a.length, L = []; for (const e of s.v.a) if (!L.length || !(f ? lcall(f, tl(L[L.length - 1]), tl(e), ...ex) : eqv(L[L.length - 1], e))) L.push(e); mut(s, L); return I(n - L.length); },
    merge: (s, o, f, ...ex) => { same(s, o, 'merge'); if (o.v.a === s.v.a) return; const l = less(f, ex), x = s.v.a, y = o.v.a, L = []; let i = 0, j = 0; while (i < x.length || j < y.length) L.push(j >= y.length || i < x.length && !l(y[j], x[i]) ? x[i++] : y[j++]); mut(s, L, o, []); },
    splice: (s, p, o, a, b) => {
      same(s, o, 'splice'); const k = lpos(s, p, 'splice', true), i = a ? lpos(o, a, 'splice', !!b) : 0, j = !a ? o.v.a.length : b ? lpos(o, b, 'splice', true) : i + 1, X = o.v.a.slice(i, j);
      if (o.v.a === s.v.a) { if (k >= i && k <= j) return; const R = s.v.a.filter(e => !X.includes(e)), q = k > j ? k - X.length : k; R.splice(q, 0, ...X); mut(s, R); return; }
      const L = s.v.a.slice(); L.splice(k, 0, ...X); mut(s, L, o, o.v.a.filter((e, z) => z < i || z >= j));
    },
    swap: (s, o) => { same(s, o, 'swap'); const x = s.v.a.slice(), y = o.v.a.slice(); mut(s, y, o, x); }
  };
  const D = s => by[s.t.name.replace(/c$/, '')], kc = (s, x) => conv(x, D(s).k), noM = (s, w) => { if (!D(s).mp) err(D(s).l + ' nema naredbu ' + w); }, IB = (i, b) => ({ t: rt.__zbPairT, v: { members: { first: lv(i), second: lv(B(b)) } }, left: false });
  rt.__zbSetAdd = (s, x) => { if (!by[s.t.name] || !/set|map/.test(by[s.t.name].kind || by[s.t.name].text || '')) return false; mput(s, elc(s, x)); return true; };
  const mput = (s, e) => { const d = D(s), k = keyE(d, e); if (d.mu) return [ins(s, upos(d, s.v.a, k), [e]), true]; const [i, h] = kpos(d, s.v.a, k); return h ? [it(s, i), false] : [ins(s, i, [e]), true]; };
  const ndef = tn => { const q = (self.__zbMkD || {})[tn]; if (!q || !rt.__zbSt || !rt.__zbSt[tn]) return def(tn); let f; try { f = rt.readVar(q[0]); } catch { return def(tn); } return conv(self.__zbCall(rt, f, ...q[1].map(x => (/^"/.test(x) ? mkStr(rt, JSON.parse(x)) : /^'/.test(x) ? rt.val(rt.charTypeLiteral, x.charCodeAt(1)) : rt.val(/[.e]/.test(x) ? rt.doubleTypeLiteral : rt.intTypeLiteral, x === 'true' ? 1 : +x || 0)))), tn); };
  const mel = (s, k, v) => { const e = lv(def(D(s).el)); e.v.members.first = lv(conv(k, D(s).k)); e.v.members.second = lv(v ? conv(v, D(s).vv) : ndef(D(s).vv)); return e; };
  const MM = {
    size: ML.size, empty: ML.empty, begin: ML.begin, end: ML.end, cbegin: ML.cbegin, cend: ML.cend, rbegin: ML.rbegin, rend: ML.rend, clear: ML.clear, max_size: ML.max_size,
    at: (s, k) => { noM(s, 'at'); const [i, h] = kpos(D(s), s.v.a, kc(s, k)); if (!h) err('at: ključ ' + String(rt.makeValueString(kc(s, k))) + ' ne postoji'); return s.v.a[i].v.members.second; },
    find: (s, k) => { const [i, h] = kpos(D(s), s.v.a, kc(s, k)); return it(s, h ? i : s.v.a.length); },
    count: (s, k) => { const q = kc(s, k); return I(s.v.a.filter(e => ksam(D(s), keyE(D(s), e), q)).length); }, contains: (s, k) => B(kpos(D(s), s.v.a, kc(s, k))[1]),
    lower_bound: (s, k) => { if (D(s).un) err(D(s).l + ' nema naredbu lower_bound'); return it(s, kpos(D(s), s.v.a, kc(s, k))[0]); }, upper_bound: (s, k) => { if (D(s).un) err(D(s).l + ' nema naredbu upper_bound'); return it(s, upos(D(s), s.v.a, kc(s, k))); },
    insert: (s, ...A) => { const d = D(s); if (A.length === 2 && isIt(A[0]) && isIt(A[1]) && A[0].v.target !== s.v.a) { for (const x of rng(A[0], A[1], 'insert')) mput(s, elc(s, x)); return; } if (A.length === 2) return mput(s, elc(s, A[1]))[0];
      const x = A[0]; if (isB(x.t) && (d.st && !/^(pair|tuple|__zbv)/.test(d.el) || d.mp && x.v.items.length && x.v.items.every(q => isB(q.t) || isPT(q.t)))) { x.v.items.forEach(q => mput(s, elc(s, q))); return; } const [i, n] = mput(s, elc(s, x)); return d.mu ? i : IB(i, n); },
    emplace: (s, ...x) => { const d = D(s), [i, n] = mput(s, d.mp && x.length === 2 ? mel(s, x[0], x[1]) : elc(s, x[0])); return d.mu ? i : IB(i, n); }, try_emplace: (s, k, v) => IB(...mput(s, mel(s, k, v))),
    insert_or_assign: (s, k, v) => { noM(s, 'insert_or_assign'); const [i, h] = kpos(D(s), s.v.a, kc(s, k)); if (h) { const e = s.v.a[i].v.members.second; e.v = conv(v, D(s).vv).v; return IB(it(s, i), false); } return IB(...mput(s, mel(s, k, v))); },
    erase: (s, p, q) => { if (isIt(p) && (p.v.target === s.v.a || p.v.target.__del || !/\*$|^string$/.test(D(s).k))) { const k = lpos(s, p, 'erase', !!q); return del(s, k, q ? Math.max(0, lpos(s, q, 'erase', true) - k) : 1); } let n = 0; const k = kc(s, p); for (let i = s.v.a.length - 1; i >= 0; i--) if (ksam(D(s), keyE(D(s), s.v.a[i]), k)) { del(s, i, 1); n++; } return I(n); },
    equal_range: (s, k) => { const d = D(s); if (d.un) err(d.l + ' nema naredbu equal_range'); const q = kc(s, k); return { t: rt.__zbPairT, v: { members: { first: lv(it(s, kpos(d, s.v.a, q)[0])), second: lv(it(s, upos(d, s.v.a, q))) } }, left: false }; },
    swap: (s, o) => { const x = s.v.a.slice(), y = o.v.a.slice(); mut(s, y, o, x); }
  };
  const HMP = { ...H, 'o(=)': op((r, l, x) => { if (!l.left) err('lijevo od = mora biti varijabla'); const c = conv(x, l.t.name); mut(l, c.v.a); return l; }),
    'o([])': op((r, s, k) => { const d = D(s); if (!d.mp || d.mu) err(d.l + ' nema operator []: elementi se čitaju petljom'); const [i, h] = kpos(d, s.v.a, kc(s, k)); if (!h) ins(s, i, [mel(s, k)]); return s.v.a[i].v.members.second; }) }; meth(HMP, MM);
  // forward_list: before_begin() je mjesto -1, a umeće se i briše iza zadanog elementa
  const aft = (s, p, w, end) => { if (isIt(p) && p.v.target === s.v.a && p.v.position === -1) return end ? -1 : 0; return lpos(s, p, w) + 1; };
  Object.assign(ML, {
    before_begin: s => it(s, -1), cbefore_begin: s => it(s, -1),
    insert_after: (s, p, ...A) => { const k = aft(s, p, 'insert_after'), L = many(s, A, 'insert_after'); ins(s, k, L); return it(s, k + L.length - 1); },
    emplace_after: (s, p, ...x) => ins(s, aft(s, p, 'emplace_after'), [one(s, x)]),
    erase_after: (s, p, q) => { const k = aft(s, p, 'erase_after'), n = s.v.a.length; if (!q && k >= n) err('erase_after: iza tog elementa nema više elemenata'); return del(s, k, q ? Math.max(0, lpos(s, q, 'erase_after', true) - k) : 1); },
    splice_after: (s, p, o, a, b) => { same(s, o, 'splice_after'); const k = it(s, aft(s, p, 'splice_after')); if (!a) return ML.splice(s, k, o); const i = aft(o, a, 'splice_after'); return ML.splice(s, k, o, it(o, i), b || it(o, i + 1)); }
  });
  for (const n of ['at', 'capacity', 'reserve', 'shrink_to_fit', 'data', 'fill']) ML[n] = () => err('list nema naredbu ' + n);
  const HL = { ...H, 'o(=)': op((r, l, x) => { if (!l.left) err('lijevo od = mora biti varijabla'); const c = conv(x, l.t.name); mut(l, c.v.a); return l; }) }; meth(HL, ML);
  // stack, queue, priority_queue i deque
  const nad = (s, w) => { if (!s.v.a.length) err(w + '(): ' + D(s).l + ' je prazan; prije toga provjeri empty()'); }, no1 = (k, L, t) => Object.fromEntries(L.split(' ').map(n => [n, () => err(k + ' nema naredbu ' + n + '()' + (t || ''))]));
  const AD = { size: M.size, empty: M.empty, swap: (s, o) => { if (!isV(o.t) || by[o.t.name].l !== D(s).l) err('swap: očekuje se ' + D(s).l); M.swap(s, o); } }, NX = 'clear begin end push_back pop_back push_front pop_front insert erase at';
  const MSt = { ...AD, ...no1('stack', NX + ' front back'), push: (s, x) => { s.v.a.push(elc(s, x)); }, emplace: (s, ...x) => { s.v.a.push(one(s, x)); }, top: s => { nad(s, 'top'); return s.v.a[s.v.a.length - 1]; }, pop: s => { nad(s, 'pop'); s.v.a.pop(); } };
  const MQu = { ...AD, ...no1('queue', NX + ' top'), push: MSt.push, emplace: MSt.emplace, front: s => { nad(s, 'front'); return s.v.a[0]; }, back: s => { nad(s, 'back'); return s.v.a[s.v.a.length - 1]; }, pop: s => { nad(s, 'pop'); s.v.a.shift(); } };
  const MPq = { ...AD, ...no1('priority_queue', NX + ' front back'), push: (s, x) => { pput(D(s), s.v.a, elc(s, x)); }, emplace: (s, ...x) => { pput(D(s), s.v.a, one(s, x)); }, top: s => { nad(s, 'top'); const e = copy(s.v.a[0]); e.left = !!isS(e.t); return e; }, pop: MQu.pop };
  const MDq = { ...M, ...no1('deque', 'push pop top capacity reserve data'), front: MQu.front, back: MQu.back, push_front: (s, x) => { s.v.a.unshift(elc(s, x)); }, emplace_front: (s, ...x) => { s.v.a.unshift(one(s, x)); }, pop_front: s => { nad(s, 'pop_front'); s.v.a.shift(); }, pop_back: s => { nad(s, 'pop_back'); s.v.a.pop(); } };
  const HAD = {}; for (const [k, m] of [['stack', MSt], ['queue', MQu], ['priority_queue', MPq], ['deque', MDq]]) { HAD[k] = { ...H }; if (k !== 'deque') HAD[k]['o([])'] = op(() => err(k + ' nema operator []: dostupan je samo ' + (k === 'queue' ? 'front() i back()' : 'top()'))); meth(HAD[k], m); }
  const HF = { 'o(())': op(callClo), 'o(=)': op((r, l, x) => { const c = conv(x, l.t.name.replace(/c$/, '')); l.v.fn = c.v.fn; return l; }), 'o(!)': op((r, s) => B(!s.v.fn)), 'o(&)': H['o(&)'], 'o(==)': op((r, a) => B(!a.v.fn)), 'o(!=)': op((r, a) => B(!!a.v.fn)) };
  rt.types[rt.getTypeSignature(CLO)] = { father: 'object', cConstructor() {}, handlers: HF };
  rt.regFunc((r, _, f, ...caps) => ({ t: CLO, v: { members: {}, fn: { f, caps: caps.map(x => (rt.isPointerType(x.t) ? { t: x.t, v: x.v, left: false } : lv(copy(x)))) } }, left: false }), 'global', '__zbclo', ['?'], CLO);
  for (const d of V) {
    for (const s of ['', 'c']) rt.types[rt.getTypeSignature(T[d.name + s])] = { father: 'object', cConstructor(r, v) { v.v = mk(d, []).v; }, handlers: isF(d) ? HF : d.mp !== undefined ? HMP : HAD[d.l] || (d.l ? HL : H) };
    rt.regFunc((r, _, ...a) => mk(d, a), 'global', d.name + '_mk', ['?'], T[d.name]); rt.regFunc((r, _, ...a) => il(d, a), 'global', d.name + '_il', ['?'], T[d.name]);
  }
  rt.types[rt.getTypeSignature(BR)] = { father: 'object', cConstructor() {}, handlers: {} };
  rt.regFunc((r, _, ...a) => ({ t: BR, v: { members: {}, items: a.map(x => (rt.isArrayType(x) && rt.isCharType(x.t.eleType) ? mkStr(rt, strOf(rt, x)) : x)) }, left: false }), 'global', '__zbbr', ['?'], BR);
  // duljina za for (… : …)
  const len = x => (x.v && x.v.a ? x.v.a.length : x.v && Array.isArray(x.v.target) && x.v.target.__ow ? x.v.target.length : x.v && Array.isArray(x.v.target) && !x.v.target.__hp ? x.v.target.length : err('for (… : …) ne zna duljinu dinamičkog polja (pokazivač je ne pamti); koristi petlju s indeksom'));
  rt.regFunc((r, _, x) => I(len(x)), 'global', '__zbn', ['?'], rt.intTypeLiteral);
  rt.regFunc((r, _, x, i) => { const p = x.v.a ? 0 : x.v.position || 0, a = x.v.a || x.v.target, e = a[p + i.v]; if (e && e.t.type !== 'class') { e.array = a; e.arrayIndex = p + i.v; } return e; }, 'global', '__zbel', ['?'], rt.voidTypeLiteral);
  // vrijednosni tip: kopija pri deklaraciji, predaji funkciji i povratu; const vector & se ne kopira
  rt.clone = function (x, p) { if (x && x.t && isV(x.t)) { const c = copy(x); c.left = !!p; return c; } return oc.apply(this, arguments); };
  const od = rt.defVar; rt.defVar = function (n, t, x) { if (t && t.type === 'class' && /^__zbv\d+c$/.test(t.name) && x) { const w = x.t && isB(x.t) ? il(by[t.name.slice(0, -1)], x.v.items) : x; this.scope[this.scope.length - 1].variables[n] = { t: w.t, v: w.v, left: true }; return; } return od.apply(this, arguments); };
  const ob = t => (t && t.type === 'class' ? t.name.replace(/^(__zbv\d+)c$/, '$1') : null);
  const ca = rt.castable; if (ca) rt.castable = function (a, b) { const x = ob(a), y = ob(b); if (isF(by[x]) || isF(by[y])) return true; if (by[x] || by[y]) return x === y || (!!by[x] && !!by[y] && by[x].el === by[y].el && by[x].l === by[y].l); return ca.apply(this, arguments); };
  const cs = rt.cast; rt.cast = function (t, x) { const a = ob(t); if (isF(by[a]) && x && x.t) return isV(x.t) && ob(x.t) === a ? x : conv(x, a); if (x && x.t && t.name === 'bool' && isV(x.t) && isF(by[ob(x.t)])) return B(!!x.v.fn); if (a && by[a] && x && x.t) { if (isV(x.t) && ob(x.t) === a) return x; if (isV(x.t) || isB(x.t)) return conv(x, a); err('vrijednost nije ' + by[a].text); } return cs.apply(this, arguments); };
  const dv = rt.defaultValue; rt.defaultValue = function (t, l) { if (t && isV(t)) { const v = mk(by[t.name], []); v.left = !!l; return v; } return dv.apply(this, arguments); };
  rt.__zbVecConv = conv; rt.__zbVecDef = def;
};
/* ---------- datoteke u C-u i C++-u ----------
   ifstream f("a.txt") → ifstream f = __zbfo(0, "a.txt"); ios::app → broj; FILE *f; → FILE *f = __zbnull; */
function cppFiles(code) {
  self.__zbOb = PSX && /(?<![\w.])(?:oblik|poravnaj|decimale|__uc[sidcnb])\s*\(/.test(code);
  if (!/\b(?:[io]?fstream|FILE)\b|\b(?:remove|rename)\s*\(\s*"|>>\s*(?:std\s*::\s*)?ws\b/.test(code)) return code;
  let m = maskC(code); const ed = [], K = { ifstream: 0, ofstream: 1, fstream: 2 }, FL = { app: 1, ate: 2, binary: 4, in: 8, out: 16, trunc: 32, beg: 0, cur: 1, end: 2 };
  const ws = k => { while (/\s/.test(m[k] || '')) k++; return k; };
  const close = a => { let d = 0; for (let k = a; k < m.length; k++) { if ('([{'.includes(m[k])) d++; else if (')]}'.includes(m[k]) && --d === 0) return k; } return -1; };
  for (const x of m.matchAll(/\b(?:std\s*::\s*)?(?:ios_base|ios|[io]?fstream)\s*::\s*(app|ate|binary|in|out|trunc|beg|cur|end)\b/g)) ed.push([x.index, x.index + x[0].length, String(FL[x[1]])]);
  for (const x of m.matchAll(/\b([io]?fstream)\s*(?=\w|\()/g)) {
    if (/#\s*include\s*$/.test(m.slice(m.lastIndexOf('\n', x.index) + 1, x.index).replace(/<\s*$/, ''))) continue;
    let k = x.index + x[0].length;
    if (m[k] === '(') { ed.push([x.index, k + 1, '__zbfo(' + K[x[1]] + (m[ws(k + 1)] === ')' ? '' : ', ')]); continue; }
    if (!/\s$/.test(x[0])) continue;
    for (;;) {
      const n = /^\s*\w+\s*/.exec(m.slice(k)); if (!n) break;
      k += n[0].length;
      if (m[k] === '(' || m[k] === '{') {
        const e = close(k); if (e < 0) break; const arg = m.slice(k + 1, e);
        if (/^\s*\{/.test(m.slice(e + 1)) || /^\s*(?:const\s+)?[\w:]+(?:\s+|\s*[&*]+\s*)\w+\s*(?:,|$)/.test(arg)) break; // funkcija
        ed.push([k, k + 1, '= __zbfo(' + K[x[1]] + (arg.trim() || code.slice(k + 1, e).trim() ? ', ' : '')]); if (m[e] === '}') ed.push([e, e + 1, ')']);
        k = ws(e + 1);
      } else if (m[k] === '=') { let d = 0; while (k < m.length && (d || !',;'.includes(m[k]))) { if ('([{'.includes(m[k])) d++; else if (')]}'.includes(m[k])) d--; k++; } }
      if (m[k] !== ',') break; k++;
    }
  }
  for (const x of m.matchAll(/\bFILE\b(?=\s*\*)/g)) {
    if (/[(,<]\s*$/.test(m.slice(0, x.index).trimEnd())) continue;
    let k = x.index + 4;
    for (;;) {
      const n = /^\s*\*+\s*\w+\s*/.exec(m.slice(k)); if (!n) break;
      k += n[0].length;
      if (m[k] === ';' || m[k] === ',') ed.push([k, k, ' = __zbnull']);
      else if (m[k] === '=') { let d = 0; while (k < m.length && (d || !',;'.includes(m[k]))) { if ('([{'.includes(m[k])) d++; else if (')]}'.includes(m[k])) d--; k++; } } else break;
      if (m[k] !== ',') break; k++;
    }
  }
  // d.read((char *)&x, n), d.write(reinterpret_cast<const char *>(&x), n), fread((void *)…): pretvorba pokazivača nije potrebna
  for (const x of m.matchAll(/(?:\.\s*(read|write)|\b(?:fread|fwrite))\s*\(\s*(\(\s*(?:const\s+)?(?:unsigned\s+)?(?:char|void)\s*\*\s*\)|(?:reinterpret_cast|static_cast)\s*<\s*(?:const\s+)?(?:unsigned\s+)?(?:char|void)\s*\*\s*>)/g)) {
    const o = x.index + x[0].length - x[2].length; if (!x[1]) { ed.push([o, o + x[2].length, '']); continue; }
    const q = /([\w\])]+)\s*$/.exec(m.slice(0, x.index)), n = q && /(?:\w+(?:\[[^\]]*\])?)$/.exec(q[1]); if (!n) continue;
    const b = x.index - q[0].length + q[1].length - n[0].length; ed.push([b, o + x[2].length, '__zbbin(' + n[0] + ', ' + (x[1] === 'read' ? 0 : 1) + ', ']);
  }
  self.__zbWs = false;
  for (const x of m.matchAll(/(>>\s*)(?:std\s*::\s*)?ws(?=\s*(?:\)|;|>>|,))/g)) self.__zbWs = true, ed.push([x.index + x[1].length, x.index + x[0].length, '__zbws']);
  // brisanje i promjena naziva (remove postoji i u <algorithm>)
  for (const x of m.matchAll(/\bremove(?=\s*\()/g)) { const a = m.indexOf('(', x.index), e = close(a); if (e > 0 && !m.slice(a + 1, e).includes(',') && !/\.\s*$/.test(m.slice(0, x.index))) ed.push([x.index, x.index + 6, '__zbfdel']); }
  return ed.length ? edit(code, ed) : code;
}
self.__zbFileLoad = rt => {
  if (rt.__zbFl) return; rt.__zbFl = true;
  const I = n => rt.val(rt.intTypeLiteral, n), B = v => rt.val(rt.boolTypeLiteral, v ? 1 : 0), V = rt.voidTypeLiteral, bad = t => rt.raiseException(t), own = self.__zbOwn || new Set();
  const shut = () => ({ n: '', nd: null, r: false, w: false, pos: 0, eof: false, fail: false });
  const chr = v => String.fromCharCode(v < 0 && v >= -128 ? v + 256 : v);
  // niz znakova: upis teksta u char[] ili char *
  const setChars = (p, s, w) => { const a = p.v.target, k = p.v.position || 0; if (!Array.isArray(a)) bad(w + ': očekuje se niz znakova'); if (a.length - k <= s.length) bad(w + ': tekst od ' + s.length + ' znakova ne stane u niz od ' + (a.length - k) + ' znakova'); for (let i = 0; i <= s.length; i++) a[k + i].v = rt.val(rt.charTypeLiteral, i < s.length ? s.charCodeAt(i) : 0, true).v; };
  // binarni zapis: varijabla, polje ili struktura kao bajtovi u memoriji (little endian, poravnanje kao 64-bitni gcc)
  const BW = { bool: 1, char: 1, 'signed char': 1, 'unsigned char': 1, short: 2, 'short int': 2, 'unsigned short': 2, 'unsigned short int': 2, int: 4, 'unsigned int': 4, unsigned: 4, float: 4, long: 8, 'long int': 8, 'unsigned long': 8, 'unsigned long int': 8, 'long long': 8, 'long long int': 8, 'unsigned long long': 8, 'unsigned long long int': 8, double: 8, 'long double': 8 };
  const leaves = (o, at, L) => { // → [veličina, poravnanje]
    const t = o.t;
    if (t.type === 'pointer' && t.ptrType === 'array' || o.v && Array.isArray(o.v.target) && t.ptrType !== 'normal') { let p = at, g = 1; for (const x of o.v.target) { const [n, q] = leaves(x, p, L); p += n; g = Math.max(g, q); } return [p - at, g]; }
    if (t.type === 'primitive' || rt.isPrimitiveType(t)) { const n = BW[t.name] || 4; L.push({ o, at, n, f: /float|double/.test(t.name), u: /unsigned|bool/.test(t.name) }); return [n, n]; }
    if (t.type === 'class' && o.v && o.v.members && !/^(?:string|vector|map|set|pair|tuple|[io]?f?stream)/.test(t.name) && Object.keys(o.v.members).length) { let p = at, g = 1; for (const k in o.v.members) { const M = [], [n, q] = leaves(o.v.members[k], 0, M); p = at + Math.ceil((p - at) / q) * q; for (const x of M) { x.at += p; L.push(x); } p += n; g = Math.max(g, q); } return [Math.ceil((p - at) / g) * g, g]; }
    return bad('binarni zapis: ' + (t.name === 'string' ? 'string nema stalnu veličinu; zapiši njegovu duljinu i znakove (s.c_str(), s.length())' : 'tip ' + rt.makeTypeString(t) + ' ne može se zapisati kao niz bajtova'));
  };
  const pack = (L, sz) => { const b = new Uint8Array(sz), d = new DataView(b.buffer); for (const { o, at, n, f } of L) { if (at + n > sz) continue; const v = Number(o.v); if (f) n === 4 ? d.setFloat32(at, v, true) : d.setFloat64(at, v, true); else if (n === 8) d.setBigInt64(at, BigInt(Math.trunc(v)), true); else n === 1 ? d.setInt8(at, v) : n === 2 ? d.setInt16(at, v, true) : d.setInt32(at, v, true); } return String.fromCharCode(...b); };
  const unpack = (L, s) => { const b = new Uint8Array([...s].map(c => c.charCodeAt(0) & 255)), d = new DataView(b.buffer); for (const { o, at, n, f, u } of L) { if (at + n > s.length) continue; const v = f ? (n === 4 ? d.getFloat32(at, true) : d.getFloat64(at, true)) : n === 8 ? Number(d.getBigInt64(at, true)) : n === 1 ? (u ? d.getUint8(at) : d.getInt8(at)) : n === 2 ? (u ? d.getUint16(at, true) : d.getInt16(at, true)) : u ? d.getUint32(at, true) : d.getInt32(at, true); o.v = v; if (o.un) o.un = false; } };
  // slova izvan bajta (č, ž…) u datoteci postaju UTF-8 bajtovi
  const bytes = f => { FS.bin.add(f.n); const t = f.nd.t; if (!/[^\x00-\xff]/.test(t)) return; const u = x => String.fromCharCode(...new TextEncoder().encode(x)), p = u(t.slice(0, f.pos)).length; f.nd.t = u(t); if (FS.m.get(f.n) === f.nd) FS.log.push(['s', f.n, f.nd.t]); FS.at(f, p); };
  // p: pokazivač (&x, polje) ili sama vrijednost; size: broj bajtova (bez njega cijela vrijednost)
  const blk = (p, size) => { const L = []; let sz; if (p.t.type === 'pointer' && p.t.ptrType === 'normal' || p.v && p.v.target) { const g = p.v.target; if (!g) bad('binarni zapis: pokazivač je NULL'); if (Array.isArray(g)) { let q = 0; for (let i = p.v.position || 0; i < g.length && (size === undefined || q < size); i++) q += leaves(g[i], q, L)[0]; sz = q; } else sz = leaves(g, 0, L)[0]; } else sz = leaves(p, 0, L)[0];
    if (L.length === 1 && !L[0].f && [1, 2, 4, 8].includes(size)) sz = L[0].n = size; if (size !== undefined && size > sz) bad('binarni zapis: traži se ' + size + ' bajtova, a podatak ih ima ' + sz); return [L, size === undefined ? sz : size]; };
  const bRead = (f, p, size) => { bytes(f); const [L, n] = blk(p, size), s = f.nd.t.substr(f.pos, n); unpack(L, s); FS.at(f, f.pos + s.length); f.gc = s.length; return s.length === n; };
  const bWrite = (f, p, size) => { bytes(f); if (p.t.type === 'class' && p.t.name === 'string') { const s = String.fromCharCode(...new TextEncoder().encode(strOf(rt, p))); FS.put(f, s); return; } const [L, n] = blk(p, size); FS.put(f, pack(L, n)); };
  const io = rt.config.stdio;
  // čitanje: zajedničko za tokove i FILE; na kraju datoteke postavlja eof kao pravi program
  const skip = f => { const t = f.nd.t; let p = f.pos; while (p < t.length && /\s/.test(t[p])) p++; if (p >= t.length) f.eof = true; FS.at(f, p); };
  const scan = (f, re) => { const m = re.exec(f.nd.t.slice(f.pos, f.pos + 100000)); if (!m || !m[0]) { if (f.pos >= f.nd.t.length) f.eof = true; return null; } FS.at(f, f.pos + m[0].length); if (f.pos >= f.nd.t.length) f.eof = true; return m[0]; };
  const line = (f, dl) => { const t = f.nd.t, k = t.indexOf(dl, f.pos), s = t.slice(f.pos, k < 0 ? t.length : k); if (k < 0) f.eof = true; FS.at(f, k < 0 ? t.length : k + 1); return s; };
  /* ----- <fstream> ----- */
  const iosOpen = (k, n, md) => {
    const o = k === 0 ? 8 : k === 1 ? 16 : 24; let m = md ? md.v | (k === 0 ? 8 : k === 1 ? 16 : 0) : o;
    const app = !!(m & 1), r = !!(m & 8), w = !!(m & 16) || app;
    if (m & 32 && (app || !w)) return null; // ios::trunc uz ios::app ili bez pisanja: ne otvara se
    return FS.open(strOf(rt, n), { r, w, app, b: !!(m & 4), ate: !!(m & 2), trunc: !!(m & 32) || (w && !r && !app), mk: app || !!(m & 32) || (w && !r) });
  };
  if (rt.scope[0].variables.cout && !rt.__zbFt) {
    rt.__zbFt = true;
    const TY = {}, ost = rt.simpleType('ostream'), outH = rt.types[rt.getTypeSignature(ost)].handlers['o(<<)'];
    const st = x => x.v.f || (x.v.f = shut()), good = f => f.nd && !f.eof && !f.fail;
    const read = (x, fn) => { const f = st(x); if (!f.nd || !f.r || !good(f)) { f.fail = true; return x; } fn(f); return x; };
    // preskakanje razmaka: d >> ws, cin >> ws
    const WS = { type: 'class', name: '__zbws' }; rt.types[rt.getTypeSignature(WS)] = { father: 'object', cConstructor() {}, handlers: {} };
    rt.scope[0].variables.__zbws = { t: WS, v: { members: {} }, left: false };
    const ist = rt.simpleType('istream'); rt.regOperator((r, l) => { if (self.__zbNeed && !String(l.v.buf).trim()) throw self.__zbNeed; l.v.buf = String(l.v.buf).replace(/^\s+/, ''); return l; }, ist, '>>', [WS], ist);
    const get = (r, x, w) => read(x, f => {
      if (w.t === WS) { skip(f); return; }
      if (w.t.type === 'class' && w.t.name === 'string' || rt.isStringType(w.t)) { skip(f); const s = scan(f, /^\S+/); if (s === null) f.fail = true; else if (w.t.type === 'class') w.v = mkStr(rt, s).v; else setChars(w, s, '>>'); return; }
      if (!rt.isPrimitiveType(w.t)) bad('>> ne može čitati u ' + rt.makeTypeString(w.t));
      skip(f); if (f.eof) { f.fail = true; return; }
      const put = v => { w.v = rt.val(w.t, v).v; if (w.un) w.un = false; };
      if (rt.isCharType(w.t)) { put(f.nd.t.charCodeAt(f.pos)); FS.at(f, f.pos + 1); return; }
      const fl = rt.isFloatType(w.t), s = scan(f, w.t.name === 'bool' ? /^[01]/ : fl ? /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/ : /^[-+]?\d+/);
      if (s === null) { f.fail = true; put(0); } else put(fl ? parseFloat(s) : parseInt(s, 10));
    });
    const fn = f => ({ functions: { '#default': f }, reg: {}, '#default': true }), vd = () => rt.val(V, undefined);
    const gl = (r, _, x, s, d) => read(x, f => { if (f.pos >= f.nd.t.length) { f.eof = f.fail = true; s.v = mkStr(rt, '').v; return; } s.v = mkStr(rt, line(f, d ? chr(d.v) : '\n')).v; });
    const common = {
      open: (r, x, n, md) => { const k = K[x.t.name], f = st(x); if (f.nd) { f.fail = true; return vd(); } x.v.f = iosOpen(k, n, md) || Object.assign(shut(), { fail: true }); return vd(); },
      close: (r, x) => { const f = st(x); if (!f.nd) f.fail = true; f.nd = null; return vd(); }, is_open: (r, x) => B(st(x).nd),
      eof: (r, x) => B(st(x).eof), fail: (r, x) => B(st(x).fail), bad: () => B(0), good: (r, x) => { const f = st(x); return B(!f.eof && !f.fail); }, clear: (r, x) => { const f = st(x); f.eof = f.fail = false; return vd(); }, flush: (r, x) => x,
      str: undefined
    }, K = { ifstream: 0, ofstream: 1, fstream: 2 };
    delete common.str;
    const seek = (r, x, p, d) => { const f = st(x); if (f.nd) { f.eof = false; if (!f.fail) { const n = f.nd.t.length; FS.at(f, Math.min(n, Math.max(0, (d ? [0, f.pos, n][d.v] : 0) + p.v))); } } return x; }, tell = (r, x) => { const f = st(x); return I(f.nd && !f.fail ? f.pos : -1); };
    const inp = {
      get: (r, x, c, n, d) => {
        if (n) return common_getline(x, c, n, d, true);
        const f = st(x), ok = f.nd && f.r && good(f) && f.pos < f.nd.t.length;
        if (!ok) { if (f.nd) f.eof = true; f.fail = true; return c ? x : I(-1); }
        const v = f.nd.t.charCodeAt(f.pos); FS.at(f, f.pos + 1);
        if (!c) return I(v); c.v = rt.val(c.t, v).v; if (c.un) c.un = false; return x;
      },
      peek: (r, x) => { const f = st(x); if (!f.nd || !good(f)) return I(-1); if (f.pos >= f.nd.t.length) { f.eof = true; return I(-1); } return I(f.nd.t.charCodeAt(f.pos)); },
      unget: (r, x) => { const f = st(x); if (f.nd && f.pos > 0) { f.eof = false; FS.at(f, f.pos - 1); } return x; },
      ignore: (r, x, n, d) => read(x, f => { let k = n ? n.v : 1; const t = f.nd.t, dc = d ? chr(d.v) : null; let p = f.pos; while (k-- > 0) { if (p >= t.length) { f.eof = true; break; } if (t[p++] === dc) break; } FS.at(f, p); }),
      getline: (r, x, c, n, d) => common_getline(x, c, n, d, false),
      rdbuf: (r, x) => { const f = st(x); if (!f.nd) return mkStr(rt, ''); const s = f.nd.t.slice(f.pos); FS.at(f, f.nd.t.length); return mkStr(rt, s); },
      seekg: seek, tellg: tell,
      read: (r, x, p, n) => read(x, f => { if (!bRead(f, p, n.v)) f.eof = f.fail = true; }), gcount: (r, x) => I(st(x).gc || 0)
    };
    inp.putback = inp.unget;
    const common_getline = (x, c, n, d, keep) => read(x, f => {
      if (f.pos >= f.nd.t.length) { f.eof = f.fail = true; setChars(c, '', 'getline'); return; }
      const dl = d ? chr(d.v) : '\n', p0 = f.pos; let s = line(f, dl);
      if (s.length > n.v - 1) { s = s.slice(0, n.v - 1); f.eof = false; FS.at(f, p0 + s.length); if (!keep) f.fail = true; } else if (keep && !f.eof) FS.at(f, f.pos - 1);
      setChars(c, s, 'getline');
    });
    const outp = { put: (r, x, c) => { wrt(x)(chr(c.v)); return x; }, write: (r, x, s, n) => { const f = st(x); if (rt.isStringType(s.t) || s.t.type === 'class') { if (f.nd && f.w) FS.bin.add(f.n); wrt(x)(strOf(rt, s).slice(0, n.v)); } else if (!f.nd || !f.w || f.fail) f.fail = true; else bWrite(f, s, n.v); return x; }, seekp: seek, tellp: tell };
    const wrt = x => s => { const f = st(x); if (!f.nd || !f.w || f.fail) { f.fail = true; return; } FS.put(f, s); };
    for (const T of ['ifstream', 'ofstream', 'fstream']) {
      const H = {}, k = K[T]; TY[T] = { type: 'class', name: T };
      for (const L of [common, k !== 1 ? inp : {}, k ? outp : {}]) for (const n in L) H[n] = fn(L[n]);
      H['o(!)'] = { default: (r, x) => B(st(x).fail) };
      H['o(=)'] = { default: (r, l, x) => { l.v = { members: {}, f: x.v.f }; return l; } };
      H['o(&)'] = { default: (r, x) => rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x)) };
      if (k !== 1) H['o(>>)'] = { default: get }; else H['o(>>)'] = { default: (r, l) => rt.raiseException('Datoteka' + (st(l).n ? ' „' + st(l).n + '”' : '') + ' otvorena je kao ofstream, samo za pisanje. Za čitanje koristi ifstream, a za čitanje i pisanje fstream.') };
      if (!k) H['o(<<)'] = { default: (r, l) => rt.raiseException('Datoteka' + (st(l).n ? ' „' + st(l).n + '”' : '') + ' otvorena je kao ifstream, samo za čitanje. Za pisanje koristi ofstream, a za čitanje i pisanje fstream.') };
      // ispis kao cout (setw, setprecision, fixed…): odredište je datoteka
      if (k) H['o(<<)'] = { default: (r, l, x) => {
        l.v.ostream = { write: wrt(l) };
        const q = outH.functions && x.t && Object.keys(outH.functions).find(z => z === rt.makeParametersSignature([x.t]));
        return (q ? outH.functions[q] : outH.default)(r, l, x) && l;
      } };
      rt.types[rt.getTypeSignature(TY[T])] = { father: 'object', cConstructor(r, v) { v.v.members = {}; v.v.f = shut(); }, handlers: H };
      rt.regOperator((r, x) => B(!st(x).fail), TY[T], 'bool', [], rt.boolTypeLiteral);
      if (k !== 1) for (const a of [[TY[T], rt.__zbStrT], [TY[T], rt.__zbStrT, rt.charTypeLiteral]]) rt.regFunc(gl, 'global', 'getline', a, TY[T]);
    }
    rt.regFunc((r, _, x, k, p, n) => { const f = st(x); if (k.v) { if (!f.nd || !f.w || f.fail) f.fail = true; else bWrite(f, p, n && n.v); return x; } return read(x, f => { if (!bRead(f, p, n && n.v)) f.eof = f.fail = true; }); }, 'global', '__zbbin', ['?'], TY.fstream);
    rt.regFunc((r, _, k, n, md) => ({ t: TY[['ifstream', 'ofstream', 'fstream'][k.v]], v: { members: {}, f: n ? iosOpen(k.v, n, md) || Object.assign(shut(), { fail: true }) : shut() }, left: false }), 'global', '__zbfo', ['?'], TY.ifstream);
    for (const n of ['istream', 'ostream']) { const H = rt.types[rt.getTypeSignature({ type: 'class', name: n })].handlers; if (!H['o(&)']) H['o(&)'] = { default: (r, x) => rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x)) }; }
    // void f(istream &in), void f(ostream &out): prima cin/cout i datoteke
    const cst = rt.castable, ct = rt.cast, sup = (a, b) => rt.isPointerType(a) && a.ptrType === 'normal' && rt.isPointerType(b) && b.ptrType === 'normal' && ((a.targetType.name === 'istream' && /^i?fstream$/.test(b.targetType.name)) || (a.targetType.name === 'ostream' && /^o?fstream$/.test(b.targetType.name)));
    rt.castable = function (a, b) { return a && b && a.type === 'pointer' && b.type === 'pointer' && sup(a, b) ? true : cst.apply(this, arguments); };
    rt.cast = function (t, x) { return t && x && x.t && t.type === 'pointer' && x.t.type === 'pointer' && sup(t, x.t) ? rt.val(t, x.v) : ct.apply(this, arguments); };
  }
  /* ----- <stdio.h> ----- */
  const T = { type: 'class', name: 'FILE' }, PT = rt.normalPointerType(T), add = (n, f, r) => { if (!own.has(n) && !(((rt.types.global || {}).handlers || {})[n])) rt.regFunc(f, 'global', n, ['?'], r || rt.intTypeLiteral); };
  rt.types[rt.getTypeSignature(T)] = { father: 'object', cConstructor(r, v) { v.v.members = {}; }, handlers: {} };
  const mkF = f => { const o = { t: T, v: { members: {}, f }, left: true }; return rt.val(PT, rt.makeNormalPointerValue(o)); };
  const inS = { std: 0, r: true, get nd() { return { t: (self.__zbScanf && self.__zbScanf()) || '' }; }, get pos() { return 0; }, set pos(p) { if (p && self.__zbScanfSet) self.__zbScanfSet(this.nd.t.slice(p)); }, eof: false, fail: false };
  const G = rt.scope[0].variables;
  if (!G.EOF) G.EOF = I(-1);
  if (!G.stdin) { G.stdin = mkF(inS); G.stdout = mkF({ std: 1, w: true }); G.stderr = mkF({ std: 2, w: true }); }
  for (const [n, v] of [['SEEK_SET', 0], ['SEEK_CUR', 1], ['SEEK_END', 2]]) if (!G[n]) G[n] = I(v);
  const F = (p, w, rw) => {
    const o = p && p.v && p.v.target; if (!o || !o.v || !('f' in o.v)) bad(w + ': datoteka nije otvorena (fopen je vratio NULL)');
    const f = o.v.f; if (!f) bad(w + ': datoteka je već zatvorena'); if (f === inS && self.__zbNeed && !inS.nd.t.length) throw self.__zbNeed; return f;
  };
  const emit = (f, s) => { if (f.std) { io.write(s); return true; } if (!f.w) { f.fail = true; return false; } FS.put(f, s); return true; };
  const txt = (fmt, a, w) => { const h = rt.types[rt.getTypeSignature('global')].handlers.printf, w0 = io.write; let s = ''; io.write = x => { s += x; }; try { rt.getCompatibleFunc('global', 'printf', [fmt, ...a])(rt, null, fmt, ...a); } finally { io.write = w0; } return s; };
  add('fopen', (r, _, n, m) => { const q0 = strOf(rt, m), q = q0.replace(/[bt]/g, ''); if (!/^[rwa]\+?$/.test(q)) bad('fopen: nepoznat način otvaranja "' + q + '"'); const pl = q[1] === '+', c = q[0], f = FS.open(strOf(rt, n), { b: q0.includes('b'), r: c === 'r' || pl, w: c !== 'r' || pl, app: c === 'a', trunc: c === 'w', mk: c !== 'r' }); return f ? mkF(f) : rt.val(PT, rt.makeNormalPointerValue(null)); }, PT);
  add('fclose', (r, _, p) => { F(p, 'fclose'); p.v.target.v.f = null; return I(0); });
  add('fprintf', (r, _, p, fmt, ...a) => { const s = txt(fmt, a); return I(emit(F(p, 'fprintf'), s) ? s.length : -1); });
  add('fputs', (r, _, s, p) => I(emit(F(p, 'fputs'), strOf(rt, s)) ? 1 : -1));
  for (const n of ['fputc', 'putc']) add(n, (r, _, c, p) => I(emit(F(p, n), chr(c.v)) ? c.v : -1));
  const rdable = f => { if (f.r) return true; f.fail = true; return false; };
  const getc = f => { if (!rdable(f)) return -1; if (f.pos >= f.nd.t.length) { f.eof = true; return -1; } const v = f.nd.t.charCodeAt(f.pos); go(f, f.pos + 1); return v; };
  const go = (f, p) => { if (f === inS) f.pos = p; else FS.at(f, p); };
  for (const n of ['fgetc', 'getc']) add(n, (r, _, p) => I(getc(F(p, n))));
  add('ungetc', (r, _, c, p) => { const f = F(p, 'ungetc'); if (c.v === -1) return I(-1); if (f === inS) self.__zbScanfSet && self.__zbScanfSet(chr(c.v) + f.nd.t); else if (f.pos > 0) { f.eof = false; FS.at(f, f.pos - 1); } return I(c.v); });
  add('fread', (r, _, p, z, n, q) => { const f = F(q, 'fread'); if (!rdable(f)) return I(0); bRead(f, p, z.v * n.v); if (f.gc < z.v * n.v) f.eof = true; return I(Math.floor(f.gc / z.v)); });
  add('fwrite', (r, _, p, z, n, q) => { const f = F(q, 'fwrite'); if (f.std || !f.w) { f.fail = true; return I(0); } bWrite(f, p, z.v * n.v); return n; });
  add('fgets', (r, _, s, n, p) => {
    const f = F(p, 'fgets'), nul = rt.val(rt.normalPointerType(rt.charTypeLiteral), rt.makeNormalPointerValue(null)); if (!rdable(f)) return nul;
    const t = f.nd.t, a = f.pos; if (a >= t.length) { f.eof = true; return nul; }
    const k = t.indexOf('\n', a), e = Math.min(k < 0 ? t.length : k + 1, a + n.v - 1), x = t.slice(a, e); if (k < 0 && e === t.length && x.length < n.v - 1) f.eof = true;
    setChars(s, x, 'fgets'); go(f, e); return s;
  }, rt.normalPointerType(rt.charTypeLiteral));
  add('feof', (r, _, p) => I(F(p, 'feof').eof ? 1 : 0)); add('ferror', (r, _, p) => I(F(p, 'ferror').fail ? 1 : 0)); add('clearerr', (r, _, p) => { const f = F(p, 'clearerr'); f.eof = f.fail = false; }, V);
  add('fflush', () => I(0)); add('rewind', (r, _, p) => { const f = F(p, 'rewind'); if (!f.std && f !== inS) { f.eof = f.fail = false; FS.at(f, 0); } }, V);
  add('fseek', (r, _, p, o, w) => { const f = F(p, 'fseek'); if (f === inS || f.std) return I(-1); const k = [0, f.pos, f.nd.t.length][w.v] + o.v; if (!(k >= 0)) return I(-1); f.eof = false; FS.at(f, k); return I(0); });
  add('ftell', (r, _, p) => I(F(p, 'ftell').pos));
  add('fscanf', (r, _, p, fm, ...a) => {
    const f = F(p, 'fscanf'), fmt = strOf(rt, fm); if (!rdable(f)) return I(-1); let n = 0, k = 0;
    const T0 = f.nd.t; let q = f.pos; const sk = () => { while (q < T0.length && /\s/.test(T0[q])) q++; if (q >= T0.length) f.eof = true; };
    const end = v => { go(f, q); return I(v); };
    const put = (o, v) => { if (!o) bad('fscanf: nedostaje argument'); const t = o.v && (Array.isArray(o.v.target) ? o.v.target[o.v.position || 0] : o.v.target); if (!t) bad('fscanf: argument mora biti adresa varijable (&x)'); t.v = rt.val(t.t, v).v; if (t.un) t.un = false; };
    for (let i = 0; i < fmt.length; i++) {
      const c = fmt[i];
      if (/\s/.test(c)) { sk(); continue; }
      const m = c === '%' && /^%(\*)?(\d+)?(?:hh|h|ll|l|L|z)?([diuxXoeEfgGcsn%]|\[\^?\]?[^\]]*\])/.exec(fmt.slice(i));
      if (!m) { if (q >= T0.length) { f.eof = true; return end(n || k ? n : -1); } if (T0[q] !== c) return end(n); q++; continue; }
      i += m[0].length - 1; const cv = m[3][0], w = m[2] ? +m[2] : Infinity;
      if (cv === 'n') { put(a[k++], q - f.pos); continue; }
      if (cv !== 'c' && cv !== '[') sk();
      if (q >= T0.length) { f.eof = true; return end(n ? n : -1); }
      if (cv === '%') { if (T0[q] !== '%') return end(n); q++; continue; }
      const re = cv === 'c' ? null : cv === 's' ? /^\S+/ : cv === '[' ? new RegExp('^' + m[3].replace(/\\/g, '\\\\').replace(/^\[(\^?)\]/, '[$1\\]') + '+') : /[xX]/.test(cv) ? /^[-+]?(?:0[xX])?[0-9a-fA-F]+/ : cv === 'o' ? /^[-+]?[0-7]+/ : cv === 'i' ? /^[-+]?(?:0[xX][0-9a-fA-F]+|\d+)/ : /[eEfgG]/.test(cv) ? /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/ : /^[-+]?\d+/;
      const src = T0.slice(q, w === Infinity ? T0.length : q + w), s = cv === 'c' ? T0.substr(q, w === Infinity ? 1 : w) : (re.exec(src) || [null])[0];
      if (s === null) return end(n);
      q += s.length; if (cv !== 'c' && q >= T0.length && s.length < w) f.eof = true;
      if (m[1]) continue;
      const o = a[k++];
      if (cv === 's' || cv === '[') { if (!o) bad('fscanf: nedostaje argument'); setChars(o, s, 'fscanf'); }
      else if (cv === 'c') { if (s.length === 1) put(o, s.charCodeAt(0)); else for (let z = 0; z < s.length; z++) o.v.target[(o.v.position || 0) + z].v = s.charCodeAt(z); }
      else put(o, /[eEfgG]/.test(cv) ? parseFloat(s) : /[xX]/.test(cv) ? parseInt(s, 16) : cv === 'o' ? parseInt(s, 8) : cv === 'i' && /^[-+]?0[0-7]/.test(s) ? parseInt(s, 8) : parseInt(s));
      n++;
    }
    return end(n);
  });
  if (rt.scope[0].variables.cout) { // pseudokod s vektorima (ZDyn.runSrc): iste poruke kao u običnom pseudokodu
    const S = rt.simpleType('string'), str = s => mkStr(rt, s), st = (x, w) => { const f = x.v.f; if (!f || !f.nd) bad(w + '(): datoteka nije otvorena.'); return f; }, end = f => bad('Kraj datoteke „' + f.n + '”: nema više podataka.');
    const nw = f => { const t = f.nd.t; let p = f.pos; while (p < t.length && /\s/.test(t[p])) p++; return p; };
    add('__zps_n', (r, _, n, k) => { const s = strOf(rt, n); if (!k.v && !FS.m.has(FS.name(s))) bad('Datoteka „' + s + '” ne postoji (dodaj je gumbom +).'); return str(s); }, S);
    add('__zps_z', (r, _, x) => { if (x.v.f && x.v.f.nd) x.v.f.nd = null; x.v.f = null; }, V);
    add('__zps_has', (r, _, x) => { const f = st(x, 'ima_ulaza'); return B(nw(f) < f.nd.t.length); }, rt.boolTypeLiteral);
    add('poravnaj', (r, _, x, n, c) => { const s = isStrT(x.t) || !rt.isPrimitiveType(x.t) || rt.isCharType(x.t) ? strOf(rt, x) : /bool/.test(rt.makeTypeString(x.t)) ? (x.v ? 'istina' : 'laž') : String(x.v), f = c ? strOf(rt, c) : ' '; return str(n.v < 0 ? s.padEnd(-n.v, f) : s.padStart(n.v, f)); }, S);
    add('decimale', (r, _, x, n) => str(Number(x.v).toFixed(n ? n.v : 2)), S);
    add('__zps_hal', (r, _, x) => { const f = st(x, 'ima_redaka'); return B(f.pos < f.nd.t.length); }, rt.boolTypeLiteral);
    add('__zps_red', (r, _, x, d) => { const f = st(x, 'redak'); if (d) { f.pos = nw(f); } if (f.pos >= f.nd.t.length) end(f); return str(line(f, d ? (rt.isPrimitiveType(d.t) ? chr(d.v) : strOf(rt, d)) : '\n')); }, S);
    add('__zps_ost', (r, _, x) => { const f = st(x, 'ostatak'), s = f.nd.t.slice(f.pos); FS.at(f, f.nd.t.length); return str(s); }, S);
    add('__zps_znk', (r, _, x) => { const f = st(x, 'sljedeći_znak'); if (f.pos >= f.nd.t.length) end(f); const c = f.nd.t.charCodeAt(f.pos); FS.at(f, f.pos + 1); return rt.val(rt.charTypeLiteral, c); }, rt.charTypeLiteral);
    const BF = (x, w, k) => { const f = st(x, w); if (!f[k]) bad('Datoteka „' + f.n + '” otvorena je za ' + (k === 'r' ? 'pisanje, a ne za čitanje.' : 'čitanje, a ne za pisanje.')); return f; };
    add('__zps_ulb', (r, _, x, v) => { const f = BF(x, 'ulaz_binarno', 'r'); if (v.t.type === 'class' && v.t.name === 'string') bad('ulaz_binarno: tekst nema stalnu veličinu; čitaj znak po znak.'); if (!bRead(f, v)) end(f); }, V);
    add('__zps_isb', (r, _, x, v) => { bWrite(BF(x, 'ispis_binarno', 'w'), v); }, V);
    add('__zps_pom', (r, _, x, p) => { const f = st(x, 'pomakni'); f.eof = false; FS.at(f, Math.max(0, Math.min(f.nd.t.length, p.v))); }, V); add('__zps_kra', (r, _, x) => { const f = st(x, 'pomakni_na_kraj'); f.eof = false; FS.at(f, f.nd.t.length); }, V); add('__zps_pol', (r, _, x) => I(st(x, 'položaj').pos));
    add('__zps_pos', (r, _, n) => B(FS.m.has(FS.name(strOf(rt, n)))), rt.boolTypeLiteral);
    add('__zps_sad', (r, _, n) => { const s = strOf(rt, n); if (!FS.m.has(FS.name(s))) bad('Datoteka „' + s + '” ne postoji (dodaj je gumbom +).'); const f = FS.open(s, 'r'), t = f.nd.t; FS.at(f, t.length); return str(t); }, S);
    add('__zps_del', (r, _, n) => { FS.del(strOf(rt, n)); }, V); add('__zps_ren', (r, _, a, b) => { FS.ren(strOf(rt, a), strOf(rt, b)); }, V);
  }
  if (rt.scope[0].variables.cout) { // oblik("%08x", x) i učitaj("%d:")
    const S = rt.simpleType('string'), jv = x => (isStrT(x.t) || !rt.isPrimitiveType(x.t) ? strOf(rt, x) : rt.isCharType(x.t) ? chr(x.v) : x.v), CI = () => { const c = rt.scope[0].variables.cin; return c && c.v && typeof c.v.buf === 'string' ? c.v : null; }, UCR = self.ZObl.psRd({ get buf() { const c = CI(); return c ? c.buf : inS.nd.t; }, set buf(b) { const c = CI(); if (c) c.buf = b; else if (self.__zbScanfSet) self.__zbScanfSet(b); }, more() { if (self.__zbNeed) throw self.__zbNeed; return false; } });
    const K = { s: [S, v => mkStr(rt, v)], i: [rt.intTypeLiteral, I], d: [rt.doubleTypeLiteral, v => rt.val(rt.doubleTypeLiteral, v)], c: [rt.charTypeLiteral, v => rt.val(rt.charTypeLiteral, String(v).charCodeAt(0) || 0)] };
    add('oblik', (r, _, f, ...a) => mkStr(rt, self.ZObl.fmt(strOf(rt, f), ...a.map(jv))), S); add('__ucn', () => I(UCR.n()));
    add('__ucb', (r, _, s, b) => I(self.ZObl.baza(jv(s), b.v)));
    for (const k in K) add('__uc' + k, (r, _, f, o, n) => K[k][1](UCR.get(k, strOf(rt, f), o && jv(o), n && n.v)), K[k][0]);
  }
  for (const n of ['__zbfdel']) add(n, (r, _, x) => I(FS.del(strOf(rt, x)) ? 0 : -1));
  add('rename', (r, _, a, b) => I(FS.ren(strOf(rt, a), strOf(rt, b)) ? 0 : -1));
  add('perror', (r, _, s) => { io.write(strOf(rt, s) + ': No such file or directory\n'); }, V);
  add('exit', (r, _, c) => { throw { __exit: c ? c.v : 0 }; }, V);
};
function loadCpp() {
  if (self.JSCPP) return;
  importScripts('jscpp.js');
  // <stdbool.h>: bool, true i false već postoje (kod se izvodi kao C++)
  if (!self.JSCPP.includes['stdbool.h']) self.JSCPP.includes['stdbool.h'] = { load() {} };
  // strukture: tip se registrira pri učitavanju prvog zaglavlja (#include …)
  for (const k of Object.keys(self.JSCPP.includes)) {
    const inc = self.JSCPP.includes[k], ld = inc.load;
    inc.load = function (rt) {
      if (k === 'iostream') { if (rt.__zbIo) return; rt.__zbIo = true; }
      // vector traži cin i string: <iostream> se učitava prvi
      else if (self.__zbVecNeed && self.__zbHasIo && !rt.__zbIo) self.JSCPP.includes.iostream.load(rt);
      const r = ld.apply(this, arguments); self.__zbStructLoad(rt); if (IZ && !rt.__zbIzn && (k === 'iostream' || k === 'cstdio')) { rt.__zbIzn = true; if (k !== 'cstdio') self.__zbStringLoad(rt); self.ZIzn.load(rt, { str: x => strOf(rt, x), mk: s => mkStr(rt, s), T: rt.__zbStrT, isT: x => isStrT(x.t) || rt.isArrayType(x) && rt.isCharType(x.t.eleType), show: x => (rt.isPrimitiveType(x) && rt.isCharType(x.t) ? String.fromCharCode(x.v) : x.v) }); } return r;
    };
  }
  // datoteke: <fstream>, <stdio.h>; exit iz <stdlib.h>
  for (const k of ['cstdio', 'cstdlib']) { const c = self.JSCPP.includes[k], ld = c.load; c.load = function (rt) { const r = ld.apply(this, arguments); self.__zbFileLoad(rt); return r; }; }
  // cin i scanf čitaju isti međuspremnik, kojom god biblioteka učitala ulaz
  self.__zbJoin = c => { if (!self.__zbScanf || !self.__zbScanfSet) return; const a = self.__zbScanf(), b = c.v.buf; self.__zbScanfSet(typeof a === 'string' && a.length ? a : typeof b === 'string' ? b : ''); Object.defineProperty(c.v, 'buf', { get: () => self.__zbScanf(), set: x => self.__zbScanfSet(x), enumerable: true, configurable: true }); };
  { const c = self.JSCPP.includes.cstdio, ld = c.load; c.load = function (rt) { const r = ld.apply(this, arguments), v = rt.scope[0].variables.cin; if (v) self.__zbJoin(v); return r; }; }
  { const c = self.JSCPP.includes.iostream, ld = c.load; c.load = function (rt) { const r = ld.apply(this, arguments); if (self.__zbWs || self.__zbOb) self.__zbFileLoad(rt); return r; }; }
  self.JSCPP.includes.fstream = { load(rt) { if (rt.__zbFs) return; rt.__zbFs = true; self.JSCPP.includes.iostream.load(rt); rt.__zbFl = false; self.__zbFileLoad(rt); } };
  // strcspn, strspn: s[strcspn(s, "\n")] = '\0';
  { const c = self.JSCPP.includes.cstring, ld = c.load; c.load = function (rt) { ld.apply(this, arguments); for (const [n, w] of [['strcspn', true], ['strspn', false]]) if (!(self.__zbOwn && self.__zbOwn.has(n))) rt.regFunc((r, _, a, b) => { const s = strOf(rt, a), t = strOf(rt, b); let k = 0; while (k < s.length && t.includes(s[k]) !== w) k++; return rt.val(rt.intTypeLiteral, k); }, 'global', n, ['?'], rt.intTypeLiteral); }; }
  // fmod u <cmath> / <math.h>
  const cm = self.JSCPP.includes.cmath, cmLoad = cm.load;
  cm.load = function (rt) {
    cmLoad.apply(this, arguments);
    const D = rt.doubleTypeLiteral, f1 = (n, fn) => rt.regFunc((r, _, a) => r.val(D, fn(a.v)), 'global', n, ['?'], D);
    rt.regFunc((r, _, a, b) => r.val(D, a.v % b.v), 'global', 'fmod', ['?'], D);
    f1('round', x => Math.sign(x) * Math.round(Math.abs(x)));            // polovice od nule
    f1('rint', x => (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x))); // polovice na parni broj
    f1('nearbyint', x => (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x)));
    f1('trunc', Math.trunc); f1('log2', Math.log2); f1('cbrt', Math.cbrt);
    rt.regFunc((r, _, a, b) => r.val(D, Math.hypot(a.v, b.v)), 'global', 'hypot', ['?'], D);
  };
  const cs = self.JSCPP.includes.cstdio, csLoad = cs.load;
  cs.load = function (rt) { csLoad.apply(this, arguments); zbAddrFn(rt); };
  // <algorithm>: swap, min, max, sort, reverse (polja: sort(a, a + n))
  self.JSCPP.includes.utility = self.JSCPP.includes.tuple = { load(rt) { self.__zbPairLoad(rt); } };
  // <limits>: numeric_limits<…>::max() se zamjenjuje brojem prije izvođenja
  if (!self.JSCPP.includes.limits) self.JSCPP.includes.limits = { load() {} };
  // poziv korisničke funkcije (usporedbe) iz ugrađene funkcije: sort, qsort
  const zbCall = self.__zbCall = (rt, f, ...args) => {
    if (f && f.v && f.v.fn) { args = [...args, ...f.v.fn.caps]; f = f.v.fn.f; }
    let fn = f && f.v && f.v.target;
    if (fn && typeof fn !== 'function' && fn.v) fn = fn.v.target;
    if (typeof fn !== 'function') rt.raiseException('očekuje se funkcija usporedbe');
    const run = xs => { self.__zbInner = (self.__zbInner || 0) + 1; try { let g = fn(rt, null, ...xs); if (g && typeof g.next === 'function') { let st; do st = g.next(); while (!st.done); g = st.value; } return g; } finally { self.__zbInner--; } };
    // parametri po referenci (T &a) se predaju kao pokazivači
    if (f.__zbRef) return run(args.map((x, i) => i > (self.__zbAr || 2) - 1 ? x : rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x))));
    const depth = rt.scope.length;
    try { return run(args); } catch (e) {
      rt.scope.length = depth;
      if (!/normal porinter/.test(String(e && e.message || e))) throw e;
      f.__zbRef = true; return zbCall(rt, f, ...args);
    }
  };
  // qsort(a, n, sizeof(a[0]), usporedba): usporedba(const void *x, const void *y)
  { const cl = self.JSCPP.includes.cstdlib, clLoad = cl.load;
    cl.load = function (rt) {
      clLoad.apply(this, arguments);
      const mine = (r, _, a, n, sz, f) => {
        if (!Array.isArray(a.v.target)) r.raiseException('qsort: prvi argument mora biti polje');
        const arr = a.v.target, s = a.v.position || 0, k = n.v;
        const els = arr.slice(s, s + k).map(x => ({ t: x.t, v: x.v, left: true }));
        const ptr = x => (r.isArrayType(x) ? x : r.val(r.normalPointerType(x.t), r.makeNormalPointerValue(x)));
        els.sort((x, y) => zbCall(r, f, ptr(x), ptr(y)).v);
        els.forEach((x, i) => { arr[s + i].v = x.v; });
      };
      const h = rt.types[rt.getTypeSignature('global')].handlers.qsort;
      if (h) for (const k in h.functions) h.functions[k] = mine;
      rt.regFunc(mine, 'global', 'qsort', ['?'], rt.voidTypeLiteral);
    }; }
  { const io = self.JSCPP.includes.iostream, ioLoad = io.load;
    io.load = function (rt) { ioLoad.apply(this, arguments); if (self.__zbAlg) self.JSCPP.includes.algorithm.load(rt); }; }
  self.JSCPP.includes.algorithm = { load(rt) {
    if (rt.__zbAlgOn) return; rt.__zbAlgOn = true;
    const I = rt.intTypeLiteral, D = rt.doubleTypeLiteral, V = rt.voidTypeLiteral, own = self.__zbOwn || new Set(), use = self.__zbUse || new Set();
    // ime koje program sam definira ostaje njegovo; rjeđe se funkcije dodaju samo kad se koriste
    const add = (n, f, r, always) => { if (!own.has(n) && (always || use.has(n))) rt.regFunc(f, 'global', n, ['?'], r || I); };
    const dcmp = (x, y) => rt.__zbCmp ? rt.__zbCmp(x, y) : rt.__zbIsS && rt.__zbIsS(x.t) ? rt.raiseException('struktura ' + x.t.name + ' nema usporedbu <; zadaj funkciju usporedbe') : (x.v < y.v ? -1 : x.v > y.v ? 1 : 0);
    const vc = x => (x.t.type !== 'class' ? x.v : (rt.__zbVecCopy || rt.__zbStCopy)(x).v), num = n => rt.val(I, n), B = v => rt.val(rt.boolTypeLiteral, v ? 1 : 0), err = t => rt.raiseException(t);
    const tmp = x => ({ t: x.t, v: x.v, left: true }), callFn = (f, ...args) => zbCall(rt, f, ...args);
    // poziv s jednim elementom (uvjet, for_each); ostalo su uhvaćene varijable
    const call1 = (f, x, ...ex) => { const o = self.__zbAr; self.__zbAr = 1; try { return zbCall(rt, f, x, ...ex); } finally { self.__zbAr = o; } };
    const T = (f, x, ex) => !!(call1(f, x, ...ex) || {}).v;
    const isIt = x => !!(x && x.t && rt.isPointerType(x.t) && x.v && Array.isArray(x.v.target)), isF = x => !!(x && x.t && (x.t.type === 'function' || x.t.ptrType === 'function'));
    const R = (a, b, w) => { if (!isIt(a) || !isIt(b)) err(w + ': očekuju se početak i kraj, npr. ' + w + '(a, a + n)'); if (a.v.target !== b.v.target) err(w + ': početak i kraj nisu iz istog polja'); const arr = a.v.target, s = a.v.position, e = b.v.position; if (e < s) err(w + ': kraj je ispred početka'); if (s < 0 || e > arr.length) err(w + ': kraj je izvan polja duljine ' + arr.length); return { arr, s, e, els: arr.slice(s, e) }; };
    const at = (a, k) => rt.val(a.t, Object.assign(Object.create(Object.getPrototypeOf(a.v)), a.v, { position: k }));
    const eq = (x, y) => (x.t.type === 'pointer' && !rt.isCharType(x.t.eleType || {}) ? x.v.target === (y.v || {}).target : dcmp(x, y) === 0);
    const lt = (c, ex) => (c ? (x, y) => !!(callFn(c, tmp(x), tmp(y), ...ex) || {}).v : (x, y) => dcmp(x, y) < 0);
    const set = (o, x) => { o.v = x.t.type === o.t.type && o.t.type === 'primitive' ? rt.cast(o.t, x).v : isStrT(o.t) ? mkStr(rt, strOf(rt, x)).v : vc(x); };
    // upis u odredište (polje, vector ili back_inserter(v))
    const put = (o, k, x) => { if (o.v.bi) { if (!(o.v.ins && rt.__zbSetAdd && rt.__zbSetAdd(o.v.bi, x))) rt.__zbPush(o.v.bi, x); return; } const e = o.v.target[o.v.position + k]; if (!e) err('odredište je premalo: nema mjesta ' + (o.v.position + k)); set(e, x); };
    const oend = (o, k) => (o.v.bi ? o : at(o, o.v.position + k));
    add('swap', (r, _, a, b) => { const t = a.v; a.v = b.v; b.v = t; }, V, true);
    for (const [f, sg] of [['max', 1], ['min', -1]]) {
      add(f, (r, _, a, b, c, ...ex) => {
        if (a.t.name === '__zbbr') { const L = a.v.items, l = lt(b, c ? [c, ...ex] : ex); return L.reduce((x, y) => ((sg > 0 ? l(x, y) : l(y, x)) ? y : x)); }
        if (a.t.type === 'class' || c) { const l = lt(c, ex); return (sg > 0 ? l(a, b) : l(b, a)) ? b : a; }
        return r.val(rt.isFloatType(a.t) || rt.isFloatType(b.t) ? D : a.t, sg > 0 ? Math.max(a.v, b.v) : Math.min(a.v, b.v));
      }, I, true);
    }
    // sort(a, a + n) / sort(a, a + n, usporedba): brojevi, stringovi, parovi i n-torke
    const srt = w => (r, _, a, b, c, ...ex) => {
      const q = R(a, b, w), els = q.els.map(x => ({ t: x.t, v: x.v }));
      if (c) { const l = lt(c, ex); els.sort((x, y) => (l(x, y) ? -1 : l(y, x) ? 1 : 0)); } else els.sort(dcmp);
      els.forEach((x, k) => { q.arr[q.s + k].v = x.v; });
    };
    if (!(rt.types[rt.getTypeSignature('global')].handlers.abs)) add('abs', (r, _, x) => r.val(rt.isFloatType(x.t) ? D : I, Math.abs(x.v)), I, true);
    add('__zsortd', (r, _, a, b) => { const q = R(a, b, 'sort'), els = q.els.map(x => ({ t: x.t, v: x.v })); els.sort((x, y) => dcmp(y, x)); els.forEach((x, k) => { q.arr[q.s + k].v = x.v; }); }, V, true);
    add('sort', srt('sort'), V, true); add('stable_sort', srt('stable_sort'), V, true);
    add('partial_sort', (r, _, a, m, b, ...c) => srt('partial_sort')(r, _, a, b, ...c), V); add('nth_element', (r, _, a, m, b, ...c) => srt('nth_element')(r, _, a, b, ...c), V);
    add('reverse', (r, _, a, b) => { const q = R(a, b, 'reverse'), vs = q.els.map(x => x.v).reverse(); q.els.forEach((x, k) => { x.v = vs[k]; }); }, V, true);
    // pokazivač (iterator) na najmanji / najveći element
    for (const [f, sg] of [['min_element', -1], ['max_element', 1]]) add(f, (r, _, a, b, c, ...ex) => { const { arr, s, e } = R(a, b, f), l = lt(c, ex); let k = s; for (let i = s + 1; i < e; i++) if (sg > 0 ? l(arr[k], arr[i]) : l(arr[i], arr[k])) k = i; return at(a, k); }, a0 => a0, true);
    add('count', (r, _, a, b, x) => num(R(a, b, 'count').els.filter(e => eq(e, x)).length));
    add('count_if', (r, _, a, b, f, ...ex) => num(R(a, b, 'count_if').els.filter(e => T(f, e, ex)).length));
    const idx = (w, a, b, f) => { const q = R(a, b, w), k = q.els.findIndex(f); return at(a, k < 0 ? q.e : q.s + k); };
    add('find', (r, _, a, b, x) => idx('find', a, b, e => eq(e, x))); add('find_if', (r, _, a, b, f, ...ex) => idx('find_if', a, b, e => T(f, e, ex))); add('find_if_not', (r, _, a, b, f, ...ex) => idx('find_if_not', a, b, e => !T(f, e, ex)));
    add('all_of', (r, _, a, b, f, ...ex) => B(R(a, b, 'all_of').els.every(e => T(f, e, ex)))); add('any_of', (r, _, a, b, f, ...ex) => B(R(a, b, 'any_of').els.some(e => T(f, e, ex)))); add('none_of', (r, _, a, b, f, ...ex) => B(!R(a, b, 'none_of').els.some(e => T(f, e, ex))));
    add('for_each', (r, _, a, b, f, ...ex) => { R(a, b, 'for_each').els.forEach(e => call1(f, e, ...ex)); }, V);
    // zbroj ima tip početne vrijednosti (0 → int, 0.0 → double, string("") → string)
    const plus = (x, y) => { const F = rt.getFunc(x.t, 'o(+)', [y.t]); let g = F(rt, x, y); if (g && typeof g.next === 'function') { let st; do st = g.next(); while (!st.done); g = st.value; } return g; };
    const as = (t, x) => (t.type === 'primitive' ? rt.val(t, rt.cast(t, x).v) : isStrT(t) ? mkStr(rt, strOf(rt, x)) : x);
    const ini = x => (rt.isPointerType(x.t) && rt.isArrayType(x) && rt.isCharType(x.t.eleType) ? mkStr(rt, strOf(rt, x)) : { t: x.t, v: x.v, left: false });
    add('accumulate', (r, _, a, b, z, f, ...ex) => { let s = ini(z); for (const e of R(a, b, 'accumulate').els) s = as(s.t, f ? callFn(f, tmp(s), tmp(e), ...ex) : plus(s, e)); return s; });
    add('inner_product', (r, _, a, b, c, z) => { let s = ini(z); const q = R(a, b, 'inner_product'); q.els.forEach((e, i) => { const y = c.v.target[c.v.position + i]; s = as(s.t, plus(s, rt.val(rt.isFloatType(e.t) || rt.isFloatType(y.t) ? D : I, e.v * y.v))); }); return s; });
    add('partial_sum', (r, _, a, b, o) => { let s = null; const q = R(a, b, 'partial_sum'); q.els.map(e => (s = s ? as(s.t, plus(s, e)) : tmp(e))).forEach((x, k) => put(o, k, x)); return oend(o, q.els.length); });
    add('adjacent_difference', (r, _, a, b, o) => { const q = R(a, b, 'adjacent_difference'); q.els.map((e, k) => rt.val(e.t, k ? e.v - q.els[k - 1].v : e.v)).forEach((x, k) => put(o, k, x)); return oend(o, q.els.length); });
    add('fill', (r, _, a, b, x) => { R(a, b, 'fill').els.forEach(e => set(e, x)); }, V); add('fill_n', (r, _, a, n, x) => { for (let i = 0; i < n.v; i++) put(a, i, x); return oend(a, n.v); });
    add('iota', (r, _, a, b, x) => { R(a, b, 'iota').els.forEach((e, k) => set(e, rt.val(x.t, x.v + k))); }, V);
    add('generate', (r, _, a, b, f, ...ex) => { R(a, b, 'generate').els.forEach(e => set(e, callFn(f, ...ex))); }, V);
    const cp = (q, o, L) => { L.map(x => ({ t: x.t, v: vc(x) })).forEach((x, k) => put(o, k, x)); return oend(o, L.length); };
    add('copy', (r, _, a, b, o) => { const q = R(a, b, 'copy'); return cp(q, o, q.els); }); add('copy_n', (r, _, a, n, o) => { const q = R(a, at(a, a.v.position + n.v), 'copy_n'); return cp(q, o, q.els); });
    add('copy_if', (r, _, a, b, o, f, ...ex) => { const q = R(a, b, 'copy_if'); return cp(q, o, q.els.filter(e => T(f, e, ex))); });
    add('transform', (r, _, a, b, o, f, ...ex) => { const q = R(a, b, 'transform'); if (isIt(f)) { const g = ex.shift(), y = o.v.target.slice(o.v.position), out = f; q.els.map((e, k) => callFn(g, tmp(e), tmp(y[k]), ...ex)).forEach((x, k) => put(out, k, x)); return oend(out, q.els.length); } q.els.forEach((e, k) => put(o, k, call1(f, tmp(e), ...ex))); return oend(o, q.els.length); });
    // unique i remove: ostavljeni elementi na početku, vraća se novi kraj
    const keep = (a, q, L) => { const vs = L.map(vc); vs.forEach((v, k) => { q.arr[q.s + k].v = v; }); return at(a, q.s + vs.length); };
    add('unique', (r, _, a, b) => { const q = R(a, b, 'unique'); return keep(a, q, q.els.filter((e, k) => !k || !eq(q.els[k - 1], e))); });
    add('remove', (r, _, a, b, x) => { const q = R(a, b, 'remove'); return keep(a, q, q.els.filter(e => !eq(e, x))); }); add('remove_if', (r, _, a, b, f, ...ex) => { const q = R(a, b, 'remove_if'); return keep(a, q, q.els.filter(e => !T(f, e, ex))); });
    add('replace', (r, _, a, b, x, y) => { const L = R(a, b, 'replace').els.filter(e => eq(e, x)); L.forEach(e => set(e, y)); }, V); add('replace_if', (r, _, a, b, f, y, ...ex) => { R(a, b, 'replace_if').els.forEach(e => { if (T(f, e, ex)) set(e, y); }); }, V);
    const part = w => (r, _, a, b, f, ...ex) => { const q = R(a, b, w), ok = q.els.map(e => T(f, e, ex)), L = [...q.els.filter((e, k) => ok[k]), ...q.els.filter((e, k) => !ok[k])].map(x => x.v); q.els.forEach((e, k) => { e.v = L[k]; }); return at(a, q.s + ok.filter(Boolean).length); };
    add('partition', part('partition')); add('stable_partition', part('stable_partition'));
    // binarno pretraživanje
    const lob = (q, x, l) => { let a = 0, b = q.els.length; while (a < b) { const m = (a + b) >> 1; if (l(q.els[m], x)) a = m + 1; else b = m; } return a; };
    const upb = (q, x, l) => { let a = 0, b = q.els.length; while (a < b) { const m = (a + b) >> 1; if (l(x, q.els[m])) b = m; else a = m + 1; } return a; };
    add('lower_bound', (r, _, a, b, x, c, ...ex) => { const q = R(a, b, 'lower_bound'); return at(a, q.s + lob(q, x, lt(c, ex))); }); add('upper_bound', (r, _, a, b, x, c, ...ex) => { const q = R(a, b, 'upper_bound'); return at(a, q.s + upb(q, x, lt(c, ex))); });
    add('binary_search', (r, _, a, b, x, c, ...ex) => { const q = R(a, b, 'binary_search'), l = lt(c, ex), k = lob(q, x, l); return B(k < q.els.length && !l(x, q.els[k])); });
    const perm = (w, sg) => (r, _, a, b, c, ...ex) => {
      const q = R(a, b, w), L = q.els, l0 = lt(c, ex), l = sg > 0 ? l0 : (x, y) => l0(y, x), n = L.length, sw = (i, j) => { const t = L[i].v; L[i].v = L[j].v; L[j].v = t; }; let i = n - 2;
      while (i >= 0 && !l(L[i], L[i + 1])) i--; if (i >= 0) { let j = n - 1; while (!l(L[i], L[j])) j--; sw(i, j); } for (let x = i + 1, y = n - 1; x < y; x++, y--) sw(x, y); return B(i >= 0);
    };
    add('clamp', (r, _, x, a, b, c, ...ex) => { const l = lt(c, ex); return l(x, a) ? a : l(b, x) ? b : x; });
    { const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }, ty = (a, b) => (/long/.test(a.t.name) ? a.t : b.t); for (const n of ['gcd', '__gcd']) add(n, (r, _, a, b) => rt.val(ty(a, b), gcd(a.v, b.v))); add('lcm', (r, _, a, b) => rt.val(ty(a, b), a.v && b.v ? Math.abs(a.v / gcd(a.v, b.v) * b.v) : 0)); }
    add('iter_swap', (r, _, a, b) => { const x = a.v.target[a.v.position], y = b.v.target[b.v.position], t = x.v; x.v = y.v; y.v = t; }, V);
    add('swap_ranges', (r, _, a, b, c) => { const q = R(a, b, 'swap_ranges'); q.els.forEach((x, i) => { const y = c.v.target[c.v.position + i]; if (!y) err('swap_ranges: drugo polje je premalo'); const t = x.v; x.v = y.v; y.v = t; }); return at(c, c.v.position + q.els.length); });
    add('next_permutation', perm('next_permutation', 1)); add('prev_permutation', perm('prev_permutation', -1));
    add('is_sorted', (r, _, a, b, c, ...ex) => { const L = R(a, b, 'is_sorted').els, l = lt(c, ex); return B(!L.some((e, k) => k && l(e, L[k - 1]))); });
    add('adjacent_find', (r, _, a, b) => { const q = R(a, b, 'adjacent_find'), k = q.els.findIndex((e, i) => i + 1 < q.els.length && eq(e, q.els[i + 1])); return at(a, k < 0 ? q.e : q.s + k); });
    add('rotate', (r, _, a, m, b) => { const q = R(a, b, 'rotate'), k = m.v.position - q.s, vs = q.els.map(x => x.v), L = [...vs.slice(k), ...vs.slice(0, k)]; q.els.forEach((e, i) => { e.v = L[i]; }); return at(a, q.e - k); });
    add('equal', (r, _, a, b, c) => { const q = R(a, b, 'equal'); return B(q.els.every((e, i) => c.v.target[c.v.position + i] && eq(e, c.v.target[c.v.position + i]))); });
    add('merge', (r, _, a, b, c, d2, o) => { const x = R(a, b, 'merge').els, y = R(c, d2, 'merge').els, L = []; let i = 0, j = 0; while (i < x.length || j < y.length) L.push(j >= y.length || (i < x.length && dcmp(y[j], x[i]) >= 0) ? x[i++] : y[j++]); return cp(null, o, L); });
    // skupovne operacije nad sortiranim rasponima
    for (const [f, k1, k2, k3] of [['set_union', 1, 1, 1], ['set_intersection', 0, 0, 1], ['set_difference', 1, 0, 0], ['set_symmetric_difference', 1, 1, 0]]) add(f, (r, _, a, b, c, d2, o, q, ...ex) => { const x = R(a, b, f).els, y = R(c, d2, f).els, l = lt(q, ex), L = []; let i = 0, j = 0; while (i < x.length || j < y.length) { if (j >= y.length || i < x.length && l(x[i], y[j])) { if (k1) L.push(x[i]); i++; } else if (i >= x.length || l(y[j], x[i])) { if (k2) L.push(y[j]); j++; } else { if (k3) L.push(x[i]); i++; j++; } } return cp(null, o, L); });
    add('includes', (r, _, a, b, c, d2, q, ...ex) => { const x = R(a, b, 'includes').els, y = R(c, d2, 'includes').els, l = lt(q, ex); let i = 0; for (const e of y) { while (i < x.length && l(x[i], e)) i++; if (i >= x.length || l(e, x[i])) return B(false); i++; } return B(true); });
    add('is_permutation', (r, _, a, b, c) => { const q = R(a, b, 'is_permutation').els, L = c.v.target.slice(c.v.position, c.v.position + q.length); return B(L.length === q.length && q.every(e => { const k = L.findIndex(y => eq(e, y)); if (k < 0) return false; L.splice(k, 1); return true; })); });
    add('__zbmaxl', (r, _, a, b, c, ...ex) => { const { arr, s, e } = R(a, b, 'max_element'), l = lt(c, ex); let k = s; for (let i = s + 1; i < e; i++) if (!l(arr[i], arr[k])) k = i; return at(a, k); });
    add('random_shuffle', (r, _, a, b) => { const L = R(a, b, 'random_shuffle').els; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = L[i].v; L[i].v = L[j].v; L[j].v = t; } }, V);
    // iteratori
    const mv = (p, n) => { const k = p.v.position + n; if (k < 0 || k > p.v.target.length) err('iterator je izvan polja duljine ' + p.v.target.length); return at(p, k); };
    add('distance', (r, _, a, b) => num(b.v.position - a.v.position)); add('next', (r, _, a, n) => mv(a, n ? n.v : 1)); add('prev', (r, _, a, n) => mv(a, n ? -n.v : -1)); add('advance', (r, _, a, n) => { a.v = mv(a, n.v).v; }, V);
    const arrOf = x => (x.v && x.v.a ? [x.v.a, rt.__zbIsV && rt.__zbIsV(x.t) ? rt.__zbVecTy(x.t) : rt.charTypeLiteral] : [x.v.target, x.t.eleType]), ptr = (x, end) => { const [a, t] = arrOf(x); return rt.val(rt.arrayPointerType(t, a.length), rt.makeArrayPointerValue(a, end ? a.length : 0)); };
    add('begin', (r, _, x) => ptr(x, false)); add('end', (r, _, x) => ptr(x, true)); add('size', (r, _, x) => num(arrOf(x)[0].length));
    add('inserter', (r, _, x) => { const p = ptr(x, true); p.v.bi = x; p.v.ins = true; return p; });
    add('back_inserter', (r, _, x) => { const p = ptr(x, true); p.v.bi = x; return p; });
  } };
  // sva zaglavlja s algoritmima i spremnicima učitavaju iste funkcije; tipovi vector i array registriraju se uz strukture
  for (const k of ['vector', 'array', 'list', 'forward_list', 'map', 'set', 'unordered_map', 'unordered_set', 'queue', 'stack', 'deque', 'numeric', 'functional', 'iterator', 'random']) if (!self.JSCPP.includes[k]) self.JSCPP.includes[k] = { load(rt) { self.JSCPP.includes.algorithm.load(rt); self.__zbStructLoad(rt); } };
  { const al = self.JSCPP.includes.algorithm.load; self.JSCPP.includes.algorithm.load = function (rt) { if (self.__zbVecNeed && self.__zbHasIo && !rt.__zbIo) self.JSCPP.includes.iostream.load(rt); al.call(this, rt); self.__zbStructLoad(rt); }; }
  self.__zbLibs();
}
/* ---------- C++ reference -> pokazivač (JSCPP nema referenci); retci ostaju isti ---------- */
// nizovi i komentari postaju razmaci iste duljine (pozicije se ne mijenjaju)
function maskC(src) {
  let r = '', i = 0;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '"' || c === "'") { let j = i + 1; while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1; r += c + ' '.repeat(Math.max(0, Math.min(j, src.length) - i - 1)) + (j < src.length ? c : ''); i = j + 1; }
    else if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') { r += ' '; i++; } }
    else if (c === '/' && n === '*') { const j = src.indexOf('*/', i + 2), e = j < 0 ? src.length : j + 2; r += src.slice(i, e).replace(/[^\n]/g, ' '); i = e; }
    else { r += c; i++; }
  }
  return r.slice(0, src.length);
}
const closeOf = (m, k) => { let d = 0; for (let i = k; i < m.length; i++) { if (m[i] === '{') d++; else if (m[i] === '}' && --d === 0) return i; } return m.length; };
const edit = (src, eds) => { eds.sort((a, b) => b[0] - a[0]); for (const [a, b, t] of eds) src = src.slice(0, a) + t + src.slice(b); return src; };
const closeP = (t, i) => { let d = 0; for (; i < t.length; i++) { if (t[i] === '(') d++; else if (t[i] === ')' && !--d) return i; } return -1; };
function cppRefs(code) {
  let m = maskC(code);
  if (!/&\s*\w+\s*[,)=]/.test(m)) return { code, refs: new Set() };
  const TY = '(?:const\\s+)?(?:unsigned\\s+|signed\\s+|long\\s+|short\\s+)*(?:int|double|float|char|bool|long|short|string|auto|__zbauto|pair|tuple|[io]?f?stream|__zbv\\d+' + (self.__zbStructs || []).map(d => '|' + d.name).join('') + ')';
  const eds = [], refs = new Set(), fnRefs = {}, ranges = [], skip = [];
  // parametri: void f(int &x) -> void f(int *x); u tijelu x -> (*x)
  for (const h of m.matchAll(/\b(\w+)\s*\(([^()]*)\)\s*(\{|;)/g)) {
    if (/^(if|for|while|switch|return|catch)$/.test(h[1])) continue;
    const ps = h[2], idx = [];
    let off = h.index + h[0].indexOf('(') + 1, k = 0;
    for (const part of ps.split(',')) {
      const q = part.match(new RegExp('^(\\s*' + TY + '\\s*(?:\\*\\s*)*)&(\\s*)(\\w+)\\s*$'));
      // const T &x se izvodi kao vrijednost (samo se čita; dopušta i f(5))
      // (ne i kad se gleda njegova adresa: this != &a, ili kad objekt može biti izvedene klase)
      if (q && /^\s*const\b/.test(q[1]) && !(q[3] && (self.__zbStructs || []).some(d => new RegExp('^\\s*const\\s+' + d.name + '\\s*$').test(q[1])) && (/\b_vptr\b/.test(JSON.stringify(self.__zbStructs)) || h[3] === '{' && new RegExp('&\\s*' + q[3] + '\\b').test(m.slice(h.index + h[0].length, closeOf(m, h.index + h[0].length - 1))) || h[3] === ';' && [...m.matchAll(new RegExp('\\b' + h[1] + '\\s*\\([^()]*\\)\\s*\\{', 'g'))].some(x => new RegExp('&\\s*' + q[3] + '\\b').test(m.slice(x.index + x[0].length, closeOf(m, x.index + x[0].length - 1))))))) eds.push([off + q[1].length, off + q[1].length + 1, ' ']);
      else if (q) { eds.push([off + q[1].length, off + q[1].length + 1, '*']); idx.push(k); if (h[3] === '{') { refs.add(q[3]); ranges.push([q[3], h.index + h[0].length, closeOf(m, h.index + h[0].length - 1)]); } }
      off += part.length + 1; k++;
    }
    if (idx.length) fnRefs[h[1]] = idx;
  }
  const inner = (p, x) => { for (const [n, a, b] of ranges) if (p >= a && p < b) x = x.replace(new RegExp('(?<![\\w.>:"])' + n + '\\b(?!\\s*\\()', 'g'), '(*' + n + ')'); return x; };
  // lokalne: int &r = a; -> int *r = &(a); do kraja bloka r -> (*r)
  for (const d of m.matchAll(new RegExp('\\b(' + TY + ')(\\s*(?:\\*\\s*)*)&(\\s*)(\\w+)\\s*=\\s*([^;]+);', 'g'))) {
    const a = d.index + d[1].length + d[2].length, e0 = d.index + d[0].lastIndexOf(d[5]);
    eds.push([a, a + 1, '*'], [e0, e0 + d[5].length, '&(' + inner(e0, code.slice(e0, e0 + d[5].length)) + ')']); skip.push([e0, e0 + d[5].length]);
    refs.add(d[4]);
    // kraj bloka u kojem je deklarirana
    let dd = 0, end = m.length;
    for (let i = d.index; i < m.length; i++) { if (m[i] === '{') dd++; else if (m[i] === '}' && --dd < 0) { end = i; break; } }
    ranges.push([d[4], d.index + d[0].length, end]);
  }
  for (const [n, a, b] of ranges) {
    const re = new RegExp('(?<![\\w.>:])' + n + '\\b(?!\\s*\\()', 'g');
    for (const x of m.slice(a, b).matchAll(re)) if (!skip.some(q => a + x.index >= q[0] && a + x.index < q[1])) eds.push([a + x.index, a + x.index + n.length, '(*' + n + ')']);
  }
  code = edit(code, eds);
  // pozivi: f(a) -> f(&a) za parametre-reference
  m = maskC(code);
  const eds2 = [];
  for (const f in fnRefs) for (const c of m.matchAll(new RegExp('(?<![\\w.])' + f + '\\s*\\(', 'g'))) {
    const st = c.index + c[0].length;
    // zaglavlje funkcije (iza je { ili ;) se preskače
    let d = 0, k = st, args = [], a0 = st;
    for (; k < m.length; k++) { const ch = m[k]; if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) { if (d === 0) break; d--; } else if (ch === ',' && d === 0) { args.push([a0, k]); a0 = k + 1; } }
    args.push([a0, k]);
    if (/^\s*[{;]/.test(m.slice(k + 1)) && new RegExp('\\w[\\w\\s*&]*' + (/^\s*(?:const\b|\w+\s*[*&]*\s+[*&]*\w+\s*$)/.test(m.slice(...args[0])) ? '[\\s*&]' : '\\s') + f + '\\s*\\($').test(m.slice(Math.max(0, c.index - 40), c.index + c[0].length)) && !/\b(?:else|return|do)\s*$/.test(m.slice(0, c.index))) continue;
    for (const i of fnRefs[f]) if (args[i]) { const [x, y] = args[i]; const t = code.slice(x, y).trim(), x0 = x + code.slice(x, y).match(/^\s*/)[0].length; if (/^\w+$/.test(t)) eds2.push([x0, x0, '&']); else if (/^\*\w+\(/.test(t) && closeP(t, t.indexOf('(')) === t.length - 1) eds2.push([x0, x0 + 1, '']); else eds2.push([x0, x0, '&('], [x0 + t.length, x0 + t.length, ')']); }
  }
  return { code: edit(code, eds2), refs };
}
// std:: prefiks, string::npos (find vraća -1), size_t → int; pozicije i retci ostaju isti
function cppPre(code) {
  // swap, min i max rade i bez <algorithm> (kao u g++), osim ako ih program sam definira
  self.__zbAlg = /#\s*include\s*<(?:iostream|bits)/.test(code) && !/#\s*include\s*<algorithm>/.test(code) && /\b(?:swap|min|max)\s*\(/.test(code)
    && !/\b(?:swap|min|max)\s*\([^()]*\)\s*\{/.test(code);
  const m = maskC(code); let r = code, eds = self.__zbLibPre(code, m);
  // string(…) kao izraz
  // int(x), char('0' + n), double(a) / b: pretvorba zapisana kao poziv funkcije → (int)(x)
  for (const x of m.matchAll(/(?<![\w.:])(int|double|float|char|bool|long|short|unsigned)(\s*)\((?!\s*[*&]*\s*\w*\s*\)\s*\(|\s*\*)/g)) {
    const p = m.slice(Math.max(0, x.index - 30), x.index).replace(/\s+$/, '');
    if (!/(?:[=(,+*\/%?:!|&^~\[]|[^-]>|<<|<=|\W-|[^-]-|\breturn|\bcase|\w\s*<)$/.test(p) || /(?:function|\w)\s*<$/.test(p) && !/\s<$/.test(p) || /(?:unsigned|signed|long|short|const)$/.test(p)) continue;
    if (x[1] === 'bool') { let d = 0, c = x.index + x[0].length - 1; for (; c < m.length; c++) { if (m[c] === '(') d++; else if (m[c] === ')' && --d === 0) break; } if (c < m.length) eds.push([x.index, x.index + x[0].length, '(0 != ('], [c, c + 1, '))']); continue; }
    eds.push([x.index, x.index + x[0].length, '(' + x[1] + ')(' + (/^\s*\)/.test(m.slice(x.index + x[0].length)) ? '0' : '')]);
  }
  for (const x of m.matchAll(/\bstring(?=\s*\()/g)) if (!/(?:^|[^<])<\s*$|<[\w\s]*,\s*$|::\s*$/.test(m.slice(Math.max(0, x.index - 40), x.index))) eds.push([x.index, x.index + 6, '__zbstr']);
  // main(void) → main()
  for (const x of m.matchAll(/(\b\w+\s*\(\s*)(void)(?=\s*\)\s*[;{])/g)) { const p = x.index + x[1].length; eds.push([p, p + 4, '    ']); }
  for (const x of m.matchAll(/\bstd\s*::\s*/g)) eds.push([x.index, x.index + x[0].length, ' '.repeat(x[0].length)]);
  for (const x of m.matchAll(/\bnumeric_limits\s*<\s*(?:std\s*::\s*)?(?:streamsize|long)\s*>\s*::\s*max\s*\(\s*\)/g)) eds.push([x.index, x.index + x[0].length, '2147483647'.padEnd(x[0].length)]);
  for (const x of m.matchAll(/\b(?:std\s*::\s*)?string\s*::\s*npos\b/g)) eds.push([x.index, x.index + x[0].length, '(-1)'.padEnd(x[0].length)]);
  for (const x of m.matchAll(/\b(?:std\s*::\s*)?string\s*::\s*size_type\b|\bsize_t\b/g)) eds.push([x.index, x.index + x[0].length, 'int'.padEnd(x[0].length)]);
  for (const x of m.matchAll(/\bsizeof\s*\(\s*bool\s*\)/g)) eds.push([x.index, x.index + x[0].length, '(1)'.padEnd(x[0].length)]);
  // 64 bita: sizeof(int *) = 8
  for (const x of m.matchAll(/\bsizeof\s*\(\s*(?:const\s+)?\w+(?:\s+\w+)*\s*\*+\s*\)/g)) eds.push([x.index, x.index + x[0].length, '(8)'.padEnd(x[0].length)]);
  // printf s %p: oblik %s i argument __zbaddr(…)
  for (const x of m.matchAll(/\bprintf\s*\(/g)) {
    const st = x.index + x[0].length; let d = 1, j = st;
    for (; j < m.length && d; j++) { if (m[j] === '(') d++; else if (m[j] === ')') d--; }
    const ps = []; let dd = 0, a = st;
    for (let k = st; k < j - 1; k++) { const c = m[k]; if ('([{'.includes(c)) dd++; else if (')]}'.includes(c)) dd--; else if (c === ',' && !dd) { ps.push([a, k]); a = k + 1; } }
    ps.push([a, j - 1]);
    const f = code.slice(ps[0][0], ps[0][1]).trim();
    if (!/^"/.test(f) || !/%p|%[-+ #0\d.]*z/.test(f)) continue;
    const conv = [...f.matchAll(/%[-+ #0]*(\d+|\*)?(?:\.(\d+|\*))?(hh|h|ll|l|L|z)?([a-zA-Z%])/g)].filter(c => c[4] !== '%');
    let k = 1, edits = [[ps[0][0], ps[0][1], code.slice(ps[0][0], ps[0][1]).replace(/%p/g, '%s').replace(/(%[-+ #0\d.]*)z([ud])/g, '$1$2')]];
    for (const c of conv) { if (c[1] === '*') k++; if (c[2] === '*') k++; if (c[4] === 'p' && ps[k]) edits.push([ps[k][0], ps[k][1], '__zbaddr(' + code.slice(ps[k][0], ps[k][1]) + ')']); k++; }
    eds.push(...edits);
  }
  // int q[3] = {};  →  {0}
  for (const x of m.matchAll(/(\b(?:int|double|float|char|bool|long|short|unsigned|string)\b[^;{}()]*\]\s*(?:=\s*)?)(\{\s*\})(?=\s*;)/g)) { const p = x.index + x[1].length; eds.push([p, p + x[2].length, (/=\s*$/.test(x[1]) ? '' : '= ') + (/^string/.test(x[1]) ? '{""}' : '{0}') + '\n'.repeat((x[2].match(/\n/g) || []).length)]); }
  eds.sort((a, b) => a[0] - b[0]); const ok = []; let e = -1;
  for (const d of eds) if (d[0] >= e) { ok.push(d); e = d[1]; } else if (d[1] - d[0] > ok[ok.length - 1][1] - ok[ok.length - 1][0] && d[0] === ok[ok.length - 1][0]) { ok[ok.length - 1] = d; e = d[1]; }
  for (const [x, y, t] of ok.reverse()) r = r.slice(0, x) + t + r.slice(y);
  return r;
}
// greška u retku dodanog primjerka predloška: broj retka predloška
const tplErr = (x, map) => { if (map && x && typeof x.message === 'string') x.message = x.message.replace(/^(\d+)(?=:\d+)/, l => map[l] || l); return x; };
// pseudokod s dinamičkom memorijom (novi, obriši, NULL) izvodi se kao C++; retci ostaju isti
function pDyn(code) { if (/\b__zb(?:try|thr|rtw|fin)/.test(code)) { if (!self.ZDyn) importScripts('dyn.js'); return true; } if (self.ZKlase && self.ZKlase.oop) { if (!self.ZDyn) importScripts('dyn.js'); return true; } if (/(?:^|[;{\n])[ \t]*(?!(?:ispis|izlaz|ulaz|vrati|obri[šs]i|do|dok|ako|je)(?![\p{L}]))[\p{L}_][\p{L}\p{N}_]*[ \t]+\*[ \t]*[\p{L}_][\p{L}\p{N}_]*[ \t]*\[[^\]\n]+\][ \t]*(?:[;,=]|\/\/|\r?\n|$)/u.test(code) || /(?<![\p{L}\p{N}_])_zp_(?:ulb|isb)\(/u.test(code) || self.ZKlase && /[(,=][ \t]*&[ \t]*[\p{L}_][\p{L}\p{N}_]*\(/u.test(code)) { if (!self.ZDyn) importScripts('dyn.js'); return true; } if (!self.ZDyn) { if (!/novi|obri|NULL|promijeni|struktura|vektor|mapa|skup|map<|set<|znakovi\s*\*/.test(code)) return false; importScripts('dyn.js'); } return self.ZDyn.uses(code, 'pseudo'); }
function pDynMap(TP) { const K = self.ZDyn.K, o = TP.map || {}, m = {}; TP.code.split('\n').forEach((l, i) => { const n = o[i + 1] || i + 1; m[i + 1] = Math.max(1, n - K); }); TP.map = m; return TP; }
function pDynErr(x) { if (x && typeof x.message === 'string') x.message = self.ZDyn.dec(x.message).replace(/ReferenceError|variable (\S+) does not exist/g, (m, n) => (n ? 'nepoznato ime ' + n : m)); return x; }
// for (tip x : polje), predlošci struktura i predlošci s pokazivačima postaju običan C++ (ZDyn.forRun)
// složeni literali (C99): (int[]){1, 2} → new int[]{1, 2};  (Ucenik){"Ana", 5} → *new Ucenik{"Ana", 5}
function cLits(code) {
  // char (*)[100] (pokazivač na tekst duljine 100): u strukturi, pretvorbi i složenom literalu tip __zbc100
  if (/\bstruct\b[\s\S]*\bchar\s*\(\s*\*/.test(code)) {
    const e0 = []; let m = maskC(code);
    for (const x of m.matchAll(/\bstruct\b[^{;()]*\{[^{}]*\}/g)) for (const y of x[0].matchAll(/\bchar\s*\(\s*\*\s*(\w+)\s*\)\s*\[\s*(\d+)\s*\]/g)) e0.push([x.index + y.index, x.index + y.index + y[0].length, '__zbc' + y[2] + ' *' + y[1]]);
    for (const x of m.matchAll(/\(\s*char\s*\(\s*\*\s*\)\s*\[\s*(\d+)\s*\]\s*\)(?=\s*(?:realloc|malloc)\b)/g)) e0.push([x.index, x.index + x[0].length, '(__zbc' + x[1] + ' *)']);
    for (const x of m.matchAll(/\(\s*char\s*\[\s*\w*\s*\]\s*\[\s*(\d+)\s*\]\s*\)(?=\s*\{)/g)) e0.push([x.index, x.index + x[0].length, 'new __zbc' + x[1] + '[]']);
    for (const x of m.matchAll(/\bsizeof\s*\(\s*char\s*\[\s*(\d+)\s*\]\s*\)/g)) e0.push([x.index, x.index + x[0].length, x[1]]);
    if (e0.length) code = edit(code, e0);
  }
  if (!/\)\s*\{/.test(code)) return code;
  let m = maskC(code); const ed = [];
  for (const x of m.matchAll(/(?<=(?:[(,={]|\breturn)\s*)\(\s*(?:const\s+)?(?:struct\s+)?(\w+(?:\s+\w+)*)\s*((?:\*\s*)*)(\[\s*\w*\s*\])?\s*\)(?=\s*\{)/g)) if (x[3] || !x[2]) ed.push([x.index, x.index + x[0].length, (x[3] ? 'new ' + x[1] + x[2].replace(/\s/g, '') + '[]' : '*new ' + x[1])]);
  return ed.length ? edit(code, ed) : code;
}
function cppReady(code) {
  code = zbStrCtor(cLits(cppFiles(self.ZDef.expand(self.ZTip.arrBr(self.ZTip.sCast(self.ZPok.run(code), true)).replace(/^([ \t]*#[ \t]*include\s*<bits)\/stdc\+\+\.h>/gm, '$1>')))));
  if (!/\btemplate\b|\bauto\s*\*|\bfor\s*\([^;]*:/.test(code)) return cppTpl(code);
  if (!/\btemplate\b|\bauto\s*\*/.test(code) && new RegExp('\\b(?:' + cpCt(code) + ')\\s*<').test(code)) return cppTpl(code); // for (… : …) preko vectora: cppVec
  if (/\b(?:list|forward_list)\s*<[^;(){}]*>/.test(maskC(code)) || new RegExp('\\b(?:' + (cpCt(code).split('|').slice(4).join('|') || '\\B') + ')\\s*<').test(maskC(code))) {
    const x = /\btemplate\s*<[^{};]*>\s*(?:struct|class)\b/.exec(maskC(code));
    if (x) throw new Error(code.slice(0, x.index).split('\n').length + ':1 Predložak strukture uz list nije podržan: umjesto struct napiši class i public:.');
    return cppTpl(code);
  }
  if (!self.ZDyn) importScripts('dyn.js');
  if (!self.ZDyn.needRun(code)) return cppTpl(code);
  if (/\b(?:[io]?fstream|FILE)\b|__zbf/.test(maskC(code))) { try { return self.ZDyn.forRun(code); } catch (x) { return cppTpl(code); } }
  try { return self.ZDyn.forRun(code); } catch (x) {
    const m = x.dyn && String(x.message).match(/^([\s\S]*) \(redak (\d+)\)$/);
    if (m && !(/ne prevod/.test(m[1]) && !/duljinu|klase/.test(m[1]))) throw new Error(m[2] + ':1 ' + m[1]);
    return cppTpl(code);
  }
}
function runCpp(code, input, ps) {
  loadCpp();
  const TP = ps ? pDynMap(cppReady(code)) : cppReady(code);
  const SC = cppStructs(cppVec(TP.code));
  if (self.__zbStructErr) throw new Error(self.__zbStructErr.l + ':' + (self.__zbStructErr.c + 1) + ' ' + self.__zbStructErr.msg);
  try { runCpp0(cppPairs(cppPre(cppDyn(SC))), input); } catch (x) { throw tplErr(x, TP.map); }
}
function runCpp0(code, input) {
  if (/\+\+|<(?:io|f)stream>|\bcout\b|\bcin\b/.test(code)) code = cppRefs(code).code;
  let rc; try { rc = self.JSCPP.run(code, input, { stdio: { write: out }, limits: LIM64() }); } catch (x) { if (!x || x.__exit === undefined) throw x; rc = x.__exit; }
  if (rc) out('\n[program je završio s kodom ' + rc + ']\n');
}

/* ---------- Java (simplified: translated to JavaScript) ---------- */
function fmt(f, ...a) {
  let i = 0;
  return String(f).replace(/%([-0+ ,#]*)(\d+)?(?:\.(\d+))?([dfsScbxXoeEgGn%])/g, (m, fl, w, p, c) => {
    if (c === '%') return '%';
    if (c === 'n') return '\n';
    let v = a[i++], s;
    if (/[xXoeEgG]/.test(c) || c === 'd' && fl.includes(' ')) return self.ZObl.fmt1({ fl: fl + (/[gG]/.test(c) ? '#' : ''), w, p, c }, v);
    switch (c) {
      case 'd': s = String(Math.trunc(v)); if (fl.includes(',')) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); break;
      case 'f': s = Number(v).toFixed(p === undefined ? 6 : +p); break;
      case 'e': s = Number(v).toExponential(p === undefined ? 6 : +p); break;
      case 'x': s = Number(v).toString(16); break;
      case 'X': s = Number(v).toString(16).toUpperCase(); break;
      case 'c': s = typeof v === 'number' ? String.fromCharCode(v) : String(v); break;
      case 'b': s = String(!!v); break;
      case 'S': s = jstr(v).toUpperCase(); break;
      default: s = jstr(v); if (p !== undefined) s = s.slice(0, +p);
    }
    if (fl.includes('+') && /[df]/.test(c) && v >= 0) s = '+' + s;
    if (w && s.length < +w) s = fl.includes('-') ? s.padEnd(+w) : (fl.includes('0') && /[dfe]/.test(c) ? (s[0] === '-' ? '-' + s.slice(1).padStart(+w - 1, '0') : s.padStart(+w, '0')) : s.padStart(+w));
    return s;
  });
}
// Java Double.toString: 3 -> 3.0, 1e7 -> 1.0E7
function jd(x) {
  if (typeof x !== 'number') return x;
  if (Number.isNaN(x)) return 'NaN';
  if (!Number.isFinite(x)) return x > 0 ? 'Infinity' : '-Infinity';
  if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0';
  const a = Math.abs(x);
  if (a >= 1e-3 && a < 1e7) { const t = String(x); return /[.e]/.test(t) ? t : t + '.0'; }
  let [m, e] = x.toExponential().split('e');
  if (!m.includes('.')) m += '.0';
  return m + 'E' + Number(e);
}
// Java: izrazi tipa double pri pretvorbi u tekst (println, "…" + d) dobivaju __jd(…)
function javaDoubles(js, code) {
  if (!self.acorn) importScripts('acorn.js');
  let ast;
  try { ast = acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch { return js; }
  const vt = declTypes(code), fr = {}, SW = scopeWalk(scopeTypes(maskC(code)));
  // ArrayList<Double> a, List<Double> a, Map<String, Double> m
  for (const m of maskC(code).matchAll(/\b\w+\s*<\s*(?:([\w.]+)\s*,\s*)?(?:Double|Float)\s*>\s+(\w+)\s*[=;,)]/g)) vt[m[2]] = (m[1] ? /Entry\s*</.test(m[0]) ? 'ent' : 'map' : 'list') + ':double';
  for (const m of maskC(code).matchAll(/\bMap\s*\.\s*Entry\s*<[^;(){}]*,\s*(?:Double|Float)\s*>\s+(\w+)\s*:/g)) vt[m[1]] = 'ent:double';
  for (const m of maskC(code).matchAll(/\bvar\s+(\w+)\s*:\s*(\w+)\s*\.\s*entrySet\s*\(/g)) if (vt[m[2]] === 'map:double') vt[m[1]] = 'ent:double';
  for (const m of maskC(code).matchAll(/\bfor\s*\(\s*(?:double|Double)\s+(\w+)\s*:/g)) vt[m[1]] = 'double';
  for (const m of maskC(code).matchAll(/\b(double|float|int|long|short|byte|String|boolean|char)\s*(\[\s*\])?\s+(\w+)\s*\(/g))
    fr[m[3]] = (m[2] ? 'arr:' : '') + ({ double: 'double', float: 'double', String: 'string', boolean: 'bool', char: 'char' }[m[1]] || 'int');
  const oo = /\b__new_\w+\(/.test(js);
  const DBL = /^(sqrt|pow|random|sin|cos|tan|asin|acos|atan|atan2|exp|log|log10|cbrt|hypot|toRadians|toDegrees|floor|ceil|rint|signum)$/;
  const ty = n => {
    if (!n) return '';
    switch (n.type) {
      case 'Literal': return typeof n.value === 'number' ? (/[.eE]/.test(n.raw) && !/^0[xX]/.test(n.raw) ? 'double' : 'int') : typeof n.value === 'string' ? 'string' : typeof n.value === 'boolean' ? 'bool' : '';
      case 'TemplateLiteral': return 'string';
      case 'Identifier': return SW.id(n.name) || vt[n.name] || '';
      case 'MemberExpression':
        if (n.computed) { const t = ty(n.object); return t.startsWith('arr:') ? t.slice(4) : t === 'string' ? 'char' : ''; }
        if (n.property.name === 'length') return 'int';
        if (n.object.type === 'Identifier' && n.object.name === 'Math' && /^(PI|E)$/.test(n.property.name)) return 'double';
        return oo ? SW.mb(n) || vt[n.property.name] || '' : '';
      case 'CallExpression': {
        const c = n.callee;
        if (c.type === 'Identifier') return c.name === 'Number' ? 'double' : c.name === '__int' ? 'int' : c.name === '__fmt' ? 'string' : fr[c.name] || '';
        if (c.type !== 'MemberExpression' || c.computed) return '';
        const o = c.object.type === 'Identifier' ? c.object.name : '', m = c.property.name;
        if (o === 'Math') return DBL.test(m) ? 'double' : /^(abs|max|min)$/.test(m) ? (n.arguments.some(a => ty(a) === 'double') ? 'double' : 'int') : /^(round|trunc)$/.test(m) ? 'int' : '';
        if (o === 'Double' && /^(parseDouble|valueOf)$/.test(m)) return 'double';
        if (o === 'Integer' && /^(parseInt|valueOf)$/.test(m)) return 'int';
        if (o === 'String') return 'string';
        if (/^(get|getOrDefault|remove|set|put|getFirst|getLast)$/.test(m) && /^(list|map):double$/.test(ty(c.object))) return 'double';
        if (/^(?:getValue|setValue)$/.test(m) && ty(c.object) === 'ent:double') return 'double';
        if (m === 'nextDouble') return 'double';
        if (oo && fr[m]) return fr[m];
        if (/^(nextInt|nextLong|indexOf|lastIndexOf|compareTo|size|length)$/.test(m)) return 'int';
        if (/^(substring|toUpperCase|toLowerCase|trim|replace|next|nextLine|concat|repeat|toString)$/.test(m)) return 'string';
        return '';
      }
      case 'BinaryExpression': {
        if (/^(==|!=|===|!==|<|>|<=|>=|instanceof|in)$/.test(n.operator)) return 'bool';
        const a = ty(n.left), b = ty(n.right);
        if (n.operator === '+' && (a === 'string' || b === 'string')) return 'string';
        if (a === 'double' || b === 'double') return 'double';
        return a === 'int' || a === 'char' ? (b === 'int' || b === 'char' ? 'int' : '') : '';
      }
      case 'UnaryExpression': return /^[-+]$/.test(n.operator) ? ty(n.argument) : n.operator === '!' ? 'bool' : '';
      case 'UpdateExpression': return ty(n.argument);
      case 'AssignmentExpression': return ty(n.left);
      case 'ConditionalExpression': { const a = ty(n.consequent), b = ty(n.alternate); return a === 'double' || b === 'double' ? 'double' : a === b ? a : ''; }
      case 'SequenceExpression': return ty(n.expressions[n.expressions.length - 1]);
      case 'ParenthesizedExpression': return ty(n.expression);
    }
    return '';
  };
  const ins = [];
  const wrap = (e, f) => { ins.push([e.start, f + '(']); ins.push([e.end, ')']); };
  const walk = n => {
    if (!n || typeof n.type !== 'string') return;
    const out = SW.enter(n), LD = { 'list:double': '__jdA', 'map:double': '__jdM' };
    if (n.type === 'BinaryExpression' && n.operator === '+' && ty(n) === 'string') { for (const x of [n.left, n.right]) { const t = ty(x); if (t === 'double') wrap(x, '__jd'); else if (LD[t]) wrap(x, LD[t]); } }
    if (n.type === 'AssignmentExpression' && n.operator === '+=' && ty(n.left) === 'string' && ty(n.right) === 'double') wrap(n.right, '__jd');
    if (n.type === 'NewExpression' && n.callee.name === 'String' && n.arguments.length) { ins.push([n.arguments[0].start, '__jcs(']); ins.push([n.arguments[n.arguments.length - 1].end, ')']); }
    if (n.type === 'CallExpression') {
      const c = n.callee, nm = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed && c.object.type === 'Identifier' ? c.object.name + '.' + c.property.name : '';
      if (/^(__println|__print|String\.valueOf|Double\.toString)$/.test(nm) && n.arguments[0]) { const t = ty(n.arguments[0]); if (t === 'double') wrap(n.arguments[0], '__jd'); else if (LD[t] && nm !== 'Double.toString') wrap(n.arguments[0], LD[t]); }
      if (c.type === 'MemberExpression' && !c.computed && /^(?:print|println|append)$/.test(c.property.name) && n.arguments[0] && ty(n.arguments[0]) === 'double') wrap(n.arguments[0], '__jd');
      if (nm === 'Arrays.toString' && n.arguments[0] && ty(n.arguments[0]) === 'arr:double') wrap(n.arguments[0], '__jdA');
    }
    for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(walk); else if (c && typeof c.type === 'string') walk(c); }
    out();
  };
  walk(ast);
  // isto mjesto: zatvaranja prije otvaranja (stabilno sortiranje unatrag)
  ins.sort((a, b) => b[0] - a[0] || (a[1] === ')' ? 1 : 0) - (b[1] === ')' ? 1 : 0));
  let out = js;
  for (const [p, t] of ins) out = out.slice(0, p) + t + out.slice(p);
  return out;
}
function jstr(v) {
  if (v === null || v === undefined) return 'null';
  if (v instanceof Map) return '{' + [...v].map(([k, x]) => jstr(k) + '=' + jstr(x)).join(', ') + '}';
  if (typeof v === 'number' && v >= 9223372036854775807) return v === Infinity ? 'Infinity' : v === 9223372036854775807 ? '9223372036854775807' : String(v);
  if (Array.isArray(v)) return v instanceof ArrayList ? '[' + v.map(jstr).join(', ') + ']' : '[I@' + (Math.random() * 1e8 | 0).toString(16);
  return String(v);
}
// n-torka (C#: Item1, Item2 … i imena elemenata) i par (Java: getKey, getValue; C#: Key, Value)
class ZTuple {
  constructor(items, names) {
    Object.defineProperty(this, '__it', { value: items.slice() });
    Object.defineProperty(this, '__nm', { value: names || null });
    items.forEach((_, i) => {
      const acc = { get: () => this.__it[i], set: v => { this.__it[i] = v; }, enumerable: false };
      Object.defineProperty(this, 'Item' + (i + 1), acc);
      Object.defineProperty(this, i, acc); // pseudokod: p[0], p[1]
      if (names && names[i] && names[i] !== 'Item' + (i + 1)) Object.defineProperty(this, names[i], acc);
    });
  }
  toString() { return '(' + this.__it.map(x => typeof x === 'boolean' ? (x ? 'True' : 'False') : x === null || x === undefined ? '' : String(x)).join(', ') + ')'; }
  Equals(o) { return o instanceof ZTuple && o.__it.length === this.__it.length && o.__it.every((x, i) => x === this.__it[i]); }
  equals(o) { return this.Equals(o); }
}
class Pair {
  constructor(k, v) { this.k = k; this.v = v; }
  getKey() { return this.k; } getValue() { return this.v; } setValue(v) { const o = this.v; this.v = v; return o; }
  get Key() { return this.k; } get Value() { return this.v; }
  toString() { return String(this.k) + '=' + String(this.v); }
  equals(o) { return o instanceof Pair && o.k === this.k && o.v === this.v; }
}
const APU = Array.prototype.push, zfind = (a, f) => { const i = a.findIndex(x => f(x)); return i >= 0 ? a[i] : typeof a[0] === 'number' ? 0 : null; };
class ArrayList extends Array {
  // new ArrayList<>(kolekcija) kopira; new ArrayList<>(n) je samo kapacitet (prazna lista)
  constructor(...a) { super(); if (a.length === 1 && a[0] && typeof a[0] !== 'number' && typeof a[0][Symbol.iterator] === 'function') APU.call(this, ...a[0]); else if (a.length > 1) APU.call(this, ...a); }
  add(i, x) { if (arguments.length === 2) this.splice(i, 0, x); else APU.call(this, i); return true; }
  get(i) { if (i < 0 || i >= this.length) throw new Error('IndexOutOfBoundsException: Index ' + i + ' out of bounds for length ' + this.length); return this[i]; }
  set(i, x) { const o = this[i]; this[i] = x; return o; }
  size() { return this.length; }
  isEmpty() { return this.length === 0; }
  contains(x) { return this.includes(x) || this.some(y => jeq(x, y)); }
  iterator() { return ziter(this, i => { this.splice(i, 1); }); }
  __rmo(x) { const i = this.findIndex(y => jeq(x, y)); if (i >= 0) this.splice(i, 1); return i >= 0; }
  remove(i) { if (typeof i !== 'number') return this.__rmo(i); if (typeof i === 'number' && (i < 0 || i >= this.length)) throw new Error('IndexOutOfBoundsException: Index ' + i + ' out of bounds for length ' + this.length); return this.splice(i, 1)[0]; }
  clear() { this.length = 0; }
  addAll(i, c) { if (arguments.length === 2) this.splice(i, 0, ...c); else APU.call(this, ...i); return true; }
  equals(o) { return Array.isArray(o) && o.length === this.length && this.every((x, i) => jeq(x, o[i])); }
  indexOf(x, k) { return super.indexOf(x, k) >= 0 || !(x && typeof x === 'object') ? super.indexOf(x, k) : this.findIndex(y => jeq(x, y)); }
  removeAll(c) { const n = this.length, k = this.filter(x => ![...c].some(y => jeq(x, y))); this.length = 0; APU.call(this, ...k); return this.length !== n; }
  removeIf(f) { const n = this.length, k = this.filter(x => !f(x)); this.length = 0; APU.call(this, ...k); return this.length !== n; }
  replaceAll(f) { for (let i = 0; i < this.length; i++) this[i] = f(this[i]); }
  stream() { return jstream(this); }
  getFirst() { return this.get(0); }
  getLast() { return this.get(this.length - 1); }
  removeFirst() { return this.shift(); }
  removeLast() { return this.pop(); }
  // pogled na dio liste: clear, sort i reverse mijenjaju izvornu listu
  subList(a, b) {
    if (a < 0 || b > this.length || a > b) throw new Error('IndexOutOfBoundsException: subList(' + a + ', ' + b + ') out of bounds for length ' + this.length);
    const L = this, r = new ArrayList(); r.push(...Array.prototype.slice.call(L, a, b));
    const back = f => function (...z) { f.apply(r, z); for (let i = 0; i < r.length; i++) L[a + i] = r[i]; return r; };
    const own = { clear: () => { L.splice(a, b - a); r.length = 0; }, sort: back(Array.prototype.sort), reverse: back(Array.prototype.reverse), fill: back(Array.prototype.fill), set: (i, x) => { L[a + i] = x; const o = r[i]; r[i] = x; return o; } };
    for (const k in own) Object.defineProperty(r, k, { value: own[k] });
    return r;
  }
  toString() { return jstr(this); }
  // C# List<T>
  Add(x) { APU.call(this, x); }
  get Count() { return this.length; }
  Insert(i, x) { this.splice(i, 0, x); }
  RemoveAt(i) { this.splice(i, 1); }
  Remove(x) { const i = this.indexOf(x); if (i >= 0) this.splice(i, 1); return i >= 0; }
  Clear() { this.length = 0; }
  // Sort(), Sort(usporedba), Sort(od, koliko, usporedba)
  Sort(a, n, c) { if (typeof a === 'number') jsort(this, a, a + n, c && (c.Compare || c)); else jsort(this, a); }
  Reverse(a, n) { if (a === undefined) this.reverse(); else this.splice(a, n, ...Array.prototype.slice.call(this, a, a + n).reverse()); }
  AddRange(c) { APU.call(this, ...c); }
  InsertRange(i, c) { this.splice(i, 0, ...c); }
  RemoveRange(i, n) { if (i < 0 || n < 0 || i + n > this.length) throw new Error('System.ArgumentException: RemoveRange(' + i + ', ' + n + ') uz ' + this.length + ' elemenata'); this.splice(i, n); }
  RemoveAll(f) { const n = this.length; this.removeIf(f); return n - this.length; }
  GetRange(i, n) { return new ArrayList(Array.prototype.slice.call(this, i, i + n)); }
  Find(f) { return zfind(this, f); } FindLast(f) { return zfind([...this].reverse(), f); } FindIndex(f) { return this.findIndex(x => f(x)); } FindLastIndex(f) { return this.findLastIndex(x => f(x)); } FindAll(f) { return ArrayList.from(this.filter(x => f(x))); } Exists(f) { return this.some(x => f(x)); } TrueForAll(f) { return this.every(x => f(x)); } ForEach(f) { this.forEach(x => f(x)); } LastIndexOf(x) { return this.lastIndexOf(x); } BinarySearch(x) { return JRT.Arrays.binarySearch(this, x); }
  Max() { return Math.max(...this); }
  Min() { return Math.min(...this); }
}
const jeq = (a, b) => a === b || !!(a && b && typeof a === 'object' && (Array.isArray(a) ? Array.isArray(b) && a.length === b.length && Array.prototype.every.call(a, (x, i) => jeq(x, b[i])) : a.constructor === b.constructor && (a.constructor.__zbV ? Object.keys(a).every(k => jeq(a[k], b[k])) : typeof a.equals === 'function' && a.equals(b))));
// C# LINQ nad poljima i listama (Count(uvjet) → __count)
for (const [k, f] of Object.entries({
  Sum(g) { return this.reduce((a, b) => a + (g ? g(b) : b), 0); }, __count(g) { return g ? this.filter(x => g(x)).length : this.length; },
  All(g) { return this.every(x => g(x)); }, Any(g) { return g ? this.some(x => g(x)) : this.length > 0; },
  Where(g) { return ArrayList.from(this.filter(x => g(x))); }, Select(g) { return ArrayList.from([...this].map(x => g(x))); },
  ToList() { return new ArrayList([...this]); }, ToArray() { return [...this]; }, Average(g) { return this.reduce((a, b) => a + (g ? g(b) : b), 0) / this.length; },
  OrderBy(g) { const r = new ArrayList([...this]); jsort(r, (a, b) => cmp(g(a), g(b))); return r; }, OrderByDescending(g) { const r = new ArrayList([...this]); jsort(r, (a, b) => cmp(g(b), g(a))); return r; },
  First() { return this[0]; }, Last() { return this[this.length - 1]; }, Take(n) { return new ArrayList([...this].slice(0, n)); }, Skip(n) { return new ArrayList([...this].slice(n)); },
  Distinct() { return new ArrayList([...new Set(this)]); }, FirstOrDefault(f) { return zfind([...this], f || (() => true)); }, Concat(b) { return new ArrayList([...this, ...b]); }, Union(b) { return new ArrayList([...new Set([...this, ...b])]); }, Except(b) { const S = new Set(b); return new ArrayList([...new Set(this)].filter(x => !S.has(x))); }, Intersect(b) { const S = new Set(b); return new ArrayList([...new Set(this)].filter(x => S.has(x))); },
  Aggregate(...z) { return z.length > 1 ? this.reduce((s, x) => z[1](s, x), z[0]) : [...this].reduce((s, x) => z[0](s, x)); }, contains(x) { return this.some(y => jeq(x, y)); }, SequenceEqual(b) { return jeq([...this], [...b]); }
})) Object.defineProperty(Array.prototype, k, { value: f, writable: true, configurable: true, enumerable: false });
class HashMap extends Map {
  put(k, v) { const o = super.get(k); this.set(k, v); return o === undefined ? null : o; }
  get(k) { const v = super.get(k); return v === undefined ? null : v; }
  getOrDefault(k, d) { return this.has(k) ? super.get(k) : d; }
  containsKey(k) { return this.has(k); }
  containsValue(v) { return [...super.values()].includes(v); }
  remove(k) { const v = this.get(k); this.delete(k); return v; }
  keySet() { return [...this.keys()]; }
  values() { return [...super.values()]; }
  entrySet() { return [...this].map(([k, v]) => ({ getKey: () => k, getValue: () => v })); }
  size() { return super.size; }
  isEmpty() { return super.size === 0; }
  toString() { return jstr(this); }
}
class HashSet extends Set {
  add(x) { const n = !this.has(x); super.add(x); return n; }
  contains(x) { return this.has(x); }
  remove(x) { return this.delete(x); }
  size() { return super.size; }
  isEmpty() { return super.size === 0; }
  toString() { return '[' + [...this].map(jstr).join(', ') + ']'; }
}
const cmp = (a, b) => {
  // par / n-torka: član po član (C# ValueTuple, C++ pair)
  if (a instanceof ZTuple && b instanceof ZTuple) { for (let i = 0; i < Math.min(a.__it.length, b.__it.length); i++) { const c = cmp(a.__it[i], b.__it[i]); if (c) return c; } return a.__it.length - b.__it.length; }
  if (a && b && typeof a === 'object' && !(a instanceof ZEnum) && typeof a.compareTo === 'function') return a.compareTo(b);
  return a < b ? -1 : a > b ? 1 : 0;
};
// TreeMap i TreeSet: redoslijed po ključu
const usp = c => (c && typeof c === 'object' && typeof c.compare === 'function' ? c.compare.bind(c) : typeof c === 'function' ? c : null), poredaj = (X, c) => { const f = c || cmp; return [...X].sort(f); };
class MapEntry { constructor(m, k) { this.m = m; this.k = k; } getKey() { return this.k; } getValue() { return Map.prototype.get.call(this.m, this.k); } setValue(v) { const o = this.getValue(); this.m.set(this.k, v); return o; } get Key() { return this.k; } get Value() { return this.getValue(); } toString() { return jstr(this.k) + '=' + jstr(this.getValue()); } *[Symbol.iterator]() { yield this.k; yield this.getValue(); } }
Object.assign(HashMap.prototype, {
  entrySet() { return [...this.keys()].map(k => new MapEntry(this, k)); },
  putAll(o) { for (const [k, v] of o) this.set(k, v); }, putIfAbsent(k, v) { if (this.has(k)) return this.get(k); this.set(k, v); return null; },
  computeIfAbsent(k, f) { if (!this.has(k)) this.set(k, f(k)); return this.get(k); }, computeIfPresent(k, f) { if (!this.has(k)) return null; const v = f(k, this.get(k)); if (v === null) this.delete(k); else this.set(k, v); return v; },
  compute(k, f) { const v = f(k, this.get(k)); this.set(k, v); return v; }, merge(k, v, f) { const w = this.has(k) ? f(this.get(k), v) : v; this.set(k, w); return w; }, replace(k, v) { return this.has(k) ? this.put(k, v) : null; }, equals(o) { return o instanceof Map && o.size === undefined ? false : jstr(this) === jstr(o); }
});
Object.assign(HashSet.prototype, { addAll(o) { let r = false; for (const x of o) if (this.add(x)) r = true; return r; }, removeAll(o) { for (const x of [...o]) this.delete(x); return true; }, retainAll(o) { for (const x of [...this]) if (!(o.contains ? o.contains(x) : [...o].includes(x))) this.delete(x); return true; }, containsAll(o) { return [...o].every(x => this.has(x)); }, stream() { return jstream([...this]); }, equals(o) { return [...this].every(x => o.contains(x)); } });
const RED = { // redoslijed ključeva
  upis(X, k) { const f = X.__c || cmp, L = X.__k; let a = 0, b = L.length; while (a < b) { const h = (a + b) >> 1; if (f(L[h], k) < 0) a = h + 1; else b = h; } return [a, a < L.length && f(L[a], k) === 0]; },
  prazno(w) { throw new Error('NoSuchElementException: ' + w + ' je prazan'); }
};
// red, stog, dek i prioritetni red (Java i C#)
const ziter = (X, del) => { let L = [...X], i = 0, k = 0; return { hasNext: () => i < L.length, next: () => { if (i >= L.length) throw new ZExc('NoSuchElementException'); k++; return L[i++]; }, remove: () => { del(--k, L[i - 1]); }, __it: true }; };
HashSet.prototype.iterator = function () { return ziter(this, (i, x) => this.delete(x)); };
class ZDeq extends ArrayList {
  __p() { if (!this.length) throw new ZExc(this.__e || 'NoSuchElementException'); }
  offer(x) { APU.call(this, x); return true; } offerLast(x) { APU.call(this, x); return true; } offerFirst(x) { this.unshift(x); return true; } addLast(x) { APU.call(this, x); } addFirst(x) { this.unshift(x); }
  poll() { return this.length ? this.shift() : null; } pollFirst() { return this.poll(); } pollLast() { return this.length ? super.pop() : null; } peek() { return this.length ? this[0] : null; } peekFirst() { return this.peek(); } peekLast() { return this.length ? this[this.length - 1] : null; }
  element() { this.__p(); return this[0]; } getFirst() { this.__p(); return this[0]; } getLast() { this.__p(); return this[this.length - 1]; } removeFirst() { this.__p(); return this.shift(); } removeLast() { this.__p(); return super.pop(); }
  push(x) { this.unshift(x); } pop() { return this.removeFirst(); } remove(x) { return arguments.length ? super.remove(x) : this.removeFirst(); } descendingIterator() { return ziter([...this].reverse(), i => { this.splice(this.length - 1 - i, 1); }); }
}
class ZArrDeq extends ZDeq { remove(x) { return arguments.length ? this.__rmo(x) : this.removeFirst(); } }
class ZStack extends ArrayList {
  push(x) { APU.call(this, x); return x; } pop() { if (!this.length) throw new ZExc('EmptyStackException'); return super.pop(); } peek() { if (!this.length) throw new ZExc('EmptyStackException'); return this[this.length - 1]; } empty() { return !this.length; } search(x) { const i = this.lastIndexOf(x); return i < 0 ? -1 : this.length - i; }
}
// binarna gomila s istim redoslijedom elemenata kao u Javi
class ZPQ extends ZDeq {
  constructor(a, b) { super(); const c = usp(b) || usp(a); Object.defineProperty(this, '__c', { value: c || a && a.__c || cmp, writable: true }); if (a && !c && typeof a[Symbol.iterator] === 'function') { for (const x of a) APU.call(this, x); for (let i = (this.length >> 1) - 1; i >= 0; i--) this.__dn(i, this[i]); } }
  __up(k, x) { while (k > 0) { const p = (k - 1) >> 1; if (this.__c(x, this[p]) >= 0) break; this[k] = this[p]; k = p; } this[k] = x; }
  __dn(k, x) { const n = this.length; while (k < n >> 1) { let c = 2 * k + 1; if (c + 1 < n && this.__c(this[c], this[c + 1]) > 0) c++; if (this.__c(x, this[c]) <= 0) break; this[k] = this[c]; k = c; } this[k] = x; }
  add(x) { APU.call(this, x); this.__up(this.length - 1, x); return true; } offer(x) { return this.add(x); } addAll(c) { for (const x of [...c]) this.add(x); return true; }
  poll() { if (!this.length) return null; const r = this[0], x = Array.prototype.pop.call(this); if (this.length) this.__dn(0, x); return r; }
  remove(x) { if (!arguments.length) { this.__p(); return this.poll(); } const i = this.findIndex(y => jeq(x, y)); if (i < 0) return false; const z = Array.prototype.pop.call(this); if (i < this.length) { this.__dn(i, z); if (this[i] === z) this.__up(i, z); } return true; }
}
// C#: Queue, Stack, LinkedList i PriorityQueue<T, P>
const csEmpty = w => { throw new ZExc('InvalidOperationException', w + ' empty.'); };
class CQueue extends ArrayList { Enqueue(x) { APU.call(this, x); } Dequeue() { if (!this.length) csEmpty('Queue'); return this.shift(); } Peek() { if (!this.length) csEmpty('Queue'); return this[0]; } }
class CStack extends ArrayList { Push(x) { APU.call(this, x); } Pop() { if (!this.length) csEmpty('Stack'); return super.pop(); } Peek() { if (!this.length) csEmpty('Stack'); return this[this.length - 1]; } *[Symbol.iterator]() { for (let i = this.length - 1; i >= 0; i--) yield this[i]; } }
class CLinked extends ArrayList {
  AddLast(x) { APU.call(this, x); } AddFirst(x) { this.unshift(x); } RemoveFirst() { if (!this.length) csEmpty('The LinkedList is'); this.shift(); } RemoveLast() { if (!this.length) csEmpty('The LinkedList is'); super.pop(); }
  __nd(i) { const L = this; return i < 0 || i >= L.length ? null : { get Value() { return L[i]; }, set Value(v) { L[i] = v; }, get Next() { return L.__nd(i + 1); }, get Previous() { return L.__nd(i - 1); } }; }
  get First() { return this.__nd(0); } get Last() { return this.__nd(this.length - 1); }
}
class CPQ extends ArrayList {
  constructor(a) { super(); Object.defineProperty(this, '__c', { value: usp(a) || cmp }); Object.defineProperty(this, '__r', { value: [] }); }
  Enqueue(x, p) { let k = this.length; APU.call(this, x); this.__r.push(p); while (k > 0) { const q = (k - 1) >> 2; if (this.__c(p, this.__r[q]) >= 0) break; this[k] = this[q]; this.__r[k] = this.__r[q]; k = q; } this[k] = x; this.__r[k] = p; }
  Dequeue() { if (!this.length) csEmpty('Queue'); const r = this[0], x = super.pop(), p = this.__r.pop(), n = this.length; let k = 0; if (n) { for (let i; (i = 4 * k + 1) < n; k = i) { for (let j = i + 1, e = Math.min(i + 4, n); j < e; j++) if (this.__c(this.__r[j], this.__r[i]) < 0) i = j; if (this.__c(p, this.__r[i]) <= 0) break; this[k] = this[i]; this.__r[k] = this.__r[i]; } this[k] = x; this.__r[k] = p; } return r; }
  Peek() { if (!this.length) csEmpty('Queue'); return this[0]; } Clear() { this.length = 0; this.__r.length = 0; }
}
class TreeMap extends HashMap {
  constructor(a) { super(); this.__c = usp(a); if (a && a instanceof Map) { this.__c = a.__c || null; for (const [k, v] of a) this.set(k, v); } }
  __n(k) { if (k === null || k === undefined) throw new Error('NullPointerException'); const [i, h] = RED.upis(this, k); return h ? this.__k[i] : k; }
  set(k, v) { if (!this.__k) this.__k = []; const [i, h] = RED.upis(this, k); if (!h) this.__k.splice(i, 0, k); else k = this.__k[i]; return super.set(k, v); }
  get(k) { return this.__k ? super.get(this.__n(k)) : null; } has(k) { return !!this.__k && super.has(this.__n(k)); } delete(k) { if (!this.__k) return false; const [i, h] = RED.upis(this, k); if (!h) return false; k = this.__k[i]; this.__k.splice(i, 1); return super.delete(k); }
  clear() { this.__k = []; super.clear(); } keys() { return (this.__k || []).slice()[Symbol.iterator](); } values() { return (this.__k || []).map(k => Map.prototype.get.call(this, k)); } *entries() { for (const k of (this.__k || []).slice()) yield [k, Map.prototype.get.call(this, k)]; } [Symbol.iterator]() { return this.entries(); } forEach(f) { for (const [k, v] of [...this]) f(k, v); }
  firstKey() { return this.__k && this.__k.length ? this.__k[0] : RED.prazno('TreeMap'); } lastKey() { return this.__k && this.__k.length ? this.__k[this.__k.length - 1] : RED.prazno('TreeMap'); } firstEntry() { return this.__k && this.__k.length ? new MapEntry(this, this.__k[0]) : null; } lastEntry() { return this.__k && this.__k.length ? new MapEntry(this, this.lastKey()) : null; }
  floorKey(k) { const [i, h] = RED.upis(this, k); return h ? this.__k[i] : i ? this.__k[i - 1] : null; } ceilingKey(k) { const [i] = RED.upis(this, k); return i < this.__k.length ? this.__k[i] : null; } lowerKey(k) { const [i] = RED.upis(this, k); return i ? this.__k[i - 1] : null; } higherKey(k) { const [i, h] = RED.upis(this, k), j = h ? i + 1 : i; return j < this.__k.length ? this.__k[j] : null; }
  descendingMap() { const r = new TreeMap((a, b) => -(this.__c || cmp)(a, b)); for (const [k, v] of this) r.set(k, v); return r; } descendingKeySet() { return [...this.__k].reverse(); }
}
class TreeSet extends HashSet {
  constructor(a) { super(); this.__c = usp(a); if (a && !this.__c && typeof a[Symbol.iterator] === 'function') { this.__c = a.__c || null; for (const x of a) this.add(x); } }
  add(x) { if (!this.__k) this.__k = []; const [i, h] = RED.upis(this, x); if (h) return false; this.__k.splice(i, 0, x); super.add(x); return true; }
  has(x) { return !!this.__k && RED.upis(this, x)[1]; } delete(x) { if (!this.__k) return false; const [i, h] = RED.upis(this, x); if (!h) return false; super.delete(this.__k[i]); this.__k.splice(i, 1); return true; }
  clear() { this.__k = []; super.clear(); } values() { return (this.__k || []).slice()[Symbol.iterator](); } keys() { return this.values(); } [Symbol.iterator]() { return this.values(); } forEach(f) { [...this].forEach(x => f(x)); }
  first() { return this.__k && this.__k.length ? this.__k[0] : RED.prazno('TreeSet'); } last() { return this.__k && this.__k.length ? this.__k[this.__k.length - 1] : RED.prazno('TreeSet'); }
  pollFirst() { if (!this.size()) return null; const x = this.__k[0]; this.delete(x); return x; } pollLast() { if (!this.size()) return null; const x = this.last(); this.delete(x); return x; }
  floor(k) { return TreeMap.prototype.floorKey.call(this, k); } ceiling(k) { return TreeMap.prototype.ceilingKey.call(this, k); } lower(k) { return TreeMap.prototype.lowerKey.call(this, k); } higher(k) { return TreeMap.prototype.higherKey.call(this, k); } headSet(k, q) { return this.__rg(x => { const c = (this.__c || cmp)(x, k); return c < 0 || q && !c; }); } tailSet(k, q = true) { return this.__rg(x => { const c = (this.__c || cmp)(x, k); return c > 0 || q && !c; }); } subSet(a, b) { const f = this.__c || cmp; return this.__rg(x => f(x, a) >= 0 && f(x, b) < 0); } __rg(f) { const r = new TreeSet(this.__c || undefined); for (const x of this) if (f(x)) r.add(x); return r; }
  descendingSet() { return [...this.__k].reverse(); }
}
// Java: Set.of(…), Map.of(…), Map.Entry.comparingByValue()
for (const [K, k, f] of [[Set, 'of', (...a) => new HashSet(a)], [Map, 'of', (...a) => { const m = new HashMap(); for (let i = 0; i + 1 < a.length; i += 2) m.put(a[i], a[i + 1]); return m; }], [Map, 'Entry', { comparingByKey: c => (a, b) => (c || cmp)(a.getKey(), b.getKey()), comparingByValue: c => (a, b) => (c || cmp)(a.getValue(), b.getValue()) }]]) Object.defineProperty(K, k, { value: f, configurable: true, writable: true });
// C#: rječnik s indeksom d[k]; ključ u JavaScriptu stiže kao tekst, pa ga vraća u tip K
const CSD = { default: (t) => (/^(?:int|long|short|byte|double|float|decimal|uint|ulong)$/.test(t) ? 0 : t === 'bool' ? false : t === 'char' ? '\0' : null) };
for (const [K, S] of [[HashMap, 0], [HashSet, 1]]) { const P = K.prototype, D = (n, f) => Object.defineProperty(P, n, { value: f, writable: true, configurable: true, enumerable: false });
  D('Add', S ? function (x) { return this.add(x); } : function (k, v) { if (this.has(k)) throw new Error('ArgumentException: An item with the same key has already been added. Key: ' + k); this.set(k, v); });
  D('Remove', function (k) { return this.delete(k); }); D('Clear', function () { this.clear(); }); D('Contains', function (x) { return this.has(x); }); D('contains', function (x) { return this.has(x); });
  D('ToList', function () { return new ArrayList(...(S ? [[...this]] : [this.entrySet()])); }); D('Any', function (f) { return f ? this.ToList().some(x => f(x)) : this.Count > 0; }); for (const n of ['OrderBy', 'OrderByDescending', 'Where', 'Select', 'First', 'Last', 'Sum', 'Take', 'Skip', '__count', 'All', 'Max', 'Average', 'ToArray', 'Reverse']) D(n, function (...a) { const L = this.ToList(); return n === '__count' && !a.length ? L.length : n === 'Reverse' ? ArrayList.from([...L].reverse()) : L[n](...a); });
  if (!S) { D('ContainsKey', function (k) { return this.has(k); }); D('ContainsValue', function (v) { return [...this.values()].includes(v); }); D('TryAdd', function (k, v) { if (this.has(k)) return false; this.set(k, v); return true; }); D('GetValueOrDefault', function (k, d) { return this.has(k) ? this.get(k) : d === undefined ? CSD.default(this.__v) : d; }); D('__tg', function (k) { return this.has(k) ? this.get(k) : CSD.default(this.__v); });
    Object.defineProperty(P, 'Keys', { get() { return new ArrayList([...this.keys()]); }, configurable: true }); Object.defineProperty(P, 'Values', { get() { return new ArrayList([...this.values()]); }, configurable: true }); }
  else { Object.defineProperty(P, 'Min', { get() { const L = [...this]; return L.length ? L.reduce((a, b) => ((this.__c || cmp)(b, a) < 0 ? b : a)) : 0; }, configurable: true }); D('UnionWith', function (o) { for (const x of o) this.add(x); }); D('IntersectWith', function (o) { this.retainAll(o); }); D('ExceptWith', function (o) { for (const x of [...o]) this.delete(x); });
    Object.defineProperty(P, 'Max', { get() { const L = [...this]; return L.length ? L.reduce((a, b) => ((this.__c || cmp)(b, a) > 0 ? b : a)) : 0; }, configurable: true }); }
  Object.defineProperty(P, 'Count', { get() { return S ? [...this].length : [...this.keys()].length; }, configurable: true }); Object.defineProperty(P, 'Comparer', { get() { return this.__c || cmp; }, configurable: true }); }
const csKey = (t, k) => (/^(?:int|long|short|byte|uint|ulong|double|float|decimal)$/.test(t) ? Number(k) : t === 'bool' ? k === 'true' : t === 'char' && /^\d\d+$/.test(k) ? String.fromCharCode(+k) : k);
const __cord = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const __csc = (n, kt, vt, A, I) => {
  const S = /Set$/.test(n), so = /^Sorted/.test(n), src = A.find(x => x && typeof x !== 'function' && typeof x[Symbol.iterator] === 'function'), c = A.find(x => typeof x === 'function') || (so && src && src.__c) || null, X = new (S ? (so ? TreeSet : HashSet) : so ? TreeMap : HashMap)(...(so && c ? [c] : [])); X.__v = vt; X.__t = n + '`' + (S ? 1 : 2) + '[' + ']';
  if (src) for (const e of src) if (S) X.add(e); else { const [k, v] = e; X.set(k, v); } for (const e of I) if (S) X.add(e); else { if (X.has(e[0])) throw new Error('ArgumentException: An item with the same key has already been added. Key: ' + e[0]); X.set(e[0], e[1]); } if (S) return X;
  return new Proxy(X, {
    get(o, p) { if (p === Symbol.iterator) return () => o.entrySet()[Symbol.iterator](); if (typeof p === 'symbol' || p in o) { const v = Reflect.get(o, p, o); return typeof v === 'function' ? v.bind(o) : v; } if (/^(?:__|nextInt$)/.test(p)) return undefined; const k = csKey(kt, p); if (!o.has(k)) throw new Error('KeyNotFoundException: The given key \'' + p + '\' was not present in the dictionary.'); return o.get(k); },
    set(o, p, v) { if (typeof p === 'symbol' || /^__/.test(p)) o[p] = v; else o.set(csKey(kt, p), v); return true; }
  });
};
// sort(a), sort(a, usporedba), sort(a, od, do), sort(a, od, do, usporedba)
const jsort = (a, x, y, c) => {
  if (typeof x === 'function' || (x && typeof x === 'object')) { c = x; x = undefined; }
  if (c && typeof c === 'object' && (c.compare || c.Compare)) c = (c.compare || c.Compare).bind(c);
  const f = c || (typeof a[0] === 'number' ? (p, q) => p - q : cmp);
  if (x === undefined) { a.sort(f); return; }
  const part = a.slice(x, y).sort(f); part.forEach((v, k) => { a[x + k] = v; });
};
// tok (Arrays.stream): boxed().sorted(usporedba).mapToInt(…).toArray()
// Comparator.comparing(f).reversed().thenComparing(g)
const zcmp = f => Object.assign(f, { reversed: () => zcmp((a, b) => f(b, a)), thenComparing: g => { const h = g.length === 2 ? g : (a, b) => cmp(g(a), g(b)); return zcmp((a, b) => f(a, b) || h(a, b)); }, thenComparingInt: g => zcmp((a, b) => f(a, b) || cmp(g(a), g(b))) });
const zcby = (g, c) => zcmp((a, b) => (c || cmp)(g(a), g(b)));
const jstream = a => {
  a = [...a];
  const st = {
    sum: () => a.reduce((s, x) => s + x, 0),
    max: () => ({ getAsInt: () => Math.max(...a), getAsDouble: () => Math.max(...a), getAsLong: () => Math.max(...a) }),
    min: () => ({ getAsInt: () => Math.min(...a), getAsDouble: () => Math.min(...a), getAsLong: () => Math.min(...a) }),
    filter: f => jstream(a.filter(x => f(x))), count: () => a.length, distinct: () => jstream([...new Set(a)]),
    allMatch: f => a.every(x => f(x)), anyMatch: f => a.some(x => f(x)), noneMatch: f => !a.some(x => f(x)),
    average: () => ({ getAsDouble: () => a.reduce((s, x) => s + x, 0) / a.length }), forEach: f => a.forEach(x => f(x)),
    reduce: (z, f) => a.reduce((s, x) => f(s, x), z), mapToLong: f => jstream(a.map(x => f(x))), toList: () => new ArrayList(a), collect: () => new ArrayList(a),
    boxed: () => st, sorted: c => { jsort(a, c); return st; },
    mapToInt: f => jstream(a.map(f)), mapToDouble: f => jstream(a.map(f)), mapToObj: f => jstream(a.map(f)), map: f => jstream(a.map(f)),
    toArray: () => [...a]
  };
  return st;
};
Number.prototype.compareTo = function (o) { return cmp(+this, +o); };
const JRT = {
  // Math u Javi i C#-u: i funkcije kojih u JavaScriptu nema
  Math: Object.assign(Object.create(Math), { toRadians: x => x / 180 * Math.PI, toDegrees: x => x * 180 / Math.PI, signum: x => Math.sign(x), log: (x, b) => (b === undefined ? Math.log(x) : Math.log(x) / Math.log(b)) }),
  ArrayList, List: ArrayList, Collectors: { toList: () => null }, HashMap, HashSet, LinkedList: ZDeq, Queue: ZDeq, Deque: ZDeq, ArrayDeque: ZArrDeq, Stack: ZStack, PriorityQueue: ZPQ, Vector: ZStack, TreeMap, TreeSet, LinkedHashMap: HashMap, LinkedHashSet: HashSet, SortedDictionary: TreeMap, SortedSet: TreeSet, __csc, __cord, Pair, ZTuple,
  __tup: (...a) => new ZTuple(a), __tcp: v => tcp(v), __tcmp: (a, b) => tcmp(a, b), __tupn: (n, ...a) => new ZTuple(a, n), __tn: (t, n) => new ZTuple(t instanceof ZTuple ? t.__it : [t], n),
  __int: v => Math.trunc(typeof v === 'string' && v.length === 1 ? v.charCodeAt(0) : v), __ord: v => (typeof v === 'string' ? v.charCodeAt(0) : v),
  __arr: (def, ...d) => { const mk = k => Array.from({ length: d[k] }, () => (k + 1 < d.length ? mk(k + 1) : def)); return mk(0); },
  __println: (v = '') => out(jstr(jcs(v)) + '\n'),
  __jcs: jcs, __jd: jd, __jdA: a => (Array.isArray(a) ? a.map(x => (typeof x === 'number' ? jd(x) : x)) : a), __jdM: m => (m instanceof Map ? new Map([...m].map(([k, x]) => [k, typeof x === 'number' ? jd(x) : x])) : m),
  __print: v => out(jstr(v)),
  __printf: (f, ...a) => out(fmt(f, ...a)),
  __fmt: fmt,
  Integer: { toHexString: n => (n < 0 ? n + 2 ** 32 : n).toString(16), toOctalString: n => (n < 0 ? n + 2 ** 32 : n).toString(8), parseInt: (s, b) => { if (b && b !== 10) { const n = parseInt(s, b); if (isNaN(n)) throw new Error('NumberFormatException: For input string: "' + s + '"'); return n; } const n = parseInt(s, 10); if (!/^[-+]?\d+$/.test(String(s))) throw new Error('NumberFormatException: For input string: "' + s + '"'); return n; }, MAX_VALUE: 2147483647, MIN_VALUE: -2147483648, compare: cmp, toString: (n, r) => n.toString(r), valueOf: Number, toBinaryString: n => (n >>> 0).toString(2), max: (a, b) => Math.max(a, b), min: (a, b) => Math.min(a, b), sum: (a, b) => a + b, signum: n => Math.sign(n), bitCount: n => { let k = 0; for (n >>>= 0; n; n >>>= 1) k += n & 1; return k; } },
  Double: { parseDouble: s => { const n = Number(String(s).trim() || 'x'); if (isNaN(n)) throw new Error('NumberFormatException: For input string: "' + s + '"'); return n; }, MAX_VALUE: Number.MAX_VALUE, valueOf: Number, compare: cmp },
  Boolean: Object.assign(x => Boolean(x), { compare: (a, b) => cmp(+a, +b), parseBoolean: x => String(x).toLowerCase() === 'true' }),
  Comparator: { reverseOrder: () => zcmp((x, y) => cmp(y, x)), naturalOrder: () => zcmp((x, y) => cmp(x, y)), comparing: zcby, comparingInt: zcby, comparingDouble: zcby, comparingLong: zcby },
  sizeof: t => ({ byte: 1, char: 2, bool: 1, short: 2, 'unsigned short': 2, int: 4, 'unsigned int': 4, float: 4, decimal: 16 })[t] || 8,
  Short: { parseShort: s => parseInt(s, 10), MAX_VALUE: 32767, MIN_VALUE: -32768, compare: cmp },
  Long: { parseLong: s => parseInt(s, 10), MAX_VALUE: 9223372036854775807, compare: cmp },
  Character: {
    isDigit: c => /^\d$/.test(c), isLetter: c => /^\p{L}$/u.test(c), isLetterOrDigit: c => /^[\p{L}\d]$/u.test(c),
    isUpperCase: c => c !== c.toLowerCase(), isLowerCase: c => c !== c.toUpperCase(), isWhitespace: c => /^\s$/.test(c),
    toUpperCase: c => c.toUpperCase(), toLowerCase: c => c.toLowerCase(), getNumericValue: c => parseInt(c, 36), compare: cmp
  },
  Arrays: {
    sort: jsort,
    copyOf: (a, n) => { const z = typeof a[0] === 'number' ? 0 : typeof a[0] === 'boolean' ? false : null; return Array.from({ length: n }, (_, i) => (i < a.length ? a[i] : z)); },
    copyOfRange: (a, x, y) => a.slice(x, y),
    toString: a => '[' + a.map(jstr).join(', ') + ']',
    // par (n-torka) je vrijednost: svaki element dobiva svoju kopiju
    setAll: (a, f) => { a.forEach((_, i) => { a[i] = f(i); }); },
    fill: (a, v) => (v instanceof ZTuple ? a.forEach((_, i) => { a[i] = new ZTuple(v.__it.slice(), v.__nm); }) : a.fill(v), undefined),
    asList: (...a) => ArrayList.from(a.length === 1 && Array.isArray(a[0]) ? a[0] : a),
    stream: (a, x, y) => jstream(x === undefined ? a : a.slice(x, y)),
    binarySearch: (a, x, y, z) => { let l = 0, h = a.length - 1; if (z !== undefined) { l = x; h = y - 1; x = z; } while (l <= h) { const s = (l + h) >> 1, c = cmp(a[s], x); if (!c) return s; if (c < 0) l = s + 1; else h = s - 1; } return -l - 1; },
    equals: (a, b) => jeq(a, b), deepEquals: (a, b) => jeq(a, b), deepToString: a => { const f = x => (Array.isArray(x) ? '[' + Array.from(x, f).join(', ') + ']' : jstr(x)); return f(a); }
  },
  Collections: {
    nCopies: (n, x) => new ArrayList(Array.from({ length: n }, () => x)), singleton: x => new ArrayList([x]), emptyList: () => new ArrayList(),
    frequency: (a, x) => [...a].filter(y => jeq(x, y)).length, swap: (a, i, j) => { const t = a[i]; a[i] = a[j]; a[j] = t; },
    sort: (a, c) => jsort(a, c), reverseOrder: () => (x, y) => cmp(y, x), reverse: a => a.reverse(), max: a => a.reduce((m, x) => (cmp(x, m) > 0 ? x : m)), min: a => a.reduce((m, x) => (cmp(x, m) < 0 ? x : m)), shuffle: a => a.sort(() => Math.random() - 0.5) },
  Random: class { nextInt(a, b) { return b === undefined ? Math.floor(Math.random() * a) : a + Math.floor(Math.random() * (b - a)); } nextDouble() { return Math.random(); } Next(a = 2147483647, b) { return this.nextInt(a, b); } NextDouble() { return Math.random(); } nextBoolean() { return Math.random() < 0.5; } },
  System: { arraycopy: (src, sp, dst, dp, n) => { const t = src.slice(sp, sp + n); t.forEach((v, i) => { dst[dp + i] = v; }); }, exit: c => { throw { __exit: c }; }, currentTimeMillis: () => Date.now(), nanoTime: () => Math.round(performance.now() * 1e6) }
};
// F: datoteka (ZRd) ili tekst ({}) umjesto polja Ulaz
function scanner(input, F) {
  let s = typeof input === 'function' ? '' : input.replace(/\r/g, '');
  const mv = q => { if (!F) inPos = q; else if (F.f) FS.at(F.f, q); }, up = () => { if (F) { if (F.f) { if (F.cl) throw new ZExc('IllegalStateException', 'Scanner closed'); s = input(); p = F.f.pos; } } }, need = () => { if (!F && self.__zbNeed) throw self.__zbNeed; }, pk = () => { const t = peek(); if (t === null) need(); return t; };
  let p = 0;
  const ws = () => { while (p < s.length && /\s/.test(s[p])) p++; };
  const tok = () => { up(); ws(); if (p >= s.length) need(); if (p >= s.length) throw F ? new ZExc('NoSuchElementException') : new Error('NoSuchElementException: nema više ulaza (dodaj podatke u polje Ulaz)'); const a = p; while (p < s.length && !/\s/.test(s[p])) p++; mv(p); return s.slice(a, p); };
  const peek = () => { up(); const q = p; try { return tok(); } catch { return null; } finally { p = q; mv(q); } };
  const SC_ = {
    next: tok,
    nextInt: () => { const t = tok(); if (!/^[-+]?\d+$/.test(t)) throw new Error('InputMismatchException: "' + t + '" nije cijeli broj'); return parseInt(t, 10); },
    nextLong: () => parseInt(tok(), 10), nextShort: () => parseInt(tok(), 10),
    __fsc: !!F, __ch: k => { up(); if (p >= s.length) { need(); return -1; } const c = s.charCodeAt(p); if (!k) { p++; mv(p); } return c; },
    nextDouble: () => { const t = tok().replace(',', '.'); const n = parseFloat(t); if (isNaN(n)) throw new Error('InputMismatchException: "' + t + '"'); return n; },
    nextBoolean: () => tok().toLowerCase() === 'true',
    // sc.skip("\\R?"): preskače jedan prijelaz u novi red (ostatak retka nakon nextInt)
    skip: pat => { up(); const src = String(pat && pat.source !== undefined ? pat.source : pat); if (/^\\R\??$|^\[\\r\\n\]/.test(src)) { if (s[p] === '\r') p++; if (s[p] === '\n') p++; } else { const m = new RegExp('^(?:' + src + ')').exec(s.slice(p)); if (m) p += m[0].length; } mv(p); return SC_; },
    nextLine: () => { up(); if (p >= s.length) need(); if (p >= s.length) throw new Error('NoSuchElementException: No line found'); const i = s.indexOf('\n', p); const r = s.slice(p, i < 0 ? s.length : i); p = i < 0 ? s.length : i + 1; mv(p); return r; },
    hasNext: () => pk() !== null,
    hasNextInt: () => /^[-+]?\d+$/.test(pk() || ''), hasNextLong: () => /^[-+]?\d+$/.test(pk() || ''), hasNextDouble: () => /^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][-+]?\d+)?$/.test(pk() || ''), hasNextBoolean: () => /^(?:true|false)$/i.test(pk() || ''),
    hasNextLine: () => { up(); if (p >= s.length) need(); return p < s.length; },
    // sc.findWithinHorizon("(?s).", 0): sljedeći dio teksta koji odgovara uzorku; useDelimiter("\\A") + next(): ostatak
    findWithinHorizon: pat => { up(); let src = String(pat && pat.source !== undefined ? pat.source : pat), fl = ''; src = src.replace(/^\(\?s\)/, () => { fl = 's'; return ''; }); const m = new RegExp(src, fl).exec(s.slice(p)); if (!m) return null; p += m.index + m[0].length; mv(p); return m[0]; },
    close() { if (F) F.cl = true; }
  };
  return SC_;
}
Object.assign(String.prototype, {
  equals(o) { return this.valueOf() === String(o); },
  equalsIgnoreCase(o) { return this.toLowerCase() === String(o).toLowerCase(); },
  contains(o) { return this.includes(o); },
  isEmpty() { return this.length === 0; },
  compareTo(o) { o = String(o); const n = Math.min(this.length, o.length); if (XL === 'java') { for (let i = 0; i < n; i++) if (this[i] !== o[i]) return this.charCodeAt(i) - o.charCodeAt(i); return this.length - o.length; } return this < o ? -1 : this > o ? 1 : 0; },
  toCharArray() { return this.split(''); }, Reverse() { return [...this].reverse(); }, All(g) { return [...this].every(x => g(x)); }, Any(g) { return g ? [...this].some(x => g(x)) : this.length > 0; }
});
// char[] u tekst: new String(z), String.valueOf(z), println(z)
function jcs(v, o, n) { if (!Array.isArray(v) || v instanceof ArrayList || !v.length || !v.every(x => typeof x === 'string' && x.length <= 1)) return v; return (o === undefined ? v : v.slice(o, o + n)).join(''); }
String.valueOf = v => jstr(jcs(v));
String.join = (d, ...a) => (a.length === 1 && typeof a[0] !== 'string' ? [...a[0]] : a).join(d);
String.Concat = (...a) => (a.length === 1 && typeof a[0] !== 'string' && a[0] && a[0][Symbol.iterator] ? [...a[0]] : a).map(x => (x === null || x === undefined ? '' : String(x))).join('');

/* ---------- C# runtime (on top of the Java one) ---------- */
const csstr = v => v === true ? 'True' : v === false ? 'False' : v === null || v === undefined ? '' : Array.isArray(v) ? 'System.Int32[]' : String(v);
function csfx(v, f) {
  const m = /^([A-Za-z])(\d*)$/.exec(f || '');
  if (m) {
    const k = m[1].toUpperCase(), n = m[2] === '' ? null : +m[2];
    if (k === 'F') return Number(v).toFixed(n === null ? 2 : n);
    if (k === 'N') return Number(v).toLocaleString('en-US', { minimumFractionDigits: n === null ? 2 : n, maximumFractionDigits: n === null ? 2 : n });
    if (k === 'D') { const t = String(Math.abs(Math.trunc(v))).padStart(n || 0, '0'); return v < 0 ? '-' + t : t; }
    if (k === 'E') return Number(v).toExponential(n === null ? 6 : n).replace(/e([+-])(\d)$/, 'E$100$2').replace(/e([+-])(\d\d)$/, 'E$10$2');
    if (k === 'P') return (Number(v) * 100).toFixed(n === null ? 2 : n) + ' %';
    if (k === 'C') return Number(v).toFixed(n === null ? 2 : n) + ' €';
    if (k === 'X') return (v < 0 ? Math.trunc(v) + 2 ** 32 : Math.trunc(v)).toString(16)[m[1] === 'X' ? 'toUpperCase' : 'toLowerCase']().padStart(n || 0, '0');
  }
  if (m && /[gG]/.test(m[1]) && m[2]) return self.ZObl.fmt1({ fl: '', p: m[2], c: m[1] }, v);
  // "+0;-0": oblik za pozitivne i negativne; "0.00e+00": znanstveni zapis
  const sc = String(f || '').split(';'); if (sc.length > 1 && sc.length < 4) { const z = Number(v), g = z < 0 ? sc[1] : z === 0 && sc[2] ? sc[2] : sc[0], q = /^([^0#]*)(.*?)$/.exec(g); return q[1] + csfx(Math.abs(z), q[2]); }
  { const q = /^([^0#]*)0(?:\.(0+))?([eE])\+0+$/.exec(f || ''); if (q) return q[1] + self.ZObl.fmt1({ fl: '', p: String((q[2] || '').length), c: q[3] }, v); }
  const c = /^0*(?:\.(0+|#+))?$/.exec(f || '');
  if (c && f) { const dec = c[1] ? c[1].length : 0, int = (f.split('.')[0].match(/0/g) || []).length; let t = c[1] && c[1][0] === '#' ? String(+Number(v).toFixed(dec)) : Number(v).toFixed(dec); const [a, b] = t.replace('-', '').split('.'); t = a.padStart(int, '0') + (b ? '.' + b : ''); return (v < 0 ? '-' : '') + t; }
  return csstr(v);
}
function csformat(f, ...a) {
  return String(f).replace(/\{\{|\}\}|\{(\d+)(?:,(-?\d+))?(?::([^}]*))?\}/g, (m, i, w, x) => {
    if (m === '{{') return '{'; if (m === '}}') return '}';
    let t = x ? csfx(a[+i], x) : csstr(a[+i]);
    if (w) t = +w < 0 ? t.padEnd(-w) : t.padStart(+w);
    return t;
  });
}
function csEnv(input) {
  const lines = input.replace(/\r/g, '').split('\n'), n = input.replace(/\r/g, '').length;
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  let li = 0, at = 0;
  const show = a => (a.length > 1 && typeof a[0] === 'string' ? csformat(...a) : a.length ? csstr(a[0]) : '');
  const bad = s => { throw new Error('System.FormatException: The input string \'' + s + '\' was not in a correct format.'); };
  return {
    ...JRT, ...CFILES,
    List: ArrayList, Queue: CQueue, Stack: CStack, LinkedList: CLinked, PriorityQueue: CPQ,
    Enumerable: { Repeat: (x, n) => new ArrayList(Array.from({ length: n }, () => x)), Range: (a, n) => new ArrayList(Array.from({ length: n }, (_, i) => a + i)) },
    __cv: csCopy,
    __stArr: (C, n) => Array.from({ length: Math.max(0, n) }, () => new C()),
    __strc: a => (Array.isArray(a) ? a.map(csstr).join('') : csstr(a)),
    __rep: (c, n) => { if (n < 0) throw new Error('ArgumentOutOfRangeException: broj ponavljanja ne smije biti negativan'); return csstr(c).repeat(n); },
    __wl: (...a) => out(show(a) + '\n'),
    __w: (...a) => out(show(a)),
    __rl: () => { if (li >= lines.length && self.__zbNeed) throw self.__zbNeed; if (li >= lines.length) return null; const l = lines[li++]; at = Math.min(n, at + l.length + 1); inPos = at; return l; },
    __pi: (s, b) => { if (s === null || s === undefined) throw new Error('System.ArgumentNullException: nema više ulaza (dodaj podatke u polje Ulaz)'); const t = String(s).trim(); if (b === 16 || b === 8 || b === 2) { const u = b === 16 ? t.replace(/^0[xX]/, '') : t; if (!new RegExp(b === 16 ? '^[0-9a-fA-F]+$' : b === 8 ? '^[0-7]+$' : '^[01]+$').test(u)) bad(s); const q = parseInt(u, b); if (q > 0xFFFFFFFF) throw new Error('System.OverflowException: Value was either too large or too small for an Int32.'); return q | 0; } if (typeof s === 'number') return Math.round(s); if (!/^[-+]?\d+$/.test(t)) bad(s); return parseInt(t, 10); },
    __pd: s => { if (s === null || s === undefined) throw new Error('System.ArgumentNullException: nema više ulaza (dodaj podatke u polje Ulaz)'); if (typeof s === 'number') return s; const t = String(s).trim().replace(',', '.'); if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(t)) bad(s); return parseFloat(t); },
    __pb: s => String(s).trim().toLowerCase() === 'true',
    __bs: x => (x === true ? 'True' : x === false ? 'False' : x), __len: a => (Array.isArray(a) && Array.isArray(a[0]) ? a.reduce((s, x) => s + (Array.isArray(x) ? x.length : 0), 0) : a.length), __s: (v, b) => (b === 2 || b === 8 || b === 16 ? self.ZObl.fmt1({ fl: '', c: { 2: 'b', 8: 'o', 16: 'x' }[b] }, v) : csstr(v)), __padw: (s, w) => (w < 0 ? String(s).padEnd(-w) : String(s).padStart(w)), __fx: csfx, __csf: csformat,
    __join: (d, a, ...r) => (r.length ? [a, ...r] : [...a]).map(csstr).join(d),
    __empty: s => s === null || s === undefined || s === '',
    __cmp3: (a, b) => (a < b ? -1 : a > b ? 1 : 0),
    __arIndexOf: (a, x) => [...a].findIndex(y => jeq(x, y)), __arLastIndexOf: (a, x) => [...a].map(y => jeq(x, y)).lastIndexOf(true), __arClear: (a, i = 0, n = a.length) => a.fill(typeof a[0] === 'number' ? 0 : typeof a[0] === 'boolean' ? false : null, i, i + n), __arCopy: (a, i, b, j, n) => { if (b === undefined || !Array.isArray(b)) { n = b; b = i; i = j = 0; } a.slice(i, i + n).forEach((v, k) => { b[j + k] = v; }); },
    __arExists: (a, f) => a.some(x => f(x)), __arFind: zfind, __arFindLast: (a, f) => zfind([...a].reverse(), f), __arFindIndex: (a, f) => a.findIndex(x => f(x)), __arFindAll: (a, f) => a.filter(x => f(x)), __arTrueForAll: (a, f) => a.every(x => f(x)), __arForEach: (a, f) => a.forEach(x => f(x)), __arBinarySearch: (a, x) => JRT.Arrays.binarySearch(a, x),
    __rev: (a, i, n) => { if (i === undefined) a.reverse(); else a.splice(i, n, ...a.slice(i, i + n).reverse()); },
    // Math.Round: polovice na parni broj, ili od nule uz MidpointRounding.AwayFromZero
    __round: (x, d = 0, m) => {
      if (typeof d === 'string') { m = d; d = 0; }
      const k = 10 ** d, y = x * k, f = Math.floor(y), r = y - f;
      const tie = Math.abs(r - 0.5) < 1e-9;
      const n = !tie ? Math.round(y) : m === 'A' ? (y < 0 ? f : f + 1) : (f % 2 === 0 ? f : f + 1);
      return n / k;
    },
    __mkref: mkref, __mkrefa: mkrefa,
    MidpointRounding: { AwayFromZero: 'A', ToEven: 'E' },
    StringSplitOptions: { None: 0, RemoveEmptyEntries: 1 }
  };
}
String.prototype.__split = function (...seps) {
  let opt = 0;
  if (typeof seps[seps.length - 1] === 'number') opt = seps.pop();
  seps = seps.flat();
  let r = !seps.length ? this.split(/\s/) : seps.length === 1 ? this.split(seps[0]) : this.split(new RegExp(seps.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')));
  return opt ? r.filter(x => x !== '') : r;
};
Number.prototype.ToString = function (f) { return f ? csfx(this.valueOf(), f) : csstr(this.valueOf()); };
String.prototype.stripLeading = String.prototype.TrimStart = String.prototype.trimStart; String.prototype.stripTrailing = String.prototype.TrimEnd = String.prototype.trimEnd;
String.prototype.Remove = function (a, n) { if (a < 0 || a > this.length || n < 0 || a + (n || 0) > this.length) throw new Error('System.ArgumentOutOfRangeException: mjesto je izvan teksta'); return this.slice(0, a) + (n === undefined ? '' : this.slice(a + n)); };
String.prototype.Insert = function (a, t) { if (a < 0 || a > this.length) throw new Error('System.ArgumentOutOfRangeException: mjesto je izvan teksta'); return this.slice(0, a) + t + this.slice(a); };
String.prototype.LastIndexOf = function (t) { return this.lastIndexOf(t); };
String.prototype.PadLeft = function (n, c = ' ') { return this.padStart(n, c); };
String.prototype.PadRight = function (n, c = ' ') { return this.padEnd(n, c); };
String.prototype.ToString = function () { return this.valueOf(); };
Boolean.prototype.ToString = function () { return csstr(this.valueOf()); };

/* C#: ref i out parametri. U prevedenom JS-u parametar postaje referenca (x -> x.v),
   a argument f(ref a) -> f(__mkref(...)) koji čita i piše varijablu a (u tablici: x | 5 &a) */
function maskJs(src) { // nizovi znakova i tekst predložaka postaju razmaci, ${…} ostaje
  let r = '', i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"' || c === "'") { let j = i + 1; while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1; r += c + ' '.repeat(Math.max(0, Math.min(j, src.length) - i - 1)) + (j < src.length ? c : ''); i = j + 1; }
    else if (c === '`') {
      r += c; i++;
      while (i < src.length && src[i] !== '`') {
        if (src[i] === '$' && src[i + 1] === '{') { let d = 0, j = i; for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } r += src.slice(i, j + 1); i = j + 1; }
        else { r += src[i] === '\n' ? '\n' : ' '; i += 1; }
      }
      if (i < src.length) { r += '`'; i++; }
    } else if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') { r += ' '; i++; } }
    else { r += c; i++; }
  }
  return r;
}
function csRefs(cs, js) {
  const fr = {}, m0 = maskC(cs);
  for (const h of m0.matchAll(/\b(\w+)\s*\(([^()]*)\)\s*\{/g)) {
    const ps = h[2].split(',').map(x => x.trim()), idx = [];
    ps.forEach((p, i) => { const q = p.match(/^(?:ref|out)\s+[\w<>\[\],\s]+?\s(\w+)$/); if (q) idx.push([i, q[1]]); });
    if (idx.length) fr[h[1]] = idx;
  }
  if (!Object.keys(fr).length) return { js, refs: new Set() };
  let m = maskJs(js);
  // tijela funkcija s ref parametrima
  const bodies = [];
  // i metode klasa (jOop): f(…) {, f__o_int(…) {
  const defs = f => [...m.matchAll(new RegExp('(?:\\bfunction\\s+|(?<![\\w.]))' + f + '(?:__[oh]_\\w+)?\\s*\\([^)]*\\)\\s*\\{', 'g'))].filter(x => !/\.\.\.__z/.test(x[0]));
  for (const f in fr) for (const h of defs(f)) bodies.push([h.index + h[0].length, closeOf(m, h.index + h[0].length - 1), fr[f].map(x => x[1])]);
  const refIn = pos => { const b = bodies.find(([a, z]) => pos >= a && pos < z); return b ? b[2] : []; };
  const eds = [];
  // pozivi: argumenti na mjestu ref parametra
  for (const f in fr) for (const c of m.matchAll(new RegExp((/\b__new_\w+\(/.test(js) ? '(?<!\\w)' : '(?<![\\w.])') + f + '(?:__h_\\w+)?\\s*\\(', 'g'))) {
    if (/function\s+$/.test(m.slice(Math.max(0, c.index - 12), c.index))) continue;
    const st = c.index + c[0].length;
    let d = 0, k = st, args = [], a0 = st;
    for (; k < m.length; k++) { const ch = m[k]; if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) { if (d === 0) break; d--; } else if (ch === ',' && d === 0) { args.push([a0, k]); a0 = k + 1; } }
    args.push([a0, k]); if (/^\)\s*\{/.test(m.slice(k, k + 20))) continue;
    for (const [i] of fr[f]) {
      if (!args[i]) continue;
      const [x, y] = args[i], t = js.slice(x, y).trim(), sp = js.slice(x, y).match(/^\s*/)[0];
      let e;
      if (/^\w+$/.test(t)) e = refIn(x).includes(t) ? '\u0001' + t : '__mkref(() => ' + t + ', __v => ' + t + ' = __v, "' + t + '")';
      else if (/\.\s*\w+$/.test(t)) e = '__mkref(() => ' + t + ', __v => ' + t + ' = __v, "' + t.replace(/"/g, "'") + '")';
      else { const q = t.match(/^(\w+)\s*\[(.+)\]$/); e = q ? '__mkrefa(' + q[1] + ', ' + q[2] + ', "' + q[1] + '", false)' : t; }
      eds.push([x, y, sp + e]);
    }
  }
  js = edit(js, eds);
  m = maskJs(js);
  // u tijelu: x -> x.v
  const eds2 = [];
  for (const f in fr) for (const h of defs(f)) {
    const a = h.index + h[0].length, z = closeOf(m, a - 1);
    for (const [, n] of fr[f]) for (const x of m.slice(a, z).matchAll(new RegExp('(?<![\\w.\u0001])' + n + '\\b(?!\\s*(\\(|=>))', 'g'))) eds2.push([a + x.index, a + x.index + n.length, n + '.v']);
  }
  return { js: edit(js, eds2).replace(/\u0001/g, ''), refs: new Set(Object.values(fr).flat().map(x => x[1])) };
}

function csErr(x) {
  if (x instanceof SyntaxError) return 'Greška u sintaksi (pojednostavljeni C# način): ' + x.message;
  if (self.__zbxOwn(x)) return 'Unhandled exception. ' + self.__zbxs(x);
  if (x instanceof ZExc) return 'Unhandled exception. ' + x.toString() + x.h;
  const m = x && x.message ? x.message : String(x);
  return 'Unhandled exception. ' + (/^System\./.test(m) ? m : 'System.Exception: ' + m.replace(/^(\w+Exception): /, '$1: '));
}
// C# struct je vrijednost: dodjela, argument, povratna vrijednost i element polja dobivaju kopiju
// C#: logička vrijednost u spajanju teksta piše se True ili False ("" + a.Contains(3)); bool + … drukčije ne postoji
function csBool(js, code) {
  if (!/\+/.test(js)) return js;
  if (!self.acorn) importScripts('acorn.js');
  let ast; try { ast = acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch { return js; }
  const B = new Set([...maskC(code).matchAll(/\bbool\s+(\w+)/g)].map(m => m[1])), eds = [];
  const M = /^(?:contains|has|startsWith|endsWith|equals|isEmpty|ContainsKey|ContainsValue|Any|All|Exists|TrueForAll|Remove|Add|TryAdd|SequenceEqual|SetEquals|IsSubsetOf|IsSupersetOf|Overlaps)$/;
  const isB = n => { n = n.type === 'ParenthesizedExpression' ? n.expression : n; switch (n.type) { case 'Literal': return typeof n.value === 'boolean'; case 'LogicalExpression': return n.operator !== '??'; case 'UnaryExpression': return n.operator === '!'; case 'BinaryExpression': return /^(?:[=!]==?|[<>]=?|instanceof)$/.test(n.operator); case 'Identifier': return B.has(n.name); case 'MemberExpression': return !n.computed && B.has(n.property.name); case 'CallExpression': { const c = n.callee, k = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : ''; return B.has(k) || c.type === 'MemberExpression' && M.test(k) || /^__(?:arExists|arTrueForAll|empty|emptyw|bop)$/.test(k); } case 'ConditionalExpression': return isB(n.consequent) && isB(n.alternate); } return false; };
  (function go(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'BinaryExpression' && n.operator === '+') for (const x of [n.left, n.right]) if (isB(x)) eds.push([x.start, '__bs('], [x.end, ')']);
    if (n.type === 'AssignmentExpression' && n.operator === '+=' && isB(n.right)) eds.push([n.right.start, '__bs('], [n.right.end, ')']);
    for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(go); else if (c && typeof c.type === 'string') go(c); }
  })(ast);
  eds.sort((a, b) => b[0] - a[0] || (a[1] === ')' ? 1 : 0) - (b[1] === ')' ? 1 : 0));
  for (const [p, t] of eds) js = js.slice(0, p) + t + js.slice(p);
  return js;
}
function csVals(js, code) {
  const V = [...new Set([...maskC(code).matchAll(/\bstruct\s+(\w+)/g)].map(m => m[1]))];
  if (!V.length) return js;
  if (!self.acorn) importScripts('acorn.js');
  let ast; try { ast = acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch { return js; }
  const eds = [], w = n => { if (n && (n.type === 'Identifier' || n.type === 'MemberExpression') && n.name !== 'undefined') eds.push([n.start, '__cv('], [n.end, ')']); };
  (function go(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'AssignmentExpression' && n.operator === '=') w(n.right);
    else if (n.type === 'VariableDeclarator') w(n.init);
    else if (n.type === 'ReturnStatement') w(n.argument);
    else if (n.type === 'ArrayExpression') n.elements.forEach(w);
    else if (n.type === 'CallExpression' && !(n.callee.type === 'Identifier' && /^__/.test(n.callee.name))) n.arguments.forEach(w);
    for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(go); else if (c && typeof c.type === 'string') go(c); }
  })(ast);
  // na istom mjestu najprije zatvorena zagrada
  eds.sort((a, b) => b[0] - a[0] || (a[1] === ')' ? 1 : -1));
  for (const [p, t] of eds) js = js.slice(0, p) + t + js.slice(p);
  return js.replace(new RegExp('\\bclass (' + V.join('|') + ') \\{', 'g'), 'class $1 { static __zbV = 1;');
}
const csCopy = v => (v && typeof v === 'object' && v.constructor && v.constructor.__zbV ? Object.assign(Object.create(Object.getPrototypeOf(v)), Object.fromEntries(Object.entries(v).map(([k, x]) => [k, csCopy(x)]))) : v);
Object.assign(JRT, JFILES);
Object.assign(JRT.System, { out: { __out: true }, err: { __out: true }, lineSeparator: () => '\n' });
// klasa iz programa ima prednost pred ugrađenom istog imena
const envNames = (names, js) => { const own = new Set([...js.matchAll(/\bclass\s+(\w+)/g)].map(m => m[1])); return names.filter(n => !own.has(n)); };
// klase iz programa u Javi i C#-u (vidi jOop u lang.js)
const OID = new WeakMap(); OID.n = 0;
const ZNC = { __nc: true };
const ooScore = (v, t) => {
  const cn = x => { const r = x instanceof ZEnum ? [x.__t] : []; for (let p = Object.getPrototypeOf(x); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) r.push(p.constructor.name); return r; };
  t = t.replace(/^(?:ref|out) /, '').replace(/<.*$/, '').replace(/\.\.\.$/, '[]');
  if (v === null || v === undefined) return /^(int|long|short|byte|double|float|char|boolean)$/.test(t) ? -1 : 2;
  if (typeof v === 'number') return Number.isInteger(v) ? /^(int|Integer)$/.test(t) ? 9 : /^(long|short|byte|Long)$/.test(t) ? 8 : /^(double|float|Double)$/.test(t) ? 7 : t === 'Object' || t === 'object' ? 1 : /^[A-Z]$/.test(t) ? 1 : -1 : /^(double|Double)$/.test(t) ? 9 : t === 'float' ? 8 : t === 'Object' || /^[A-Z]$/.test(t) ? 1 : -1;
  if (typeof v === 'string') return t === 'String' ? (v.length === 1 ? 6 : 9) : /^(char|Character)$/.test(t) && v.length === 1 ? 7 : t === 'Object' || t === 'object' || /^[A-Z]$/.test(t) ? 1 : -1;
  if (typeof v === 'boolean') return /^bool/i.test(t) ? 9 : -1;
  if (isRef(v)) return 5;
  if (Array.isArray(v)) return /\[\]$/.test(t) || /List$/.test(t) ? 8 : t === 'Object' ? 1 : -1;
  const L = cn(v), i = L.indexOf(t); return i >= 0 ? 9 - i * 0.1 : /\[\]$|^(int|long|double|float|char|boolean|String)$/.test(t) ? -1 : typeof v === 'object' && /^[A-Z]\w+$/.test(t) && !L.length ? 0.5 : t === 'Object' || t === 'object' || /^[A-Z]$/.test(t) ? 0.4 : L.length && /^I[A-Z]|able$/.test(t) ? 0.3 : -1;
};
const ooPick = (a, L) => { let b = null, bs = -1; for (const [q, T, D] of L) { const vr = T.length && /\.\.\.$/.test(T[T.length - 1]); if (a.length > T.length && !vr || T.some((t, i) => i >= a.length && !D[i] && !(vr && i === T.length - 1))) continue; let s = 0.1; for (let i = 0; i < a.length && s >= 0; i++) { const x = ooScore(a[i], T[Math.min(i, T.length - 1)]); s = x < 0 ? -1 : s + x; } if (s > bs) { bs = s; b = q; } } return b; };
const ooF = (c, k) => { for (let p = c; p && p !== Function.prototype; p = Object.getPrototypeOf(p)) if (Object.prototype.hasOwnProperty.call(p, '__ops') && p.__ops[k]) return [p, p.__ops[k]]; return null; };
const isObj = v => v !== null && typeof v === 'object' && !isRef(v);
const OORT = {
  __mix: (C, L) => { for (const I of L) for (let p = I.prototype; p && p !== Object.prototype; p = Object.getPrototypeOf(p)) for (const k of Object.getOwnPropertyNames(p)) if (!(k in C.prototype) || C.prototype[k] === Object.prototype[k]) Object.defineProperty(C.prototype, k, { value: p[k], writable: true, configurable: true, enumerable: false }); C.__ifs = [...(C.__ifs || []), ...L]; return C; },
  __isI: (o, I) => { if (!o || typeof o !== 'object') return false; const up = K => K === I || Object.getPrototypeOf(K) !== Function.prototype && Object.getPrototypeOf(K) && up(Object.getPrototypeOf(K)) || (K.__ifs || []).some(up); return !!up(o.constructor); },
  __oid: (o, n) => n + '@' + (OID.get(o) || (OID.set(o, (0x1b6d3586 + OID.n++ * 0x2f0e14) .toString(16)), OID.get(o))),
  __NC: ZNC, __nop() {}, __pst: (o, f) => { f(); return o; },
  __abs: n => { throw new Error('klasa ' + n + ' je apstraktna: objekt te klase ne može se stvoriti'); },
  __as: (v, K) => (v instanceof K ? v : null),
  __ovl: (o, n, a, L, P) => { const q = ooPick(a, L); if (q === null) throw new Error('nema odgovarajuće inačice ' + n + '(' + a.map(x => (isObj(x) ? x.constructor.name : typeof x === 'number' ? (Number.isInteger(x) ? 'int' : 'double') : typeof x)).join(', ') + ')'); return (P ? P[q] : o[q]).apply(o, a); },
  __bop: (op, a, b) => {
    if (isObj(a) || isObj(b)) for (const x of [a, b]) if (isObj(x)) { const f = ooF(x.constructor, op), q = f && ooPick([a, b], f[1]); if (q) return f[0][q](a, b); }
    switch (op) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '%': return a % b; case '==': return a === b; case '!=': return a !== b; case '<': return a < b; case '>': return a > b; case '<=': return a <= b; case '>=': return a >= b; case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return a << b; case '>>': return a >> b; }
  },
  __uop: (op, a) => { if (isObj(a)) { const f = ooF(a.constructor, 'u' + op), q = f && ooPick([a], f[1]); if (q) return f[0][q](a); } return op === '-' ? -a : op === '+' ? +a : op === '!' ? !a : op === '~' ? ~a : op === '++' ? a + 1 : a - 1; },
  __gi: (o, i) => (o && o.__get ? o.__get(i) : o[i]), __si: (o, i, v) => (o && o.__set ? (o.__set(i, v), v) : (o[i] = v)),
  __enum: (n, L) => { const E = {}, A = L.map(([k, v]) => { const o = new ZEnum(n, k, v); E[k] = o; return o; }); const H = (k, v) => Object.defineProperty(E, k, { value: v, enumerable: false }); H('values', () => { const r = new ArrayList(); A.forEach(x => r.push(x)); return r; }); H('valueOf', s => { if (s === undefined) return E; const x = A.find(o => o.__n === s); if (!x) throw new Error('No enum constant ' + n + '.' + s); return x; }); H('__of', v => (v instanceof ZEnum ? v : A.find(o => o.__v === v) || new ZEnum(n, String(v), v))); H('__zbf', true); return E; }
};
class ZEnum { constructor(t, n, v) { Object.defineProperties(this, { __t: { value: t }, __n: { value: n }, __v: { value: v } }); } toString() { return this.__n; } toJSON() { return this.__n; } valueOf() { return this.__v; } [Symbol.toPrimitive](h) { return h === 'number' ? this.__v : this.__n; } name() { return this.__n; } ordinal() { return this.__v; } ToString() { return this.__n; } equals(o) { return this === o || o instanceof ZEnum && o.__v === this.__v; } compareTo(o) { return this.__v - o.__v; } }
Object.assign(JRT, OORT);
// statički atribut bez početne vrijednosti: Java i C# upisuju 0, false ili null
const statDef = (code, lang) => { const m = maskC(code), E = []; for (const x of m.matchAll(/(^|[;{}])(\s*(?:(?:public|private|protected|internal|volatile)\s+)*static\s+(?:(?:public|private|protected|internal|volatile)\s+)*(?!final\b|readonly\b|const\b|class\b|void\b)([\w.]+(?:\s*<[^;(){}=]*>)?)((?:\s*\[[\s,]*\])*)\s+)([\p{L}_][^;(){}=]*(?:=[^;{}]*)?);/gmu)) { const t = x[4] ? 'null' : /^(?:int|long|short|byte|float|double|decimal|uint|ulong)$/.test(x[3]) ? '0' : x[3] === 'char' ? "'\\0'" : /^bool(?:ean)?$/.test(x[3]) ? 'false' : 'null'; let p = x.index + x[1].length + x[2].length, d = 0, a = p; const e = p + x[5].length; for (let i = p; i <= e; i++) { const c = m[i]; if ('([{<'.includes(c)) d++; else if (')]}>'.includes(c)) d--; if (i === e || c === ',' && !d) { const q = m.slice(a, i); if (/^\s*[\p{L}_][\p{L}\p{N}_]*\s*$/u.test(q)) E.push([a + q.trimEnd().length, ' = ' + t]); a = i + 1; } } } for (const [i, t] of E.reverse()) code = code.slice(0, i) + t + code.slice(i); return code; };
const ixChk = js => { if (!IZJ) return js; if (!self.acorn) importScripts('acorn.js'); let ast; try { ast = acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch { return js; } const E = [], pure = n => n.type === 'Identifier' || n.type === 'ThisExpression' || n.type === 'MemberExpression' && !n.optional && pure(n.object) && (!n.computed || pure(n.property) || n.property.type === 'Literal');
  (function go(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(go); if (n.type === 'MemberExpression' && n.computed && !n.optional && pure(n.object) && !(n.object.type === 'Identifier' && /^__/.test(n.object.name)) && !(n.property.type === 'Literal' && typeof n.property.value === 'string')) { E.push([n.property.start, n.property.start, '__ix(' + js.slice(n.object.start, n.object.end) + ', '], [n.property.end, n.property.end, ')']); } for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') go(n[k]); })(ast);
  return E.length ? edit(js, E.map((e, i) => [...e, i]).sort((a, b) => a[0] - b[0] || a[3] - b[3])) : js; };
self.__ix = (a, i) => { if (Array.isArray(a) && typeof i === 'number' && (i < 0 || i >= a.length)) throw XL === 'cs' ? (a.constructor === Array ? new ZExc('IndexOutOfRangeException') : new ZExc('ArgumentOutOfRangeException', 'Index was out of range. Must be non-negative and less than the size of the collection.')) : new ZExc('ArrayIndexOutOfBoundsException', 'Index ' + i + ' out of bounds for length ' + a.length); return i; };
const jsOf = (code, lang) => ixChk(jsOf0(code, lang));
const jsOf0 = (code, lang) => { code = statDef(code, lang); self.__zbOO = lang; try { return lang === 'cs' ? jOps(ZTip.narrow(csBool(csVals(csRefs(code, jChars(cs2js(ZTip.narrowCast(code, 'cs')), code)).js, code), code), code, 'cs')) : ZTip.narrow(javaDoubles(jChars(java2js(ZTip.narrowCast(code, 'java')), code), code), code, 'java'); } finally { self.__zbOO = null; } };
function runCs(code, input) {
  const js = jsOf(code, 'cs'), R = csEnv(input), names = envNames(Object.keys(R), js);
  const hasMain = /function\s+main\s*\(/.test(js);
  try {
    new Function('__scanner', ...names, '"use strict";\n' + js + (hasMain ? '\nmain([]);' : ''))(scanner(input), ...names.map(n => R[n]));
  } catch (x) {
    if (x && x.__exit !== undefined) return;
    if (x && x.__need) throw x;
    throw new Error(csErr(x));
  }
}

// Java i C#: znak (char) je i broj: c - 'a', br[c - 'a'], c++, c += 2, (int) c, 'a' + 1
function jChars(js, code) {
  if (!/\bchar\b|\bCharacter\b|charAt|'/.test(code)) return js;
  if (!self.acorn) importScripts('acorn.js');
  let ast; try { ast = acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch { return js; }
  const vt = {}, mc = maskC(code), put = (n, t) => { vt[n] = vt[n] && vt[n] !== t ? '?' : t; };
  // tip svake varijable, polja i funkcije; ime s različitim tipovima u raznim funkcijama ostaje neodređeno
  for (const m of mc.matchAll(/\b(int|long|short|byte|double|float|decimal|char|boolean|bool|[Ss]tring|Integer|Long|Double|Character|var|(?:ArrayList|List)\s*<\s*(?:char|Character)\s*>|(?:ArrayList|List)\s*<\s*(?:String|string|int|Integer|double|Double)\s*>)\s*((?:\[[\s,]*\]\s*)*)\s([A-Za-z_]\w*)\s*(\()?(?=([^;(){}]*))/g)) {
    const t = /</.test(m[1]) ? (/[cC]har/.test(m[1]) ? 'char[]' : /[sS]tring/.test(m[1]) ? 'str[]' : 'num[]') : (/^char$|^Character$/.test(m[1]) ? 'char' : /^[Ss]tring$/.test(m[1]) ? 'str' : /^bool/.test(m[1]) ? 'bool' : m[1] === 'var' ? '?' : 'num') + (m[2].trim() ? '[]' : '');
    put(m[3], t);
    if (!m[4]) { let d = 0; for (const x of m[5].matchAll(/[\[{]|[\]}]|,\s*([A-Za-z_]\w*)\s*(?=[=,]|$)/g)) { if (/[\[{]/.test(x[0])) d++; else if (/[\]}]/.test(x[0])) d--; else if (!d) put(x[1], t); } }
  }
  const ty = n => {
    if (!n) return '';
    switch (n.type) {
      case 'Literal': return typeof n.value === 'string' ? (n.raw[0] === "'" && n.value.length === 1 ? 'char' : 'str') : typeof n.value === 'number' ? 'num' : '';
      case 'TemplateLiteral': return 'str';
      case 'Identifier': return vt[n.name] || '';
      case 'MemberExpression': { if (n.computed) { const o = ty(n.object); return o === 'str' ? 'char' : o === '?' ? '?' : o.endsWith('[]') ? o.slice(0, -2) : ''; } return /^(length|Count)$/.test(n.property.name) ? 'num' : vt[n.property.name] || ''; }
      case 'CallExpression': {
        const c = n.callee; if (c.type === 'Identifier') return /^(__int|__ord)$/.test(c.name) ? 'num' : vt[c.name] || '';
        if (c.type !== 'MemberExpression' || c.computed) return '';
        const m = c.property.name;
        if (m === 'charAt' || m === 'fromCharCode') return 'char';
        if (/^to(Upper|Lower)Case$/.test(m)) return c.object.type === 'Identifier' && c.object.name === 'Character' ? 'char' : 'str';
        if (/^(get|First|Last)$/.test(m)) { const o = ty(c.object); return o.endsWith('[]') ? o.slice(0, -2) : ''; }
        if (/^(size|trunc|indexOf|compareTo)$/.test(m)) return 'num';
        return '';
      }
      case 'BinaryExpression': { const a = ty(n.left), b = ty(n.right); if (n.operator === '+' && (a === 'str' || b === 'str')) return 'str'; return /^[-+*\/%]$/.test(n.operator) && /^(num|char)$/.test(a) && /^(num|char)$/.test(b) ? 'num' : ''; }
      case 'UnaryExpression': return /^[-+]$/.test(n.operator) ? ty(n.argument) : '';
      case 'ConditionalExpression': { const a = ty(n.consequent); return a === ty(n.alternate) ? a : ''; }
      case 'AssignmentExpression': return ty(n.left);
    }
    return '';
  };
  const src = (a, b) => js.slice(a, b);
  // novi tekst čvora, iznutra prema van
  const gen = n => {
    const kids = [];
    (function f(x) { for (const k in x) { const c = x[k]; if (Array.isArray(c)) c.forEach(z => z && typeof z.type === 'string' && kids.push(z)); else if (c && typeof c.type === 'string') kids.push(c); } })(n);
    kids.sort((a, b) => a.start - b.start);
    const W = new Map(), o = x => W.set(x, 1), ch = x => ty(x) === 'char', num = x => ty(x) === 'num', cq = x => /^(char|\?)$/.test(ty(x));
    if (n.type === 'BinaryExpression') {
      const a = n.left, b = n.right, p = n.operator;
      if (/^[-*\/%]$/.test(p)) { if (cq(a)) o(a); if (cq(b)) o(b); } else if (cq(a) && cq(b) && !(ch(a) && ch(b)) && /[<>=]/.test(p)) { o(a); o(b); } else if (p === '+' && (ch(a) && (num(b) || ch(b)) || ch(b) && num(a)) || /^([<>]=?|[!=]==?)$/.test(p) && (ch(a) && num(b) || ch(b) && num(a))) { if (ch(a)) o(a); if (ch(b)) o(b); }
    } else if (n.type === 'MemberExpression' && n.computed && ch(n.property)) o(n.property);
    else if (n.type === 'CallExpression' && (n.callee.type === 'Identifier' && n.callee.name === '__int' || n.callee.type === 'MemberExpression' && n.callee.property.name === 'fromCharCode')) { if (n.arguments[0] && ch(n.arguments[0])) o(n.arguments[0]); }
    else if (n.type === 'VariableDeclarator' && n.init && n.id.type === 'Identifier' && vt[n.id.name] === 'num' && cq(n.init)) o(n.init);
    else if (n.type === 'AssignmentExpression' && ty(n.left) === 'num' && cq(n.right)) o(n.right);
    else if (n.type === 'AssignmentExpression' && /^[-+]=$/.test(n.operator) && ch(n.left)) return '(' + gen(n.left) + ' = String.fromCharCode(__ord(' + gen(n.left) + ') ' + n.operator[0] + ' ' + (ch(n.right) ? '__ord(' + gen(n.right) + ')' : '(' + gen(n.right) + ')') + '))';
    else if (n.type === 'UpdateExpression' && ch(n.argument)) { const a = gen(n.argument), k = n.operator[0]; const u = '(' + a + ' = String.fromCharCode(__ord(' + a + ') ' + k + ' 1))'; return n.prefix || n.__st ? u : 'String.fromCharCode(__ord' + u + ' ' + (k === '+' ? '-' : '+') + ' 1)'; }
    else if (n.type === 'ExpressionStatement') n.expression.__st = 1; else if (n.type === 'ForStatement' && n.update) n.update.__st = 1;
    let r = '', p = n.start;
    for (const c of kids) { if (c.start < p) continue; r += src(p, c.start) + (W.has(c) ? '__ord(' + gen(c) + ')' : gen(c)); p = c.end; }
    return r + src(p, n.end);
  };
  return src(0, ast.start) + gen(ast) + js.slice(ast.end);
}
function javaEnv(code) {
  const js = jsOf(code, 'java');
  return { js: js + (/function\s+main\s*\(/.test(js) ? '\nmain([]);' : ''), names: envNames(Object.keys(JRT), js) };
}

function runJava(code, input) {
  const js = jsOf(code, 'java');
  const names = envNames(Object.keys(JRT), js);
  const hasMain = /function\s+main\s*\(/.test(js);
  try {
    new Function('__scanner', ...names, '"use strict";\n' + js + (hasMain ? '\nmain([]);' : ''))(scanner(input), ...names.map(n => JRT[n]));
  } catch (x) {
    if (x && x.__exit !== undefined) return;
    if (x && x.__need) throw x;
    if (x instanceof SyntaxError) throw new Error('Greška u sintaksi (pojednostavljeni Java način): ' + x.message);
    throw new Error('Exception in thread "main" ' + (self.__zbxOwn(x) ? self.__zbxs(x) : x instanceof ZExc ? x.toString() + x.h : x && x.message ? x.message : x));
  }
}


/* ---------- step-by-step tracing ---------- */
// parts of a for/while header on one line: [[from, to], ...] (0-based columns, untrimmed)
function headerParts(text) {
  // sva zaglavlja for/while u retku (i ugniježđena petlja u istom retku): dijelovi redom
  const re = /\b(for|while)\s*\(/g, parts = [], meta = []; let m, kw0 = null;
  while ((m = re.exec(text))) {
    const open = m.index + m[0].length - 1;
    let d = 0, q = null, semis = [], end = -1;
    for (let i = open; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'") q = c;
      else if (c === '(') d++;
      else if (c === ')') { if (!--d) { end = i; break; } }
      else if (c === ';' && d === 1) semis.push(i);
    }
    if (end < 0) break;
    const cut = [open, ...semis, end], n = cut.length - 1;
    for (let k = 0; k < n; k++) { parts.push([cut[k] + 1, cut[k + 1]]); meta.push({ kw: m[1], n, k }); }
    if (!kw0) kw0 = m[1];
    re.lastIndex = end;
  }
  return parts.length ? parts : null;
}
// deklaracije unutar funkcija: V: ime → [{ e: kraj deklaratora, a, b: blok }], L: počeci naredbi
function cppDecls(code, src) {
  const msk = s => s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|^[ \t]*#[^\n]*/gm, w => w.replace(/[^\n]/g, ' ')), m = msk(code), V = new Map(), L = [], ST = [], N = new Set();
  for (const s of [m, msk(src || '')]) for (const x of s.matchAll(/\b(?:struct|class|enum)\s+(\w+)/g)) N.add(x[1]); for (const x of msk(src || '').matchAll(/\}\s*(\w+)\s*;/g)) N.add(x[1]); for (const k of ['return', 'break', 'continue', 'else', 'do', 'goto', 'throw', 'delete', 'case', 'default', 'using']) N.delete(k);
  const ty = new RegExp('\\s*(?:(?:const|unsigned|signed|struct)\\s+)*(?:int|double|float|char|bool|string|long(?:\\s+long)?(?:\\s+int)?|short(?:\\s+int)?|unsigned|auto|__zbauto|pair|tuple|__zbv\\d+c?' + [...N].map(n => '|' + n).join('') + ')\\b(?:\\s*<[^;(){}]*>)?(?=[\\s*&])\\s*(?=[*&\\s]*[A-Za-z_]\\w*\\s*(?:[=;,([{]))', 'y');
  const add = (n, e, bl) => { if (!V.has(n)) V.set(n, []); const x = { e, a: bl.a, b: 0, bl }; V.get(n).push(x); }, B = [];
  let st = 0, par = 0;
  const decl = i => {
    const bl = ST[ST.length - 1]; if (!bl || !bl.fn) return; ty.lastIndex = i; const h = ty.exec(m); if (!h) return;
    let k = ty.lastIndex, d = 0, a = k; const P = [];
    for (; k < m.length; k++) { const c = m[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (--d < 0) return; } else if (!d && (c === ',' || c === ';')) { P.push([a, k]); a = k + 1; if (c === ';') break; } }
    if (k >= m.length) return; L.push(i + h[0].search(/\S/));
    for (const [x, y] of P) { const n = /^[\s*&]*([A-Za-z_]\w*)/.exec(m.slice(x, y)); if (n) add(n[1], y, bl); }
  };
  for (let i = 0; i < m.length; i++) {
    const c = m[i];
    if (c === '(') par++; else if (c === ')') par--;
    else if (c === '{') {
      const h = m.slice(st, i), up = ST[ST.length - 1], bl = { a: i, b: m.length, fn: !!(up && up.fn) || /\)\s*(?:const\s*)?$/.test(h) && !(up && up.fn) }; ST.push(bl); B.push(bl);
      if (bl.fn && !(up && up.fn)) { const q = /\(([^{}]*)\)\s*(?:const\s*)?$/.exec(h); if (q) for (const p of q[1].split(',')) { const n = /([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*)*$/.exec(p); if (n) add(n[1], i, bl); } }
      st = i + 1; if (!par) decl(st);
    } else if (c === '}') { const bl = ST.pop(); if (bl) bl.b = i; st = i + 1; if (!par) decl(st); }
    else if (c === ';' && !par) { st = i + 1; decl(st); }
  }
  for (const X of V.values()) for (const x of X) x.b = x.bl.b;
  return { V, L };
}
// pretvoreni konstruktor „… K__konstruktor(…) { _this->a = a; _this->b = b;”: [redni broj, tekst] naredbe u stupcu
function ilStmt(t, col) {
  const m = /^(.*?__konstruktor(?:_\d+)?\([^{}]*\)\s*\{)\s*\S/.exec(t); if (!m || col < m[1].length || /;.*__konstruktor/.test(m[1])) return null;
  // dodjele elementima istog polja (ocjene{5, 4, 3}) jedna su naredba
  let d = 0, q = null, k = -1, a = m[1].length, g = null, t0 = '';
  for (let i = a; i < t.length; i++) {
    const c = t[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
    if (d || c !== ';' && c !== '}') continue;
    const s = t.slice(a, i + (c === '}')).trim(), n = (/^(?:for\b.*?[&\s(])?&?\(?\*?_this(?:->|\)\.)([\p{L}_][\p{L}\p{N}_]*)\[/u.exec(s) || /__konstruktor(?:_\d+)?\(&\(?\*?_this(?:->|\)\.)([\p{L}_][\p{L}\p{N}_]*)\[/u.exec(s) || [])[1] || null;
    if (!n || n !== g) { k++; t0 = s; } g = n;
    if (col <= i) return [k, t0, !!n]; a = i + 1;
  }
  return null;
}
const MAXSTEPS = 5000;
/* ---------- promjena varijable u tablici tijekom izvođenja korak po korak ----------
   izmjena {k, n, f, v}: u koraku k varijabla n (funkcija f, '' = glavni program) dobiva vrijednost v,
   pretvorenu u tip varijable */
let EDITS = [], editErr = null;
const editsAt = k => EDITS.filter(e => e.k === k && !e.done);
const editFail = (e, msg) => { e.done = true; if (!editErr) editErr = { n: e.n, f: e.f, k: e.k, msg }; };
// članovi strukture; jedan član (n: 5) ostaje cijel
const splitMem = s => { const L = splitList(s); return L.length > 1 && /^"?[\p{L}\p{N}_]+"?:$/u.test(L[0]) ? [L.join(' ')] : L; };
function splitList(s) {
  s = s.trim().replace(/^[\[{(]\s*/, '').replace(/\s*[\]})]$/, '');
  if (!s) return [];
  const res = []; let cur = '', q = null, d = 0;
  for (const c of s) {
    if (q) { cur += c; if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    // ugniježđena polja: [[1, 2], [3, 4]]
    if ('[{('.includes(c)) d++; else if (']})'.includes(c)) d--;
    if (d === 0 && (c === ',' || c === ';')) { res.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  res.push(cur.trim());
  // bez zareza: razmaci odvajaju elemente (1 2 3)
  return res.length === 1 && !/["']/.test(res[0]) && /\s/.test(res[0]) ? res[0].split(/\s+/) : res;
}
function inferTy(v) {
  if (typeof v === 'boolean') return 'bool';
  if (typeof v === 'number') return Number.isNaN(v) ? '' : 'num';
  if (typeof v === 'string') return 'string';
  if (Array.isArray(v)) return 'arr:' + (v.length ? inferTy(v.find(x => x !== UNSET && x !== undefined)) : '');
  return '';
}
// tekst iz tablice u vrijednost tipa varijable (implicitna pretvorba)
function convVal(raw, ty, cur) {
  const s = String(raw).trim(), unq = s.replace(/^(["'])([\s\S]*)\1$/, '$2');
  // par / n-torka (C#, Java): elementi po redu, ? ostaje kakav je bio; isti objekt
  if (typeof ZTuple !== 'undefined' && cur instanceof ZTuple) {
    splitList(s).forEach((p, i) => { if (i < cur.__it.length && p.trim() !== '?') cur.__it[i] = convVal(p, '', cur.__it[i]); });
    return cur;
  }
  if (typeof Pair !== 'undefined' && cur instanceof Pair) {
    const ps = splitList(s.replace(/^([^=\[(]*)=([^=]*)$/, '($1, $2)'));
    if (ps[0] !== undefined && ps[0].trim() !== '?') cur.k = convVal(ps[0], '', cur.k);
    if (ps[1] !== undefined && ps[1].trim() !== '?') cur.v = convVal(ps[1], '', cur.v);
    return cur;
  }
  // mapa: mijenjaju se vrijednosti postojećih ključeva
  if (cur instanceof MapEntry) { const ps = splitList(s); if (ps[1] !== undefined && ps[1].trim() !== '?') cur.setValue(convVal(ps[1], '', cur.getValue())); return cur; }
  if (cur instanceof Map && typeof cur.set === 'function') { for (const p of splitList(s)) { const m = /^\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^=:]*?)\s*(?:=>?|:)\s*([^]*)$/.exec(p); if (m) for (const [k, v] of [...cur]) if (String(k) === m[1].replace(/^(["'])([^]*)\1$/, '$2') && m[2].trim() !== '?' && (v === null || typeof v !== 'object')) cur.set(k, convVal(m[2], '', v)); } return cur; }
  if (cur instanceof Set) return cur;
  // struktura (pseudokod, JavaScript, Java, C#): mijenjaju se navedeni atributi istog objekta
  if (cur && typeof cur === 'object' && !Array.isArray(cur) && !isRef(cur) && /^(?:Object|[\p{L}_][\p{L}\p{N}_]*)$/u.test((cur.constructor || Object).name) && !/^(?:Map|Set|Date)$/.test((cur.constructor || Object).name)) {
    const ks = Object.keys(cur).filter(k => typeof cur[k] !== 'function'); if (!ks.length) return cur; if (!/^\{[\s\S]*\}$/.test(s)) { splitList(s).forEach((p, i) => { if (i < ks.length && p.trim() !== '?' && cur[ks[i]] !== null && typeof cur[ks[i]] !== 'object') cur[ks[i]] = convVal(p, '', cur[ks[i]]); }); return cur; }
    for (const p of splitMem(s)) { const m = /^\s*"?([\p{L}\p{N}_$]+)"?\s*:([\s\S]*)$/u.exec(p), k = m && (m[1] in cur ? m[1] : encIds(m[1])); if (!m || !(k in cur)) continue; const o = cur[k], t = m[2].trim(); if (t === '?' || t === '…' || o === null || typeof o === 'function' || (typeof o === 'object' && (isRef(o) || !/^[\[{(]/.test(t)))) continue; cur[k] = convVal(t, '', o); }
    return cur;
  }
  if (!ty) ty = inferTy(cur);
  if (ty.startsWith('arr:') || Array.isArray(cur)) {
    const et = ty.startsWith('arr:') ? ty.slice(4) : '', parts = splitList(s);
    if (!Array.isArray(cur)) return parts.map(p => convVal(p, et, undefined));
    // isti niz (ostaje povezan s pokazivačima i parametrima); duljina niza se ne mijenja
    parts.forEach((p, i) => { if (i < cur.length && p.trim() !== '?') cur[i] = convVal(p, et, cur[i]); });
    return cur;
  }
  const num = () => {
    if (/^(true|istina)$/i.test(unq)) return 1;
    if (/^(false|laž|laz)$/i.test(unq)) return 0;
    if (/^'.'$/.test(s)) return s.charCodeAt(1);
    const n = Number(unq.replace(',', '.'));
    if (unq === '' || Number.isNaN(n)) throw new Error('„' + s + '” nije broj.');
    return n;
  };
  if (ty === 'int') return Math.trunc(num());
  if (ty === 'double' || ty === 'num') return num();
  if (ty === 'bool') {
    if (/^(true|istina|da|1)$/i.test(unq)) return true;
    if (/^(false|laž|laz|ne|0)$/i.test(unq)) return false;
    const n = Number(unq.replace(',', '.'));
    if (!Number.isNaN(n) && unq !== '') return n !== 0;
    throw new Error('„' + s + '” nije logička vrijednost (true/false).');
  }
  if (ty === 'char') return /^\d+$/.test(s) && typeof cur === 'number' ? Number(s) : unq.charAt(0);
  if (ty === 'string') return unq;
  // nepoznat tip: broj ako izgleda kao broj, inače tekst
  return /^[-+]?\d+([.,]\d+)?$/.test(unq) && !/^["']/.test(s) ? Number(unq.replace(',', '.')) : /^(true|false)$/.test(s) ? s === 'true' : unq;
}
// tipovi deklariranih varijabli u Javi i C#
function declTypes(code) {
  const t = {}, MAP = { int: 'int', long: 'int', short: 'int', byte: 'int', double: 'double', float: 'double', decimal: 'double', char: 'char', boolean: 'bool', bool: 'bool', String: 'string', string: 'string', Integer: 'int', Long: 'int', Double: 'double', Float: 'double', Character: 'char', Boolean: 'bool' };
  const re = /\b(int|long|short|byte|double|float|decimal|char|boolean|bool|String|string|Integer|Long|Double|Float|Character|Boolean)\s*(\[\s*\])?\s+([A-Za-z_]\w*(?:\s*(?:=[^,;)]*)?\s*,\s*[A-Za-z_]\w*)*)/g;
  for (const m of maskC(code).matchAll(re)) {
    for (const part of m[3].split(',')) { const n = part.trim().match(/^[A-Za-z_]\w*/); if (n && !(n[0] in t)) t[n[0]] = (m[2] ? 'arr:' : '') + MAP[m[1]]; }
  }
  return t;
}

const LOOPIN = /\b(?:while|if|for)\s*\((?:[^;(){}]*;)?\s*[!(\s]*(?:std\s*::\s*)?(?:cin\b(?!\s*\.\s*(?:eof|fail|good|bad)\b)|getline\s*\(\s*(?:std\s*::\s*)?cin|fgets\s*\([^;{}]*stdin)/;
// program sam čita do kraja ulaza (while (cin >> x), hasNext, EOF …): kraj ulaza je tada dio programa
function readsToEnd(lang, code) {
  const s = code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
  if (lang === 'c' || lang === 'cpp') return LOOPIN.test(s) || /\bEOF\b|\bfeof\s*\(\s*stdin|\bcin\s*\.\s*(?:eof|fail|good|bad)\b|\bscanf\s*\([^;{}]*\)\s*[=!<>]|\bgetchar\s*\(\s*\)\s*\)*\s*(?:[=!]=\s*-\s*1\b|>\s*-\s*1\b|>=\s*0\b)|\b(?:while|if)\s*\(\s*gets\s*\(/.test(s);
  if (lang === 'java') return /\.\s*hasNext|\.\s*ready\s*\(|\bNoSuchElement/.test(s) || (/\breadLine\s*\(/.test(s) && /\bnull\b/.test(s));
  if (lang === 'cs') return /\bReadToEnd\b|\.\s*Peek\s*\(/.test(s) || (/\bRead(?:Line)?\s*\(/.test(s) && /\bnull\b|\?\?|\?\./.test(s));
  if (lang === 'js') return /\breadFileSync\b|\.\s*on\s*\(/.test(s) || (/\b(?:prompt|input|readline)\s*\(/.test(s) && /\b(?:null|undefined)\b/.test(s));
  if (lang === 'py') return /\bEOFError\b|\bsys\s*\.\s*stdin\b/.test(s);
  return /\b__ucn\b|(?<!\p{L})učitano\s*\(\s*\)/u.test(s) || /\bima_ulaza\s*\(\s*\)|\bima_ulaza\b(?!\s*\()/.test(s);
}
// Enter iza zadnjeg podatka: gdje se čita znak po znak on je dio ulaza, a gdje se čita redak po redak nije novi (prazan) redak
function needInput(lang, code, input) {
  return /^(c|cpp)$/.test(lang) || (lang === 'java' && /\bScanner\b/.test(code)) ? (input && !/\n$/.test(input) ? input + '\n' : input) : input.replace(/\r?\n$/, '');
}
function trace(lang, code, input, edits, seed) {
  const steps = [];
  if (IZJ) steps.push = (...a) => { for (const s of a) if (!(s.v || []).some(x => /^zbx/.test(x[2] || ''))) Array.prototype.push.call(steps, s); return steps.length; };
  if (STV || KLV) steps.push = (...a) => { for (const s of a) { let r = STV ? STV.step(s) : s; if (r && KLV) r = KLV.step(r); if (r) Array.prototype.push.call(steps, r); } return steps.length; };
  let err = null, need = false;
  // nema više ulaza: program stane na naredbi koja čita i čeka da korisnik nešto upiše
  self.__zbNeed = CV.conv ? (CV.wait ? { __need: true } : null) : readsToEnd(lang, code) && /\S/.test(input) ? null : { __need: true };
  // C i C++: kraj ulaza vrijedi samo u uvjetu koji čita (while (cin >> x)); obični cin >> x i tada čeka
  if (!CV.conv && !self.__zbNeed && /^(c|cpp)$/.test(lang)) {
    const L = code.split('\n').map(l => l.replace(/\/\/.*$/, ''));
    if (!readsToEnd(lang, L.filter(l => !LOOPIN.test(l)).join('\n'))) { const N = { __need: true }; Object.defineProperty(self, '__zbNeed', { configurable: true, get: () => { const s = steps[steps.length - 1]; return s && s.l && !LOOPIN.test(L[s.l - 1] || '') ? N : null; }, set() {} }); }
  }
  if (self.__zbNeed && !CV.conv) input = needInput(lang, code, input);
  FS.ed = (edits || []).filter(e => e.file !== undefined); FS.k = 0; edits = (edits || []).filter(e => e.file === undefined);
  EDITS = (edits || []).map(e => ({ ...e, ...(ENC ? { n: encIds(e.n), f: e.f && encIds(e.f) } : {}), done: false })); if (KLV) EDITS = EDITS.map(KLV.edit); if (STV) EDITS = EDITS.map(STV.edit); editErr = null;
  sink = []; sinkLen = 0; inPos = 0; self.__zbScanf = null; self.__zbRet = self.__zbEnd = null;
  const done = () => {
    self.__zbRet = self.__zbEnd = null;
    const o = sink.join(''); sink = null;
    for (const e of EDITS) if (!e.done && e.k < steps.length) editFail(e, 'Varijabla ' + e.n + ' u tom koraku ne postoji.');
    delete steps.push; // C++: privremeni omotač koji dodaje dubinu poziva
    if (lang === 'c' || lang === 'cpp' || lang === 'pseudo') {
      // dinamičko polje: isti naziv retka u svim koracima (p, a ne *p dok je NULL ili oslobođeno)
      const K = x => String(x[2] || '').replace(/ #\d+$/, '') + '\u0000' + x[0].replace(/^\*/, ''), A = new Set();
      for (const s of steps) for (const x of s.v || []) if (x[3] === 'h' && x[0][0] !== '*') A.add(K(x));
      if (A.size) for (const s of steps) for (const x of s.v || []) if (x[0][0] === '*' && A.has(K(x))) x[0] = x[0].slice(1);
    }
    if (ENC) { const j = JSON.stringify(steps); if (/_u[0-9a-f]/.test(j)) steps.splice(0, steps.length, ...JSON.parse(decIds(j))); if (typeof err === 'string') err = decIds(err); if (typeof editErr === 'string') editErr = decIds(editErr); }
    if (STV) err = STV.msg(err); if (KLV) err = KLV.msg(err);
    if (typeof err === 'string') err = hrRun(err, lang, ENC ? decIds(code) : code);
    if (OPENW.size) { const w = filesEnd(); if (w && !need) { if (!err) err = w.trim(); if (steps.length) steps[steps.length - 1].f = FS.log.length; } }
    cvPoll(); postMessage({ t: 'trace', at: CV.at, end: need && readsToEnd(lang, code), steps, out: o, err, need, ee: editErr, ...(FS.used ? { fl: FS.log, bin: [...FS.bin] } : {}) });
    postMessage({ t: 'done', ok: !err, ms: 0 });
  };
  const fail = x => {
    if (x && x.__stop) err = 'Zaustavljeno nakon ' + MAXSTEPS + ' koraka (možda beskonačna petlja?).';
    else if (x && x.__exit !== undefined) err = null;
    else if (x && x.__need) { need = true; err = null; }
    else err = x && x.message ? x.message : String(x);
  };
  if (lang === 'py') {
    postMessage({ t: 'start' });
    return tracePy(code, input, seed).then(r => { steps.push(...r.steps); sink.push(r.out); err = r.err; if (self.__zbNeed && /\bEOFError\b/.test(err || '')) { need = true; err = null; while (steps.length > 1 && !steps[steps.length - 1].l) steps.pop(); } if (r.ee) editErr = r.ee; EDITS.forEach(e => { e.done = true; }); done(); }, x => { fail(x); done(); });
  }
  postMessage({ t: 'start' });
  try {
    if (lang === 'pseudo' && pDyn(code)) {
      const Z = self.ZDyn; EDITS.forEach(e => { e.n = e.n.replace(/[\p{L}_][\p{L}\p{N}_]*/gu, Z.enc); if (e.f) e.f = e.f.replace(/[\p{L}_][\p{L}\p{N}_]*/gu, Z.enc); });
      try { traceCpp(Z.runSrc(code), input, steps, true); } catch (x) { throw pDynErr(x); }
      finally { const all = JSON.stringify(steps); if (/_u[0-9a-fk]/.test(all)) steps.splice(0, steps.length, ...JSON.parse(Z.dec(all))); }
    }
    else if (lang === 'c' || lang === 'cpp') traceCpp(code, input, steps);
    else quietArrays(() => traceJs(lang, code, input, steps));
  } catch (x) { fail(x); }
  done();
}

// objekt klase iz programa: {x: 1, y: 2}; privatni #x (JavaScript) daje umetnuta metoda __zbP
const isInst = v => { const c = v && Object.getPrototypeOf(v) && v.constructor; return typeof c === 'function' && c !== Object && !(v instanceof ZEnum) && !/\[native code\]/.test(Function.prototype.toString.call(c)) && /__new_|__zbP\(/.test(Function.prototype.toString.call(c)); };
const INS = new Set();
function instShow(v, f) {
  if (INS.has(v) || INS.size > 12) return '…';
  INS.add(v);
  try { const o = { ...(v.__zbP ? v.__zbP() : {}), ...v }; return '{' + Object.keys(o).filter(k => typeof o[k] !== 'function').map(k => k + ': ' + (o[k] === undefined ? '?' : f(o[k]))).join(', ') + '}'; } finally { INS.delete(v); }
}
function rep(v, java) {
  if (v === UNSET) return '?';
  if (v === null) return 'null';
  if (v instanceof ZExc) return v.cls + (v.msg === null ? '' : ': ' + v.msg);
  if (v instanceof Error) return v.name + ': ' + v.message;
  if (v instanceof ZBuf) return v.__buf;
  if (v instanceof JFile || v instanceof ZSB || v instanceof CFILES.FileInfo) return '"' + v + '"';
  if (typeof v === 'string') return java ? '"' + v + '"' : JSON.stringify(v);
  let s;
  // element bez vrijednosti (new Array(n) u JavaScriptu): ?
  if (v instanceof ZTuple) s = '(' + v.__it.map(x => rep(x, java)).join(', ') + ')';
  else if (v instanceof MapEntry) s = '(' + rep(v.k, java) + ', ' + rep(v.getValue(), java) + ')';
  else if (v instanceof Pair) s = '(' + rep(v.k, java) + ', ' + rep(v.v, java) + ')';
  else if (Array.isArray(v)) s = '[' + Array.from(v, x => (x === undefined ? '?' : rep(x, java))).join(', ') + ']';
  else if (v instanceof Map) s = '{' + [...v].map(([k, x]) => rep(k, java) + (java ? '=' : ': ') + rep(x, java)).join(', ') + '}';
  else if (v instanceof Set) s = '{' + [...v].map(x => rep(x, java)).join(', ') + '}';
  else if (typeof v === 'object' && isInst(v)) { s = instShow(v, x => rep(x, java)); return s.length > 6000 ? s.slice(0, 5997) + '…' : s; }
  else if (typeof v === 'object') { try { s = JSON.stringify(v); } catch { s = String(v); } }
  else s = String(v);
  return s.length > (Array.isArray(v) ? 6000 : 80) ? s.slice(0, 77) + '…' : s;
}

function instrument(src, java) {
  if (!self.acorn) importScripts('acorn.js');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', locations: true, allowReturnOutsideFunction: true });
  const ins = [];
  const isFn = n => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
  const patNames = (p, set) => {
    if (!p) return;
    if (p.type === 'Identifier') set.add(p.name);
    else if (p.type === 'ObjectPattern') p.properties.forEach(q => patNames(q.value || q.argument, set));
    else if (p.type === 'ArrayPattern') p.elements.forEach(q => patNames(q, set));
    else if (p.type === 'AssignmentPattern') patNames(p.left, set);
    else if (p.type === 'RestElement') patNames(p.argument, set);
  };
  const declared = root => {
    const set = new Set();
    const walk = n => {
      if (!n || typeof n.type !== 'string') return;
      if (n !== root && isFn(n)) return;
      if (n.type === 'VariableDeclarator') patNames(n.id, set);
      if (n.type === 'CatchClause' && !java) patNames(n.param, set);
      for (const k in n) {
        const c = n[k];
        if (Array.isArray(c)) c.forEach(walk); else if (c && typeof c.type === 'string') walk(c);
      }
    };
    if (root.params) root.params.forEach(p => patNames(p, set));
    if (Array.isArray(root.body)) root.body.forEach(walk); else walk(root.body);
    return set;
  };
  const globals = declared(ast);
  // varijable bez deklaracije (JavaScript bez let/var): u tablicu redom pojavljivanja
  {
    const local = new Set();
    const fns = n => { if (!n || typeof n.type !== 'string') return; if (isFn(n)) declared(n).forEach(x => local.add(x)); for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(fns); else if (c && typeof c.type === 'string') fns(c); } };
    fns(ast);
    const imp = n => {
      if (!n || typeof n.type !== 'string') return;
      let id = null;
      if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') id = n.left.name;
      if (n.type === 'UpdateExpression' && n.argument.type === 'Identifier') id = n.argument.name;
      if (/^For(In|Of)Statement$/.test(n.type) && n.left.type === 'Identifier') id = n.left.name;
      if (id && !globals.has(id) && !local.has(id) && !id.startsWith('__')) globals.add(id);
      for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(imp); else if (c && typeof c.type === 'string') imp(c); }
    };
    imp(ast);
  }
  // statički atributi klasa: naziv | vrijednost | klasa (kao u C++-u); privatni JS atributi: umetnuta metoda __zbP
  const statics = [];
  (function cl(n, q) {
    if (!n || typeof n.type !== 'string') return;
    if (/^Class(Declaration|Expression)$/.test(n.type) && n.id) {
      const top = n.type === 'ClassDeclaration' ? ast.body.includes(n) : q, nm = top && (n.type === 'ClassDeclaration' ? n.id.name : q);
      const pr = [];
      for (const m of n.body.body) if (m.type === 'PropertyDefinition' && !m.computed) { const k = m.key, pn = k.type === 'PrivateIdentifier' ? '#' + k.name : k.name; if (!pn || /^__/.test(pn)) continue; if (m.static && nm) { if (!(m.value && /^(ClassExpression|FunctionExpression|ArrowFunctionExpression)$/.test(m.value.type)) && !/^#/.test(pn)) statics.push('["' + pn + '",()=>' + nm + '.' + pn + ',' + JSON.stringify(java ? nm.split('.').pop() : nm) + ',__v=>{' + nm + '.' + pn + '=__v}]'); } else if (!m.static && k.type === 'PrivateIdentifier') pr.push(k.name); }
      if (!java) ins.push([n.body.start + 1, '__zbP(){return{' + (n.superClass ? '...(super.__zbP?super.__zbP():{}),' : '') + pr.map(x => '"#' + x + '":#' + x + ' in this?this.#' + x + ':undefined').join(',') + '}}']);
      for (const m of n.body.body) cl(m.value, m.type === 'PropertyDefinition' && m.static && nm ? nm + '.' + (m.key.name || '') : null);
      return;
    }
    for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(x => cl(x)); else if (c && typeof c.type === 'string') cl(c); }
  })(ast);
  const getters = ctx => {
    const parts = [];
    for (const n of globals) if (!ctx.locals.has(n)) parts.push('["' + n + '",()=>' + n + ',"",__v=>{' + n + '=__v}]');
    for (const n of ctx.locals) parts.push('["' + n + '",()=>' + n + ',' + JSON.stringify(ctx.label) + ',__v=>{' + n + '=__v}]');
    if (ctx.cls) parts.unshift('["this",()=>this,' + JSON.stringify(ctx.label) + ',null]');
    parts.unshift(...statics);
    return '[' + parts.join(',') + ']';
  };
  const st = (line, ctx, p) => '__st(' + line + ',' + getters(ctx) + (p === undefined ? '' : ',' + p) + ');';
  const wrapExpr = (e, ctx, p) => { if (!e) return; ins.push([e.start, '(' + st(e.loc.start.line, ctx, p).slice(0, -1) + ',']); ins.push([e.end, ')']); };
  const skip = n => /^(FunctionDeclaration|ClassDeclaration|EmptyStatement)$/.test(n.type);
  // Java, C#: try nema svoj korak; dodani dijelovi catcha i using bloka ne prikazuju se
  const zhid = s => s.type === 'TryStatement' || s.type === 'BlockStatement' && s.body.some(x => x.type === 'TryStatement') || s.type === 'VariableDeclaration' && s.declarations[0].init && /^__e\d+$/.test(s.declarations[0].init.name || '') || s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression' && s.expression.callee.name === '__close' || s.type === 'ThrowStatement' && /^__e\d+$/.test(s.argument.name || '');
  const list = (arr, ctx) => {
    for (const s of arr) {
      if (skip(s) || s.type === 'WhileStatement' || java && zhid(s)) continue;
      if (s.type === 'ForStatement') { if (s.init) ins.push([s.start, st(s.loc.start.line, ctx, 0)]); continue; }
      ins.push([s.start, st(s.loc.start.line, ctx)]);
    }
  };
  const wrapBody = (b, ctx, headLine) => {
    if (!b) return;
    if (b.type === 'BlockStatement') { if (headLine) ins.push([b.start + 1, st(headLine, ctx, 0)]); return; }
    ins.push([b.start, '{' + (headLine ? st(headLine, ctx, 0) : '') + (skip(b) || java && zhid(b) ? '' : st(b.loc.start.line, ctx))]);
    ins.push([b.end, '}']);
  };
  // pozivi funkcija iz programa: vraćena vrijednost postaje korak (__rv)
  const userFns = new Set();
  (function uf(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'FunctionDeclaration' && n.id) userFns.add(n.id.name);
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && isFn(n.init)) userFns.add(n.id.name);
    for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(uf); else if (c && typeof c.type === 'string') uf(c); }
  })(ast);
  userFns.delete('main'); userFns.delete('Main');
  const visit = (n, ctx) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && userFns.has(n.callee.name)) {
      // +0.5 / -0.5: unutar ostalih umetanja na istom mjestu
      ins.push([n.start + 0.5, '__rv(' + JSON.stringify(n.callee.name) + ',' + n.loc.start.line + ',']);
      ins.push([n.end - 0.5, ')']);
    }
    // metoda klase: ime metode; konstruktor Java/C# klase (prevedena struktura) se ne prati
    if (/^Class(Declaration|Expression)$/.test(n.type)) for (const m of n.body.body) m.__cn = n.id ? n.id.name : 'klasa';
    if (n.type === 'MethodDefinition') { if (java && n.kind === 'constructor') return; const k = String(n.key.name || ''); n.value.__mname = n.__cn + '.' + (n.kind === 'constructor' ? 'constructor' : /^__new_/.test(k) ? n.__cn : /^__op\d/.test(k) ? 'operator' : k === '__get' || k === '__set' ? 'this[]' : (n.key.type === 'PrivateIdentifier' ? '#' : '') + k); n.value.__cls = !n.static; }
    if (isFn(n)) {
      if (java && n.params.some(p => p.type === 'RestElement' && p.argument.name === '__z')) return;
      const name = (n.id ? n.id.name : n.__mname || '').replace(/__[oh]_\w+$/, '');
      const c2 = { label: java && name === 'main' ? '' : name || 'funkcija', locals: java && name === 'main' ? new Set() : declared(n), cls: n.__cls || n.type === 'ArrowFunctionExpression' && ctx.cls };
      if (java && name === 'main') { for (const x of declared(n)) globals.add(x); }
      if (n.body.type === 'BlockStatement') {
        // okvir poziva: tablica pokazuje varijable svih funkcija koje se upravo izvode
        ins.push([n.body.end - 1, '}finally{__leave();}']);
        list(n.body.body, c2);
        ins.push([n.body.end - 1, st(n.body.loc.end.line, c2)]);
        ins.push([n.body.start + 1, '__enter(' + JSON.stringify(java && name === 'main' ? '' : name || 'funkcija') + ');try{']);
        n.body.body.forEach(x => visit(x, c2));
      } else visit(n.body, c2);
      return;
    }
    if (n.type === 'BlockStatement') list(n.body, ctx);
    if (n.type === 'SwitchCase') list(n.consequent, ctx);
    if (n.type === 'IfStatement') { wrapBody(n.consequent, ctx); if (n.alternate) wrapBody(n.alternate, ctx); }
    if (n.type === 'ForStatement') { wrapExpr(n.test, ctx, 1); wrapExpr(n.update, ctx, 2); wrapBody(n.body, ctx); }
    if (n.type === 'WhileStatement') { wrapExpr(n.test, ctx, 0); wrapBody(n.body, ctx); }
    if (/^(ForInStatement|ForOfStatement)$/.test(n.type)) wrapBody(n.body, ctx, n.loc.start.line);
    if (n.type === 'DoWhileStatement') { wrapBody(n.body, ctx); wrapExpr(n.test, ctx); }
    for (const k in n) {
      const c = n[k];
      if (Array.isArray(c)) c.forEach(x => visit(x, ctx)); else if (c && typeof c.type === 'string') visit(c, ctx);
    }
  };
  const top = { label: '', locals: new Set() };
  // Java: hoist main's names before generating getters
  if (java) for (const n of ast.body) if (n.type === 'FunctionDeclaration' && n.id.name === 'main') for (const x of declared(n)) globals.add(x);
  list(ast.body, top);
  ast.body.forEach(x => visit(x, top));
  ins.sort((a, b) => b[0] - a[0]);
  let r = src;
  for (const [p, t] of ins) r = r.slice(0, p) + t + r.slice(p);
  return r + '\n' + st(0, top);
}

// retci pomoćne funkcije rijec() (JavaScript, C#) koju dodaje prijevod
function rijecLines(code) {
  // imena mogu biti hrvatska ili engleska (rijeci / words, rijec / word, imaRijeci / hasWords)
  const m = code.match(/^[ \t]*let (rijeci|words)_* = \[\];[\s\S]*?return \1_*\.shift\(\);\s*\n[ \t]*\}(?:\s*function (?:imaRijeci|hasWords)_*\(\)[\s\S]*?return true;\s*\n[ \t]*\})?/m) || code.match(/^[ \t]*(?:public )?static string\[\] (rijeci|words)_*\b[\s\S]*?return \1_*\[rp\+\+\];\s*\n[ \t]*\}(?:\s*(?:public )?static bool (?:ImaRijeci|HasWords)_*\(\)[\s\S]*?return true;\s*\n[ \t]*\})?/m);
  const h = new Set();
  if (m) h.names = ['rp', ...[...m[0].matchAll(/(?:\blet|\bfunction|\bstring\[\]|\bstring|\bbool)\s+(\w+)\s*[=(]/g)].map(x => x[1]).filter(x => x !== 'r')];
  if (!m) return h;
  const a = code.slice(0, m.index).split('\n').length, b = a + m[0].split('\n').length - 1;
  for (let i = a; i <= b; i++) h.add(i);
  return h;
}
// oznaka u polju Ulaz kod čitanja riječ po riječ: kraj zadnje uzete riječi
// at = koliko je znakova pročitano po retcima, rem = koliko je riječi u tim retcima ostalo neuzeto
function tokPos(input, at, rem) {
  const t = [...input.replace(/\r/g, '').matchAll(/\S+/g)].map(m => m.index + m[0].length).filter(e => e <= at);
  const k = t.length - rem;
  return k > 0 ? t[k - 1] : 0;
}
// ugrađene funkcije koje primaju funkciju (sort, map, filter, forEach…): cijeli poziv je jedan korak
function quietArrays(run) {
  const AP = Array.prototype, saved = {};
  const quiet = f => typeof f !== 'function' ? f : function (...a) {
    self.__zbInner = (self.__zbInner || 0) + 1;
    try { return f.apply(this, a); } finally { self.__zbInner--; }
  };
  for (const m of ['sort', 'map', 'filter', 'forEach', 'reduce', 'reduceRight', 'find', 'findIndex', 'findLast', 'findLastIndex', 'some', 'every', 'flatMap']) {
    const o = saved[m] = AP[m];
    if (typeof o === 'function') Object.defineProperty(AP, m, { value: function (f, ...r) { return o.call(this, quiet(f), ...r); }, writable: true, configurable: true });
  }
  try { return run(); } finally {
    for (const m in saved) Object.defineProperty(AP, m, { value: saved[m], writable: true, configurable: true });
    self.__zbInner = 0;
  }
}
function traceJs(lang, code, input, steps) {
  const cs = lang === 'cs', java = lang === 'java' || cs, pseudo = lang === 'pseudo';
  let src = code, names = [], vals = [];
  if (cs) { const js = jsOf(code, 'cs'), R = csEnv(input); src = js + (/function\s+main\s*\(/.test(js) ? '\nmain([]);' : ''); names = envNames(Object.keys(R), js); vals = names.map(n => R[n]); }
  else if (java) { const e = javaEnv(code); src = e.js; names = e.names; vals = names.map(n => JRT[n]); }
  let ptrs = new Set(), vty = {};
  let vST = null; if (java) { vty = declTypes(code); vST = scopeTypes(maskC(code)); }
  if (pseudo) {
    const ty = pseudoTypes(code);
    vty = ty;
    ptrs = new Set(Object.keys(ty).filter(k => ty[k].startsWith('ptr:')));
    src = ZTip.narrow(ptrRuntime(psTup(pseudo2js(ZTip.narrowCast(code, 'pseudo')), ty), ty), code, 'pseudo'); const R = pseudoRT(input); names = Object.keys(R); vals = names.map(n => R[n]);
  }
  const nLines = code.split('\n').length;
  // pomoćna funkcija rijec() iz prijevoda (čitanje do razmaka): bez koraka i bez varijabli u tablici
  const hid = rijecLines(code);
  const HN = new Set(hid.size ? hid.names : []);
  const ipos = () => {
    if (!hid.size) return inPos;
    let w, rp;
    for (const f of frames) for (const [n, g] of f.gs || []) { try { if (n === 'rijeci') w = g(); else if (n === 'rp') rp = g(); } catch { } }
    if (!Array.isArray(w)) return inPos;
    return tokPos(input, inPos, Math.max(0, w.length - (typeof rp === 'number' ? rp : 0)));
  };
  // pseudokod: koraci počinju od prvog retka nakon "početak;"
  const startLine = pseudo ? code.split('\n').findIndex(l => /^\s*(početak|pocetak)\s*;?\s*(\/\/.*)?$/i.test(l)) + 1 : 0;
  let ins;
  try { ins = instrument(src, java); }
  catch (x) { if (pseudo) throw new Error(pseudoErr(x, src)); throw x; }
  let count = 0;
  // okviri poziva: [glavni program, pozvana funkcija, ...]; svaki pamti svoje zadnje čitače varijabli
  const frames = [{ label: '', gs: null }];
  const __enter = label => { frames.push({ label, gs: null }); };
  const __leave = () => { if (frames.length > 1) frames.pop(); };
  const one = y => cs && typeof y === 'boolean' ? csstr(y) : pseudo && (Number.isNaN(y) || y === UNSET) ? '?' : pseudo && typeof y === 'boolean' ? (self.ENP ? String(y) : y ? 'istina' : 'laž') : pseudo ? pfmt(y) === '?' ? '?' : rep(y, java) : rep(y, java);
  const __st = (line, gs, p) => {
    if (++count > MAXSTEPS) throw { __stop: true };
    const fr = frames[frames.length - 1];
    fr.gs = gs; fr.rs = null;
    if (hid.has(line) || HN.has(fr.label) || self.__zbInner) return;
    if (line > nLines || (pseudo && line && line <= startLine && frames.length === 1)) return;
    const prev = steps[steps.length - 1];
    if (pseudo && line && prev && !prev.r && prev.l === line && prev.p === p && prev.o === sinkLen) return;
    steps.push(FS.mark({ l: line, v: snap(), o: sinkLen, p, i: ipos(), d: frames.length }));
  };
  // funkcija je vratila vrijednost: korak na retku poziva, poziv zamijenjen vrijednošću
  const __rv = (name, line, val) => {
    if (val === undefined || line > nLines || HN.has(name) || HN.has(frames[frames.length - 1].label) || self.__zbInner) return val;
    if (++count > MAXSTEPS) throw { __stop: true };
    const fr = frames[frames.length - 1], rs = fr.rs || (fr.rs = []);
    rs.push([line, name, rs.filter(x => x[0] === line && x[1] === name).length, isRef(val) ? '&' + val.name : one(val)]);
    steps.push(FS.mark({ l: line, v: snap(), o: sinkLen, i: ipos(), r: rs.slice(), d: frames.length }));
    return val;
  };
  // tip varijable u njezinoj funkciji (isto ime smije drugdje biti drugog tipa)
  const vtOf = (lb, n) => { if (vST) { const q = String(lb || '').split('.'), f = q[q.length - 1], T = !lb ? vST.fn.get('main') || vST.fn.get('Main') : vST.fn.get(f === 'constructor' ? q[0] : f), t = T && T.get(n) || vST.cls.has(lb) && vST.cls.get(lb).get(n) || vST.main.get(n); if (t) return t; } return vty[n] || ''; };
  // var se u JavaScriptu podiže na početak: prikazuje se tek nakon retka deklaracije
  const srcM = maskC(code), varL = new Map(); if (!java && !pseudo) for (const x of srcM.matchAll(/\bvar\s+([^;\n]+)/g)) for (const q of x[1].split(',')) { const n = /^\s*([\p{L}_$][\p{L}\p{N}_$]*)/u.exec(q); if (n && !varL.has(n[1])) varL.set(n[1], srcM.slice(0, x.index).split('\n').length); }
  const noVal = (n, lb) => { if (pseudo || /^__/.test(n)) return false; if (java) return n !== 'args' && (!!vtOf(lb, n) || new RegExp('[\\w>\\]]\\s+(?:[\\p{L}\\p{N}_]+\\s*,\\s*)*' + n + '\\s*[;,=]', 'u').test(srcM)); if (varL.has(n)) return steps.some(s => s.l === varL.get(n)); return new RegExp('(?<![\\p{L}\\p{N}_$.])' + n.replace(/\$/g, '\\$') + '(?![\\p{L}\\p{N}_$])', 'u').test(srcM); };
  const snap = () => {
    const v = [], seen = new Set(), inst = {}, own = new Map();
    for (const f of frames) for (const [n, g] of f.gs || []) if (n !== 'this') { try { const x = g(); if (x && typeof x === 'object' && !own.has(x)) own.set(x, n); if (Array.isArray(x)) x.forEach((y, i) => { if (y && typeof y === 'object' && !own.has(y)) own.set(y, n + '[' + i + ']'); }); } catch { } }
    for (const f of frames) {
      if (!f.gs || HN.has(f.label)) continue;
      // isti poziv funkcije više puta istodobno (rekurzija): f, f #2, f #3 …
      const fl = f.label ? (inst[f.label] = (inst[f.label] || 0) + 1) > 1 ? f.label + ' #' + inst[f.label] : f.label : '';
      for (const [n0, g, label, set] of f.gs) {
        // statički atribut: jednom, u stupcu funkcije piše klasa
        const stc = label && label !== f.label && n0 !== 'this'; if (stc) { if (seen.has(label + '.' + n0)) continue; seen.add(label + '.' + n0); }
        if (n0 === 'this') { let x; try { x = g(); } catch { continue; } if (x) v.push(['this', one(x) + (own.has(x) ? ' &' + own.get(x) : ''), fl, 'p']); continue; }
        const n = java && n0.endsWith('_zb') ? n0.slice(0, -3) : n0;
        if (!label && seen.has(n)) continue;
        if (!label && HN.has(n)) continue;
        if (/^__d\d+$/.test(n)) continue; // privremena varijabla dekonstrukcije (C#)
        let x;
        try { x = g(); } catch { continue; }
        // promjena iz tablice
        for (const e of editsAt(steps.length)) {
          if ((e.n !== n && e.n !== '*' + n) || e.f !== (stc ? label : label ? fl : '')) continue;
          e.done = true;
          try {
            const ty = vtOf(label, n).replace(/^(ptr|ref):/, '');
            if (isRef(x)) x.v = convVal(e.v, ty, x.v);
            else { const y = convVal(e.v, ty, x); if (y !== x) set(y); }
            x = g();
          } catch (q) { editFail(e, q && q.message ? (/constant/.test(q.message) ? n + ' je konstanta.' : q.message) : String(q)); }
        }
        // deklarirana bez početne vrijednosti: Java i C# „?”, JavaScript „undefined”
        if (x === undefined && noVal(n, label)) { if (!label) seen.add(n); v.push([n, java ? '?' : 'undefined', stc ? label : label ? fl : '', undefined]); continue; }
        if ((java && n === 'args') || x === undefined || typeof x === 'function' || (x && typeof x === 'object' && (typeof x.nextInt === 'function' || x.__zbf))) continue;
        if (!label) seen.add(n);
        // pokazivač: *p | vrijednost &a ; referenca (C#): x | vrijednost &a
        if (isRef(x)) v.push([(ptrs.has(n) || x.ptr) ? '*' + n : n, refShow(x, one), stc ? label : label ? fl : '', 'p']);
        else v.push([ptrs.has(n) ? '*' + n : n, lang === 'java' && /double/.test(vtOf(label, n)) && (typeof x === 'number' || Array.isArray(x)) ? (Array.isArray(x) ? '[' + x.map(jd).join(', ') + ']' : String(jd(x))) : one(x), stc ? label : label ? fl : '', ptrs.has(n) ? 'p' : undefined]);
      }
    }
    return v;
  };
  try {
    if (java) new Function('__scanner', '__st', '__enter', '__leave', '__rv', ...names, '"use strict";\n' + ins)(scanner(input), __st, __enter, __leave, __rv, ...vals);
    else if (pseudo) new Function('__st', '__enter', '__leave', '__rv', ...names, '"use strict";\n' + ins)(__st, __enter, __leave, __rv, ...vals);
    else {
      const rd = reader(input);
      const log = (...a) => out(a.map(show).join(' ') + '\n');
      const con = { log, info: log, debug: log, warn: log, error: log, table: log };
      const proc = { stdout: { write: x => out(String(x)) }, exit: c => { throw { __exit: c }; }, argv: ['node', 'program.js'], env: {}, platform: 'linux', on() {} };
      new Function('console', 'prompt', 'input', 'readline', 'process', '__st', '__enter', '__leave', '__rv', ...JSN, ins)(con, rd, rd, rd, proc, __st, __enter, __leave, __rv, jsRequire(input, rd), {}, {}); jsDrain();
    }
  } catch (x) {
    if (x && x.__need) throw x;
    if (x && (x.__stop || x.__exit !== undefined)) throw x;
    if (pseudo) throw new Error(pseudoErr(x, src));
    if (cs) throw new Error(csErr(x));
    if (java && !(x instanceof SyntaxError)) throw new Error('Exception in thread "main" ' + (self.__zbxOwn(x) ? self.__zbxs(x) : x instanceof ZExc ? x.toString() + x.h : x && x.message ? x.message : x));
    if (x && x.h) throw new Error('Error: ' + x.message + x.h);
    throw x;
  }
}

function traceCpp(code, input, steps, ps) {
  const TP = ps ? pDynMap(cppReady(code)) : cppReady(code);
  try { traceCpp0(code, input, steps, TP); } catch (x) { throw tplErr(x, TP.map); }
}
function traceCpp0(code, input, steps, TP) {
  loadCpp();
  // reference postaju pokazivači (u tablici bez *), retci ostaju isti
  let refs = new Set();
  // predložak funkcije: primjerci za korištene tipove; retci dodanih primjeraka vode na redak predloška
  const tmap = TP.map || {}, ml = l => tmap[l] || l;
  code = cppPairs(cppPre(cppDyn(cppStructs(cppVec(TP.code)))));
  if (/\+\+|<(?:io|f)stream>|\bcout\b|\bcin\b/.test(code)) { const rr = cppRefs(code); code = rr.code; refs = rr.refs; }
  const ptrNames = new Set([...maskC(code).matchAll(/\b(?:int|double|float|char|bool|long|short|unsigned|auto|__zbauto)\s*\*+\s*(\w+)/g)].map(x => x[1]));
  // tijelo lambde: { stupac u pretvorenom retku → stvarni redak i stupac }; oznake se zatim brišu
  const LMK = code.split('\n').map(l => { if (!l.includes('/*@')) return null; let cut = 0; return [...l.matchAll(/\/\*@(\d+):(\d+)\*\//g)].map(x => { const r = { c: x.index - cut, l: +x[1], o: +x[2] }; cut += x[0].length; return r; }); }); code = code.replace(/\/\*@\d+:\d+\*\//g, '');
  const d = self.JSCPP.run(code, input, { debug: true, stdio: { write: out }, limits: LIM64() });
  // pročitano: ulaz minus ono što je ostalo u međuspremniku za cin ili scanf
  const inN = input.length, cpos = () => {
    const c = d.rt && d.rt.scope[0] && d.rt.scope[0].variables && d.rt.scope[0].variables.cin;
    const b = c && typeof c.v.buf === 'string' ? c.v.buf : self.__zbScanf ? self.__zbScanf() : null;
    return typeof b === 'string' ? Math.max(0, inN - b.length) : 0;
  };
  // tekst (std::string) u tablici: "abc"
  // niz znakova: ? bez vrijednosti, "H?" kad iza upisanih znakova nema '\0'
  const chs = o => { let s = ''; for (const x of o.v.target) { if (isUn(x)) return s ? JSON.stringify(s + '?') : '?'; if (x.v === 0) break; s += String.fromCharCode(x.v); } return JSON.stringify(s); };
  const isChs = o => !!(o && o.t && o.t.type === 'pointer' && o.t.ptrType === 'array' && o.v && Array.isArray(o.v.target) && o.t.eleType && o.t.eleType.type === 'primitive' && d.rt.isCharType(o.t.eleType));
  // pokazivač (član strukture ili element polja): NULL, a inače vrijednost na koju pokazuje
  const seen = [];
  // cijeli objekt kojem pripada osnovni objekt (_public_Lik) i pokazivač iz kojeg je dobiven
  const topO = o => { let c = o; while (c && c.v && c.v.__ct) c = c.v.__ct; return c; }, orgP = v => { while (v && v.orig) v = v.orig; return v; };
  const pshow = o => {
    const v = o.v, T = v && v.target;
    if (T === null || T === undefined) return 'NULL';
    { const g = orgP(v); if (g !== v && g.target && g.target.__hp && g.target.__hp.freed) return '?'; }
    if (T.__hp && T.__hp.freed) return '?';
    if (isChs(o)) return chs(o);
    if (seen.includes(T) || seen.length > 14) return '…';
    seen.push(T);
    try { return Array.isArray(T) ? (T.length === 1 || !T.__hp ? (T[v.position] ? vs(topO(T[v.position])) : '?') : '[' + T.map(vs).join(', ') + ']') : vs(topO(T)); } finally { seen.pop(); }
  };
  // polje deklarirano pod tim imenom (nije pokazivač na tuđe polje)
  const own = o => !!(o && o.v && o.v.target && o.v.target.__ow === o && !o.v.position);
  // vector objekata klase (vek.js): [{…}, {…}]
  const isVK = t => !!(KLV && KLV.vec && t.name && KLV.vec.has(ENC ? decIds(t.name) : t.name));
  const vkShow = o => { const M = o.v.members, n = M.n && !isUn(M.n) ? M.n.v : 0, A = M.a && M.a.v && Array.isArray(M.a.v.target) ? M.a.v.target : [], R = []; for (let i = 0; i < n && i < A.length; i++) { const T = A[i] && A[i].v && A[i].v.target, x = T && (Array.isArray(T) ? T[A[i].v.position || 0] : topO(T)); R.push(x && !(T.__hp && T.__hp.freed) ? vs(x) : '?'); } return '[' + R.join(', ') + ']'; };
  const vs = o => d.rt.__zbFnS && d.rt.__zbFnS(o) || vs1(o), vs1 = o => o && o.un !== true && o.t && o.t.type === 'pointer' && o.t.ptrType !== 'function' && o.v && (o.t.ptrType === 'normal' || (o.v.target && o.v.target.__hp)) ? pshow(o) : o && o.t && (o.t.type === 'primitive' || o.t.ptrType === 'normal') && isUn(o) ? '?' : isChs(o) && o.v.target.length && o.v.target.some(isUn) ? chs(o) : isStrT(o && o.t) ? JSON.stringify(o.v.a.map(c => String.fromCharCode(c.v)).join('')) : isPT(o && o.t) ? pairShow(o, vs)
    // struktura: {ime: "Ana", ocjena: 5}; član niz znakova (char ime[20]) kao tekst
    : o && o.t && d.rt.__zbIsM && d.rt.__zbIsM(o.t) ? '{' + o.v.a.map(e => (d.rt.__zbIsM(o.t) === 2 ? vs(e.v.members.first) + ': ' + vs(e.v.members.second) : vs(e))).join(', ') + '}'
    : o && o.t && d.rt.__zbIsV && d.rt.__zbIsV(o.t) ? '[' + o.v.a.map(vs).join(', ') + ']'
    : o && o.t && isVK(o.t) ? vkShow(o)
    : o && o.t && d.rt.__zbIsS && d.rt.__zbIsS(o.t) ? '{' + Object.keys(o.v.members).map(k => { const x = o.v.members[k]; if (KLV && !KLV.vt) { if (k === '_vptr') return ''; if (/^_public_./.test(k) && x && x.v && x.v.members) return vs(x).slice(1, -1); } return k + ': ' + (x && d.rt.isArrayType(x) && d.rt.isCharType(x.t.eleType) && !(isChs(x) && x.v.target.some(isUn)) ? JSON.stringify(d.rt.getStringFromCharArray(x)) : vs(x)); }).filter(Boolean).join(', ') + '}'
    : o && o.t && o.t.type === 'pointer' && o.v && Array.isArray(o.v.target) && d.rt.__zbIsS && o.v.target.some(x => x && d.rt.__zbIsS(x.t)) ? '[' + o.v.target.map(vs).join(', ') + ']'
    : o && o.t && o.t.type === 'pointer' && o.t.ptrType === 'array' && o.v && Array.isArray(o.v.target) && o.v.target.length && !d.rt.isCharType(o.t.eleType) ? '[' + o.v.target.map(vs).join(', ') + ']'
    // polje parova / n-torki: [(1, 2), (3, 4)]
    : o && o.t && o.t.type === 'pointer' && o.v && Array.isArray(o.v.target) && o.v.target.some(x => x && (isPT(x.t) || isStrT(x.t) || (x.t && x.t.type === 'pointer' && x.v && Array.isArray(x.v.target) && x.v.target.some(y => y && isPT(y.t))))) ? '[' + o.v.target.map(vs).join(', ') + ']'
    : d.rt.makeValueString(o);
  const fmtv = v => {
    let s = String(v.value);
    if (s === 'NaN') s = '?';
    if (s[0] === '[') s = s.replace(/,(?! )/g, ', ').replace(/\bNaN\b/g, '?');
    return s.length > (s[0] === '[' ? 6000 : s[0] === '{' ? 4000 : 80) ? s.slice(0, 77) + '…' : s;
  };
  // funkcija je vratila vrijednost: korak na retku poziva (jscpp.js zove __zbRet)
  const lamN = n => (self.__zbLamN || {})[n] || n, colAt = [], rlAt = [], lineAt = [], rsAt = [], depth = () => d.rt.scope.filter(sc => /^function /.test(sc.$name || '')).length;
  // dubina poziva za svaki korak (Alt+↑/↓ preskače korake unutar pozvanih funkcija)
  { const P = steps.push.bind(steps); steps.push = (...a) => { for (const s of a) { if (s.d === undefined) s.d = s.dp !== undefined ? s.dp : depth(); if (TP.map) { s.l = ml(s.l); if (s.r) s.r = s.r.map(x => [ml(x[0]), ...x.slice(1)]); } FS.mark(s); } return P(...a); }; }
  self.__zbRet = (name, val) => {
    name = lamN(String(name).replace(/__zb\d+$/, ''));
    if (name === 'main' || !val || val.v === undefined || self.__zbInner) return;
    const dp = depth(), lm = lamAt(lineAt[dp], colAt[dp]), ln = lm ? lm.l : lineAt[dp];
    if (!ln) return;
    const rs = rsAt[dp] || (rsAt[dp] = []);
    rs.push([ln, name, rs.filter(x => x[0] === ln && x[1] === name).length, fmtv({ value: val.t && (val.t.type === 'pointer' || (d.rt.__zbIsS && d.rt.__zbIsS(val.t) || isStrT(val.t) || d.rt.__zbIsV && d.rt.__zbIsV(val.t))) ? vs(val) : d.rt.makeValueString(val) })]);
    applyEdits();
    const v = ordered(frameVars());
    steps.push({ l: ln, v, o: sinkLen, i: cpos(), r: rs.slice() });
    last = ''; lastV = v;
  };
  // void funkcija završava bez return: korak na zatvorenoj zagradi } pokazuje što je napravila zadnja naredba
  self.__zbEnd = name => {
    const dp = depth(), ln = lineAt[dp], lz = /^__lambda/.test(name) && LMK[ln - 1]; if (lz && !self.__zbInner && steps.length < MAXSTEPS) { const i = lz.findIndex(a => a.c > (colAt[dp] || 0) && !a.l), L = lz[i - 1]; if (L) { posAt[dp] = lineOff[ln - 1] + lz[i].c - 1; if (applyEdits()) { /* promjena iz tablice */ } const v = ordered(frameVars()); steps.push({ l: L.l, v, o: sinkLen, i: cpos(), dp }); last = ''; lastV = v; } return; }
    const b = ln && fnOf(ln); if (!b || name === 'main' || self.__zbInner || steps.length >= MAXSTEPS) return;
    posAt[dp] = lineOff[b[1] - 1] + Math.max(0, lines[b[1] - 1].lastIndexOf('}'));
    let v = ordered(frameVars()); const key = b[1] + '|undefined' + JSON.stringify(v);
    if (b[0] === b[1] && last.replace(/^\d+\|[^[]*/, '') === JSON.stringify(v)) return;
    if (applyEdits()) v = ordered(frameVars());
    steps.push({ l: b[1], v, o: sinkLen, i: cpos(), dp }); last = key; lastV = v;
  };
  const lines = code.split('\n'), srcL = TP.code.split('\n');
  const lamAt = (L, c) => { const A = L && LMK[L - 1]; if (!A) return null; let r = null; for (const a of A) if (a.c <= c) r = a; return r && r.l ? { l: r.l, c: r.o + c - r.c } : null; };
  // mjesta deklaracija u funkcijama: varijabla je u tablici tek kad se njezina deklaracija izvede
  const lineOff = [0]; for (const l of lines) lineOff.push(lineOff[lineOff.length - 1] + l.length + 1);
  const DS = cppDecls(code, TP.code), posAt = [], prevAt = [], scAt = [];
  const lnOf = p => { let a = 0, b = lines.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (lineOff[m] <= p) a = m; else b = m - 1; } return a + 1; };
  const pending = (n, k) => { const P = posAt[k], L = P === undefined ? null : DS.V.get(n); if (!L) return false; let h = false; for (const x of L) if (x.a <= P && P <= x.b) { if (x.e <= P) return false; h = true; } return h; };
  // retci s deklaracijama (debugger ih bez početne vrijednosti preskače) i redak gdje je koja varijabla deklarirana
  const TYPE = '(?:const\\s+|static\\s+|unsigned\\s+|signed\\s+|long\\s+|short\\s+)*(?:int|double|float|char|bool|string|long|short|unsigned|auto|__zbauto|pair|tuple|__zbv\\d+c?)\\b';
  const declAt = new Map(), declLines = new Set();
  let mainLine = 0;
  lines.forEach((ln, i) => {
    const t = stripComments(ln);
    if (!mainLine && /\bmain\s*\(/.test(t)) mainLine = i + 1;
    const m = t.match(new RegExp('^\\s*' + TYPE + '\\s*\\**\\s*(?![\\w\\s*]*\\()(.+?);'));
    if (m) {
      declLines.add(i + 1);
      for (const part of m[1].split(',')) { const n = part.match(/^\s*\**\s*(\w+)/); if (n && !declAt.has(n[1])) declAt.set(n[1], i + 1); }
    }
    for (const f of t.matchAll(new RegExp('\\bfor\\s*\\(\\s*' + TYPE + '\\s+(\\w+)', 'g'))) if (!declAt.has(f[1])) declAt.set(f[1], i + 1);
    // parametri funkcije: deklarirani u retku zaglavlja, redom
    const fh = t.match(new RegExp('^\\s*' + TYPE + '[\\s*&]+\\w+\\s*\\(([^()]*)\\)'));
    if (fh) fh[1].split(',').forEach((p, k) => { const n = p.match(/(\w+)\s*(?:\[\s*\])?\s*$/); if (n && !declAt.has(n[1])) declAt.set(n[1], i + 1 - 1 + k / 100); });
  });
  // blokovi { } po retcima: unutarnji blok retka i funkcija (vanjski blok) kojoj redak pripada
  const blocks = [], stack = [];
  stripComments(code).split('\n').forEach((ln, i) => {
    for (const c of ln.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '')) {
      if (c === '{') stack.push(i + 1);
      else if (c === '}' && stack.length) { const a = stack.pop(); blocks.push([a, i + 1, stack.length]); }
    }
  });
  for (const x of DS.L) declLines.add(lnOf(x));
  const inner = L => blocks.filter(([a, b]) => a <= L && L <= b).sort((x, y) => (x[1] - x[0]) - (y[1] - y[0]))[0];
  const fnOf = L => blocks.find(([a, b, dpt]) => dpt === 0 && a <= L && L <= b);
  const order = new Map(), key = x => x[2] + '\u0000' + x[0];
  const ordered = list => {
    const da = x => declAt.get(x[0].replace(/^\*/, '')) || 1e9;
    const fresh = list.filter(x => !order.has(key(x))).sort((x, y) => da(x) - da(y));
    for (const x of fresh) order.set(key(x), order.size);
    return list.sort((x, y) => order.get(key(x)) - order.get(key(y)));
  };
  // varijable po okvirima poziva: globalne i main bez oznake, ostale funkcije s imenom (rekurzija: f #2 …)
  const frameVars = () => {
    const res = [], inst = {}; let fk = 0;
    let label = '', cur = null;
    // ime varijable (ili elementa niza) na koju pokazivač pokazuje
    const names = new Map(), shown = new Set(), vecs = new Set();
    for (const sc of d.rt.scope) for (const n of Object.keys(sc.variables)) { const o = sc.variables[n]; if (o && typeof o === 'object' && 'v' in o) { names.set(o, n); if (o.t && o.t.type === 'class' && o.v && typeof o.v === 'object' && !names.has(o.v)) names.set(o.v, n); if (o.v && o.v.target && Array.isArray(o.v.target) && !(ptrNames.has(n) && !own(o) && !(o.v.target.__hp && !o.v.position)) && !names.has(o.v.target)) { names.set(o.v.target, n); if (!ptrNames.has(n) && o.v.target.length && o.v.target[0] && o.v.target[0].t && o.v.target[0].t.type === 'class') o.v.target.forEach((x, i) => { if (!names.has(x)) names.set(x, n + '[' + i + ']'); if (x && x.v && typeof x.v === 'object' && !names.has(x.v)) names.set(x.v, n + '[' + i + ']'); }); } if (o.v && Array.isArray(o.v.a) && d.rt.__zbIsV && d.rt.__zbIsV(o.t)) { names.set(o.v.a, n); vecs.add(o.v.a); o.v.a.forEach((x, i) => { if (x.t.type === 'class') names.set(x, n + '[' + i + ']'); if (x.v && Array.isArray(x.v.a)) { names.set(x.v.a, n + '[' + i + ']'); vecs.add(x.v.a); } }); } } }
    const nameOf = x => { if (names.has(x)) return names.get(x); let c = x, s = ''; while (c && c.v && c.v.__ct) { const u = c.v.__ct; if (KLV && KLV.vt || !KLV) { const k = Object.keys(u.v.members).find(k => u.v.members[k].v === c.v); s = '.' + k + s; } c = u; if (names.has(c.v)) return names.get(c.v) + s; } return x && x.v && names.get(x.v); };
    let dyn = '';
    const show = (n, o) => {
      const t = o.t; dyn = '';
      if (t && t.type === 'pointer' && t.ptrType === 'normal' && o.v && o.v.target && o.v.target.v && o.v.target.v.members) {
        const g = orgP(o.v), tp = topO(o.v.target), hg = g !== o.v && g.target && g.target.__hp; if (tp !== o.v.target) dyn = String(tp.t.name).replace(/^_/, '');
        if (hg && hg.freed) return ['*' + n, '? (oslobođeno)', 'p'];
        if (hg && hg.one && !shown.has(g.target)) { shown.add(g.target); return ['*' + n, fmtv({ value: vs(tp) }), 'h']; }
        if (hg && hg.one && !names.get(g.target)) { const w = names.get(tp.v); return ['*' + n, fmtv({ value: vs(tp) }) + ' &' + (w || '?'), 'p']; }
      }
      // dinamička memorija: vrijednosti se vide uz pokazivač na početak (p[0], p[1] … ili *p)
      const hp = t && t.type === 'pointer' && o.v && o.v.target && o.v.target.__hp;
      if (t && t.type === 'pointer' && o.v && o.v.target && o.v.target.__del) return ['*' + n, '? (izbrisano)', 'p'];
      if (hp && hp.freed) return ['*' + n, '? (oslobođeno)', 'p'];
      if (hp && !o.v.position && names.get(o.v.target) === n && !shown.has(o.v.target)) { shown.add(o.v.target); return [hp.one ? '*' + n : n, fmtv({ value: hp.one ? vs(o.v.target[0]) : vs(o) }), 'h']; }
      if (t && t.type === 'pointer' && (t.ptrType === 'normal' || hp || vecs.has(o.v && o.v.target) || (ptrNames.has(n) && !own(o)))) {
        const nm = refs.has(n) ? n : '*' + n;
        const v = o.v;
        if (!v || v === d.rt.nullPointer.v || v.target === null || v.target === undefined) return [nm, v && v.target === null ? 'NULL' : '?', 'p'];
        if (t.ptrType === 'normal') { const tn = nameOf(v.target); return [nm, fmtv({ value: vs(v.target) }) + ' &' + (tn || '?'), 'p']; }
        const el = v.target[v.position], tn = names.get(v.target);
        return [nm, (el ? fmtv({ value: vs(el) }) : '?') + ' &' + (tn || '?') + (hp && hp.one ? '' : '[' + v.position + ']'), 'p'];
      }
      return [n, fmtv({ value: vs(o) })];
    };
    // primjerak predloška: tipovi predloška (T = double) za stupac Tip
    let bnd = null;
    const flushF = () => { if (cur) for (const [n, o] of cur) { const [nm, val, kind] = show(n, o); res.push(dyn ? [nm, val, label, kind, { ...(bnd || {}), '\u0001': dyn }] : bnd ? [nm, val, label, kind, bnd] : [nm, val, label, kind]); } cur = new Map(); };
    flushF();
    for (const sc of d.rt.scope) {
      const fm = /^function (.+)$/.exec(sc.$name || '');
      if (fm) {
        flushF(); fk++;
        const nm = lamN(STV ? STV.lab(fm[1]) : fm[1].replace(/__zb\d+$/, ''));
        bnd = (TP.binds && TP.binds[fm[1]]) || (STV && STV.binds && STV.binds[fm[1]]) || null;
        inst[nm] = (inst[nm] || 0) + 1;
        label = nm === 'main' ? '' : inst[nm] > 1 ? nm + ' #' + inst[nm] : nm;
      }
      for (const n of Object.keys(sc.variables)) {
        if (/^__cap\d/.test(n)) continue;
        const o = sc.variables[n];
        if (!(o && typeof o === 'object' && 't' in o && 'v' in o)) continue;
        const ty = d.rt.makeTypeString(o.t);
        if (fk && pending(n, fk)) continue;
        if (!ty || /stream$/.test(ty) || /\(/.test(ty) || /\bFILE\b/.test(ty) || /manip/.test(ty) || n === 'endl' || /^(EOF|NULL|RAND_MAX|SEEK_\w+)$/.test(n) || /^__zb/.test(n)) continue;
        cur.set(n, o);
      }
    }
    flushF();
    return res;
  };
  // promjena iz tablice: varijabla po imenu i okviru (funkcija, rekurzija f #2 …)
  const findVar = (name, fn) => {
    const inst = {}; let label = '', hit = null;
    for (const sc of d.rt.scope) {
      const fm = /^function (.+)$/.exec(sc.$name || '');
      if (fm) { const nm = lamN(STV ? STV.lab(fm[1]) : fm[1].replace(/__zb\d+$/, '')); inst[nm] = (inst[nm] || 0) + 1; label = nm === 'main' ? '' : inst[nm] > 1 ? nm + ' #' + inst[nm] : nm; }
      const o = sc.variables[name];
      if ((label === fn || (!fn && sc === d.rt.scope[0])) && o && typeof o === 'object' && 't' in o && 'v' in o) hit = o;
    }
    return hit;
  };
  const setPrim = (o, raw) => {
    // pair / tuple: članovi po redu (first, second ili _0, _1 …), ugniježđeni rekurzivno; ? ostaje
    if (o.t && (o.t === d.rt.__zbPairT || o.t === d.rt.__zbTupT)) {
      const ms = Object.keys(o.v.members), ps = splitList(String(raw));
      ps.forEach((p, i) => { if (i < ms.length && p.trim() !== '?') setPrim(o.v.members[ms[i]], p); });
      return;
    }
    if (isStrT(o.t)) { o.v = { members: {}, a: strChars(d.rt, convVal(raw, 'string')) }; return; }
    if (d.rt.__zbIsV && d.rt.__zbIsV(o.t)) {
      const ps = splitList(String(raw)), a = o.v.a, el = d.rt.__zbVecEl(o.t);
      a.length = Math.min(a.length, ps.length); while (a.length < ps.length) { const x = d.rt.__zbVecDef(el); x.left = true; a.push(x); }
      ps.forEach((p, i) => { if (p.trim() !== '?') setAny(a[i], p); });
      return;
    }
    // struktura: {ime: "Ana", ocjena: 5} (ili samo vrijednosti po redu)
    if (d.rt.__zbIsS && d.rt.__zbIsS(o.t)) {
      const ms = Object.keys(o.v.members), dp = (q, k) => { for (const b of Object.keys(q.v.members)) if (/^_public_./.test(b) && q.v.members[b].v && q.v.members[b].v.members) { const u = q.v.members[b]; if (k in u.v.members) return u.v.members[k]; const r = dp(u, k); if (r) return r; } return null; };
      splitMem(String(raw)).forEach((p, i) => {
        { const kv = /^([\p{L}\p{N}_]+)\s*:\s*([\s\S]*)$/u.exec(p), u = kv && !(kv[1] in o.v.members) && dp(o, kv[1]); if (u) { if (kv[2].trim() !== '?') setAny(u, kv[2]); return; } }
        const kv = /^([\p{L}\p{N}_]+)\s*:\s*([\s\S]*)$/u.exec(p), k = kv && kv[1] in o.v.members ? kv[1] : ms[i], val = kv ? kv[2] : p;
        if (!(k in o.v.members) || val.trim() === '?') return;
        setAny(o.v.members[k], val);
      });
      return;
    }
    if (o.t && o.t.type === 'pointer' && o.t.ptrType === 'array' && o.v && Array.isArray(o.v.target)) return setAny(o, raw);
    const ts = d.rt.makeTypeString(o.t), str = String(raw).trim();
    let x;
    if (/^bool$/.test(ts)) x = convVal(str, 'bool');
    else if (/^(unsigned |signed )?char$/.test(ts)) x = /^-?\d+$/.test(str) ? Number(str) : convVal(str, 'char').charCodeAt(0) || 0;
    else if (/float|double/.test(ts)) x = convVal(str, 'double');
    else if (/int|long|short|char/.test(ts)) x = convVal(str, 'int');
    else throw new Error('Vrijednost tipa ' + ts + ' se ne može mijenjati u tablici.');
    o.v = d.rt.val(o.t, x, true).v;
  };
  // vrijednost bilo kojeg tipa (član strukture može biti polje ili niz znakova)
  const setAny = (o, raw) => {
    if (o.t && o.t.type === 'pointer' && /^\s*(?:NULL|…)?\s*$/.test(raw)) return;
    // pokazivač na strukturu ili jednu vrijednost: mijenja se ono na što pokazuje
    if (o.t && o.t.type === 'pointer' && o.v && o.v.target && (o.t.ptrType === 'normal' || (o.v.target.__hp && o.v.target.length === 1))) return setAny(Array.isArray(o.v.target) ? o.v.target[o.v.position] : o.v.target, raw);
    if (o.t && o.t.type === 'pointer' && o.t.ptrType === 'array' && o.v && Array.isArray(o.v.target)) {
      const arr = o.v.target;
      if (d.rt.isCharType(o.t.eleType) && !/^\s*\[/.test(raw)) {
        const str = String(raw).trim().replace(/^"([\s\S]*)"$/, '$1');
        if (str.length >= arr.length) throw new Error('Tekst je predug za niz od ' + arr.length + ' znakova.');
        for (let i = 0; i < arr.length; i++) arr[i].v = i < str.length ? str.charCodeAt(i) : 0;
        return;
      }
      splitList(String(raw)).forEach((p, i) => { if (i < arr.length && p.trim() !== '?') setAny(arr[i], p); });
      return;
    }
    setPrim(o, raw);
  };
  const applyEdits = () => {
    let any = false;
    for (const e of editsAt(steps.length)) {
      e.done = true; any = true;
      const base = e.n.replace(/^\*/, ''), o = findVar(base, e.f);
      if (!o) { editFail(e, 'Varijabla ' + e.n + ' u tom koraku ne postoji.'); continue; }
      try {
        const t = o.t;
        if (t && t.type === 'pointer' && (t.ptrType === 'normal' || e.n[0] === '*' || (ptrNames.has(base) && !own(o) && !(o.v && o.v.target && o.v.target.__hp)))) {
          const v = o.v;
          if (!v || v.target === null || v.target === undefined) throw new Error('Pokazivač ' + base + ' ne pokazuje ni na što.');
          setPrim(t.ptrType === 'normal' ? v.target : v.target[v.position], e.v);
        } else if (t && t.type === 'pointer' && Array.isArray(o.v.target)) {
          const arr = o.v.target, ts = d.rt.makeTypeString(arr[0] ? arr[0].t : t);
          if (/char/.test(ts) && !/^\s*\[/.test(e.v)) {
            const str = String(e.v).trim().replace(/^"([\s\S]*)"$/, '$1');
            if (str.length >= arr.length) throw new Error('Tekst je predug za niz od ' + arr.length + ' znakova.');
            for (let i = 0; i < arr.length; i++) arr[i].v = i < str.length ? str.charCodeAt(i) : 0;
          } else {
            // i višedimenzionalna polja; ? ostaje nepromijenjeno
            const setArr = (a, raw) => splitList(raw).forEach((p, i) => {
              if (i >= a.length || p.trim() === '?') return;
              const x = a[i];
              if (x && x.t && x.t.type === 'pointer' && x.v && Array.isArray(x.v.target) && !/char/.test(d.rt.makeTypeString(x.t))) setArr(x.v.target, p);
              else setAny(x, p);
            });
            setArr(arr, e.v);
          }
        } else setPrim(o, e.v);
      } catch (q) { editFail(e, q && q.message ? q.message : String(q)); }
    }
    return any;
  };
  const mb = blocks.filter(([a, b, dpt]) => dpt === 0 && a >= mainLine).sort((x, y) => x[0] - y[0])[0];
  let last = '', ilLast = null, guard = 0, lastV = [];
  for (;;) {
    if (++guard > MAXSTEPS * 8 || steps.length >= MAXSTEPS) throw { __stop: true };
    const nn = d.nextNode();
    if (nn) {
      const dp = depth();
      // lista inicijalizacije konstruktora ( : a(a), b(b) ): naredba iz pretvorenog retka
      const il = KLV ? ilStmt(lines[nn.sLine - 1] || '', nn.sColumn - 1) : null, ilk = il ? dp + '|' + nn.sLine + '|' + il[0] : null, ilSame = ilk === ilLast; ilLast = ilk;
      // novi poziv funkcije: počinje od njezina zaglavlja
      const sc0 = d.rt.scope.filter(x => /^function /.test(x.$name || ''))[dp - 1]; if (scAt[dp] !== sc0) { scAt[dp] = sc0; lineAt[dp] = undefined; const b = fnOf(nn.sLine); prevAt[dp] = b ? b[0] : nn.sLine; }
      const lm = lamAt(nn.sLine, nn.sColumn - 1), RL = lm ? lm.l : nn.sLine; colAt[dp] = nn.sColumn - 1;
      const pos0 = lineOff[nn.sLine - 1] + (lineAt[dp] === nn.sLine || lm ? nn.sColumn - 1 : 0); posAt[dp] = pos0; posAt.length = prevAt.length = scAt.length = dp + 1;
      if (ilk && !ilSame || /Statement|^Declaration$/.test(nn.type || '') || lineAt[dp] !== nn.sLine || rlAt[dp] !== RL) rsAt[dp] = null; rlAt[dp] = RL;
      lineAt[dp] = nn.sLine; lineAt.length = dp + 1;
      // ostatak istog izraza nakon vraćene vrijednosti (npr. drugi poziv): bez dodatnog koraka
      if (rsAt[dp]) { let r; try { r = d.next(); } catch (x) { if (!x || x.__exit === undefined) throw x; r = { v: x.__exit }; } if (r !== false) { steps.push({ l: 0, v: lastV, o: sinkLen, i: cpos() }); return; } continue; }
      let v = ordered(frameVars()); const prevLine = prevAt[dp];
      // preskočene deklaracije između prethodnog i ovog retka
      if (nn.sLine > prevLine && fnOf(prevLine) === fnOf(nn.sLine)) { let chg = false;
        for (let L = prevLine + 1; L < nn.sLine; L++) {
          if (!declLines.has(L)) continue;
          const b = inner(L);
          if (b && !(b[0] <= nn.sLine && nn.sLine <= b[1])) continue;
          posAt[dp] = lineOff[L - 1]; let sv = ordered(frameVars());
          const key = L + '|undefined' + JSON.stringify(sv);
          if (key !== last) { if (applyEdits()) { sv = ordered(frameVars()); chg = true; } steps.push({ l: L, v: sv, o: sinkLen, i: cpos(), dp }); last = key; lastV = sv; }
        }
        posAt[dp] = pos0; if (chg) v = ordered(frameVars());
      }
      prevAt[dp] = nn.sLine;
      let p;
      const hp = headerParts((lm ? srcL[RL - 1] : lines[nn.sLine - 1]) || ''), col = lm ? lm.c : nn.sColumn - 1;
      if (hp) { const k = hp.findIndex(([a, b]) => col >= a && col <= b); if (k >= 0) p = k; }
      const key = RL + '|' + p + (il ? 'i' + il[0] : '') + JSON.stringify(v);
      // dijelovi iste naredbe u istom retku (npr. cin >> a >> b;) ne dobivaju svoj korak
      const isSt = /Statement|^Declaration$/.test(nn.type || ''), pv = steps[steps.length - 1];
      const same = il && il[2] && ilSame && pv && !pv.r || !isSt && (!il || ilSame) && pv && !pv.r && pv.l === RL && pv.p === p && pv.dp === dp;
      if (key !== last && !same) { const v2 = applyEdits() ? ordered(frameVars()) : v; steps.push({ l: RL, v: v2, o: sinkLen, p, i: cpos(), dp, ...(il ? { il: il[1] } : {}) }); last = RL + '|' + p + (il ? 'i' + il[0] : '') + JSON.stringify(v2); lastV = v2; }
    }
    if (nn) posAt[depth()] = lineOff[nn.sLine - 1] + nn.sColumn - 1;
    let r; try { r = d.next(); } catch (x) { if (!x || x.__exit === undefined) throw x; r = { v: x.__exit }; }
    if (r !== false) {
      steps.push({ l: 0, v: lastV, o: sinkLen, i: cpos() });
      if (r && r.v) out('\n[program je završio s kodom ' + r.v + ']\n');
      return;
    }
  }
}

const PYTRACE = `
import sys, types, json, ast, re
def __zb_run(src, maxsteps, edits_json='[]', seed=None, files=False):
    steps = []
    # datoteke: sadržaj nakon svakog koraka (popis promjena flog) i pročitani dio (frd)
    import builtins, io, os
    flog, frd, fopened, known, base, open0 = [], {}, [], {}, os.getcwd(), builtins.open
    def zenc(n):
        return 'latin-1' if n in __zb_bin else 'utf-8'
    def fall():
        d = {}
        for root, ds, fs in os.walk(base):
            for n in fs:
                p = os.path.join(root, n)
                with open0(p, encoding=zenc(os.path.relpath(p, base)), errors='replace', newline='') as h:
                    d[os.path.relpath(p, base)] = h.read()
        return d
    if files:
        known = fall()
    def fmark(st):
        if not files:
            return st
        for h in fopened:
            try:
                if not h.closed and h.writable():
                    h.flush()
            except Exception:
                pass
        for e in fedits:
            if e['k'] == len(steps):
                fset(e['file'], e['v'])
        now = fall()
        for k in [k for k in known if k not in now]:
            flog.append(['d', k])
            del known[k]
        for k, t in now.items():
            o = known.get(k)
            if o == t:
                continue
            flog.append(['a', k, t[len(o):]] if o and t.startswith(o) else ['s', k, t])
            known[k] = t
        st['f'] = len(flog)
        st['fr'] = dict(frd)
        for h in fopened:
            try:
                if not h.closed and h.writable():
                    n = os.path.relpath(os.path.abspath(h.name), base)
                    with open0(h.name, 'rb') as q:
                        t = q.read()
                    fwd[n] = len(t.decode(zenc(n), 'ignore')) if 'a' in h.mode else len(t[:h.tell()].decode(zenc(n), 'ignore'))
            except Exception:
                pass
        st['fw'] = {k: v for k, v in fwd.items() if k not in frd}
        return st
    fwd = {}
    # promjena sadržaja iz kartice: otvorene datoteke nastavljaju s istog mjesta u novom sadržaju
    def fset(name, t):
        p = os.path.join(base, name)
        try:
            with open0(p, encoding=zenc(name), newline='') as q:
                o = q.read()
        except Exception:
            return
        if o == t:
            return
        L, a, z = min(len(o), len(t)), 0, 0
        while a < L and o[a] == t[a]:
            a += 1
        while z < L - a and o[len(o) - 1 - z] == t[len(t) - 1 - z]:
            z += 1
        def mv(q, w):
            if w and q == len(o):
                return len(t)
            return q if q <= a else q + len(t) - len(o) if q >= len(o) - z else min(q, len(t) - z)
        H = []
        for h in fopened:
            try:
                if not h.closed and os.path.abspath(h.name) == os.path.abspath(p):
                    w = h.writable()
                    H.append((h, mv(len(o.encode(zenc(name))[:h.tell()].decode(zenc(name), 'ignore')) if w else h.zp, w), w))
            except Exception:
                pass
        with open0(p, 'w', encoding=zenc(name), newline='') as q:
            q.write(t)
        for h, q, w in H:
            b = len(t[:q].encode(zenc(name)))
            if w and 'a' in h.mode:
                continue
            io.TextIOWrapper.seek(h, 0, 2)
            io.TextIOWrapper.seek(h, b)
            h.zp = q
        r = os.path.relpath(p, base)
        if r in frd:
            frd[r] = mv(frd[r], False)
        if r in fwd:
            fwd[r] = mv(fwd[r], True)
    class ZT(io.TextIOWrapper):
        def zadd(self, s):
            self.zp += len(s)
            if self.zn is not None:
                frd[self.zn] = self.zp
            return s
        def read(self, *a):
            return self.zadd(super().read(*a))
        def readline(self, *a):
            return self.zadd(super().readline(*a))
        def seek(self, *a):
            p = super().seek(*a)
            if self.zn is not None:
                with open0(self.zq, 'rb') as h:
                    self.zp = len(h.read(p if p < 1 << 40 else 0).decode(zenc(self.zn), 'ignore'))
                frd[self.zn] = self.zp
            return p
    def zopen(file, mode='r', buffering=-1, encoding=None, errors=None, newline=None, closefd=True, opener=None):
        if 'b' in mode or not isinstance(file, (str, os.PathLike)):
            h = open0(file, mode, buffering, encoding, errors, newline, closefd, opener)
            fopened.append(h)
            return h
        if not set(mode) <= set('rwxat+') or len([c for c in mode if c in 'rwxa']) != 1:
            return open0(file, mode)
        h = ZT(open0(file, mode.replace('t', '') + 'b'), encoding or 'utf-8', errors, newline)
        h.mode = mode
        h.zp, h.zn, h.zq = 0, None, os.path.abspath(file)
        if mode.replace('t', '') == 'r':
            h.zn = os.path.relpath(h.zq, base)
            frd[h.zn] = 0
            fwd.pop(h.zn, None)
        elif '+' not in mode:
            frd.pop(os.path.relpath(h.zq, base), None)
        fopened.append(h)
        return h
    edits = json.loads(edits_json)
    fedits = [e for e in edits if 'file' in e]
    edits = [e for e in edits if 'file' not in e]
    ee = [None]
    if seed is not None:
        import random
        random.seed(seed)
    def noq(t):
        o, q, i = [], None, 0
        while i < len(t):
            c = t[i]
            if q:
                o.append(c)
                if c == chr(92) and i + 1 < len(t):
                    o.append(t[i + 1])
                    i += 1
                elif c == q:
                    q = None
            elif c in ('"', "'"):
                q = c
                o.append(c)
            elif c == '?':
                o.append('None')
            else:
                o.append(c)
            i += 1
        return ''.join(o)
    def conv(raw, cur):
        s = str(raw).strip()
        u = s[1:-1] if len(s) >= 2 and s[0] == s[-1] and s[0] in ('"', "'") else s
        if isinstance(cur, bool):
            if u.lower() in ('true', 'istina', 'da', '1'):
                return True
            if u.lower() in ('false', 'laž', 'laz', 'ne', '0'):
                return False
            raise ValueError('„%s” nije logička vrijednost (True/False).' % s)
        if isinstance(cur, int):
            try:
                return int(float(u.replace(',', '.')))
            except ValueError:
                raise ValueError('„%s” nije broj.' % s)
        if isinstance(cur, float):
            try:
                return float(u.replace(',', '.'))
            except ValueError:
                raise ValueError('„%s” nije broj.' % s)
        if isinstance(cur, str):
            return u
        if isinstance(cur, (list, tuple)):
            t = s.strip()
            if not t.startswith(('[', '(')):
                t = '[' + (t if ',' in t else ','.join(t.split())) + ']'
            # ? u popisu: element bez vrijednosti (None), ostaje kakav je bio
            t = noq(t)
            try:
                v = list(ast.literal_eval(t))
            except Exception:
                raise ValueError('„%s” nije popis vrijednosti.' % s)
            ref = [x for x in cur if x is not None]
            out = [(cur[i] if i < len(cur) else None) if x is None else conv(repr(x), cur[i] if i < len(cur) and cur[i] is not None else (ref[0] if ref else x)) for i, x in enumerate(v)]
            if isinstance(cur, list):
                cur[:] = out
                return cur
            return tuple(out)
        # objekt klase iz programa: {x: 1, y: 2} mijenja navedene atribute istog objekta
        if hasattr(cur, '__dict__') and getattr(type(cur), '__module__', None) == '__main__':
            P, d, q, a = [], 0, None, 1
            for i, c in enumerate(s):
                if q:
                    q = None if c == q else q
                elif c in ('"', "'"):
                    q = c
                elif c in '([{':
                    d += 1
                elif c in ')]}':
                    d -= 1
                if (c == ',' and d == 1 and not q) or i == len(s) - 1:
                    P.append(s[a:i])
                    a = i + 1
            nm = {dem(cur, k): k for k in cur.__dict__}
            for p in P:
                k, z, w = p.partition(':')
                k, w = nm.get(k.strip()), w.strip()
                if z and k and w not in ('?', '…', ''):
                    cur.__dict__[k] = conv(w, cur.__dict__[k])
            return cur
        try:
            return ast.literal_eval(s)
        except Exception:
            return s
    def fail(e, msg):
        e['done'] = True
        if ee[0] is None:
            ee[0] = {'n': e['n'], 'f': e['f'], 'k': e['k'], 'msg': msg}
    def apply(frame):
        k = len(steps)
        todo = [e for e in edits if e['k'] == k and not e.get('done')]
        if not todo:
            return
        chain = []
        f = frame
        while f is not None:
            if f.f_code.co_filename == '<zb>' and f.f_code.co_name != '<module>':
                chain.append(f)
            f = f.f_back
        inst = {}
        byl = {}
        for f in reversed(chain):
            fn = qn(f)
            inst[fn] = inst.get(fn, 0) + 1
            byl[fn if inst[fn] == 1 else fn + ' #' + str(inst[fn])] = f
        for e in todo:
            e['done'] = True
            try:
                if e['f'] == '':
                    if e['n'] not in g:
                        raise ValueError('Varijabla %s u tom koraku ne postoji.' % e['n'])
                    g[e['n']] = conv(e['v'], g[e['n']])
                else:
                    f = byl.get(e['f'])
                    loc = f.f_locals if f is not None else {}
                    if e['n'] not in loc:
                        raise ValueError('Varijabla %s u tom koraku ne postoji.' % e['n'])
                    loc[e['n']] = conv(e['v'], loc[e['n']])
                    # Python 3.12: lokalne varijable iz rječnika natrag u okvir
                    import ctypes
                    ctypes.pythonapi.PyFrame_LocalsToFast(ctypes.py_object(f), ctypes.c_int(0))
            except Exception as q:
                fail(e, str(q))
    out = []
    n = [0]
    class W:
        def write(self, s):
            out.append(s)
            n[0] += len(s)
            zb_out(n[0])
            return len(s)
        def flush(self):
            pass
    g = {'__name__': '__main__'}
    skip = (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type, io.IOBase)
    def r(v):
        try:
            s = rq(v)
        except Exception:
            s = '?'
        return s if len(s) <= (6000 if isinstance(v, (list, tuple)) or s.startswith('{') else 80) else s[:77] + '...'
    INST = []
    # privatni atribut __x objekta (Python ga pamti kao _Klasa__x)
    def dem(v, k):
        for c in type(v).__mro__:
            p = '_' + c.__name__.lstrip('_') + '__'
            if k.startswith(p):
                return '__' + k[len(p):]
        return k
    # None (još nema vrijednosti) se u tablici prikazuje kao ?, kao u C-u
    def rq(v, d=0):
        if v is None:
            return '?'
        if d < 20 and type(v) in (list, tuple):
            b = ', '.join(rq(x, d + 1) for x in v)
            return '[' + b + ']' if type(v) is list else '(' + b + (',' if len(v) == 1 else '') + ')'
        if getattr(type(v), '__module__', None) == '__main__' and hasattr(v, '__dict__') and not isinstance(v, (BaseException, type)) and not hasattr(type(v), '__members__'):
            if id(v) in INST or len(INST) > 12:
                return '…'
            INST.append(id(v))
            try:
                return '{' + ', '.join(dem(v, k) + ': ' + rq(x, d + 1) for k, x in v.__dict__.items()) + '}'
            finally:
                INST.pop()
        if d < 20 and type(v) is dict:
            return '{' + ', '.join(rq(k, d + 1) + ': ' + rq(x, d + 1) for k, x in v.items()) + '}'
        if isinstance(v, BaseException):
            return type(v).__name__ + (': ' + str(v) if str(v) else '')
        return repr(v)
    def ok(k, v):
        return not k.startswith('__') and not isinstance(v, skip)
    # naziv metode: Tocka.pomakni
    def qn(f):
        c = f.f_code
        q = getattr(c, 'co_qualname', c.co_name)
        if '<locals>' in q:
            q = q.split('<locals>.')[-1]
        return q
    # self: vrijednost i naziv varijable u kojoj je objekt
    def sw(k, v, lab, fr):
        nm = None
        ds = [g]
        while fr is not None:
            if fr.f_code.co_filename == '<zb>' and fr.f_code.co_name != '<module>':
                ds.append(fr.f_locals)
            fr = fr.f_back
        for d in ds:
            for a, b in list(d.items()):
                if a == 'self' or a.startswith('__'):
                    continue
                if b is v:
                    nm = a
                elif type(b) is list:
                    for i, x in enumerate(b):
                        if x is v:
                            nm = a + '[' + str(i) + ']'
                            break
                if nm:
                    break
            if nm:
                break
        return [k, r(v) + (' &' + nm if nm else ''), lab, 'p']
    def snap(frame):
        vs = [[k, r(v), ''] for k, v in list(g.items()) if ok(k, v) and not (HID and k == HID) and not (ULZ and k == ULZ) and not (STR and k in STR)]
        for c in [x for x in list(g.values()) if isinstance(x, type) and x.__module__ == '__main__' and not hasattr(x, '__members__')]:
            vs += [[dem(c, k) if False else k.replace('_' + c.__name__.lstrip('_') + '__', '__'), r(v), c.__name__] for k, v in list(vars(c).items()) if not (k.startswith('__') and k.endswith('__')) and k != '_abc_impl' and not isinstance(v, skip + (property, staticmethod, classmethod)) and not callable(v)]
        chain = []
        frame0 = frame
        while frame is not None:
            if frame.f_code.co_filename == '<zb>' and frame.f_code.co_name != '<module>' and not (frame.f_code.co_name in HFN):
                chain.append(frame)
            frame = frame.f_back
        inst = {}
        for f in reversed(chain):
            fn = qn(f)
            inst[fn] = inst.get(fn, 0) + 1
            lab = fn if inst[fn] == 1 else fn + ' #' + str(inst[fn])
            vs += [sw(k, v, lab, frame0) if k == 'self' and '.' in fn else [k, r(v), lab] for k, v in list(f.f_locals.items()) if ok(k, v) and k != '__class__']
        return vs
    class Stop(Exception):
        pass
    # petlja u jednom retku (for i in range(3): s += i): zaglavlje i tijelo su zasebni koraci;
    # tijelo dobiva prividni broj retka OFF + redak (Pyodide ne javlja pojedine instrukcije)
    OFF = 1000000
    one = set()
    tree = None
    try:
        tree = ast.parse(src)
        for nd in ast.walk(tree):
            if isinstance(nd, (ast.For, ast.While)) and nd.body and nd.body[0].lineno == nd.lineno:
                one.add(nd.lineno)
                for st in nd.body:
                    if st.lineno != nd.lineno:
                        continue
                    for x in ast.walk(st):
                        if getattr(x, 'lineno', None) == nd.lineno:
                            x.lineno += OFF
                            if getattr(x, 'end_lineno', None) is not None and x.end_lineno < x.lineno:
                                x.end_lineno += OFF
    except Exception:
        tree = None
    def L(x):
        return x - OFF if x is not None and x >= OFF else x
    # pomoćna funkcija rijec() iz prijevoda (čitanje do razmaka): bez koraka i bez varijable rijeci
    HID = 'rijeci' if 'def rijec():' in src and 'rijeci = input().split()' in src else (re.search(r'^def word_*\\(\\):[^\\0]*?\\b(words_*) = input\\(\\)\\.split\\(\\)', src, re.M) or [None, None])[1]
    # _ulaz = sys.stdin.read().split() iz prijevoda: popis svih riječi ulaza nije varijabla programa
    ULZ = (re.search(r'^(_ulaz|_input_*) = (?:iter\\()?sys\\.stdin\\.read\\(\\)\\.split\\(\\)', src, re.M) or [None, None])[1]
    # _ulaz, _poz = sys.stdin.read(), 0 iz prijevoda: vjerno čitanje (rijec, redak, znak, slovo, preskoci) bez koraka i varijabli
    STR = re.search(r'^(_ulaz|_input_*), (_poz|_pos_*) = sys\\.stdin\\.read\\(\\), 0', src, re.M)
    STR = STR and STR.groups()
    HFN = set(re.findall(r'^def (rijec|word_*)\\(\\):', src, re.M) if HID else []) | (set(re.findall(r'^def ((?:rijec|redak|znak|slovo|preskoci|word|line|character|letter|skip)_*)\\([^\\n]*\\n    global (?:_poz|_pos)', src, re.M)) if STR else set())
    hl = set()
    if HFN and tree is not None:
        for nd in tree.body:
            if isinstance(nd, ast.FunctionDef) and nd.name in HFN:
                hl.update(range(nd.lineno, (nd.end_lineno or nd.lineno) + 1))
            elif isinstance(nd, ast.Assign) and len(nd.targets) == 1 and getattr(nd.targets[0], 'id', None) == HID and HID:
                hl.add(nd.lineno)
    def ipos():
        if STR and isinstance(g.get(STR[1]), int):
            return g.get(STR[1])
        w = g.get(HID) if HID else None
        return __zb_tokpos(len(w)) if isinstance(w, list) else __zb_inpos()
    # ugrađena funkcija (sorted, list.sort, map, max…) koja zove korisničku funkciju: cijeli poziv je jedan korak
    quiet = [0]
    def prof(frame, ev, arg):
        if frame.f_code.co_filename != '<zb>':
            return
        if ev == 'c_call':
            quiet[0] += 1
        elif ev in ('c_return', 'c_exception') and quiet[0] > 0:
            quiet[0] -= 1
    def dep(f):
        k = 0
        while f is not None:
            if f.f_code.co_filename == '<zb>':
                k += 1
            f = f.f_back
        return k
    def tr(frame, ev, arg):
        if frame.f_code.co_filename != '<zb>':
            return None
        if quiet[0]:
            return tr
        if HFN and (frame.f_code.co_name in HFN or (ev == 'line' and frame.f_lineno in hl)):
            return tr
        if ev == 'line':
            if len(steps) >= maxsteps:
                raise Stop()
            rets.pop(id(frame), None)
            apply(frame)
            ln = frame.f_lineno
            st = {'l': L(ln), 'v': snap(frame), 'o': n[0], 'i': ipos(), 'd': dep(frame)}
            if ln >= OFF:
                st['p'] = 1
            elif ln in one:
                st['p'] = 0
            steps.append(fmark(st))
        elif ev == 'return' and arg is not None and not frame.f_code.co_name.startswith('<'):
            # vraćena vrijednost: korak na retku poziva, poziv zamijenjen vrijednošću
            c = frame.f_back
            if c is not None and c.f_code.co_filename == '<zb>':
                if len(steps) >= maxsteps:
                    raise Stop()
                fn, ln = frame.f_code.co_name, L(c.f_lineno)
                rs = rets.setdefault(id(c), [])
                rs.append([ln, fn, sum(1 for x in rs if x[0] == ln and x[1] == fn), r(arg)])
                apply(c)
                steps.append(fmark({'l': ln, 'v': snap(c), 'o': n[0], 'i': ipos(), 'r': list(rs), 'd': dep(c)}))
        return tr
    rets = {}
    old = sys.stdout
    sys.stdout = W()
    err = None
    if files:
        builtins.open = zopen
    try:
        code = compile(tree if tree is not None else src, '<zb>', 'exec')
        sys.settrace(tr)
        sys.setprofile(prof)
        try:
            exec(code, g)
        finally:
            sys.setprofile(None)
            sys.settrace(None)
    except Stop:
        err = 'Zaustavljeno nakon %d koraka (možda beskonačna petlja?).' % maxsteps
    except SyntaxError as e:
        err = 'SyntaxError (redak %s): %s' % (e.lineno, e.msg)
    except BaseException as e:
        tb = e.__traceback__
        line = None
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == '<zb>':
                line = L(tb.tb_lineno)
            tb = tb.tb_next
        err = ('Redak %s: ' % line if line else '') + type(e).__name__ + ': ' + str(e)
    finally:
        sys.stdout = old
        builtins.open = open0
    steps.append(fmark({'l': 0, 'v': snap(None), 'o': n[0], 'i': ipos()}))
    for h in fopened:
        try:
            h.close()
        except Exception:
            pass
    for e in edits:
        if not e.get('done') and e['k'] < len(steps):
            fail(e, 'Varijabla %s u tom koraku ne postoji.' % e['n'])
    return json.dumps({'steps': steps, 'out': ''.join(out), 'err': err, 'ee': ee[0], 'fl': flog})
`;
async function tracePy(code, input, seed) {
  await loadPy();
  const lines = inLines(input), n = input.replace(/\r/g, '').length;
  let at = 0;
  pyFsIn(code);
  py.setStdin({ stdin: () => { if (!lines.length) return undefined; const l = lines.shift(); at = inPos = Math.min(n, at + l.length + 1); cvPoll(); return l; }, autoEOF: true });
  const g = py.globals.get('dict')();
  try {
    g.set('zb_out', k => { CV.n = k; });
    g.set('__zb_inpos', () => at);
    g.set('__zb_tokpos', rem => tokPos(input, at, rem));
    py.runPython(PYTRACE, { globals: g });
    py.runPython('__zb_bin = set(' + JSON.stringify([...FS.bin]) + ')', { globals: g });
    g.set('__zb_src', code);
    g.set('__zb_ed', JSON.stringify([...EDITS.map(e => ({ k: e.k, n: e.n, f: e.f, v: e.v })), ...FS.ed]));
    const R = JSON.parse(py.runPython('__zb_run(__zb_src, ' + MAXSTEPS + ', __zb_ed, ' + (seed >>> 0) + ', ' + (FS.used ? 'True' : 'False') + ')', { globals: g }));
    FS.log = R.fl; if (R.err) R.err = pyErrno(R.err);
    return R;
  } finally { g.destroy && g.destroy(); }
}


/* ---------- Croatian pseudocode (translated to JavaScript, line by line) ---------- */
// neinicijalizirana varijabla u pseudokodu: prikazuje se kao ?
const UNSET = Object.freeze({ toString: () => '?', valueOf: () => NaN });
// pokazivač (i referenca) u izvođenju: čita i piše varijablu na koju pokazuje
function mkref(get, set, name) {
  return { __ref: true, name, get v() { return get(); }, set v(x) { set(x); }, toString() { return '&' + this.name; } };
}
function mkrefa(arr, i, name, int) {
  if (!Array.isArray(arr) && typeof arr !== 'string') throw new Error('&' + name + '[…]: ' + name + ' nije niz.');
  i = Math.trunc(i);
  return mkref(() => arr[i], v => { arr[i] = int && typeof v === 'number' ? Math.trunc(v) : v; }, name + '[' + i + ']');
}
const isRef = x => !!(x && typeof x === 'object' && x.__ref);
// vrijednost u tablici: *p | 5 &a
function refShow(x, fmt) { let v; try { v = x.v; } catch { v = undefined; } return (v === undefined ? '?' : fmt(v)) + ' &' + x.name; }
function pfmt(v) {
  if (isRef(v)) return '&' + v.name;
  if (v === undefined || v === UNSET || Number.isNaN(v)) return '?';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(parseFloat(v.toFixed(10)));
  if (typeof v === 'boolean') return self.ENP ? String(v) : v ? 'istina' : 'laž';
  if (Array.isArray(v)) return '[' + v.map(pfmt).join(', ') + ']';
  // par kao u Pythonu: (4, 'test')
  if (v instanceof ZTuple) return '(' + v.__it.map(x => typeof x === 'string' ? "'" + x + "'" : pfmt(x)).join(', ') + (v.__it.length === 1 ? ',' : '') + ')';
  return String(v);
}
function pnum(v, f) {
  if (v === UNSET) return UNSET;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'string') { const n = Number(v.trim().replace(',', '.')); if (v.trim() === '' || Number.isNaN(n)) throw new Error(f + '("' + v + '"): tekst nije broj.'); return n; }
  return Number(v);
}
function pjoin(a) {
  let s = '';
  for (const x of a.map(pfmt)) s += !s || /\s$/.test(s) || /^\s/.test(x) ? x : ' ' + x;
  return s;
}
// pseudokod: p == q i p < q nad parovima i n-torkama uspoređuju član po član
const tcmp = (a, b) => { if (!(a instanceof ZTuple) || !(b instanceof ZTuple)) return a === b ? 0 : a < b ? -1 : 1; for (let i = 0; i < a.__it.length; i++) { const c = tcmp(a.__it[i], b.__it[i]); if (c) return c; } return a.__it.length - b.__it.length; };
function psTup(js, ty) {
  if (!Object.values(ty).some(t => /^(?:arr:)*tup</.test(t))) return js;
  const W = '[\\p{L}_][\\p{L}\\p{N}_]*', O = '(?:__tup\\((?:[^()"\'`]|"(?:[^"\\\\]|\\\\.)*")*\\)|' + W + '(?:\\[[^\\[\\]"\']*\\])*)', is = e => { if (/^__tup\(/.test(e)) return true; const x = new RegExp('^(' + W + ')(.*)$', 'u').exec(e), t = ty[x[1]] || '', n = (x[2].match(/\[/g) || []).length; return new RegExp('^(?:arr:){' + n + '}tup<').test(t); };
  return js.replace(new RegExp('"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|`(?:[^`\\\\]|\\\\.)*`|\\/\\/.*|(?<![\\p{L}\\p{N}_.])(' + O + ')\\s*(===?|!==?|<=|>=|<|>)(?![<>=])\\s*(' + O + ')(?!\\s*[\\p{L}\\p{N}_.(\\[])', 'gu'), (m, a, op, b) => (a && is(a) && is(b) && !(/^__tup/.test(a) && /^__tup/.test(b)) ? '__tcmp(' + a + ', ' + b + ') ' + op + ' 0' : m));
}
const tcp = v => (v instanceof ZTuple ? new ZTuple(v.__it.map(tcp), v.__nm) : v);
// datoteke u pseudokodu: otvorena datoteka ima položaj čitanja ili piše na kraj
class ZPsF { constructor(f, k) { this.f = f; this.k = k; this.cl = false; } get __zbf() { return true; } }
function psRT() {
  const bad = m => { throw new Error(m); }, t0 = n => 'Datoteka „' + n + '” ';
  const F = (d, k, w) => { if (!(d instanceof ZPsF)) bad(w + ': datoteka nije otvorena (nedostaje otvori_datoteku).'); if (d.cl) bad(t0(d.f.n) + 'je već zatvorena.'); if (k === 'r' && !pfInfo(d.k).r) bad(t0(d.f.n) + 'otvorena je za pisanje, a ne za čitanje.'); if (k === 'w' && !pfInfo(d.k).w) bad(t0(d.f.n) + 'otvorena je za čitanje, a ne za pisanje.'); return d.f; };
  const end = f => bad('Nema više podataka u datoteci „' + f.n + '”.'), nm = n => (n === undefined || n === null || String(n) === '' ? bad('Nedostaje naziv datoteke.') : String(n)), no = n => bad(t0(n) + 'ne postoji (dodaj je gumbom +).');
  return {
    __f_otv: (n, k) => { n = nm(n); if (!/^(?:[rwp](?:a|b|ab|ba)?|a|ab|ba|[wp](?:t|tb|bt))$/.test(k || '')) bad(pfBad(k) ? 'otvori_datoteku("' + n + '", …): ' + pfBad(k) + '.' : 'otvori_datoteku("' + n + '", …): način je čitanje, pisanje ili čitanje_pisanje, uz dodatke _nakraj, _odbaci i _binarna.'); const i = pfInfo(k), f = FS.open(n, { r: i.r, w: i.w, app: i.app, b: i.b, mk: i.app || !i.r || i.t, trunc: i.t || !i.r && !i.app }); return f ? new ZPsF(f, k) : i.r ? no(n) : bad('Datoteku „' + n + '” nije moguće otvoriti.'); },
    __f_zat: d => { F(d, '', 'zatvori'); d.cl = true; },
    __f_ul: (d, h, z) => { // z: iza broja se čita znak, pa broj staje na prvom znaku koji nije njegov (15;1.5)
      const f = F(d, 'r', 'ulaz'), re = /\S+/g; re.lastIndex = f.pos; const m = re.exec(f.nd.t); if (!m) { FS.at(f, f.nd.t.length); end(f); }
      if (h === 'c') { FS.at(f, m.index + 1); return m[0][0]; }
      if (z && (h === 'i' || h === 'f')) { const q = (h === 'i' ? /^[-+]?\d+/ : /^[-+]?\d+(?:\.\d+)?/).exec(m[0]); if (q) m[0] = q[0]; }
      const t = m[0], num = /^[-+]?\d+([.,]\d+)?$/.test(t); FS.at(f, m.index + t.length);
      if (h === 's') return t;
      if (h === 'b') return /^(istina|true|da|1)$/i.test(t) || (/^(laž|laz|false|ne|0)$/i.test(t) ? false : bad('Podatak „' + t + '” u datoteci „' + f.n + '” nije logička vrijednost.'));
      if ((h === 'i' || h === 'f') && !num) bad('Podatak „' + t + '” u datoteci „' + f.n + '” nije ' + (h === 'i' ? 'cijeli' : 'decimalni') + ' broj.');
      const n = Number(t.replace(',', '.')); return !num ? t : h === 'i' ? Math.trunc(n) : n;
    },
    __f_pom: (d, p) => { const f = F(d, '', 'pomakni'); FS.at(f, Math.max(0, Math.min(f.nd.t.length, Math.trunc(p)))); }, __f_kra: d => { const f = F(d, '', 'pomakni_na_kraj'); FS.at(f, f.nd.t.length); }, __f_pol: d => F(d, '', 'položaj').pos,
    __f_ost: d => { const f = F(d, 'r', 'ostatak'), r = f.nd.t.slice(f.pos); FS.at(f, f.nd.t.length); return r; },
    // redak(d); redak(d, ";"): tekst do znaka ; (bez početnih razmaka)
    __f_red: (d, g) => { const f = F(d, 'r', 'redak'), t = f.nd.t; if (g !== undefined) { let p = f.pos; while (p < t.length && /\s/.test(t[p])) p++; if (p >= t.length) end(f); const i = t.indexOf(String(g), p); FS.at(f, i < 0 ? t.length : i + String(g).length); return t.slice(p, i < 0 ? t.length : i); } if (f.pos >= t.length) end(f); const i = t.indexOf('\n', f.pos), r = t.slice(f.pos, i < 0 ? t.length : i); FS.at(f, i < 0 ? t.length : i + 1); return r; },
    __f_znk: d => { const f = F(d, 'r', 'sljedeći_znak'); if (f.pos >= f.nd.t.length) end(f); FS.at(f, f.pos + 1); return f.nd.t[f.pos - 1]; },
    __f_imu: d => { const f = F(d, 'r', 'ima_ulaza'); return /\S/.test(f.nd.t.slice(f.pos)); },
    __f_imr: d => { const f = F(d, 'r', 'ima_redaka'); return f.pos < f.nd.t.length; }, __f_imz: d => { const f = F(d, 'r', 'ima_znakova'); return f.pos < f.nd.t.length; },
    __f_ispis: (d, ...a) => { const s = a.map(pfmt).join(''), f = F(d, 'w', 'ispis'); if (s) FS.put(f, s); }, __f_izlaz: (d, ...a) => FS.put(F(d, 'w', 'izlaz'), pjoin(a) + '\n'),
    __f_pos: n => FS.m.has(FS.name(nm(n))), __f_sad: n => { n = nm(n); const f = FS.open(n, { r: true }); if (!f) no(n); FS.at(f, f.nd.t.length); return f.nd.t; },
    __f_del: n => { n = nm(n); if (!FS.del(n)) no(n); }, __f_ren: (a, b) => { a = nm(a); if (!FS.ren(a, nm(b))) no(a); }
  };
}
function pseudoRT(input) {
  // strukture u pseudokodu: razredi s imenom strukture (tablica varijabli prikazuje ime tipa)
  const SD = {};
  const sdef = (t, size) => { if (/^arr:/.test(t)) { const n = (size || [])[0] || 0; return Array.from({ length: n }, () => sdef(t.slice(4), (size || []).slice(1))); } const m = t.match(/^st:(.+)$/); return m ? snew(m[1]) : t === 'string' || t === 'char' ? '' : t === 'bool' ? false : 0; };
  const scp = v => (Array.isArray(v) ? v.map(scp) : v && v.constructor && v.constructor.__zbS ? Object.assign(new v.constructor(), Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scp(x)]))) : v);
  function snew(name, ...a) {
    const C = SD[name]; if (!C) throw new Error('Nepoznata struktura „' + name + '”.');
    const o = new C();
    C.__zbS.forEach((f, i) => { o[f.n] = i < a.length ? scp(a[i]) : sdef(f.t, f.size); });
    return o;
  }
  const all = [...input.replace(/\r/g, '').matchAll(/\S+/g)], toks = all.map(m => m[0]); let lnPos = 0;
  let ucP = null; const ucT = input.replace(/\r/g, ''), UCR = self.ZObl.psRd({ get buf() { const L = all[all.length - toks.length - 1]; return ucT.slice(ucP && ucP[1] === toks.length ? ucP[0] : Math.max(lnPos, L ? L.index + L[0].length : 0)); }, set buf(b) { const p = ucT.length - b.length; while (toks.length && all[all.length - toks.length].index < p) toks.shift(); ucP = [p, toks.length]; inPos = lnPos = p; }, more() { if (self.__zbNeed) throw self.__zbNeed; return false; } });
  return Object.assign({
    __in: h => {
      if (h === 'l') { // redak(): cijeli redak; ostatak retka iza zadnjeg pročitanog podatka preskače se ako je prazan
        const T = input.replace(/\r/g, ''), L = all[all.length - toks.length - 1]; let p = Math.max(lnPos, L ? L.index + L[0].length : 0); const e = /^[ \t]*\n/.exec(T.slice(p)); if (p && p !== lnPos && e) p += e[0].length;
        if (p >= T.length && self.__zbNeed) throw self.__zbNeed; if (p >= T.length) throw new Error('Nema više ulaznih podataka (dopiši ih u polje Ulaz).');
        const q = T.indexOf('\n', p), z = q < 0 ? T.length : q; lnPos = Math.min(z + 1, T.length); while (toks.length && all[all.length - toks.length].index < z) toks.shift(); inPos = lnPos; return T.slice(p, z);
      }
      if (!toks.length && self.__zbNeed) throw self.__zbNeed;
      if (!toks.length) throw new Error('Nema više ulaznih podataka (dopiši ih u polje Ulaz).');
      const t = toks.shift(), num = /^[-+]?\d+([.,]\d+)?$/.test(t), m = all[all.length - toks.length - 1];
      inPos = m.index + t.length;
      if (h === 's') return t;
      if (h === 'b') {
        const w = t.toLowerCase();
        if (/^(istina|true|da|1)$/.test(w)) return true;
        if (/^(laž|laz|false|ne|0)$/.test(w)) return false;
        throw new Error('Ulaz „' + t + '” nije logička vrijednost (istina ili laž).');
      }
      if (h === 'i' || h === 'f') {
        if (!num) throw new Error('Ulaz „' + t + '” nije ' + (h === 'i' ? 'cijeli' : 'decimalni') + ' broj.');
        const n = Number(t.replace(',', '.'));
        return h === 'i' ? Math.trunc(n) : n;
      }
      return num ? Number(t.replace(',', '.')) : t;
    },
    // ima_ulaza(): ima li još podataka u polju Ulaz (kao while (cin >> x))
    ima_ulaza: () => toks.length > 0,
    __ucs: (...a) => UCR.get('s', ...a), __uci: (...a) => UCR.get('i', ...a), __ucd: (...a) => UCR.get('d', ...a), __ucc: (...a) => UCR.get('c', ...a), __ucn: UCR.n, __ucb: self.ZObl.baza, oblik: self.ZObl.fmt,
    ...psRT(),
    // ponovi("*", 3) → "***"
    ponovi: (c, n) => pfmt(c).repeat(Math.max(0, Math.trunc(n))),
    __ci: v => (typeof v === 'number' ? Math.trunc(v) : v),
    // eksplicitne pretvorbe: cijeli(), decimalni(), znakovi(), logički(), znak()
    __int: v => { const n = pnum(v, 'cijeli'); return n === UNSET ? n : Math.trunc(n); },
    Number: v => pnum(v, 'decimalni'),
    String: v => pfmt(v),
    Boolean: v => typeof v === 'string' ? /^(istina|true|da|1)$/i.test(v.trim()) || (!/^(laž|laz|false|ne|0|)$/i.test(v.trim()) && (() => { throw new Error('logički("' + v + '"): nije logička vrijednost.'); })()) : !!(v && v !== UNSET && !Number.isNaN(v)),
    __chr: v => (typeof v === 'number' ? String.fromCharCode(v) : pfmt(v).charAt(0)),
    __mkref: mkref, __mkrefa: mkrefa,
    // neinicijalizirana varijabla: nasumična vrijednost (kao "smeće" u memoriji)
    __dekl: h => (h === 'b' ? false : h === 's' ? '' : UNSET),
    __arrd: (h, ...d) => { const mk = k => Array.from({ length: Math.max(0, Math.trunc(d[k] || 0)) }, () => (k + 1 < d.length ? mk(k + 1) : UNSET)); return mk(0); },
    __arr: (def, ...d) => { const mk = k => Array.from({ length: Math.max(0, Math.trunc(d[k] || 0)) }, () => (k + 1 < d.length ? mk(k + 1) : scp(tcp(def)))); return mk(0); },
    // strukture: __defstruct("Ime", polja), __new("Ime", vrijednosti po redu polja), __copy(x) kopija vrijednosti
    __defstruct: (name, fields) => { const C = ({ [name]: class {} })[name]; C.__zbS = fields; SD[name] = C; },
    __new: snew, __copy: scp, __pcopy: scp,
    // par: (a, b); pridruživanje kopira par
    __tup: (...a) => new ZTuple(a), __tcp: tcp, __tcmp: tcmp,
    // početne vrijednosti polja: {1, 2, 3}; ostatak je 0 (kao u C-u); bez veličine polje dobiva duljinu popisa
    __init: (a, v, int) => {
      const put = (t, s) => { if (!Array.isArray(s)) s = []; if (t.length === 0) t.length = s.length; if (s.length > t.length) throw new Error('Previše početnih vrijednosti polja (' + s.length + ' > ' + t.length + ').');
        for (let i = 0; i < t.length; i++) { if (Array.isArray(t[i])) put(t[i], s[i] || []); else if (i < s.length) t[i] = int && typeof s[i] === 'number' ? Math.trunc(s[i]) : s[i]; else if (t[i] === UNSET) t[i] = 0; } };
      if (a.length === 0) { for (let i = 0; i < v.length; i++) a.push(Array.isArray(v[i]) ? [] : UNSET); }
      put(a, v); return a;
    },
    __izlaz: (...a) => out(pjoin(a) + '\n'),
    // ispis: kao izlaz, ali bez prelaska u novi red
    // ispis: dijelovi jedan do drugoga (razmak samo gdje je napisan); izlaz: razmak između dijelova i novi red
    __ispis: (...a) => out(a.map(pfmt).join('')),
    __div: (a, b) => { if (b === 0) throw new Error('Dijeljenje s nulom (DIV).'); return Math.trunc(a / b); },
    __fdiv: (a, b) => { if (b === 0) throw new Error('Dijeljenje s nulom (//).'); return Math.floor(a / b); },
    __pmod: (a, b) => { if (b === 0) throw new Error('Dijeljenje s nulom (%).'); return ((a % b) + b) % b; }
  }, PFN);
}
function pseudoErr(x, js) {
  if (x instanceof SyntaxError || (x && x.loc)) {
    let line = x.loc && x.loc.line;
    if (!line) { try { if (!self.acorn) importScripts('acorn.js'); acorn.parse(js, { ecmaVersion: 'latest' }); } catch (e) { line = e.loc && e.loc.line; } }
    return (line ? 'Redak ' + line + ': ' : '') + 'neispravan zapis pseudokoda.';
  }
  const m = String(x && x.message).match(/^(.+) is not defined$/);
  if (m) return 'Nepoznato ime „' + m[1] + '” (varijabla još nema vrijednost ili je krivo napisana).';
  if (/is not a function/.test(String(x && x.message))) return 'Nepoznata funkcija: ' + String(x.message).replace(/ is not a function.*/, '') + '.';
  return x && x.message ? x.message : String(x);
}
function runPseudo(code, input) {
  if (pDyn(code)) { try { runCpp(self.ZDyn.runSrc(code), input, true); } catch (x) { throw pDynErr(x); } return; }
  const js = ZTip.narrow(ptrRuntime(psTup(pseudo2js(ZTip.narrowCast(code, 'pseudo')), pseudoTypes(code)), pseudoTypes(code)), code, 'pseudo'), R = pseudoRT(input), names = Object.keys(R);
  try { new Function(...names, '"use strict";\n' + js)(...names.map(n => R[n])); }
  catch (x) { if (x && x.__need) throw x; throw new Error(pseudoErr(x, js)); }
}


/* ---------- provjera sintakse ----------
   rezultat: [{ l: redak (od 1), c: stupac (od 0), c2: kraj oznake ili undefined, msg: poruka na hrvatskom }] */
const Q = x => '„' + x + '”';
// zagrade i navodnici (svi jezici); komentari i nizovi se preskaču
function chkBrackets(code, lang) {
  const PY = lang === 'py', st = [], pairs = { ')': '(', ']': '[', '}': '{' };
  let l = 1, c = 0;
  for (let i = 0; i < code.length; i++, c++) {
    const ch = code[i], nx = code[i + 1];
    if (ch === '\n') { l++; c = -1; continue; }
    if (PY && ch === '#') { while (i + 1 < code.length && code[i + 1] !== '\n') { i++; c++; } continue; }
    if (!PY && ch === '/' && nx === '/') { while (i + 1 < code.length && code[i + 1] !== '\n') { i++; c++; } continue; }
    if (!PY && ch === '/' && nx === '*') {
      const l0 = l, c0 = c; i += 2; c += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) { if (code[i] === '\n') { l++; c = 0; } else c++; i++; }
      if (i >= code.length) return { l: l0, c: c0, c2: c0 + 2, msg: 'Komentar nije zatvoren (nedostaje ' + Q('*/') + ').' };
      i++; c++; continue;
    }
    // JavaScript: regularni izraz /…/ (iza operatora, zagrade, zareza ili return)
    if (lang === 'js' && ch === '/' && nx !== '/' && nx !== '*' && /(^|[(,=:\[!&|?{};+\-*%<>~^]|\breturn|\btypeof|\bcase)\s*$/.test(code.slice(Math.max(0, i - 12), i))) {
      let k = i + 1, cls = false;
      for (; k < code.length && code[k] !== '\n'; k++) { const q = code[k]; if (q === '\\') { k++; continue; } if (q === '[') cls = true; else if (q === ']') cls = false; else if (q === '/' && !cls) break; }
      if (k < code.length && code[k] === '/') { c += k - i; i = k; continue; }
    }
    if (ch === '"' || ch === "'" || (ch === '`' && lang === 'js')) {
      if (PY && code.slice(i, i + 3) === ch.repeat(3)) {
        const l0 = l, c0 = c, e = code.indexOf(ch.repeat(3), i + 3);
        if (e < 0) return { l: l0, c: c0, c2: c0 + 3, msg: 'Višeredni niz znakova nije zatvoren (nedostaje ' + Q(ch.repeat(3)) + ').' };
        for (; i < e + 2; i++) { if (code[i] === '\n') { l++; c = 0; } else c++; }
        continue;
      }
      const l0 = l, c0 = c; i++; c++;
      while (i < code.length && code[i] !== ch && (code[i] !== '\n' || ch === '`')) { if (code[i] === '\\') { i++; c++; } if (code[i] === '\n') { l++; c = 0; } else c++; i++; }
      if (i >= code.length || code[i] === '\n') {
        if (code[i] === '\n') { i--; c--; }
        return { l: l0, c: c0, c2: c0 + 1, msg: (ch === "'" && !PY && lang !== 'js' && lang !== 'pseudo' ? 'Znak nije zatvoren (nedostaje ' + Q("'") + ').' : 'Niz znakova nije zatvoren (nedostaje ' + Q(ch) + ').') };
      }
      continue;
    }
    if ('([{'.includes(ch)) st.push({ ch, l, c });
    else if (')]}'.includes(ch)) {
      const top = st.pop();
      if (!top) return { l, c, c2: c + 1, msg: 'Zatvorena zagrada ' + Q(ch) + ' nema otvorenu zagradu.' };
      if (top.ch !== pairs[ch]) {
        const want = { '(': ')', '[': ']', '{': '}' }[top.ch];
        // otvorena zagrada iz ranijeg retka: greška je ondje (zagrada nije zatvorena)
        if (top.l < l) return { l: top.l, c: top.c, c2: top.c + 1, msg: 'Zagrada ' + Q(top.ch) + ' nije zatvorena (nedostaje ' + Q(want) + ').' };
        return { l, c, c2: c + 1, msg: 'Očekivana je zagrada ' + Q(want) + ', a ne ' + Q(ch) + '.' };
      }
    }
  }
  if (st.length) { const t = st[st.length - 1]; return { l: t.l, c: t.c, c2: t.c + 1, msg: 'Zagrada ' + Q(t.ch) + ' nije zatvorena (nedostaje ' + Q({ '(': ')', '[': ']', '{': '}' }[t.ch]) + ').' }; }
  return null;
}
// redak bez ; u C-u, C++-u, Javi i C#-u: naredba završava na kraju retka, a sljedeći redak ne nastavlja izraz
function chkSemi(code) {
  const L = maskC(code).split('\n');
  const isCont = t => /^([.?:+\-*\/%&|^=<>,)\]{]|&&|\|\||else\b|catch\b|finally\b|while\s*\(.*\)\s*;)/.test(t);
  for (let i = 0; i < L.length; i++) {
    const t = L[i].trim();
    if (!t || /^#/.test(t) || /^@/.test(t) || /[;{},:(\[]$/.test(t) || /[+\-*\/%=&|<>?^!.]$/.test(t) && !/(\+\+|--)$/.test(t)) continue;
    if (/^(else|do|try|finally)$/.test(t)) continue;
    if (/^(if|for|foreach|while|switch|catch|using|lock|fixed)\s*\(/.test(t) && /\)$/.test(t)) continue;
    if (/^(else\s+if)\s*\(/.test(t) && /\)$/.test(t)) continue;
    // zaglavlje funkcije, klase ili prostora imena (sljedeći redak je {)
    let j = i + 1; while (j < L.length && !L[j].trim()) j++;
    const nx = j < L.length ? L[j].trim() : '';
    if (isCont(nx) || /^\{/.test(nx)) continue;
    if (/^(public|private|protected|static|class|interface|enum|namespace|struct|abstract|final|sealed|internal)\b/.test(t) && !/=/.test(t)) continue;
    if (/\)\s*(const\s*)?(throws\s+[\w.,\s]+)?$/.test(t) && /^[\w<>\[\],.\s*&]+\s+[\w]+\s*\(/.test(t) && !/^(return|new)\b/.test(t)) continue;
    // lambda ili inicijalizacija koja se nastavlja
    if (/=>$/.test(t)) continue;
    return { l: i + 1, c: L[i].replace(/\s+$/, '').length - 1, c2: L[i].replace(/\s+$/, '').length, msg: 'Nedostaje ' + Q(';') + ' na kraju naredbe.' };
  }
  return null;
}
const tokEnd = (line, c) => { const m = line.slice(c).match(/^([\p{L}\p{N}_$]+|\S)/u); return c + (m ? m[0].length : 1); };
// poruka parsera JavaScripta (acorn) na hrvatskom
function hrAcorn(e, src) {
  const m = String(e.message).replace(/\s*\(\d+:\d+\)$/, ''), at = src.slice(e.pos, e.pos + 20).match(/^([\p{L}\p{N}_$]+|\S)/u), tk = at ? at[0] : '';
  if (/^Unexpected token/.test(m)) return tk ? 'Neočekivano ' + Q(tk) + '.' : 'Kod je nepotpun (nešto nedostaje na kraju).';
  if (/^Unterminated string/.test(m) || /^Unterminated template/.test(m)) return 'Niz znakova nije zatvoren (nedostaje navodnik).';
  if (/^Unterminated comment/.test(m)) return 'Komentar nije zatvoren (nedostaje ' + Q('*/') + ').';
  if (/^Unexpected character/.test(m)) return 'Nedopušten znak ' + Q(tk) + '.';
  if (/^Identifier '(.+)' has already been declared/.test(m)) return 'Ime ' + Q(m.match(/'(.+)'/)[1]) + ' je već deklarirano.';
  if (/^Assigning to rvalue|^Invalid left-hand side/.test(m)) return 'Lijeva strana pridruživanja nije varijabla.';
  if (/^Unexpected keyword '(.+)'|^The keyword '(.+)' is reserved|^Unexpected reserved word/.test(m)) return 'Ključna riječ ' + Q(tk) + ' ovdje nije dopuštena.';
  if (/^Invalid number|^Identifier directly after number/.test(m)) return 'Neispravan broj.';
  if (/'return' outside of function/.test(m)) return Q('return') + ' izvan funkcije.';
  if (/^Unexpected end of input|^Unexpected EOF/.test(m)) return 'Kod je nepotpun (nešto nedostaje na kraju).';
  if (/^Unsyntactic (break|continue)/.test(m)) return Q(m.match(/(break|continue)/)[1]) + ' izvan petlje.';
  if (/^Duplicate constructor in the same class/.test(m)) return 'Klasa može imati samo jedan konstruktor.';
  if (/^Deleting local variable in strict mode/.test(m)) return 'Naredba ' + Q('delete') + ' ne briše varijable, nego članove objekta.';
  if (/^let is disallowed as a lexically bound name|^Binding (\S+) in strict mode|^Argument name clash/.test(m)) return /clash/.test(m) ? 'Dva parametra imaju isto ime.' : 'Riječ ' + Q(tk) + ' ne može biti ime varijable.';
  if (/^Undefined label/.test(m)) return 'Oznaka ' + Q(tk) + ' ne postoji.';
  if (/^Multiple default clauses/.test(m)) return Q('default') + ' smije biti samo jedan.';
  if (/^Missing catch or finally clause/.test(m)) return 'Iza ' + Q('try') + ' treba ' + Q('catch') + ' ili ' + Q('finally') + '.';
  if (/^(?:Complex binding patterns|Missing initializer)|const declaration/.test(m)) return 'Konstanta mora imati početnu vrijednost.';
  if (/^Invalid regular expression/.test(m)) return 'Neispravan regularni izraz.';
  if (/^Cannot use keyword 'await'|await/.test(m)) return Q('await') + ' se piše samo u funkciji s oznakom async.';
  if (/^'?super'? |^super\(\)/.test(m)) return Q('super') + ' se piše samo u metodi izvedene klase.';
  if (/^Private field '(.+?)' must be declared/.test(m)) return 'Privatni član ' + Q(/'(.+?)'/.exec(m)[1]) + ' nije deklariran u klasi.';
  if (/^Comma is not permitted after the rest element/.test(m)) return 'Iza ... parametra ne može biti drugi.';
  if (/^Expecting Unicode escape|^Bad character escape|^Invalid (?:Unicode|hexadecimal|escape)/i.test(m)) return 'Neispravna oznaka iza znaka ' + Q('\\') + '.';
  return 'Neispravan zapis.';
}
// poruka JSCPP-ova parsera: "line 6 (column 5): … Expected "!=", … but "c" found."
function hrCpp(m, lines) {
  const p = m.match(/line (\d+) \(column (\d+)\)/); if (!p) return null;
  let l = +p[1], c = Math.max(0, +p[2] - 1);
  const f = m.match(/but (end of input|"((?:[^"\\]|\\.)*)") found/), exp = (m.match(/Expected ([\s\S]*?) but /) || [])[1] || '';
  const found = f ? (f[1] === 'end of input' ? null : JSON.parse('"' + f[2] + '"')) : '';
  const wantSemi = /"\;"/.test(exp), wantPar = /"\)"/.test(exp);
  const line = lines[l - 1] || '';
  // greška na početku retka, a prethodni redak nema ; → oznaka na kraju prethodnog retka
  if (wantSemi && found !== null && !line.slice(0, c).trim()) {
    let k = l - 2; while (k >= 0 && !lines[k].trim()) k--;
    if (k >= 0 && !/[;{}]\s*(\/\/.*)?$/.test(lines[k])) { const t = lines[k].replace(/\s*(\/\/.*)?$/, ''); return { l: k + 1, c: Math.max(0, t.length - 1), c2: t.length, msg: 'Nedostaje ' + Q(';') + ' na kraju naredbe.' }; }
  }
  if (found === null) {
    let k = lines.length - 1; while (k > 0 && !lines[k].trim()) k--;
    const t = lines[k].replace(/\s+$/, '');
    return { l: k + 1, c: Math.max(0, t.length - 1), c2: t.length, msg: 'Kod je nepotpun: nedostaje ' + Q('}') + ' ili kraj naredbe.' };
  }
  const tk = (line.slice(c).match(/^([\p{L}\p{N}_]+|\S)/u) || [found])[0];
  if (tk === 'auto' && /\(\s*$|,\s*$/.test(line.slice(0, c))) return { l, c, c2: c + 4, msg: 'Parametar tipa ' + Q('auto') + ' (C++20) EduCodeBoard ne podržava; umjesto njega koristi predložak (template <typename T>).' };
  const msg = wantSemi && wantPar ? 'Neočekivano ' + Q(tk) + ' (možda nedostaje ' + Q(')') + ' ili ' + Q(';') + ').'
    : wantSemi ? 'Neočekivano ' + Q(tk) + ' (možda nedostaje ' + Q(';') + ' ispred).'
    : wantPar ? 'Neočekivano ' + Q(tk) + ' (možda nedostaje ' + Q(')') + ').'
    : 'Neočekivano ' + Q(tk) + '.';
  return { l, c, c2: c + tk.length, msg };
}
// Pythonove poruke SyntaxError na hrvatskom
function hrPy(m) {
  let r;
  if ((r = m.match(/^expected '(.+?)'$/))) return 'Nedostaje ' + Q(r[1]) + (r[1] === ':' ? ' (dvotočka na kraju retka).' : '.');
  if ((r = m.match(/^'(.)' was never closed/))) return 'Zagrada ' + Q(r[1]) + ' nije zatvorena.';
  if ((r = m.match(/^unmatched '(.)'/))) return 'Zatvorena zagrada ' + Q(r[1]) + ' nema otvorenu zagradu.';
  if ((r = m.match(/^closing parenthesis '(.)' does not match opening parenthesis '(.)'/))) return 'Zagrada ' + Q(r[1]) + ' ne odgovara otvorenoj zagradi ' + Q(r[2]) + '.';
  if ((r = m.match(/^expected an indented block after '?(.+?)'? (?:statement )?on line (\d+)/))) return 'Nakon ' + Q(r[1].replace(/ statement$/, '').replace(/^function definition$/, 'def')) + ' (redak ' + r[2] + ') treba uvučeni blok.';
  if (/^expected an indented block/.test(m)) return 'Ovdje treba uvučeni blok.';
  if (/^unexpected indent/.test(m)) return 'Neočekivano uvlačenje retka.';
  if (/^unindent does not match/.test(m)) return 'Uvlačenje retka ne odgovara nijednom prethodnom bloku.';
  if (/^unterminated triple-quoted string/.test(m)) return 'Višeredni niz znakova nije zatvoren.';
  if (/^unterminated string literal/.test(m)) return 'Niz znakova nije zatvoren (nedostaje navodnik).';
  if (/Perhaps you forgot a comma/.test(m)) return 'Neispravan zapis. Možda nedostaje zarez?';
  if (/Maybe you meant '==' or ':=' instead of '='/.test(m)) return 'Za usporedbu se piše ' + Q('==') + ', a ne ' + Q('=') + '.';
  if (/^cannot assign to/.test(m)) return 'Lijeva strana pridruživanja nije varijabla.';
  if (/^Missing parentheses in call to 'print'/.test(m)) return 'Nedostaju zagrade: ' + Q('print(...)') + '.';
  if (/^invalid character/.test(m)) return 'Nedopušten znak.';
  if (/^invalid decimal literal|^invalid syntax\. Maybe you meant/.test(m)) return 'Neispravan broj ili ime.';
  if (/inconsistent use of tabs and spaces/.test(m)) return 'Uvlačenje miješa tabulatore i razmake.';
  if (/^'(\w+)' outside (function|loop)/.test(m)) { r = m.match(/^'(\w+)' outside (function|loop)/); return Q(r[1]) + ' izvan ' + (r[2] === 'loop' ? 'petlje' : 'funkcije') + '.'; }
  if (/^invalid syntax/.test(m)) return 'Neispravan zapis.';
  if (/^leading zeros in decimal/.test(m)) return 'Cijeli broj ne može početi nulom.';
  if (/^positional argument follows keyword argument/.test(m)) return 'Argumenti s imenom moraju biti iza običnih argumenata.';
  if (/^(?:parameter without a default follows|non-default argument follows)/.test(m)) return 'Parametri sa zadanom vrijednošću moraju biti zadnji.';
  if (/^duplicate argument '(.+?)'/.test(m)) return 'Parametar ' + Q(/'(.+?)'/.exec(m)[1]) + ' naveden je dvaput.';
  if (/^cannot delete/.test(m)) return 'Naredba ' + Q('del') + ' ovdje nije dopuštena.';
  if (/^'(\w+)' not properly in loop/.test(m)) return Q(/'(\w+)'/.exec(m)[1]) + ' izvan petlje.';
  if (/^(?:name|variable) '(.+?)' is (?:used|assigned to) (?:prior to|before) (global|nonlocal) declaration/.test(m)) return Q(/(global|nonlocal)/.exec(m)[1]) + ' mora biti prije korištenja imena ' + Q(/'(.+?)'/.exec(m)[1]) + '.';
  if (/^no binding for nonlocal '(.+?)' found/.test(m)) return 'Ime ' + Q(/'(.+?)'/.exec(m)[1]) + ' ne postoji u vanjskoj funkciji.';
  if (/^f-string: (?:empty expression|valid expression required)/.test(m)) return 'U { } unutar f-teksta treba izraz.';
  if (/^f-string/.test(m)) return 'Neispravan f-tekst: provjeri zagrade { }.';
  if (/^unexpected character after line continuation/.test(m)) return 'Iza znaka ' + Q('\\') + ' ne smije biti ništa.';
  if (/^expression cannot contain assignment/.test(m)) return 'U pozivu se ' + Q('=') + ' piše samo iza imena parametra.';
  if (/^(?:expected 'except' or 'finally' block)/.test(m)) return 'Iza ' + Q('try') + ' treba ' + Q('except') + ' ili ' + Q('finally') + '.';
  if (/^too many statically nested blocks/.test(m)) return 'Previše ugniježđenih blokova.';
  return 'Neispravan zapis.';
}
async function checkPy(code) {
  await loadPy();
  py.globals.set('_zb_src', code);
  const r = py.runPython("def _zb_chk(s):\n    try:\n        compile(s, '<kod>', 'exec')\n        return None\n    except SyntaxError as e:\n        return [e.lineno or 1, e.offset or 1, e.msg, getattr(e, 'end_lineno', None), getattr(e, 'end_offset', None)]\n_zb_chk(_zb_src)");
  if (!r) return [];
  const a = r.toJs ? r.toJs() : r; r.destroy && r.destroy();
  const lines = code.split('\n'), l = Math.min(Math.max(1, a[0]), lines.length), line = lines[l - 1] || '';
  let c = Math.max(0, Math.min(a[1] - 1, line.length - 1));
  let c2 = a[3] === l && a[4] > a[1] ? a[4] - 1 : tokEnd(line, c);
  const msg = hrPy(String(a[2]));
  // na kraju retka (npr. nedostaje dvotočka): oznaka na zadnjem znaku
  if (c >= line.trimEnd().length) { c = Math.max(0, line.trimEnd().length - 1); c2 = c + 1; }
  return [{ l, c, c2, msg }];
}
// sintaksa pa imena: nepoznate varijable, funkcije, tipovi i članovi
async function checkSyntax(lang, code, oop) {
  if (!code.trim()) return [];
  const KL = self.ZKlase.run(code, lang); if (!KL && oop) self.ZKlase.oop = true; if (KL) { if (KL.err.length && KL.code === code) return KL.err; const E = (await checkSyntax(lang, KL.code, self.ZKlase.oop)).filter(x => !KL.err.length || !KL.HL.has(x.l)).map(KL.pos).filter((x, i, A) => !A.some((y, j) => j !== i && y.l === x.l && y.msg === x.msg && (y.c2 - y.c < x.c2 - x.c || y.c === x.c && y.c2 === x.c2 && j < i))), on = new Set(KL.err.map(x => x.l)); return [...KL.err, ...E.filter(x => !on.has(x.l)), ...KL.wn.filter(x => !on.has(x.l))].sort((a, b) => a.l - b.l || a.c - b.c); }
  const KB = [...self.ZKonst.check(code, lang), ...self.ZStat.check(code, lang)]; if (lang === 'pseudo') code = self.ZStat.blank(self.ZKonst.blank(code));
  const E = await checkSyn(lang, code), Z = self.ZNames, line = e => (code.split('\n')[e.l - 1] || '');
  let N = [];
  try {
    if (lang === 'py') { if (!E.length) { py.globals.set('_zb_src', code); const r = py.runPython(Z.PY + '\nimport json as _zb_js\n_zb_js.dumps(_zb_names(_zb_src))'); N = Z.py(code, JSON.parse(r)); } }
    else N = Z.check(lang, code).filter(x => !/„__?zb|„zbx/.test(x.msg));
  } catch (x) { N = []; }
  if (!E.length) return KB.length ? [...N.filter(x => !KB.some(k => k.l === x.l && k.c === x.c)), ...KB].sort((a, b) => a.l - b.l || a.c - b.c) : N;
  // sintaksna greška zbog krivo napisane riječi: korisnija je poruka o riječi
  const out = [...E];
  for (let i = 0; i < E.length; i++) {
    const e = E[i], q = Z.word(lang, code, e.l) || (/^\s*$/.test(line({ l: e.l }).slice(0, e.c)) && e.l > 1 ? Z.word(lang, code, e.l - 1) : null), n = N.find(x => x.l === e.l && /Misliš li/.test(x.msg));
    if (n || q) out[i] = q && !(n && n.c === q.c && lang !== 'py') ? q : n;
  }
  const all = out.every((e, i) => e !== E[i]);
  for (const x of N) if ((all || /Misliš li/.test(x.msg)) && !out.some(e => e.l === x.l && e.c === x.c)) out.push(x);
  return out.sort((a, b) => a.l - b.l || a.c - b.c);
}
async function checkSyn(lang, code) {
  if (!code.trim()) return [];
  const lines = code.split('\n');
  const fix = e => { const line = lines[e.l - 1] || ''; if (e.c2 === undefined || e.c2 <= e.c) e.c2 = tokEnd(line, e.c); return e; };
  const b = chkBrackets(code, lang); if (b) return [fix(b)];
  if (lang === 'py') return checkPy(code);
  if (lang === 'c' || lang === 'cpp') {
    loadCpp();
    let TP; try { TP = cppReady(code); } catch (x) { const m = String(x.message).match(/^(\d+):1 (.*)$/s); if (!m || +m[1] > lines.length) return []; const L0 = lines[m[1] - 1]; return [{ l: +m[1], c: Math.max(0, L0.search(/\S/)), c2: Math.max(1, L0.trimEnd().length), msg: m[2] }]; }
    let src = cppPairs(cppPre(cppDyn(cppStructs(cppVec(TP.code)))));
    if (self.__zbStructErr) { const r = { ...self.__zbStructErr }; if (TP.map && TP.map[r.l]) r.l = TP.map[r.l]; return [r]; }
    if (/\+\+|<(?:io|f)stream>|\bcout\b|\bcin\b/.test(src)) src = cppRefs(src).code;
    try { self.JSCPP.run(src, '', { debug: true, stdio: { write: () => {} }, limits: LIM64() }); }
    catch (x) {
      const m = String(x && x.message || x); if (!/Parsing Failure/.test(m)) return [];
      const r = hrCpp(m, src.split('\n')); if (!r) return [];
      if (TP.map && TP.map[r.l]) r.l = TP.map[r.l];
      if (r.l > lines.length) return [];
      return [fix(r)];
    }
    return [];
  }
  if (lang === 'java' || lang === 'cs') { const s = chkSemi(code); if (s) return [fix(s)]; }
  if (lang === 'pseudo' && pDyn(code)) {
    loadCpp();
    try {
      let src = cppPairs(cppPre(cppDyn(cppStructs(cppVec(cppFiles(self.ZDyn.runSrc(code))))))); src = cppRefs(src).code;
      self.JSCPP.run(src, '', { debug: true, stdio: { write: () => {} }, limits: LIM64() });
    } catch (x) {
      const m = String(x && x.message || x), l = (m.match(/^(\d+):/) || m.match(/line (\d+)/) || [])[1] - self.ZDyn.K;
      if (/Parsing Failure/.test(m) && l >= 1 && l <= lines.length) return [{ l, c: Math.max(0, lines[l - 1].search(/\S/)), c2: lines[l - 1].trimEnd().length, msg: 'Neispravan zapis.' }];
    }
    return [];
  }
  // JavaScript izravno; Java, C# i pseudokod preko prijevoda u JavaScript (retci ostaju isti)
  let js = code;
  self.__zbOO = lang === 'java' || lang === 'cs' ? lang : null;
  try {
    if (lang === 'java') js = javaDoubles(jChars(java2js(code), code), code);
    else if (lang === 'cs') js = csBool(csVals(csRefs(code, jChars(cs2js(code), code)).js, code), code);
    else if (lang === 'pseudo') js = pseudo2js(code);
  } catch (x) { return []; } finally { self.__zbOO = null; }
  if (!self.acorn) importScripts('acorn.js');
  try { acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, locations: true }); }
  catch (e) {
    if (!e.loc) return [];
    const jl = js.split('\n');
    let l = e.loc.line, c = e.loc.column;
    if (lang === 'js') return [fix({ l, c, msg: hrAcorn(e, js) })];
    // prijevod: isti redak; stupac se traži po istom znaku u izvornom retku
    if (l > lines.length) return [];
    const tk = (jl[l - 1] || '').slice(c).match(/^([\p{L}\p{N}_$]+|\S)/u), src = lines[l - 1] || '';
    let sc = tk ? src.indexOf(tk[0]) : -1; if (sc < 0) sc = src.search(/\S/); if (sc < 0) sc = 0;
    { const u = /^Identifier '(.+)' has already been declared/.exec(String(e.message)); if (u) return [fix({ l, c: sc, msg: 'Ime ' + Q(u[1]) + ' je već deklarirano.' })]; }
    return [fix({ l, c: sc, msg: tk ? 'Neočekivano ' + Q(tk[0]) + '.' : 'Neispravan zapis.' })];
  }
  return [];
}


/* ---------- strukture (C, C++) za JSCPP ----------
   definicija struct se uklanja iz koda (retci ostaju), a tip se registrira kao JSCPP klasa;
   { … } inicijalizacija postaje pridruživanje članova; vrijednost strukture se kopira (pridruživanje, predaja funkciji, return) */
self.__zbStructs = null;
function cppStructs(code) {
  self.__zbStructs = null; self.__zbStructErr = null;
  let m = maskC(code);
  if (!/\bstruct\b/.test(m)) return code;
  const defs = {}, order = [], eds = [];
  const blank = (a, b) => code.slice(a, b).replace(/[^\n]/g, ' ');
  for (const x of m.matchAll(/\b(typedef\s+)?struct\s+(\w+)?\s*\{/g)) {
    const ob = x.index + x[0].length - 1; let d = 0, cb = -1;
    for (let k = ob; k < m.length; k++) { if (m[k] === '{') d++; else if (m[k] === '}' && --d === 0) { cb = k; break; } }
    if (cb < 0) continue;
    const semi = m.indexOf(';', cb); if (semi < 0) continue;
    const tail = code.slice(cb + 1, semi).trim();
    if (!/^[\w\s,*\[\]]*$/.test(maskC(tail))) {
      // } bez ; iza definicije strukture
      if (!self.__zbStructErr) { const pre = code.slice(0, cb + 1).split('\n'); self.__zbStructErr = { l: pre.length, c: pre[pre.length - 1].length, c2: pre[pre.length - 1].length + 1, msg: 'Nedostaje „;” iza definicije strukture.' }; }
      continue;
    }
    const names = [];
    if (x[2]) names.push(x[2]);
    let vars = '';
    if (x[1]) { for (const a of tail.split(',')) { const t = a.trim(); if (/^\w+$/.test(t)) names.push(t); } }
    else vars = tail;
    if (!names.length) continue;
    const fields = [], bm = maskC(code.slice(ob + 1, cb));
    // član bez ; na kraju: definicija ostaje pa prevoditelj javlja grešku na pravom mjestu
    if (bm.slice(bm.lastIndexOf(';') + 1).trim()) continue;
    for (const st of bm.split(';')) {
      // Cvor* s je isto što i Cvor *s
      const f = st.trim().replace(/(\w)(\*)/, '$1 $2').match(/^(?:const\s+)?(?:struct\s+)?((?:(?:unsigned|signed|long|short)\s+)*(?:std\s*::\s*)?\w+)\s+(.+)$/s); if (!f) continue;
      for (const dcl of f[2].split(',')) {
        const v = dcl.trim().match(/^((?:\*\s*)*)(\w+)\s*((?:\[\s*\w+\s*\])*)$/); if (!v) continue;
        fields.push({ name: v[2], stars: (v[1].match(/\*/g) || []).length, type: f[1].replace(/\bstd\s*::\s*/, '').replace(/\s+/g, ' '), ptr: /\*/.test(v[1]), dims: [...v[3].matchAll(/\[\s*(\w+)\s*\]/g)].map(z => +z[1] || +(new RegExp('(?:\\bconst\\s+[\\w ]+?\\b' + z[1] + '\\s*=|#\\s*define\\s+' + z[1] + ')\\s*(\\d+)').exec(maskC(code)) || [])[1] || 1) });
      }
    }
    const def = { name: names[0], fields };
    for (const n of names) defs[n] = def;
    order.push(def);
    eds.push([x.index, semi + 1, blank(x.index, semi + 1) + (vars ? ' ' + names[0] + ' ' + vars + ';' : '')]);
  }
  if (!order.length) return code;
  // član čiji je tip zapisan nazivom iz typedef
  for (const d of order) for (const f of d.fields) if (defs[f.type]) f.type = defs[f.type].name;
  // tekst unutar definicije se ne obrađuje dalje
  code = edit(code, eds); m = maskC(code);
  const SN = Object.keys(defs).join('|'), e2 = [];
  // struct Ime x → Ime x
  for (const x of m.matchAll(new RegExp('\\bstruct\\s+(?=(?:' + SN + ')\\b)', 'g'))) e2.push([x.index, x.index + x[0].length, ' '.repeat(x[0].length)]);
  // alias iz typedef → pravo ime
  for (const n in defs) if (n !== defs[n].name) for (const x of m.matchAll(new RegExp('\\b' + n + '\\b', 'g'))) e2.push([x.index, x.index + n.length, defs[n].name]);
  code = edit(code, noOverlap(e2)); m = maskC(code);
  // inicijalizacija { … }: Ime v = { a, b };  Ime p[2] = { {…}, {…} };  Ime v{ a, b };
  const top = (s) => { const r = []; let d = 0, a = 0; for (let k = 0; k < s.length; k++) { const c = s[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) { r.push(s.slice(a, k)); a = k + 1; } } if (s.slice(a).trim()) r.push(s.slice(a)); return r.map(z => z.trim()); };
  const assign = (lhs, def, init, out) => {
    const body = init.trim().replace(/^\{([\s\S]*)\}$/, '$1'), vals = top(body);
    vals.forEach((v, i) => {
      const des = v.match(/^\.(\w+)\s*=\s*([\s\S]+)$/), f = des ? def.fields.find(q => q.name === des[1]) : def.fields[i];
      if (des) v = des[2];
      if (!f) return;
      const L = lhs + '.' + f.name, sub = defs[f.type];
      if (sub && /^\{/.test(v)) assign(L, sub, v, out);
      else if (f.dims.length && /^\{/.test(v)) top(v.slice(1, -1)).forEach((w, j) => out.push(L + '[' + j + '] = ' + w + ';'));
      else if (f.dims.length === 1 && f.type === 'char' && /^"[^"\\]*"$/.test(v) && +f.dims[0] >= v.length - 1 && !/#\s*include\s*<(?:cstring|string\.h)>/.test(code)) { for (let z = 0; z < +f.dims[0]; z++) out.push(L + '[' + z + '] = ' + (z < v.length - 2 ? v[z + 1] === "'" ? 39 : "'" + v[z + 1] + "'" : 0) + ';'); }
      else if (f.dims.length && f.type === 'char' && /^"/.test(v)) out.push('strcpy(' + L + ', ' + v + ');');
      else if (f.dims.length && /^[\d']/.test(v)) out.push(L + '[0]'.repeat(f.dims.length) + ' = ' + v + ';'); // {0}
      else if (sub && !f.ptr && v === '0') return;
      else if (!f.dims.length && !f.ptr && /^\{/.test(v) && !top(v.slice(1, -1)).some(w => /^\{/.test(w))) top(v.slice(1, -1)).forEach(w => out.push(L + '.push_back(' + w + ');')); // vector: {2, 3}
      else out.push(L + ' = ' + v + ';');
    });
  };
  // Ime *p;  →  Ime *p = __zbnull;
  const eP = [];
  for (const x of m.matchAll(new RegExp('(^|[;{}]\\s*|\\n\\s*)(?:' + SN + ')\\s*\\*\\s*\\w+(?:\\s*\\[\\s*\\w+\\s*\\])?((?:\\s*,\\s*\\*\\s*\\w+(?:\\s*\\[\\s*\\w+\\s*\\])?)*)\\s*(?=;)', 'g'))) {
    const a = x.index + x[1].length, b = x.index + x[0].length;
    eP.push([a, b, code.slice(a, b).replace(/(\*\s*\w+)(\s*\[\s*(\w+)\s*\])?(?=\s*(?:,|$))/g, (w, v, d, n) => {
      // Ime *r[3];  →  polje praznih pokazivača; veličina je broj ili konstanta
      if (!d) return v + ' = __zbnull'; const z = /^\d+$/.test(n) ? +n : +(new RegExp('\\bconst\\s+(?:int|long|unsigned)\\s+' + n + '\\s*=\\s*(\\d+)\\s*;|#[ \\t]*define[ \\t]+' + n + '[ \\t]+(\\d+)').exec(m) || []).slice(1).find(Boolean);
      return z > 0 && z <= 5000 ? v + d + ' = {' + Array(z).fill('__zbnull').join(', ') + '}' : w;
    })]);
  }
  code = edit(code, noOverlap(eP)); m = maskC(code);
  // deklaracija Ime b = Ime(); i Ime b = Ime{…};  →  Ime b = {}; i Ime b = {…};
  {
    const eD = [];
    for (const x of m.matchAll(new RegExp('\\b(' + SN + ')\\s+\\w+\\s*=\\s*(\\1\\s*(?:\\(\\s*\\)|(?=\\{)))', 'g'))) eD.push([x.index + x[0].length - x[2].length, x.index + x[0].length, /\)$/.test(x[2]) ? '{}' : '']);
    if (eD.length) { code = edit(code, eD); m = maskC(code); }
  }
  // privremena vrijednost (C++11): x = Ime{…}; x = Ime(); return Ime{…};  →  { Ime __zbt = {…}; x = __zbt; }
  const eT = [];
  for (const x of m.matchAll(new RegExp('(^|[;{}]\\s*|\\n\\s*)(return\\s+|[\\w.\\[\\]()*]+\\s*=\\s*)(?:\\(\\s*)?(' + SN + ')(?:\\s*\\))?\\s*([{(])', 'g'))) {
    if (/\(\s*\w+\s*\)\s*\($/.test(x[0])) continue; // (Ime)(…) nije složeni literal
    const ob = x.index + x[0].length - 1, cl = m[ob] === '{' ? '}' : ')';
    let d = 0, k = ob; for (; k < m.length; k++) { if (m[k] === m[ob]) d++; else if (m[k] === cl && --d === 0) break; }
    let e = k + 1; while (e < m.length && /[ \t]/.test(m[e])) e++;
    if (m[e] !== ';' || (cl === ')' && code.slice(ob + 1, k).trim())) continue;
    const st = x.index + x[1].length, nl = (code.slice(st, e + 1).match(/\n/g) || []).length;
    const init = cl === '}' ? '{' + code.slice(ob + 1, k).replace(new RegExp('(?:\\(\\s*)?\\b(?:' + SN + ')(?:\\s*\\))?\\s*\\{', 'g'), '{') + '}' : '';
    const T = defs[x[3]].name, ret = /^return\b/.test(x[2]);
    eT.push([st, e + 1, '{ ' + T + ' __zbt' + (init ? ' = ' + init : '') + '; ' + (init ? '' : '__zbinit(__zbt); ') + (ret ? 'return __zbt;' : x[2] + '__zbt;') + ' }' + '\n'.repeat(nl)]);
  }
  code = edit(code, noOverlap(eT)); m = maskC(code);
  // deklaracija: Ime a = {…}, b{…}, c[2] = { {…}, {…} }, d = izraz;  →  svaka varijabla posebno, { … } kao pridruživanje članova
  // početne vrijednosti globalnih struktura upisuju se na početku maina
  const gin = [], glob = p => { let d = 0; for (let k = 0; k < p; k++) { if (m[k] === '{') d++; else if (m[k] === '}') d--; } return !d; };
  const e3 = [], SN2 = Object.keys(defs).filter(n => n === defs[n].name).join('|');
  for (const x of m.matchAll(new RegExp('(^|[;{}(]\\s*|\\n\\s*)(?:const\\s+|static\\s+)*(' + SN2 + ')\\s+(?=\\w+\\s*(?:[=,;{\\[]))', 'g'))) {
    const st = x.index + x[1].length, b0 = x.index + x[0].length;
    let d = 0, k = b0;
    for (; k < m.length; k++) { const c = m[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (c === ';' && !d) break; }
    if (m[k] !== ';') continue;
    const decl = code.slice(b0, k); if (!/\{/.test(maskC(decl))) continue;
    const def = defs[x[2]], out = [], G = glob(st) && !/\($/.test(x[1].trim()), ini = G ? gin : out;
    for (const dc of top(decl)) {
      const q = dc.match(/^(\w+)\s*((?:\[[^\]]*\])*)\s*(?:=\s*)?([\s\S]*)$/); if (!q) continue;
      const init = q[3].trim();
      if (!init) { out.push(x[2] + ' ' + q[1] + q[2] + ';'); continue; }
      if (!/^\{/.test(init)) { out.push(x[2] + ' ' + q[1] + q[2] + ' = ' + init + ';'); continue; }
      // Ime r[] = { {…}, {…} }: veličina iz broja početnih vrijednosti
      if (/^\[\s*\]/.test(q[2])) q[2] = q[2].replace(/^\[\s*\]/, '[' + top(init.slice(1, -1)).length + ']');
      out.push(x[2] + ' ' + q[1] + q[2] + ';');
      ini.push('__zbinit(' + q[1] + ');');
      if (q[2]) top(init.slice(1, -1)).forEach((el, j) => { const w = /^(\w+)\s*(?:\(|\[|$)/.exec(el.trim()); if (w && new RegExp('\\b' + x[2] + '\\s+(?:\\w+(?:\\s*\\[[^\\]]*\\])?\\s*,\\s*)*' + w[1] + '\\b').test(m)) ini.push(q[1] + '[' + j + '] = ' + el.trim() + ';'); else assign(q[1] + '[' + j + ']', def, el, ini); });
      else assign(q[1], def, init, ini);
    }
    const nl = (code.slice(st, k + 1).match(/\n/g) || []).length;
    e3.push([st, k + 1, code.slice(st, b0 - x[0].length + x[0].indexOf(x[2])) + out.join(' ') + '\n'.repeat(nl)]);
  }
  if (gin.length) { const x = /\bmain\s*\([^()]*\)\s*\{/.exec(m); if (x) e3.push([x.index + x[0].length, x.index + x[0].length, ' ' + gin.join(' ')]); }
  code = edit(code, noOverlap(e3)); m = maskC(code);
  // p->x → (*p).x (JSCPP ne zna -> za klase), i lanci p->a->b, a[i]->x, f(x)->y; retci ostaju
  for (let g = 0; g < 5000; g++) {
    const at = m.search(/->(?!\s*[\w:<>,\s*&]+?\{)/); if (at < 0) break;
    let k = at; const ws = () => { while (k > 0 && /\s/.test(m[k - 1])) k--; };
    for (;;) {
      ws();
      const c = m[k - 1];
      if (c === ')' || c === ']') { const o = c === ')' ? '(' : '['; let d = 0, j = k - 1; for (; j >= 0; j--) { if (m[j] === c) d++; else if (m[j] === o && --d === 0) break; } if (j < 0) break; k = j; const w = /[\w)\]]\s*$/.exec(m.slice(0, k)); if (c === ']' || (w && /\w/.test(w[0]) && !/\b(?:if|while|for|return|switch|else|case)\s*$/.test(m.slice(0, k)))) continue; }
      else if (/\w/.test(c || '')) { while (k > 0 && /\w/.test(m[k - 1])) k--; }
      else break;
      const q = /\.\s*$/.exec(m.slice(0, k)); if (!q) break; k -= q[0].length;
    }
    let e = at + 2; while (/\s/.test(m[e] || '')) e++;
    code = code.slice(0, k) + '(*' + code.slice(k, at) + ').' + code.slice(e);
    m = maskC(code);
  }
  // sizeof(Ime), sizeof(varijabla), sizeof(polje[0]): veličina s poravnanjem (64-bitni gcc)
  const base = t => { t = t.replace(/\b(unsigned|signed)\b/g, '').trim(); return t === 'char' || t === 'bool' ? [1, 1] : /^(short)$/.test(t) ? [2, 2] : /^(int|float|)$/.test(t) ? [4, 4] : /^(double|long|long long|long int)$/.test(t) ? [8, 8] : t === 'string' ? [32, 8] : null; };
  const size = (name, seen = 0) => {
    const d = defs[name]; if (!d || seen > 8) return [4, 4];
    let off = 0, al = 1;
    for (const f of d.fields) {
      const [sz, a] = f.ptr ? [8, 8] : defs[f.type] ? size(f.type, seen + 1) : base(f.type) || [4, 4];
      const n = f.dims.reduce((x, y) => x * y, 1);
      off = Math.ceil(off / a) * a + sz * n; al = Math.max(al, a);
    }
    return [Math.ceil(off / al) * al || 1, al];
  };
  const vty = {};
  for (const x of m.matchAll(new RegExp('\\b(' + SN2 + ')\\s+(\\w+)\\s*((?:\\[\\s*\\d+\\s*\\])*)', 'g'))) vty[x[2]] = [x[1], [...x[3].matchAll(/\d+/g)].map(z => +z[0])];
  // Ime a, b = {…}, c[3];
  for (const x of m.matchAll(new RegExp('(?<![\\w.])(' + SN2 + ')\\s+(?=\\w[^;()]*,)', 'g'))) { let d = 0, p = '', i = x.index + x[0].length; const put = () => { const q = /^\s*(\w+)\s*((?:\[\s*\d+\s*\])*)\s*(?:=|$)/.exec(p); if (q && !vty[q[1]]) vty[q[1]] = [x[1], [...q[2].matchAll(/\d+/g)].map(z => +z[0])]; p = ''; }; for (; i < m.length; i++) { const c = m[i]; if (d <= 0 && (c === ';' || c === ')')) break; if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; if (c === ',' && !d) put(); else p += c; } put(); }
  const e5 = [];
  for (const x of m.matchAll(/\bsizeof\s*\(\s*(\w+)\s*((?:\[[^\]]*\]\s*)*)\)/g)) {
    let v = null;
    if (defs[x[1]]) v = size(defs[x[1]].name)[0];
    else if (vty[x[1]]) { const [t, dims] = vty[x[1]], k = (x[2].match(/\[/g) || []).length; v = size(t)[0] * dims.slice(k).reduce((a, b) => a * b, 1); }
    if (v !== null) e5.push([x.index, x.index + x[0].length, '(' + v + ')']);
  }
  code = edit(code, e5);
  for (const d of order) d.size = size(d.name)[0];
  self.__zbStructs = order;
  return code;
}
// varijabla bez vrijednosti (C i C++): sadržaj je nasumičan, a u tablici je ? dok se ne upiše prva vrijednost
const markUn = o => {
  if (Object.getOwnPropertyDescriptor(o, 'un')) { o.un = true; return o; }
  let v = o.v; o.un = true;
  Object.defineProperty(o, 'v', { get: () => v, set: x => { v = x; o.un = false; }, enumerable: true, configurable: true });
  return o;
};
// nasumičan sadržaj po tipu (pozitivan i umjeren, da petlja s takvom granicom ne traje predugo)
const junk = n => {
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  if (/char/.test(n)) return Math.random() < 0.1 ? 0 : R(33, 126);
  if (/bool/.test(n)) return R(0, 1);
  if (/float|double/.test(n)) return R(4000, 130000) / 4;
  return R(1000, 32767);
};
self.__zbMark = markUn; self.__zbJunk = junk;
/* ---------- dinamička memorija: new, delete, malloc, calloc, realloc, free ----------
   svaki zahtjev dobiva redni broj k u __zbDyn (tip, broj *, početne vrijednosti); u kodu ostaje __zbnew(k, n, …) ili __zbmal(k, bajtova) */
self.__zbDyn = [];
function cppDyn(code) {
  self.__zbDyn = [];
  let m = maskC(code);
  // char (*t)[100] = (char (*)[100])calloc(n, sizeof(char[100])) → char t[n][100] (polje tekstova)
  if (/\bchar\s*\(\s*\*\s*\w+\s*\)\s*\[/.test(m)) {
    const ns = [];
    code = code.replace(/\bchar\s*\(\s*\*\s*(\w+)\s*\)\s*\[(\w+)\]\s*=\s*(?:\(\s*char\s*\(\s*\*\s*\)\s*\[\w+\]\s*\)\s*)?calloc\s*\(\s*([^,;]+),\s*sizeof\s*\(\s*char\s*\[\w+\]\s*\)\s*\)/g, (x, n, k, e) => { ns.push(n); return 'char ' + n + '[' + e.trim() + '][' + k + '] = {""}'; })
      .replace(/\bchar\s*\(\s*\*\s*(\w+)\s*\)\s*\[(\w+)\](?=\s*[,)])/g, 'char $1[][$2]');
    for (const n of ns) code = code.replace(new RegExp('\\bfree\\s*\\(\\s*' + n + '\\s*\\)\\s*;', 'g'), x => ' '.repeat(x.length)).replace(new RegExp('(^|[^\\w\\s)\\]]\\s*|\\breturn\\s+)\\*\\s*' + n + '\\b', 'gm'), '$1' + n + '[0]');
    m = maskC(code);
  }
  if (!/\b(?:new|delete|malloc|calloc|realloc|free|nullptr)\b/.test(m)) return code;
  const nl = s => '\n'.repeat((s.match(/\n/g) || []).length);
  const cut = (a, b, t) => { t += '\n'.repeat(Math.max(0, nl(code.slice(a, b)).length - nl(t).length)); code = code.slice(0, a) + t + code.slice(b); m = maskC(code); };
  const close = a => { const o = m[a], c = { '(': ')', '[': ']', '{': '}' }[o]; let d = 0; for (let k = a; k < m.length; k++) { if (m[k] === o) d++; else if (m[k] === c && --d === 0) return k; } return -1; };
  const top = (a, b) => { const r = []; let d = 0, s = a; for (let k = a; k < b; k++) { const c = m[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) { r.push([s, k]); s = k + 1; } } if (code.slice(s, b).trim()) r.push([s, b]); return r; };
  const SN = (self.__zbStructs || []).map(d => d.name);
  const TY = '(?:(?:(?:unsigned|signed|long|short|int|double|float|char|bool|string|void)\\b\\s*)+' + (SN.length ? '|(?:' + SN.join('|') + ')\\b\\s*' : '') + '|__zbc\\d+\\b\\s*)';
  const norm = t => t.trim().replace(/\s+/g, ' ');
  for (let x; (x = /\bnullptr\b/.exec(m)); ) cut(x.index, x.index + 7, 'NULL');
  // delete p;  delete[] p;  →  __zbfree(p);
  for (let x; (x = /\bdelete\b\s*(?:\[\s*\]\s*)?/.exec(m)); ) { let e = x.index + x[0].length; while (e < m.length && m[e] !== ';') e++; cut(x.index, e, '__zbfree(' + code.slice(x.index + x[0].length, e).trim() + ')'); }
  for (let x; (x = /\bfree\s*(?=\()/.exec(m)); ) cut(x.index, x.index + x[0].length, '__zbfree');
  // auto p = new T…
  for (let x; (x = new RegExp('\\bauto\\s*\\*?\\s*(?=\\w+\\s*=\\s*new\\s+(' + TY + '))').exec(m)); ) cut(x.index, x.index + x[0].length, norm(x[1]) + ' *');
  const tok = [];
  for (let from = 0, x; ; ) {
    const re = new RegExp('\\bnew\\b\\s*(?:\\(\\s*(?:std\\s*::\\s*)?nothrow\\s*\\)\\s*)?(?:std\\s*::\\s*)?(' + TY + ')((?:\\*\\s*)*)', 'g'); re.lastIndex = from;
    if (!(x = re.exec(m))) break;
    let e = x.index + x[0].length, n = '1', arr = false, zero = false; const leaf = [];
    if (m[e] === '[') { const c = close(e); if (c < 0) break; n = code.slice(e + 1, c).trim(); arr = true; e = c + 1; while (/\s/.test(m[e] || '')) e++; }
    const tree = (a, b) => top(a, b).map(([s, t]) => { while (/\s/.test(m[s])) s++; if (m[s] === '{') return tree(s + 1, close(s)); leaf.push(code.slice(s, t).trim()); return leaf.length - 1; });
    let init = null, k = e; while (/\s/.test(m[k] || '')) k++;
    if (m[k] === '(' || m[k] === '{') { const c = close(k); if (c < 0) break; init = tree(k + 1, c); zero = true; e = c + 1; } else e = x.index + x[0].trimEnd().length > e ? e : e;
    if (arr && !n) n = String((init || []).length);
    self.__zbDyn.push({ type: norm(x[1]), stars: (x[2].match(/\*/g) || []).length, arr, zero, init });
    const t = '__zbnew(' + [self.__zbDyn.length - 1, n, ...leaf].join(', ') + ')';
    tok.push(t); cut(x.index, e, t); from = x.index + 8;
  }
  // malloc, calloc, realloc: tip iz (T *), deklaracije, varijable s lijeve strane ili tipa funkcije
  for (let from = 0, x; ; ) {
    const re = /\b(malloc|calloc|realloc)\s*\(/g; re.lastIndex = from;
    if (!(x = re.exec(m))) break;
    const op = x.index + x[0].length - 1, c = close(op); if (c < 0) break;
    let a = x.index, ty = null, st = 0;
    const pre = m.slice(0, a), cs = new RegExp('\\(\\s*(?:struct\\s+)?(' + TY + ')(\\*[\\s*]*)\\)\\s*$').exec(pre);
    if (cs) { a = cs.index; ty = norm(cs[1]); st = (cs[2].match(/\*/g) || []).length; }
    if (!ty || ty === 'void') {
      const p2 = m.slice(0, a), as = /([\w.\s()*\[\]>+-]*?)(\w+)\s*((?:\[[^\]]*\]\s*)*)=\s*$/.exec(p2.slice(Math.max(0, p2.search(/[^;{}]*$/))));
      const dc = new RegExp('(' + TY + ')(\\*[\\s*]*)(\\w+)\\s*=\\s*$').exec(p2);
      if (dc) { ty = norm(dc[1]); st = (dc[2].match(/\*/g) || []).length; }
      else if (as) {
        const nm = as[2], ix = (as[3].match(/\[/g) || []).length + (/^\s*\(?\s*\*/.test(as[1]) && !/[.]/.test(as[1]) ? 1 : 0);
        const all = [...p2.matchAll(new RegExp('(' + TY + ')((?:[\\s*]*\\w+\\s*(?:=[^,;(){}]*)?(?:\\[[^\\]]*\\]\\s*)*,)*?)\\s*(\\*[\\s*]*)' + nm + '\\b\\s*((?:\\[[^\\]]*\\]\\s*)*)', 'g'))].pop();
        const mem = /\.\s*$/.test(as[1]) && (self.__zbStructs || []).flatMap(d => d.fields).find(f => f.name === nm);
        if (mem) { ty = mem.type; st = 1 - ix; } else if (all) { ty = norm(all[1]); st = (all[3].match(/\*/g) || []).length + (all[4].match(/\[/g) || []).length - ix; }
      } else if (/\breturn\s*\(?\s*$/.test(p2)) { const f = [...p2.matchAll(new RegExp('(?:^|[;}\\n])\\s*(' + TY + ')(\\*[\\s*]*)\\w+\\s*\\([^()]*\\)\\s*\\{', 'g'))].pop(); if (f) { ty = norm(f[1]); st = (f[2].match(/\*/g) || []).length; } }
    }
    if (!ty || ty === 'void') { ty = 'int'; st = 1; const z = new RegExp('sizeof\\s*\\(\\s*(' + TY + ')\\)').exec(m.slice(op, c)); if (z) ty = norm(z[1]); }
    self.__zbDyn.push({ type: ty, stars: Math.max(0, st - 1), arr: true, zero: x[1] === 'calloc', init: null, mal: true });
    const k = self.__zbDyn.length - 1;
    // sizeof(*p), sizeof *p: veličina elementa
    const arg = code.slice(op + 1, c).replace(/\bsizeof\s*(?:\(\s*\*+\s*[\w.]+(?:\s*\[[^\]]*\])*\s*\)|\*+\s*[\w.]+)/g, '__zbsz(' + k + ')');
    const ps = top(op + 1, c), A = x[1] === 'calloc' && ps.length === 2 ? '(' + arg.slice(0, arg.length - (c - ps[1][0]) - 1 + (arg.length - (c - op - 1) ? arg.length - (c - op - 1) : 0)) : null;
    let args = arg;
    if (x[1] === 'calloc') { let d = 0, j = 0; for (; j < arg.length; j++) { if ('(['.includes(arg[j])) d++; else if (')]'.includes(arg[j])) d--; else if (arg[j] === ',' && !d) break; } args = '(' + arg.slice(0, j).trim() + ') * (' + arg.slice(j + 1).trim() + ')'; }
    cut(a, c + 1, (x[1] === 'realloc' ? '__zbre(' : '__zbmal(') + k + ', ' + args + ')'); from = a + 7;
  }
  return code;
}
self.__zbDynLoad = rt => {
  const tyOf = d => { let t = /^__zbc/.test(d.type) ? rt.arrayPointerType(rt.charTypeLiteral, +d.type.slice(5)) : /^string$/.test(d.type) ? (rt.__zbStrT || (self.__zbStringLoad(rt), rt.__zbStrT)) : rt.simpleType(d.type.split(' ')); for (let i = 0; i < d.stars; i++) t = rt.normalPointerType(t); return t; };
  const szOf = d => { if (d.stars) return 8; if (/^__zbc/.test(d.type)) return +d.type.slice(5); const s = (self.__zbStructs || []).find(q => q.name === d.type); return s ? s.size : d.type === 'string' ? 32 : rt.getSizeByType(tyOf(d)); };
  const mk = (d, t) => { const o = isStrT(t) ? mkStr(rt, '') : rt.defaultValue(t, true); if (d.zero) zeroUn(o); else if (d.stars) markUn(o); o.left = true; return o; };
  const isS = t => rt.__zbIsS && rt.__zbIsS(t);
  const put = (o, q, L) => {
    if (Array.isArray(q)) {
      const ks = isS(o.t) ? Object.values(o.v.members) : rt.isArrayType(o) ? o.v.target : [o];
      if (ks.length < q.length) rt.raiseException('previše početnih vrijednosti');
      if (isS(o.t)) zeroUn(o); // nenavedeni članovi su nula
      q.forEach((z, i) => put(ks[i], z, L)); return;
    }
    const x = L[q];
    if (isS(o.t) && isS(x.t)) { o.v = rt.__zbStCopy(x).v; return; }
    if (rt.isArrayType(o) && rt.isArrayType(x)) { x.v.target.forEach((e, i) => { if (i < o.v.target.length) o.v.target[i].v = e.v; }); return; }
    if (rt.isArrayType(o) && rt.isPrimitiveType(x.t)) { const e = o.v.target; e.forEach(zeroUn); if (x.v && e[0] && rt.isPrimitiveType(e[0].t)) e[0].v = rt.cast(e[0].t, x).v; return; }
    const c = rt.cast(o.t, x); if (rt.isPointerType(o.t)) o.t = c.t; o.v = c.v;
  };
  const block = (d, n, extra) => {
    if (!(n >= 0) || n > 5e6) rt.raiseException('neispravna veličina memorije: ' + n);
    const t = tyOf(d), a = extra || [];
    while (a.length < n) a.push(mk(d, t));
    a.__hp = { one: !d.arr || (d.mal && n === 1) };
    return rt.val(rt.arrayPointerType(t, n), rt.makeArrayPointerValue(a, 0));
  };
  const cnt = (d, b) => { const s = szOf(d), n = Math.floor(b / s); if (b > 0 && !n) rt.raiseException('premalo memorije: ' + b + ' B, a za ' + d.type + ' treba ' + s + ' B'); return n; };
  const reg = (n, f, r) => rt.regFunc(f, 'global', n, ['?'], r || rt.voidPointerType);
  reg('__zbnew', (r, _, k, n, ...L) => {
    const d = self.__zbDyn[k.v], p = block(d, Math.trunc(n.v));
    if (d.init && d.init.length) { if (d.arr) { if (d.init.length > p.v.target.length) rt.raiseException('previše početnih vrijednosti'); d.init.forEach((q, i) => put(p.v.target[i], q, L)); } else if (isS(p.v.target[0].t) && !(d.init.length === 1 && !Array.isArray(d.init[0]) && isS(L[d.init[0]].t))) put(p.v.target[0], d.init, L); else put(p.v.target[0], d.init[0], L); }
    return p;
  });
  reg('__zbmal', (r, _, k, b) => { const d = self.__zbDyn[k.v]; return block(d, cnt(d, b.v)); });
  reg('__zbsz', (r, _, k) => rt.val(rt.intTypeLiteral, szOf(self.__zbDyn[k.v])), rt.intTypeLiteral);
  const chk = (p, w) => {
    const h = p.v && Array.isArray(p.v.target) && p.v.target.__hp;
    if (!h || p.v.position) rt.raiseException(w + ': pokazivač ne pokazuje na početak dinamički zauzete memorije');
    if (h.freed) rt.raiseException(w + ': ta je memorija već oslobođena');
    return h;
  };
  const nil = p => !p || !p.v || p.v.target === null || p.v.target === undefined;
  reg('__zbre', (r, _, k, p, b) => {
    const d = self.__zbDyn[k.v], n = cnt(d, b.v);
    if (nil(p)) return block(d, n);
    chk(p, 'realloc').freed = true;
    return block(d, n, Array.from(p.v.target).slice(0, n));
  });
  reg('__zbfree', (r, _, p) => {
    if (!p || !p.t || !rt.isPointerType(p.t)) rt.raiseException('delete/free: vrijednost nije pokazivač');
    if (nil(p)) return;
    if (p.v.orig) { let v = p.v; while (v.orig) v = v.orig; p = { t: p.t, v }; }
    chk(p, 'delete/free').freed = true;
    // sadržaj oslobođene memorije više nije određen
    p.v.target.forEach(o => { if (o && o.t && o.t.type === 'primitive') { o.v = junk(o.t.name); markUn(o); } });
  }, rt.voidTypeLiteral);
  // NULL: usporedba, dodjela i uvjet (if (p), while (p), !p)
  const H = rt.types.pointer.handlers, eq = (a, b) => (nil(a) || nil(b) ? nil(a) && nil(b) : a.v.target === b.v.target ? (a.v.position || 0) === (b.v.position || 0) : (Array.isArray(a.v.target) ? a.v.target[a.v.position] : a.v.target) === (Array.isArray(b.v.target) ? b.v.target[b.v.position] : b.v.target));
  const B = v => rt.val(rt.boolTypeLiteral, v ? 1 : 0), asP = x => (rt.isPointerType(x.t) ? x : x.v === 0 ? rt.nullPointer : rt.raiseException('usporedba pokazivača i broja'));
  H['o(==)'] = { default: (r, a, b) => B(eq(a, asP(b))) };
  H['o(!=)'] = { default: (r, a, b) => B(!eq(a, asP(b))) };
  H['o(&)'] = { default: (r, x, y) => { if (y !== undefined) rt.raiseException('& nije definiran za pokazivač'); return x.array ? rt.val(rt.arrayPointerType(x.t, x.array.length), rt.makeArrayPointerValue(x.array, x.arrayIndex)) : rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x)); } };
  H['o(!)'] = { default: (r, a) => B(nil(a)) };
  const cast = rt.cast;
  // nasljeđivanje: prvi član strukture (_public_Lik) je osnovni objekt; (Lik *)k i (Kvadrat *)p pokazuju na isti objekt
  const nmS = t => (t && t.type === 'pointer' && t.ptrType !== 'function' ? (q => (q && q.type === 'class' ? q.name : ''))(t.ptrType === 'array' ? t.eleType : t.targetType) : '');
  const hier = (t, x) => {
    const a = nmS(t), b = nmS(x.t); if (!a || !b || a === b || !x.v || nil(x) || !rt.__zbIsS || !isS(rt.isPointerType(t) && (t.targetType || t.eleType))) return null;
    const P = (o, or) => { const v = rt.makeNormalPointerValue(o); v.orig = or; return rt.val(rt.normalPointerType(o.t), v); };
    for (let v = x.v; v; v = v.orig) { const o = Array.isArray(v.target) ? v.target[v.position] : v.target; if (!o || !o.v || !o.v.members) break; const S = [o]; while (S.length) { const q = S.pop(); if (!q || !q.v || !q.v.members) continue; if (q.t.name === a) return P(q, x.v); S.push(...Object.keys(q.v.members).filter(k => /^_(?:public|protected|private)_/.test(k) && q.v.members[k].t && String(q.v.members[k].t.name || '').replace(/^_/, '') === k.replace(/^_[a-z]+_/, '')).reverse().map(k => q.v.members[k])); }
      for (let c = o.v.__ct; c; c = c.v.__ct) if (c.t.name === a) return P(c, x.v); }
    return null;
  };
  rt.cast = function (t, x) {
    if (t && x && x.t && t !== '?') {
      const hx = t.type === 'pointer' && x.t.type === 'pointer' && hier(t, x); if (hx) return hx;
      if (t.type === 'primitive' && t.name === 'bool' && rt.isPointerType(x.t)) return B(!nil(x));
      if (t.type === 'pointer' && t.ptrType !== 'function') {
        const N = () => rt.val(t.ptrType === 'array' ? rt.normalPointerType(t.eleType) : t, rt.makeNormalPointerValue(null));
        if (rt.isPointerType(x.t) && x.t.ptrType !== 'function' && nil(x) && !x.un) return N();
        if (x.t.type === 'primitive' && x.v === 0 && !x.left) return N();
      }
    }
    return cast.apply(this, arguments);
  };
};
const isUn = o => !o || o.un === true || o.v === undefined || (typeof o.v === 'number' && Number.isNaN(o.v));
// globalne varijable i ostatak uz { … }: sve bez vrijednosti je 0
const zeroUn = (o, n = 0) => {
  if (!o || typeof o !== 'object' || n > 12) return;
  if (o.v && o.v.members && typeof o.v.members === 'object') { for (const k in o.v.members) zeroUn(o.v.members[k], n + 1); return; }
  if (o.t && o.t.type === 'pointer' && o.t.ptrType === 'array') { if (o.v && Array.isArray(o.v.target)) o.v.target.forEach(x => zeroUn(x, n + 1)); return; }
  if (o.un) { if (o.t && o.t.type === 'primitive') o.v = 0; o.un = false; }
  if (o.t && o.t.type === 'primitive' && typeof o.v === 'number' && Number.isNaN(o.v)) o.v = 0;
};
self.__zbZero = zeroUn;
self.__zbStructLoad = rt => {
  if (!rt.__zbGl) {
    rt.__zbGl = true;
    self.__zbDynLoad(rt);
    rt.types['[__zbauto]'] = { father: 'object', cConstructor() { rt.raiseException('auto traži početnu vrijednost'); }, handlers: {} };
    if (!rt.scope[0].variables.NULL) rt.scope[0].variables.NULL = rt.nullPointer;
    const def = rt.defVar;
    rt.defVar = function (n) { const r = def.apply(this, arguments); { const o = this.scope[this.scope.length - 1].variables[n], T = o && o.v && o.v.target; if (Array.isArray(T) && !T.__ow && !T.__hp) T.__ow = o; } if (this.scope.length === 1) { const o = this.scope[0].variables[n]; if (o && o.t && (o.t.type === 'primitive' || o.t.ptrType === 'array' || (rt.__zbIsS && rt.__zbIsS(o.t)))) zeroUn(o); } return r; };
    rt.regFunc((r, _, x) => { zeroUn(x); }, 'global', '__zbinit', ['?'], rt.voidTypeLiteral);
  }
  // pokazivač na strukturu bez početne vrijednosti (Ime *p;) dobiva __zbnull: inače ga JSCPP čita kao množenje
  if (!rt.__zbNull) { rt.__zbNull = true; try { rt.defVar('__zbnull', rt.voidPointerType, rt.nullPointer); } catch (e) { /* već postoji */ } }
  // pretvorba (const Ime *)p: ime tipa stiže s razmacima i s const
  if (!rt.__zbST) { rt.__zbST = true; const st0 = rt.simpleType.bind(rt); rt.simpleType = r => st0(typeof r === 'string' && /^\s|\s$|^const\s/.test(r) ? r.trim().replace(/^const\s+/, '') : r); }
  if (self.__zbVecNeed) self.__zbVecLoad(rt);
  const D = self.__zbStructs; if (!D || rt.__zbSt) return;
  rt.__zbSt = {};
  self.__zbStringLoad && /\bstring\b/.test(JSON.stringify(D)) && self.__zbStringLoad(rt);
  const prim = n => { n = intName(n); if (/^(?:unsigned )?(?:short|long|long long|unsigned|int)$/.test(n)) return rt.primitiveType(n); if (n === 'float') n = 'double'; return /^(int|double|char|bool)$/.test(n) ? rt.primitiveType(n) : null; };
  // točan tip na koji pokazuje član (long long *a, char (*a)[100], int **a)
  const ptrT = (f, b) => {
    const c = /^__zbc(\d+)$/.exec(f.type); if (c) b = rt.arrayPointerType(rt.charTypeLiteral, +c[1]);
    else if (prim(f.type)) try { b = rt.simpleType(f.type.split(' ')); } catch (e) { /* ostaje osnovni tip */ }
    for (let i = 0; i < (f.stars || 1); i++) b = rt.normalPointerType(b);
    return b;
  };
  const one = (f, base) => {
    if (f.ptr) return markUn(rt.val(ptrT(f, base ? base() : rt.intTypeLiteral), rt.makeNormalPointerValue(null), true));
    if (f.type === 'string') return mkStr(rt, '');
    if (/^__zbv\d/.test(f.type)) return rt.__zbVecDef(f.type);
    if (rt.__zbSt[f.type]) return build(f.type);
    const t = prim(f.type) || rt.intTypeLiteral;
    return markUn(rt.val(t, junk(t.name), true));
  };
  const tyOf = f => (/^__zbv\d/.test(f.type) ? rt.simpleType(f.type) : f.type === 'string' ? rt.__zbStrT : rt.__zbSt[f.type] ? rt.__zbSt[f.type].t : prim(f.type) || rt.intTypeLiteral);
  const field = f => {
    if (!f.dims.length) { const x = one(f, () => tyOf(f)); x.left = true; return x; }
    const mkArr = (ds) => { const n = ds[0], et = f.ptr ? ptrT(f, tyOf(f)) : tyOf(f); const tgt = []; for (let i = 0; i < n; i++) { const e = ds.length > 1 ? mkArr(ds.slice(1)) : one(f, () => tyOf(f)); e.left = true; tgt.push(e); } return rt.val(rt.arrayPointerType(ds.length > 1 ? tgt[0].t : et, n), rt.makeArrayPointerValue(tgt, 0), true); };
    return mkArr(f.dims);
  };
  // osnovni objekt zna kojem objektu pripada
  const own = o => { for (const k in o.v.members) { if (!/^_(?:public|protected|private)_/.test(k)) continue; const m = o.v.members[k]; if (m && m.v && m.v.members && k.endsWith('_' + m.t.name.replace(/^_/, ''))) { const c = { t: o.t, v: o.v, left: true }; Object.defineProperty(m.v, '__ct', { value: c, configurable: true, writable: true, enumerable: false }); } else break; } return o; };
  const build = name => { const d = rt.__zbSt[name].def, mm = {}; for (const f of d.fields) mm[f.name] = field(f); return own({ t: rt.__zbSt[name].t, v: { members: mm }, left: false }); };
  const isS = t => !!(t && t.type === 'class' && rt.__zbSt[t.name]);
  const copy = x => {
    if (rt.__zbIsV && rt.__zbIsV(x.t)) return rt.__zbVecCopy(x);
    if (isS(x.t)) { const mm = {}, pf = new Set(rt.__zbSt[x.t.name].def.fields.filter(f => f.ptr).map(f => f.name)); for (const k in x.v.members) { const o = x.v.members[k]; mm[k] = pf.has(k) ? (o.un ? markUn(rt.val(o.t, o.v)) : rt.val(o.t, o.v)) : copy(o); mm[k].left = true; } return own({ t: x.t, v: { members: mm }, left: false }); }
    if (isStrT(x.t)) return mkStr(rt, strOf(rt, x));
    // (scanf može ostaviti prazna mjesta u nizu znakova)
    if (rt.isArrayType(x)) return rt.val(x.t, rt.makeArrayPointerValue(Array.from(x.v.target, e => { const c = e && e.t ? copy(e) : rt.val(x.t.eleType, 0); c.left = true; return c; }), x.v.position), false);
    return x.un ? markUn(rt.val(x.t, x.v)) : rt.val(x.t, x.v);
  };
  // dodjela mijenja članove na mjestu: pokazivači na njih ostaju ispravni
  const into = (l, x) => { const S0 = rt.__zbSt[(x.t || l.t).name], pf = new Set(S0 ? S0.def.fields.filter(f => f.ptr && !f.dims.length).map(f => f.name) : []); for (const k in x.v.members) { const a = l.v.members[k], b = x.v.members[k]; if (!a || pf.has(k) && a !== b && (rt.isArrayType(a) || rt.isArrayType(b)) && (a.t = b.t, a.v = b.v, a.un = b.un, true)) { if (!a) l.v.members[k] = b; continue; } if (isS(a.t) && isS(b.t)) { into(a, b); continue; } if (rt.isArrayType(a) && rt.isArrayType(b) && Array.isArray(a.v.target) && a.v.target.length === b.v.target.length) { b.v.target.forEach((e, i) => { const o = a.v.target[i]; if (!o || !o.t) a.v.target[i] = e; else if (isS(o.t)) into(o, e); else { o.v = e.v; o.t = e.t; o.un = e.un; } }); continue; } a.v = b.v; a.t = b.t; a.un = b.un; } };
  rt.__zbStCopy = copy; rt.__zbIsS = isS;
  for (const d of D) {
    const t = rt.newClass(d.name, d.fields.map(f => ({ name: f.name, type: tyOf(f), initialize: () => field(f) })));
    rt.__zbSt[d.name] = { def: d, t };
  }
  const op = f => ({ default: f });
  for (const d of D) {
    const h = rt.types[rt.getTypeSignature(rt.__zbSt[d.name].t)].handlers;
    h['o(=)'] = op((r, l, x) => { if (!l.left) rt.raiseException('lijevo od = mora biti varijabla'); if (x.t.name === '__zbbr') x = rt.__zbLike(l, x); if (!isS(x.t) || x.t.name !== l.t.name) rt.raiseException('vrijednost nije struktura ' + l.t.name); into(l, copy(x)); return l; });
    h['o(&)'] = op((r, x, y) => { if (y !== undefined) rt.raiseException('& nije definiran za strukturu ' + d.name); return rt.val(rt.normalPointerType(x.t), rt.makeNormalPointerValue(x)); });
  }
  // nova vrijednost (deklaracija, parametar, return): kopija članova
  const clone = rt.clone;
  rt.clone = function (x, p) { if (x && isS(x.t) && x.v && x.v.members) { const c = copy(x); c.left = !!p; return c; } return clone.apply(this, arguments); };
  const dv = rt.defaultValue;
  rt.defaultValue = function (t, left) { if (isS(t)) { const v = build(t.name); v.left = !!left; return v; } return dv.apply(this, arguments); };
};
