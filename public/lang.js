// EduCodeBoard shared translators: source language -> JavaScript (used by the runner and the page)
// (tip)izraz -> fn(izraz); izraz smije imati ugniježđene zagrade, npr. (int)floor((double)a / b)
function castCall(s, types, fn) {
  const re = new RegExp('\\((?:' + types + ')\\)\\s*', 'g');
  const close = k => { let d = 0; for (; k < s.length; k++) { if ('([{'.includes(s[k])) d++; else if (')]}'.includes(s[k]) && --d === 0) return k + 1; } return -1; };
  let out = '', i = 0, m;
  while ((m = re.exec(s))) {
    const st = re.lastIndex; let j = st;
    // predznak i druga pretvorba ispred operanda: (int)-x, (double)!a, (int)(double)x
    { const q = /^(?:(?:-(?!-)|\+(?!\+)|[!~]|\(\s*(?:unsigned\s+)?(?:int|long|short|byte|char|double|float|decimal|bool|boolean)\s*\))\s*)+(?=[\w(\u0001'"])/.exec(s.slice(j, j + 80)); if (q && /[\w(\u0001'"]/.test(s[j + q[0].length])) j += q[0].length; }
    if (s[j] === '(') { const e = close(j); if (e < 0) continue; j = e; }
    else { const w = s.slice(j, j + 400).match(/^(?:\u0001\d+\u0001|'(?:[^'\\\n]|\\.)+'|"(?:[^"\\\n]|\\.)*"|[\w.]+)/); if (!w) continue; j += w[0].length; }
    { // (int)(p).x: članovi i indeksi vežu jače od pretvorbe
      for (;;) { if (s[j] === '(' || s[j] === '[') { const e = close(j); if (e < 0) break; j = e; continue; } const q = /^\.\w+/.exec(s.slice(j, j + 60)); if (!q) break; j += q[0].length; }
    }
    const inner = castCall(s.slice(st, j), types, fn);
    out += s.slice(i, m.index) + fn + (inner[0] === '(' && matchAll(inner) ? inner : '(' + inner + ')');
    i = j; re.lastIndex = j;
  }
  return out + s.slice(i);
}
// cijeli niz je jedna zagrada: "(a / b)" da, "(a) / (b)" ne
function matchAll(t) { let d = 0; for (let k = 0; k < t.length; k++) { if (t[k] === '(') d++; else if (t[k] === ')' && --d === 0) return k === t.length - 1; } return false; }
function stripComments(src) {
  let r = '', i = 0;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (c === '"' || c === "'") { let j = i + 1; while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1; r += src.slice(i, j + 1); i = j + 1; }
    else if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; }
    else if (c === '/' && n === '*') { const j = src.indexOf('*/', i + 2), e = j < 0 ? src.length : j + 2; r += src.slice(i, e).replace(/[^\n]/g, ''); i = e; }
    else { r += c; i++; }
  }
  return r;
}
function braceInit(s) {
  // turn `= { ... }` array initialisers into `= [ ... ]` (nested ok)
  let i;
  while ((i = s.search(/=\s*\{/)) >= 0) {
    const a = s.indexOf('{', i);
    let d = 0, j = a, inner = '';
    for (; j < s.length; j++) {
      if (s[j] === '{') d++;
      else if (s[j] === '}') { d--; if (!d) break; }
    }
    inner = s.slice(a + 1, j).replace(/\{/g, '[').replace(/\}/g, ']');
    s = s.slice(0, a) + '[' + inner + ']' + s.slice(j + 1);
  }
  return s;
}
function maskStrings(src) {
  // hide the text of string literals (and the literal parts of template literals) from the rewrites
  const strs = [];
  const keep = t => { strs.push(t); return '\u0001' + (strs.length - 1) + '\u0001'; };
  const go = s => {
    let r = '', i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '"' || c === "'") { let j = i + 1; while (j < s.length && s[j] !== c && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1; r += keep(s.slice(i, j + 1)); i = j + 1; }
      else if (c === '`') {
        let j = i + 1, seg = '`';
        while (j < s.length && s[j] !== '`') {
          if (s[j] === '\\') { seg += s.slice(j, j + 2); j += 2; continue; }
          if (s[j] === '$' && s[j + 1] === '{') {
            r += keep(seg + '${'); seg = '}';
            let d = 1, k = j + 2, q = null;
            for (; k < s.length; k++) { const x = s[k]; if (q) { if (x === '\\') k++; else if (x === q) q = null; continue; } if (x === '"' || x === "'") q = x; else if (x === '{') d++; else if (x === '}' && !--d) break; }
            r += go(s.slice(j + 2, k));
            j = k + 1; continue;
          }
          seg += s[j++];
        }
        r += keep(seg + '`'); i = j + 1;
      }
      else { r += c; i++; }
    }
    return r;
  };
  return { s: go(src), strs };
}
// Java: Math.rint zaokružuje polovice na parni broj
if (!Math.rint) Math.rint = x => (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x));
function java2js(src) {
  if (/\.\s*BYTES\b/.test(src)) src = src.replace(/"(?:[^"\\\n]|\\.)*"|\b(Integer|Short|Long|Double|Float|Character|Byte)\s*\.\s*BYTES\b/g, (w, t) => (t ? 'sizeof("' + ({ Integer: 'int', Character: 'char' }[t] || t.toLowerCase()) + '")' : w));
  const MS = maskStrings(stripComments(src));
  self.__zbInts = null;
  const js = java2jsMasked(MS.s).replace(/\u0001(\d+)\u0001/g, (m, n) => MS.strs[+n]), I = self.__zbInts;
  if (!I || !/\//.test(js)) return js;
  const r = intDivs(js, I.ints, scopeTypes(MS.s)); return r === null ? intDivs0(js, I.ints) : r;
}
// cjelobrojno dijeljenje prema stablu izraza: a * b / 2 → Math.trunc(a * b / 2), (l + d) / 2 → Math.trunc((l + d) / 2)
// vrste varijabli po funkcijama: isto ime smije u jednoj funkciji biti int, a u drugoj double
// Java, C#: { fn: funkcija → varijable, cls: klasa → atributi, mem: svi atributi, main: atributi klase s mainom }; null = različiti tipovi
function scopeTypes(s) {
  const MP = { int: 'int', long: 'int', short: 'int', byte: 'int', Integer: 'int', Long: 'int', Short: 'int', Byte: 'int', double: 'double', float: 'double', decimal: 'double', Double: 'double', Float: 'double', char: 'char', Character: 'char', boolean: 'bool', bool: 'bool', Boolean: 'bool', String: 'string', string: 'string' };
  const re = new RegExp('(?<![\\w.])(' + Object.keys(MP).join('|') + ')((?:\\s*\\[\\s*,*\\s*\\])*)\\s+([A-Za-z_][^;(){}]*)', 'g');
  const set = (T, n, t) => T.set(n, T.has(n) && T.get(n) !== t ? null : t);
  const add = (T, x) => { for (const m of x.matchAll(re)) for (const q of m[3].matchAll(/(?:^|,)\s*([A-Za-z_]\w*)\s*(?=$|[=,:[]|in\b)/g)) set(T, q[1], (m[2] ? 'arr:' : '') + MP[m[1]]); };
  const end = k => { let d = 0; for (; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && !--d) break; } return k; }, prm = p => p.replace(/,/g, ';') + ';';
  const fn = new Map(), cls = new Map(), mem = new Map(), sp = []; let main = new Map();
  for (const m of s.matchAll(/(\w+)\s*\(([^()]*)\)\s*(?:throws\s+[\w,\s.]+|:\s*(?:base|this)\s*\([^{};]*\)\s*)?\{/g)) {
    if (/^(if|for|while|switch|catch|foreach|using|lock)$/.test(m[1]) || /\brecord\s+$/.test(s.slice(0, m.index))) continue;
    const o = m.index + m[0].length, k = end(o - 1), T = fn.get(m[1]) || new Map(); add(T, prm(m[2])); add(T, s.slice(o, k)); fn.set(m[1], T); sp.push([m.index, k]);
  }
  const cs = [...s.matchAll(/\b(?:class|struct|record)\s+(\w+)\s*(?:<[^{;()]*?>\s*)?(\([^()]*\))?[^{;()]*\{/g)].map(m => ({ n: m[1], p: m[2], a: m.index, o: m.index + m[0].length, k: end(m.index + m[0].length - 1) }));
  for (const c of cs) {
    let x = ''; for (let i = c.o; i < c.k; i++) { const q = sp.find(z => z[0] === i) || cs.find(z => z.a === i); if (q) { x += ';'; i = q.k === undefined ? q[1] : q.k; } else x += s[i]; }
    const T = new Map(); if (c.p) add(T, prm(c.p.slice(1, -1))); add(T, x); cls.set(c.n, T); for (const [n, t] of T) set(mem, n, t); if (/\b[Mm]ain\s*\(/.test(s.slice(c.o, c.k)) && !cs.some(z => z.a > c.o && z.a < c.k && /\b[Mm]ain\s*\(/.test(s.slice(z.o, z.k)))) main = T;
  }
  return { fn, cls, mem, main };
}
// tip imena na mjestu u stablu: go(čvor) prati funkciju i klasu; id(ime), mb(MemberExpression)
function scopeWalk(ST) {
  let cur = null, cl = null;
  const enter = n => { const o = [cur, cl]; if (/^Class(?:Declaration|Expression)$/.test(n.type)) { cl = n.id ? n.id.name : null; cur = null; } else if (n.type === 'FunctionDeclaration' || n.type === 'MethodDefinition') { const nm = n.kind === 'constructor' ? cl : (n.id || n.key || {}).name; if (n.kind === 'constructor' || ST.fn.has(nm)) cur = ST.fn.get(nm) || null; } return () => { [cur, cl] = o; }; };
  const own = n => { const c = cl && ST.cls.get(cl); return c && c.get(n) !== undefined ? c.get(n) : ST.mem.get(n); };
  return { enter, id: n => { const t = cur && cur.get(n); if (t !== undefined && t !== null) return t; if (t === null) return undefined; const c = (cl ? ST.cls.get(cl) : ST.main); return c && c.get(n) || undefined; }, mb: n => (n.object.type === 'ThisExpression' ? own(n.property.name) : ST.mem.get(n.property.name)) || undefined };
}
function intDivs(js, ints, FT) {
  const SW = scopeWalk(FT), isT = (t, n) => (t === undefined ? ints.has(n) : /^(?:arr:)?int$/.test(t)), has = n => isT(SW.id(n), n);
  if (!self.acorn) { if (typeof importScripts !== 'function') return null; importScripts('acorn.js'); }
  let ast; try { ast = self.acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch { return null; }
  const isI = n => {
    if (!n) return false;
    switch (n.type) {
      case 'Literal': return typeof n.value === 'number' && !/[.eE]/.test(n.raw.replace(/^0[xX].*/, '0'));
      case 'Identifier': return has(n.name);
      case 'MemberExpression': return n.computed ? isI(n.object) : /^(length|Count)$/.test(n.property.name) || n.property.name === 'Value' && isI(n.object) || isT(SW.mb(n), n.property.name);
      case 'CallExpression': {
        const c = n.callee;
        if (c.type === 'Identifier') return /^(__int|__pi)$/.test(c.name) || ints.has(c.name);
        if (c.type !== 'MemberExpression' || c.computed) return false;
        const m = c.property.name, o = c.object.type === 'Identifier' ? c.object.name : '';
        if (o === 'Math') return m === 'trunc' || /^(max|min|abs)$/.test(m) && n.arguments.every(a => a.type === 'SpreadElement' ? isI(a.argument) : isI(a));
        if (/^(size|nextInt|nextLong|parseInt|parseLong|compareTo|indexOf|lastIndexOf|__count|frequency)$/.test(m)) return true;
        return /^(get|getFirst|getLast|First|Last|Sum|getOrDefault|GetValueOrDefault|getValue)$/.test(m) ? isI(c.object) : ints.has(m);
      }
      case 'BinaryExpression': return (/^[-+*%\/]$/.test(n.operator) && isI(n.left) || /^(?:[&|^]|<<|>>>?)$/.test(n.operator) && isI(n.left)) && isI(n.right);
      case 'AssignmentExpression': return isI(n.left);
      case 'ParenthesizedExpression': return isI(n.expression);
      case 'UnaryExpression': return /^[-+~]$/.test(n.operator) && isI(n.argument);
      case 'UpdateExpression': return isI(n.argument);
      case 'ConditionalExpression': return isI(n.consequent) && isI(n.alternate);
    }
    return false;
  };
  const ins = [];
  (function go(n) {
    if (!n || typeof n.type !== 'string') return;
    const out = SW.enter(n);
    if (n.type === 'AssignmentExpression' && n.operator === '/=' && isI(n.left)) ins.push([n.left.end, 0, n.end, ' = Math.trunc(' + js.slice(n.left.start, n.left.end)], [n.right.start, 0, n.end, '('], [n.end, 1, n.start, '))']);
    if (n.type === 'BinaryExpression' && n.operator === '/' && isI(n)) ins.push([n.start, 0, n.end, 'Math.trunc('], [n.end, 1, n.start, ')']);
    for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(go); else if (c && typeof c.type === 'string') go(c); }
    out();
  })(ast);
  // na istom mjestu: najprije zatvorene zagrade (unutarnje prve), pa otvorene (vanjske prve)
  ins.sort((a, b) => a[0] - b[0] || b[1] - a[1] || b[2] - a[2]);
  let r = '', p = 0; for (const [at, , , t] of ins) { r += js.slice(p, at) + t; p = at; }
  return r + js.slice(p);
}
function intDivs0(s, ints) {
  const opnd = '((?<![\\d.\\w])\\d+(?![\\d.])|(?<![\\w.])[A-Za-z_]\\w*(?:\\.[A-Za-z_]\\w*|\\[[^\\[\\]]*\\])*)';
  const isInt = o => /^\d+$/.test(o) || o.endsWith('.length') || ints.has(o.replace(/(?:\[[^\[\]]*\])+$/, '').match(/\w+$/)[0]);
  return s.replace(new RegExp(opnd + '\\s*\\/(?![/*=])\\s*' + opnd, 'g'), (m, a, b) => (isInt(a) && isInt(b) ? 'Math.trunc(' + a + ' / ' + b + ')' : m));
}
/* ---------- klase (strukture) u Javi i C#-u: polja, konstruktori, metode → JavaScript klasa u jednom retku (broj redaka ostaje isti);
   glavna klasa (ona s main) gubi zaglavlje i zatvorenu zagradu ---------- */
function jClasses(s) {
  const closeOf = k => { let d = 0; for (let i = k; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}' && --d === 0) return i; } return -1; };
  const nl = t => t.replace(/[^\n]/g, '');
  const MOD = /\b(?:public|private|protected|static|final|readonly|internal|override|virtual|sealed|partial|abstract)\s+/g;
  const top = t => { const r = []; let d = 0, a = 0; for (let k = 0; k < t.length; k++) { const c = t[k]; if ('([{<'.includes(c)) d++; else if (')]}>'.includes(c)) d--; else if (c === ',' && !d) { r.push(t.slice(a, k)); a = k + 1; } } r.push(t.slice(a)); return r; };
  const defOf = t => /^(int|long|short|byte|double|float|Integer|Long|Double|Float)$/.test(t) ? '0' : /^(boolean|Boolean)$/.test(t) ? 'false' : t === 'char' ? "'\\0'" : 'null';
  let guard = 0, mainDone = false;
  for (;;) {
    if (++guard > 50) break;
    const hs = [...s.matchAll(/(?:\b(?:public|private|protected|static|final|internal|sealed|partial|abstract)\s+)*\b(?:class|struct)\s+(\w+)[^{;]*\{/g)];
    // najprije klasa bez druge klase u sebi i bez main
    let pick = null;
    for (const h of hs) {
      const ob = h.index + h[0].length - 1, cb = closeOf(ob); if (cb < 0) continue;
      const body = s.slice(ob + 1, cb);
      if (/\b(?:class|struct)\s+\w+[^{;]*\{/.test(body)) continue;
      if (/\bmain\s*\(/.test(body)) continue;
      pick = { h, ob, cb, body }; break;
    }
    if (!pick) break;
    const X = pick.h[1], body = pick.body;
    const fields = [], ctors = [], meths = [];
    let i = 0;
    while (i < body.length) {
      while (i < body.length && /\s/.test(body[i])) i++;
      if (i >= body.length) break;
      let j = i, d = 0;
      for (; j < body.length; j++) { const c = body[j]; if (c === '(' ) d++; else if (c === ')') d--; else if (!d && (c === ';' || c === '{')) break; }
      if (j >= body.length) break;
      const head = body.slice(i, j).replace(MOD, '').trim();
      if (body[j] === ';') {
        if (head) {
          const m = head.match(/^([\w.]+(?:\s*<[^=]*?>)?(?:\s*\[\s*\])*)\s+([\s\S]+)$/);
          if (m) for (const part of top(m[2])) { const q = part.trim().match(/^(\w+)\s*(?:=\s*([\s\S]+))?$/); if (q) fields.push({ n: q[1], init: q[2] ? q[2].trim() : /\[/.test(m[1]) ? 'null' : defOf(m[1].trim()) }); }
        }
        i = j + 1; continue;
      }
      // { … }: konstruktor, metoda ili svojstvo
      const e = (() => { let dd = 0; for (let k = j; k < body.length; k++) { if (body[k] === '{') dd++; else if (body[k] === '}' && --dd === 0) return k; } return body.length - 1; })();
      const blk = body.slice(j + 1, e);
      const hm = head.match(/^(?:([\w.<>\[\], ]+?)\s+)?(\w+)\s*\(([^()]*)\)$/);
      if (hm) {
        const ps = splG(hm[3]).map(p => p.trim()).filter(Boolean).map(p => ({ n: (p.match(/(\w+)\s*$/) || ['', ''])[1], t: p.replace(/(\w+)\s*$/, '').trim() }));
        if (!hm[1] && hm[2] === X) ctors.push({ ps, blk }); else meths.push({ name: hm[2], ps, blk });
      }
      i = e + 1;
    }
    const names = new Set([...fields.map(f => f.n)]), mnames = new Set(meths.map(m => m.name));
    const thisify = (code, ps) => code.replace(/(?<![\w.$\u0001])([A-Za-z_]\w*)\b/g, (w, id, off, all) => {
      if (ps.includes(id)) return w;
      if (names.has(id) && !/^\s*\(/.test(all.slice(off + w.length))) return 'this.' + id;
      if (mnames.has(id) && /^\s*\(/.test(all.slice(off + w.length))) return 'this.' + id;
      return w;
    });
    let ctor = 'constructor(...__a) {' + fields.map(f => ' this.' + f.n + ' = ' + f.init + ';').join('');
    // kopija (X(X o)) prije ostalih s istim brojem parametara
    const cs = ctors.slice().sort((a, b) => (b.ps.length === 1 && b.ps[0].t === X) - (a.ps.length === 1 && a.ps[0].t === X));
    cs.forEach((c, k) => {
      const test = '__a.length === ' + c.ps.length + (c.ps.length === 1 && c.ps[0].t === X ? ' && __a[0] instanceof ' + X : '');
      const pn = c.ps.map(p => p.n);
      ctor += (k ? ' else if (' : ' if (') + test + ') {' + (pn.length ? ' let [' + pn.join(', ') + '] = __a;' : '') + thisify(c.blk, pn).replace(/\n/g, ' ') + ' }';
    });
    ctor += ' }';
    const ms = meths.map(m => m.name + '(' + m.ps.map(p => p.n).join(', ') + ') {' + thisify(m.blk, m.ps.map(p => p.n)).replace(/\n/g, ' ') + '}').join(' ');
    const out = '__zbcls ' + X + ' { ' + ctor + (ms ? ' ' + ms : '') + ' }';
    s = s.slice(0, pick.h.index) + out + nl(s.slice(pick.h.index, pick.cb + 1)) + s.slice(pick.cb + 1);
  }
  // glavna klasa: bez zaglavlja i zatvorene zagrade
  const mh = [...s.matchAll(/(?:\b(?:public|private|protected|static|final|internal|sealed|partial)\s+)*\bclass\s+\w+[^{;]*\{/g)];
  if (mh.length === 1 && /__zbcls/.test(s)) {
    const h = mh[0], ob = h.index + h[0].length - 1, cb = closeOf(ob);
    if (cb > 0) { s = s.slice(0, h.index) + nl(h[0]) + s.slice(ob + 1, cb) + s.slice(cb + 1); mainDone = true; }
  }
  return { s, mainDone, names: [...s.matchAll(/__zbcls (\w+)/g)].map(m => m[1]) };
}
/* ---------- klase u Javi i C#-u za izvođenje: svaki redak ostaje na svom mjestu, pa se metode mogu pratiti korak po korak.
   Atribut → polje JS klase, konstruktor X(…) → metoda __new_X, više metoda istog imena → __ovl bira po argumentima,
   super/base → super, C# operatori → __ops, indekser → __get/__set, svojstvo → get/set. Umetnuti dijelovi imaju parametar __z (ne prate se). ---------- */
// parametri: zarez unutar <…> ne dijeli (Map<String, Integer> m)
function splG(t) { const A = []; let d = 0, a = ''; for (const c of t) { if (c === '<') d++; else if (c === '>') d--; if (c === ',' && !d) { A.push(a); a = ''; } else a += c; } A.push(a); return A; }
function jOop(s) {
  if (!/\b(?:class|struct|interface|enum)\s+\w+/.test(s)) return null;
  const no = k => { self.__zbNo = k; return null; };
  const nl = t => t.replace(/[^\n]/g, ''), fail = m => { const e = new Error(m); e.__zbk = true; throw e; };
  const closeAt = (t, k) => { const o = t[k], c = { '{': '}', '(': ')', '[': ']', '<': '>' }[o]; let d = 0; for (let i = k; i < t.length; i++) { if (t[i] === o) d++; else if (t[i] === c && --d === 0) return i; } return -1; };
  const top = (t, sep = ',') => { const r = []; let d = 0, a = 0; for (let k = 0; k < t.length; k++) { const c = t[k]; if ('([{'.includes(c) || c === '<' && /\w\s*$/.test(t.slice(0, k)) && /^<[\w\s,.<>\[\]?]*>/.test(t.slice(k))) d++; else if (')]}'.includes(c) || c === '>' && d && t[k - 1] !== '=' && t[k - 1] !== '-') d--; else if (c === sep && !d) { r.push(t.slice(a, k)); a = k + 1; } } r.push(t.slice(a)); return r; };
  const MOD = /^(?:(?:public|private|protected|static|final|readonly|internal|override|virtual|sealed|partial|abstract|new|const|synchronized|default)\s+|@\w+(?:\([^)]*\))?\s*)+/;
  const defOf = t => /^(int|long|short|byte|double|float)$/.test(t) ? '0' : t === 'boolean' ? 'false' : t === 'char' ? "'\\0'" : 'null';
  const pars = t => top(t).map(p => p.trim()).filter(Boolean).map(p => { const q = p.replace(/=[\s\S]*$/, '').trim(), m = /(\w+)\s*((?:\[\s*\]\s*)*)$/.exec(q), d = /=(?!=|>)([\s\S]*)$/.exec(p); return { n: m ? m[1] : '', ty: (m ? q.slice(0, m.index) + m[2] : '').replace(/\b(?:final|this|params|in)\s+/g, '').replace(/\s+/g, '').replace(/^ref(?=\w+)|^out(?=\w+)/, x => x + ' '), rest: /\.\.\.|\bparams\s/.test(q), def: d && d[1].trim() }; });
  const IF = new Set(), EN = new Map(), CL = new Map(); let U = [];
  // granice klasa (i ugniježđenih)
  const scan = (a, b, out) => { const re = /(?:\b(?:public|private|protected|static|final|internal|sealed|partial|abstract|readonly)\s+)*\b(class|struct|interface|enum)\s+(\w+)\s*(<[^{;()]*?>)?([^{;()]*)\{/g; re.lastIndex = a; let m; while ((m = re.exec(s)) && m.index < b) { const ob = m.index + m[0].length - 1, cb = closeAt(s, ob); if (cb < 0) break; const c = { k: m[1], n: m[2], a: m.index, ob, cb, gen: m[3] ? top(m[3].slice(1, -1)).map(x => x.trim().split(/\s/)[0]) : [], tail: m[4], abs: /\babstract\b/.test(m[0].slice(0, m[0].indexOf(m[1]))), out }; U.push(c); if (m[1] === 'interface') { IF.add(m[2]); c.abs = c.itf = true; } if (m[1] === 'enum') EN.set(m[2], c); else { CL.set(m[2], c); c.in = []; if (out) out.in.push(c); scan(ob + 1, cb, c); } re.lastIndex = cb + 1; } };
  scan(0, s.length, null); if (!CL.size) return null;
  const E = [], put = (a, b, t) => E.push([a, b, t + (/\n/.test(t) ? '' : nl(s.slice(a, b)))]);
  // enum: konstante s rednim brojem i nazivom
  for (const c of EN.values()) { const N = []; let k = -1; for (const p of top(s.slice(c.ob + 1, c.cb).split(';')[0])) { const m = /^\s*(\w+)\s*(?:=\s*(-?\d+))?\s*(\()?/.exec(p); if (!m) { if (p.trim()) return no(11); continue; } if (m[3]) return no(99); k = m[2] !== undefined ? +m[2] : k + 1; N.push([m[1], k]); } c.N = N; }
  // članovi
  for (const c of CL.values()) { const tl = c.tail.replace(/<[^<>]*(?:<[^<>]*>)*[^<>]*>/g, '').replace(/\bwhere\b[\s\S]*$/, ''), sup = [...tl.matchAll(/(?<![\w.])([\w.]+)/g)].map(x => x[1]).filter(x => !/^(extends|implements)$/.test(x)), ext = c.itf ? null : (/\bextends\s+([\w.]+)/.exec(tl) || [])[1];
    c.ifs = sup.filter(x => IF.has(x)).map(x => CL.get(x)); const B = ext || (/^\s*:/.test(tl) ? sup.find(x => CL.has(x) && !IF.has(x)) : null); c.base = B && CL.get(B) || null; if (ext && !c.base && ext !== 'Object' || sup.some(x => /^(?!zbx).*Exception$/.test(x) && !CL.has(x))) return no(1);
    c.F = []; c.M = []; c.P = []; c.X = []; let i = c.ob + 1; const e = c.cb;
    while (i < e) { while (i < e && /[\s;]/.test(s[i])) i++; if (i >= e) break; const nst = U.find(u => u.a === i && u.out === c); if (nst) { i = nst.cb + 1; continue; }
      let j = i, d = 0, arrow = -1, eq = -1; for (; j < e; j++) { const ch = s[j]; if ('(['.includes(ch)) d++; else if (')]'.includes(ch)) d--; else if (!d) { if (ch === '=' && s[j + 1] === '>' && eq < 0 && arrow < 0 && !/\boperator\s*$/.test(s.slice(i, j))) { arrow = j; j++; } else if (ch === '=' && !/[=!<>]/.test(s[j - 1]) && s[j + 1] !== '=' && eq < 0 && arrow < 0 && !/\boperator\s*$/.test(s.slice(i, j))) eq = j; else if (ch === '{') { if (eq >= 0 || arrow >= 0) { j = closeAt(s, j); if (j < 0) return no(3); } else break; } else if (ch === ';') break; } }
      if (j >= e) break; const raw = s.slice(i, j), mo = (MOD.exec(raw) || [''])[0], hd = raw.slice(mo.length), h0 = i + mo.length, st = /\bstatic\b|\bconst\b/.test(mo) || (/\bfinal\b/.test(mo) && false), acc = /\bprivate\b/.test(mo) ? 'private' : /\bprotected\b/.test(mo) ? 'protected' : /\bpublic\b/.test(mo) ? 'public' : '', abs = /\babstract\b/.test(mo);
      const mk = { a: i, st, acc, abs, c, over: /\boverride\b|@Override/.test(mo) };
      if (s[j] === ';' && arrow < 0) { if (abs || /^[^=]*\)\s*$/.test(hd)) { const m = /^(?!.*\boperator\b)/.test(hd) && /(\w+)\s*\(([\s\S]*)\)\s*$/.exec(hd); if (m) { c.M.push({ ...mk, n: m[1], ps: pars(m[2]), abs: true, e: j + 1 }); put(i, j + 1, ''); i = j + 1; continue; } }
        const m = /^([\w.]+(?:\s*<[^=]*?>)?(?:\s*\[[\s,]*\])*)\s+([\s\S]+)$/.exec(hd); if (!m) return no(4); const L = top(m[2]).map(p => { const q = /^\s*(\w+)\s*(?:\[\s*\])?\s*(?:=([\s\S]*))?$/.exec(p); return q && { n: q[1], init: q[2] }; }); if (L.some(x => !x)) return no(5); const ty = m[1].replace(/\s+/g, ''); L.forEach(x => c.F.push({ ...mk, n: x.n, ty })); let at = h0 + m[1].length; const fst = m[1].length; void fst; c.X.push({ k: 'f', a: i, e: j + 1, st, ty, L, off: at }); i = j + 1; continue; }
      const be = arrow >= 0 ? j + 1 : closeAt(s, j) + 1; if (be <= 0) return no(6); const body = arrow >= 0 ? { x: arrow, a: arrow + 2, e: j } : { a: j + 1, e: be - 1 }, H = (arrow >= 0 ? s.slice(h0, arrow) : hd).trimEnd(), hE = arrow >= 0 ? arrow : j;
      let m; if ((m = /^~\s*\w+\s*\(\s*\)$/.exec(H))) { put(i, be, ''); i = be; continue; }
      if ((m = /^([\w.<>\[\], ]+?)\s+operator\s*([^\w\s(]+|true|false)\s*\(([\s\S]*)\)$/.exec(H))) { c.M.push({ ...mk, op: m[2], n: 'operator' + m[2], ps: pars(m[3]), ret: m[1], b: body, hE, e: be }); i = be; continue; }
      if (/\b(?:implicit|explicit)\s+operator\b/.test(H)) fail('Operator pretvorbe tipa (implicit/explicit) u izvođenju zasad nije podržan.');
      if ((m = /^(?:<[^>]*>\s*)?(?:([\w.]+(?:\s*<[\w\s,.<>\[\]?]*>)?(?:\s*\[[\s,]*\])*)\s+)?(\w+)\s*(?:<[^()]*>)?\s*\(/.exec(H)) && s[h0 + m[0].length - 1] === '(') { const o = h0 + m[0].length - 1, z = closeAt(s, o); if (z < 0 || z >= hE + 1) return no(7); const x = { ...mk, n: m[2], ps: pars(s.slice(o + 1, z)), ret: m[1], b: body, hE, e: be, nA: h0 + m[0].lastIndexOf(m[2]), ct: !m[1] && m[2] === c.n, ini: s.slice(z + 1, hE).trim() }; if (self.__zbOO === 'cs') x.n = { Equals: 'equals', CompareTo: 'compareTo' }[x.n] || x.n; if (!m[1] && !x.ct) return no(8); c.M.push(x); i = be; continue; }
      if (arrow < 0 && /^\s*$/.test(H)) { c.M.push({ ...mk, n: '', blk: true, ps: [], b: body, hE, e: be }); i = be; continue; } // static { … }
      if ((m = /^([\w.]+(?:\s*<[^=]*?>)?(?:\s*\[[\s,]*\])*)\s+(\w+)$/.exec(H)) || (m = /^([\w.]+(?:\s*<[^=]*?>)?)\s+this\s*\[([\s\S]*)\]$/.exec(H))) { const ix = /\bthis\s*\[/.test(H), p = { ...mk, n: ix ? '' : m[2], ty: m[1], ix: ix && pars(m[2]), arrow: arrow >= 0, b: body, hE, e: be, A: [] };
        if (arrow < 0) { let k = body.a; const re = /\s*(?:(?:private|protected|internal|public)\s+)?(get|set|init)\s*(;|\{|=>)/y; for (;;) { re.lastIndex = k; const g = re.exec(s); if (!g || g.index >= body.e) break; const w = re.lastIndex - g[2].length; if (g[2] === ';') { p.A.push({ k: g[1], a: k, e: re.lastIndex }); k = re.lastIndex; } else if (g[2] === '{') { const z = closeAt(s, w); p.A.push({ k: g[1], a: k + g[0].search(/\S/), h: w, b: { a: w + 1, e: z }, e: z + 1 }); k = z + 1; } else { let z = w; while (z < body.e && s[z] !== ';') z++; p.A.push({ k: g[1], a: k + g[0].search(/\S/), h: w, b: { x: w, a: w + 2, e: z }, e: z + 1 }); k = z + 1; } } if (!p.A.length || s.slice(k, body.e).trim()) return no(9); p.auto = p.A.every(x => !x.b);
          if (p.auto) { const q = /^\s*=(?!=)([^;]*);/.exec(s.slice(be)); if (q) { p.init = q[1]; p.e = be + q[0].length; } } }
        c.P.push(p); c.F.push({ ...mk, n: p.n, ty: m[1].replace(/\s+/g, ''), prop: true }); i = p.e; continue; }
      return no(10); } }
  for (const c of CL.values()) c.main = c.M.some(m => m.n === 'main' && m.st);
  const mains = [...CL.values()].filter(c => c.main); const chain = c => { const L = []; for (let x = c; x && !L.includes(x); x = x.base) L.push(x); return L; };
  for (const c of CL.values()) if (c.base && c.base.a > c.a) fail('Klasa ' + c.base.n + ' treba biti napisana prije klase ' + c.n + ' (u ovom okruženju).');
  // glavna klasa: samo statički članovi → bez zaglavlja
  for (const c of mains) c.flat = !c.out && c.M.every(m => m.st || m.blk) && c.F.every(f => f.st) && ![...CL.values()].some(x => x.base === c); const flat = mains.filter(c => c.flat);
  for (const c of EN.values()) { const inC = c.out && !c.out.flat, N = c.N; put(c.a, c.cb + 1, (inC ? '__zbstatic ' : 'const ') + c.n + ' = __enum(' + JSON.stringify(c.n) + ', ' + JSON.stringify(N) + ');'); }
  // C#: metoda koja nije virtualna, a izvedena klasa ima istu → bira se prema tipu varijable: izvedena dobiva svoj naziv
  const hid = new Map(); if (self.__zbOO === 'cs') for (const c of CL.values()) if (c.base) for (const m of c.M) if (!m.ct && !m.op && !m.blk && !m.st && !m.over && chain(c.base).some(x => x.M.some(y => y.n === m.n && !y.ct && !y.op && !y.st && y.ps.length === m.ps.length))) (hid.get(m.n) || hid.set(m.n, new Set()).get(m.n)).add(c);
  for (const [n, S] of hid) for (const c of CL.values()) for (const m of c.M) if (m.n === n && !m.ct && !m.op) { const k = chain(c).find(x => S.has(x)); if (k) m.n = n + '__h_' + k.n; }
  const hidN = (n, c) => { const S = hid.get(n), k = S && c && chain(c).find(x => S.has(x)); return k ? n + '__h_' + k.n : n; };
  const vTy = new Map(); if (hid.size) for (const m of s.matchAll(new RegExp('\\b(?:List\\s*<\\s*|ArrayList\\s*<\\s*)?(' + [...CL.keys()].join('|') + ')\\s*>?(?:\\s*\\[[\\s,]*\\])*\\s+([A-Za-z_]\\w*)\\s*(?=[=;,:()]|=>|\\{)', 'g'))) (vTy.get(m[2]) || vTy.set(m[2], []).get(m[2])).push([m.index, CL.get(m[1])]);
  const tyAt = (n, at) => { const L = vTy.get(n) || []; let r = null; for (const [i, c] of L) if (i <= at || !r) r = c; return r; };
  // nazivi s više metoda u nasljednom nizu
  const ovl = new Map(), key = m => m.ps.map(p => p.ty.replace(/[^\w]/g, '_')).join('_'), root = c => chain(c).pop();
  for (const c of CL.values()) if (!c.flat) for (const m of c.M) if (!m.ct && !m.op && !m.blk) { const k = root(c).n + '.' + m.n; (ovl.get(k) || ovl.set(k, new Set()).get(k)).add(key(m)); }
  const isO = (c, n) => (ovl.get(root(c).n + '.' + n) || { size: 0 }).size > 1, mg = m => m.n + '__o_' + (key(m) || '0');
  const TY = [...CL.keys(), ...EN.keys(), ...IF, ...new Set([...CL.values()].flatMap(c => c.gen))];
  const mem = (c, n) => { for (const x of chain(c)) { const f = x.F.find(f => f.n === n); if (f) return { f, c: x }; } return null; }, met = (c, n) => { for (const x of [...chain(c), ...chain(c).flatMap(x => x.ifs), ...chain(c).flatMap(x => x.ifs).flatMap(x => x.ifs)]) { const m = x.M.filter(m => m.n === n && !m.ct && !m.op); if (m.length) return { m: m.find(q => q.st) || m[0], c: x }; } return null; };
  const qn = c => (c.out && !c.out.flat ? qn(c.out) + '.' : '') + c.n;
  // tijelo: this. i Klasa. ispred članova
  const rewrite = (c, a, b, ps, isSt, extra) => {
    let t = s.slice(a, b); const loc = new Set(ps); for (const m of t.matchAll(/(?<![\w.])(?:[A-Za-z_]\w*)(?:\s*<[\w\s,.<>\[\]?]*>)?(?:\s*\[[\s,]*\])*\s+([A-Za-z_]\w*)\s*(?=[=;,:)]|\bin\b)/g)) if (!/^(?:return|new|else|throw|in|is|as|case|goto|instanceof|yield|ref|out)\b/.test(m[0])) { loc.add(m[1]); if (m[0].length) { const L = top(t.slice(m.index + m[0].length).split(/[;{]/)[0]); L.slice(1).forEach(p => { const q = /^\s*(\w+)\s*(?:=|$)/.exec(p); if (q && /^\s*[=,]/.test(t.slice(m.index + m[0].length))) loc.add(q[1]); }); } } for (const m of t.matchAll(/(?:\(\s*|,\s*)(\w+)(?=\s*(?:,\s*\w+\s*)*\)\s*(?:->|=>))|(\w+)\s*(?:->|=>)/g)) loc.add(m[1] || m[2]);
    const V = []; for (const u of a === undefined ? [] : U) if (u.a >= a && u.a < b) return null;
    t = t.replace(/(?<![\w.\])])([\w.]+(?:\[[^\[\]]*\])*(?:\.\w+)*(?:\([^()]*\))?)\s+(?:instanceof|is)\s+(\w+)\s+(?!and\b|or\b|instanceof\b)([A-Za-z_]\w*)(?=\s*[)&|;?])/g, (w, x, k, v) => { V.push(v); loc.add(v); return '(' + x + ' instanceof ' + k + ' && ((' + v + ' = ' + x + '), true))'; });
    t = t.replace(/(?<![\w.\u0001$])([A-Za-z_]\w*)\b/g, (w, id, off, all) => {
      const nx = all.slice(off + w.length), call = /^\s*\(/.test(nx);
      if (id === 'base') return 'super'; if (id === 'is' && /^\s+not\b/.test(nx)) return w; if (id === 'is') return 'instanceof';
      if (/^\s*(?:->|=>)/.test(nx) && !loc.has(id)) return w;
      if (/new\s+$/.test(all.slice(Math.max(0, off - 8), off)) || !call && (CL.has(id) || EN.has(id))) { const k = CL.get(id) || EN.get(id); return k && k.out && !k.out.flat && k !== c && (!/^\s+[A-Za-z_]\w*\s*[=;,:)]/.test(nx) || /new\s+$/.test(all.slice(Math.max(0, off - 8), off))) ? qn(k.out) + '.' + id : w; }
      if (loc.has(id) && !call) return w;
      for (let x = c; x; x = x.out) { if (x.flat) break; if (!call || !met(x, hidN(id, x))) { const f = mem(x, id); if (f) return f.f.st ? qn(f.c) + '.' + id : x === c && !isSt ? 'this.' + id : w; } if (call) { const m = met(x, hidN(id, x)); if (m) return m.m.st ? qn(m.c) + '.' + id : x === c && !isSt ? 'this.' + hidN(id, x) : w; } }
      return w; });
    if (hid.size) t = t.replace(/(?<![\w.])((?:[A-Za-z_]\w*\s*(?:\([^()]*\)|(?:\[[^\[\]]*\])+)?\s*\.\s*)*)([A-Za-z_]\w*)(?=\s*\()/g, (w, q, n, off) => { if (!q || !hid.has(n)) return w; const P = [...q.matchAll(/([A-Za-z_]\w*)\s*(?:\([^()]*\)|(?:\[[^\[\]]*\])+)?\s*\./g)].map(x => x[1]), l = P[P.length - 1]; return q + hidN(n, l === 'this' ? c : l === 'super' ? c.base : tyAt(l, b)); });
    if (/\bsuper\s*\./.test(t)) t = t.replace(/\bsuper\s*\.\s*(\w+)(?=\s*\()/g, (w, n) => (c.base && isO(c.base, n) ? 'super.__s_' + n : 'super.' + n));
    t = t.replace(/(?<![\w)\]\u0001]\s*)\(\s*(\w+)\s*\)\s*(?=[\w(\u0001])/g, (w, k, i, all) => (CL.has(k) || IF.has(k) ? '' : w));
    // x as K
    for (let k = 0; k < 50; k++) { const m = /((?:[\w.]+|\]|\)))\s+as\s+(\w+)/.exec(t); if (!m) break; let i = m.index + m[1].length - 1; if (/[\])]/.test(t[i])) { let d = 0; for (; i >= 0; i--) { if (')]'.includes(t[i])) d++; else if ('(['.includes(t[i]) && !--d) break; } while (i > 0 && /[\w.]/.test(t[i - 1])) i--; } else i = m.index; const x = t.slice(i, m.index + m[1].length); t = t.slice(0, i) + '__as(' + x + ', ' + m[2] + ')' + t.slice(m.index + m[0].length); }
    return (V.length ? ' let ' + [...new Set(V)].join(', ') + ';' : '') + (extra || '') + t; };
  const bodyOf = (c, m, ps, isSt, extra) => { const b = m.b || m, r = rewrite(c, b.a, b.e, ps, isSt, extra); if (r === null) return null; return b.x === undefined ? r : (m.ct || /^void$/.test(m.ret || '') || m.set ? ' ' : ' return ') + r.trim() + '; }'; };
  const opsK = [];
  for (const c of CL.values()) {
    const par = c.out, S = '__zbstatic ', C = qn(c);
    if (c.flat) { put(c.a, c.ob + 1, ''); put(c.cb, c.cb + 1, ''); const N = new Map(); for (const m of c.M) if (!m.blk && !m.ct) N.set(m.n, [...(N.get(m.n) || []), m]); let ov = ''; for (const [n, L] of N) if (L.length > 1) { L.forEach(m => { m.q = mg(m); }); ov += ' function ' + n + '(...__z) { return __ovl([' + L.map(m => m.q).join(', ') + '], ' + JSON.stringify(n) + ', __z, [' + L.map((m, i) => '[' + i + ', ' + JSON.stringify(m.ps.map(p => p.ty)) + ', ' + JSON.stringify(m.ps.map(p => (p.def ? 1 : 0))) + ']').join(', ') + ']); }'; } if (ov) E.push([c.cb + 1, c.cb + 1, ov]);
      for (const m of c.M) { if (m.q && m.b.x === undefined) E.push([m.nA, m.nA + m.n.length, m.q]); if (m.blk) { put(m.a, m.b.a, ''); put(m.b.e, m.e, ''); } if (m.b && !m.blk) { const r = rewrite(c, m.b.a, m.b.e, [], true); if (r === null) return no(12); if (m.b.x === undefined) E.push([m.b.a, m.b.e, r]); else { const h = s.slice(m.a, m.b.x), P = m.ps.map(p => p.n).join(', '); void h; E.push([m.a, m.e, 'function ' + (m.q || m.n) + '(' + P + ') {' + bodyOf(c, m, [], true) + nl(s.slice(m.a, m.b.x))]); } } } continue; }
    const NM = '__new_' + c.n, cts = c.M.filter(m => m.ct && !m.st), many = cts.length > 1; let head = '';
    if (c.itf) { put(c.a, c.ob + 1, (par && !par.flat ? S + c.n + ' = ' : '') + '__zbcls ' + c.n + ' { ' + S + '[Symbol.hasInstance](__z) { return __isI(__z, ' + c.n + '); }'); }
    const mix = c.ifs.length ? '__mix(' + C + ', [' + c.ifs.map(qn).join(', ') + ']);' : '';
    const sup = c.base ? ' super.__new_' + c.base.n + '();' : '';
    if (!c.itf) { const has = n => chain(c).some(x => x.M.some(m => m.n === n && !m.st)); if (!c.base) head += ' equals(__z, ...__y) { return this === __z; }' + (self.__zbOO === 'cs' ? ' ToString(...__z) { return ' + JSON.stringify(c.n) + '; } GetHashCode(...__z) { return 1; }' : ' hashCode(...__z) { return 1; }') + ' toString(...__z) { return ' + (self.__zbOO === 'cs' ? 'this.ToString()' : '__oid(this, ' + JSON.stringify(c.n) + ')') + '; }'; void has; }
    head += ' constructor(...__z) { ' + (c.base ? 'super(__NC); ' : '') + 'if (__z[0] !== __NC' + (self.__zbST && self.__zbST.has(c.n) && !cts.some(m => !m.ps.length) ? ' && __z.length' : '') + ') ' + (c.abs ? '__abs(' + JSON.stringify(c.n) + ')' : 'this.' + NM + '(...__z)') + '; }';
    if (!cts.length) head += ' ' + NM + '(...__z) {' + sup + ' }';
    const lst = L => '[' + L.map(m => '[' + JSON.stringify(m.q) + ', ' + JSON.stringify(m.ps.map(p => p.ty)) + ', ' + JSON.stringify(m.ps.map(p => (p.def ? 1 : 0))) + ']').join(', ') + ']';
    if (many) { cts.forEach(m => { m.q = NM + '__o_' + (key(m) || '0'); }); head += ' ' + NM + '(...__z) { return __ovl(this, ' + JSON.stringify(c.n) + ', __z, ' + lst(cts) + '); }'; } else cts.forEach(m => { m.q = NM; });
    if (c.itf) head = '';
    // više metoda istog imena
    for (const n of new Set(c.M.filter(m => !m.ct && !m.op && !m.blk && isO(c, m.n)).map(m => m.n))) { const L = [], seen = new Set(); for (const x of chain(c)) for (const m of x.M) if (m.n === n && !m.ct && !m.op && !seen.has(key(m))) { seen.add(key(m)); L.push({ ...m, q: mg(m) }); } const sl = L.some(m => m.st), dl = L.some(m => !m.st); if (dl) head += ' ' + n + '(...__z) { return __ovl(this, ' + JSON.stringify(n) + ', __z, ' + lst(L.filter(m => !m.st || true)) + '); } __s_' + n + '(...__z) { return __ovl(this, ' + JSON.stringify(n) + ', __z, ' + lst(L) + ', ' + C + '.prototype); }'; if (sl) head += ' ' + S + n + '(...__z) { return __ovl(' + C + ', ' + JSON.stringify(n) + ', __z, ' + lst(L.filter(m => m.st)) + '); }'; }
    const ops = c.M.filter(m => m.op); if (ops.length) { opsK.push(c); ops.forEach((m, i) => { m.q = '__op' + i + '_' + (key(m) || '0'); }); const G = {}; for (const m of ops) (G[(m.ps.length === 1 ? 'u' : '') + m.op] = G[(m.ps.length === 1 ? 'u' : '') + m.op] || []).push(m); head += ' ' + S + '__ops = ({' + Object.entries(G).map(([k, L]) => JSON.stringify(k) + ': ' + lst(L)).join(', ') + '});'; }
    if (!c.itf) put(c.a, c.ob + 1, (par && !par.flat ? S + c.n + ' = ' : '') + '__zbcls ' + c.n + (c.base ? ' extends ' + qn(c.base) : '') + ' {' + head);
    if (par && !par.flat) E.push([c.cb + 1, c.cb + 1, ';' + (mix ? S + '{ ' + mix.replace(C + ',', c.n === C ? C + ',' : 'this.' + c.n + ',') + ' }' : '')]); else if (mix) E.push([c.cb + 1, c.cb + 1, ' ' + mix]);
    for (const x of c.X) { let r = '', at = 0; const f0 = rewrite(c, x.off, x.e - 1, [], x.st); if (f0 === null) return no(13); void at; const parts = top(f0); r = parts.map((p, i) => { const q = /^(\s*)(?:this\.|[\w.]+\.)?(\w+)\s*(?:\[\s*\])?\s*(=[\s\S]*)?$/.exec(p); return q ? (i && !/\n/.test(q[1]) ? ' ' : q[1].replace(/^ /, '')) + (x.st ? S : '') + q[2] + ' ' + (q[3] ? q[3].trimEnd() : '= ' + (/[\[<]/.test(x.ty) ? 'null' : EN.has(x.ty) && self.__zbOO === 'cs' ? qn(EN.get(x.ty)) + '.__of(0)' : defOf(x.ty))) + ';' : null; }); if (r.includes(null)) return no(14); E.push([x.a, x.e, nl(s.slice(x.a, x.off)) + r.join('')]); }
    for (const m of c.M) { if (!m.b) continue; const PN = m.ps.map(p => p.n), PS = m.ps.map(p => (p.rest ? '...' : '') + p.n + (p.def ? ' = ' + p.def : '')).join(', ');
      if (m.blk) { const r = rewrite(c, m.b.a, m.b.e, [], m.st); if (r === null) return no(15); E.push([m.a, m.b.a, nl(s.slice(m.a, m.b.a)) + (m.st ? S : ' __ini = (() => ') + '{'], [m.b.a, m.b.e, r]); if (!m.st) E.push([m.e, m.e, ')();']); continue; }
      let extra = '', nm = m.ct ? m.q : m.op ? m.q : isO(c, m.n) ? mg(m) : m.n; let a = m.b.a;
      if (m.ct && !m.st) { const q = /^:\s*(base|this)\s*\(/.exec(m.ini || ''); if (q) { const z = m.ini.lastIndexOf(')'), arg = m.ini.slice(m.ini.indexOf('(') + 1, z), i0 = s.indexOf(m.ini, m.a), k0 = i0 + m.ini.indexOf('(') + 1, r = rewrite(c, k0, k0 + arg.length, PN, false); extra = q[1] === 'base' ? c.base ? ' super.__new_' + c.base.n + '(' + r.replace(/\n/g, ' ') + ');' : '' : ' this.' + NM + '(' + r.replace(/\n/g, ' ') + ');'; }
        else { const q2 = /^\s*(super|this)\s*\(/.exec(s.slice(m.b.a, m.b.e)); if (!q2) extra = sup; } }
      if (m.ct && m.st) { E.push([m.a, m.b.a, nl(s.slice(m.a, m.b.a)) + S + '{']); E.push([m.b.a, m.b.e, rewrite(c, m.b.a, m.b.e, [], true)]); continue; }
      let r = bodyOf(c, m, PN, m.st || !!m.op, extra); if (r === null) return no(16); if (m.ct) r = r.replace(/^(\s*)(super|this)\s*(?=\()/, (w, sp, k) => sp + (k === 'super' ? (c.base ? 'super.__new_' + c.base.n : '__nop') : 'this.' + NM));
      const h = (m.st || m.op ? S : '') + nm + '(' + PS + ') ' + nl(s.slice(m.a, m.b.x === undefined ? m.b.a : m.b.x)) + '{'; if (m.b.x === undefined) E.push([m.a, m.b.a, h], [a, m.b.e, r]); else E.push([m.a, m.e, h + r]); }
    for (const p of c.P) { const g = (k, x, r) => (p.ix ? (k === 'get' ? '__get(' + p.ix.map(q => q.n).join(', ') + ')' : '__set(' + [...p.ix.map(q => q.n), 'value'].join(', ') + ')') : (p.st ? S : '') + k + ' ' + p.n + (k === 'get' ? '()' : '(value)')) + ' {' + r, ix = p.ix ? p.ix.map(q => q.n) : [];
      if (p.arrow) { const r = bodyOf(c, { b: p.b }, ix, p.st); if (r === null) return no(17); E.push([p.a, p.e, g('get', p, r) + nl(s.slice(p.a, p.b.x))]); continue; }
      if (p.auto) { E.push([p.a, p.e, (p.st ? S : '') + p.n + ' = ' + (p.init ? rewrite(c, s.indexOf(p.init, p.b.e), s.indexOf(p.init, p.b.e) + p.init.length, [], p.st).trim() : /[\[<]/.test(p.ty) ? 'null' : defOf(p.ty)) + ';' + nl(s.slice(p.a, p.e))]); continue; }
      put(p.a, p.b.a, ''); put(p.b.e, p.e, ''); for (const x of p.A) { if (!x.b) { put(x.a, x.e, ''); continue; } const k = x.k === 'init' ? 'set' : x.k, r = bodyOf(c, { b: x.b, set: k === 'set' }, [...ix, 'value'], p.st); if (r === null) return no(18); if (x.b.x === undefined) E.push([x.a, x.b.a, g(k, x, '') + nl(s.slice(x.a, x.b.a))], [x.b.a, x.b.e, r]); else E.push([x.a, x.e, g(k, x, r) + nl(s.slice(x.a, x.b.x))]); }
      if (p.A.length === 1 && !p.ix) void 0; }
    if (c.main) { const m = c.M.find(m => m.n === 'main'); if (m) E.push([c.cb + 1, c.cb + 1, ' function main(...__z) { ' + C + '.main(...__z); }']); }
  }
  const GN = [...CL.values()].filter(c => c.gen.length).map(c => c.n), noG = t => { if (GN.length) for (let k = 0; k < 3; k++) t = t.replace(new RegExp('\\b(' + GN.join('|') + ')\\s*<(?:[\\w\\s,.?\\[\\]]|<[\\w\\s,.?\\[\\]]*>)*>', 'g'), '$1'); return t; };
  E.sort((x, y) => y[0] - x[0] || y[1] - x[1]); let r = s, last = Infinity; for (const [a, b, t] of E) { if (b > last) continue; r = r.slice(0, a) + t + r.slice(b); last = a; }
  r = noG(r);
  for (const c of flat) r = r.replace(new RegExp('(?<![\\w.])' + c.n + '\\s*\\.\\s*(?=[A-Za-z_])', 'g'), '');
  // case CRVENA: → case Boja.CRVENA:
  if (EN.size) r = r.replace(/\bcase\s+(\w+)\s*:/g, (w, n) => { const k = [...EN.values()].filter(c => c.N.some(x => x[0] === n)); return k.length === 1 ? 'case ' + qn(k[0]) + '.' + n + ':' : w; });
  for (const c of EN.values()) r = castCall(r, c.n, qn(c) + '.__of');
  return { s: r, names: TY, mainDone: flat.length > 0 || mains.length > 0, ops: opsK.length > 0, oo: true };
}
// C#: operatori i indekseri korisničkih klasa → __bop, __uop, __gi, __si (radi se na kraju, kad su sve ostale pretvorbe gotove)
function jOps(js) {
  if (!/\b__ops = |\b__get\(|\b__set\(/.test(js)) return js;
  if (!self.acorn) importScripts('acorn.js');
  let ast; try { ast = self.acorn.parse(js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true }); } catch { return js; }
  const B = new Set(), Un = new Set(), ix = /\b__get\(|\b__set\(/.test(js);
  (function f(n) { if (!n || typeof n.type !== 'string') return; if (n.type === 'PropertyDefinition' && n.key.name === '__ops' && n.value) for (const p of n.value.properties) { const k = String(p.key.value); if (k[0] === 'u' && k.length > 1) Un.add(k.slice(1)); else B.add(k); } for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(f); else if (c && typeof c.type === 'string') f(c); } })(ast);
  const strip = o => (o === '===' ? '==' : o === '!==' ? '!=' : o), Q = JSON.stringify;
  const g = n => {
    const kids = []; for (const k in n) { const c = n[k]; if (Array.isArray(c)) c.forEach(z => z && typeof z.type === 'string' && kids.push(z)); else if (c && typeof c.type === 'string') kids.push(c); }
    const I = m => ix && m.type === 'MemberExpression' && m.computed, set = (L, v) => (I(L) ? '__si(' + g(L.object) + ', ' + g(L.property) + ', ' + v + ')' : g(L) + ' = ' + v);
    if (n.type === 'BinaryExpression' && B.has(strip(n.operator)) && n.right.name !== '__NC') return '__bop(' + Q(strip(n.operator)) + ', ' + g(n.left) + ', ' + g(n.right) + ')';
    if (n.type === 'AssignmentExpression' && (I(n.left) || n.operator !== '=' && B.has(n.operator.slice(0, -1)))) { const o = n.operator.slice(0, -1); return '(' + set(n.left, o ? B.has(o) ? '__bop(' + Q(o) + ', ' + g(n.left) + ', ' + g(n.right) + ')' : g(n.left) + ' ' + o + ' (' + g(n.right) + ')' : g(n.right)) + ')'; }
    if (n.type === 'UpdateExpression' && (Un.has(n.operator) || I(n.argument))) { const a = g(n.argument), v = Un.has(n.operator) ? '__uop(' + Q(n.operator) + ', ' + a + ')' : a + ' ' + n.operator[0] + ' 1'; return n.prefix ? '(' + set(n.argument, v) + ')' : '__pst(' + a + ', () => ' + set(n.argument, v) + ')'; }
    if (n.type === 'UnaryExpression' && Un.has(n.operator)) return '__uop(' + Q(n.operator) + ', ' + g(n.argument) + ')';
    if (I(n)) return '__gi(' + g(n.object) + ', ' + g(n.property) + ')';
    kids.sort((a, b) => a.start - b.start || a.end - b.end); let r = '', p = n.start; for (const c of kids) { if (c.start < p) continue; r += js.slice(p, c.start) + g(c); p = c.end; } return r + js.slice(p, n.end);
  };
  return js.slice(0, ast.start) + g(ast) + js.slice(ast.end);
}
function java2jsMasked(s) {
  if (typeof jTry === 'function') s = jTry(s);
  s = s.replace(/^[ \t]*(import|package)\s+[^;]+;/gm, '');
  // brojevi s oznakom tipa: 2.5f, 3d, 10L → 2.5, 3, 10
  s = s.replace(/(?<![\w.])(\d+(?:\.\d*)?(?:[eE][-+]?\d+)?)[fFdDlL](?!\w)/g, '$1');
  // kopija polja: a.clone() (C#: (int[])a.Clone())
  s = s.replace(/\(\s*\w+\s*(?:\[\s*\]\s*)+\)\s*(?=[\w.\[\]]+\.\s*[Cc]lone\s*\(\s*\))/g, '').replace(/\.\s*[Cc]lone\s*\(\s*\)/g, '.slice()');
  // cijela polja (i polja klasa) za cjelobrojno dijeljenje
  const ints0 = new Set();
  for (const m of s.matchAll(/\b(?:int|long|short|byte)\b(?:\s*\[\s*\])*\s+([^;(){}]+)/g))
    for (const part of m[1].split(',')) { const q = part.match(/^\s*(?:final\s+|ref\s+|out\s+)?(\w+(?:\s*<[^=]*>)?)(?:\s*\[\s*\])*\s+(\w+)\s*$/), n = q || part.match(/^\s*(\w+)/); if (q ? /^(?:int|long|short|byte)$/.test(q[1]) : n) ints0.add(q ? q[2] : n[1]); }
  const JO = self.__zbOO ? jOop(s) : null;
  const JC = JO || (/\b(?:class|struct)\s+\w+[\s\S]*\b(?:class|struct)\s+\w+/.test(s)) ? JO || jClasses(s) : { s, mainDone: false };
  s = JC.s;
  // par: javafx Pair, AbstractMap.SimpleEntry, Map.Entry → Pair (getKey, getValue)
  s = s.replace(/\b(?:java\.util\.)?(?:(?:AbstractMap\s*\.\s*)?Simple(?:Immutable)?Entry|Map\s*\.\s*Entry)\b/g, 'Pair');
  // remember integer variables (for integer division)
  const ints = new Set(ints0);
  const dbls = new Set([...s.matchAll(/\b(?:double|float|decimal)\s+(\w+)/g)].map(x => x[1]));
  for (const m of s.matchAll(/\b(?:int|long|short|byte)\b(?:\s*\[\s*\])*\s+([^;(){}]+)/g))
    for (const part of m[1].split(',')) { const q = part.match(/^\s*(?:final\s+|ref\s+|out\s+)?(\w+(?:\s*<[^=]*>)?)(?:\s*\[\s*\])*\s+(\w+)\s*$/), n = q || part.match(/^\s*(\w+)/); if (q ? /^(?:int|long|short|byte)$/.test(q[1]) : n) ints.add(q ? q[2] : n[1]); }
  // liste cijelih brojeva: List<int> v, ArrayList<ArrayList<Integer>> m
  for (const m of s.matchAll(/<\s*(?:int|long|short|byte|Integer|Long|Short|Byte)\s*(?:>\s*)+(\w+)/g)) ints.add(m[1]);
  // mape: Map<String, Integer> m → m.get(k) i p.getValue() su cijeli brojevi
  { const MI = new Set(); for (const m of s.matchAll(/\b(\w*(?:Map|Dictionary|Entry|KeyValuePair|SortedList))\s*<([^;(){}=]*)>\s+(\w+)/g)) if (/,\s*(?:int|long|short|byte|Integer|Long|Short|Byte)\s*$/.test(m[2])) { MI.add(m[3]); ints.add(m[3]); } for (const m of s.matchAll(/\bvar\s+(\w+)\s*=\s*(?:new\s+\w+\s*<[^;(){}=]*,\s*(?:int|long|Integer|Long)\s*>\s*\(|__csc\("\w+", "[^"]*", "(?:int|long)")/g)) { MI.add(m[1]); ints.add(m[1]); } for (const m of s.matchAll(/\bvar\s+(\w+)\s*(?::|in)\s*(?:this\s*\.\s*)?(\w+)/g)) if (MI.has(m[2])) ints.add(m[1]); }
  // class wrapper
  const nl = m => m.replace(/[^\n]/g, '');
  if (!JC.mainDone) {
    s = s.replace(/(?:public\s+)?(?:final\s+)?class\s+\w+[^{]*\{/, nl);
    s = s.replace(/\}(\s*)$/, '$1');
  }
  // methods
  s = s.replace(/(?:(?:public|private|protected)\s+)?\bstatic\s+(?:final\s+)?[\w<>\[\], ]+?\s+([\wčćžšđČĆŽŠĐ]+)\s*\(([^()]*)\)\s*(?:throws\s+[\w.,\s]+?)?\s*\{/g,
    (m, name, ps) => 'function ' + name + '(' + splG(ps).map(p => (p.match(/(\w+)\s*(?:\[\s*\])*\s*$/) || ['', ''])[1]).filter(Boolean).join(', ') + ') {' + nl(m));
  s = s.replace(/catch\s*\(\s*[\w.|\s]+\s+(\w+)\s*\)/g, 'catch ($1)');
  // ref/out argumenti: u zajedničkom zapisu se piše samo ime (kao C++ referenca)
  s = s.replace(/([(,]\s*)(?:ref|out)\s+(?=[\w(])/g, '$1');
  s = s.replace(/\b(?:public|private|protected|static|final)\s+/g, '');
  // scanner + output
  s = s.replace(/\bScanner\s+(\w+)\s*=\s*new\s+Scanner\s*\(\s*System\.in\s*\)/g, 'let $1 = __scanner');
  s = s.replace(/\bnew\s+Scanner\s*\(\s*System\.in\s*(?:,[^()]*)?\)/g, '__scanner').replace(/\bSystem\.in\b(?!\s*\.)/g, '__scanner').replace(/\bSystem\s*\.\s*out\s*::\s*println\b/g, '(x => __println(x))').replace(/\bSystem\s*\.\s*out\s*::\s*print\b/g, '(x => __print(x))').replace(/\bInteger\s*::\s*parseInt\b/g, '(x => Integer.parseInt(x))').replace(/\bDouble\s*::\s*parseDouble\b/g, '(x => Double.parseDouble(x))').replace(/\bString\s*::\s*(trim|toUpperCase|toLowerCase|length|isEmpty)\b/g, '(x => x.$1())');
  s = s.replace(/System\.out\.println\s*\(/g, '__println(').replace(/System\.out\.print\s*\(/g, '__print(')
       .replace(/System\.out\.printf\s*\(/g, '__printf(').replace(/System\.out\.format\s*\(/g, '__printf(')
       .replace(/System\.err\.print(ln)?\s*\(/g, '__print$1(').replace(/String\.format\s*\(/g, '__fmt(');
  s = s.replace(/\b\w+(?:\s*\[\s*\])+\s*::\s*new\b/g, '');
  // arrays: new T[] { … } je samo popis vrijednosti
  s = s.replace(/\bnew\s*(?=\[\s*\]\s*\{)/g, 'new int');
  // u izrazu (argument, return): new int[] { a, b } → [a, b]; u deklaraciji ostaje { … } (pretvara se kasnije)
  for (let m, re = /([(,:?]\s*|\breturn\s+)new\s+[\w.]+(?:\s*<[^;=(){}]*>)?\s*(?:\[\s*\]\s*)+\{/g; (m = re.exec(s));) {
    const a = m.index + m[0].length - 1; let d = 0, k = a;
    for (; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) break; }
    if (k >= s.length) break;
    s = s.slice(0, m.index) + m[1] + '[' + s.slice(a + 1, k) + ']' + s.slice(k + 1); re.lastIndex = m.index + m[1].length + 1;
  }
  s = s.replace(/\bnew\s+[\w.]+(?:\s*<[^;=(){}]*>)?\s*(?:\[\s*\]\s*)+(?=\{)/g, '');
  s = s.replace(/\bnew\s+(int|long|short|byte|double|float|char|boolean|String|\w+)\s*((?:\[(?:[^\[\]]|\[[^\[\]]*\])*\]\s*)+)/g, (m, t, dims) => {
    const d = [...dims.matchAll(/\[((?:[^\[\]]|\[[^\[\]]*\])*)\]/g)].map(x => x[1].trim()).filter(Boolean);
    const def = /int|long|short|byte|double|float/.test(t) ? '0' : t === 'boolean' ? 'false' : t === 'char' ? "'\\0'" : t === 'String' && self.__zbCsTxt ? '""' : 'null';
    // new int[n][]: redovi još nisu zauzeti
    return '__arr(' + (/\[\s*\]/.test(dims) ? 'null' : def) + ', ' + d.join(', ') + ')';
  });
  s = braceInit(s);
  // lambde: (int a, int b) -> izraz, x -> izraz, (a, b) => … (C#) → JavaScript (a, b) => …
  s = s.replace(/\(([^()]*)\)\s*(?:->|=>)/g, (m, ps) => '(' + ps.split(',').map(p => (p.match(/(\w+)\s*$/) || ['', ''])[1]).filter(Boolean).join(', ') + ') =>');
  s = s.replace(/\b(\w+)\s*->/g, '$1 =>');
  // reference na metode
  s = s.replace(/\b(?:Integer|Double|Long)\s*::\s*(?:intValue|doubleValue|longValue|valueOf)\b/g, '(x => x)')
       .replace(/\b(?:Integer|Double|Long|Math)\s*::\s*(sum|max|min)\b/g, (m, f) => (f === 'sum' ? '((x, y) => x + y)' : '((x, y) => Math.' + f + '(x, y))')).replace(/\b(ArrayList|LinkedList|TreeMap|HashMap|TreeSet|HashSet)(?:\s*<[^<>()]*>)?\s*::\s*new\b/g, '(() => new $1())')
       .replace(/\b(Integer|Double|Long|Character|Boolean)\s*::\s*compare\b/g, '$1.compare')
       .replace(/\bString\s*::\s*compareTo\b/g, '((x, y) => x.compareTo(y))');
  // funkcijske varijable: f.apply(x) / f.test(x) / f.accept(x) / f.compare(a, b) / f.get() / f.Invoke(x) → f(x)
  const FT = '(?:(?:Bi)?Function|(?:Bi)?Predicate|(?:Bi)?Consumer|Supplier|Comparator|UnaryOperator|BinaryOperator|Int(?:Unary|Binary)Operator|IntPredicate|IntFunction|Runnable|Func|Action|Comparison)';
  const fvars = [...s.matchAll(new RegExp('\\b' + FT + '(?:\\s*<(?:[^<>;=()]|<(?:[^<>;=()]|<[^<>;=()]*>)*>)*>)?\\s+(\\w+)\\s*=', 'g'))].map(x => x[1]);
  for (const f of fvars) s = s.replace(new RegExp('\\b' + f + '\\s*\\.\\s*(?:apply|applyAsInt|applyAsDouble|test|accept|compare|get|run|Invoke)\\s*\\(', 'g'), f + '(');
  s = s.replace(new RegExp('\\b' + FT + '(?:\\s*<(?:[^<>;=()]|<(?:[^<>;=()]|<[^<>;=()]*>)*>)*>)?\\s+(\\w+)\\s*=', 'g'), 'let $1 =');
  // for-each and declarations
  const T = '(?:int|long|short|byte|double|float|boolean|char|String|var|Integer|Double|Long|Boolean|Character|Object|Random|' + [...(JC.names || []), ...(self.__zbExtraTypes || [])].map(x => x + '|').join('') + '(?:ArrayList|List|LinkedList|LinkedHashMap|HashMap|TreeMap|Map\\.Entry|Map|LinkedHashSet|HashSet|TreeSet|Set|SortedDictionary|SortedList|SortedSet|KeyValuePair|Pair|ZTuple|Queue|Deque|ArrayDeque|Stack|PriorityQueue|Vector|Collection|Iterable|Iterator|LinkedListNode|SortedMap|NavigableMap|NavigableSet|IDictionary|IList|ISet|IEnumerable' + (typeof jTry === 'function' ? '|Scanner|File|FileReader|FileWriter|BufferedReader|BufferedWriter|PrintWriter|InputStreamReader|OutputStreamWriter|FileInputStream|FileOutputStream|Reader|Writer|Path|StringBuilder|StringBuffer|StreamReader|StreamWriter|TextReader|TextWriter|FileInfo|Exception|\\w+Exception' : '') + ')(?:\\s*<[^;=()]*>)?)(?:\\s*\\[\\s*\\])*';
  s = s.replace(new RegExp('for\\s*\\(\\s*' + T + '\\s+(\\w+)\\s*:', 'g'), 'for (let $1 of ');
  s = s.replace(new RegExp('\\b' + T + '\\s+(\\w+)\\s*(?=[=;,)])', 'g'), 'let $1 ');
  s = s.replace(/\bnew\s+(\w+)\s*<(?:[^<>;=()]|<(?:[^<>;=()]|<[^<>;=()]*>)*>)*>\s*\(/g, 'new $1(');
  // casts and common methods
  s = castCall(castCall(s, 'int|long|short|byte', '__int'), 'double|float', 'Number')
       .replace(/\(char\)\s*\(/g, 'String.fromCharCode(').replace(/\(char\)\s*(\w+)/g, 'String.fromCharCode($1)')
       .replace(/\(String\)\s*/g, '');
  s = s.replace(/\.remove\s*\(\s*(?:Integer\s*\.\s*valueOf\s*\(([^()]*)\)|\((?:Integer|Object)\)\s*([\w.]+))\s*\)/g, (m, a, b) => '.__rmo(' + (a || b) + ')');
  s = s.replace(/\.length\s*\(\s*\)/g, '.length');
  // integer division
  s = s.replace(new RegExp('\\b(\\w+)\\s*\\/=\\s*((?:[^;()]|\\((?:[^;()]|\\([^;()]*\\))*\\))+)(?=[;)])', 'g'), (m, v, e) => (ints.has(v) && !dbls.has(v) ? v + ' = Math.trunc(' + v + ' / (' + e + '))' : m));
  self.__zbInts = { ints };
  // Java: split, replaceAll i matches primaju regularni izraz, a replace mijenja sva pojavljivanja
  if (typeof jTry === 'function' && XL === 'java') s = s.replace(/\.\s*(split|replaceAll|replaceFirst|replace)\s*\(/g, (m, f) => '.__j' + f + '(');
  return s.replace(/\b__zbcls\s/g, 'class ').replace(/\b__zbstatic\s/g, 'static ');
}
const ID = '[\\p{L}_][\\p{L}\\p{N}_]*';
const NB = '(?<![\\p{L}\\p{N}_])', NA = '(?![\\p{L}\\p{N}_])';
const kw = (w, f = 'giu') => new RegExp(NB + '(?:' + w + ')' + NA, f);
const CINITI = '(?:činiti|ciniti|čini|cini)';
const PFN = {
  sqrt: Math.sqrt, pow: Math.pow, abs: Math.abs, fabs: Math.abs, floor: Math.floor, ceil: Math.ceil,
  // round: polovice od nule (kao u C-u); rint: polovice na parni broj (kao Pythonov round)
  round: (x, n = 0) => { const k = 10 ** n; return Math.sign(x) * Math.round(Math.abs(x) * k) / k; },
  rint: (x, n = 0) => { const k = 10 ** n, y = x * k; return (Math.abs(y % 1) === 0.5 ? 2 * Math.round(y / 2) : Math.round(y)) / k; },
  trunc: Math.trunc,
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2,
  exp: Math.exp, log: Math.log, log10: Math.log10, log2: Math.log2, sqr: x => x * x,
  // min(a), max(a): i nad cijelim poljem
  // poravnaj(x, 6): razmaci ispred do širine 6; -6: razmaci iza; treći argument je znak popune
  poravnaj: (x, n, c = ' ') => { const s = typeof x === 'boolean' ? (x ? 'istina' : 'laž') : String(x); return n < 0 ? s.padEnd(-n, c) : s.padStart(n, c); },
  // decimale(x, 2): tekst broja s točno 2 decimale
  decimale: (x, n = 2) => Number(x).toFixed(n),
  // kod_znaka("A"): 65; obrnuto je znak(65)
  kod_znaka: v => (typeof v === 'number' ? v : String(v ?? '').length ? String(v).charCodeAt(0) : 0),
  // duljina(a): broj elemenata polja ili znakova teksta
  duljina: v => (v == null ? 0 : v.length),
  // veličinaod(x): veličina u bajtovima kao u C-u (cijeli 4, decimalni 8, znak 1, logički 1, znakovi: broj znakova + 1);
  // polje: broj elemenata puta veličina elementa; s je veličina deklariranog tipa (dodaje je prevođenje pseudokoda)
  veličinaod: (v, s) => {
    const one = x => (typeof x === 'boolean' ? 1 : typeof x === 'string' ? (s === 1 ? 1 : x.length + 1) : x && x.__it ? x.__it.reduce((a, y) => a + one(y), 0) : Number.isInteger(x) ? 4 : 8);
    const all = x => (Array.isArray(x) ? x.reduce((a, y) => a + all(y), 0) : s && typeof x !== 'string' ? s : one(x));
    return Array.isArray(v) ? all(v) : s != null && typeof v !== 'string' ? s : typeof v === 'string' && s != null && s !== 1 ? s : all(v);
  },
  // sortiraj(a), sortiraj(a, n): prvih n elemenata; sortiraj(a, n, manje): manje(x, y) je istina kad x ide ispred y
  sortiraj: (a, n, f) => {
    const c = (x, y) => { if (x && y && x.__it && y.__it) { for (let i = 0; i < Math.min(x.__it.length, y.__it.length); i++) { const r = c(x.__it[i], y.__it[i]); if (r) return r; } return 0; } return x < y ? -1 : x > y ? 1 : 0; };
    const k = n == null ? a.length : Math.max(0, Math.min(n, a.length));
    const part = a.slice(0, k).sort(f ? (x, y) => (f(x, y) ? -1 : f(y, x) ? 1 : 0) : c);
    part.forEach((v, i) => { a[i] = v; });
  },
  min: (...a) => Math.min(...a.flat(Infinity)), max: (...a) => Math.max(...a.flat(Infinity)), rand: () => Math.floor(Math.random() * 32768), PI: Math.PI
};
/* ---------- C++17: pair p = {a, b}; tuple t(a, b, c); — tipovi iz početnih vrijednosti ---------- */
function cppCtad(src) {
  if (!/\b(?:pair|tuple)\s+[A-Za-z_]\w*\s*[={(]/.test(src)) return cppPairInit(src);
  const masked = src.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, m => m[0] + ' '.repeat(m.length - 2) + m[0]).replace(/\/\/.*$/gm, m => ' '.repeat(m.length));
  // tip izraza: literal, deklarirana varijabla ili (za složeni izraz) najširi tip dijelova
  const declTy = name => { const m = new RegExp('\\b(long\\s+long|long|int|short|double|float|char|bool|string)\\s+(?:[^;(){}]*?[,\\s*&])?' + name + '\\b\\s*(?:[=;,\\[)])').exec(masked); return m ? (m[1] === 'float' ? 'double' : /long|short/.test(m[1]) ? 'int' : m[1]) : null; };
  const ty = e => {
    e = e.trim();
    if (/^"/.test(e)) return 'string';
    if (/^'(?:[^'\\]|\\.)'$/.test(e)) return 'char';
    if (/^(true|false)$/.test(e)) return 'bool';
    if (/^[-+]?\d+$/.test(e)) return 'int';
    if (/^[-+]?(\d+\.\d*|\.\d+|\d+)(e[-+]?\d+)?f?$/i.test(e)) return 'double';
    if (/^\w+$/.test(e)) return declTy(e) || 'int';
    if (/"/.test(e)) return 'string';
    const ids = (e.replace(/"(?:[^"\\]|\\.)*"/g, '').match(/[A-Za-z_]\w*(?!\s*\()/g) || []).map(declTy);
    if (ids.includes('string')) return 'string';
    if (ids.includes('double') || /\d\.\d*|\.\d/.test(e) || /\b(sqrt|pow|fabs|floor|ceil|round)\s*\(/.test(e)) return 'double';
    return 'int';
  };
  const split = t => { const r = []; let d = 0, cur = ''; for (const c of t) { if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (c === ',' && !d) { r.push(cur); cur = ''; } else cur += c; } if (cur.trim()) r.push(cur); return r; };
  const eds = [];
  for (const m of masked.matchAll(/\b((?:std\s*::\s*)?(pair|tuple))(\s+)([A-Za-z_]\w*)\s*(=\s*\{|=\s*(?:std\s*::\s*)?make_(?:pair|tuple)\s*\(|\{|\()/g)) {
    // dio zagrada: od otvaranja do odgovarajućeg zatvaranja
    const open = m.index + m[0].length - 1, cl = masked[open] === '{' ? '}' : ')';
    let d = 0, j = open;
    for (; j < masked.length; j++) { if (masked[j] === masked[open]) d++; else if (masked[j] === cl && --d === 0) break; }
    if (j >= masked.length) continue;
    const els = split(src.slice(open + 1, j)).map(ty);
    if (!els.length || (m[2] === 'pair' && els.length !== 2)) continue;
    eds.push([m.index + m[1].length, m[2] + '<' + els.join(', ') + '>']);
  }
  for (const [at, t] of eds.reverse()) src = src.slice(0, at - (t.startsWith('pair') ? 4 : 5)) + t + src.slice(at);
  return cppPairInit(src);
}
// pair<int, string> a(1, "x"); i b{1, "x"}; → a = {1, "x"}; (zaglavlja funkcija ostaju)
function cppPairInit(src) {
  if (!/\b(?:pair|tuple)\s*</.test(src)) return src;
  const m = src.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, x => x[0] + ' '.repeat(x.length - 2) + x[0]).replace(/\/\/.*$/gm, x => ' '.repeat(x.length));
  const eds = [], re = /\b(?:std\s*::\s*)?(?:pair|tuple)\s*</g; let x;
  while ((x = re.exec(m))) {
    let d = 0, k = x.index + x[0].length - 1;
    for (; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>' && --d === 0) break; }
    const h = /^(\s+)([A-Za-z_]\w*)\s*([({])/.exec(m.slice(k + 1));
    if (!h) continue;
    const open = k + 1 + h[0].length - 1, cl = m[open] === '{' ? '}' : ')';
    let e = 0, j = open;
    for (; j < m.length; j++) { if (m[j] === m[open]) e++; else if (m[j] === cl && --e === 0) break; }
    if (j >= m.length || !/^\s*[;,]/.test(m.slice(j + 1))) continue;
    const inner = src.slice(open + 1, j);
    // parametri funkcije (tip ime) nisu početne vrijednosti
    if (cl === ')' && /^\s*(?:const\s+)?[A-Za-z_][\w:]*(?:\s*<[^()]*>)?\s*[&*]*\s+[A-Za-z_]\w*\s*(?:,|$)/.test(inner)) continue;
    eds.push([open, j + 1, ' = {' + inner + '}']);
  }
  for (const [a, b, t] of eds.reverse()) src = src.slice(0, a).replace(/\s+$/, '') + t + src.slice(b);
  return src;
}
/* ---------- pokazivači (C, C++, pseudokod) ----------
   zajednički zapis: &a -> __addr(a), *p -> __deref(p), *p = e -> __store(p, e) */
const PID = '[\\p{L}_][\\p{L}\\p{N}_]*';
function ptrText(src) {
  const strs = [];
  let s = src.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, m => { strs.push(m); return '\u0005' + (strs.length - 1) + '\u0005'; });
  if (!/[&*]/.test(s)) return src;
  s = s.replace(/\*\*/g, '\u0004');
  const KWB = '(?:return|izlaz|ispis|vrati|je|do|korakom|ulaz)';
  // &a, &niz[i] (ne &&, ne a & b)
  s = s.replace(new RegExp('(^|[^\\p{L}\\p{N}_)\\]&\\s]|' + KWB + '|[^\\p{L}\\p{N}_)\\]&]\\s+)&\\s*((?:' + PID + '|\\(\\s*\\*\\s*' + PID + '\\s*\\))(?:\\s*\\[(?:[^\\[\\]]|\\[[^\\[\\]]*\\])*\\]|\\.' + PID + ')*)', 'gu'), '$1__addr($2)');
  // *p (ne množenje)
  const pre = '(^|[\\n=(,;{}+\\-*/%<>!?:&|\\[\\u0004]|(?<![\\p{L}\\p{N}_])' + KWB + '(?![\\p{L}\\p{N}_]))(\\s*)';
  let prev;
  do { prev = s; s = s.replace(new RegExp(pre + '\\*\\s*(' + PID + ')', 'gu'), '$1$2__deref($3)'); } while (s !== prev);
  // (*p)++, *p++ se ne koristi; ++*p, *p += 1, *p = e
  const D = '__deref\\((' + PID + ')\\)';
  s = s.replace(new RegExp('\\(\\s*' + D + '\\s*\\)\\s*(\\+\\+|--)', 'gu'), (m, p, op) => '__store(' + p + ', __deref(' + p + ') ' + op[0] + ' 1, "' + op + '")');
  s = s.replace(new RegExp('(\\+\\+|--)\\s*' + D, 'gu'), (m, op, p) => '__store(' + p + ', __deref(' + p + ') ' + op[0] + ' 1, "' + op + '")');
  s = s.replace(new RegExp('(^|[;{}]|\\)|\\b(?:else|onda|činiti|ciniti|čini|cini|inače|inace)\\b)(\\s*)' + D + '\\s*(\\+=|-=|\\*=|/=|%=|=(?!=))\\s*([^;\\n]*?)(\\s*)(?=;|$|\\n)', 'gmu'),
    (m, a, sp, p, op, e, t) => a + sp + '__store(' + p + ', ' + (op === '=' ? e : '__deref(' + p + ') ' + op[0] + ' (' + e + '), "' + op + '"') + ')' + t);
  return s.replace(/\u0004/g, '**').replace(/\u0005(\d+)\u0005/g, (m, i) => strs[i]);
}
// izvođenje: __deref(p) -> (p).v, __store(p, e) -> ((p).v = e), __addr(a) -> __mkref(...) (čitanje i pisanje varijable a)
function ptrRuntime(js, types = {}) {
  // vrati p[0]; vrati k.s;  — struktura se vraća kao kopija
  if (/__defstruct\(/.test(js)) js = js.replace(new RegExp('(^[ \\t]*|[{;)][ \\t]*|\\belse[ \\t]+)return[ \\t]+(' + PID + '(?:\\[[^\\n;]*\\]|\\.' + PID + ')*|__deref\\(' + PID + '\\));', 'gmu'), '$1return __pcopy($2);');
  if (!/__(?:addr|deref|store)\(/.test(js)) return js;
  const NAMES = ['__addr', '__deref', '__store'];
  let out = '', i = 0;
  const args = (s, a) => { // argumenti od a (iza zagrade) do zatvorene; vraća [popis, kraj]
    const res = []; let d = 0, q = null, st = a;
    for (let k = a; k < s.length; k++) {
      const c = s[k];
      if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === '`') q = c;
      else if (c === '(' || c === '[' || c === '{') d++;
      else if (c === ')' || c === ']' || c === '}') { if (d === 0) { res.push(s.slice(st, k)); return [res, k]; } d--; }
      else if (c === ',' && d === 0) { res.push(s.slice(st, k)); st = k + 1; }
    }
    return [res, s.length];
  };
  const conv = s => {
    let o = '', k = 0;
    for (;;) {
      let best = -1, nm = '';
      for (const n of NAMES) { const j = s.indexOf(n + '(', k); if (j >= 0 && (best < 0 || j < best) && !/[\w$]/.test(s[j - 1] || '')) { best = j; nm = n; } }
      if (best < 0) return o + s.slice(k);
      const [as, end] = args(s, best + nm.length + 1);
      const A = as.map(x => conv(x).trim());
      o += s.slice(k, best);
      if (nm === '__deref') o += '(' + A[0] + ').v';
      else if (nm === '__store') o += '((' + A[0] + ').v = ' + A[1] + ')';
      else {
        const x = A[0], m = x.match(new RegExp('^(' + PID + ')\\s*\\[((?:[^\\[\\]]|\\[[^\\[\\]]*\\])*)\\]$', 'u'));
        // &k.s, &p[i].x, &k.b[i], &m[i][j]: objekt (i indeks) se određuje odmah
        if (!m && /[.\]]/.test(x)) {
          let k0 = x.length, nmx = as[0].trim().replace(/\(?__deref\(([^()]*)\)\)?\./g, '$1->');
          if (x.endsWith(']')) { let d = 0; for (k0 = x.length - 1; k0 >= 0; k0--) { if (x[k0] === ']') d++; else if (x[k0] === '[' && --d === 0) break; }
            o += '__mkrefa(' + x.slice(0, k0) + ', ' + x.slice(k0 + 1, -1) + ', ' + JSON.stringify(nmx.slice(0, nmx.lastIndexOf('['))) + ', false)';
          } else { k0 = x.lastIndexOf('.'); const f = x.slice(k0); o += '(__o => __mkref(() => __o' + f + ', __v => __o' + f + ' = __v, ' + JSON.stringify(nmx) + '))(' + x.slice(0, k0) + ')'; }
          k = end + 1; continue;
        }
        const ci = n => (types[n] === 'int' || types[n] === 'arr:int' ? '__ci(__v)' : '__v');
        o += m ? '__mkrefa(' + m[1] + ', ' + m[2] + ', ' + JSON.stringify(m[1]) + ', ' + (types[m[1]] === 'arr:int') + ')'
               : '__mkref(() => ' + x + ', __v => ' + x + ' = ' + ci(x) + ', ' + JSON.stringify(x) + ')';
      }
      k = end + 1;
    }
  };
  return conv(js);
}
// eksplicitna pretvorba tipa: cijeli(x), decimalni(x), znakovi(x), logički(x), znak(x)
const PCONV = [['cijeli', '__int'], ['decimalni|realni', 'Number'], ['znakovi', 'String'], ['logički|logicki', 'Boolean'], ['znak', '__chr']]
  .map(([w, f]) => [new RegExp(NB + '(?:' + w + ')\\s*\\(', 'giu'), f + '(']);
function pExpr(e, cond) {
  // p->x je (*p).x
  e = e.replace(new RegExp('(' + ID + ')\\s*->\\s*', 'gu'), '(*$1).');
  for (const [re, f] of PCONV) e = e.replace(re, f);
  e = ptrText(e);
  // / kao u Pythonu, // i % kao u Pythonu (prema dolje), DIV i MOD kao u C-u
  e = e.replace(/:=|←/g, '=')
       .replace(kw('div'), ' \u0002 ').replace(kw('mod'), ' \u0003 ')
       .replace(/<>|≠/g, '!=').replace(/≤/g, '<=').replace(/≥/g, '>=')
       .replace(kw('ili'), '||').replace(kw('I', 'gu'), '&&').replace(kw('ne'), '!')
       .replace(kw('istina'), 'true').replace(kw('laž|laz'), 'false');
  if (cond) e = e.replace(/(?<![=!<>+\-*/%])=(?!=)/g, '==');
  e = e.replace(/\.prvi\b/gu, '[0]').replace(/\.drugi\b/gu, '[1]');
  return pTupLits(pyMul(e));
}
// par u zagradama: (4, "test") → __tup(4, "test"); zagrade poziva funkcije ostaju
function pTupLits(e) {
  let out = '';
  for (let i = 0; i < e.length; i++) {
    const c = e[i];
    if (c !== '(' || /[\p{L}\p{N}_)\]]\s*$/u.test(out)) { out += c; continue; }
    let d = 0, j = i, top = false;
    for (; j < e.length; j++) { if ('([{'.includes(e[j])) d++; else if (')]}'.includes(e[j]) && --d === 0) break; else if (e[j] === ',' && d === 1) top = true; }
    if (!top) { out += c; continue; }
    out += '__tup(' + pTupLits(e.slice(i + 1, j)) + ')'; i = j;
  }
  return out;
}
// a // b -> __fdiv(a, b), a % b -> __pmod(a, b) (kao u Pythonu); u pseudokodu još DIV (\u0002) -> __div, MOD (\u0003) -> %
// uz pravu prednost: * / // % DIV MOD jednake razine, slijeva nadesno
function pyMul(e) {
  const OPEN = '([{', CLOSE = ')]}';
  // najprije unutrašnjost zagrada
  let out = '', i = 0;
  while (i < e.length) {
    const c = e[i];
    if (OPEN.includes(c)) {
      let d = 0, j = i;
      for (; j < e.length; j++) { if (OPEN.includes(e[j])) d++; else if (CLOSE.includes(e[j]) && --d === 0) break; }
      out += c + pyMul(e.slice(i + 1, j)) + (e[j] || ''); i = j + 1;
    } else { out += c; i++; }
  }
  e = out;
  // dijelovi na razini 0: granice su operatori niže prednosti
  const parts = []; let cur = '', d = 0, prev = '';
  for (let k = 0; k < e.length; k++) {
    const c = e[k];
    if (OPEN.includes(c)) d++; else if (CLOSE.includes(c)) d--;
    let bound = false;
    if (d === 0 && /[+\-,<>=!&|?:;^]/.test(c)) {
      const unary = (c === '-' || c === '+') && (!prev || /[+\-*/%,<>=!&|?:;(\[{^~]/.test(prev) || (/[eE]/.test(prev) && /\d$/.test(cur.trimEnd().slice(0, -1))));
      if (!unary && !(c === '!' && /[\w)\]]/.test(e[k + 1] || '') && !/[=]/.test(e[k + 1]))) bound = true;
      if (c === '!' && e[k + 1] !== '=') bound = false;
    }
    if (bound) { parts.push(cur, c); cur = ''; } else cur += c;
    if (c.trim()) prev = c;
  }
  parts.push(cur);
  return parts.map((t, k) => (k % 2 ? t : mulChain(t))).join('');
}
function mulChain(t) {
  const lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0];
  const body = t.trim(); if (!body) return t;
  const seg = []; let cur = '', d = 0;
  for (let k = 0; k < body.length; k++) {
    const c = body[k];
    if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
    if (d === 0 && (c === '%' || c === '\u0002' || c === '\u0003' || (c === '/' && body[k + 1] === '/') || (c === '*' && body[k + 1] !== '*' && body[k - 1] !== '*') || (c === '/' && body[k - 1] !== '/'))) {
      const op = c === '/' && body[k + 1] === '/' ? '//' : c;
      seg.push(cur.trim(), op); cur = ''; if (op === '//') k++;
    } else cur += c;
  }
  seg.push(cur.trim());
  // -a ** 2 je -(a ** 2) kao u Pythonu (JavaScript ga bez zagrada ne prihvaća)
  let fixed = false;
  for (let k = 0; k < seg.length; k += 2) {
    const m = seg[k].match(/^((?:[-+!]\s*)+)([\s\S]*\*\*[\s\S]*)$/);
    if (m && !/^\(.*\)$/.test(m[2])) { seg[k] = m[1].replace(/\s+/g, '') + '(' + m[2] + ')'; fixed = true; }
  }
  if (!seg.some(x => x === '//' || x === '%' || x === '\u0002' || x === '\u0003')) return fixed ? lead + seg.join(' ') + trail : t;
  let acc = seg[0];
  for (let k = 1; k < seg.length; k += 2) {
    const op = seg[k], r = seg[k + 1];
    if (op === '//') acc = '__fdiv(' + acc + ', ' + r + ')';
    else if (op === '%' && !/^\u0001\d+\u0001$/.test(acc)) acc = '__pmod(' + acc + ', ' + r + ')';
    else if (op === '\u0002') acc = '__div(' + acc + ', ' + r + ')';
    else acc = acc + ' ' + (op === '\u0003' ? '%' : op) + ' ' + r;
  }
  return lead + acc + trail;
}
// tipovi u pseudokodu: cijeli (int), znak (char), znakovi (string), decimalni (double), realni (float)
const PTYPES = { cijeli: 'int', znak: 'char', znakovi: 'string', decimalni: 'double', realni: 'double', 'logički': 'bool', logicki: 'bool' };
// par i n-torka: par<cijeli, znakovi>, ntorka<cijeli, cijeli, decimalni> (elementi smiju biti i sami parovi)
const PTUP = '(?:par|n-?torka)\\s*<(?:[^<>]|<(?:[^<>]|<[^<>]*>)*>)*>';
function pSplitT(s) { const out = []; let d = 0, cur = ''; for (const c of s) { if (c === '<') d++; else if (c === '>') d--; if (c === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; }
/* datoteke u pseudokodu:
   datoteka d = otvori("a.txt", čitanje | pisanje | dodavanje); ulaz d, x, y; ispis d, x; izlaz d, x; zatvori(d);
   redak(d) čita cijeli redak, sljedeći_znak(d) znak; ima_ulaza(d), ima_redaka(d), ima_znakova(d): ima li još;
   postoji(naziv), sadržaj(naziv), obriši_datoteku(naziv), preimenuj(naziv, novi)
   Funkcija korisnika s istim imenom ima prednost. */
/* noviji zapis: datoteka d = otvori_datoteku("a.txt", način); d.ulaz(x); d.ispis(x); d.izlaz(x); zatvori_datoteku(d);
   način: čitanje | pisanje | čitanje_pisanje, uz dodatke _nakraj (ios::app; stariji zapis _kraj), _odbaci (ios::trunc) i _binarna (ios::binary);
   bez načina: čitanje, a ako se u datoteku i piše, čitanje i pisanje
   oznake načina: r, w, p (čitanje i pisanje); a = na kraj, t = odbaci sadržaj, b = binarna; pisanje_kraj je a (ne wa) */
const PFMW = '(?:čitanje_pisanje|citanje_pisanje|čitanje|citanje|pisanje|dodavanje)(?:_nakraj|_kraj|_odbaci|_binarna)*';
function pfMode(s) {
  const m = /^\s*(čitanje_pisanje|citanje_pisanje|čitanje|citanje|pisanje|dodavanje)((?:_nakraj|_kraj|_odbaci|_binarna)*)\s*$/iu.exec(s || ''); if (!m) return null;
  const w = m[1].toLowerCase(), z = [...new Set([...(w === 'dodavanje' ? ['a'] : []), ...[...m[2].toLowerCase().matchAll(/_([nkob])/g)].map(x => ({ o: 't', b: 'b' })[x[1]] || 'a')])].join('');
  return pfKey((/_/.test(w) ? 'p' : /^[čc]/.test(w) ? 'r' : 'w') + z);
}
const pfKey = k => (k[0] === 'w' && k.includes('a') ? k.slice(1) : k), pfInfo = k => ({ r: /^[rp]/.test(k), w: !/^r/.test(k), app: k.includes('a'), b: k.includes('b'), t: k.includes('t') });
const pfWord = k => { const p = /^[rwp]/.test(k); return ({ r: 'čitanje', w: 'pisanje', p: 'čitanje_pisanje' })[p ? k[0] : 'w'] + [...(p ? k.slice(1) : k)].map(c => ({ a: '_nakraj', t: '_odbaci', b: '_binarna' })[c]).join(''); };
// nemogući spojevi (u C++-u se takva datoteka ne otvori)
const pfBad = k => (!k || !k.includes('t') ? '' : k[0] === 'r' ? 'čitanje se ne spaja s _odbaci: sadržaj se odbacuje samo kod pisanja' : k.includes('a') ? '_nakraj i _odbaci ne idu zajedno: ili se dopisuje na kraj ili se sadržaj odbacuje' : '');
self.pfBad = pfBad; self.pfMode = pfMode; self.pfKey = pfKey; self.pfInfo = pfInfo; self.pfWord = pfWord;
const PFMET = { ulaz_binarno: '_zp_ulb', ispis_binarno: '_zp_isb', pomakni: '_zp_pom', pomakni_na_kraj: '_zp_kra', 'položaj': '_zp_pol', polozaj: '_zp_pol' };
// noviji zapis → d kao prvi podatak naredbe (retci ostaju isti)
function psFNorm(code) {
  if (!/_datoteku\s*\(|(?<![\p{L}\p{N}_])datoteka\s|otvori\s*\(/iu.test(code)) return code;
  const st = [], ID = '[\\p{L}_][\\p{L}\\p{N}_]*', NB = '(?<![\\p{L}\\p{N}_.])', NA = '(?![\\p{L}\\p{N}_])', R = (s, f = 'gu') => new RegExp(s, f);
  let s = code.split('\n').map(l => { const k = t => { st.push(t); return '\uE0A0' + (st.length - 1) + '\uE0A1'; }; l = l.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, k); const c = pComment(l); return c >= 0 ? l.slice(0, c) + k(l.slice(c)) : l; }).join('\n');
  const own = pOwn(s); for (const w of ['otvori', 'zatvori']) if (!own.has(w + '_datoteku')) s = s.replace(R(NB + w + '_datoteku(?=\\s*\\()'), w);
  const end = i => { let d = 0; for (; i < s.length && s[i] !== '\n'; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && --d === 0) return i; } return -1; };
  const nm = new Set([...s.matchAll(R(NB + 'datoteka\\s+([^;)\\n]*)', 'giu'))].flatMap(m => m[1].replace(/\([^()]*\)?/g, '').split(',').map(p => (R('^&?\\s*(' + ID + ')', 'u').exec(p.trim()) || [])[1]).filter(Boolean)));
  for (const m of s.matchAll(R('(' + ID + ')\\s*(?:=|:=|←)\\s*otvori\\s*\\('))) nm.add(m[1]); for (const m of s.matchAll(R('(?:[(,]\\s*)datoteka\\s+&?\\s*(' + ID + ')', 'giu'))) nm.add(m[1]);
  for (const n of nm) {
    const re = R(NB + n + '\\s*\\.\\s*(ulaz_binarno|ispis_binarno|ulaz|ispis|izlaz|pomakni_na_kraj|pomakni|položaj|polozaj)\\s*\\('); let m;
    while ((m = re.exec(s))) { const o = m.index + m[0].length - 1, e = end(o); if (e < 0) continue; const a = s.slice(o + 1, e).trim(), f = PFMET[m[1]], t = f ? f + '(' + n + (a ? ', ' + a : '') + ')' : m[1] + ' ' + n + (a ? ', ' + a : ''); s = s.slice(0, m.index) + t + s.slice(e + 1); re.lastIndex = m.index + 1; }
  }
  // otvaranje bez načina: prema uporabi
  if (!own.has('otvori')) { const re = R(NB + 'otvori\\s*\\(', 'giu'); let m; while ((m = re.exec(s))) { const o = m.index + m[0].length - 1, e = end(o); if (e < 0) continue; const a = pSplit(s.slice(o + 1, e)); if (a.length !== 1) continue; const n = (R('(' + ID + ')\\s*(?:=|:=|←)\\s*$', 'u').exec(s.slice(0, m.index)) || [])[1];
    const w = n && R(NB + '(?:(?:ispis|izlaz)\\s+' + n + NA + '\\s*(?:,|;|\\n|$)|_zp_isb\\(\\s*' + n + NA + ')', 'iu').test(s), r = n && R(NB + '(?:ulaz\\s+' + n + '\\s*,|(?!zatvori|_zp_isb|_zp_pom|_zp_kra|_zp_pol)' + ID + '\\s*\\(\\s*' + n + '\\s*[,)])', 'iu').test(s); s = s.slice(0, e) + ', ' + (w ? (r ? 'čitanje_pisanje' : 'pisanje') : 'čitanje') + s.slice(e); } }
  return s.replace(/\uE0A0(\d+)\uE0A1/g, (m, i) => st[i]).replace(/\uE0A0(\d+)\uE0A1/g, (m, i) => st[i]);
}
self.psFNorm = psFNorm;
const PFF = { _zp_pom: 'pom', _zp_kra: 'kra', _zp_pol: 'pol', otvori: 'otv', zatvori: 'zat', redak: 'red', ostatak: 'ost', ima_ulaza: 'imu', ima_redaka: 'imr', ima_znakova: 'imz', 'sljedeći_znak': 'znk', sljedeci_znak: 'znk', postoji: 'pos', 'sadržaj': 'sad', sadrzaj: 'sad', 'obriši_datoteku': 'del', obrisi_datoteku: 'del', preimenuj: 'ren' };
const pNoStr = s => String(s).split('\n').map(l => { l = l.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, '""'); const c = pComment(l); return c >= 0 ? l.slice(0, c) : l; }).join('\n');
const pOwn = m => new Set([...m.matchAll(/(?:funkcija|potprogram)[^\n(]*?([\p{L}_][\p{L}\p{N}_]*)\s*\(/giu)].map(x => x[1]));
function psFiles(code) {
  code = psFNorm(code); if (!/datoteka|otvori|zatvori|postoji|sadr[žz]aj|datoteku|preimenuj/iu.test(code)) return null;
  const m = pNoStr(code), own = pOwn(m);
  return /(?<![\p{L}\p{N}_])datoteka\s+[\p{L}_][\p{L}\p{N}_]*\s*(?:=|:=|←|;|,|\)|$)/imu.test(m) || [...m.matchAll(/(?<![\p{L}\p{N}_.])(otvori|zatvori|postoji|sadržaj|sadrzaj|obriši_datoteku|obrisi_datoteku|preimenuj)\s*\(/gu)].some(x => !own.has(x[1])) ? own : null;
}
self.psFiles = psFiles;
// pozivi za datoteke u retku → pomoćne funkcije izvođenja
function pFileCalls(l, own) {
  l = l.replace(new RegExp('(?<![\\p{L}\\p{N}_.])otvori(\\s*\\(.*?),\\s*(' + PFMW + ')\\s*\\)', 'giu'), (m, a, k) => (own.has('otvori') ? m : '__f_otv' + a + ', "' + pfMode(k) + '")'));
  return l.replace(/(?<![\p{L}\p{N}_.])([\p{L}_][\p{L}\p{N}_]*)\s*\((\s*\))?/gu, (m, n, z) => (!Object.hasOwn(PFF, n) || own.has(n) || (n === 'ima_ulaza' && z) ? m : '__f_' + PFF[n] + '(' + (z || '')));
}
function ptype(w) {
  w = w.trim();
  if (/^datoteka$/i.test(w)) return 'file';
  if (PSTN.includes(w)) return 'st:' + w;
  const m = w.match(/^(?:par|n-?torka)\s*<([\s\S]*)>$/i);
  if (!m) return PTYPES[w.toLowerCase()];
  return 'tup<' + pSplitT(m[1]).map(x => ptype(x) || 'int').join(',') + '>';
}
function tupElsP(t) { const r = []; let d = 0, a = 4; for (let i = 4; i < t.length - 1; i++) { const c = t[i]; if (c === '<') d++; else if (c === '>') d--; else if (c === ',' && !d) { r.push(t.slice(a, i)); a = i + 1; } } r.push(t.slice(a, t.length - 1)); return r; }
// početna vrijednost para: brojevi 0, tekst "" (kao pair u C++-u)
const ptupDef = t => t.startsWith('tup<') ? '__tup(' + tupElsP(t).map(ptupDef).join(', ') + ')' : t === 'string' || t === 'char' ? '""' : t === 'bool' ? 'false' : '0';
// strukture: struktura Ime { tip polje; … } — imena struktura su i imena tipova (PSTN)
let PSTN = [];
const pStAlt = () => PSTN.map(n => '|' + n.replace(/[^\p{L}\p{N}_]/gu, '')).join('');
let PTYPE_RE = new RegExp('^(cijeli|znakovi|znak|decimalni|realni|logički|logicki|datoteka(?=\\s+[\\p{L}_])|' + PTUP + ')\\s*(?<=>\\s*|\\s)(.+)$', 'iu');
function pSplit(s) {
  const out = []; let d = 0, cur = '';
  for (const c of s) {
    if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
    if (c === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
// komentar // u pseudokodu: na početku retka, iza ; { } ili iza onda/činiti/inače/početak/kraj (inače je // cjelobrojno dijeljenje)
const PCKW = /(?:^|[^\p{L}\p{N}_])(?:onda|činiti|ciniti|čini|cini|inače|inace|početak|pocetak|kraj)$/iu;
function pComment(line) {
  const re = /\/\//g; let m;
  while ((m = re.exec(line))) { const b = line.slice(0, m.index).trimEnd(); if (!b || /[;{}]$/.test(b) || PCKW.test(b)) return m.index; }
  return -1;
}
// funkcija u pseudokodu: funkcija [tip] ime(cijeli a, decimalni b) … vrati izraz;
let PTYW = '(?:cijeli|znakovi|znak|decimalni|realni|logički|logicki|datoteka(?=\\s+[\\p{L}_])|' + PTUP + ')';
let PFUNC_RE = new RegExp('^(?:funkcija|potprogram)\\s+(?:(' + PTYW + ')\\s+)?(' + ID + ')\\s*\\((.*)\\)$', 'iu');
// stari zapis "vrati cijeli izraz" (tip pa razmak); cijeli(izraz) je pretvorba
let PRET_RE = new RegExp('^vrati(?:\\s+(?:(' + PTYW + ')(?=\\s)\\s*)?(.*))?$', 'iu');
function pTypesRe() {
  PTYPE_RE = new RegExp('^(cijeli|znakovi|znak|decimalni|realni|logički|logicki|datoteka(?=\\s+[\\p{L}_])' + pStAlt() + '|' + PTUP + ')\\s*(?<=>\\s*|\\s)(.+)$', 'iu');
  PTYW = '(?:cijeli|znakovi|znak|decimalni|realni|logički|logicki|datoteka(?=\\s+[\\p{L}_])' + pStAlt() + '|' + PTUP + ')';
  PFUNC_RE = new RegExp('^(?:funkcija|potprogram)\\s+(?:(' + PTYW + ')\\s+)?(' + ID + ')\\s*\\((.*)\\)$', 'iu');
  PRET_RE = new RegExp('^vrati(?:\\s+(?:(' + PTYW + ')(?=\\s)\\s*)?(.*))?$', 'iu');
}
// atribut char p[3][3] koristi se samo po znakovima (x.p[i][j] = '.'), nikad kao tekst
function charEl(src, n, k) {
  const m = String(src).replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*/g, w => '"' + ' '.repeat(Math.max(0, w.length - 2)) + '"'), ID0 = '(?:\\.|->)\\s*' + n + '(?![\\p{L}\\p{N}_])', ix = '(?:\\s*\\[(?:[^\\[\\]]|\\[[^\\[\\]]*\\])*\\]){' + k + '}';
  const all = (m.match(new RegExp(ID0, 'gu')) || []).length, el = (m.match(new RegExp(ID0 + ix + '(?!\\s*\\[)', 'gu')) || []).length;
  return all > 0 && all === el && new RegExp(ID0 + ix + '\\s*=(?!=)', 'u').test(m) && !new RegExp('&\\s*[\\p{L}_][\\p{L}\\p{N}_]*' + ID0, 'u').test(m);
}
// definicije struktura: { src: izvor bez definicija (prazni retci), defs: [{ name, fields: [{ n, t, size }] }] }
//   struktura Ucenik
//   {
//       znakovi ime;
//       cijeli ocjene[3];
//       Tocka t;
//   }
function pStructPre(src) {
  src = psInts(src);
  const lines = src.replace(/\r/g, '').split('\n'), clean = l => { l = l.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, '""'); const c = pComment(l); return (c >= 0 ? l.slice(0, c) : l).trim(); };
  const HEAD = new RegExp('^struktura\\s+(' + ID + ')\\s*(\\{)?\\s*;?$', 'iu');
  PSTN = lines.map(l => (clean(l).match(HEAD) || [])[1]).filter(Boolean);
  pTypesRe();
  if (!PSTN.length) return { src, defs: [] };
  const defs = [];
  for (let i = 0; i < lines.length; i++) {
    const h = clean(lines[i]).match(HEAD); if (!h) continue;
    let j = i, open = !!h[2]; const a = i;
    if (!open) { j = i + 1; while (j < lines.length && !clean(lines[j])) j++; if (j >= lines.length || !/^\{/.test(clean(lines[j]))) continue; }
    const fields = [];
    let k = j, body = clean(lines[j]).replace(open ? /^.*?\{/ : /^\{/, '');
    for (;;) {
      const end = body.indexOf('}');
      for (const st of (end >= 0 ? body.slice(0, end) : body).split(';').map(x => x.trim()).filter(Boolean)) {
        const m = st.match(PTYPE_RE); if (!m) continue;
        const ty = ptype(m[1]) || 'int';
        for (const part of pSplit(m[2])) {
          const d = part.match(new RegExp('^(' + ID + ')\\s*((?:\\[[^\\]]*\\]\\s*)*)$', 'u')); if (!d) continue;
          const dims = [...d[2].matchAll(/\[([^\]]*)\]/g)].map(x => +x[1] || 0);
          const el = ty === 'char' && dims.length && charEl(src, d[1], dims.length); // polje znakova koje se puni znak po znak
          if (ty === 'char' && dims.length && !el) fields.push({ n: d[1], t: 'arr:'.repeat(dims.length - 1) + 'string', size: dims.length > 1 ? dims.slice(0, -1) : [dims[0]] });
          else fields.push({ n: d[1], t: 'arr:'.repeat(dims.length) + ty, size: dims.length ? dims : null });
        }
      }
      if (end >= 0 || ++k >= lines.length) break;
      body = clean(lines[k]);
    }
    defs.push({ name: h[1], fields });
    for (let x = a; x <= Math.min(k, lines.length - 1); x++) lines[x] = '';
    i = k;
  }
  return { src: lines.join('\n'), defs };
}
// početna vrijednost strukture u vitičastim zagradama: {"Ana", {3, 4, 5}, {1.5, 2}} → __new("Ucenik", "Ana", [3, 4, 5], __new("Tocka", 1.5, 2))
function pStBrace(init, name, defs) {
  const d = defs.find(x => x.name === name), it = /^\{[\s\S]*\}$/.test(init.trim()) ? pSplit(init.trim().slice(1, -1)) : null;
  if (!d || !it) return null;
  const val = (v, t) => {
    v = v.trim();
    const sm = t.match(/^st:(.+)$/);
    if (sm && v.startsWith('{')) return pStBrace(v, sm[1], defs) || pExpr(v);
    if (/^arr:/.test(t) && v.startsWith('{')) return '[' + pSplit(v.slice(1, -1)).map(x => val(x, t.slice(4))).join(', ') + ']';
    return pExpr(v);
  };
  return '__new(' + JSON.stringify(name) + it.map((v, i) => ', ' + val(v, d.fields[i] ? d.fields[i].t : 'int')).join('') + ')';
}
// prijevod: strukture iz pseudokoda (Map ime → { fields })
function pseudoStructs(src) { return new Map(pStructPre(src).defs.map(d => [d.name, { fields: d.fields }])); }
function pParams(list) {
  return pSplitT(list).map(p => p.trim()).filter(Boolean).map(p => {
    const m = p.match(new RegExp('^(?:(' + PTYW + ')\\s*)?(\\*\\s*)?(' + ID + ')\\s*((?:\\[[^\\[\\]]*\\]\\s*)+)?$', 'iu'));
    if (!m) return { name: p, type: null, arr: false };
    const bt = m[1] ? ptype(m[1]) : null;
    return { name: m[3], type: bt && m[2] ? 'ptr:' + bt : bt, arr: !!m[4], k: m[4] ? m[4].split('[').length - 1 : 0 };
  });
}
// funkcije u pseudokodu: { ime: { ret: 'int' | 'void' | ..., params: [{ name, type }] } }
function pseudoFns(src) {
  src = psInts(src);
  src = pStructPre(src).src;
  const fns = {}; let cur = null, depth = 0, open = false;
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    let line = raw.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, '""');
    const cc = pComment(line); if (cc >= 0) line = line.slice(0, cc);
    const t = line.trim().replace(/;\s*$/, '').replace(/\s*\{$/, '');
    const fh = t.match(PFUNC_RE);
    if (fh) { cur = fns[fh[2]] = { ret: fh[1] ? ptype(fh[1]) : null, params: pParams(fh[3]) }; open = false; depth = 0; }
    else if (cur) { const rm = t.match(PRET_RE); if (rm && rm[1] && !cur.ret) cur.ret = ptype(rm[1]); else if (rm && rm[2] && !cur.ret) cur.ret = ''; }
    if (cur) for (const c of line) { if (c === '{') { depth++; open = true; } else if (c === '}') depth--; }
    if (cur && open && depth <= 0) { if (cur.ret === null) cur.ret = 'void'; cur = null; }
  }
  for (const k in fns) if (!fns[k].ret) fns[k].ret = fns[k].ret === '' ? null : 'void';
  return fns;
}
// tipovi deklariranih varijabli: { ime: 'int' | 'arr:int' | ... }
function pseudoTypes(src) {
  src = psInts(src);
  src = psFNorm(src);
  src = pStructPre(src).src;
  const t = {};
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    let line = raw.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, '""');
    const cc = pComment(line); if (cc >= 0) line = line.slice(0, cc);
    line = line.trim().replace(/;\s*$/, '').replace(/\s*\{$/, '');
    const fh = line.match(PFUNC_RE);
    if (fh) { for (const p of pParams(fh[3])) if (p.type) t[p.name] = p.arr ? (p.type === 'char' ? 'string' : 'arr:' + p.type) : p.type; continue; }
    const m = line.match(PTYPE_RE);
    if (!m) { const o = line.match(new RegExp('^(' + ID + ')\\s*(?:=|:=|←)\\s*otvori\\s*\\(', 'iu')); if (o && !t[o[1]]) t[o[1]] = 'file'; continue; }
    const ty = ptype(m[1]);
    for (const part of pSplit(m[2])) {
      const n = part.match(new RegExp('^(\\*\\s*)?(' + ID + ')\\s*((?:\\[[^\\]]*\\]\\s*)*)', 'u'));
      const k = n ? (n[3].match(/\[/g) || []).length : 0;
      if (n) t[n[2]] = n[1] ? 'ptr:' + ty : k ? (ty === 'char' ? (k === 1 ? 'string' : 'arr:'.repeat(k) + 'char') : 'arr:'.repeat(k) + ty) : ty;
    }
  }
  return t;
}
// veličinaod(cijeli) → veličinaod("cijeli", 4); veličinaod(x) → veličinaod(x, veličina deklariranog tipa)
// mali, veliki i pozitivni cijeli: izvodi se kao cijeli, a veličina u bajtovima ostaje ona deklariranog tipa
function psInts(src, sz) {
  const Z = self.ZTip; if (!Z) return src;
  if (sz && /veli[čc]inaod/.test(src)) {
    const D = Z.has(src) ? Z.decls(src, 'pseudo') : [], N = new Map(D.filter(d => d.k !== 'i').map(d => [d.n, Z.SIZE[d.k]]));
    for (const m of Z.mask(src, 'pseudo').matchAll(new RegExp('(?<![\\p{L}\\p{N}_])realni\\s+([^\\n;()]*)', 'gu'))) for (const p of m[1].replace(/\{[^}]*\}?/g, '').split(',')) { const n = /^\s*([\p{L}_][\p{L}\p{N}_]*)/u.exec(p); if (n && !N.has(n[1])) N.set(n[1], 4); }
    src = src.replace(new RegExp(NB + '(veličinaod|velicinaod)\\s*\\(\\s*((?:(?:pozitivni|mali|veliki)\\s+)*' + ID + ')\\s*\\)', 'gu'), (m, f, x) => { x = x.replace(/\s+/g, ' '); return Z.PT[x] ? 'veličinaod("' + x + '", ' + Z.SIZE[Z.PT[x]] + ')' : N.has(x) ? 'veličinaod(' + x + ', ' + N.get(x) + ')' : m; });
  }
  return Z.strip(src);
}
const PSZ = { int: 4, double: 8, char: 1, bool: 1 }, PSZT = { cijeli: 4, decimalni: 8, realni: 4, znak: 1, 'logički': 1, logicki: 1, znakovi: 32 };
function pSizeof(src, types) {
  return src.replace(new RegExp(NB + '(veličinaod|velicinaod)\\s*\\(\\s*(' + ID + ')\\s*\\)', 'gu'), (m, f, x) => {
    if (x in PSZT) return 'veličinaod("' + x + '", ' + PSZT[x] + ')';
    const t = (types[x] || '').replace(/^(arr:)+/, '');
    return t in PSZ ? 'veličinaod(' + x + ', ' + PSZ[t] + ')' : 'veličinaod(' + x + ')';
  });
}
// C++: a > b ? cout << x : cout << y;   i   a > b ? x = 1 : x = 2;   →   if (a > b) …; else …; (u istom retku)
function cTern(code) {
  if (!/\?[^;{}]*:/.test(code)) return code;
  const m = code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|^[ \t]*#[^\n]*/gm, x => x.replace(/[^\n]/g, ' ')), E = [];
  let st = 0, d = 0, q = -1, c = -1, n = 0;
  for (let i = 0; i < m.length; i++) {
    const h = m[i];
    if (h === '(' || h === '[') d++; else if (h === ')' || h === ']') d--;
    else if (h === '?' && !d) { if (q < 0) q = i; else if (c < 0) n++; }
    else if (h === ':' && !d) { if (m[i + 1] === ':' || m[i - 1] === ':') continue; if (q < 0) st = i + 1; else if (c < 0) { if (n) n--; else c = i; } }
    else if ((h === ';' || h === '{' || h === '}') && !d) {
      if (h === ';' && c >= 0) {
        const T = m.slice(st, q), A = m.slice(q + 1, c), B = m.slice(c + 1, i), eq = /(?<![=!<>])=(?!=)/, side = x => /^\s*(?:std\s*::\s*)?cout\s*<</.test(x) || eq.test(x.replace(/\([^()]*\)|\[[^\[\]]*\]/g, ''));
        let k = 0; for (;;) { const h = /^\s*(?:(?:else|do)\b|(?:if|while|for|switch)\s*(?=\()|(?=\S))/.exec(T.slice(k)); if (!h) break; k += h[0].length; if (!/\w/.test(h[0])) break; if (T[k] === '(') { let z = 0; do { if (T[k] === '(') z++; else if (T[k] === ')') z--; k++; } while (z && k < T.length); } }
        if ((side(A) || side(B)) && !eq.test(T.slice(k)) && !/\b(?:return|cout|cin)\b/.test(T)) E.push([c, c + 1, '; else '], [q, q + 1, ') '], [st + k, st + k, 'if (']);
      }
      st = i + 1; q = c = -1; n = 0;
    }
  }
  if (!E.length) return code;
  for (const [a, b, t] of E.sort((x, y) => y[0] - x[0])) code = code.slice(0, a) + t + code.slice(b);
  return cTern(code);
}
// uvjet ispred ? : znak = je usporedba (m = a = 5 ? 1 : 2), osim prvoga kojim se pridružuje
function pTernEq(t) {
  const E = []; const out = /^(?:izlaz|ispis|vrati)(?![\p{L}\p{N}_])/iu.test(t);
  for (let q = t.indexOf('?'); q >= 0; q = t.indexOf('?', q + 1)) {
    let d = 0, i = q - 1; for (; i >= 0; i--) { const c = t[i]; if (')]}'.includes(c)) d++; else if ('([{'.includes(c)) { if (!d) break; d--; } else if (!d && (c === ',' || c === '?' || c === ':' && t[i + 1] !== '=')) break; }
    let dd = 0; for (let k = 0; k <= i; k++) if ('([{'.includes(t[k])) dd++; else if (')]}'.includes(t[k])) dd--;
    let skip = !out && !dd && (i < 0 || t[i] === ',');
    for (const m of t.slice(i + 1, q).matchAll(/(?<![=!<>+\-*/%:])=(?!=)|[-+*/%:]=|←/g)) { if (skip) { skip = false; continue; } if (m[0] === '=') E.push(i + 1 + m.index); }
  }
  for (const i of [...new Set(E)].sort((a, b) => b - a)) t = t.slice(0, i) + '==' + t.slice(i + 1);
  return t;
}
// znak u računanju kao u C++-u: c - '0', z + c - 48, znak d = c + 1 → kod_znaka(c) - 48, znak(kod_znaka(c) + 1);
// znakovi (tekst) se i dalje spajaju: "a" + c
// md: 'run' izvođenje, 'tr' prijevod s kod_znaka, 'src' prijevod u jezike u kojima znak - '0' već računa (mijenja se samo znak + znak)
function psChars(src, md) {
  const unk = md === 'run', nat = md === 'src';
  if (!/'(?:[^'\\]|\\.)'|(?<![\p{L}\p{N}_])(?:znak|znakovi)(?![\p{L}\p{N}_])/u.test(src)) return src;
  const G = Object.create(null), FR = Object.create(null); let V = G, ret = null, dp = 0, main = false, FO = null; try { FO = psFiles(src); } catch { FO = null; } if (FO) return src;
  const clean = l => { const q = l.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, m => m[0] + '\u0001'.repeat(Math.max(0, m.length - 2)) + (m.length > 1 ? m[0] : '')), c = pComment(q.replace(/["'][^"']*["']?/g, m => '\u0001'.repeat(m.length))); return c >= 0 ? q.slice(0, c) : q; };
  const N = src.split('\n'), tyV = n => V[n] || G[n] || '?', elT = t => (t === 'string' ? 'char' : t.startsWith('arr:') ? t.slice(4) : '?');
  const FH = l => { const h = l.trim().replace(/;\s*$/, '').replace(/\s*\{$/, '').match(PFUNC_RE); return h; };
  for (const l of N) { const h = FH(clean(l)); if (h) FR[h[2]] = h[1] ? ptype(h[1]) : '?'; }
  const KW = /^(?:izlaz|ispis|vrati|je|onda|do|činiti|ciniti|čini|cini|korakom|u|ako|dok|za|svaki|I|ili|ILI|ne|NE|inače|inace|obriši|obrisi|novi)$/u;
  // članovi izraza: niz oznaka; zagrade su jedan član s već obrađenim sadržajem
  const lex = s => { const T = []; let i = 0; while (i < s.length) { let m; const r = s.slice(i);
    if ((m = /^\s+/.exec(r))) { T.push({ k: 'ws', s: m[0] }); }
    else if ((m = /^"(?:[^"\\]|\\.)*"?|^'(?:[^'\\]|\\.)*'?/.exec(r))) T.push({ k: 'str', s: m[0], t: /^'(?:[^'\\]|\\.)'$/.test(m[0]) ? 'char' : /^"(?:[^"\\]|\\.)"$/.test(m[0]) ? 'one' : 'string' });
    else if ((m = /^\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/.exec(r)) || (m = /^0[xX][\da-fA-F]+/.exec(r))) T.push({ k: 'num', s: m[0], t: 'num' });
    else if ((m = new RegExp('^' + ID, 'u').exec(r))) T.push(KW.test(m[0]) ? { k: 'cut', s: m[0] } : /^(?:div|mod)$/i.test(m[0]) ? { k: 'mul', s: m[0] } : { k: 'id', s: m[0], t: /^(?:istina|laž|laz)$/.test(m[0]) ? '?' : tyV(m[0]) });
    else if ('([{'.includes(r[0])) { let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '"' || s[j] === "'") { const q = /^"(?:[^"\\]|\\.)*"?|^'(?:[^'\\]|\\.)*'?/.exec(s.slice(j)); j += q[0].length - 1; continue; } if ('([{'.includes(s[j])) d++; else if (')]}'.includes(s[j]) && !--d) break; } const x = E(s.slice(i + 1, j)); m = [s.slice(i, j + 1)]; T.push({ k: r[0], s: r[0] + x.s + (s[j] || ''), t: x.t }); }
    else if ((m = /^(?:\+\+|--|\+=|-=|\*=|\/=|%=|->|:=|←|<=|>=|==|!=|<>|&&|\|\||\/\/)/.exec(r)) || (m = [r[0]])) T.push({ k: /^[+-]$/.test(m[0]) ? 'add' : /^(?:\*|\/|\/\/|%)$/.test(m[0]) ? 'mul' : /^(?:<=|>=|==|!=|<>|<|>|≤|≥|≠|=)$/.test(m[0]) ? 'cmp' : m[0] === '.' || m[0] === '->' ? 'dot' : /^(?:\+\+|--)$/.test(m[0]) ? 'inc' : 'cut', s: m[0] });
    i += m[0].length; } return T; };
  const text = A => A.map(x => x.s).join(''), wrap = A => { const s = text(A); if (nat) return s; const b = /^\s*/.exec(s)[0], z = /\s*$/.exec(s.slice(b.length))[0]; return b + 'kod_znaka(' + s.slice(b.length, s.length - z.length).replace(/^\(([\s\S]*)\)$/, (q, x) => (A.filter(y => y.k !== 'ws').length === 1 ? x : q)) + ')' + z; };
  // tip jednog činioca
  const fac = A => { const B = A.filter(x => x.k !== 'ws'); if (!B.length) return '?'; let i = 0, t; while (B[i] && (B[i].k === 'add' || B[i].s === '!' || B[i].s === '&')) i++; if (i) return B[0].k === 'add' && B[1] && B[1].k === 'num' ? 'num' : '?'; const h = B[0]; if (h.k === 'str' || h.k === 'num') t = h.t; else if (h.k === '(') t = h.t; else if (h.k === 'id') t = h.t; else return '?';
    for (i = 1; i < B.length; i++) { const x = B[i]; if (x.k === '(' && i === 1 && h.k === 'id') t = /^(?:cijeli|decimalni|realni|kod_znaka|duljina|apsolutno|korijen|potencija|zaokruži|slučajni|min|max)$/.test(h.s) ? (/^(?:min|max|apsolutno)$/.test(h.s) ? '?' : 'num') : h.s === 'znak' ? 'char' : h.s === 'znakovi' ? 'string' : FR[h.s] || '?'; else if (x.k === '[') t = elT(t); else return '?'; } return t === 'int' || t === 'double' || t === 'float' ? 'num' : t; };
  const split = (A, k) => { const R = [[]]; let pv = null; for (const x of A) { if (x.k === k && (k !== 'add' || pv && pv.k !== 'mul' && pv.k !== 'add')) { R.push(x, []); } else R[R.length - 1].push(x); if (x.k !== 'ws') pv = x; } return R; };
  const term = A => { const R = split(A, 'mul'); if (R.length === 1) return { s: text(A), t: fac(A), A }; const T = R.map((x, i) => (i % 2 ? null : fac(x))); const num = T.includes('num') || T.filter(x => x === 'char').length > 1; return { s: R.map((x, i) => (i % 2 ? x.s : num && T[i] === 'char' ? wrap(x) : text(x))).join(''), t: T.includes('string') ? 'string' : 'num', A }; };
  const chain = A => { const R = split(A, 'add'); if (R.length === 1) return { ...term(A), A }; const P = R.map((x, i) => (i % 2 ? null : term(x))), Q = P.filter(Boolean), minus = R.some((x, i) => i % 2 && x.s === '-'), one = Q.some((q, i) => q.t === 'one' && (i && R[2 * i - 1].s === '-' || R[2 * i + 1] && R[2 * i + 1].s === '-')); if (minus && one) for (const q of Q) if (q.t === 'one') { q.t = 'char'; const x = q.A.find(y => y.k === 'str'); if (x.s !== '"\'"') x.s = "'" + x.s.slice(1, -1) + "'"; q.s = text(q.A); }
    // dva znaka ili teksta u navodnicima na početku: u drugim se jezicima inače ne bi spojili
    if (!unk && Q.some(q => q.t === 'string' || q.t === 'one')) { const zn = i => { P[i].s = P[i].s.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1znakovi($2)$3'); }, L = i => /^\s*"(?:[^"\\]|\\.)*"\s*$/.test(P[i].s); if (Q.some(q => q.t === 'string')) R.forEach((x, i) => { if (!(i % 2) && i && P[i].t === 'num' && R[i - 1].s === '+') zn(i); }); if (Q[0].t === 'char') zn(0); else if (L(0)) { if (Q[1].t === 'char') zn(2); else while (R.length > 2 && L(0) && L(2)) { P[0].s = P[0].s.replace(/"\s*$/, () => '') + P[2].s.replace(/^\s*"/, () => ''); P[0].A = [{ k: 'str', s: P[0].s, t: 'string' }]; R.splice(1, 2); P.splice(1, 2); } } }
    if (Q.some(q => q.t === 'string' || q.t === 'one')) return { s: R.map((x, i) => (i % 2 ? x.s : P[i].s)).join(''), t: 'string' }; if (!Q.some(q => q.t === 'char')) return { s: R.map((x, i) => (i % 2 ? x.s : P[i].s)).join(''), t: Q.every(q => q.t === 'num') || minus ? 'num' : '?' };
    if (!minus && !Q.some(q => q.t === 'num')) return !unk && Q.every(q => q.t === 'char') ? { s: R.map((x, i) => (i % 2 ? x.s : i ? P[i].s : P[i].s.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1znakovi($2)$3'))).join(''), t: 'string' } : { s: R.map((x, i) => (i % 2 ? x.s : P[i].s)).join(''), t: '?' };
    return { s: R.map((x, i) => (i % 2 ? x.s : P[i].t === 'char' || unk && P[i].t === '?' && !/^\s*[-+!]/.test(P[i].s) ? wrap(P[i].A) : P[i].s)).join(''), t: 'num' }; };
  const cmp = A => { const R = split(A, 'cmp'); if (R.length === 1) return chain(A); const P = R.map((x, i) => (i % 2 ? null : chain(x))), num = P.some(p => p && p.t === 'num') && P.some(p => p && p.t === 'char'); return { s: R.map((x, i) => (i % 2 ? x.s : num && P[i].t === 'char' ? wrap(x) : P[i].s)).join(''), t: '?' }; };
  const E = s => { const R = split(lex(s), 'cut'); if (R.length === 1) return cmp(R[0]); return { s: R.map((x, i) => (i % 2 ? x.s : cmp(x).s)).join(''), t: '?' }; };
  const rhs = (e, ty) => { const x = E(e), w = f => /^\s*/.exec(x.s)[0] + f + '(' + x.s.trim() + ')'; return nat ? x.s : ty === 'char' && x.t === 'num' ? w('znak') : /^(?:int|double|float)$/.test(ty) && x.t === 'char' ? w('kod_znaka') : x.s; };
  const LV = '(' + ID + '(?:\\s*\\[[^\\n=]*?\\])*)', lt = l => { let t = tyV(new RegExp('^' + ID, 'u').exec(l)[0]); for (const x of lex(l)) if (x.k === '[') t = elT(t); return t; };
  const decl = (m2, ty, set) => pSplit(m2).map(p => { const d = new RegExp('^(\\s*)(' + ID + ')((?:\\s*\\[[^\\]]*\\])*)(\\s*(?:=|:=|←)\\s*)?([\\s\\S]*)$', 'u').exec(p); if (!d) return p; const k = (d[3].match(/\[/g) || []).length; let t = ty; for (let i = 0; i < k; i++) t = t === 'char' && i === 0 ? 'string' : 'arr:' + t; set[d[2]] = t; return d[4] ? d[1] + d[2] + (k ? d[3].replace(/\[([^\]]*)\]/g, (q, x) => '[' + E(x).s + ']') : '') + d[4] + (k || /^\s*\{/.test(d[5]) ? d[5] : rhs(d[5], t)) : p; }).join(', ');
  const vecT = w => { const v = /^vektor\s*<\s*([\s\S]+)\s*>$/u.exec(w.trim()); if (v) return 'arr:' + vecT(v[1]); try { return ptype(w.trim()) || '?'; } catch { return '?'; } };
  return N.map(raw => {
    const cl = clean(raw), body = raw.slice(0, cl.length), com = raw.slice(cl.length), m0 = /^(\s*(?:\}\s*)?)([\s\S]*?)(\s*;?\s*\{?\s*)$/.exec(body), t = m0[2]; let m, r = t; const h = FH(cl);
    if (h) { V = Object.create(null); ret = FR[h[2]]; for (const p of pParams(h[3])) if (p.type) V[p.name] = p.arr ? (p.type === 'char' ? 'string' : 'arr:' + p.type) : p.type; return raw; }
    if (/^po[čc]etak$/iu.test(t)) { V = Object.create(null); ret = null; main = true; return raw; }
    if (!t || /^(?:kraj|struktura|klasa|union|unija)(?![\p{L}\p{N}_])/iu.test(t)) return raw;
    if ((m = new RegExp('^(vektor\\s*<[^=;()]*>)\\s*([\\s\\S]+)$', 'u').exec(t))) { const ty = vecT(m[1]); for (const p of pSplit(m[2])) { const d = new RegExp('^\\s*(' + ID + ')', 'u').exec(p); if (d) V[d[1]] = ty; } return raw; }
    const PT = t.match(PTYPE_RE);
    if (PT && !/^(?:=|:=|←|\.|\[|->|\(|\*)/.test(PT[2])) { const ty = ptype(PT[1]); if (/^(?:tup<|st:|file)/.test(ty)) return raw; const at = t.length - PT[2].length; if (t.endsWith(PT[2])) r = t.slice(0, at) + decl(PT[2], ty, V); }
    else if ((m = new RegExp('^za\\s+svaki\\s+(' + ID + ')\\s+u\\s+([\\s\\S]+?)\\s+' + CINITI + '$', 'iu').exec(t))) { V[m[1]] = elT(E(m[2]).t); }
    else if ((m = new RegExp('^za\\s+(' + ID + ')\\s*(?:=|:=|←)\\s*([\\s\\S]+?)\\s+do\\s', 'iu').exec(t))) { const q = E(m[2]).t; V[m[1]] = q === 'char' ? 'char' : 'int'; if (q !== 'char') r = E(t).s; }
    else if ((m = /^(vrati\s+)([\s\S]+)$/iu.exec(t))) r = m[1] + rhs(m[2], ret || '?');
    else if ((m = new RegExp('^' + LV + '(\\s*)(\\+\\+|--|\\+=|-=|(?<![=!<>])=(?!=)|:=|←)(\\s*)([\\s\\S]*)$', 'u').exec(t))) { const L = m[1], ty = lt(L), l2 = E(L).s; if (nat && /^(?:\+\+|--|[-+]=)$/.test(m[3])) r = t; else if (/^(?:\+\+|--)$/.test(m[3])) r = ty === 'char' && !m[5] ? l2 + ' = znak(kod_znaka(' + l2 + ') ' + m[3][0] + ' 1)' : t; else if (/^[-+]=$/.test(m[3])) { const x = E(m[5]); r = ty === 'char' ? l2 + ' = znak(kod_znaka(' + l2 + ') ' + m[3][0] + ' ' + (x.t === 'char' ? 'kod_znaka(' + x.s + ')' : /^[\p{L}\p{N}_.]+$|^kod_znaka\([^()]*\)$/u.test(x.s) || m[3] === '+=' ? x.s : '(' + x.s + ')') + ')' : l2 + m[2] + m[3] + m[4] + (/^(?:int|double|float)$/.test(ty) && x.t === 'char' ? 'kod_znaka(' + x.s + ')' : x.s); } else { r = l2 + m[2] + m[3] + m[4] + rhs(m[5], ty); if (ty === '?' && /^[\p{L}\p{N}_]+$/u.test(L)) { const q = E(m[5]).t; if (q === 'num' || q === 'char' || q === 'string') V[L] = q === 'num' ? (/^\s*-?\d+\s*$/.test(m[5]) ? 'int' : '?') : q; } } }
    else r = E(t).s;
    return r === t ? raw : m0[1] + r + m0[3] + com;
  }).join('\n');
}
self.psChars = psChars;
function pseudo2js(src) {
  if (!self.__zbTrP) src = psChars(src, 'run');
  src = psInts(src, true);
  src = psFNorm(src);
  const types = pseudoTypes(src), PSD = pStructPre(src), defs = PSD.defs, FO = psFiles(src), isF = v => FO && types[v] === 'file';
  src = pSizeof(PSD.src, types);
  const assigned = new Set(), arrays = new Set();
  const isSt = n => /^(arr:)*st:/.test(types[n] || '');
  const PATH = new RegExp('^' + ID + '(?:\\s*\\[[^\\[\\]]*\\]|\\s*\\.\\s*' + ID + ')*$', 'u');
  let loc = {}; // tip varijable deklarirane u ovoj funkciji (istoimena varijabla druge funkcije može imati drugi tip)
  const hint = v => { const n = (v.match(new RegExp('^' + ID, 'u')) || [''])[0], ty = n in loc && !/^\s*\[/.test(v.slice(n.length)) ? loc[n] : types[n] || ''; const b = ty.replace(/^(arr|ptr|ref):/, ''); return b === 'int' ? "'i'" : b === 'double' ? "'f'" : b === 'string' || b === 'char' ? "'s'" : b === 'bool' ? "'b'" : ''; };
  const hintF = v => (/^(?:arr:)*char$/.test(types[(v.match(new RegExp('^' + ID, 'u')) || [''])[0]] || '') ? "'c'" : hint(v));
  // varijable funkcije su lokalne: let ide odmah iza { funkcije
  const fns = []; let fn = null, depth = 0;
  // globalne varijable: deklaracije s tipom izvan funkcija, prije početka glavnog programa
  const GL = new Set(); let inMain = false;
  const A = () => (fn ? fn.vars : assigned), R = () => (fn ? fn.arrs : arrays);
  const note = v => { const m = v.match(new RegExp('^(' + ID + ')\\s*(\\[)?', 'u')); if (m) (m[2] ? R() : A()).add(m[1]); };
  const parts = src.replace(/\r/g, '').split('\n').map((raw, li) => {
    const strs = [];
    let line = raw.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, m => { strs.push(m); return '\u0001' + (strs.length - 1) + '\u0001'; });
    let comment = '';
    const ci = pComment(line);
    if (ci >= 0) { comment = line.slice(ci); line = line.slice(0, ci); }
    const ind = line.match(/^\s*/)[0];
    let t = line.trim(), pre = '', post = '', m;
    if ((m = t.match(/^\}\s*/)) && t.length > m[0].length) { pre = '} '; t = t.slice(m[0].length); }
    if (t.length > 1 && t.endsWith('{')) { post = ' {'; t = t.slice(0, -1).trim(); }
    t = t.replace(/;\s*$/, '').trim();
    if (FO) t = pFileCalls(t, FO);
    if (t.includes('?')) t = pTernEq(t);
    // redak(): cijeli redak iz polja Ulaz
    if (/redak\s*\(\s*\)/.test(t) && !pOwn(pNoStr(src)).has('redak')) t = t.replace(/(?<![\p{L}\p{N}_.])redak\s*\(\s*\)/gu, '__in("l")');
    let r, fio;
    { const h = t.match(PFUNC_RE), d = h ? null : t.match(PTYPE_RE); if (h) { loc = {}; for (const p of pParams(h[3])) if (p.type && !p.arr && /^(?:int|double|string|char|bool)$/.test(p.type)) loc[p.name] = p.type; } else if (/^po[čc]etak$/iu.test(t)) loc = {}; else if (d && /^(?:int|double|string|char|bool)$/.test(ptype(d[1]))) for (const q of pSplit(d[2])) { const x = new RegExp('^\\s*(' + ID + ')\\s*(?:=|:=|←|$)', 'u').exec(q); if (x) loc[x[1]] = ptype(d[1]); } }
    const fh = t.match(PFUNC_RE), rm = (fn || /^vrati$/iu.test(t)) && t.match(PRET_RE);
    if (fh) {
      const ps = pParams(fh[3]);
      fn = { decl: new Set(), vars: new Set(), arrs: new Set(), params: new Set(ps.map(p => p.name)), open: -1, depth, ret: fh[1] ? ptype(fh[1]) : null, tup: ps.filter(p => p.type && p.type.startsWith('tup<') && !p.arr).map(p => p.name), st: ps.filter(p => p.type && p.type.startsWith('st:') && !p.arr).map(p => p.name) };
      fns.push(fn);
      r = 'function ' + fh[2] + '(' + ps.map(p => p.name).join(', ') + ')';
    }
    else if (rm) {
      const e = (rm[2] || '').trim();
      // funkcija cijeli …: vraćena vrijednost je cijeli broj (stari zapis: vrati cijeli izraz)
      r = !e ? 'return;' : 'return ' + ((rm[1] ? ptype(rm[1]) : fn.ret) === 'int' ? '__ci(' + pExpr(e) + ')' : pExpr(e)) + ';';
    }
    else if (/^(početak|pocetak|kraj)$/iu.test(t)) { r = ''; if (!fn) inMain = true; }
    // ulaz d, x, y;  ispis d, x;  izlaz d, x;  gdje je d datoteka
    else if (FO && (m = t.match(/^(ulaz|izlaz|ispis)\s+(.+)$/iu)) && isF((fio = pSplit(m[2]))[0])) {
      const k = m[1].toLowerCase(), d = fio.shift();
      r = k === 'ulaz' ? fio.map((v, i) => { note(v); return pExpr(v) + ' = __f_ul(' + d + ', ' + (hintF(v) || "''") + (fio[i + 1] && hintF(fio[i + 1]) === "'c'" ? ', 1' : '') + ');'; }).join(' ') : '__f_' + k + '(' + [d, ...fio.map(x => pExpr(x))].join(', ') + ');';
    }
    else if ((m = t.match(/^ulaz(?:\s+(.+))?$/iu))) r = (m[1] || '').split(',').map(v => v.trim()).filter(Boolean).map(v => { const d = v.match(/^\*\s*(.+)$/u), t = d ? d[1].trim() : v; note(t); return d ? '__store(' + pExpr(t) + ', __in(' + hint(t) + '));' : pExpr(v) + ' = __in(' + hint(v) + ');'; }).join(' ');
    else if ((m = t.match(PTYPE_RE)) && !/^(?:=|:=|←|\.|\[|->)/.test(m[2])) {
      const ty = ptype(m[1]);
      for (const part of pSplit(m[2])) { const d = part.match(new RegExp('^\\*?\\s*(' + ID + ')', 'u')); if (d) { if (fn) fn.decl.add(d[1]); else if (!inMain) GL.add(d[1]); } }
      r = pSplit(m[2]).map(part => {
        // struktura: Ucenik u; Ucenik u = {…}; Ucenik r[3]; Ucenik r[] = {{…}, {…}};
        const sd = ty.startsWith('st:') && part.match(new RegExp('^(' + ID + ')\\s*((?:\\[[^\\]]*\\]\\s*)*)(?:(?:=|:=|←)\\s*(.+))?$', 'u'));
        if (sd) {
          const X = JSON.stringify(ty.slice(3)), name = sd[1], lit = sd[3] && sd[3].trim(), back = x => x;
          if (sd[2]) {
            R().add(name);
            const dims = [...sd[2].matchAll(/\[([^\]]*)\]/g)].map(x => x[1].trim());
            if (lit === undefined) return name + ' = __arr(__new(' + X + '), ' + dims.map(x => (x ? pExpr(x) : '0')).join(', ') + ');';
            if (dims.length === 1 && lit.startsWith('{')) {
              const it = pSplit(lit.slice(1, -1)), N = /^\d+$/.test(dims[0]) ? +dims[0] : it.length;
              return name + ' = [' + [...it.map(v => back(pStBrace(v, ty.slice(3), defs) || pExpr(v))), ...Array(Math.max(0, N - it.length)).fill('__new(' + X + ')')].join(', ') + '];';
            }
            return name + ' = __arr(__new(' + X + '), ' + dims.map(x => (x ? pExpr(x) : '0')).join(', ') + ');';
          }
          A().add(name);
          if (lit === undefined) return name + ' = __new(' + X + ');';
          const b = lit.startsWith('{') && pStBrace(lit, ty.slice(3), defs);
          if (b) return name + ' = ' + back(b) + ';';
          return name + ' = ' + (PATH.test(sd[3].trim()) ? '__copy(' + pExpr(sd[3]) + ')' : pExpr(sd[3])) + ';';
        }
        const pm = part.match(new RegExp('^\\*\\s*(' + ID + ')\\s*(?:(?:=|:=|←)\\s*(.+))?$', 'u'));
        // pokazivač: cijeli *p; ili cijeli *p = &a;
        if (pm) { A().add(pm[1]); return pm[1] + ' = ' + (pm[2] !== undefined ? pExpr(pm[2]) : "__dekl('p')") + ';'; }
        const d = part.match(new RegExp('^(' + ID + ')\\s*((?:\\[[^\\]]*\\]\\s*)*)(?:(?:=|:=|←)\\s*(.+))?$', 'u'));
        if (!d) return pExpr(part) + ';';
        const name = d[1];
        if (d[2]) {
          // polje: cijeli a[10]; cijeli m[3][4]; cijeli v[5] = {1, 2, 3};
          R().add(name);
          const dims = [...d[2].matchAll(/\[([^\]]*)\]/g)].map(x => x[1].trim());
          const mk = ty.startsWith('tup<') ? '__arr(' + ptupDef(ty) + ', ' + dims.map(x => (x ? pExpr(x) : '0')).join(', ') + ')' : (ty === 'int' || ty === 'double' ? "__arrd('" + (ty === 'int' ? 'i' : 'f') + "', " : '__arr(' + (ty === 'bool' ? 'false' : '""') + ', ') + dims.map(x => (x ? pExpr(x) : '0')).join(', ') + ')';
          if (d[3] === undefined) return name + ' = ' + mk + ';';
          // polje parova: članovi koji nisu zadani dobivaju nulu i prazan tekst
          if (ty.startsWith('tup<') && dims.length === 1 && /^\d+$/.test(dims[0]) && /^\{[\s\S]*\}$/.test(d[3].trim())) { const it = pSplit(d[3].trim().slice(1, -1)).map(x => x.trim()).filter(Boolean); if (it.length <= +dims[0]) return name + ' = [' + [...it.map(x => pExpr(x)), ...Array(+dims[0] - it.length).fill(ptupDef(ty))].join(', ') + '];'; }
          // poznata veličina: početne vrijednosti nadopunjene nulama (prevoditelj vidi običan popis)
          const lit = d[3].trim();
          if (/^\{\s*0(?:[.,]0*)?\s*\}$/.test(lit) && dims.every(Boolean) && dims.some(x => !/^\d+$/.test(x))) return name + ' = __arr(' + (ty === 'double' ? '0.0' : ty === 'bool' ? 'false' : '0') + ', ' + dims.map(x => pExpr(x)).join(', ') + ');';
          if (/^\{[^{}"']*\}$/.test(lit) && dims.length === 1 && /^\d+$/.test(dims[0]) && ty !== 'char') {
            const it = pSplit(lit.slice(1, -1)).map(x => x.trim()).filter(Boolean), N = +dims[0];
            if (it.length <= N) return name + ' = [' + [...it.map(x => (ty === 'int' ? pExpr(x) : pExpr(x))), ...Array(N - it.length).fill(ty === 'bool' ? 'false' : ty === 'string' ? '""' : '0')].join(', ') + '];';
          }
          if (/^\{[^{}"']*\}$/.test(lit) && dims.length === 1 && !dims[0]) return name + ' = [' + pSplit(lit.slice(1, -1)).map(x => pExpr(x.trim())).join(', ') + '];';
          const init = pExpr(d[3].replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[{}]/g, c => (c === '{' ? '[' : c === '}' ? ']' : c)));
          return name + ' = __init(' + mk + ', ' + init + ', ' + (ty === 'int') + ');';
        }
        A().add(name);
        if (ty.startsWith('tup<')) return name + ' = ' + (d[3] !== undefined ? '__tcp(' + pExpr(d[3]) + ')' : ptupDef(ty)) + ';';
        if (ty === 'file') return name + ' = ' + (d[3] !== undefined ? pExpr(d[3]) : 'null') + ';';
        const val = d[3] !== undefined ? pExpr(d[3]) : ty === 'int' ? "__dekl('i')" : ty === 'double' ? "__dekl('f')" : ty === 'bool' ? "__dekl('b')" : "__dekl('s')";
        return name + ' = ' + (ty === 'int' && d[3] !== undefined ? '__ci(' + val + ')' : val) + ';';
      }).join(' ');
    }
    else if ((m = t.match(/^izlaz(?:\s+(.*))?$/iu))) r = '__izlaz(' + pExpr(m[1] || '') + ');';
    else if ((m = t.match(/^ispis(?:\s+(.*))?$/iu))) r = '__ispis(' + pExpr(m[1] || '') + ');';
    // petlja po elementima: za svaki x u a činiti
    else if ((m = t.match(new RegExp('^za\\s+svaki\\s+(' + ID + ')\\s+u\\s+(.+?)\\s+' + CINITI + '$', 'iu')))) { A().add(m[1]); r = 'for (' + m[1] + ' of ' + pExpr(m[2]) + ')'; }
    else if ((m = t.match(new RegExp('^za\\s+(' + ID + ')\\s*(?:=|:=|←)\\s*(.+?)\\s+do\\s+(.+?)(?:\\s+korakom\\s+(.+?))?\\s+' + CINITI + '$', 'iu')))) {
      A().add(m[1]);
      const k = m[4] ? pExpr(m[4]) : '', neg = /^\s*-/.test(k);
      if (/^\s*(?:\u0001\d+\u0001)\s*$/.test(m[2]) && /^'/.test(strs[+/\d+/.exec(m[2])[0]])) r = 'for (' + m[1] + ' = ' + pExpr(m[2]) + '; ' + m[1] + (neg ? ' >= ' : ' <= ') + '(' + pExpr(m[3]) + '); ' + m[1] + ' = __chr(kod_znaka(' + m[1] + ') + ' + (k ? '(' + k + ')' : '1') + '))'; else
      r = 'for (' + m[1] + ' = ' + pExpr(m[2]) + '; ' + m[1] + (neg ? ' >= ' : ' <= ') + '(' + pExpr(m[3]) + '); ' + m[1] + (k ? ' += ' + k : '++') + ')';
    }
    else if ((m = t.match(new RegExp('^dok\\s+(?:je\\s+)?(.+?)\\s+' + CINITI + '$', 'iu')))) r = 'while (' + pExpr(m[1], true) + ')';
    // petlja s uvjetom na kraju: činiti { … } dok je uvjet;
    else if (new RegExp('^' + CINITI + '$', 'iu').test(t)) r = 'do';
    else if ((m = t.match(/^dok\s+(?:je\s+)?(.+)$/iu))) r = 'while (' + pExpr(m[1], true) + ');';
    else if ((m = t.match(/^(?:inače|inace)\s+ako\s+(?:je\s+)?(.+?)\s+onda$/iu))) r = 'else if (' + pExpr(m[1], true) + ')';
    else if ((m = t.match(/^ako\s+(?:je\s+)?(.+?)\s+onda$/iu))) r = 'if (' + pExpr(m[1], true) + ')';
    else if (/^(?:inače|inace)$/iu.test(t)) r = 'else';
    else {
      const a = t.match(new RegExp('^(' + ID + ')\\s*(\\[[^=]*\\])?\\s*(?:=(?!=)|:=|←|\\+=|-=|\\*=|/=|%=|\\+\\+|--)', 'u'));
      if (a && !(a[1] in PFN)) (a[2] ? R() : A()).add(a[1]);
      r = t && t !== '{' && t !== '}' ? pExpr(t) + ';' : t;
      // cijeli broj ostaje cijeli (kao u C-u): x = 7 / 2 daje 3
      const ia = t.match(new RegExp('^(' + ID + ')\\s*(\\[[^=]*\\])?\\s*(=(?!=)|:=|←|/=)\\s*(.+)$', 'u'));
      // par se pridružuje kao vrijednost (kopija), ne kao drugo ime
      if (ia && ia[3] !== '/=' && /^(arr:)?tup</.test(types[ia[1]] || '') && (!ia[2]) === !types[ia[1]].startsWith('arr:')) r = pExpr(ia[1] + (ia[2] || '')) + ' = __tcp(' + pExpr(ia[4]) + ');';
      // struktura se pridružuje kao vrijednost (kopija): a = b, r[1] = u, u.t = s
      const sa = t.match(new RegExp('^(' + ID + ')((?:\\s*\\[[^\\[\\]]*\\]|\\s*(?:\\.|->)\\s*' + ID + ')*)\\s*(?:=(?!=)|:=|←)\\s*(.+)$', 'u'));
      if (sa && isSt(sa[1]) && PATH.test(sa[3].trim())) r = pExpr(sa[1] + sa[2]) + ' = __copy(' + pExpr(sa[3]) + ');';
      else if (sa && isSt(sa[1]) && sa[3].trim().startsWith('{') && !sa[2] && /^st:/.test(types[sa[1]])) r = sa[1] + ' = ' + (pStBrace(sa[3], types[sa[1]].slice(3), defs) || '__new(' + JSON.stringify(types[sa[1]].slice(3)) + ')') + ';';
      // a[1] = {…}, u.t = {…}, p->t = {…}: tip određuje put do polja
      if (sa && sa[2] && sa[3].trim().startsWith('{')) { let y = types[sa[1]] || ''; for (const p of sa[2].match(/\[[^\[\]]*\]|(?:\.|->)\s*[\p{L}\p{N}_]+/gu) || []) { if (p[0] === '[') y = /^(?:arr|ptr):/.test(y) ? y.slice(4) : ''; else { const D = defs.find(d => 'st:' + d.name === y.replace(/^ptr:/, '')), f = D && D.fields.find(f => f.n === p.replace(/^(?:\.|->)\s*/, '')); y = f ? f.t : ''; } } const v = /^st:/.test(y) && pStBrace(sa[3], y.slice(3), defs); if (v) r = pExpr(sa[1] + sa[2]) + ' = ' + v + ';'; }
      // znak u tekstu: s[i] = "x" (tekst se sastavlja iznova)
      const ch1 = ia && ia[2] && ia[3] !== '/=' && (types[ia[1]] === 'string' || !types[ia[1]]) && /^\[((?:[^\[\]]|\[(?:[^\[\]]|\[[^\[\]]*\])*\])*)\]$/.exec(ia[2].trim());
      if (ch1 && !self.__zbTrP) { const v = ia[1], x = pExpr(ch1[1]); r = 'if (typeof ' + v + " === 'string') " + v + ' = ' + v + '.slice(0, ' + x + ')' + (/^'\\0'$/.test(ia[4].trim().replace(/^\u0001(\d+)\u0001$/, (x, i) => strs[i])) ? '' : ' + (' + pExpr(ia[4]) + ') + ' + v + '.slice((' + x + ') + 1)') + '; else ' + r; }
      if (ia && (types[ia[1]] === 'int' && !ia[2] || types[ia[1]] === 'arr:int' && ia[2])) {
        const lhs = pExpr(ia[1] + (ia[2] || ''));
        r = ia[3] === '/=' ? lhs + ' = __ci(' + lhs + ' / (' + pExpr(ia[4]) + '));' : lhs + ' = __ci(' + pExpr(ia[4]) + ');';
      }
    }
    // vitičaste zagrade funkcije: prva { otvara tijelo, a kad se sve zatvore, funkcija je gotova
    if (fn) for (const c of line.replace(/\u0001\d+\u0001/g, '')) {
      if (c === '{') { if (fn.open < 0) fn.open = li; depth++; }
      else if (c === '}') depth--;
    }
    const head = (ind + pre + r + post).replace(/\u0001(\d+)\u0001/g, (x, i) => strs[i]);
    const tail = comment.replace(/\u0001(\d+)\u0001/g, (x, i) => strs[i]);
    if (fn && fn.open >= 0 && depth <= fn.depth) fn = null;
    return [head, tail];
  });
  const lets = (vars, arrs, skip) => [...new Set([...vars, ...arrs])].filter(n => !(n in PFN) && !n.startsWith('__') && !skip.has(n)).map(n => (arrs.has(n) && !types[n] ? n + ' = []' : n));
  for (const f of fns) {
    const l = lets(f.vars, f.arrs, new Set([...f.params, ...[...GL].filter(g => !f.decl.has(g))])); if (l.length && f.open >= 0) parts[f.open][0] += ' let ' + l.join(', ') + ';';
    // par kao parametar je kopija (kao u C++-u)
    if (f.tup.length && f.open >= 0) parts[f.open][0] += ' ' + f.tup.map(n => n + ' = __tcp(' + n + ');').join(' ');
    // struktura kao parametar je kopija (kao u C-u)
    if (f.st.length && f.open >= 0) parts[f.open][0] += ' ' + f.st.map(n => n + ' = __pcopy(' + n + ');').join(' ');
  }
  const out = parts.map(([h, c]) => h + c);
  if (defs.length) out[0] = defs.map(d => '__defstruct(' + JSON.stringify(d.name) + ', ' + JSON.stringify(d.fields) + '); ').join('') + out[0];
  const names = lets(assigned, arrays, new Set());
  if (names.length) out[0] = 'let ' + names.join(', ') + '; ' + out[0];
  return out.join('\n');
}

/* ---------- C# -> JavaScript (simplified; via the Java translator) ---------- */
function csArgs(s, i) {
  // split call arguments starting after '(' at index i; returns [args, indexAfterClose]
  const args = []; let d = 0, q = null, cur = '';
  for (; i < s.length; i++) {
    const c = s[i];
    if (q) { cur += c; if (c === '\\' && q !== '@') { cur += s[++i] || ''; } else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; cur += c; continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { if (!d) { args.push(cur); return [args.map(a => a.trim()).filter(a => a !== ''), i + 1]; } d--; }
    if (!d && c === ',') { args.push(cur); cur = ''; continue; }
    cur += c;
  }
  return [[cur], s.length];
}
function csHole(e, f, w) { if (w) return '${__padw(' + csHole(e, f).slice(2, -1) + ', ' + w + ')}'; return '${' + (f ? '__fx(' + e.trim() + ', "' + f + '")' : '__s(' + e.trim() + ')') + '}'; }
function csTemplate(body, holes) {
  // body: contents of a C# string; holes(i, fmt) or interpolation expressions
  let r = '';
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '{' && body[i + 1] === '{') { r += '{'; i++; continue; }
    if (c === '}' && body[i + 1] === '}') { r += '}'; i++; continue; }
    if (c === '{') {
      let d = 1, j = i + 1, q = null;
      for (; j < body.length; j++) {
        const x = body[j];
        if (q) { if (x === '\\') j++; else if (x === q) q = null; continue; }
        if (x === '"' || x === "'") q = x;
        else if (x === '{') d++;
        else if (x === '}' && !--d) break;
      }
      const inner = body.slice(i + 1, j);
      let k = -1, dd = 0;
      for (let t = 0; t < inner.length; t++) { const x = inner[t]; if ('([{'.includes(x)) dd++; else if (')]}'.includes(x)) dd--; else if (x === '?' && !dd) { k = -2; } else if (x === ':' && !dd && k !== -2) { k = t; break; } else if (x === ':' && k === -2) k = -1; }
      const e = k >= 0 ? inner.slice(0, k) : inner, f = k >= 0 ? inner.slice(k + 1) : '';
      const wd = e.match(/,\s*(-?\d+)\s*$/);
      r += holes(e.replace(/,\s*-?\d+\s*$/, ''), f, wd && wd[1]);
      i = j; continue;
    }
    if (c === '`') r += '\\`';
    else if (c === '$' && body[i + 1] === '{') r += '\\$';
    else if (c === '\\') { r += c + (body[i + 1] || ''); i++; }
    else r += c;
  }
  return '`' + r + '`';
}
// pravokutna polja: int[,] m = new int[3, 4]; m[i, j]; m.GetLength(1) → nazubljena (kao u Javi)
function csRect(s) {
  let r = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '"' || c === "'") { let j = i + 1; while (j < s.length && s[j] !== c && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1; r += s.slice(i, j + 1); i = j + 1; continue; }
    if (c === '[') {
      let d = 0, j = i, parts = [], a = i + 1;
      for (; j < s.length; j++) {
        const ch = s[j];
        if (ch === '"' || ch === "'") { let k = j + 1; while (k < s.length && s[k] !== ch && s[k] !== '\n') k += s[k] === '\\' ? 2 : 1; j = k; continue; }
        if ('[({'.includes(ch)) d++;
        else if ('])}'.includes(ch)) { if (--d === 0) break; }
        else if (ch === ',' && d === 1) { parts.push(s.slice(a, j)); a = j + 1; }
      }
      if (parts.length && j < s.length) { parts.push(s.slice(a, j)); r += parts.map(x => '[' + csRect(x).trim() + ']').join(''); i = j + 1; continue; }
    }
    r += c; i++;
  }
  return r.replace(/\.GetLength\s*\(\s*0\s*\)/g, '.length').replace(/(\w+)\.GetLength\s*\(\s*1\s*\)/g, '$1[0].length');
}

/* C# n-torke: (int, int) / Tuple<…> / ValueTuple<…> → ZTuple; (a, b) → __tup(a, b);
   (x: a, y: b) → __tupn(["x","y"], a, b); (x, y) = izraz / var (x, y) = izraz → privremena __dN */
function csTuples(s) {
  if (!/\(\s*[\w.<>\[\]?]+(\s+\w+)?\s*,|\bTuple\b|\bKeyValuePair\b/.test(s)) return s;
  const mask = t => t.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g, x => x[0] + ' '.repeat(x.length - 2) + x[0]);
  s = s.replace(/\b(?:System\s*\.\s*)?(?:Value)?Tuple\s*\.\s*Create\s*\(/g, '__tup(');
  s = s.replace(/\bnew\s+(?:Value)?Tuple\s*<[^;()]*?>\s*\(/g, '__tup(');
  s = s.replace(/\bnew\s+KeyValuePair\s*<[^;()]*?>\s*\(/g, 'new Pair(');
  // tip Tuple<…>/KeyValuePair<…> (s ugniježđenim <>)
  for (const [re, rep] of [[/\b(?:Value)?Tuple\s*</, 'ZTuple'], [/\bKeyValuePair\s*</, 'Pair']]) {
    for (let g = 0; g < 100; g++) {
      const m = mask(s), x = re.exec(m); if (!x) break;
      let d = 0, e = -1; for (let k = x.index + x[0].length - 1; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>' && --d === 0) { e = k; break; } }
      if (e < 0) break; s = s.slice(0, x.index) + rep + s.slice(e + 1);
    }
  }
  const EL = '[A-Za-z_][\\w.]*(?:<[^<>()]*(?:<[^<>()]*>)?[^<>()]*>)?(?:\\[[,\\s]*\\])*\\??';
  const TT = new RegExp('\\(\\s*(' + EL + '(?:\\s+\\w+)?(?:\\s*,\\s*' + EL + '(?:\\s+\\w+)?)+)\\s*\\)', 'g');
  const bal = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (m[k] === '(') d++; else if (m[k] === ')' && --d === 0) return k; } return -1; };
  const parts = (m, a, b) => { const r = []; let d = 0, st = a; for (let k = a; k < b; k++) { const c = m[k]; if ('([{<'.includes(c)) d++; else if (')]}>'.includes(c)) d--; else if (c === ',' && !d) { r.push([st, k]); st = k + 1; } } r.push([st, b]); return r; };
  let n = 0;
  // 1) dekonstrukcija na početku naredbe
  for (let g = 0; g < 200; g++) {
    const m = mask(s), re = /(^|[;{}]|\n)(\s*)(var\s*)?\(\s*((?:(?:var|[A-Za-z_][\w.<>\[\]?]*)\s+)?\w+(?:\s*,\s*(?:(?:var|[A-Za-z_][\w.<>\[\]?]*)\s+)?\w+)+)\s*\)\s*=(?![=>])/g;
    let x, done = false;
    while ((x = re.exec(m))) {
      const st = x.index + x[0].length; let d = 0, semi = -1;
      for (let k = st; k < m.length; k++) { const c = m[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ';' && !d) { semi = k; break; } }
      if (semi < 0) continue;
      const tmp = '__d' + (++n), all = !!x[3];
      const els = x[4].split(',').map(t => t.trim().split(/\s+/));
      const code = 'var ' + tmp + ' = ' + s.slice(st, semi).trim() + '; ' + els.map((e, i) => (e[e.length - 1] === '_' ? '' : (all || e.length > 1 ? 'var ' : '') + e[e.length - 1] + ' = ' + tmp + '.Item' + (i + 1))).filter(Boolean).join('; ');
      const a = x.index + x[1].length + x[2].length;
      s = s.slice(0, a) + code + s.slice(semi); done = true; break;
    }
    if (!done) break;
  }
  // 2) tipovi (int, int) i literali (a, b)
  const names = {}; // funkcija ili varijabla → imena elemenata
  for (let g = 0; g < 500; g++) {
    const m = mask(s); TT.lastIndex = 0; let x, hit = false;
    while ((x = TT.exec(m))) {
      const a = x.index, e = a + x[0].length, before = m.slice(0, a).replace(/\s+$/, ''), after = m.slice(e);
      const pc = before.slice(-1);
      if (/\w$/.test(before) && !/\b(return|in|yield|await|static|public|private|protected|internal|async|readonly|const|final|new|ref|out|params|this)$/.test(before)) continue; // poziv ili zaglavlje metode
      if (/^\s*=>/.test(after)) continue; // lambda
      const allTy = x[1].split(',').every(t => /^\s*(int|long|short|byte|double|float|decimal|bool|char|string|String|object|ZTuple)(\[[,\s]*\])*\??(\s+\w+)?\s*$/.test(t));
      const isType = pc === '<' || /^\s*([A-Za-z_]|\[|>|\?)/.test(after) || (allTy && /^\s*[,)]/.test(after)); // i unutar (int, (int, int))
      if (!isType) continue;
      const els = x[1].split(',').map(t => t.trim().split(/\s+/)), ns = els.map(t => t.length > 1 ? t[t.length - 1] : null);
      const nm = /^\s*(\w+)\s*(\(|=|;|,|\))?/.exec(after);
      if (ns.some(Boolean) && nm && /^[A-Za-z_]/.test(nm[1])) names[nm[1]] = ns.map((v, i) => v || 'Item' + (i + 1));
      s = s.slice(0, a) + 'ZTuple' + s.slice(e); hit = true; break;
    }
    if (!hit) break;
  }
  // imenovane povratne vrijednosti i deklaracije
  for (const [nm, ns] of Object.entries(names)) {
    const m = mask(s), arr = '[' + ns.map(v => JSON.stringify(v)).join(', ') + ']';
    const fh = new RegExp('\\bZTuple\\s+' + nm + '\\s*\\(').exec(m);
    if (fh) {
      const ob = m.indexOf('{', bal(m, fh.index + fh[0].length - 1)); let d = 0, cb = -1;
      for (let k = ob; k < m.length; k++) { if (m[k] === '{') d++; else if (m[k] === '}' && --d === 0) { cb = k; break; } }
      const eds = [];
      for (const r of m.slice(ob, cb).matchAll(/\breturn\b/g)) { const a = ob + r.index + 6, semi = m.indexOf(';', a); if (semi > a && semi < cb) eds.push([a, semi]); }
      for (const [a, b] of eds.reverse()) s = s.slice(0, a) + ' __tn(' + s.slice(a, b).trim() + ', ' + arr + ')' + s.slice(b);
      continue;
    }
    const dv = new RegExp('\\bZTuple\\s+' + nm + '\\s*=').exec(m);
    if (dv) { const a = dv.index + dv[0].length, semi = m.indexOf(';', a); if (semi > a) s = s.slice(0, a) + ' __tn(' + s.slice(a, semi).trim() + ', ' + arr + ')' + s.slice(semi); }
  }
  // literali: (a, b) i (x: a, y: b) u izrazu
  for (let g = 0; g < 500; g++) {
    const m = mask(s); let hit = false;
    for (let i = m.indexOf('('); i >= 0; i = m.indexOf('(', i + 1)) {
      const before = m.slice(0, i).replace(/\s+$/, '');
      if (/[\w\])"'`>]$/.test(before) && !/\b(return|in|yield|await|case)$/.test(before)) continue;
      if (/\b(for|foreach|while|if|switch|catch|using|lock)$/.test(before)) continue;
      const c = bal(m, i); if (c < 0) continue;
      if (/^\s*=>/.test(m.slice(c + 1))) continue;
      // a < b i a > b nisu zagrade tipa (samo List<int, int>( … ))
      const mg = m.replace(/<(?=[^<>()]*(?:<[^<>()]*>[^<>()]*)*>\s*[([{])|>(?=\s*[([{])|[<>]/g, (x, k) => (x === '<' && /^<[\w\s,.<>\[\]?]*>\s*[([{]/.test(m.slice(k, k + 200)) || x === '>' && /<[\w\s,.<>\[\]?]*$/.test(m.slice(Math.max(0, k - 200), k)) && /^>+\s*[([{]/.test(m.slice(k, k + 40)) ? x : ' '));
      const ps = parts(mg, i + 1, c); if (ps.length < 2) continue;
      const lab = ps.map(([a, b]) => /^\s*(\w+)\s*:(?!:)/.exec(m.slice(a, b)));
      let rep;
      if (lab.every(Boolean)) rep = '__tupn([' + lab.map(l => JSON.stringify(l[1])).join(', ') + '], ' + ps.map(([a, b], k) => s.slice(a + lab[k][0].length, b).trim()).join(', ') + ')';
      else rep = '__tup(' + s.slice(i + 1, c) + ')';
      s = s.slice(0, i) + rep + s.slice(c + 1); hit = true; break;
    }
    if (!hit) break;
  }
  // n-torka u C#-u je vrijednost: p = q i a[i] = p kopiraju n-torku
  const tv = new Set([...mask(s).matchAll(/\bZTuple(?:\s*\[[,\s]*\])*\s+(\w+)\s*[=;,)]/g)].map(x => x[1]));
  if (tv.size) s = s.replace(new RegExp('((?<![\\w.])(?:' + [...tv].join('|') + ')(?:\\s*\\[[^\\]=;"]*\\])*\\s*=(?![=>])\\s*)([A-Za-z_][\\w.]*(?:\\s*\\[[^\\];"]*\\])*)\\s*;', 'g'), (m, l, r) => (/^(new|null|true|false)$/.test(r) ? m : l + '__tcp(' + r + ');'));
  // p == q uspoređuje članove
  if (tv.size && mask(s).length === s.length) { const O = '((?<![\\w.])(?:' + [...tv].join('|') + ')(?:\\s*\\[[^\\[\\]"]*\\])*)(?![\\w.(\\[])'; const M = mask(s), H = [...M.matchAll(new RegExp(O + '\\s*(==|!=)\\s*' + O, 'g'))]; for (const h of H.reverse()) s = s.slice(0, h.index) + '__tcmp(' + h[1] + ', ' + h[3] + ') ' + h[2] + ' 0' + s.slice(h.index + h[0].length); }
  return s;
}
// $"…{izraz}…": u izrazu smiju biti i tekstovi u navodnicima
function csInterp(s, cb = b => csTemplate(b, csHole)) {
  let r = '';
  for (let i = 0; i < s.length; i++) {
    const h = s[i] === '$' && s.slice(i).match(/^\$@?"/);
    if (!h) { if (s[i] === '"' || s[i] === "'") { let j = i + 1; while (j < s.length && s[j] !== s[i] && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1; r += s.slice(i, j + 1); i = j; } else r += s[i]; continue; }
    const a = i + h[0].length; let k = a, d = 0;
    for (; k < s.length; k++) {
      const c = s[k];
      if (d) { if (c === '"' || c === "'") { let j = k + 1; while (j < s.length && s[j] !== c && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1; k = j; } else if (c === '{') d++; else if (c === '}') d--; continue; }
      if (c === '\\') { k++; continue; }
      if (c === '{') { if (s[k + 1] === '{') k++; else d = 1; continue; }
      if (c === '"') break;
    }
    if (k >= s.length) { r += s[i]; continue; }
    r += cb(s.slice(a, k), h[0]); i = k;
  }
  return r;
}
const zbMaskC = s => s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, m => (m[0] === '/' ? m.replace(/[^\n]/g, ' ') : m[0] + '_'.repeat(Math.max(0, m.length - 2)) + m[0]));
// string s("abc"), t(3, 'a'); → string s = string("abc"), t = string(3, 'a');
function zbStrCtor(code) {
  if (!/\bstring\s+[\w\s,]*\w\s*\(/.test(code)) return code;
  const m = zbMaskC(code); const ins = [];
  for (const d of m.matchAll(/(^|[;{}\n])[ \t]*(?:(?:const|static)\s+)*(?:std\s*::\s*)?string\s+(?=[A-Za-z_])/g)) {
    let i = d.index + d[0].length;
    for (;;) {
      const n = /^\s*([A-Za-z_]\w*)\s*/.exec(m.slice(i)); if (!n) break;
      i += n[0].length;
      if (m[i] === '(') {
        let e = i, k = 0; for (; e < m.length; e++) { if (m[e] === '(') k++; else if (m[e] === ')' && !--k) break; }
        const a = m.slice(i + 1, e).trim(), z = /^\s*(.)/.exec(m.slice(e + 1));
        // funkcija (zaglavlje ili prototip) ostaje kakva jest
        if (!a || !z || !/[;,]/.test(z[1]) || /^(?:const|int|double|float|char|bool|string|void|long|unsigned|vector|auto|struct)\b(?!\s*\()/.test(a) || /^[\w:<>]+\s+[*&]*\w/.test(a)) break;
        ins.push(i); i = e + 1;
      }
      let k = 0; while (i < m.length && (k || !/[,;]/.test(m[i]))) { if ('([{'.includes(m[i])) k++; else if (')]}'.includes(m[i])) k--; i++; }
      if (m[i] !== ',') break; i++;
    }
  }
  for (const i of ins.reverse()) code = code.slice(0, i).replace(/[ \t]+$/, '') + ' = string' + code.slice(i);
  return code;
}
// dio teksta kao konstruktor: string s(t, 1, 2) → t.substr(1, 2); string("abcdef", 3) → string("abcdef").substr(0, 3)
function zbStrSub(code) {
  if (!/\bstring\b[^;()]*\(/.test(code)) return code;
  const N = new Set([...zbMaskC(code).matchAll(/\bstring\s*&?\s+&?([A-Za-z_]\w*)(?!\w)(?!\s*\()/g)].map(m => m[1])); for (const m of zbMaskC(code).matchAll(/\bstring\s+([A-Za-z_]\w*)\s*\((?=\s*["\w])/g)) N.add(m[1]);
  const re = /(?<![\w<.])(?:std\s*::\s*)?string\s*\(/g, m0 = zbMaskC(code), has = /\bstring\s*(?:[A-Za-z_]\w*\s*)?\(\s*(?:"_*"|[A-Za-z_]\w*)\s*,/.test(m0); if (!has) return code;
  let c = zbStrCtor(code), ch = false;
  for (let from = 0, g = 0; g < 2000; g++) {
    const m = zbMaskC(c); re.lastIndex = from; const x = re.exec(m); if (!x) break;
    const o = x.index + x[0].length, A = []; let d = 1, i = o, a = o; for (; i < m.length && d; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i])) d--; else if (m[i] === ',' && d === 1) { A.push(c.slice(a, i).trim()); a = i + 1; } }
    A.push(c.slice(a, i - 1).trim()); from = o; if (d || A.length < 2 || A.length > 3) continue;
    const lit = /^"(?:[^"\\\n]|\\.)*"$/.test(A[0]), v = N.has(A[0]); if (!lit && !v) continue;
    const S = lit ? 'string(' + A[0] + ')' : A[0], t = lit && A.length === 2 ? S + '.substr(0, ' + A[1] + ')' : S + '.substr(' + A.slice(1).join(', ') + ')';
    c = c.slice(0, x.index) + t + c.slice(i); from = x.index + S.length; ch = true;
  }
  return ch ? c : code;
}
// poziv s dva argumenta: name(a, b) → f(a, b); zagrade i tekst se poštuju
function zbCall2(code, re, f, one) {
  for (let from = 0, g = 0; g < 5000; g++) {
    const m = zbMaskC(code); re.lastIndex = from; const x = re.exec(m); if (!x) return code;
    const o = x.index + x[0].length; let d = 1, i = o, c = []; for (; i < m.length && d; i++) { if ('([{'.includes(m[i])) d++; else if (')]}'.includes(m[i])) d--; else if (m[i] === ',' && d === 1) c.push(i); }
    if (d || c.length !== (one ? 0 : 1) || !m.slice(o, i - 1).trim()) { from = o; continue; }
    const t = one ? f(code.slice(o, i - 1).trim()) : f(code.slice(o, c[0]).trim(), code.slice(c[0] + 1, i - 1).trim(), x); code = code.slice(0, x.index) + t + code.slice(i); from = x.index + 1;
  }
  return code;
}
function cs2js(src) {
  let s = stripComments(src.replace(/\r/g, ''));
  for (const m of s.matchAll(/\w+\s*\[\s*,\s*\]\s+(\w+)/g)) s = s.replace(new RegExp('(?<![\\w.])' + m[1] + '\\s*\\.\\s*Length\\b', 'g'), '__len(' + m[1] + ')');
  s = s.replace(/\$@?"(?:[^"\\\n]|\\.)*"/g, w => w.replace(/\bsizeof\s*\(\s*(\w+)\s*\)/g, (z, t) => 'sizeof("' + ({ uint: 'unsigned int', ulong: 'unsigned long long', ushort: 'unsigned short' }[t] || t) + '")'));
  s = s.replace(/\$@?"(?:[^"\\\n{]|\\.|\{[^{}\n]*\})*"|"(?:[^"\\\n]|\\.)*"|\b(?:(uint|ulong|ushort|short|UInt16|UInt32|UInt64|Int16)\s*\.\s*Parse(?=\s*\()|sizeof\s*\(\s*(\w+)\s*\))/g, (w, p, t) => (p ? 'int.Parse' : t ? 'sizeof("' + ({ uint: 'unsigned int', ulong: 'unsigned long long', ushort: 'unsigned short' }[t] || t) + '")' : w));
  // brojevi s oznakom tipa (izvan navodnika): 2.5f, 3m, 10L → 2.5, 3, 10
  s = s.split(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')/).map((x, k) => (k % 2 ? x : x.replace(/(?<![\w.])(\d+(?:\.\d*)?(?:[eE][-+]?\d+)?)[fFdDmMlL](?!\w)/g, '$1'))).join('');
  s = s.replace(/\(\s*\w+\s*(?:\[\s*\]\s*)+\)\s*(?=[\w.\[\]]+\.\s*Clone\s*\(\s*\))/g, '');
  // metoda s tijelom-izrazom: static int F(int x) => x * x;  →  { return x * x; }
  s = s.replace(/^([ \t]*(?:(?:public|private|protected|internal)\s+)?static\s+([\w<>\[\],() ]+?)\s+[\wčćžšđČĆŽŠĐ]+\s*\([^()]*\))\s*=>\s*([^;]+);/gm, (m, h, t, e) => h + ' { ' + (t.trim() === 'void' ? '' : 'return ') + e + '; }');
  // a.Min() / a.Max() nad poljem ili listom
  s = s.replace(/([A-Za-z_][\w.]*(?:\[[^\]\[;]*\])*)\s*\.\s*(Min|Max)\s*\(\s*\)/g, (m, e, f) => 'Math.' + f.toLowerCase() + '(...' + e + ')');
  // interpolated strings $"..{x}..{y:F2}.."
  s = csInterp(s);
  // new string('*', n)
  s = s.replace(/\bnew\s*\[\s*\]\s*(?=\{)/g, 'new object[] ');
  s = zbCall2(s, /\bnew\s+[sS]tring\s*\(/g, (a, b) => '__rep(' + a + ', ' + b + ')');
  s = zbCall2(s, /\bnew\s+[sS]tring\s*\(/g, a => '__strc(' + a + ')', true);
  // verbatim strings @"..."
  s = s.replace(/@"((?:[^"]|"")*)"/g, (m, b) => JSON.stringify(b.replace(/""/g, '"')));
  // composite formatting: Console.Write[Line]("..{0}..", a) and string.Format(...)
  s = s.replace(/(Console\s*\.\s*Write(?:Line)?|[Ss]tring\s*\.\s*Format)\s*\(\s*"((?:[^"\\]|\\.)*)"\s*,/g, (m, fn, body, off, all) => {
    return fn + '(\u0002' + body + '\u0002,';
  });
  for (let guard = 0; guard < 200; guard++) {
    const i = s.indexOf('(\u0002');
    if (i < 0) break;
    const j = s.indexOf('\u0002', i + 2), body = s.slice(i + 2, j);
    const [args, end] = csArgs(s, j + 2);
    const t = csTemplate(body, (e, f, w) => { const a = args[+e.trim()]; return a === undefined ? '{' + e + '}' : csHole(a, f, w); });
    const fn = s.slice(0, i).match(/(Console\s*\.\s*Write(?:Line)?|[Ss]tring\s*\.\s*Format)$/)[1];
    const isFmt = /Format$/.test(fn);
    s = s.slice(0, i - fn.length) + (isFmt ? '(' + t + ')' : fn + '(' + t + ')') + s.slice(end);
  }
  s = s.replace(/^[ \t]*using\s+[\w.=\s]+;/gm, '');
  s = csRect(s);
  s = csTuples(s.replace(/\boperator\s*([^\w\s(]+)\s*\(/g, (w, o) => 'operator_z' + [...o].map(c => c.charCodeAt(0)).join('_') + '(')).replace(/\boperator_z([\d_]+)\(/g, (w, o) => 'operator ' + String.fromCharCode(...o.split('_')) + '(');
  // new List<int> { 1, 2 } → List.of(1, 2); Count(uvjet) → __count(uvjet)
  for (let k = 0; k < 200; k++) {
    const m = /\bnew\s+List\s*<(?:[^<>;=()]|<(?:[^<>;=()]|<[^<>;=()]*>)*>)*>\s*(?:\(\s*\))?\s*\{/.exec(s); if (!m) break;
    const ob = m.index + m[0].length - 1; let d = 0, cb = ob;
    for (; cb < s.length; cb++) { if (s[cb] === '{') d++; else if (s[cb] === '}' && --d === 0) break; }
    s = s.slice(0, m.index) + 'List.of(' + s.slice(ob + 1, cb).trim().replace(/,$/, '') + ')' + s.slice(cb + 1);
  }
  s = s.replace(/\.\s*Count\s*\(/g, '.__count(');
  // struct je vrijednost: X a; i new X[n] odmah imaju elemente (kopiranje kod dodjele dodaje csVals u runner.js)
  const VN = [...new Set([...s.matchAll(/\bstruct\s+(\w+)/g)].map(m => m[1]))].join('|');
  if (VN) {
    for (let re = new RegExp('(?:^|[;{}])\\s*(?:(?:public|private|protected|internal|static)\\s+)*(' + VN + ')\\s+(?=\\w+\\s*[,;=])', 'g'), m; (m = re.exec(s));) { const a = m.index + m[0].length; let k = a, d = 0, p0 = a; const P = []; for (; k < s.length; k++) { const c = s[k]; if (c === '"') { for (k++; k < s.length && s[k] !== '"'; k++) if (s[k] === '\\') k++; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (!d && (c === ',' || c === ';')) { P.push(s.slice(p0, k)); p0 = k + 1; if (c === ';') break; } } if (s[k] !== ';') { re.lastIndex = a; continue; } const t = P.map(p => (/^\s*\w+\s*$/.test(p) ? p.trimEnd() + ' = new ' + m[1] + '()' : p)).join(','); s = s.slice(0, a) + t + s.slice(k); re.lastIndex = a + t.length; }
    s = s.replace(new RegExp('\\bnew\\s+(' + VN + ')\\s*\\[([^\\[\\],]+)\\](?!\\s*[\\[{])', 'g'), '__stArr($1, $2)');
  }
  self.__zbST = new Set(VN ? VN.split('|') : []);
  // struktura je klasa; inicijalizator objekta new X { a = 1, b = 2 } → Object.assign(new X(), { a: 1, b: 2 })
  s = s.replace(/\bstruct(\s+\w+)/g, 'class$1');
  s = csColl(s);
  for (let k = 0; k < 100; k++) {
    const m = /\bnew\s+([A-Z_a-z]\w*(?:<\w+>)?)\s*(\((?:[^()]|\([^()]*\))*\))?\s*\{/.exec(s); if (!m) break;
    const ob = m.index + m[0].length - 1; let d = 0, cb = ob;
    for (; cb < s.length; cb++) { if (s[cb] === '{') d++; else if (s[cb] === '}' && --d === 0) break; }
    let inner = s.slice(ob + 1, cb).replace(/(^|,)(\s*)([A-Za-z_]\w*)\s*=(?!=)/g, '$1$2$3:');
    // polje u inicijalizatoru: new int[] { 3, 4, 5 } → [3, 4, 5]
    for (let a; (a = /\bnew\s+\w+\s*(?:\[\s*\]\s*)+\{/.exec(inner)); ) {
      const o = a.index + a[0].length - 1; let dd = 0, c = o;
      for (; c < inner.length; c++) { if (inner[c] === '{') dd++; else if (inner[c] === '}' && --dd === 0) break; }
      inner = inner.slice(0, a.index) + '[' + inner.slice(o + 1, c).replace(/\{/g, '[').replace(/\}/g, ']') + ']' + inner.slice(c + 1);
    }
    // bez vitičastih zagrada (kasnija pretvorba new T[] { … } ih mijenja u [ ]): ((o) => (o.a = 1, o.b = 2, o))(new X())
    const prs = []; { let dd = 0, a0 = 0; for (let c = 0; c <= inner.length; c++) { const ch = inner[c]; if (c === inner.length || (ch === ',' && !dd)) { if (inner.slice(a0, c).trim()) prs.push(inner.slice(a0, c).trim()); a0 = c + 1; } else if ('([{'.includes(ch)) dd++; else if (')]}'.includes(ch)) dd--; } }
    const asg = prs.map(x => { const q = x.match(/^([A-Za-z_]\w*)\s*:\s*([\s\S]+)$/); return q ? '__o.' + q[1] + ' = ' + q[2] : null; }).filter(Boolean);
    s = s.slice(0, m.index) + '((__o) => (' + [...asg, '__o'].join(', ') + '))(new ' + m[1] + (m[2] || '()') + ')' + s.slice(cb + 1);
  }
  const ns = s.match(/\bnamespace\s+[\w.]+\s*\{/);
  if (ns) { s = s.replace(ns[0], ns[0].replace(/[^\n]/g, '')); s = s.replace(/\}(\s*)$/, '$1'); }
  s = s.replace(/\bnamespace\s+[\w.]+\s*;/, '');
  // top-level statements (no class): wrap them in a Main on the same lines
  if (!/\bclass\s+\w+/.test(s)) s = 'class Program { static void Main() {' + s + '\n}}';
  s = s.replace(/\bstatic\s+(?:async\s+)?(void|int)\s+Main\s*\(/, 'static $1 main(');
  s = s.replace(self.__zbOO ? /\b(internal|sealed|partial)\s+/g : /\b(internal|override|virtual|sealed|partial)\s+/g, ' ').replace(/\bconst\s+/g, self.__zbOO ? 'static final ' : 'final ').replace(/\breadonly\s+/g, 'final ');
  s = s.replace(/\b(?:int|Int32|long)\s*\.\s*Parse\b(?!\s*\()/g, '__pi').replace(/\b(?:double|Double|float|decimal)\s*\.\s*Parse\b(?!\s*\()/g, '__pd').replace(/\bArray\s*\.\s*ConvertAll\s*\(/g, '__conv(').replace(/\b[Ss]tring\s*\.\s*IsNullOrWhiteSpace\s*\(/g, '__emptyw(').replace(/([(,]\s*)append\s*:\s*(?=true|false)/g, '$1').replace(/Console\s*\.\s*Error\s*\.\s*Write/g, 'Console.Write');
  // input, conversion, output
  s = s.replace(/\bConvert\s*\.\s*ToInt32\s*\(\s*('(?:[^'\\]|\\.)')\s*\)/g, '__ord($1)').replace(/\bConvert\s*\.\s*ToChar\s*\(/g, 'String.fromCharCode(').replace(/(?<![\w.])(\d+)(?=\.ToString\b)/g, '($1)');
  s = s.replace(/Console\s*\.\s*ReadLine\s*\(\s*\)/g, '__rl()')
       .replace(/Console\s*\.\s*Read(?:Key)?\s*\(\s*(?:true|false)?\s*\)\s*;/g, ';')
       .replace(/Console\s*\.\s*WriteLine\s*\(/g, '__wl(').replace(/Console\s*\.\s*Write\s*\(/g, '__w(')
       .replace(/\b(?:int|Int32|long|Int64|short)\s*\.\s*Parse\s*\(|\bConvert\s*\.\s*ToInt(?:16|32|64)\s*\(/g, '__pi(')
       .replace(/\b(?:double|Double|float|Single|decimal|Decimal)\s*\.\s*Parse\s*\(|\bConvert\s*\.\s*To(?:Double|Single|Decimal)\s*\(/g, '__pd(')
       .replace(/\bConvert\s*\.\s*ToString\s*\(/g, '__s(').replace(/\bConvert\s*\.\s*ToBoolean\s*\(/g, '__pb(')
       .replace(/\b(?:int|Int32)\s*\.\s*MaxValue\b/g, '2147483647').replace(/\b(?:int|Int32)\s*\.\s*MinValue\b/g, '(-2147483648)')
       .replace(/\b(?:long|Int64)\s*\.\s*MaxValue\b/g, '9223372036854775807').replace(/\b(?:double|Double)\s*\.\s*MaxValue\b/g, 'Number.MAX_VALUE')
       .replace(/\b[Ss]tring\s*\.\s*Join\s*\(/g, '__join(').replace(/\b[Ss]tring\s*\.\s*IsNullOrEmpty\s*\(/g, '__empty(')
       .replace(/\b[Ss]tring\s*\.\s*Compare(?:Ordinal)?\s*\(/g, '__cmp3(')
       .replace(/\b[Ss]tring\s*\.\s*Format\s*\(/g, '__csf(')
       .replace(/\bComparer\s*<(?:[^<>]|<[^<>]*>)*>\s*\.\s*Create\s*\(/g, '(').replace(/\bArray\s*\.\s*Resize\s*\(\s*(?:ref\s+)?([^,()]+?)\s*,/g, '$1 = Arrays.copyOf($1,').replace(/\bArray\s*\.\s*Sort\s*\(/g, 'Arrays.sort(').replace(/\bArray\s*\.\s*Fill\s*\(/g, 'Arrays.fill(').replace(/\bArray\s*\.\s*Reverse\s*\(/g, '__rev(')
       .replace(/\bMath\s*\.\s*Round\s*\(/g, '__round(').replace(/\bMath\s*\.\s*Ceiling\s*\(/g, 'Math.ceil(').replace(/\bMath\s*\.\s*Truncate\s*\(/g, 'Math.trunc(')
       .replace(/\bMath\s*\.\s*(Sqrt|Pow|Abs|Floor|Max|Min|Sin|Cos|Tan|Asin|Acos|Atan|Atan2|Exp|Log|Log10|Log2|Sign|Cbrt)\s*\(/g, (m, f) => 'Math.' + f[0].toLowerCase() + f.slice(1) + '(')
       .replace(/\bMath\s*\.\s*PI\b/g, 'Math.PI').replace(/\bMath\s*\.\s*E\b/g, 'Math.E');
  // string and list members
  s = s.replace(/\bArray\s*\.\s*(IndexOf|LastIndexOf|Clear|Copy|Exists|Find|FindIndex|FindLast|FindAll|TrueForAll|ForEach|BinarySearch)\s*\(/g, '__ar$1(').replace(/\b(?:un)?checked\s*(?=\{)/g, '');
  s = s.replace(/\.Length\b/g, '.length')
       .replace(/\.ToUpper\s*\(\s*\)/g, '.toUpperCase()').replace(/\.ToLower\s*\(\s*\)/g, '.toLowerCase()')
       .replace(/\.Trim\s*\(\s*\)/g, '.trim()').replace(/\.Substring\s*\(/g, '.substr(').replace(/\.Contains\s*\(/g, '.contains(')
       .replace(/\.IndexOf\s*\(/g, '.indexOf(').replace(/\.Replace\s*\(/g, '.replaceAll(').replace(/\.StartsWith\s*\(/g, '.startsWith(')
       .replace(/\.EndsWith\s*\(/g, '.endsWith(').replace(/\.Split\s*\(/g, '.__split(').replace(/\.ToCharArray\s*\(\s*\)/g, '.split("")')
       .replace(/\.Equals\s*\(/g, '.equals(').replace(/\.CompareTo\s*\(/g, '.compareTo(');
  // types
  const MT = maskStrings(s); s = MT.s;
  s = s.replace(/\bforeach\s*\(\s*([\w<>\[\],\s]+?)\s+(\w+)\s+in\s+/g, 'for ($1 $2 : ')
       .replace(/\bstring\b/g, 'String').replace(/\bbool\b/g, 'boolean').replace(/\bdecimal\b/g, 'double')
       .replace(/\b(uint|ulong|ushort|sbyte)\b/g, 'long').replace(/\bDictionary\b(?!")/g, 'HashMap').replace(/\bList\b(?=\s*<)/g, 'ArrayList').replace(/\u0001(\d+)\u0001/g, (m, n) => MT.strs[+n]);
  return java2js(s);
}

// C# rječnici i skupovi: new SortedDictionary<int, T>(…) { { a, b } } → __csc("SortedDictionary", "int", "T", [ … ], [[a, b]]); m.TryGetValue(k, out v)
function csColl(s) {
  if (!/\b(?:Dictionary|SortedDictionary|SortedList|HashSet|SortedSet|TryGetValue)\b/.test(s)) return s;
  const cl = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if ('([{'.includes(m[k])) d++; else if (')]}'.includes(m[k]) && !--d) return k; } return m.length - 1; };
  for (let x; (x = /\bnew\s+(Dictionary|SortedDictionary|SortedList|HashSet|SortedSet)\s*</.exec(tplMask(s))); ) {
    const m = tplMask(s); let d = 0, e = x.index + x[0].length - 1; for (; e < m.length; e++) { if (m[e] === '<') d++; else if (m[e] === '>' && !--d) break; }
    const A = []; { let a = '', q = 0; for (const c of s.slice(x.index + x[0].length, e)) { if (c === '<') q++; else if (c === '>') q--; if (c === ',' && !q) { A.push(a.trim()); a = ''; } else a += c; } A.push(a.trim()); }
    let k = e + 1, ar = '', it = ''; while (/\s/.test(m[k])) k++; if (m[k] === '(') { const z = cl(m, k); ar = s.slice(k + 1, z); k = z + 1; } let z = k; while (/\s/.test(m[z] || '')) z++;
    if (m[z] === '{') { const c = cl(m, z), y = m.slice(z + 1, c); let t = '', p = z + 1; for (const q of y.matchAll(/\{|\}|\]\s*=/g)) { const a = z + 1 + q.index; t += s.slice(p, a) + (q[0] === '{' ? '[' : q[0] === '}' ? ']' : ','); p = a + q[0].length; } t += s.slice(p, c); it = /^\s*\[/.test(y) && /\]\s*=/.test(y) ? t.replace(/(^|,)(\s*)\[([^\]]*?),([^,]*)(?=,\s*\[|\s*$)/g, '$1$2[$3,$4]') : t; k = c + 1; }
    s = s.slice(0, x.index) + '__csc("' + x[1] + '", ' + JSON.stringify(A[0]) + ', ' + JSON.stringify(A[1] || '') + ', [' + ar + '], [' + it + '])' + s.slice(k);
  }
  s = s.replace(/^([ \t]*)([^\n]*?)([\w.]+)\.TryGetValue\s*\(((?:[^()]|\([^()]*\))*?),\s*out\s+(?:(\w+)\s+)?(\w+)\s*\)/gm, (w, i, b, r, k, t, v) => i + (t ? (t === 'var' ? 'var' : t) + ' ' + v + ' = 0; ' : '') + b + '((' + v + ' = ' + r + '.__tg(' + k + ')), ' + r + '.ContainsKey(' + k + '))');
  for (let g = 0; g < 200; g++) { // foreach (var (k, v) in m) { → foreach (var __p1 in m) { var k = __p1.Key; var v = __p1.Value;
    const m = /\bforeach\s*\(\s*(?:var\s*)?\(\s*(?:[\w<>]+\s+)?(\w+)\s*,\s*(?:[\w<>]+\s+)?(\w+)\s*\)\s+in\b/.exec(s); if (!m) break; let i = m.index + m[0].length, d = 1; for (; i < s.length && d; i++) { if (s[i] === '(') d++; else if (s[i] === ')') d--; }
    const q = '__p' + (g + 1), b = /^\s*\{/.exec(s.slice(i)), D = ' var ' + m[1] + ' = ' + q + '.Key; var ' + m[2] + ' = ' + q + '.Value;'; let t = s.slice(i); if (b) t = b[0] + D + t.slice(b[0].length); else { const e = t.indexOf(';') + 1; t = ' {' + D + t.slice(0, e) + ' }' + t.slice(e); }
    s = s.slice(0, m.index) + 'foreach (var ' + q + ' in' + s.slice(m.index + m[0].length, i) + t; }
  return s.replace(/\bStringComparer\s*\.\s*\w+/g, '__cord');
}
function tplMask(src) {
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
/* ---------- predložak funkcije (template <typename T>): za svaki korišteni tip obična funkcija istog imena ----------
   prvi primjerak stoji na mjestu predloška (retci isti), ostali idu na kraj koda, a najave (prototipovi) u redak "template <…>";
   map: redak dodanog primjerka → redak predloška */
function cppTpl(code, mode) {
  // mode: undefined (izvođenje: maks, maks__zb1 …), "overload" (Java, C#: sve maks), "suffix" (C, pseudokod: maks_int, maks_double), "single" (Python, JavaScript: jedna funkcija)
  const closeOf = (m, k) => { let d = 0; for (let i = k; i < m.length; i++) { if (m[i] === '{') d++; else if (m[i] === '}' && --d === 0) return i; } return m.length; };
  const edit = (src, eds) => { eds = eds.map(e => [e[0], e[1], typeof e[2] === 'object' ? e[2].name : e[2]]).sort((a, b) => b[0] - a[0]); for (const [a, b, x] of eds) src = src.slice(0, a) + x + src.slice(b); return src; };
  if (!/\btemplate\s*</.test(tplMask(code))) return { code, map: null };
  // string("Ana") → "Ana": doslovni niz je ionako string, a izvođenje ne poznaje string(…)
  code = code.replace(/\bstring\s*\(\s*("(?:[^"\\\n]|\\.)*")\s*\)/g, '$1');
  const m0 = tplMask(code);
  const lineOf = p => code.slice(0, p).split('\n').length;
  const splitArgs = s => { const r = []; let d = 0, a = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if ('([{<'.includes(c)) d++; else if (')]}>'.includes(c)) d--; else if (c === ',' && !d) { r.push(s.slice(a, i)); a = i + 1; } } if (s.trim()) r.push(s.slice(a)); return r.map(x => x.trim()); };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // predlošci funkcija: template <typename T, class U> povratni_tip ime(parametri) { … }
  const T = [];
  for (const x of m0.matchAll(/\btemplate\s*<([^<>]*)>[ \t]*\n?/g)) {
    const ps = x[1].split(',').map(p => p.trim().match(/^(?:typename|class)\s+([A-Za-z_]\w*)$/));
    if (!ps.length || ps.some(p => !p)) continue;
    const st = x.index + x[0].length, ob = m0.indexOf('{', st), semi = m0.indexOf(';', st);
    if (ob < 0 || (semi >= 0 && semi < ob)) continue;
    const sm = m0.slice(st, ob).match(/([A-Za-z_]\w*)\s*\(([\s\S]*)\)\s*(?:const\s*)?$/);
    if (!sm || /\b(class|struct)\b/.test(m0.slice(st, ob))) continue;
    T.push({ ps: ps.map(p => p[1]), name: sm[1], head: x.index, st, ob, end: closeOf(m0, ob), params: splitArgs(sm[2]), inst: [] });
  }
  if (!T.length) return { code, map: null };
  const byName = {}; for (const t of T) (byName[t.name] = byName[t.name] || []).push(t);
  // tipovi varijabli (najprije u funkciji poziva, zatim u cijelom kodu) i povratni tipovi funkcija
  const TY = '(?:const\\s+)?(?:unsigned\\s+|signed\\s+)?(?:long\\s+long|long\\s+double|long|short|int|double|float|char|bool|string|(?:vector|list|forward_list|pair|set|map|deque|stack|queue)\\s*<[^;(){}]*?>)';
  const declsIn = s => {
    const env = {};
    for (const d of s.matchAll(new RegExp('(?:^|[;{}(,]|\\n)\\s*(' + TY + ')\\s+([^;(){}]*?)(?=[;){]|$)', 'gm'))) {
      const ty = d[1].replace(/^const\s+/, '').replace(/\s+/g, ' ');
      for (const v of splitArgs(d[2])) { const k = v.match(/^([*&]?)\s*([A-Za-z_]\w*)\s*((?:\[[^\]]*\])*)/); if (k && !(k[2] in env)) env[k[2]] = ty + (k[1] === '*' || k[3] ? '*' : ''); }
    }
    // vector<int> v(5), list<double> d(2, 1.5)
    for (const d of s.matchAll(/\b((?:vector|list|forward_list)\s*<[^;(){}]*>)\s+([A-Za-z_]\w*)\s*\((?!\s*(?:\)|const\b|(?:int|double|float|char|bool|string|long|vector|list|forward_list)\b))/g)) if (!(d[2] in env)) env[d[2]] = d[1].replace(/\s+/g, ' ');
    return env;
  };
  const fns = {}; for (const f of m0.matchAll(new RegExp('(' + TY + ')\\s+([A-Za-z_]\\w*)\\s*\\([^;{}]*\\)\\s*\\{', 'g'))) fns[f[2]] = f[1].replace(/^const\s+/, '');
  const G = declsIn(m0);
  const vt = (n, env) => env[n] || G[n] || null;
  const argType = (e, env) => {
    e = e.trim();
    while (/^\(([\s\S]*)\)$/.test(e) && splitArgs(e.slice(1, -1)).length === 1 && closeOfP(e) === e.length - 1) e = e.slice(1, -1).trim();
    let c;
    if (/^"/.test(e)) return 'string';
    if (/^'/.test(e)) return 'char';
    if (/^(true|false)$/.test(e)) return 'bool';
    if (/^-?\d+[uU]?[lL]{0,2}$/.test(e)) return /[lL]{2}/.test(e) ? 'long long' : 'int';
    if (/^-?(\d+\.\d*|\.\d+|\d+)([eE][-+]?\d+)?[fF]?$/.test(e)) return /[fF]$/.test(e) ? 'float' : 'double';
    if ((c = e.match(/^\(\s*([a-z][\w\s]*?)\s*\)/)) && new RegExp('^' + TY + '$').test(c[1])) return c[1];
    if ((c = e.match(/^static_cast\s*<([^<>]+)>/))) return c[1].trim();
    if ((c = e.match(/^&\s*([A-Za-z_]\w*)$/))) { const t = vt(c[1], env); return t ? t + '*' : null; }
    if ((c = e.match(/^([A-Za-z_]\w*)$/))) return vt(c[1], env);
    if ((c = e.match(/^([A-Za-z_]\w*)\s*\[[^\]]*\]$/))) { const t = vt(c[1], env); return t ? (t === 'string' ? 'char' : t.replace(/\*$/, '').replace(/^(?:vector|list|forward_list)\s*<\s*(.+?)\s*>$/, '$1')) : null; }
    if ((c = e.match(/^([A-Za-z_]\w*)\s*\(/)) && fns[c[1]] && closeOfP(e, e.indexOf('(')) === e.length - 1) return fns[c[1]];
    if (/\.\s*(size|length)\s*\(\s*\)$/.test(e)) return 'int';
    // izraz: tekst, double (decimalni broj ili double varijabla) ili int
    const ts = [...e.replace(/"(?:[^"\\]|\\.)*"/g, ' "s" ').matchAll(/"s"|\b\d+\.\d*|\b[A-Za-z_]\w*\b/g)].map(k => k[0] === '"s"' ? 'string' : /^\d/.test(k[0]) ? 'double' : (vt(k[0], env) || '').replace(/\*$/, ''));
    if (ts.includes('string')) return 'string';
    if (ts.some(t => /double|float/.test(t))) return 'double';
    return 'int';
  };
  const closeOfP = (s, k = 0) => { let d = 0; for (let i = k; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && --d === 0) return i; } return -1; };
  // tip parametra bez imena: const T &a → T, T a[] → T*
  const core = p => p.replace(/\s*=[\s\S]*$/, '').replace(/([A-Za-z_]\w*)\s*((?:\[[^\]]*\])*)\s*$/, (q, n, a) => (a ? '*' : '')).replace(/\bconst\b/g, '').replace(/&/g, '').replace(/\s+/g, '');
  const bind = (t, expl, args, env) => {
    const b = {};
    expl.forEach((x, i) => { if (t.ps[i]) b[t.ps[i]] = x.trim(); });
    t.params.forEach((p, i) => {
      if (args[i] === undefined) return;
      const pc = core(p);
      if (!t.ps.some(X => new RegExp('\\b' + X + '\\b').test(pc))) return;
      const at = argType(args[i], env); if (!at) return;
      let re = esc(pc); const order = [];
      for (const X of t.ps) re = re.replace(new RegExp('\\b' + X + '\\b', 'g'), () => { order.push(X); return '(.+?)'; });
      const mm = at.replace(/\s+/g, '').match(new RegExp('^' + re + '$'));
      if (mm) order.forEach((X, k) => { if (!b[X]) b[X] = mm[k + 1].replace(/^long(long|double)$/, 'long $1'); });
    });
    return t.ps.every(X => b[X]) ? b : null;
  };
  const work = [];
  // primjerak za tipove b: prvi ima ime predloška, ostali ime__zbK (u prikazu bez __zbK)
  let K = 0, FINAL = false;
  const inst = (t, b) => {
    const key = t.ps.map(X => b[X]).join(',');
    let n = (t.all || t.inst).find(x => x.key === key);
    if (!n && !FINAL && t.inst.length < 20) { n = { key, b, name: t.name }; t.inst.push(n); work.push([t, n]); }
    return n;
  };
  // pozivi predložaka u tekstu s (ms: isti tekst bez nizova i komentara); izmjene za maks<double>(…) idu u eds
  const NOTCALL = /\b(return|else|case|new|throw|delete)\s*$/;
  const calls = (s, ms, envAt, eds) => {
    for (const x of ms.matchAll(/\b([A-Za-z_]\w*)\s*(<([^<>()]*)>)?\s*\(/g)) {
      const ts = byName[x[1]]; if (!ts) continue;
      const pre = ms.slice(0, x.index);
      if (/[A-Za-z_]\w*[\s*&]+$/.test(pre) && !NOTCALL.test(pre.replace(/[\s*&]+$/, ' ').trimEnd() + ' ')) continue; // definicija ili najava funkcije
      const op = x.index + x[0].length - 1, j = closeOfP(ms, op); if (j < 0) continue;
      const args = splitArgs(s.slice(op + 1, j)), expl = x[3] !== undefined ? splitArgs(x[3]) : [];
      for (const t of ts) {
        if (t.params.filter(p => !/=/.test(p)).length > args.length || t.params.length < args.length) continue;
        const b = bind(t, expl, args, envAt(x.index)); if (!b) continue;
        const n = inst(t, b);
        // poziv ide pravom primjerku; maks<double>(…) bez <…>
        if (n) eds.push([x.index, op, n]);
        break;
      }
    }
  };
  const subst = (t, b) => {
    const s = code.slice(t.st, t.end + 1), ms = m0.slice(t.st, t.end + 1), pos = [];
    for (const X of t.ps) for (const y of ms.matchAll(new RegExp('\\b' + X + '\\b', 'g'))) pos.push([y.index, y.index + X.length, b[X]]);
    return { s: edit(s, pos.map(p => p.slice())), ms: edit(ms, pos.map(p => p.slice())) };
  };
  // tijelo primjerka: tipovi umjesto T, pozivi drugih predložaka obrađeni
  const body = (t, ins) => {
    const { s, ms } = subst(t, ins.b), env = declsIn(ms), e = [];
    const nm = ms.slice(0, ms.indexOf('{')).match(new RegExp('\\b' + t.name + '(?=\\s*\\()'));
    if (nm) e.push([nm.index, nm.index + t.name.length, ins]);
    calls(s, ms, () => env, e);
    return edit(s, e);
  };
  // pozivi izvan predložaka (tipovi iz funkcije u kojoj je poziv)
  let rest = m0; for (const t of T) rest = rest.slice(0, t.head) + rest.slice(t.head, t.end + 1).replace(/[^\n]/g, ' ') + rest.slice(t.end + 1);
  const fnEnv = p => { let a = rest.lastIndexOf('\n}', p); let e = rest.indexOf('\n}', p); return declsIn(rest.slice(a < 0 ? 0 : a, e < 0 ? rest.length : e)); };
  const eds = [];
  calls(code, rest, fnEnv, eds);
  for (let w = 0; w < work.length && w < 200; w++) body(work[w][0], work[w][1]);
  // imena primjeraka
  FINAL = true;
  for (const t of T) {
    const I = t.inst;
    // Python, JavaScript: jedna funkcija _template_ime; C, pseudokod, Java, C#: _template_int_ime, _template_double_ime …
    //   (oznaka _template_ pri prijevodu natrag u C++ opet daje predložak)
    if (mode === 'single') { const pick = I.find(x => /double|float/.test(x.key)) || I[0]; if (pick) { t.inst = [pick]; t.all = I; } }
    else if (mode === 'suffix') I.forEach(x => { x.name = '_template_' + x.key.replace(/[^\w]+/g, '_').replace(/_+$/, '') + '_' + t.name; });
    else if (mode !== 'overload') I.forEach((x, k) => { if (k) x.name = t.name + '__zb' + ++K; });
    if (t.all) t.all.forEach(x => { x.name = '_template_' + t.name; });
  }
  // prvi primjerak na mjestu predloška, ostali na kraju koda; nekorišten predložak postaje prazni retci
  const tail = [];
  for (const t of T) {
    if (!t.inst.length) { eds.push([t.head, t.end + 1, code.slice(t.head, t.end + 1).replace(/[^\n]/g, ' ')]); continue; }
    const B = t.inst.map(ins => body(t, ins));
    // najave samo za izvođenje (prevoditelj ionako stavlja funkcije ispred glavnog programa)
    const protos = mode ? '' : B.slice(1).map(x => x.slice(0, x.indexOf('{')).replace(/\s+/g, ' ').trim() + ';').join(' ');
    eds.push([t.head, t.st, protos + code.slice(t.head, t.st).replace(/[^\n]/g, '')]);
    eds.push([t.st, t.end + 1, B[0]]);
    B.slice(1).forEach(s => tail.push([s, lineOf(t.st)]));
  }
  let res = edit(code, eds);
  const binds = {}; for (const t of T) for (const x of t.inst) binds[x.name] = x.b;
  if (!tail.length) return { code: res, map: null, binds };
  const map = {}; let at = res.split('\n').length + 1;
  for (const [s, l0] of tail) { const n = s.split('\n').length; for (let k = 0; k < n; k++) map[at + k] = l0 + k; at += n; res += '\n' + s; }
  return { code: res, map, binds };
}
/* ---------- #define, #undef, #ifdef … (C, C++) ----------
   ZDef.expand(kod): makroi razvijeni u kod (izvođenje i provjera sintakse); broj redaka ostaje isti
   ZDef.split(kod, jezik) → { code, consts: [{ n, ty, val, raw, cm }], fns }: konstante za prijevod (#define N 5 ↔ _define_N) */
(function () {
  const TOK = /"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|[A-Za-z_]\w*|(?:\d|\.\d)[\w.]*(?:(?<=[eE])[+-]\d+\w*)?|\s+|##|[\s\S]/g;
  const toks = s => s.match(TOK) || [], isId = t => /^[A-Za-z_]/.test(t), isWs = t => /^(?:\s|\/[\/*])/.test(t);
  const bare = s => toks(s).filter(t => !/^\/[\/*]/.test(t)).join('').trim();
  // razvijanje makroa u tekstu
  function sub(text, M, hide) {
    const T = toks(text); let r = '';
    for (let i = 0; i < T.length; i++) {
      const t = T[i], m = isId(t) && !hide.has(t) && M.get(t);
      if (!m) { r += t; continue; }
      const H = new Set(hide).add(t);
      if (!m.ps) { r += sub(m.body, M, H); continue; }
      let j = i + 1; while (j < T.length && isWs(T[j])) j++;
      if (T[j] !== '(') { r += t; continue; }
      const args = ['']; let d = 0, k = j, nl = 0;
      for (; k < T.length; k++) {
        if ('([{'.includes(T[k]) && ++d === 1) continue;
        if (')]}'.includes(T[k]) && !--d) break;
        if (T[k] === ',' && d === 1 && !(m.va && args.length >= m.ps.length)) args.push(''); else args[args.length - 1] += T[k];
      }
      if (k >= T.length) { r += t; continue; }
      const all = T.slice(i, k + 1).join(''); nl = (all.match(/\n/g) || []).length;
      const A = args.map(a => bare(a).replace(/\s*\n\s*/g, ' ')), B = toks(m.body); let b = '';
      for (let q = 0; q < B.length; q++) {
        const x = B[q], ix = m.ps.indexOf(x);
        if (x === '#' && m.ps.includes(B[q + 1])) { b += JSON.stringify(A[m.ps.indexOf(B[++q])] || ''); continue; }
        if (x === '##') { b = b.trimEnd(); while (B[q + 1] && isWs(B[q + 1])) q++; continue; }
        const paste = B.slice(q + 1).find(z => !isWs(z)) === '##' || /##\s*$/.test(B.slice(0, q).join(''));
        b += ix < 0 ? x : paste ? A[ix] || '' : sub(A[ix] || '', M, hide);
      }
      r += sub(b, M, H) + '\n'.repeat(nl); i = k;
    }
    return r;
  }
  const parse = s => { const m = /^([A-Za-z_]\w*)(?:\(([^()]*)\))?([\s\S]*)$/.exec(s); if (!m) return null; const ps = m[2] === undefined ? null : m[2].split(',').map(x => x.trim()).filter(Boolean), va = !!ps && ps[ps.length - 1] === '...'; if (va) ps[ps.length - 1] = '__VA_ARGS__'; const cm = /\/\/([^\n]*)$|\/\*([\s\S]*?)\*\/\s*$/.exec(toks(m[3]).filter(t => /^\/[\/*]/.test(t)).pop() || ''); return { n: m[1], ps, va, body: bare(m[3]).replace(/\s*\n\s*/g, ' '), cm: cm ? (cm[1] !== undefined ? cm[1] : cm[2]).trim() : '' }; };
  // reci koda: naredbe pretprocesora i tekst između njih
  function run(code, on) {
    if (!/^[ \t]*#[ \t]*(?:define|undef|if|ifdef|ifndef|pragma)\b/m.test(code)) return code;
    const m = tplMask(code).split('\n'), L = code.split('\n'), M = new Map(), out = [], act = []; let buf = [];
    const live = () => act.every(a => a.on), flush = () => { if (buf.length) { out.push(sub(buf.join('\n'), M, new Set())); buf = []; } };
    const cond = s => { s = sub(s.replace(/\bdefined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (w, a, b) => (M.has(a || b) ? '1' : '0')), M, new Set()).replace(/[A-Za-z_]\w*/g, '0'); try { return /^[\d\s()!<>=&|+\-*\/%x.]*$/.test(s) && !!Function('return (' + s + ')')(); } catch (e) { return false; } };
    for (let i = 0; i < L.length; i++) {
      const d = /^\s*#\s*(define|undef|ifdef|ifndef|if|elif|else|endif|pragma)\b/.exec(m[i]);
      if (!d) { buf.push(live() ? L[i] : ''); continue; }
      flush();
      let s = L[i].slice(d[0].length), k = 1; while (/\\\s*$/.test(s) && i + 1 < L.length) { s = s.replace(/\\\s*$/, '') + '\n' + L[++i]; k++; }
      let r = '';
      if (d[1] === 'ifdef' || d[1] === 'ifndef') act.push({ on: M.has(bare(s)) === (d[1] === 'ifdef'), el: M.has(bare(s)) === (d[1] === 'ifdef') });
      else if (d[1] === 'if') { const c = cond(bare(s)); act.push({ on: c, el: c }); }
      else if (d[1] === 'elif') { const a = act[act.length - 1]; if (a) { a.on = !a.el && cond(bare(s)); a.el = a.el || a.on; } }
      else if (d[1] === 'else') { const a = act[act.length - 1]; if (a) { a.on = !a.el; a.el = true; } }
      else if (d[1] === 'endif') act.pop();
      else if (live() && d[1] !== 'pragma') {
        if (d[1] === 'undef') M.delete(bare(s));
        else { const x = parse(s.trim()); if (x) { r = (on && on(x)) || ''; if (!r) M.set(x.n, x); else if (x.as) M.set(x.n, { ps: null, body: x.as }); else r = r === true ? '' : r; } }
      }
      out.push((typeof r === 'string' ? r : '') + '\n'.repeat(k - 1));
    }
    flush();
    return out.join('\n');
  }

  /* konstantni izraz: { ty, v, c } (c = u drugim jezicima treba gotova vrijednost) ili null */
  const FN = { sqrt: Math.sqrt, acos: Math.acos, asin: Math.asin, atan: Math.atan, atan2: Math.atan2, sin: Math.sin, cos: Math.cos, tan: Math.tan, exp: Math.exp, log: Math.log, log2: Math.log2, log10: Math.log10, pow: Math.pow, fabs: Math.abs, cbrt: Math.cbrt };
  const LIM = { M_PI: ['double', Math.PI], M_E: ['double', Math.E], INT_MAX: ['int', 2147483647], INT_MIN: ['int', -2147483648], NULL: null };
  function ev(s, env) {
    const T = toks(s).filter(t => !isWs(t)); let i = 0, c = false, op = false;
    const bad = () => { throw 0; };
    const PR = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
    const two = () => (PR[T[i] + T[i + 1]] ? T[i] + T[i + 1] : T[i]);
    const un = () => {
      const t = T[i++]; if (t === undefined) bad();
      if (t === '-' || t === '+' || t === '~' || t === '!') { const x = un(); if (x.ty === 'string') bad(); if (t === '!' || t === '~') c = true; return { ty: t === '!' ? 'bool' : x.ty === 'char' ? 'int' : x.ty, v: t === '-' ? -x.v : t === '~' ? ~x.v : t === '!' ? !x.v : x.v }; }
      if (t === '(') { if (/^(?:int|double|float|long|char)$/.test(T[i]) && T[i + 1] === ')') { const y = T[i]; i += 2; const x = un(); c = true; return { ty: y === 'float' ? 'double' : y === 'long' ? 'int' : y, v: /int|long|char/.test(y) ? Math.trunc(x.v) : x.v }; } const x = ex(1); if (T[i++] !== ')') bad(); return x; }
      if (t[0] === '"') { let v; try { v = JSON.parse(t.replace(/\\(?:x[0-9a-fA-F]+|[0-7]+|['av?])/g, 'x')); } catch (e) { bad(); } while (T[i] && T[i][0] === '"') { i++; c = true; } return { ty: 'string', v }; }
      if (t[0] === "'") return t.length < 3 ? bad() : { ty: 'char', v: t[1] === '\\' ? ({ n: 10, t: 9, 0: 0, r: 13 }[t[2]] ?? t.charCodeAt(2)) : t.charCodeAt(1) };
      if (/^[\d.]/.test(t)) { const h = /^0[xX]/.test(t), n = h ? t.replace(/[uUlL]+$/, '') : t.replace(/[uUlLfF]+$/, ''); const d = !h && /[.eE]/.test(n); if (/^0\d/.test(n) && !d) c = true; const v = /^0\d/.test(n) && !d ? parseInt(n, 8) : Number(n); return Number.isNaN(v) ? bad() : { ty: d ? 'double' : 'int', v }; }
      if (t === 'true' || t === 'false') return { ty: 'bool', v: t === 'true' };
      if (LIM[t]) { c = true; return { ty: LIM[t][0], v: LIM[t][1] }; }
      if (FN[t] && T[i] === '(') { i++; const a = [ex(1)]; while (T[i] === ',') { i++; a.push(ex(1)); } if (T[i++] !== ')') bad(); c = true; return { ty: 'double', v: FN[t](...a.map(x => x.v)) }; }
      const e = env.get(t); return e ? { ty: e.ty, v: e.v } : bad();
    };
    const ex = p => {
      let a = un();
      for (;;) {
        const o = two(), q = PR[o]; if (!q || q < p) return a;
        i += o.length; op = true; const b = ex(q + 1); if (a.ty === 'string' || b.ty === 'string') bad();
        const D = a.ty === 'double' || b.ty === 'double', x = +a.v, y = +b.v;
        if (q <= 2 || q === 6 || q === 7) { c = true; a = { ty: 'bool', v: o === '||' ? !!(x || y) : o === '&&' ? !!(x && y) : o === '==' ? x === y : o === '!=' ? x !== y : o === '<' ? x < y : o === '>' ? x > y : o === '<=' ? x <= y : x >= y }; continue; }
        if (o === '%' || (o === '/' && !D)) { c = true; if (!y || (D && o === '%')) bad(); }
        if ((q < 9 && D)) bad(); if (q < 9 || a.ty === 'char' || b.ty === 'char' || a.ty === 'bool' || b.ty === 'bool') c = true;
        const v = o === '+' ? x + y : o === '-' ? x - y : o === '*' ? x * y : o === '/' ? (D ? x / y : Math.trunc(x / y)) : o === '%' ? x % y : o === '<<' ? x * 2 ** y : o === '>>' ? Math.floor(x / 2 ** y) : o === '&' ? Number(BigInt(x) & BigInt(y)) : o === '|' ? Number(BigInt(x) | BigInt(y)) : Number(BigInt(x) ^ BigInt(y));
        a = { ty: D ? 'double' : 'int', v };
      }
    };
    try { const r = ex(1); if (i < T.length || (r.ty !== 'string' && !Number.isFinite(+r.v))) return null; return { ...r, c, op }; } catch (e) { return null; }
  }
  // zbroj u makrou bez zagrada (#define M 2 + 3): konstanta samo ako se uz njega ne množi, dijeli …
  const loose = b => { let d = 0; return toks(b).some((t, i) => { if (t === '(') d++; else if (t === ')') d--; return !d && i && /^[-+*\/%<>&|^=]$/.test(t); }); };
  const clash = (code, n) => { const T = toks(code).filter(t => !isWs(t)); return T.some((t, i) => t === n && (/^[-*\/%!~+]$/.test(T[i - 1] || '') || /^[*\/%\[.]$/.test(T[i + 1] || ''))); };
  const lines = code => code.replace(/^[ \t]*#(?:[^\n]*\\\n)*[^\n]*/gm, '');

  function split(code, lang) {
    const consts = [], fns = [], env = new Map();
    if (lang === 'c' || lang === 'cpp') {
      if (/^[ \t]*#[ \t]*(?:define|undef|if|ifdef|ifndef|pragma)\b/m.test(code)) {
        const cnt = {}; for (const m of code.matchAll(/^[ \t]*#[ \t]*(?:define|undef)[ \t]+(\w+)/gm)) cnt[m[1]] = (cnt[m[1]] || 0) + 1;
        const ren = b => toks(b).map(t => (env.has(t) ? '_define_' + t : t)).join('');
        code = run(code, x => {
          if (cnt[x.n] > 1 || !x.body) return '';
          if (x.ps) { fns.push(x); return ''; }
          const e = ev(x.body, env); if (!e || (loose(x.body) && clash(lines(code), x.n))) return '';
          env.set(x.n, e);
          const o = { n: x.n, ty: e.ty, v: e.v, raw: x.body, val: ren(x.body), calc: e.c, op: e.op, cm: x.cm }; consts.push(o);
          x.as = '_define_' + x.n; return decl(o, lang, 'src');
        });
      }
    }
    // konstante koje već imaju prefiks: _define_N = 5 (Python), static final int _define_N = 5; (Java) …
    if (/(?<![\w])_define_\w/.test(code)) {
      const c = lang === 'py' ? '#' : '//', S = `"(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'`;
      const re = new RegExp('^([ \\t]*)((?:(?:public|private|protected|static|final|const|constexpr|let|var|unsigned|konst)\\s+)*)(?:(int|long long|long|short|float|double|decimal|char|bool|boolean|string|String|auto|cijeli|decimalni|realni|znakovi|znak|logički|logicki)\\s*\\*?\\s*)?_define_(\\w+)\\s*(?:\\[\\w*\\])?\\s*=\\s*((?:' + S + '|[^"\'\\n;' + (lang === 'py' ? '#' : '') + '])+?)\\s*' + (lang === 'py' || lang === 'js' ? ';?' : ';') + '[ \\t]*(?:' + c + '[ \\t]*(.*))?$', 'gm');
      code = code.replace(re, (w, ind, mod, ty, n, val, cm) => {
        if (consts.some(x => x.n === n)) return w;
        if ((code.match(new RegExp('(?<!\\w)_define_' + n + '\\s*(?:(?:\\[[^\\]]*\\])?\\s*(?:[-+*/%]|<<|>>)?=(?!=)|\\+\\+|--)', 'g')) || []).length > 1) return w;
        let raw = toks(val).map(t => (/^(?:True|istina)$/.test(t) ? 'true' : /^False$/.test(t) ? 'false' : t.replace(/^_define_(?=\w)/, ''))).join('').replace(/laž/g, 'false');
        if (lang === 'py' || lang === 'js') raw = raw.replace(/'((?:[^'\\\n]|\\.)*)'/g, (z, b) => JSON.stringify(b.replace(/\\'/g, "'")).replace(/\\\\/g, '\\'));
        const e = ev(raw, env); if (!e || (lang !== 'c' && lang !== 'cpp' && /\/\//.test(raw)) || ((lang === 'py' || lang === 'js') && /\//.test(raw))) return w;
        const D = { float: 'double', double: 'double', decimal: 'double', decimalni: 'double', realni: 'double' }[ty];
        if (D && e.ty === 'int') { e.ty = 'double'; if (!e.op) raw = /[.]/.test(raw) ? raw : raw + '.0'; }
        env.set(n, e);
        const o = { n, ty: e.ty, v: e.v, raw, val: toks(raw).map(t => (env.has(t) ? '_define_' + t : t)).join(''), calc: e.c, op: e.op, cm: cm || '' }; consts.push(o);
        return ind + (lang === 'py' || lang === 'js' ? '' : decl(o, lang, 'src', mod));
      });
    }
    return { code, consts, fns };
  }
  // vrijednost u jeziku
  function value(o, lang) {
    const dbl = v => { const s = String(v); return /[.eEn]/.test(s) ? s : s + '.0'; };
    if (o.ty === 'bool') return lang === 'py' ? (o.v ? 'True' : 'False') : lang === 'pseudo' ? (o.v ? 'istina' : 'laž') : String(!!o.v);
    if (o.ty === 'string') return o.calc ? JSON.stringify(o.v) : o.val;
    if (o.ty === 'char' && !o.op) return lang === 'py' || lang === 'js' ? (o.val === "'\"'" ? '"\\""' : '"' + o.val.slice(1, -1) + '"') : o.val;
    let s = o.calc ? (o.ty === 'double' ? dbl(o.v) : String(o.v)) : toks(o.val).map(t => (/^[\d.]/.test(t) && !/^0[xX]/.test(t) ? t.replace(/[uUlLfF]+$/, '').replace(/^\./, '0.').replace(/\.$/, '.0').replace(/\.(?=[eE])/, '.0') : t)).join('');
    if (/^\(.*\)$/.test(s) && ev(s.slice(1, -1).replace(/_define_\w+/g, '1'), new Map())) s = s.slice(1, -1);
    return s;
  }
  // deklaracija u jeziku; w = 'src': privremena, u izvornom kodu prije prijevoda
  function decl(o, lang, w, mod) {
    const n = '_define_' + o.n, big = o.ty === 'int' && Math.abs(o.v) > 2147483648 - (o.v > 0 ? 1 : 0), v = w && o.ty === 'char' && !o.op ? "'x'" : w && o.ty === 'string' ? '"x"' : value(o, lang), cm = !w && o.cm ? (lang === 'py' ? '  # ' : ' // ') + o.cm : '';
    if (!w && (lang === 'c' || lang === 'cpp')) { let r = o.raw; if (o.op && loose(r) && !o.keep) r = '(' + r + ')'; return '#define ' + o.n + ' ' + r + cm; }
    const ty = { c: { int: big ? 'long long' : 'int', double: 'double', char: 'char', bool: 'bool' }, cpp: { int: big ? 'long long' : 'int', double: 'double', char: 'char', bool: 'bool', string: 'string' }, cs: { int: big ? 'long' : 'int', double: 'double', char: 'char', bool: 'bool', string: 'string' }, java: { int: big ? 'long' : 'int', double: 'double', char: 'char', bool: 'boolean', string: 'String' }, pseudo: { int: 'cijeli', double: 'decimalni', char: 'znak', bool: 'logički', string: 'znakovi' } }[lang];
    if (lang === 'py') return n + ' = ' + v + cm;
    if (lang === 'js') return 'const ' + n + ' = ' + v + ';' + cm;
    if (lang === 'c' && o.ty === 'string') return 'char ' + n + '[' + Math.max(100, String(o.v).length + 1) + '] = ' + v + ';';
    const m = lang === 'java' ? (w ? 'static ' : 'static final ') : lang === 'cs' ? (w ? 'static ' : 'const ') : '';
    return (w && mod !== undefined ? mod.replace(/\b(?:final|const|constexpr)\s+/g, '') : m) + ty[o.ty] + ' ' + n + ' = ' + v + (big && lang === 'java' && /^-?\d+$/.test(v) ? 'L' : '') + ';' + cm;
  }
  /* gotov prijevod: privremene deklaracije se brišu, a konstante dolaze na vrh */
  function put(out, S, lang, fns) {
    const N = S.consts.map(o => o.n).join('|'), C = lang === 'c' || lang === 'cpp';
    if (N) {
      const nm = '(?:_str(?:ing)?_)?_define_(?:' + N + ')', V = `(?:"(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|[^;"'\\n])`;
      out = out.replace(new RegExp('^[ \\t]*(?:(?:static|final|const|let|var|unsigned)\\s+)*(?:(?:int|long long|long|double|float|char|bool|boolean|string|String|cijeli|decimalni|realni|znak|znakovi|logički)\\s*\\*?\\s*)?' + nm + '\\s*(?:\\[\\w*\\])?\\s*(?:=(?!=)\\s*' + V + '*)?;?[ \\t]*\\n', 'gmu'), '');
      out = out.replace(new RegExp('^[ \\t]*strcpy\\s*\\(\\s*' + nm + '\\s*,[^\\n]*\\n', 'gm'), '');
      if (C) {
        const T = toks(out), has = new Set(T), low = new Map(S.consts.map(o => [o.n, has.has(o.n) ? '_define_' + o.n : o.n]));
        out = T.map(t => { const m = /^(?:_str(?:ing)?_)?_define_(\w+)$/.exec(t); return m && low.has(m[1]) ? low.get(m[1]) : t; }).join('');
        S.consts.forEach(o => { o.n = low.get(o.n); o.raw = toks(o.raw).map(t => low.get(t) || t).join(''); });
      }
    }
    const L = S.consts.map(o => decl(o, lang)).concat(C ? fns.map(x => '#define ' + x.n + '(' + x.ps.join(', ') + ') ' + x.body + (x.cm ? ' // ' + x.cm : '')) : []); if (!L.length) return out;
    // zaglavlja koja konstante traže
    if (C) {
      const inc = (re, h) => { if (re.test(L.join('\n')) && !out.includes('<' + h + '>')) out = out.replace(/^((?:\s*#\s*include[^\n]*\n)*)/, '$1#include <' + h + '>\n'); };
      if (S.consts.some(o => o.ty === 'bool') && lang === 'c') inc(/./, 'stdbool.h');
      inc(/\b(?:sqrt|a?cos|a?sin|a?tan2?|atan|exp|log(?:2|10)?|pow|fabs|cbrt)\s*\(|\bM_(?:PI|E)\b/, lang === 'c' ? 'math.h' : 'cmath');
      inc(/\bINT_M(?:AX|IN)\b/, lang === 'c' ? 'limits.h' : 'climits');
    }
    const R = out.replace(/^\n+/, '').split('\n'); let k = 0, ind = '';
    if (lang === 'java' || lang === 'cs') { const q = R.findIndex(l => /\bclass\s+(?:Main|Program)\b/.test(l)); if (q >= 0) { k = q; while (k < R.length && !/\{\s*$/.test(R[k])) k++; k++; ind = '    '; } }
    else if (C || lang === 'py') { const re = C ? /^\s*#\s*include/ : /^(?:import|from)\s/; R.forEach((l, i) => { if (re.test(l)) k = i + 1; }); }
    const nx = (R[k] || '').trim(), pre = C && k ? [''] : [];
    while (R[k] !== undefined && !R[k].trim()) R.splice(k, 1);
    const same = (lang === 'java' || lang === 'cs') && /^\s*static\s+[^()]*;/.test(R[k] || '');
    R.splice(k, 0, ...(k && !ind && !pre.length ? [''] : pre), ...L.map(l => ind + l), ...(same ? [] : ['']));
    return R.join('\n').replace(/\n{3,}/g, '\n\n');
  }
  self.ZDef = { expand: c => run(c), split, put, sub, has: (c, l) => ((l === 'c' || l === 'cpp') && /^[ \t]*#[ \t]*(?:define|undef|if|ifdef|ifndef|pragma)\b/m.test(c)) || /(?<!\w)_define_\w/.test(c), macros: c => { const r = []; run(c, x => { r.push(x); return ''; }); return r; } };
})();
