/* EduCodeBoard: datoteke i iznimke u Javi, C#-u i JavaScriptu (učitava runner.js; koristi njegovo spremište FS).
   jTry(kod): try/catch/finally, try s resursima, using, throw → JavaScript, broj redaka ostaje isti
   JFILES, CFILES: klase za rad s datotekama; jsRequire: modul fs */
'use strict';
let XL = 'java'; // jezik programa koji se izvodi: nazivi iznimki i ponašanje

/* ---------- iznimke ---------- */
const XUP = (() => {
  const T = {
    java: 'Exception:Throwable Error:Throwable RuntimeException:Exception IOException:Exception InterruptedException:Exception CloneNotSupportedException:Exception FileNotFoundException:IOException EOFException:IOException FileSystemException:IOException NoSuchFileException:FileSystemException FileAlreadyExistsException:FileSystemException MalformedInputException:IOException UncheckedIOException:RuntimeException IllegalArgumentException:RuntimeException NumberFormatException:IllegalArgumentException IllegalStateException:RuntimeException ArithmeticException:RuntimeException NullPointerException:RuntimeException ClassCastException:RuntimeException NegativeArraySizeException:RuntimeException UnsupportedOperationException:RuntimeException IndexOutOfBoundsException:RuntimeException ArrayIndexOutOfBoundsException:IndexOutOfBoundsException StringIndexOutOfBoundsException:IndexOutOfBoundsException NoSuchElementException:RuntimeException InputMismatchException:NoSuchElementException StackOverflowError:Error OutOfMemoryError:Error',
    cs: 'SystemException:Exception ApplicationException:Exception IOException:SystemException FileNotFoundException:IOException DirectoryNotFoundException:IOException EndOfStreamException:IOException FormatException:SystemException ArgumentException:SystemException ArgumentNullException:ArgumentException ArgumentOutOfRangeException:ArgumentException ArithmeticException:SystemException DivideByZeroException:ArithmeticException OverflowException:ArithmeticException IndexOutOfRangeException:SystemException InvalidOperationException:SystemException ObjectDisposedException:InvalidOperationException NullReferenceException:SystemException InvalidCastException:SystemException KeyNotFoundException:SystemException NotImplementedException:SystemException NotSupportedException:SystemException UnauthorizedAccessException:SystemException StackOverflowException:SystemException'
  };
  const r = {}; for (const l in T) r[l] = Object.fromEntries(T[l].split(' ').map(x => x.split(':'))); return r;
})();
const xfull = c => XL === 'cs'
  ? (/^(?:IO|FileNotFound|DirectoryNotFound|EndOfStream)Exception$/.test(c) ? 'System.IO.' : c === 'KeyNotFoundException' ? 'System.Collections.Generic.' : 'System.') + c
  : (/^(?:IO|FileNotFound|EOF|UncheckedIO)Exception$/.test(c) ? 'java.io.' : /^(?:FileSystem|NoSuchFile|FileAlreadyExists)Exception$/.test(c) ? 'java.nio.file.' : /^(?:NoSuchElement|InputMismatch)Exception$/.test(c) ? 'java.util.' : 'java.lang.') + c;
class ZExc extends Error {
  constructor(c, m, h) { super(m === undefined || m === null ? '' : String(m)); this.cls = c; this.msg = m === undefined ? null : m; this.h = h || ''; }
  getMessage() { return this.msg; } getLocalizedMessage() { return this.msg; }
  get Message() { return this.msg === null ? (this.cls === 'Exception' ? "Exception of type 'System.Exception' was thrown." : CXM[this.cls] || "Exception of type '" + xfull(this.cls) + "' was thrown.") : this.msg; }
  toString() { return xfull(this.cls) + (XL === 'cs' ? ': ' + this.Message : this.msg === null ? '' : ': ' + this.msg); }
  printStackTrace() { err(this.toString() + '\n'); }
  getStackTrace() { return []; } get StackTrace() { return ''; } get InnerException() { return null; } getCause() { return null; }
  getClass() { return { getName: () => xfull(this.cls), getSimpleName: () => this.cls, toString: () => 'class ' + xfull(this.cls) }; }
  GetType() { return { Name: this.cls, FullName: xfull(this.cls), toString: () => xfull(this.cls) }; }
}
const CXM = { FormatException: 'One of the identified items was in an invalid format.', DivideByZeroException: 'Attempted to divide by zero.', IndexOutOfRangeException: 'Index was outside the bounds of the array.', NullReferenceException: 'Object reference not set to an instance of an object.', ArgumentException: 'Value does not fall within the expected range.', FileNotFoundException: 'Unable to find the specified file.', IOException: 'I/O error occurred.', InvalidOperationException: 'Operation is not valid due to the current state of the object.', NotImplementedException: 'The method or operation is not implemented.', OverflowException: 'Arithmetic operation resulted in an overflow.' };
// svaka greška pogona postaje iznimka jezika; prekidi ploče (kraj ulaza, previše koraka, exit) prolaze dalje
function __exc(x) {
  if (x instanceof ZExc || !(x instanceof Error)) return x;
  const cs = XL === 'cs', t = String(x.message), m = /^(?:System\.(?:IO\.)?)?(\w+(?:Exception|Error)): ([\s\S]*)$/.exec(t);
  if (m) return new ZExc(m[1], m[2]);
  if (/call stack/.test(t)) return new ZExc(cs ? 'StackOverflowException' : 'StackOverflowError');
  if (x instanceof TypeError) return new ZExc(cs ? 'NullReferenceException' : 'NullPointerException', cs ? undefined : t);
  if (x instanceof RangeError) return new ZExc(cs ? 'OverflowException' : 'NegativeArraySizeException', cs ? undefined : t);
  return x;
}
function __isx(x, ...n) {
  { const o = self.__zbxOwn && self.__zbxOwn(x); if (o) { if (!n.length || o.some(c => n.includes(c))) return true; for (let c = o[o.length - 1], i = 0; c && i < 9; c = XUP[XL][c] || (/^(?:Throwable|Exception)$/.test(c) ? '' : 'Exception'), i++) if (n.includes(c)) return true; return false; } }
  if (!(x instanceof ZExc)) return x instanceof Error && !x.__zbSyn && (!n.length || n.some(c => /^(?:Exception|Throwable)$/.test(c)));
  if (!n.length) return true;
  for (let c = x.cls, i = 0; c && i < 9; c = XUP[XL][c] || (/^(?:Throwable|Exception)$/.test(c) ? '' : 'Exception'), i++) if (n.includes(c)) return true;
  return false;
}
const __newx = (c, m) => new ZExc(c, m instanceof ZExc ? m.toString() : m);
const __close = (...a) => { for (const x of a.reverse()) if (x && x.close) x.close(); else if (x && x.Dispose) x.Dispose(); };

/* zapis se mijenja prije ostalih pretvorbi (tekstovi su već zamijenjeni oznakama) */
function jTry(s) {
  // imena koja su u JavaScriptu rezervirana (npr. BufferedReader in): in_zb, a u tablici opet in
  const RW = XL === 'java' ? 'in|let|function|typeof|with|export|delete|debugger|await|arguments|eval' : 'let|function|with|export|delete|debugger|arguments|eval';
  s = s.replace(new RegExp('(?<![\\w.$])(' + RW + ')\\b(?!\\s*\\()', 'g'), '$1_zb');
  if (XL === 'cs') s = s.replace(/\bis\s+not\s+null\b/g, '!= null').replace(/\bis\s+null\b/g, '== null').replace(/,\s*(?:System\.Globalization\.)?(?:CultureInfo\.\w+|NumberStyles\.\w+)/g, m => m.replace(/[^\n]/g, ''));
  if (!/\b(?:try|throw|throws|using|\w+(?:Exception|Error))\b|\bSystem\.in\b|\bjava\.|\bSystem\.IO\.|\(\s*char\s*\)\s*[A-Za-z_][\w.]*\(|\w\?\s+\w+\s*[=;]/.test(s)) return s;
  const nl = t => t.replace(/[^\n]/g, ''), MK = '\u0002';
  const end = (k, o, c) => { let d = 0; for (let i = k; i < s.length; i++) { if (s[i] === o) d++; else if (s[i] === c && --d === 0) return i; } return -1; };
  const TP = '[A-Za-z_][\\w.]*(?:\\s*<[^;=(){}]*>)?\\??(?:\\s*\\[\\s*\\])*';
  s = s.replace(/\bjava\.(?:io|util|nio\.file|nio\.charset|util\.stream)\.(?=[A-Z])|\bSystem\.IO\.(?=[A-Z])/g, '');
  s = s.replace(/\)(\s*)throws\s+[\w.,\s]+?(?=\s*\{)/g, (m, a) => ')' + a + nl(m.slice(1 + a.length)));
  // tip koji može biti null (C#): string? red
  s = s.replace(/\b(string|String|int|double|bool|boolean|char|StreamReader|StreamWriter)\?(?=\s+\w+\s*[=;,)])/g, '$1');
  s = s.replace(/\bnew\s+(\w*(?:Exception|Error))\s*\(\s*/g, (m, c) => (new RegExp('\\bclass\\s+' + c + '\\b').test(s) ? m : '__newx("' + c + '", ' + nl(m))).replace(/(__newx\("\w+"), (\n*)\)/g, '$1$2)');
  // (char) s.Read() → znak
  for (let k = 0, m; k < 200 && (m = /\(\s*char\s*\)\s*(?=[A-Za-z_][\w.]*\()/.exec(s)); k++) { const a = m.index + m[0].length, e = end(s.indexOf('(', a), '(', ')'); if (e < 0) break; s = s.slice(0, m.index) + 'String.fromCharCode(' + s.slice(a, e + 1) + ')' + s.slice(e + 1); }
  // using X x = …; do kraja bloka
  for (let k = 0; k < 60; k++) {
    const L = [...s.matchAll(new RegExp('\\busing\\s+(' + TP + ')\\s+(\\w+)(?=\\s*=)', 'g'))], m = L[L.length - 1]; if (!m) break;
    let d = 0, i = m.index; for (; i < s.length; i++) { if ('([{'.includes(s[i])) d++; else if (')]}'.includes(s[i])) d--; else if (s[i] === ';' && !d) break; }
    let j = i + 1; for (d = 0; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d < 0) break; }
    s = s.slice(0, m.index) + 'let ' + m[2] + s.slice(m.index + m[0].length, i + 1) + ' try {' + s.slice(i + 1, j) + '} finally {__close(' + m[2] + ');}' + s.slice(j);
  }
  // try (X x = …; …) { … } i using (X x = …) naredba
  let u = 0;
  for (let k = 0; k < 60; k++) {
    const L = [...s.matchAll(/\b(try|using)\s*\(/g)], m = L[L.length - 1]; if (!m) break;
    const a = m.index + m[0].length - 1, b = end(a, '(', ')'); if (b < 0) break;
    const vs = [], parts = []; { let d = 0, p = a + 1; for (let i = p; i <= b; i++) { if (i === b || s[i] === ';' && !d) { parts.push(s.slice(p, i)); p = i + 1; } else if ('({['.includes(s[i])) d++; else if (')}]'.includes(s[i])) d--; } }
    const dcl = parts.filter(x => x.trim()).map(x => { const q = new RegExp('^(\\s*)(?:final\\s+)?' + TP + '\\s+(\\w+)\\s*=(?!=)').exec(x); if (q) { vs.push(q[2]); return q[1] + 'let ' + q[2] + ' =' + x.slice(q[0].length) + ';'; } const n = '__u' + u++; vs.push(n); return 'let ' + n + ' = ' + x + ';'; }).join('');
    let c = b + 1; while (/\s/.test(s[c] || '')) c++;
    let e, body;
    if (s[c] === '{') { e = end(c, '{', '}'); if (e < 0) break; body = s.slice(b + 1, c) + s.slice(c, e + 1); }
    else { let d = 0; for (e = c; e < s.length; e++) { if ('({['.includes(s[e])) d++; else if (')}]'.includes(s[e])) { if (--d === 0 && s[e] === '}') break; } else if (s[e] === ';' && !d) break; } body = '{' + s.slice(b + 1, e + 1) + '}'; }
    const core = dcl + ' try ' + body + ' finally {__close(' + vs.join(', ') + ');}', T = m[1] === 'try' && /^\s*(?:catch|finally)\b/.test(s.slice(e + 1));
    s = s.slice(0, m.index) + (T ? 'try {' : '{') + nl(m[0]) + core + '}' + s.slice(e + 1);
  }
  // catch (A | B e) { … } catch (C e) { … } → jedan catch
  for (let k = 0, n = 0; k < 200; k++, n++) {
    const L = [...s.matchAll(/\btry(?=\s*\{)/g)], m = L[L.length - 1]; if (!m) break;
    let p = end(s.indexOf('{', m.index), '{', '}'); if (p < 0) break; p++;
    let r = s.slice(0, m.index) + MK + 'ry' + s.slice(m.index + 3, p), first = true; const X = '__e' + n;
    for (;;) {
      const h = /^(\s*)catch\s*(?:\(([^()]*)\))?(\s*)(when\s*\()?/.exec(s.slice(p)); if (!h) break;
      let q = p + h[0].length, cond = ''; if (h[4]) { const z = end(q - 1, '(', ')'); if (z < 0) break; cond = s.slice(q, z).replace(/\b(\w+)\s+is\s+([\w.]+)/g, (m, v, c) => '__isx(' + v + ', "' + c.split('.').pop() + '")'); q = z + 1; }
      while (/\s/.test(s[q] || '')) q++; if (s[q] !== '{') break;
      const e = end(q, '{', '}'); if (e < 0) break;
      const d = /^\s*(?:final\s+)?([\w.|\s]*?[\w.])(?:\s+(\w+))?\s*$/.exec(h[2] || ''), ts = d ? d[1].split('|').map(x => '"' + x.trim().split('.').pop() + '"') : [], v = d && d[2];
      const body = s.slice(q + 1, e).replace(/\bthrow\s*;/g, 'throw ' + X + ';');
      r += h[1] + (first ? 'catch (' + X + ') {' : ' else ') + 'if (__isx(' + (first ? X + ' = __exc(' + X + ')' : X) + ts.map(x => ', ' + x).join('') + ')' + (cond ? ' && ((' + (v || '_') + ') => (' + cond + '))(' + X + ')' : '') + ') {' + nl(s.slice(p + h[1].length, q)) + (v ? 'let ' + v + ' = ' + X + ';' : '') + body + '}';
      first = false; p = e + 1;
    }
    if (!first) r += ' else throw ' + X + ';}';
    s = r + s.slice(p);
  }
  return s.replace(/\u0002ry/g, 'try');
}

/* ---------- zajedničko: čitanje i pisanje ---------- */
const utf8n = s => { let n = 0; for (const c of s) { const k = c.codePointAt(0); n += k < 128 ? 1 : k < 2048 ? 2 : k < 65536 ? 3 : 4; } return n; };
const fnm = x => (x && x.__fn !== undefined ? x.__fn : x === null || x === undefined ? '' : String(x));
const HINT = n => ' (datoteka „' + n + '” ne postoji; dodaj je gumbom +)';
const nofile = n => (XL === 'cs' ? new ZExc('FileNotFoundException', "Could not find file '" + n + "'.", HINT(n)) : new ZExc('FileNotFoundException', n + ' (No such file or directory)', HINT(n)));
// čitač datoteke: položaj se pamti za izvođenje korak po korak
class ZRd {
  constructor(n) { n = fnm(n); this.n = FS.name(n); this.f = FS.open(n, { r: true }); if (!this.f) throw nofile(n); this.cl = false; }
  ck() { if (this.cl) throw XL === 'cs' ? new ZExc('ObjectDisposedException', 'Cannot read from a closed TextReader.') : new ZExc('IOException', 'Stream closed'); return this.f; }
  get t() { const d = this.f.nd; return d.pend ? d.t.slice(0, -d.pend) : d.t; }
  eof() { const f = this.ck(); return f.pos >= this.t.length; }
  line() { const f = this.ck(), t = this.t; if (f.pos >= t.length) return null; const i = t.indexOf('\n', f.pos), r = t.slice(f.pos, i < 0 ? t.length : i); FS.at(f, i < 0 ? t.length : i + 1); return r; }
  rest() { const f = this.ck(), r = this.t.slice(f.pos); FS.at(f, this.t.length); return r; }
  ch(k) { const f = this.ck(), t = this.t; if (f.pos >= t.length) return -1; const c = t.charCodeAt(f.pos); if (!k) FS.at(f, f.pos + 1); return c; }
}
// tipkovnica (polje Ulaz) kao čitač
class ZIn {
  constructor(sc) { this.s = sc; }
  ck() {} eof() { return !this.s.hasNextLine(); }
  line() { if (self.__zbNeed) return this.s.nextLine(); return this.s.hasNextLine() ? this.s.nextLine() : null; }
  rest() { let r = ''; while (this.s.hasNextLine()) r += this.s.nextLine() + '\n'; return r; }
  ch(k) { return this.s.__ch(k); }
}
// pisač: tekst se na ploči vidi odmah, ali je do close(), flush() ili punog međuspremnika nesiguran (nd.pend znakova):
// čitač ga još ne vidi, a na kraju programa bez close() nestaje, kao i u pravom programu
let OPENW = new Set();
class ZWr {
  constructor(n, app) {
    n = fnm(n); this.f = FS.open(n, { w: true, mk: true, trunc: !app, app });
    if (!this.f) throw XL === 'cs' ? new ZExc('DirectoryNotFoundException', "Could not find a part of the path '" + n + "'.") : new ZExc('FileNotFoundException', n + ' (No such file or directory)');
    this.cl = false; OPENW.add(this);
  }
  put(s) { if (this.cl) throw XL === 'cs' ? new ZExc('ObjectDisposedException', 'Cannot write to a closed TextWriter.') : new ZExc('IOException', 'Stream closed'); s = String(s); if (!s) return; const d = this.f.nd; FS.put(this.f, s); d.pend = (d.pend || 0) + s.length; if (d.pend >= (XL === 'cs' ? 4096 : 8192)) this.flush(); }
  flush() { this.f.nd.pend = 0; }
  close() { if (!this.cl) { this.flush(); this.cl = true; OPENW.delete(this); } }
}
class ZOut { put(s) { out(s); } flush() {} close() {} }
// kraj programa: nezatvoreni pisač nije zapisao tekst
function filesEnd() {
  const W = new Map([...OPENW].filter(w => w.f.nd.pend).map(w => [w.f.n, w.f.nd])), L = [...W.keys()], n = XL === 'cs' ? 'Close()' : 'close()'; OPENW = new Set();
  for (const [k, d] of W) { d.t = d.t.slice(0, -d.pend); d.pend = 0; FS.log.push(['s', k, d.t]); }
  return L.length ? 'Tekst nije zapisan u ' + (L.length > 1 ? 'datoteke ' : 'datoteku ') + L.join(', ') + ': nedostaje ' + n + '.\n' : '';
}
const fread = n => { const r = new ZRd(n); return r.rest(); };
const fwrite = (n, s, app) => { const w = new ZWr(n, app); w.put(s); w.close(); };
const flines = t => { const r = t.split('\n'); if (r[r.length - 1] === '') r.pop(); return r; };

/* ---------- Java ---------- */
const jch = x => (typeof x === 'number' ? String.fromCharCode(x) : Array.isArray(x) ? x.join('') : jstr(x));
class JReader {
  constructor(x) { this.r = x instanceof JReader ? x.r : x && x.nextLine && !x.__fsc ? new ZIn(x) : x instanceof ZRd || x instanceof ZIn ? x : new ZRd(x); }
  get __zbf() { return true; }
  readLine() { return this.r.line(); } read() { return this.r.ch(); } ready() { return !this.r.eof(); }
  lines() { const a = []; for (let l; (l = this.r.line()) !== null;) a.push(l); return jstream(a); }
  close() { this.r.cl = true; }
}
class JWriter {
  constructor(x, app) {
    if (x instanceof JWriter) { this.w = x.w; this.af = this.constructor.name === 'PrintWriter' && app === true; }
    else if (x && x.__out) { this.w = new ZOut(); }
    else this.w = new ZWr(x, app === true);
  }
  get __zbf() { return true; }
  write(x, a, n) { x = jch(x); this.w.put(a === undefined ? x : x.substr(a, n)); } append(x) { this.w.put(jch(x)); return this; }
  newLine() { this.w.put('\n'); } flush() { this.w.flush(); } close() { this.w.close(); }
}
class PrintWriter extends JWriter {
  constructor(x, app) { if (x instanceof JWriter || x && x.__out) super(x, app); else super(x); }
  print(x) { this.w.put(Array.isArray(x) && !(x instanceof ArrayList) ? x.join('') : jstr(x)); } println(x) { if (arguments.length) this.print(x); this.w.put('\n'); if (this.af) this.w.flush(); }
  printf(f, ...a) { this.w.put(fmt(f, ...a)); return this; } format(f, ...a) { return this.printf(f, ...a); } checkError() { return false; }
}
class JFile {
  constructor(a, b) { this.__fn = b === undefined ? fnm(a) : fnm(a) + '/' + fnm(b); }
  get k() { return FS.name(this.__fn); }
  exists() { FS.used = true; return FS.m.has(this.k) || /^\.?$/.test(this.k); } isFile() { return FS.m.has(this.k); } isDirectory() { return /^\.?$/.test(this.k); } canRead() { return this.exists(); } canWrite() { return this.exists(); }
  get length() { const x = FS.m.get(this.k); return x ? utf8n(x.t) : 0; }
  getName() { return this.__fn.split('/').pop(); } getPath() { return this.__fn; } getAbsolutePath() { return '/' + this.k; } getParent() { return null; }
  delete() { return FS.del(this.__fn); } renameTo(f) { return FS.ren(this.__fn, f.__fn); }
  createNewFile() { if (this.exists()) return false; FS.open(this.__fn, { w: true, mk: true }); return true; }
  toPath() { return this; } toFile() { return this; } getFileName() { return this.getName(); } toAbsolutePath() { return new JFile(this.getAbsolutePath()); }
  toString() { return this.__fn; } equals(o) { return o instanceof JFile && o.__fn === this.__fn; }
}
const nsf = n => new ZExc('NoSuchFileException', n, HINT(n)), jpath = (...a) => new JFile(a.map(fnm).join('/'));
const jneed = p => { FS.used = true; if (!FS.m.has(FS.name(fnm(p)))) throw nsf(fnm(p)); return fnm(p); };
const jopt = (o, x) => o.flat().includes(x);
const jwr = (p, s, o) => { const n = fnm(p), h = FS.m.has(FS.name(n)); if (!h && o.length && !jopt(o, 'CREATE') && !jopt(o, 'CREATE_NEW')) throw nsf(n); if (h && jopt(o, 'CREATE_NEW')) throw new ZExc('FileAlreadyExistsException', n); fwrite(n, s, jopt(o, 'APPEND')); return p; };
const nocs = o => o.filter(x => x !== 'UTF-8');
const jcopy = (mv, a, b, ...o) => { const x = jneed(a), y = fnm(b); if (FS.name(x) === FS.name(y)) return b; if (FS.m.has(FS.name(y)) && !jopt(o, 'REPLACE_EXISTING')) throw new ZExc('FileAlreadyExistsException', y); if (mv) FS.ren(x, y); else fwrite(y, fread(x)); return b; };
const JFILES = {
  ZExc, __exc, __isx, __newx, __close,
  File: JFile, Path: { of: jpath }, Paths: { get: jpath },
  FileReader: class FileReader extends JReader {}, InputStreamReader: class InputStreamReader extends JReader {}, FileInputStream: class FileInputStream extends JReader {}, BufferedReader: class BufferedReader extends JReader {},
  FileWriter: class FileWriter extends JWriter {}, OutputStreamWriter: class OutputStreamWriter extends JWriter {}, FileOutputStream: class FileOutputStream extends JWriter {}, BufferedWriter: class BufferedWriter extends JWriter { constructor(x) { super(x); } }, PrintWriter,
  Scanner: function (x) {
    if (typeof x === 'string') return scanner(x, {});
    if (x && x.nextLine) return x;
    if (x instanceof JFile) { const r = new ZRd(x); return scanner(() => r.t, r); }
    const r = x.r; return r instanceof ZIn ? r.s : scanner(() => r.t, r);
  },
  StandardCharsets: { UTF_8: 'UTF-8', US_ASCII: 'UTF-8', ISO_8859_1: 'UTF-8' }, StandardOpenOption: Object.fromEntries('APPEND CREATE CREATE_NEW TRUNCATE_EXISTING WRITE READ'.split(' ').map(x => [x, x])), StandardCopyOption: { REPLACE_EXISTING: 'REPLACE_EXISTING' },
  Files: {
    readString: p => fread(jneed(p)), readAllLines: p => new ArrayList([...flines(fread(jneed(p)))]), lines: p => jstream(flines(fread(jneed(p)))), readAllBytes: p => fread(jneed(p)),
    writeString: (p, s, ...o) => jwr(p, String(s), nocs(o)), write: (p, s, ...o) => jwr(p, typeof s === 'string' ? s : [...s].map(x => jstr(x) + '\n').join(''), nocs(o)),
    exists: p => new JFile(p).exists(), notExists: p => !new JFile(p).exists(), isRegularFile: p => new JFile(p).isFile(), isDirectory: p => new JFile(p).isDirectory(), size: p => { jneed(p); return new JFile(p).length; },
    delete: p => { FS.del(jneed(p)); }, deleteIfExists: p => FS.del(fnm(p)), createFile: p => { if (!new JFile(p).createNewFile()) throw new ZExc('FileAlreadyExistsException', fnm(p)); return p; },
    copy: (...a) => jcopy(false, ...a), move: (...a) => jcopy(true, ...a),
    newBufferedReader: p => new JFILES.BufferedReader(new JReader(jneed(p))), newBufferedWriter: (p, ...o) => { jwr(p, '', nocs(o)); return new JFILES.BufferedWriter(new JWriter(p, true)); }
  }
};
// StringBuilder (Java i C#)
class ZSB {
  constructor(s) { this.s = typeof s === 'string' ? s : ''; }
  ap(x) { this.s += XL === 'cs' ? (Array.isArray(x) ? x.join('') : csstr(x)) : jstr(x); return this; }
  append(x) { return this.ap(x); } Append(x, n) { return this.ap(n === undefined ? x : csstr(x).repeat(n)); } AppendLine(x) { if (arguments.length) this.ap(x); this.s += '\n'; return this; }
  toString() { return this.s; } ToString() { return this.s; } get length() { return this.s.length; } set length(n) { this.s = this.s.slice(0, n); } setLength(n) { this.s = this.s.slice(0, n); }
  charAt(i) { return this.s.charAt(i); } indexOf(x) { return this.s.indexOf(x); } isEmpty() { return !this.s; }
  reverse() { this.s = [...this.s].reverse().join(''); return this; } insert(i, x) { x = jstr(x); this.s = this.s.slice(0, i) + x + this.s.slice(i); return this; } Insert(i, x) { return this.insert(i, csstr(x)); }
  deleteCharAt(i) { this.s = this.s.slice(0, i) + this.s.slice(i + 1); return this; } delete(a, b) { this.s = this.s.slice(0, a) + this.s.slice(b); return this; } Remove(a, n) { return this.delete(a, a + n); }
  setCharAt(i, c) { this.s = this.s.slice(0, i) + c + this.s.slice(i + 1); } replaceAll(a, b) { this.s = this.s.split(a).join(b); return this; } Clear() { this.s = ''; return this; } substring(a, b) { return this.s.slice(a, b); }
}
JFILES.StringBuilder = JFILES.StringBuffer = ZSB;
Object.defineProperty(String.prototype, 'getBytes', { value() { return this.valueOf(); }, enumerable: false, configurable: true });

/* ---------- C# ---------- */
class StreamReader {
  constructor(x) { this.r = new ZRd(x); }
  get __zbf() { return true; }
  ReadLine() { return this.r.line(); } ReadToEnd() { return this.r.rest(); } Read() { return this.r.ch(); } Peek() { return this.r.ch(true); } get EndOfStream() { return this.r.eof(); }
  Close() { this.r.cl = true; } Dispose() { this.Close(); }
}
class StreamWriter {
  constructor(x, app) { this.w = new ZWr(x, app === true); this.af = false; }
  get __zbf() { return true; }
  get AutoFlush() { return this.af; } set AutoFlush(v) { this.af = v; if (v) this.w.flush(); }
  tx(a) { return a.length > 1 && typeof a[0] === 'string' ? csformat(...a) : a.length ? (Array.isArray(a[0]) && typeof a[0][0] === 'string' && !(a[0] instanceof ArrayList) ? a[0].join('') : csstr(a[0])) : ''; }
  Write(...a) { this.w.put(this.tx(a)); if (this.af) this.w.flush(); } WriteLine(...a) { this.w.put(this.tx(a) + '\n'); if (this.af) this.w.flush(); }
  Flush() { this.w.flush(); } Close() { this.w.close(); } Dispose() { this.w.close(); }
}
const cneed = n => { n = fnm(n); FS.used = true; if (!FS.m.has(FS.name(n))) throw nofile(n); return n; };
const clines = a => [...a].map(x => csstr(x) + '\n').join('');
const cexists = b => new ZExc('IOException', "The file '" + b + "' already exists.");
const CFILES = {
  ZExc, __exc, __isx, __newx, __close, StreamReader, StreamWriter, StringBuilder: ZSB,
  FileInfo: class FileInfo { constructor(n) { this.__fn = fnm(n); } get Exists() { FS.used = true; return FS.m.has(FS.name(this.__fn)); } get length() { cneed(this.__fn); return utf8n(FS.m.get(FS.name(this.__fn)).t); } get Name() { return this.__fn.split('/').pop(); } get Extension() { return CFILES.Path.GetExtension(this.__fn); } get FullName() { return '/' + FS.name(this.__fn); } Delete() { FS.del(this.__fn); } toString() { return this.__fn; } },
  File: {
    ReadAllText: n => fread(n), ReadAllLines: n => flines(fread(n)), ReadLines: n => flines(fread(n)),
    WriteAllText: (n, s) => fwrite(n, csstr(s)), WriteAllLines: (n, a) => fwrite(n, clines(a)), AppendAllText: (n, s) => fwrite(n, csstr(s), true), AppendAllLines: (n, a) => fwrite(n, clines(a), true),
    OpenText: n => new StreamReader(n), CreateText: n => new StreamWriter(n), AppendText: n => new StreamWriter(n, true), Create: n => { fwrite(n, ''); return { Close() {}, Dispose() {}, __zbf: true }; },
    Exists: n => { FS.used = true; return FS.m.has(FS.name(fnm(n))); }, Delete: n => { FS.used = true; FS.del(n); },
    Copy: (a, b, o) => { cneed(a); if (FS.m.has(FS.name(b)) && !o) throw cexists(b); fwrite(b, fread(a)); }, Move: (a, b, o) => { cneed(a); if (FS.m.has(FS.name(b)) && !o) throw cexists(b); FS.ren(a, b); }
  },
  char: Object.freeze({
    IsDigit: c => /^\d$/.test(c), IsNumber: c => /^\d$/.test(c), IsLetter: c => /^\p{L}$/u.test(c), IsLetterOrDigit: c => /^[\p{L}\d]$/u.test(c), IsWhiteSpace: c => /^\s$/.test(c), IsPunctuation: c => /^\p{P}$/u.test(c),
    IsUpper: c => c !== c.toLowerCase(), IsLower: c => c !== c.toUpperCase(), ToUpper: c => c.toUpperCase(), ToLower: c => c.toLowerCase(), GetNumericValue: c => (/^\d$/.test(c) ? +c : -1)
  }),
  Path: { Combine: (...a) => a.filter(Boolean).join('/'), GetFileName: s => s.split('/').pop(), GetExtension: s => (/\.[^.\/]*$/.exec(s) || [''])[0], GetFileNameWithoutExtension: s => s.split('/').pop().replace(/\.[^.]*$/, '') },
  Environment: { NewLine: '\n', Exit: c => { throw { __exit: c }; } }, Encoding: { UTF8: 0, Default: 0, ASCII: 0, Unicode: 0 },
  __conv: (a, f) => [...a].map(x => f(x)), __emptyw: s => s === null || s === undefined || !String(s).trim()
};

/* ---------- JavaScript: modul fs (Node.js) ---------- */
// import … from 'fs' → require, u istom retku
const jsMod = c => (/^[ \t]*import\b/m.test(c) ? c.replace(/^([ \t]*)import\s+(?:\*\s+as\s+([\w$]+)|([\w$]+)|(\{[^}]*\}))\s+from\s+(["'][^"'\n]*["'])/gm, (m, a, s, d, b, q) => a + 'const ' + (s || d || b.replace(/\bas\b/g, ':')) + ' = require(' + q + ')') : c);
class ZBuf { constructor(s) { this.s = s; } toString() { return this.s; } get length() { return utf8n(this.s); } get __buf() { const b = [...new TextEncoder().encode(this.s)], h = b.slice(0, 50).map(x => x.toString(16).padStart(2, '0')).join(' '); return '<Buffer' + (h ? ' ' + h : '') + (b.length > 50 ? ' ... ' + (b.length - 50) + ' more byte' + (b.length > 51 ? 's' : '') : '') + '>'; } }
let JSQ = [];
const nerr = (sys, n, n2) => { const e = new Error("ENOENT: no such file or directory, " + sys + " '" + n + "'" + (n2 ? " -> '" + n2 + "'" : '')); Object.assign(e, { errno: -2, code: 'ENOENT', syscall: sys, path: n }); Object.defineProperty(e, 'h', { value: HINT(n), enumerable: false }); return e; };
function jsFs(input, rd) {
  const nm = n => { if (typeof n !== 'string') { const e = new TypeError('The "path" argument must be of type string or an instance of Buffer or URL. Received ' + (n === undefined ? 'undefined' : 'type ' + typeof n)); e.code = 'ERR_INVALID_ARG_TYPE'; throw e; } FS.used = true; return n; };
  const has = n => FS.m.has(FS.name(n)), need = (n, sys, b) => { if (!has(nm(n))) throw nerr(sys, n, b); return n; };
  const data = x => { if (x instanceof ZBuf) return x.s; if (typeof x !== 'string') { const e = new TypeError('The "data" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received ' + (x === undefined || x === null ? String(x) : typeof x === 'object' ? 'an instance of ' + (x.constructor && x.constructor.name || 'Object') : 'type ' + typeof x + ' (' + x + ')')); e.code = 'ERR_INVALID_ARG_TYPE'; throw e; } return x; };
  const fl = o => (o && typeof o === 'object' && o.flag) || '';
  const wr = (n, s, app) => { s = data(s); const f = FS.open(nm(n), { w: true, mk: true, trunc: !app, app }); if (!f) throw nerr('open', n); FS.put(f, s); };
  const D = new Map(); let dn = 3; const fd = (d, k) => { const f = D.get(d); if (!f) { const e = new Error('EBADF: bad file descriptor, ' + k); e.code = 'EBADF'; throw e; } return f; };
  const F = {
    openSync: (n, k = 'r') => { nm(n); if (k === 'r') need(n, 'open'); const f = FS.open(n, k === 'r' ? { r: true } : { w: true, mk: true, trunc: k[0] === 'w', app: k[0] === 'a' }); if (!f) throw nerr('open', n); D.set(dn, f); return dn++; },
    writeSync: (d, s) => { const f = fd(d, 'write'); if (!f.w) fd(-1, 'write'); s = data(s); FS.put(f, s); return utf8n(s); }, closeSync: d => { fd(d, 'close'); D.delete(d); },
    readFileSync: (n, o) => {
      const enc = typeof o === 'string' ? o : o && o.encoding; let s;
      if (n === 0 || n === '/dev/stdin') { s = ''; for (let l; (l = rd()) !== null;) s += l + '\n'; if (!/\n$/.test(input)) s = s.slice(0, -1); }
      else { let f; if (typeof n === 'number') f = fd(n, 'read'); else { need(n, 'open'); f = FS.open(n, { r: true }); } s = f.nd.t; FS.at(f, s.length); }
      return enc ? s : new ZBuf(s);
    },
    writeFileSync: (n, s, o) => wr(n, s, fl(o) === 'a'), appendFileSync: (n, s) => wr(n, s, true), existsSync: n => { FS.used = true; return has(String(n)) || n === '.'; },
    unlinkSync: n => { FS.del(need(n, 'unlink')); }, rmSync: (n, o) => { if (o && o.force && !has(nm(n))) return; FS.del(need(n, 'rm')); }, renameSync: (a, b) => { need(a, 'rename', b); FS.ren(a, b); }, copyFileSync: (a, b) => { need(a, 'copyfile', b); wr(b, FS.m.get(FS.name(a)).t); },
    statSync: n => { need(n, 'stat'); return { size: utf8n(FS.m.get(FS.name(n)).t), isFile: () => true, isDirectory: () => false }; }, readdirSync: () => { FS.used = true; return [...FS.m.keys()].sort(); },
    createWriteStream: (n, o) => { wr(n, '', /^a/.test(fl(o) || (o && o.flags) || '')); return { write: s => { wr(n, s, true); return true; }, end: s => { if (s !== undefined) wr(n, s, true); }, on() { return this; }, __zbf: true }; }
  };
  // oblici s povratnom funkcijom: izvode se redom nakon glavnog dijela programa
  for (const k of ['readFile', 'writeFile', 'appendFile', 'unlink', 'rename', 'copyFile', 'stat', 'readdir']) F[k] = (...a) => {
    const cb = a.pop(); if (typeof cb !== 'function') { const e = new TypeError('The "cb" argument must be of type function. Received ' + (cb === undefined ? 'undefined' : 'type ' + typeof cb)); e.code = 'ERR_INVALID_ARG_TYPE'; throw e; }
    JSQ.push(() => { let r; try { r = F[k + 'Sync'](...a); } catch (e) { cb(e); return; } cb(null, r); });
  };
  Object.defineProperty(F, '__zbf', { value: true, enumerable: false });
  Object.defineProperty(F, 'promises', { get() { throw new Error('fs.promises na ploči nije podržan; koristi readFileSync i writeFileSync.'); }, enumerable: false });
  F.default = F; Object.defineProperty(F, 'default', { enumerable: false });
  return F;
}
function jsRequire(input, rd) {
  let F = null; JSQ = [];
  return n => {
    n = String(n).replace(/^node:/, '');
    if (n === 'fs') return F || (F = jsFs(input, rd));
    if (n === 'prompt-sync') return () => rd;
    throw new Error("Modul '" + n + "' na ploči nije dostupan (dostupan je fs; za unos koristi prompt()).");
  };
}
const jsDrain = () => { for (let i = 0; JSQ.length && i < 1e5; i++) JSQ.shift()(); };
/* Java: tekst s regularnim izrazima */
const jre = (r, f) => { r = String(r); if (/^[^\\^$.|?*+()[\]{}]*$/.test(r)) return new RegExp(r, f); try { return new RegExp(r.replace(/\\p\{(?:Punct)\}/g, '[!-\\/:-@\\[-`{-~]').replace(/\\R/g, '\\n'), f); } catch (e) { throw new Error('PatternSyntaxException: ' + r); } };
const jdol = b => String(b).replace(/\\(.)/g, (m, c) => (c === '$' ? '$$' : c)).replace(/\$(?![\d$])/g, '$$$$');
for (const [k, f] of Object.entries({
  __jsplit(r, n) { const t = this.valueOf(); if (r === '') return t.split(''); const R = jre(r, 'g'), a = []; let p = 0; if (t === '') return ['']; for (const m of t.matchAll(R)) { if (n > 0 && a.length === n - 1) break; if (!m[0] && (m.index === 0 || m.index >= t.length) || m[0] && m.index === 0 && !m[0].length) continue; a.push(t.slice(p, m.index)); p = m.index + m[0].length; } a.push(t.slice(p)); if (!n) while (a.length > 1 && a[a.length - 1] === '') a.pop(); return a.length === 1 && a[0] === '' && !n ? [] : a; },
  __jreplaceAll(a, b) { return this.valueOf().replace(jre(a, 'g'), jdol(b)); }, __jreplaceFirst(a, b) { return this.valueOf().replace(jre(a, ''), jdol(b)); },
  __jreplace(a, b) { return this.valueOf().split(String(a)).join(String(b)); }, matches(r) { return jre('^(?:' + r + ')$', '').test(this.valueOf()); }
})) Object.defineProperty(String.prototype, k, { value: f, enumerable: false, configurable: true });
ZSB.prototype.__jreplace = function (a, b, c) { this.s = this.s.slice(0, a) + c + this.s.slice(b); return this; };
Object.defineProperty(Array.prototype, '__jreplaceAll', { value(f) { return this.replaceAll(f); }, enumerable: false });
Object.defineProperty(Map.prototype, '__jreplace', { value(k, v) { if (this.has(k)) this.set(k, v); }, enumerable: false });
