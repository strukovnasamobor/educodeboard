// EduCodeBoard: translate a program between languages, always through JavaScript.
// source --(c2js / py2js / java2js / pseudo2js)--> JavaScript --(acorn + emitter)--> target
(function () {
'use strict';

/* ---------- helpers ---------- */
function splitTop(s, delim) {
  const out = []; let d = 0, q = null, cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { cur += c; if (c === '\\') { cur += s[++i] || ''; } else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; cur += c; continue; }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) d--;
    if (!d && s.startsWith(delim, i)) { out.push(cur); cur = ''; i += delim.length - 1; continue; }
    cur += c;
  }
  out.push(cur);
  return out.map(x => x.trim()).filter(x => x !== '');
}
// C++ pair<…> i tuple<…> u izvornom kodu postaju oznake __TUPk; TUPMAP čuva njihov tip (tup<int,string>)
let TUPMAP = {};
function cppTupTypes(src) {
  const map = {};
  let k = 0, prev;
  // najprije najdublji: pair<int, pair<int, int>> → pair<int, __TUP0> → __TUP1
  do {
    prev = src;
    src = src.replace(/\b(?:std\s*::\s*)?(?:pair|tuple)\s*<([^<>]*)>/g, (m, inner) => {
      const name = '__TUP' + k++;
      map[name] = mkTup(inner.split(',').map(p => p.trim().replace(/^(?:const\s+|std\s*::\s*)+/, '').split(/\s+/).pop()).map(p => (map[p] || normType(p))));
      return name;
    });
  } while (src !== prev);
  return { src, map };
}
const normType = w => STRUCTS.has(w) ? 'st:' + w : /^__TUP\d+$/.test(w) ? TUPMAP[w] || 'int' : /^(int|long|short|byte|unsigned)$/.test(w) ? 'int' : /^(double|float)$/.test(w) ? 'double'
  : /^(bool|boolean)$/.test(w) ? 'bool' : /^(string|String)$/.test(w) ? 'string' : w === 'char' ? 'char' : 'int';
// zaglavlja funkcija u C-u, C++-u, Javi i C#-u: povratni tip i tipovi parametara
function fnSigs(src) {
  const rets = {}, fparams = {};
  src = cppCtad(src);
  if (/\b(?:pair|tuple)\s*</.test(src)) { const r = cppTupTypes(src); TUPMAP = r.map; src = r.src; }
  const TY = '(?:int|long|short|byte|unsigned|float|double|char|bool|boolean|string|String|void|__TUP\\d+' + stAlt() + ')';
  src = src.replace(/\(([^()]*)\)/g, (m, ps) => '(' + ps.replace(/\b(ref|out)\s+/g, '$1 ') + ')');
  const re = new RegExp('^[ \\t]*(?:(?:public|private|protected|static|final|inline|const|unsigned|signed)\\s+)*(' + TY + ')((?:\\s*\\[\\s*\\])*)[\\s*&]+(\\w+)\\s*\\(([^()]*)\\)\\s*(?=\\{|$)', 'gm');
  for (const m of stripComments(src).matchAll(re)) {
    if (/^(main|Main)$/.test(m[3])) continue;
    rets[m[3]] = m[1] === 'void' ? 'void' : m[2].trim() ? 'arr:' + normType(m[1]) : normType(m[1]);
    fparams[m[3]] = m[4].replace(/\[[\s,]*,[\s,]*\]/g, z => '[]'.repeat(z.split(',').length)).split(',').map(x => x.trim()).filter(x => x && x !== 'void').map(x => {
      const rf = /^(?:ref|out)\s/.test(x); x = x.replace(/^(?:ref|out|in)\s+/, '');
      const q = x.match(/^(?:const\s+)?(\w+)((?:\s*\[\s*\])*)[\s*&]*(\w+)\s*((?:\[\s*\w*\s*\]\s*)*)$/);
      if (!q) return 'int';
      const bt = normType(q[1]), arr = (q[2] + q[4]).includes('[');
      // int *x: pokazivač ili niz (odlučuje se po upotrebi), int &x i ref int x: referenca
      if (rf || /&/.test(x)) return 'ref:' + bt;
      if (/\*/.test(x) && !arr) return bt === 'char' ? 'string' : 'ptrarr:' + bt;
      return arr ? arrT(bt, ((q[2] + q[4]).match(/\[/g) || []).length) : bt;
    });
  }
  return { rets, fparams };
}
// polje s k dimenzija: arr:arr:int; znakovno polje je tekst (char ime[20][30] → arr:string)
const arrT = (bt, k) => (bt === 'char' ? (k <= 1 ? 'string' : 'arr:'.repeat(k) + 'char') : 'arr:'.repeat(Math.max(1, k)) + bt);
function declTypes(src, base) {
  const t = {};
  // parametri funkcija (int &a, int *a) vrijede samo u svojoj funkciji: tipove parametara daje fnSigs,
  // pa referenca ili pokazivač ne prelazi na istoimenu varijablu u main
  src = src.replace(/(\b\w+\s*\()([^()]*)(\)\s*(?:const\s*)?(?:throws\s+[\w.,\s]+)?\{)/g, (m, a, ps, b) => /^(?:if|while|for|switch|catch)\s*\($/.test(a.trim()) ? m : a + ps.replace(/[&*]/g, ' ') + b);
  const re = new RegExp('\\b(' + base + ')\\b((?:\\s*\\[\\s*\\])*)\\s+([^;(){}]+)', 'g');
  for (const m of stripComments(src).matchAll(re)) {
    const bt = normType(m[1]);
    for (const part of splitTop(m[3], ',')) {
      const n = part.match(/^\s*([*&])?\s*(\w+)\s*(\[)?/);
      if (n && !(n[2] in t && /^(ptr|ref):/.test(t[n[2]]) && !n[1])) t[n[2]] = n[1] === '&' ? 'ref:' + bt : n[1] === '*' && !n[3] && !m[2].trim() ? (bt === 'char' ? 'string' : 'ptr:' + bt) : (m[2].trim() || n[3]) ? arrT(bt, (m[2].match(/\[/g) || []).length + (part.match(/^[^=]*/)[0].match(/\[/g) || []).length) : bt;
    }
  }
  return t;
}
// tipovi lokalnih varijabli po funkcijama (ista imena u različitim funkcijama mogu imati različite tipove)
// pseudokod: tipovi varijabli po funkcijama (main je početak … kraj); brojač petlje za bez deklaracije je cijeli broj
function psLocalTypes(src) {
  const r = {}, TY = { cijeli: 'int', decimalni: 'double', realni: 'double', znakovi: 'string', znak: 'char', 'logički': 'bool', logicki: 'bool' }; let cur = null, d = 0, seen = false;
  for (const raw of src.replace(/\r/g, '').split('\n')) {
    const l = raw.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, '""').replace(/\/\/.*/, '').trim(); let m;
    if (cur === null && (m = /^(?:funkcija|potprogram)\s+(?:[^(]*\s)?([\p{L}_][\p{L}\p{N}_]*)\s*\(/iu.exec(l))) { cur = m[1]; r[cur] = r[cur] || {}; d = 0; seen = false; }
    else if (/^po[čc]etak\b/iu.test(l)) { cur = 'main'; r.main = r.main || {}; seen = false; continue; }
    if (cur === null) continue;
    if ((m = /^(?:konstanta\s+)?(?:(?:pozitivni|mali|veliki)\s+)*(cijeli|decimalni|realni|znakovi|znak|logički|logicki)\s+(?![*(])(.+?);?$/iu.exec(l))) for (const p of splitTop(m[2], ',')) { const q = /^\s*([\p{L}_][\p{L}\p{N}_]*)\s*((?:\[[^\]]*\]\s*)*)(?:=|$)/u.exec(p); if (q) r[cur][q[1]] = q[2] ? arrT(TY[m[1].toLowerCase()], q[2].split('[').length - 1) : TY[m[1].toLowerCase()]; }
    if ((m = /^za\s+([\p{L}_][\p{L}\p{N}_]*)\s*=/iu.exec(l)) && !(m[1] in r[cur])) r[cur][m[1]] = 'int';
    if (cur !== 'main') { for (const c of l) { if (c === '{') { d++; seen = true; } else if (c === '}') d--; } if (seen && d <= 0) cur = null; }
  }
  return r;
}
function fnLocalTypes(src, base) {
  const m = stripComments(src), r = {};
  for (const x of m.matchAll(/\b([A-Za-z_]\w*)\s*\(([^()]*)\)\s*(?:const\s*)?\{/g)) {
    if (/^(if|while|for|switch|catch|return)$/.test(x[1])) continue;
    const ob = x.index + x[0].length - 1; let d = 0, j = ob;
    for (; j < m.length; j++) { if (m[j] === '{') d++; else if (m[j] === '}' && --d === 0) break; }
    if (!(x[1] in r)) r[x[1]] = declTypes(m.slice(ob, j + 1), base);
  }
  return r;
}
function intDivision(s, ints) {
  const opnd = '((?<![\\d.\\w])\\d+(?![\\d.])|\\b[A-Za-z_]\\w*\\b(?!\\s*\\()(?:\\.length)?(?:\\[[^\\[\\]]*\\])*)';
  const isInt = o => /^\d+$/.test(o) || ints.has(o.match(/^\w+/)[0]);
  // a * b / c: dijeli se cijeli umnožak lijevo od / (p * 100 / 3 nije p * (100 / 3))
  const re = new RegExp(opnd + '\\s*\\/(?![/*=])\\s*' + opnd, 'g'), fac = new RegExp('(?:Math\\.trunc\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\)|' + opnd + ')\\s*[*/%]\\s*$');
  let m;
  while ((m = re.exec(s))) {
    const [all, a, b] = m; let at = m.index, ok = isInt(a) && isInt(b), f;
    if (!ok) { re.lastIndex = m.index + all.length - b.length; continue; }
    while (ok && /[*/%]\s*$/.test(s.slice(0, at))) {
      f = fac.exec(s.slice(Math.max(0, at - 400), at)); if (!f) { ok = false; break; }
      if (/^Math\.trunc/.test(f[0]) || isInt(f[0].replace(/\s*[*/%]\s*$/, ''))) at -= f[0].length; else ok = false;
    }
    if (!ok) { re.lastIndex = m.index + all.length - b.length; continue; }
    const r = 'Math.trunc(' + s.slice(at, m.index + all.length - b.length).replace(/\s*\/\s*$/, '') + ' / ' + b + ')';
    s = s.slice(0, at) + r + s.slice(m.index + all.length); re.lastIndex = at + r.length;
    // Math.trunc(…) / c
    for (let q; (q = new RegExp('^\\s*\\/(?![/*=])\\s*' + opnd).exec(s.slice(re.lastIndex))) && isInt(q[1]);) { const e = re.lastIndex, r2 = 'Math.trunc(' + s.slice(at, e) + ' / ' + q[1] + ')'; s = s.slice(0, at) + r2 + s.slice(e + q[0].length); re.lastIndex = at + r2.length; }
  }
  return s;
}
function casts(s) {
  return castCall(castCall(castCall(s.replace(/(^|[^\w\s>*&.]|\breturn)(\s*)char(\s*\()/g, '$1$2__chr$3'), 'int|long|short', 'Math.trunc'), 'double|float', 'Number'), 'char', '__chr');
}

/* ---------- C / C++ -> JavaScript ---------- */
const CT0 = '(?:(?:unsigned|signed|long|short|const|static)\\s+)*(?:int|long|short|float|double|char|bool|string|void|unsigned|__TUP\\d+|auto';
let CT = CT0 + ')';
// strukture programa koji se prevodi: ime → { fields: [{ n, t, size }] }; stAlt: |Ime1|Ime2 za regularne izraze tipova
let SRCL = '', TGTL = '', STRUCTS = new Map(), fe0Structs = null;
const stAlt = () => [...STRUCTS.keys()].map(k => '|' + k).join('');
// C++ parovi i n-torke u zajednički zapis: make_pair(a, b) → __tup(a, b), p.first → p[0], tie(a, b) = t → [a, b] = t
function cppTupCode(s) {
  if (!/__TUP\d|make_pair|make_tuple|\btie\s*\(|\bget\s*</.test(s)) return s;
  const def = t => isTup(t) ? '__tup(' + tupEls(t).map(def).join(', ') + ')' : t === 'double' ? '0.0' : t === 'string' ? '""' : t === 'bool' ? 'false' : t === 'char' ? "' '" : '0';
  const br = e => e.replace(/\{/g, '__tup(').replace(/\}/g, ')');
  // više varijabli u jednoj naredbi: __TUP0 p(3, 2), q = {1, 4}; → svaka zasebno
  s = s.replace(/(^|[;{}]\s*)(__TUP\d+)\s+(\w+\s*(?:\[\s*\w*\s*\]\s*)?(?:=?\s*\{(?:[^;{}]|\{(?:[^;{}]|\{[^;{}]*\})*\})*\}|\((?:[^;(){}]|\([^;(){}]*\))*\)|=[^;{}]*)?\s*,[^;]*);/g, (m, p, ty, l) => { const L = splitTop(l, ','); return L.length > 1 && L.every(x => /^\s*\w+\s*(?:[\[={(]|$)/.test(x)) ? p + L.map(x => ty + ' ' + x.trim() + ';').join(' ') : m; });
  // polje parova: __TUP0 a[3] = {{1, 2}, …};  i  __TUP0 a[3];
  s = s.replace(/\b(__TUP\d+)\s+(\w+)\s*\[\s*(\w*)\s*\]\s*(?:=\s*\{((?:[^;{}]|\{(?:[^;{}]|\{[^;{}]*\})*\})*)\})?\s*;/g, (m, ty, v, n, init) => {
    if (init === undefined) return n ? ty + ' ' + v + '[' + n + '] = __arr(' + def(TUPMAP[ty]) + ', ' + n + ');' : m;
    const els = splitTop(init, ',').filter(e => e.trim()).map(e => (/^\{/.test(e.trim()) ? (/^\{\s*0?\s*\}$/.test(e.trim()) ? def(TUPMAP[ty]) : '__tup(' + br(e.trim().slice(1, -1)) + ')') : e));
    if (/^\d+$/.test(n)) while (els.length < +n) els.push(def(TUPMAP[ty]));
    return ty + ' ' + v + '[' + n + '] = [' + els.join(', ') + '];';
  });
  s = s.replace(/\b(__TUP\d+)\s+(\w+)\s*(?:=\s*\{((?:[^;{}]|\{[^;{}]*\})*)\}|\{((?:[^;{}]|\{[^;{}]*\})*)\}|\(((?:[^;(){}]|\([^;(){}]*\))*)\))?\s*;/g, (m, ty, v, a, b, c) => {
    const init = a ?? b ?? c;
    return ty + ' ' + v + ' = ' + (init === undefined || !init.trim() ? def(TUPMAP[ty]) : '__tup(' + br(init) + ')') + ';';
  });
  // p = {a, b} za varijablu-par i f({a, b}) kao argument
  const tv = new Set([...s.matchAll(/\b__TUP\d+\s*&?\s*(\w+)/g)].map(x => x[1]));
  s = s.replace(/\b(\w+)((?:\s*\[[^\[\];]*\])*)(\s*)=(?!=)\s*\{((?:[^;{}]|\{[^;{}]*\})*)\}\s*;/g, (m, v, ix, sp, e) => (tv.has(v) ? v + ix + sp + '= __tup(' + br(e) + ');' : m));
  // { … } kao argument poziva: najbliža otvorena zagrada je ( (ne { polja ni [)
  for (let k = 0, st = []; k < s.length; k++) {
    const c = s[k];
    if (c === '"' || c === "'") { k++; while (k < s.length && s[k] !== c) k += s[k] === '\\' ? 2 : 1; continue; }
    if (c === '{' && st[st.length - 1] === '(' && /[(,]\s*$/.test(s.slice(0, k))) {
      let d = 0, j = k; for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && !--d) break; }
      if (/^\s*[,)]/.test(s.slice(j + 1))) { s = s.slice(0, k) + '__tup(' + br(s.slice(k + 1, j)) + ')' + s.slice(j + 1); st.push('('); k += 5; continue; }
    }
    if ('([{'.includes(c)) st.push(c); else if (')]}'.includes(c)) st.pop();
  }
  s = s.replace(/\breturn\s*\{((?:[^;{}]|\{[^;{}]*\})*)\}\s*;/g, (m, e) => 'return __tup(' + br(e) + ');');
  s = s.replace(/\b(?:std\s*::\s*)?make_(?:pair|tuple)\s*\(/g, '__tup(').replace(/\.first\b/g, '[0]').replace(/\.second\b/g, '[1]');
  s = s.replace(/\b(?:std\s*::\s*)?tie\s*\(([^()]*)\)\s*=(?!=)/g, (m, l) => '[' + l.split(',').map(x => (/^\s*(?:std\s*::\s*)?ignore\s*$/.test(x) ? '' : x.trim())).join(', ') + '] =');
  s = s.replace(/\bauto\s*&?\s*\[/g, 'let [');
  // get<k>(e) → (e)[k]
  let i;
  while ((i = s.search(/\b(?:std\s*::\s*)?get\s*<\s*\d+\s*>\s*\(/)) >= 0) {
    const m = s.slice(i).match(/^(?:std\s*::\s*)?get\s*<\s*(\d+)\s*>\s*\(/);
    let d = 1, j = i + m[0].length;
    for (; j < s.length && d; j++) { if (s[j] === '(') d++; else if (s[j] === ')') d--; }
    const e = s.slice(i + m[0].length, j - 1);
    s = s.slice(0, i) + (/^\w+$/.test(e.trim()) ? e.trim() : '(' + e + ')') + '[' + m[1] + ']' + s.slice(j);
  }
  return s;
}
// C++ lambde i sortiranje u zajednički zapis:
//   [hvatanje](int a, int b) -> R { … }  →  __lam("int|int", "R", (a, b) => { … })
//   auto f = lambda;  →  let f = lambda;
//   sort(a, a + n[, usporedba])  →  __sort(a, n, usporedba, "b");  qsort(a, n, sizeof…, f) → __sort(a, n, f, "i")
function cppLamSort(s) {
  const close = (i, o, c) => { let d = 0, q = null; for (; i < s.length; i++) { const ch = s[i]; if (q) { if (ch === '\\') i++; else if (ch === q) q = null; continue; } if (ch === '"' || ch === "'") { q = ch; continue; } if (ch === o) d++; else if (ch === c && --d === 0) return i; } return -1; };
  const ptype = p => {
    const q = p.replace(/\bconst\b|\bstd::/g, ' ').replace(/[&*]/g, ' ').trim().match(/^(.*?)\s*(\w+)\s*$/);
    if (!q) return '';
    const w = q[1].trim().split(/\s+/).pop() || '';
    return w === 'auto' || !w ? '' : normType(w);
  };
  for (let guard = 0; guard < 100; guard++) {
    const m = /([(,=]\s*|\breturn\s+)\[[\w\s&=,]*\]\s*\(/.exec(s);
    if (!m) break;
    const ls = m.index + m[1].length, ps = m.index + m[0].length - 1, pe = close(ps, '(', ')');
    if (pe < 0) break;
    const hm = /^\s*(?:mutable\s*)?(?:->\s*([^{]+?))?\s*\{/.exec(s.slice(pe + 1));
    if (!hm) break;
    const bs = pe + 1 + hm[0].length - 1, be = close(bs, '{', '}');
    if (be < 0) break;
    const params = splitTop(s.slice(ps + 1, pe), ',').filter(p => p !== 'void');
    const names = params.map(p => (p.match(/(\w+)\s*(?:\[\s*\])?\s*$/) || ['', ''])[1]);
    const rt = hm[1] ? normType(hm[1].replace(/\bconst\b|[&*]/g, ' ').trim().split(/\s+/).pop()) : '';
    s = s.slice(0, ls) + '__lam("' + params.map(ptype).join('|') + '", "' + rt + '", (' + names.join(', ') + ') => ' + s.slice(bs, be + 1) + ')' + s.slice(be + 1);
  }
  s = s.replace(/\b(?:auto|(?:std::)?function\s*<[^;=]*>)\s+(\w+)\s*=\s*(?=__lam\()/g, 'let $1 = ');
  // sortiranje
  for (let guard = 0; guard < 100; guard++) {
    const m = /(?<![\w.])(?:std::)?(stable_sort|sort|qsort)\s*\(/.exec(s);
    if (!m) break;
    const st = m.index + m[0].length - 1, en = close(st, '(', ')');
    if (en < 0) break;
    const a = splitTop(s.slice(st + 1, en), ',');
    let r;
    if (m[1] === 'qsort') r = '__sort(' + a[0] + ', ' + a[1] + ', ' + (a[3] || 'null') + ', "i")';
    else {
      const A = a[0].trim(), E = (a[1] || '').trim();
      let N = 'null';
      const pm = new RegExp('^' + A.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\+\\s*([\\s\\S]+)$').exec(E);
      if (pm) N = pm[1];
      let C = (a[2] || '').trim() || 'null';
      const g = /^(greater|less)\s*<\s*([^>]*)>\s*(?:\(\s*\)|\{\s*\})$/.exec(C);
      if (g) C = g[1] === 'less' ? 'null' : '__lam("' + normType(g[2].trim()) + '|' + normType(g[2].trim()) + '", "bool", (x, y) => x > y)';
      r = '__sort(' + A + ', ' + N + ', ' + C + ', "b")';
    }
    s = s.slice(0, m.index) + r + s.slice(en + 1);
  }
  // C: usporedba(const void *a, const void *b) prima elemente: *(const int *)a → a
  s = s.replace(/\*\s*\(\s*(?:const\s+)?\w+\s*\*\s*\)\s*(\w+)/g, '$1');
  return s;
}
// while (cin >> a >> b) i while (scanf("%d", &x) == 1): petlja dok ima ulaza, čitanje je prva naredba tijela
//   →  while (__more()) { cin >> a >> b; … }  (retci ostaju isti)
function whileIn(s) {
  const re = /\bwhile\s*\(\s*(cin\s*>>[^();{}]*?|scanf\s*\(\s*"(?:[^"\\]|\\.)*"\s*,[^();{}]*\)\s*(?:==\s*\d+|!=\s*EOF|>\s*0|>=\s*1)?|cin\s*\.\s*get\s*\(\s*[^();{}]+\)|getline\s*\(\s*cin\s*,[^();{}]+\)|\(\s*[A-Za-z_]\w*\s*=\s*getchar\s*\(\s*\)\s*\)\s*!=\s*EOF)\s*\)/g;
  let m, out = '', last = 0;
  while ((m = re.exec(s))) {
    // vrsta provjere: ima li još riječi (cin >>, scanf) ili još znakova (cin.get, getchar, getline)
    const gc = m[1].match(/^\(\s*([A-Za-z_]\w*)\s*=\s*getchar/), ch = gc || /^(cin\s*\.\s*get|getline)\b/.test(m[1]) || /^scanf\s*\(\s*"[^"]*\[\^\\n\]"/.test(m[1]);
    const rd = gc ? gc[1] + ' = getchar();' : m[1].replace(/\)\s*(?:==\s*\d+|!=\s*EOF|>\s*0|>=\s*1)$/, ')').trim() + ';';
    const mo = ch ? '__more("c")' : '__more()';
    let k = m.index + m[0].length;
    while (k < s.length && /\s/.test(s[k])) k++;
    if (s[k] === '{') { out += s.slice(last, m.index) + 'while (' + mo + ')' + s.slice(m.index + m[0].length, k + 1) + ' ' + rd; last = k + 1; }
    else {
      // jedna naredba: do ; izvan zagrada
      let d = 0, j = k;
      for (; j < s.length; j++) { const c = s[j]; if (c === '"' || c === "'") { j++; while (j < s.length && s[j] !== c) { if (s[j] === '\\') j++; j++; } } else if (c === '(' || c === '{') d++; else if (c === ')' || c === '}') d--; else if (c === ';' && !d) break; }
      out += s.slice(last, m.index) + 'while (' + mo + ') { ' + rd + s.slice(m.index + m[0].length, j + 1) + ' }';
      last = j + 1;
    }
    re.lastIndex = last;
  }
  return out + s.slice(last);
}
// sizeof: sizeof(a) / sizeof(a[0]) je broj elemenata (a.length); inače __sizeof(x) ili __sizeof("int") za tip
function sizeofSrc(s) {
  const E = '([A-Za-z_]\\w*(?:\\s*\\.\\s*\\w+)*)';
  s = s.replace(new RegExp('\\(\\s*(?:int\\s*|size_t\\s*|unsigned\\s*)?\\)\\s*\\(\\s*sizeof\\s*\\(?\\s*' + E + '\\s*\\)?\\s*/\\s*sizeof\\s*\\(?\\s*(?:\\2\\s*\\[\\s*0\\s*\\]|\\*\\s*\\2)\\s*\\)?\\s*\\)', 'g'), '$1.length');
  s = s.replace(new RegExp('\\bsizeof\\s*\\(?\\s*' + E + '\\s*\\)?\\s*/\\s*sizeof\\s*\\(?\\s*(?:\\1\\s*\\[\\s*0\\s*\\]|\\*\\s*\\1)\\s*\\)?', 'g'), '$1.length');
  s = s.replace(/\bsizeof\s*\(\s*((?:unsigned\s+|signed\s+|const\s+)?(?:long\s+long|long\s+double|long|short|int|double|float|char|bool|string))\s*\)/g, (m, t) => '__sizeof("' + t.replace(/^const\s+/, '').replace(/\s+/g, ' ') + '")');
  s = s.replace(/\bsizeof\s*\(/g, '__sizeof(');
  return s;
}
function c2js(src) {
  src = cppCtad(src);
  if (/\b(?:pair|tuple)\s*</.test(src)) { const r = cppTupTypes(src); TUPMAP = r.map; src = r.src; }
  // parametri lambdi ([&](int &i) …) nisu varijable programa
  const types = declTypes(src.replace(/\[[\w\s&=,]*\]\s*\([^()]*\)/g, '[]()'), 'int|long|short|float|double|char|bool|string|unsigned|__TUP\\d+' + stAlt());
  const rets = {};
  let s = cppTupCode(stripComments(src).replace(/\r/g, '').replace(/^[ \t]*#.*$/gm, '').replace(/^[ \t]*using\s+[\w:]+(?:\s+\w+)?\s*;/gm, ''));
  s = cppLamSort(s);
  s = sizeofSrc(s);
  s = s.replace(new RegExp('^[ \\t]*' + CT + '[\\s*&]+\\w+\\s*\\([^()]*\\)\\s*;[ \\t]*$', 'gm'), '');
  s = s.replace(new RegExp('^([ \\t]*)(' + CT + ')[\\s*&]+(\\w+)\\s*\\(([^()]*)\\)(?=\\s*(?:\\{|$))', 'gm'), (m, ind, ty, name, ps) => {
    const tw = ty.trim().split(/\s+/).pop();
    if (tw !== 'auto') rets[name] = tw === 'void' ? 'void' : normType(tw);
    const names = ps.split(',').map(p => p.trim()).filter(p => p && p !== 'void').map(p => (p.match(/(\w+)\s*(?:\[\s*\])?\s*$/) || ['', ''])[1]);
    return ind + 'function ' + name + '(' + names.join(', ') + ')';
  });
  s = s.replace(new RegExp('for\\s*\\(\\s*' + CT + '\\s+', 'g'), 'for (let ');
  const s0 = s; let dep = 0, depN = 0;
  s = s.split('\n').map(line => { dep = depN; for (const c of stMask(line)) if (c === '{') depN++; else if (c === '}') depN--; return line.replace(new RegExp('(^\\s*|(?<=[;{])\\s*)' + CT + '\\s+([^;]+);', 'g'), (m, pre, list) =>
    pre + 'let ' + splitTop(list, ',').map(d => {
      // int &r = a;  -> referenca r = __ref(a)
      const rx = d.match(/^&\s*(\w+)\s*=\s*([\s\S]+)$/);
      if (rx) return rx[1] + ' = __ref(' + rx[2] + ')';
      const x = d.match(/^\*?\s*(\w+)\s*((?:\[[^\]]*\])*)\s*(?:=\s*([\s\S]+))?$/);
      if (!x) return d;
      const dims = [...x[2].matchAll(/\[([^\]]*)\]/g)].map(k => k[1].trim());
      if (!dims.length) return x[1] + (x[3] ? ' = ' + x[3] : '');
      if (x[3]) return x[1] + ' = ' + (arrInit(x[3], dims, (types[x[1]] || '') === 'string' ? '' : (types[x[1]] || '').replace(/^(?:arr:)+/, ''), s0) || x[3]);
      if (types[x[1]] === 'string') return x[1] + ' = ""';
      // bez početnih vrijednosti: elementi nemaju vrijednost (u Pythonu None)
      // (globalno polje u C-u i C++-u na početku je puno nula: __arrg)
      return x[1] + (dep > 0 ? ' = __arru(' : ' = __arrg(') + (/^(?:arr:)+string$/.test(types[x[1]] || '') ? '""' : '0') + ', ' + dims.filter(Boolean).join(', ') + ')';
    }).join(', ') + ';'); }).join('\n');
  s = braceInit(s);
  // getline(cin >> ws, s), !(cin >> ws).eof(), cin.peek() != EOF, !feof(stdin); scanf("%99[^\n]", s); getchar();
  s = s.replace(/(\bgetline\s*\(\s*cin)\s*>>\s*ws(?=\s*,)/g, '$1').replace(/!\s*\(\s*cin\s*>>\s*ws\s*\)\s*\.\s*eof\s*\(\s*\)/g, '__more()').replace(/\bcin\s*\.\s*peek\s*\(\s*\)\s*!=\s*EOF|!\s*feof\s*\(\s*stdin\s*\)/g, '__more("c")');
  s = s.replace(/(\bscanf\s*\(\s*"%\d*\[\^\\n\]"\s*,(?:[^;()]|\([^;()]*\))*\)\s*;)\s*getchar\s*\(\s*\)\s*;/g, '$1').replace(/\bscanf\s*\(\s*"%\*\[\^\\n\]"\s*\)\s*;\s*getchar\s*\(\s*\)\s*;/g, '__ignore(1000, "\\n");').replace(/([;{}]\s*)(?:getchar\s*\(\s*\)|cin\s*\.\s*get\s*\(\s*\))\s*;/g, '$1__ignore();');
  s = whileIn(s).replace(/(\bscanf\s*\(\s*"%\d*\[\^\\n\]"\s*,(?:[^;()]|\([^;()]*\))*\)\s*;\s*)__ignore\(\);/g, '$1');
  // čitanje znaka: cin.get(c), c = cin.get(), getchar() (i razmak i novi red); cin >> c za char preskače razmake ("k")
  s = s.replace(/\bcin\s*\.\s*get\s*\(\s*([A-Za-z_][\w.]*(?:\s*\[[^\];]*\])*)\s*\)\s*;/g, '$1 = __in("c");');
  s = s.replace(/\bcin\s*\.\s*get\s*\(\s*\)|\bgetchar\s*\(\s*\)/g, '__in("c")');
  // više vrijednosti iza if/for/while bez vitičastih zagrada: blok
  s = s.replace(/\bcin\s*>>\s*([^;]+);/g, (m, l, off, all) => { const r = splitTop(l, '>>').map(v => v + ' = __in(' + (types[v.trim()] === 'char' ? '"k"' : '') + ');'); return r.length > 1 && /(\)|\belse)\s*$/.test(all.slice(0, off)) ? '{ ' + r.join(' ') + ' }' : r.join(' '); });
  s = s.replace(/\bgetline\s*\(\s*cin\s*,\s*(\(?\*?[\p{L}_][\p{L}\p{N}_.]*\)?(?:\s*(?:\[[^\];]*\]|->\s*[\p{L}\p{N}_]+|\.\s*[\p{L}\p{N}_]+))*)\s*\)\s*;/gu, '$1 = __in("l");');
  s = s.replace(/\b(?:fgets\s*\(\s*([A-Za-z_]\w*)\s*,[^,;]*,\s*stdin\s*\)|gets\s*\(\s*([A-Za-z_]\w*)\s*\))\s*;/g, (m, a, b) => (a || b) + ' = __in("l");');
  // cin.ignore(n, '\n'): __ignore(n, "\n"); bez granice (numeric_limits, INT_MAX) n je -1
  s = s.replace(/\bcin\s*\.\s*ignore\s*\(((?:[^()]|\([^()]*\))*)\)\s*;/g, (m, a) => {
    const p = a.trim() ? splitTop(a, ',').map(x => x.trim()) : [];
    if (p[0] && /numeric_limits|INT_MAX|LLONG_MAX|LONG_MAX/.test(p[0])) p[0] = '-1';
    return '__ignore(' + p.join(', ') + ');';
  });
  // fixed i setprecision(n) vrijede i za sljedeće ispise: __fx(n) ispred decimalnih brojeva
  const fx = { on: false, p: 6 };
  s = s.replace(/\bcout\s*<<\s*([^;]+);/g, (m, l) => {
    const out = fx.on ? ['__fx(' + fx.p + ')'] : [];
    for (const p of splitTop(l, '<<').map(x => x.trim())) {
      const q = /^(?:std\s*::\s*)?(?:(fixed|defaultfloat|flush)|setprecision\s*\(\s*(\d+)\s*\))$/.exec(p);
      if (q) { if (q[1] === 'fixed') fx.on = true; else if (q[1] === 'defaultfloat') fx.on = false; else if (q[2]) fx.p = +q[2]; if (fx.on || q[1] === 'defaultfloat') out.push('__fx(' + (fx.on ? fx.p : -1) + ')'); continue; }
      const w = /^(?:setw|setfill|setbase)(?=\s*\()|^(?:hex|oct|boolalpha|scientific)$/.exec(p); if (w && !new RegExp('\\b(?:int|double|bool|char|string|long)\\s+' + w[0] + '\\b').test(s)) throw new Error(w[0] + ' (<iomanip>) zasad se ne prevodi.');
      out.push(p === 'endl' ? '"\\n"' : p);
    }
    return '__print(' + out.join(', ') + ');';
  });
  s = s.replace(/\bscanf\s*\(\s*("(?:[^"\\]|\\.)*")\s*,([^;]*)\)\s*;/g, (m, f, l) => {
    // vrsta čitanja iz formata: %c bilo koji znak ("c"), " %c" znak bez razmaka ("k"), %[^\n] redak ("l")
    const hs = [...f.matchAll(/(\s*)%(?!%)(\*?)[-\d.lhLqjzt]*(\[[^\]]*\]|[a-zA-Z])/g)].filter(x => !x[2]).map(x => x[3] === 'c' ? (x[1] ? '"k"' : '"c"') : x[3][0] === '[' ? '"l"' : '');
    return splitTop(l, ',').map((v, k) => { v = v.trim(); const h = hs[k] || ''; return /^&/.test(v) ? v.replace(/^&\s*/, '') + ' = __in(' + h + ');' : /^ptr:/.test(types[v] || '') ? '__store(' + v + ', __in(' + h + '));' : v + ' = __in(' + h + ');'; }).join(' ');
  });
  s = s.replace(/\bprintf\s*\(/g, '__printf(').replace(/\bputs\s*\(([^;]*)\)\s*;/g, '__print($1, "\\n");');
  s = s.replace(/\.(?:length|size)\s*\(\s*\)/g, '.length').replace(/\bNULL\b/g, 'null').replace(/\bstd::/g, '');
  s = casts(s);
  s = ptrText(s);
  const ints = new Set(Object.keys(types).filter(k => types[k] === 'int' || types[k] === 'arr:int' || types[k] === 'char'));
  s = intDivision(s, ints);
  return { js: s, types, rets };
}

// n-torke napisane u zagradama: (a, b) i (5,) → __tup(a, b); zagrade poziva, indeksa i uvjeta ostaju
function tupLits(e) {
  let out = '', i = 0;
  while (i < e.length) {
    const c = e[i];
    if (c === '"' || c === "'" || c === '`') { let j = i + 1; while (j < e.length && e[j] !== c) j += e[j] === '\\' ? 2 : 1; out += e.slice(i, j + 1); i = j + 1; continue; }
    if (c !== '(') { out += c; i++; continue; }
    let d = 0, j = i;
    for (; j < e.length; j++) { if ('([{'.includes(e[j])) d++; else if (')]}'.includes(e[j]) && !--d) break; }
    const inner = e.slice(i + 1, j), prev = out.replace(/\s+$/, '').slice(-1);
    // parametri lambde (a, b) => … nisu n-torka
    if (/^\s*=>/.test(e.slice(j + 1))) { out += e.slice(i, j + 1); i = j + 1; continue; }
    const parts = splitTop(inner, ','), trail = /,\s*$/.test(inner);
    if (!/[\w)\]$]/.test(prev) && (parts.length > 1 || (trail && parts.length === 1))) out += '__tup(' + parts.map(tupLits).join(', ') + ')';
    else out += '(' + tupLits(inner) + ')';
    i = j + 1;
  }
  return out;
}
// desna strana s vršnim zarezom (1, 2 ili a, b) je n-torka
const tupRhs = e => (splitTop(e, ',').length > 1 || /^[^=]*,\s*$/.test(e) ? '__tup(' + splitTop(e, ',').join(', ') + ')' : e);

/* ---------- Python -> JavaScript ---------- */
// mjesto riječi ili znaka izvan zagrada (tekstovi su već zamijenjeni oznakama)
const pyTop = (e, re) => { let d = 0; for (let i = 0; i < e.length; i++) { const c = e[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (!d) { re.lastIndex = i; const m = re.exec(e); if (m && m.index === i) return [i, m[0].length]; } } return null; };
// uvjetni izraz: x if c else y → (c ? x : y), i ugniježđen; filtar u [… for … if …] ostaje
function pyCond(e) {
  if (!/\bif\b/.test(e) || !/\belse\b/.test(e)) return e;
  let o = '', i = 0;
  while (i < e.length) { // prvo sadržaj zagrada
    if (!'([{'.includes(e[i])) { o += e[i++]; continue; }
    let d = 0, j = i; for (; j < e.length; j++) { if ('([{'.includes(e[j])) d++; else if (')]}'.includes(e[j]) && !--d) break; }
    o += e[i] + pyCond(e.slice(i + 1, j)) + (e[j] || ''); i = j + 1;
  }
  const one = s => {
    const f = pyTop(s, /\bfor\b/y), q = pyTop(s, /\bif\b/y); if (f && (!q || f[0] < q[0])) return s;
    const l = q && pyTop(s.slice(q[0]), /\belse\b/y); if (!l) return s;
    const p = /^\s*(?:[A-Za-z_][\w.]*(?:\[[^=]*\])*\s*(?:[-+*%&|^]|\/\/?|\*\*)?=(?!=)|return\b)?\s*/.exec(s)[0], el = q[0] + l[0];
    let r = s.slice(el + 4), t = ''; const g = pyTop(r, /\bfor\b/y); if (g) { t = ' ' + r.slice(g[0]); r = r.slice(0, g[0]); }
    return p + '(' + s.slice(q[0] + 2, el).trim() + ' ? ' + one(s.slice(p.length, q[0])).trim() + ' : ' + one(r).trim() + ')' + t;
  };
  const P = []; let d = 0, k = 0; for (let j = 0; j < o.length; j++) { if ('([{'.includes(o[j])) d++; else if (')]}'.includes(o[j])) d--; else if (o[j] === ',' && !d) { P.push(o.slice(k, j)); k = j + 1; } } P.push(o.slice(k));
  return P.map(one).join(',');
}
// više naredbi u jednom retku: if a > b: print(a)   |   a = 1; b = 2   |   print(a) if a > b else print(b)   →   zasebni redci
function pyLines(src) {
  if (/'''|""\"/.test(src)) return src; let ch = false;
  const out = String(src).split('\n').flatMap(raw => {
    const S = [], m = raw.replace(/\r$/, '').replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|#.*$/g, x => { S.push(x); return x[0] === '#' ? '\u0002' + (S.length - 1) + '\u0002' : '\u0001' + (S.length - 1) + '\u0001'; });
    const ci = m.indexOf('\u0002'), com = ci < 0 ? '' : '  ' + m.slice(ci), t = (ci < 0 ? m : m.slice(0, ci)).trim(), ind = /^\s*/.exec(m)[0]; if (!t) return [raw];
    const st = (s, pad) => { // jedna naredba ili više njih odvojenih s ;
      const L = []; let k; while ((k = pyTop(s, /;/y))) { L.push(s.slice(0, k[0])); s = s.slice(k[0] + 1); } L.push(s);
      return L.map(x => x.trim()).filter(Boolean).flatMap(x => {
        const q = pyTop(x, /\bif\b/y), l = q && q[0] && pyTop(x.slice(q[0]), /\belse\b/y), call = y => /^[A-Za-z_][\w.]*\s*\(.*\)$/.test(y);
        if (!l || pyTop(x, /(?<![=!<>])=(?!=)/y)) return [pad + x];
        const a = x.slice(0, q[0]).trim(), c = x.slice(q[0] + 2, q[0] + l[0]).trim(), b = x.slice(q[0] + l[0] + 4).trim(), b1 = /^None$/.test(b), bq = pyTop(b, /\bif\b/y);
        if (!call(a) || !(call(bq ? b.slice(0, bq[0]).trim() : b) || b1)) return [pad + x];
        return [pad + 'if ' + c + ':', pad + '    ' + a, ...(b1 ? [] : [pad + 'else:', ...st(b, pad + '    ')])];
      });
    };
    let L; const h = /^(?:if|elif|else|for|while|def|class|try|except|finally|with)\b/.test(t);
    if (h) { let k = pyTop(t, /:/y); if (/\blambda\b/.test(t.slice(0, k ? k[0] : 0)) || !k || !t.slice(k[0] + 1).trim()) return [raw]; L = [ind + t.slice(0, k[0] + 1), ...st(t.slice(k[0] + 1), ind + '    ')]; }
    else { L = st(t, ind); if (L.length === 1) return [raw]; }
    ch = true; L[0] += com; return L.map(x => x.replace(/[\u0001\u0002](\d+)[\u0001\u0002]/g, (y, i) => S[i]));
  });
  return ch ? out.join('\n') : src;
}
// Python lambda a, b: izraz  →  ((a, b) => (izraz)); izraz traje do zareza ili zagrade na istoj razini
function pyLambdas(e) {
  for (let guard = 0; guard < 50; guard++) {
    const m = /(?<![\w.])lambda\b\s*([^:]*):/.exec(e);
    if (!m) break;
    let i = m.index + m[0].length, d = 0;
    for (; i < e.length; i++) { const c = e[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (c === ',' && !d) break; }
    e = e.slice(0, m.index) + '((' + m[1].split(',').map(x => x.trim()).filter(Boolean).join(', ') + ') => (' + e.slice(m.index + m[0].length, i).trim() + '))' + e.slice(i);
  }
  return e;
}
// Python sortiranje: a.sort(key=…, reverse=True), a = sorted(a, …), a[:n] = sorted(a[:n], …)
function pySort(t, E) {
  let m, A, N = 'null', args;
  if ((m = t.match(/^(\w+)\s*\.\s*sort\s*\((.*)\)$/))) { A = m[1]; args = m[2]; }
  else if ((m = t.match(/^(\w+)\s*=\s*sorted\s*\(\s*(\w+)\s*(?:,(.*))?\)$/)) && m[1] === m[2]) { A = m[1]; args = m[3] || ''; }
  else if ((m = t.match(/^(\w+)\s*\[\s*:\s*([^\]]+)\]\s*=\s*sorted\s*\(\s*(\w+)\s*\[\s*:\s*([^\]]+)\]\s*(?:,(.*))?\)$/)) && m[1] === m[3] && m[2].trim() === m[4].trim()) { A = m[1]; N = E(m[2]); args = m[5] || ''; }
  else return null;
  let key = 'null', rev = 'false';
  for (const a of splitTop(args, ',')) {
    const k = a.match(/^(key|reverse)\s*=\s*([\s\S]+)$/);
    if (!k) return null;
    if (k[1] === 'reverse') rev = E(k[2]); else key = k[2].trim();
  }
  const ck = key.match(/^(?:functools\s*\.\s*)?cmp_to_key\s*\(([\s\S]+)\)$/);
  if (ck) return '__sort(' + A + ', ' + N + ', ' + E(ck[1]) + ', "i");';
  return '__sortk(' + A + ', ' + N + ', ' + (key === 'null' ? 'null' : E(key)) + ', ' + rev + ');';
}
// decimale iz Pythonova zapisa oblika: .2f → toFixed(2)
// širina ispisa u zajedničkom zapisu: __wid(x, širina, 'l' | 'r' | 'a', znak popune); 'a': tekst lijevo, broj desno (Python)
function pyPrec(v, sp) {
  const q = /^(?:([^{}])?([<>^]))?(0)?(\d+|\{[^{}]+\})?(?:\.\d+f)?[dsfF]?$/.exec((sp || '').trim());
  if (!q || !q[4]) return pyPr1(v, sp); if (q[2] === '^') throw new Error('oblik ispisa :' + sp + ' se ne prevodi');
  return "__wid(" + pyPr1(v, /f$/i.test(sp) && !/\./.test(sp) ? '.6f' : sp) + ', ' + q[4].replace(/[{}]/g, '') + ", '" + (q[2] === '<' ? 'l' : q[2] || q[3] ? 'r' : 'a') + "', " + JSON.stringify(q[1] || q[3] || ' ') + ')';
}
function pyPr1(v, sp) { const m = /\.(\d+)[fF]$/.exec(sp || ''); return m ? '(' + v + ').toFixed(' + m[1] + ')' : v; }
// Python: 1 < x < 5 je 1 < x && x < 5 (u ostalim jezicima lančana usporedba ne vrijedi)
function pyChain(ast) {
  const cmp = n => n && n.type === 'BinaryExpression' && /^(?:[<>]=?|[!=]==?)$/.test(n.operator), cp = n => JSON.parse(JSON.stringify(n)), and = (a, b, n) => ({ type: 'LogicalExpression', operator: '&&', left: a, right: b, loc: n.loc, start: n.start, end: n.end });
  const last = n => (n.type === 'LogicalExpression' ? last(n.right) : n);
  (function go(n) {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(go); return; }
    for (const k in n) if (k !== 'loc') go(n[k]);
    if (!cmp(n)) return; const L = n.left, R = n.right;
    if (!(L.start > n.start) && (cmp(L) || L.__ch)) { const q = and(L, { ...n, left: cp(last(L).right) }, n); for (const k in n) delete n[k]; Object.assign(n, q, { __ch: true }); }
    else if (cmp(R) && !(n.end > R.end)) { const q = and({ ...n, right: cp(R.left) }, R, n); for (const k in n) delete n[k]; Object.assign(n, q, { __ch: true }); }
  })(ast);
  return ast;
}
// naredbe global u funkcijama: { ime funkcije: skup varijabli }
function pyGlobs(src) {
  const r = {}, st = [];
  for (const l of src.replace(/\r/g, '').split('\n')) { if (!l.trim()) continue; const k = l.match(/^\s*/)[0].length; while (st.length && st[st.length - 1].k >= k) st.pop(); const d = /^\s*def\s+(\w+)/.exec(l), g = /^\s*(?:global|nonlocal)\s+([\w, ]+)/.exec(l); if (d) st.push({ k, n: d[1] }); else if (g && st.length) { const s = r[st[st.length - 1].n] = r[st[st.length - 1].n] || new Set(); g[1].split(',').forEach(v => s.add(v.trim())); } }
  return r;
}
function py2js(src) {
  const types = {}, assigned = new Set(), out = [], stack = [0], map = [], cpos = {}, deferred = [];
  // komentar u vlastitom retku: oznaka '//' na mjestu gdje mu je blok (po uvlaci)
  const putC = (c) => { out.push('//'); cpos[c.line] = out.length; };
  const closeTo = t => { while (deferred.length && deferred[0].w >= t) putC(deferred.shift()); };
  let pending = false, cur = 0;
  // map[k] = redak Pythona iz kojeg je nastao k-ti redak JavaScripta (za komentare)
  out.push = function (...a) { for (const x of a) for (const y of String(x).split('\n')) { Array.prototype.push.call(this, y); map.push(cur); } return this.length; };
  const pad = n => ' '.repeat(n);
  const E = expr => {
    const strs = [];
    let e = expr.replace(/([fF]?)("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g, (m, f, str) => {
      if (f) {
        const body = str.slice(1, -1).replace(/`/g, '\\`').replace(/\{((?:[^{}:[\]]|\[(?:[^[\]]|\[(?:[^[\]]|\[[^[\]]*\])*\])*\])+)(?::((?:[^{}]|\{[^{}]*\})*))?\}/g, (x, v, sp) => '${' + pyPrec(E(v), sp) + '}');
        strs.push('`' + body + '`');
      } else strs.push(str);
      return '\u0001' + (strs.length - 1) + '\u0001';
    });
    // c is a, c is not a
    e = e.replace(/(?<=[\w)\]\u0001]\s+)is\s+not(?=\s+[\w(\[\u0001-])/g, '!=').replace(/(?<=[\w)\]\u0001]\s+)is(?=\s+[\w(\[\u0001-])/g, '==');
    // "%.2f" % x, "{:.2f}".format(x), format(x, ".2f") → predložak s .toFixed(2)
    const un = x => x.replace(/\u0001(\d+)\u0001/g, (y, i) => strs[i]), tpl = parts => { strs.push('`' + parts.join('') + '`'); return '\u0001' + (strs.length - 1) + '\u0001'; };
    const raw = i => (/^`/.test(strs[i]) ? null : strs[i].slice(1, -1).replace(/`/g, '\\`').replace(/\$\{/g, '\\${')), P1 = '\\((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*\\)';
    e = e.replace(new RegExp('\\u0001(\\d+)\\u0001\\s*%\\s*(' + P1 + '|-?[\\w.\\u0001]+(?:' + P1 + '|\\[[^\\[\\]]*\\])*)', 'g'), (m, i, a) => {
      const f = raw(i); if (f === null) return m; const A = splitTop(/^\(/.test(a) ? a.slice(1, -1) : a, ',').map(x => x.trim()).filter(Boolean); let k = 0, ok = true;
      const parts = f.split(/(%[-+ 0#]*\d*(?:\.\d+)?l?[a-zA-Z%])/).map((x, j) => { if (!(j & 1)) return x; const q = /(\.\d+)?l?(.)$/.exec(x); if (q[2] === '%') return '%'; if (!/[difFsgu]/.test(q[2]) || k >= A.length) { ok = false; return ''; } const v = E(un(A[k++])); const wq = /^%([-0]?)([1-9]\d*)/.exec(x), wd = wq ? (wq[1] === '-' ? '<' : '>') + (wq[1] === '0' ? '0' : '') + wq[2] : ''; return '${' + (/[fF]/.test(q[2]) ? pyPrec(v, wd + (q[1] || '.6') + 'f') : wq ? pyPrec(v, wd) : /[di]/.test(q[2]) && !/^[\w[\]]+$/.test(v) && /\/|\.\d/.test(v) ? 'Math.trunc(' + v + ')' : v) + '}'; });
      return ok && k === A.length ? tpl(parts) : m;
    });
    e = e.replace(new RegExp('\\u0001(\\d+)\\u0001\\s*\\.\\s*format\\s*(' + P1 + ')', 'g'), (m, i, a) => {
      const f = raw(i); if (f === null) return m; const A = splitTop(a.slice(1, -1), ',').map(x => x.trim()).filter(Boolean); let k = 0, ok = true;
      const parts = f.split(/(\{\{|\}\}|\{\w*(?::[^{}]*)?\})/).map((x, j) => { if (!(j & 1)) return x; if (x === '{{') return '{'; if (x === '}}') return '}'; const q = /^\{(\w*)(?::(.*))?\}$/.exec(x), n = q[1] === '' ? A[k++] : /^\d+$/.test(q[1]) ? A[+q[1]] : (A.find(y => y.replace(/\s/g, '').startsWith(q[1] + '=')) || '').replace(/^\w+\s*=/, ''); if (!n) { ok = false; return ''; } return '${' + pyPrec(E(un(n)), q[2]) + '}'; });
      return ok ? tpl(parts) : m;
    });
    e = e.replace(new RegExp('(?<![\\w.])format\\s*(' + P1 + ')', 'g'), (m, a) => { const A = splitTop(a.slice(1, -1), ','), i = A.length === 2 && /^\s*\u0001(\d+)\u0001\s*$/.exec(A[1]), q = i && /\.(\d+)f$/.exec(raw(i[1]) || ''); return q ? '(' + A[0].trim() + ').toFixed(' + q[1] + ')' : m; });
    e = pyLambdas(e);
    e = pyCond(pyBit(pyNot(e)));
    e = tupLits(e);
    e = e.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\b/g, '!')
      .replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null')
      .replace(/(?<![\w.])round\s*\(/g, 'rint(').replace(/\bmath\./g, '').replace(/\blen\s*\(([^()]*)\)/g, '($1).length')
      .replace(/\bstr\s*\(/g, 'String(').replace(/\bfloat\s*\(/g, 'Number(').replace(/\bint\s*\(/g, 'Math.trunc(')
      .replace(/\bbool\s*\(/g, 'Boolean(').replace(/\bchr\s*\(/g, 'String.fromCharCode(')
      .replace(/(^|[^\w\]\)\s])(\s*)\[\s*([^\[\],]+?)\s*\]\s*\*\s*(\w+(?![\w(.[])|\((?:[^()]|\([^()]*\))*\)|\w+)/g, (m, p, q, v, n) => p + q + '__arr(' + v + ', ' + (/^\(.*\)$/.test(n) ? n.slice(1, -1) : n) + ')');
    // [[0] * m for _ in range(n)], [0 for _ in range(n)] → __arr(0, n, m)
    for (let k = 0, p = ''; k < 4 && p !== e; k++) { p = e; e = e.replace(/\[\s*(?:__arr\(\s*([^,()]+?)\s*,\s*((?:[^()\[\]]|\([^()]*\))+?)\s*\)|(-?\d[\w.]*|true|false|\u0001\d+\u0001))\s+for\s+(\w+)\s+in\s+range\s*\(\s*((?:[^(),]|\([^()]*\))+?)\s*\)\s*\]/g, (m, v, d, lit, i, n) => (d && new RegExp('\\b' + i + '\\b').test(v + ' ' + d) ? m : '__arr(' + (d ? v : lit) + ', ' + n + (d ? ', ' + d : '') + ')')); }
    e = pyMul(e);
    return e.replace(/\u0001(\d+)\u0001/g, (x, i) => strs[i]);
  };
  const lines = src.replace(/\r/g, '').replace(/\t/g, '    ').split('\n');
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li]; cur = li + 1;
    let code = '', q = null, comment = '';
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (q) { code += c; if (c === '\\') code += raw[++i] || ''; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; code += c; continue; }
      if (c === '#') { comment = raw.slice(i + 1).trim() || ' '; break; }
      code += c;
    }
    if (!code.trim()) {
      if (comment) { const w = raw.match(/^ */)[0].length; if (pending || w >= stack[stack.length - 1]) putC({ line: li + 1 }); else deferred.push({ w, line: li + 1 }); }
      continue;
    }
    const ind = code.match(/^ */)[0].length;
    let t = code.trim(), m, r;
    if (pending) { if (ind > stack[stack.length - 1]) stack.push(ind); else out.push(pad(stack[stack.length - 1]) + '}'); pending = false; }
    while (ind < stack[stack.length - 1]) { stack.pop(); out.push(pad(stack[stack.length - 1]) + '}'); closeTo(stack[stack.length - 1]); }
    closeTo(0);
    if (/:$/.test(t)) {
      const h = t.slice(0, -1).trim();
      if ((m = h.match(/^if\s+(.+)$/))) r = 'if (' + E(m[1]) + ')';
      else if ((m = h.match(/^elif\s+(.+)$/))) r = 'else if (' + E(m[1]) + ')';
      else if (h === 'else') r = 'else';
      else if ((m = h.match(/^while\s+(.+)$/))) r = 'while (' + E(m[1]) + ')';
      else if ((m = h.match(/^for\s+(\w+)\s+in\s+range\s*\((.*)\)$/))) {
        const v = m[1], a = splitTop(m[2], ',').map(E);
        assigned.add(v); types[v] = 'int';
        const [from, to, step] = a.length === 1 ? ['0', a[0], '1'] : a.length === 2 ? [a[0], a[1], '1'] : a;
        const neg = /^-/.test(step.trim());
        r = 'for (' + v + ' = ' + from + '; ' + v + (neg ? ' > ' : ' < ') + to + '; ' + (step === '1' ? v + '++' : v + ' += ' + step) + ')';
      }
      else if ((m = h.match(/^for\s+(\w+)\s+in\s+(.+)$/))) { assigned.add(m[1]); r = 'for (' + m[1] + ' of ' + E(m[2]) + ')'; }
      else if ((m = h.match(/^def\s+(\w+)\s*\((.*)\)(?:\s*->.*)?$/))) r = 'function ' + m[1] + '(' + splitTop(m[2], ',').map(p => p.split(/[:=]/)[0].trim()).join(', ') + ')';
      else if ((m = h.match(/^for\s+\(?\s*(\w+)\s*,\s*(\w+)\s*\)?\s+in\s+enumerate\s*\(\s*([\w.]+)\s*(?:,\s*(?:start\s*=\s*)?(.+))?\)$/)) && !lines.slice(li + 1).some(z => new RegExp('^\\s*' + m[2] + '(?:\\.\\w+)*\\.\\w+\\s*[-+*/%]?=(?!=)').test(z))) { // for i, x in enumerate(a, 1)
        const z0 = !m[4] || /^0+$/.test(m[4].trim()), k = z0 ? m[1] : m[1] + '_br'; assigned.add(m[1]); assigned.add(m[2]); assigned.add(k); types[m[1]] = types[k] = 'int';
        r = 'for (' + k + ' = 0; ' + k + ' < ' + E('len(' + m[3] + ')') + '; ' + k + '++)'; out.push(pad(ind) + r + ' { ' + (z0 ? '' : m[1] + ' = ' + k + ' + ' + E(m[4].trim()) + '; ') + m[2] + ' = ' + m[3] + '[' + k + '];'); pending = true; continue;
      }
      else if (/^for\b/.test(h)) throw Object.assign(new Error('ovaj oblik petlje for se ne prevodi'), { line: li + 1 });
      else r = 'if (true)';
      out.push(pad(ind) + r + ' {'); pending = true; continue;
    }
    if (t === 'pass' || /^(import|from|global)\b/.test(t)) continue;
    if (/^(break|continue)$/.test(t)) r = t + ';';
    else if ((r = pySort(t, E))) { /* sortiranje */ }
    else if ((m = t.match(/^return\b\s*(.*)$/))) r = 'return' + (m[1] ? ' ' + E(tupRhs(m[1])) : '') + ';';
    else if ((m = t.match(/^([A-Za-z_]\w*(?:\.\w+|\[[^=\]]*(?:\[[^\]]*\][^=\]]*)?\])*(?:\s*,\s*[A-Za-z_]\w*(?:\.\w+|\[[^=\]]*(?:\[[^\]]*\][^=\]]*)?\])*)+)\s*=(?!=)\s*(.+)$/)) && /[.[]/.test(m[1]) && splitTop(m[1], ',').length === splitTop(m[2], ',').length) {
      // zamjena elemenata: a[i], a[j] = a[j], a[i]
      const vs = splitTop(m[1], ',').map(v => v.trim()); vs.forEach(v => { if (/^\w+$/.test(v)) assigned.add(v); });
      r = '[' + vs.map(v => E(v)).join(', ') + '] = ' + E(tupRhs(m[2])) + ';';
    }
    else if ((m = t.match(/^(\w+(?:\s*,\s*\w+)+)\s*,?\s*=(?!=)\s*(.+)$/))) {
      // raspakiranje: x, y = t;  a, b = 1, 2 (bez preklapanja) → zasebne naredbe
      const vs = m[1].split(',').map(v => v.trim()), rs = splitTop(m[2], ',');
      vs.forEach(v => assigned.add(v));
      if (rs.length === vs.length && !rs.some(x => vs.some(v => new RegExp('\\b' + v + '\\b').test(x)))) r = vs.map((v, k) => v + ' = ' + E(rs[k]) + ';').join(' ');
      else r = '[' + vs.join(', ') + '] = ' + E(tupRhs(m[2])) + ';';
    }
    else if ((m = t.match(/^(\w+)\s*=(?!=)\s*(.+)$/)) && (splitTop(m[2], ',').length > 1 || /,\s*$/.test(m[2])) && !/^[\[{(]/.test(m[2].trim()) ) { assigned.add(m[1]); r = m[1] + ' = ' + E(tupRhs(m[2])) + ';'; }
    else if ((m = t.match(/^print\s*\((.*)\)$/))) {
      const args = splitTop(m[1], ','), pos = [];
      let sep = null, end = null;
      for (const a of args) { const k = a.match(/^(sep|end)\s*=\s*([\s\S]+)$/); if (k) { if (k[1] === 'sep') sep = E(k[2]); else end = E(k[2]); } else pos.push(E(a)); }
      if (sep === null && end === null) r = 'console.log(' + pos.join(', ') + ');';
      else {
        const parts = [];
        pos.forEach((p, i) => { if (i) parts.push(sep === null ? '" "' : sep); parts.push(p); });
        parts.push(end === null ? '"\\n"' : end);
        r = '__print(' + parts.join(', ') + ');';
      }
    }
    else if ((m = t.match(/^([\w\s,]+?)\s*=\s*(?:list\s*\(\s*)?map\s*\(\s*(int|float|str)\s*,\s*input\s*\((.*?)\)\s*\.split\(\s*\)\s*\)\s*\)?$/))) {
      const hint = m[2] === 'int' ? 'i' : m[2] === 'float' ? 'f' : 's', pr = m[3].trim() ? ', ' + E(m[3]) : '';
      r = m[1].split(',').map((v, k) => { v = v.trim(); assigned.add(v); types[v] = { i: 'int', f: 'double', s: 'string' }[hint]; return v + ' = __in("' + hint + '"' + (k ? '' : pr) + ');'; }).join(' ');
    }
    else if ((m = t.match(/^(\w+(?:\[[^\]]+\])?)\s*=\s*(?:(int|float|str)\s*\(\s*)?input\s*\(((?:[^()]|\([^()]*\))*)\)\s*\)?$/))) {
      const hint = m[2] === 'int' ? 'i' : m[2] === 'float' ? 'f' : 's', v = m[1], pr = m[3].trim() ? ', ' + E(m[3]) : '';
      if (/^\w+$/.test(v)) { assigned.add(v); types[v] = { i: 'int', f: 'double', s: 'string' }[hint]; }
      r = v + ' = __in("' + hint + '"' + pr + ');';
    }
    else if ((m = t.match(/^(\w+)\s*%=\s*(.+)$/))) { assigned.add(m[1]); r = m[1] + ' = __pmod(' + m[1] + ', ' + E(m[2]) + ');'; }
    else if ((m = t.match(/^(\w+)\s*\/\/=\s*(.+)$/))) { assigned.add(m[1]); r = m[1] + ' = __fdiv(' + m[1] + ', ' + E(m[2]) + ');'; }
    else {
      const a = t.match(/^(\w+)\s*(?:=(?!=)|\+=|-=|\*=|\/=|%=)/);
      if (a) assigned.add(a[1]);
      r = E(t) + ';';
    }
    out.push(pad(ind) + r);
  }
  if (pending) out.push(pad(stack[stack.length - 1]) + '}');
  while (stack.length > 1) { stack.pop(); out.push(pad(stack[stack.length - 1]) + '}'); closeTo(stack[stack.length - 1]); }
  closeTo(0);
  if (assigned.size) out.unshift('let ' + [...assigned].join(', ') + ';');
  cur = lines.length + 1;
  const js = out.join('\n'), extra = js.split('\n').length - map.length; // reci dodani na početak (let …)
  for (const k in cpos) cpos[k] += Math.max(0, extra);
  return { js, types, map: [...Array(Math.max(0, extra)).fill(0), ...map], cpos };
}

/* ---------- analysis of the JavaScript ---------- */
const MATHF = new Set(['sqrt', 'pow', 'abs', 'fabs', 'floor', 'ceil', 'round', 'trunc', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'log10', 'log2', 'min', 'max', 'sqr', 'hypot', 'cbrt', 'random', 'rand']);
const DBLF = new Set(['sqrt', 'pow', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2', 'exp', 'log', 'log10', 'log2', 'hypot', 'cbrt', 'random', 'fabs']);
// ima li još ulaza: __more() iz while (cin >> x), sc.hasNext…() iz Jave, ima_ulaza() iz pseudokoda
// veličina u bajtovima: sizeof (C, C++), sys.getsizeof (Python), veličinaod (pseudokod)
const SIZEOF = /^(__sizeof|sizeof|veličinaod|velicinaod|\.getsizeof)$/;
const SZT = { 'mali cijeli': 'short', 'veliki cijeli': 'long long', 'pozitivni cijeli': 'unsigned int', 'pozitivni mali cijeli': 'unsigned short', 'pozitivni veliki cijeli': 'unsigned long long', 'pozitivni znak': 'unsigned char', cijeli: 'int', decimalni: 'double', realni: 'float', znak: 'char', 'logički': 'bool', logicki: 'bool', znakovi: 'string' };
const SZB = { 'unsigned int': 4, 'unsigned short': 2, 'unsigned long': 8, 'unsigned long long': 8, 'unsigned char': 1, int: 4, long: 8, 'long long': 8, short: 2, double: 8, float: 4, 'long double': 16, char: 1, bool: 1, string: 32 };
const isMore = n => !!n && n.type === 'CallExpression' && (!n.arguments.length || (calleeName(n) === '__more' && n.arguments.length === 1)) && /^(__more|ima_ulaza|\.hasNext(?:Int|Long|Double|Line)?)$/.test(calleeName(n));
// naredba koja završava program
const isExit = c => { if (!c || c.type !== 'CallExpression') return null; const f = c.callee, o = f.type === 'MemberExpression' && !f.computed && f.object.type === 'Identifier' ? f.object.name + '.' + f.property.name : f.type === 'Identifier' ? f.name : ''; return /^(?:exit|quit|_exit)$/.test(o) || /^(?:sys\.exit|process\.exit|System\.exit|Environment\.Exit)$/.test(o) ? c : null; };
function calleeName(c) {
  if (!c || !c.callee) return '';
  const f = c.callee;
  if (f.type === 'Identifier') return f.name;
  if (f.type === 'MemberExpression' && !f.computed) {
    if (f.object.type === 'Identifier' && f.object.name === 'Math') return f.property.name;
    if (f.object.type === 'Identifier' && f.object.name === 'console') return 'console.' + f.property.name;
    if (f.property.name === 'write' && f.object.type === 'MemberExpression' && f.object.object.name === 'process') return '__print';
    return '.' + f.property.name;
  }
  return '';
}
function inputHint(n) {
  if (!n || n.type !== 'CallExpression') return null;
  const name = calleeName(n);
  if (name === '__in') return (n.arguments[0] && n.arguments[0].value) || '';
  if (/^(prompt|readline|input)$/.test(name)) return 's';
  if (/^\.(nextInt|nextLong)$/.test(name)) return 'i';
  if (name === '.nextDouble') return 'f';
  if (name === '.nextLine') return 'l';
  if (name === '.next') return 's';
  if (/^(Number|parseInt|parseFloat)$/.test(name) && n.arguments[0] && inputHint(n.arguments[0]) !== null) return name === 'parseInt' ? 'i' : name === 'parseFloat' ? 'f' : '';
  return null;
}
const HINT = { i: 'int', f: 'double', s: 'string', l: 'string', b: 'bool', c: 'char', k: 'char' };
// par ili n-torka: tup<int,string> (elementi mogu biti i sami n-torke)
const isTup = t => typeof t === 'string' && t.startsWith('tup<');
// ime strukture iz tipa (st:Ime, ref:st:Ime, ptr:st:Ime) ili null
const stOf = t => { const m = typeof t === 'string' && /^(?:ref:|ptr:|ptrarr:)?st:(\w+)$/.exec(t); return m && STRUCTS.has(m[1]) ? m[1] : null; };
function tupEls(t) {
  const r = []; let d = 0, a = 4;
  for (let i = 4; i < t.length - 1; i++) { const c = t[i]; if (c === '<') d++; else if (c === '>') d--; else if (c === ',' && !d) { r.push(t.slice(a, i)); a = i + 1; } }
  r.push(t.slice(a, t.length - 1));
  return r;
}
const mkTup = els => 'tup<' + els.map(e => e || 'int').join(',') + '>';
function join(a, b) {
  if (!a) return b; if (!b || a === b) return a;
  if (isTup(a) && isTup(b)) { const x = tupEls(a), y = tupEls(b); return x.length === y.length ? mkTup(x.map((e, i) => join(e, y[i]))) : a; }
  if (isTup(a)) return a; if (isTup(b)) return b;
  if (/^(?:arr:)+(?:int|double)$/.test(a) && /^(?:arr:)+(?:int|double)$/.test(b) && a.length - a.lastIndexOf(':') !== b.length - b.lastIndexOf(':') && a.slice(0, a.lastIndexOf(':')) === b.slice(0, b.lastIndexOf(':'))) return a.endsWith('double') ? a : b;
  if (a.startsWith('arr:') || b.startsWith('arr:')) return a.startsWith('arr:') ? a : b;
  if (/^(ptr|ref):/.test(a)) return a; if (/^(ptr|ref):/.test(b)) return b;
  if (a === 'string' || b === 'string') return 'string';
  if (a === 'double' || b === 'double') return 'double';
  if (a === 'char' || b === 'char') return a === 'char' ? b : a;
  return 'int';
}
// usporedba izraza bez položaja i zagrada
function bare(n) { while (n && n.type === 'ParenthesizedExpression') n = n.expression; return n; }
function nkey(n) { return JSON.stringify(bare(n), (k, v) => (k === 'start' || k === 'end' || k === 'loc' || k === 'raw' ? undefined : v && v.type === 'ParenthesizedExpression' ? bare(v) : v)); }
// (double)a -> a
function unNum(n) { n = bare(n); return n && n.type === 'CallExpression' && n.arguments.length === 1 && n.callee.type === 'Identifier' && n.callee.name === 'Number' ? bare(n.arguments[0]) : n; }
const callName = n => { n = bare(n); return n && n.type === 'CallExpression' ? calleeName(n) : ''; };
// zaokruživanje: 'a' polovice od nule (C round, pseudokod round), 'e' na parni broj (Python round, C# Math.Round, rint),
// 'u' prema gore (Java i JS Math.round, floor(x + 0.5))
const isHalf = n => { n = bare(n); return n && n.type === 'Literal' && n.value === 0.5; };
function roundCore(n) {
  n = bare(n); if (!n) return null;
  if (n.type === 'ConditionalExpression') { // JS: (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x))
    const t = bare(n.test), c = bare(n.consequent), al = bare(n.alternate);
    if (t.type === 'BinaryExpression' && /^===?$/.test(t.operator) && isHalf(t.right) && callName(t.left) === 'abs') {
      const m = bare(bare(t.left).arguments[0]);
      if (m && m.type === 'BinaryExpression' && m.operator === '%' && bare(m.right).value === 1 && callName(al) === '__rup' && nkey(bare(al).arguments[0]) === nkey(m.left)
        && c.type === 'BinaryExpression' && c.operator === '*' && bare(c.left).value === 2 && callName(c.right) === '__rup') {
        const h = bare(bare(c.right).arguments[0]);
        if (h.type === 'BinaryExpression' && h.operator === '/' && bare(h.right).value === 2 && nkey(h.left) === nkey(m.left)) return [m.left, 'e'];
      }
    }
    return null;
  }
  if (n.type !== 'CallExpression') return null;
  const name = calleeName(n), a = n.arguments;
  if (/^(trunc|__int)$/.test(name) && a.length === 1) {
    const y = bare(a[0]);
    if (y.type === 'BinaryExpression' && y.operator === '+') {
      const r = bare(y.right);
      if (r.type === 'BinaryExpression' && r.operator === '*' && isHalf(r.right) && /^(sign|signum)$/.test(callName(r.left)) && nkey(bare(r.left).arguments[0]) === nkey(y.left)) return [y.left, 'a'];
      if (callName(r) === 'copysign' && isHalf(r.arguments[0]) && nkey(r.arguments[1]) === nkey(y.left)) return [y.left, 'a'];
    }
    return roundCore(a[0]);
  }
  if (a.length === 1 && name === 'round') return [a[0], 'a'];
  if (a.length === 1 && /^(rint|nearbyint)$/.test(name)) return [a[0], 'e'];
  if (a.length === 1 && name === '__rup') return [a[0], 'u'];
  if (name === '__csround' && a.length === 1) return [a[0], 'e'];
  if (name === '__csround' && a.length === 2 && isAway(a[1])) return [a[0], 'a'];
  if (/^(floor|Floor)$/.test(name) && a.length === 1) { const y = bare(a[0]); if (y.type === 'BinaryExpression' && y.operator === '+' && isHalf(y.right)) return [y.left, 'u']; }
  return null;
}
function isAway(n) { n = bare(n); return n && n.type === 'MemberExpression' && !n.computed && n.property.name === 'AwayFromZero'; }
function isRound(n) {
  n = bare(n); if (!n) return null;
  if (n.type === 'CallExpression') {
    const name = calleeName(n), a = n.arguments;
    if (a.length === 2 && name === 'round') return { x: a[0], nd: a[1], k: 'a' };
    if (a.length === 2 && name === 'rint') return { x: a[0], nd: a[1], k: 'e' };
    if (name === '__csround' && (a.length === 3 || (a.length === 2 && !isAway(a[1])))) return { x: a[0], nd: a[1], k: a.length === 3 && isAway(a[2]) ? 'a' : 'e' };
  }
  if (n.type === 'BinaryExpression' && n.operator === '/') { // jezgra(x * 100) / 100
    const r = bare(n.right);
    if (r.type === 'Literal' && typeof r.value === 'number' && /^10+$/.test(String(r.value))) {
      const c = roundCore(n.left), m = c && bare(c[0]);
      if (m && m.type === 'BinaryExpression' && m.operator === '*' && bare(m.right).type === 'Literal' && bare(m.right).value === r.value) return { x: m.left, nd: String(r.value).length - 1, k: c[1] };
    }
    return null;
  }
  const c = roundCore(n);
  return c ? { x: c[0], k: c[1] } : null;
}
// ostatak: 't' kao u C-u (a % b, fmod), 'f' kao u Pythonu (prema dolje)
function isMod(n) {
  n = bare(n); if (!n) return false;
  if (n.type === 'BinaryExpression' && n.operator === '%') {
    const l = bare(n.left);
    if ((l.type === 'Literal' && typeof l.value === 'string') || l.type === 'TemplateLiteral') return false; // "…" % x

    if (l.type === 'BinaryExpression' && l.operator === '+' && nkey(l.right) === nkey(n.right)) {
      const m = isMod(l.left); if (m && m[2] === 't' && nkey(m[1]) === nkey(n.right)) return [m[0], m[1], 'f'];
    }
    return [n.left, n.right, 't'];
  }
  if (n.type !== 'CallExpression') return false;
  const name = calleeName(n), a = n.arguments;
  if (name === '__ci' && a.length === 1) return isMod(a[0]);
  if (name === '__pmod' && a.length === 2) return [a[0], a[1], 'f'];
  if (name === 'floorMod' && a.length === 2) return [a[0], a[1], 'f'];
  if (name === 'fmod' && a.length === 2) {
    const l = bare(a[0]);
    if (l.type === 'BinaryExpression' && l.operator === '+' && nkey(l.right) === nkey(a[1])) { const m = isMod(l.left); if (m && m[2] === 't' && nkey(m[1]) === nkey(a[1])) return [m[0], m[1], 'f']; }
    return [a[0], a[1], 't'];
  }
  if (/^(trunc|__int)$/.test(name) && a.length === 1 && callName(a[0]) === 'fmod') { const m = isMod(a[0]); if (m) return m; }
  return false;
}
// ponavljanje znaka ili teksta: __rep(x, n), "x".repeat(n), "x" * n → [x, n]
function isRep(n, env) {
  n = bare(n); if (!n) return null;
  if (n.type === 'BinaryExpression' && n.operator === '*') { const a = typeOf(n.left, env), b = typeOf(n.right, env); return a === 'string' ? [n.left, n.right] : b === 'string' ? [n.right, n.left] : null; }
  if (n.type !== 'CallExpression') return null;
  const c = calleeName(n);
  if (c === '__rep' && n.arguments.length === 2) return n.arguments;
  if (c !== '.repeat' || n.arguments.length !== 1) return null;
  let o = bare(n.callee.object); // String.valueOf(c).repeat(n)
  if (o.type === 'CallExpression' && o.arguments.length === 1 && /^(String|\.valueOf)$/.test(calleeName(o)) && typeOf(o.arguments[0], env) === 'char') o = o.arguments[0];
  return [o, n.arguments[0]];
}
function isDiv(n) {
  n = bare(n);
  if (!n || n.type !== 'CallExpression') return false;
  const name = calleeName(n);
  if (name === '__ci' && n.arguments.length === 1 && bare(n.arguments[0]).type === 'CallExpression') return isDiv(n.arguments[0]);
  if (name === 'floorDiv' && n.arguments.length === 2) return [n.arguments[0], n.arguments[1], 'f'];
  if ((name === 'trunc' || name === '__int') && n.arguments.length === 1 && /^(floor|Floor)$/.test(callName(n.arguments[0]))) { const d = isDiv(n.arguments[0]); if (d) return d; }
  if (name === 'Floor' && n.arguments.length === 1) { let a = bare(n.arguments[0]); if (a.type === 'BinaryExpression' && a.operator === '/') return [unNum(a.left), unNum(a.right), 'f']; }
  // DIV / cjelobrojno dijeljenje kao u C-u: odsijecanje (trunc); Python // : zaokruživanje prema dolje (floor)
  if ((name === '__div' || name === '__fdiv') && n.arguments.length === 2) return [n.arguments[0], n.arguments[1], name === '__fdiv' ? 'f' : 't'];
  if (name === '__ci' && n.arguments.length === 1 && n.arguments[0].type === 'BinaryExpression' && n.arguments[0].operator === '/') return [n.arguments[0].left, n.arguments[0].right, 't'];
  if ((name === 'trunc' || name === 'floor' || name === '__int') && n.arguments.length === 1) {
    let a = n.arguments[0];
    while (a.type === 'ParenthesizedExpression') a = a.expression;
    if (a.type === 'BinaryExpression' && a.operator === '/') return [unNum(a.left), unNum(a.right), name === 'floor' ? 'f' : 't'];
  }
  return false;
}
// eksponent koji je sigurno >= 0 (cijeli ** takav eksponent je cijeli broj, inače realan kao u Pythonu)
const nonNeg = e => { const b = bare(e); return b.type === 'Literal' && typeof b.value === 'number' && b.value >= 0; };
const intPow = (n, env) => /^(int|char)$/.test(typeOf(n.left, env) || 'int') && /^(int|char)$/.test(typeOf(n.right, env) || 'int') && nonNeg(n.right);
// znak u jednostrukim navodnicima kao član n-torke ostaje znak
const chArg = q => q.type === 'Literal' && typeof q.value === 'string' && q.value.length === 1 && (q.zbCh || /^'/.test(q.raw || '')) && /^(?:cpp|c|java|cs|pseudo)$/.test(SRCL);
// C i C++: (a + b) / 2, f(a) / 2 s cijelim operandima je cjelobrojno dijeljenje
function cInt(n, env) {
  n = bare(n); if (!n) return false;
  if (n.type === 'BinaryExpression') return /^(?:[-+*/%&|^]|<<|>>)$/.test(n.operator) && cInt(n.left, env) && cInt(n.right, env);
  if (n.type === 'ConditionalExpression') return cInt(n.consequent, env) && cInt(n.alternate, env);
  if (n.type === 'UnaryExpression') return /^[-+]$/.test(n.operator) && cInt(n.argument, env);
  if (n.type === 'CallExpression' && /^(?:floor|ceil|round|rint|pow|sqrt|fabs|cbrt)$/.test(callName(n) || calleeName(n) || '')) return false;
  return /^(?:int|char)$/.test(typeOf(n, env) || '');
}
// (a / b) / c i a % b / c: pretvorba (double) vrijedi za cijeli lijevi operand
const cDiv0 = n => { n = bare(n); return !!n && (!!isDiv(n) || n.type === 'BinaryExpression' && /^[*\/%]$/.test(n.operator)); };
// Python: not a < b je not (a < b)
function pyNot(e) {
  const T = [...e.matchAll(/(?<![\w.])not\b(?!\s*in\b)\s*/g)].filter(m => !/\bis\s*$/.test(e.slice(0, m.index))).reverse();
  for (const m of T) {
    const s = m.index + m[0].length; let d = 0, i = s;
    for (; i < e.length; i++) { const c = e[i]; if (/[([{]/.test(c)) d++; else if (/[)\]}]/.test(c)) { if (!d) break; d--; } else if (!d && (/[,;]/.test(c) || c === ':' && e[i + 1] !== '=' || /\s/.test(e[i - 1] || ' ') && /^(?:and|or|if|else|for)\b/.test(e.slice(i)))) break; }
    const x = e.slice(s, i).trimEnd(), one = /^[\w.\u0001]*(?:\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)|\[[^\[\]]*\])*$/.test(x);
    if (x && !one) e = e.slice(0, m.index) + '!(' + x + ')' + e.slice(s + x.length);
  }
  return e;
}
// Python: a & b == c je (a & b) == c
function pyBit(e) {
  if (!/[&|^]/.test(e) || !/[<>]|[=!]=/.test(e)) return e;
  let o = '', i = 0;
  while (i < e.length) {
    if (!'([{'.includes(e[i])) { o += e[i++]; continue; }
    let d = 0, j = i; for (; j < e.length; j++) { if ('([{'.includes(e[j])) d++; else if (')]}'.includes(e[j]) && !--d) break; }
    o += e[i] + pyBit(e.slice(i + 1, j)) + (e[j] || ''); i = j + 1;
  }
  // članovi na vanjskoj razini između usporedbi i logičkih operatora
  const P = [], CMP = /(?:[=!<>]=|<(?!<)|>(?!>))/y, SEP = /(?:,|;|:|(?:[-+*\/%&|^]|\/\/|\*\*|<<|>>)?=|\b(?:and|or|not|if|else|for|in|is|return)\b)/y; let d = 0, k = 0, B = false;
  for (let j = 0; j < o.length; j++) {
    const c = o[j]; if ('([{'.includes(c)) { d++; continue; } if (')]}'.includes(c)) { d--; continue; } if (d) continue; if (/[&|^]/.test(c) && o[j + 1] !== '=') { B = true; continue; }
    if (/^(?:<<|>>)(?!=)/.test(o.slice(j, j + 3))) { j++; continue; }
    CMP.lastIndex = SEP.lastIndex = j; const q = CMP.exec(o), m = q || SEP.exec(o); if (!m) continue;
    P.push([o.slice(k, j), B, 0], [m[0], !!q]); B = false; j += m[0].length - 1; k = j + 1;
  }
  P.push([o.slice(k), B, 0]);
  return P.map((x, n) => x.length === 3 && x[1] && (P[n - 1] && P[n - 1][1] || P[n + 1] && P[n + 1][1]) ? /^\s*/.exec(x[0])[0] + '(' + x[0].trim() + ')' + /\s*$/.exec(x[0])[0] : x[0]).join('');
}
const cDiv = (n, env) => !n.real && /^(?:c|cpp)$/.test(SRCL) && cInt(n.left, env) && cInt(n.right, env);
function typeOf(n, env) {
  if (!n) return undefined;
  switch (n.type) {
    case 'Literal':
      if (typeof n.value === 'number') return Number.isInteger(n.value) && !/[.eE]/.test(n.raw) ? 'int' : 'double';
      if (typeof n.value === 'string') return n.zbCh ? 'char' : 'string';
      if (typeof n.value === 'boolean') return 'bool';
      return undefined;
    case 'TemplateLiteral': return 'string';
    case 'ArrowFunctionExpression': case 'FunctionExpression': return 'lambda';
    case 'Identifier': { const t = env && env.get(n.name) || (DEFT && DEFT.v.get(n.name)); return t && t.startsWith('ref:') ? t.slice(4) : t; }
    case 'ParenthesizedExpression': return typeOf(n.expression, env);
    case 'BinaryExpression': {
      const op = n.operator;
      if (op === '%' && isMod(n)) { const md = isMod(n); const a = typeOf(md[0], env) || 'int', b = typeOf(md[1], env) || 'int'; return join(a === 'char' ? 'int' : a, b === 'char' ? 'int' : b); }
      if (/^(==|!=|===|!==|<|>|<=|>=)$/.test(op)) return 'bool';
      const a = typeOf(n.left, env) || 'int', b = typeOf(n.right, env) || 'int';
      if (op === '*' && (a === 'string' || b === 'string')) return 'string';
      if (op === '+' && (a === 'string' || b === 'string')) return 'string';
      if (op === '/') return cDiv(n, env) ? 'int' : 'double';
      if (op === '**' && !intPow(n, env)) return 'double';
      return join(a === 'char' ? 'int' : a, b === 'char' ? 'int' : b);
    }
    case 'LogicalExpression': return 'bool';
    case 'UnaryExpression': return n.operator === '!' ? 'bool' : typeOf(n.argument, env);
    case 'UpdateExpression': return 'int';
    case 'AssignmentExpression': return typeOf(n.right, env);
    case 'ConditionalExpression': return join(typeOf(n.consequent, env), typeOf(n.alternate, env));
    case 'ArrayExpression': return 'arr:' + (n.elements.reduce((t, e) => join(t, typeOf(e, env)), undefined) || 'int');
    case 'MemberExpression':
      if (!n.computed && n.property.name === 'length') return 'int';
      if (n.computed) {
        const t = typeOf(n.object, env), p = bare(n.property);
        if (isTup(t)) return p.type === 'Literal' && typeof p.value === 'number' ? tupEls(t)[p.value] : undefined;
        return t && t.startsWith('arr:') ? t.slice(4) : t === 'string' ? 'char' : undefined;
      }
      { const t = stOf(typeOf(n.object, env)); if (t) { const f = STRUCTS.get(t).fields.find(x => x.n === n.property.name); return f ? f.t : undefined; } }
      return undefined;
    case 'CallExpression': {
      const h = inputHint(n);
      if (h !== null) return HINT[h];
      { const md = isMod(n); if (md) return join(typeOf(md[0], env) || 'int', typeOf(md[1], env) || 'int'); }
      { const d = isDiv(n); if (d) return d[2] === 'f' && !(/^(int|char)$/.test(typeOf(d[0], env) || 'int') && /^(int|char)$/.test(typeOf(d[1], env) || 'int')) ? 'double' : 'int'; }
      const name = calleeName(n);
      if (DEFT && DEFT.f.has(name)) return DEFT.f.get(name) || n.arguments.reduce((t, a) => join(t, typeOf(a, env)), undefined);
      if (name === '__rep' || name === '.repeat') return 'string';
      if (name === '__lg') return 'int';
      if (SIZEOF.test(name)) return 'int';
      if (name === '__tup') return mkTup(n.arguments.map(a => (chArg(bare(a)) ? 'char' : typeOf(a, env) || 'int')));
      if (name === '__new' && n.arguments[0] && n.arguments[0].type === 'Literal') return 'st:' + n.arguments[0].value;
      if (name === '__copy') return typeOf(n.arguments[0], env);
      if (name === '__cmp3' || name === '.compare' || name === '.compareTo' || name === '.CompareTo' || name === '.localeCompare') return 'int';
      if (/^z[ftildcn]a\d+$/.test(name || '')) return { f: 'string', t: 'string', d: 'double', c: 'char' }[name[1]] || 'int';
      if (name === '__arr') return 'arr:'.repeat(Math.max(1, n.arguments.length - 1)) + (typeOf(n.arguments[0], env) || 'int');
      if (name === '__init') return typeOf(n.arguments[0], env);
      { const rn = isRound(n); if (rn) return rn.nd === undefined && !(TGTL === 'c' && /^(?:c|cpp)$/.test(SRCL) && !/^__(?:ci|int)$/.test(name)) ? 'int' : 'double'; }
      if (TGTL === 'c' && /^(?:c|cpp)$/.test(SRCL) && /^(?:trunc|floor|ceil|round)$/.test(name) && n.callee.type === 'Identifier') return 'double';
      if (/^(trunc|floor|ceil|round|parseInt|__int|__ci)$/.test(name)) return 'int';
      // pokazivači: &a, *p, *p = e, referenca
      if (name === '__addr') return 'ptr:' + (typeOf(n.arguments[0], env) || 'int');
      if (name === '__ref') return 'ref:' + (typeOf(n.arguments[0], env) || 'int');
      if (name === '__deref') { const t = typeOf(n.arguments[0], env) || ''; return /^ptr:/.test(t) ? t.slice(4) : 'int'; }
      if (name === '__store') return typeOf(n.arguments[1], env);
      if (DBLF.has(name) || name === 'Number' || name === 'parseFloat') return 'double';
      // min(a) nad poljem: tip elementa
      if (/^(min|max)$/.test(name) && n.arguments.length === 1) { const a = n.arguments[0].type === 'SpreadElement' ? n.arguments[0].argument : n.arguments[0], t = typeOf(a, env) || ''; if (/^arr:/.test(t)) return t.slice(4); }
      if (/^(abs|min|max|sqr)$/.test(name)) return n.arguments.reduce((t, a) => join(t, typeOf(a, env)), undefined);
      if (name === 'String' || name === '.toFixed' || name === '__fmt' || name === '__wid') return 'string';
      if (name === '.fromCharCode' || name === '.charAt' || name === '__chr') return 'char';
      if (name === 'Boolean') return 'bool';
      if (env.get('fn:' + name) === 'T' && env.has('tpl:' + name)) return typeOf(n.arguments[env.get('tpl:' + name)], env);
      if (env.has('fn:' + name)) return env.get('fn:' + name);
      return undefined;
    }
  }
  return undefined;
}
function walk(n, f, inFn) {
  if (!n || typeof n.type !== 'string') return;
  if (f(n) === false) return;
  for (const k in n) {
    if (k === 'loc') continue;
    const c = n[k];
    if (Array.isArray(c)) c.forEach(x => walk(x, f)); else if (c && typeof c.type === 'string') walk(c, f);
  }
}
const isFn = n => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);

// declarations become assignments; a declaration without a value only declares
function normalize(stmts) {
  const out = [];
  for (const s of stmts) {
    if (s.type === 'VariableDeclaration') {
      for (const d of s.declarations) {
        if (!d.init || (d.id.type !== 'Identifier' && d.id.type !== 'ArrayPattern')) continue;
        if (d.init.type === 'Identifier' && d.init.name === '__scanner') continue;
        out.push({ type: 'ExpressionStatement', start: d.start, end: d.end, expression: { type: 'AssignmentExpression', operator: '=', left: d.id, right: d.init, start: d.start, end: d.end } });
      }
      continue;
    }
    if (s.type === 'EmptyStatement') continue;
    if (s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression' && calleeName(s.expression) === 'main') continue;
    out.push(s);
  }
  return out;
}
let FIXED = new Set(); // declared variables whose type does not change
let SDEEP = false; // JavaScript: ugniježđeni let/const također određuju tip
function scope(stmts, seed, params = [], deep = SDEEP) {
  const env = new Map(seed);
  for (const p of params) if (!env.has(p)) env.set(p, undefined);
  const names = [], seen = new Set(params);
  const add = n => { if (!seen.has(n)) { seen.add(n); names.push(n); } };
  const assigns = [];
  const forOfVars = new Set(), forOfLoops = [];
  stmts.forEach(st => walk(st, n => {
    if (isFn(n)) return false;
    if (n.type === 'ForOfStatement') { forOfLoops.push(n); if (n.left.type === 'VariableDeclaration') n.left.declarations.forEach(d => forOfVars.add(d)); }
    if (n.type === 'AssignmentExpression') { assigns.push(n); if (n.left.type === 'Identifier') add(n.left.name); if (n.left.type === 'ArrayPattern') n.left.elements.forEach(e => e && e.type === 'Identifier' && add(e.name)); }
    if (n.type === 'UpdateExpression' && n.argument.type === 'Identifier') add(n.argument.name);
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === '__addr' && n.arguments[0] && n.arguments[0].type === 'Identifier') add(n.arguments[0].name);
    if (n.type === 'ForOfStatement' && n.left.type === 'Identifier') add(n.left.name);
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && !forOfVars.has(n)) { add(n.id.name); if (deep && n.init) assigns.push({ operator: '=', left: n.id, right: n.init }); }
  }));
  // the variable of a for-each loop gets the element type of the array
  const foV = new Set(), foT = () => forOfLoops.forEach(n => {
    const v = n.left.type === 'VariableDeclaration' ? n.left.declarations[0].id.name : n.left.name;
    if (!env.get(v) || foV.has(v)) { foV.add(v); const t = typeOf(n.right, env); env.set(v, t && t.startsWith('arr:') ? t.slice(4) : t === 'string' ? 'char' : 'int'); }
  });
  foT();
  for (let k = 0; k < 4; k++, foT()) for (const a of assigns) {
    const t = typeOf(a.right, env);
    if (a.left.type === 'Identifier') {
      const cur = env.get(a.left.name);
      if (FIXED.has(a.left.name) && cur) continue;
      if (cur === 'T' && /^(int|double)$/.test(t || '')) continue;
      if (a.operator === '/=' && cur === 'int') continue;
      env.set(a.left.name, join(cur, a.operator === '+=' && cur === 'string' ? 'string' : t));
    } else if (a.left.type === 'ArrayPattern') {
      // [x, y] = n-torka: svaka varijabla dobiva tip svog elementa
      const els = isTup(t) ? tupEls(t) : [];
      a.left.elements.forEach((e, i) => { if (e && e.type === 'Identifier' && !(FIXED.has(e.name) && env.get(e.name))) env.set(e.name, join(env.get(e.name), els[i])); });
    } else if (a.left.type === 'MemberExpression' && a.left.computed && a.left.object.type === 'Identifier' && isTup((env.get(a.left.object.name) || '').replace(/^ref:/, ''))) {
      continue;
    } else if (a.left.type === 'MemberExpression' && a.left.computed && a.left.object.type === 'Identifier') {
      const o = a.left.object.name, cur = env.get(o);
      if (cur === 'string') continue; // s[0] = 'H': znak u tekstu
      env.set(o, 'arr:' + join(cur && cur.startsWith('arr:') ? cur.slice(4) : undefined, t || 'int'));
    } else if (a.left.type === 'MemberExpression' && a.left.computed && t && /^[-+*]?=$/.test(a.operator)) {
      // m[i][j] = "x": tip elementa višedimenzionalnog polja
      let q = a.left, k = 0; while (q.type === 'MemberExpression' && q.computed) { q = q.object; k++; }
      const cur = q.type === 'Identifier' ? env.get(q.name) || '' : '', pre = 'arr:'.repeat(k);
      if (cur.startsWith(pre) && /^(?:int|double|bool|char|string)$/.test(cur.slice(pre.length)) && /^(?:int|double|bool|char|string)$/.test(t) && !FIXED.has(q.name)) env.set(q.name, pre + join(cur.slice(pre.length), t));
    }
  }
  // variables that only live in a for header (declared there in C, C++, Java, JS)
  const forOnly = new Set();
  const ranges = {};
  stmts.forEach(st => walk(st, n => {
    if (isFn(n)) return false;
    if (n.type === 'ForStatement' && n.init && n.init.type === 'AssignmentExpression' && n.init.left.type === 'Identifier') (ranges[n.init.left.name] = ranges[n.init.left.name] || []).push([n.start, n.end]);
    // for (int i = 0; …) iz C-a, C++-a, Jave i C#-a
    if (n.type === 'ForStatement' && n.init && n.init.type === 'VariableDeclaration' && n.init.declarations.length === 1 && n.init.declarations[0].id.type === 'Identifier') (ranges[n.init.declarations[0].id.name] = ranges[n.init.declarations[0].id.name] || []).push([n.start, n.end]);
    // petlja po elementima sama deklarira svoju varijablu (for (int x : a), foreach, for x in a)
    if (n.type === 'ForOfStatement') { const v = n.left.type === 'VariableDeclaration' ? n.left.declarations[0].id.name : n.left.type === 'Identifier' ? n.left.name : null; if (v) (ranges[v] = ranges[v] || []).push([n.start, n.end]); }
  }));
  for (const v in ranges) {
    let ok = true;
    stmts.forEach(st => walk(st, n => { if (n.type === 'Identifier' && n.name === v && !ranges[v].some(([a, b]) => n.start >= a && n.end <= b)) ok = false; }));
    if (ok) forOnly.add(v);
  }
  const type = n => { const t = env.get(n); return t || 'int'; };
  return { env, names, type, forOnly };
}

/* ---------- printing ---------- */
// a print becomes items: {lit}, {node, fmt}, {sep} (a space between arguments), plus whether it ends the line
let PRINT_TO = '';
function printItems(call, env) {
  const name = calleeName(call), args = call.arguments, items = [];
  const split = n => {
    if (n.type === 'Literal' && typeof n.value === 'string') return [{ lit: n.value }];
    if (n.type === 'TemplateLiteral') {
      const r = [];
      n.quasis.forEach((q, i) => { if (q.value.cooked) r.push({ lit: q.value.cooked }); if (n.expressions[i]) r.push(...split(n.expressions[i])); });
      return r;
    }
    if (n.type === 'ParenthesizedExpression') return split(n.expression);
    // par / n-torka se ispisuje kao u Pythonu: (1, 'ana')
    const tt = PRINT_TO !== 'py' && PRINT_TO !== 'pseudo' && typeOf(n, env);
    if (isTup(tt)) {
      const r = [{ lit: '(' }];
      tupEls(tt).forEach((e, i) => {
        if (i) r.push({ lit: ', ' });
        const el = { type: 'MemberExpression', computed: true, object: n, property: { type: 'Literal', value: i, raw: String(i) } };
        if (e === 'string') r.push({ lit: "'" }, ...split(el), { lit: "'" }); else r.push(...split(el));
      });
      if (tupEls(tt).length === 1) r.push({ lit: ',' });
      r.push({ lit: ')' });
      return r;
    }
    if (n.type === 'CallExpression' && calleeName(n) === '__wid') { const [x, w, d, c] = n.arguments, q = split(x), o = q.length === 1 && q[0].node && !q[0].wid ? q[0] : { node: x }; return [{ ...o, wid: w, dir: d.value, fill: c ? c.value : ' ' }]; }
    if (n.type === 'CallExpression' && calleeName(n) === '.toFixed' && n.arguments.length === 1 && n.arguments[0].type === 'Literal') return [{ node: n.callee.object, prec: n.arguments[0].value }];
    if (n.type === 'CallExpression' && calleeName(n) === 'String' && n.arguments.length === 1) return split(n.arguments[0]);
    if (n.type === 'BinaryExpression' && n.operator === '+' && typeOf(n, env) === 'string') return [...split(n.left), ...split(n.right)];
    return [{ node: n }];
  };
  if (name === '__ispis') args.forEach(a => items.push(...split(a))); // ispis: dijelovi jedan do drugoga
  else if (name === '__izlaz') {
    // izlaz: razmak između dijelova samo ako ga tekst već nema
    args.forEach((a, i) => {
      const part = split(a), prev = items[items.length - 1], first = part[0];
      const spaced = (prev && prev.lit !== undefined && /\s$/.test(prev.lit)) || (first && first.lit !== undefined && /^\s/.test(first.lit));
      if (i && !spaced) items.push({ sep: true });
      items.push(...part);
    });
    if (name === '__izlaz') items.push({ lit: '\n' });
  } else if (name === 'console.log') {
    args.forEach((a, i) => { if (i) items.push({ sep: true }); items.push(...split(a)); });
    items.push({ lit: '\n' });
  } else if (name === '__println') { args.forEach(a => items.push(...split(a))); items.push({ lit: '\n' }); }
  else if (name === '__print') {
    let fx = -1;
    args.forEach(a => {
      if (a.type === 'CallExpression' && calleeName(a) === '__fx') { const v = a.arguments[0]; fx = v.type === 'Literal' ? v.value : -1; return; }
      const q = split(a); if (fx >= 0) q.forEach(x => { if (x.node && x.prec === undefined && typeOf(x.node, env) === 'double') x.prec = fx; }); items.push(...q);
    });
  }
  else if (name === '__printf' && args[0] && args[0].type === 'Literal') {
    let k = 1, last = 0;
    const f = args[0].value;
    for (const m of f.matchAll(/%([-+ 0#]*)(\d+)?(?:\.(\d+))?(l{0,2}[dfsciuxXeEgGn%]|lf)/g)) {
      if (m.index > last) items.push({ lit: f.slice(last, m.index) });
      last = m.index + m[0].length;
      const c = m[4].replace(/^l+/, '');
      if (c === '%') items.push({ lit: '%' });
      else if (c === 'n') items.push({ lit: '\n' });
      else if (args[k] && c === 's' && !m[2] && bare(args[k]).type === 'CallExpression' && calleeName(bare(args[k])) === '__wid') items.push(...split(bare(args[k++])));
      else if (args[k]) items.push({ node: args[k++], prec: m[3] !== undefined && /[feEgG]/.test(c) ? +m[3] : undefined, ...(m[2] ? { wid: { type: 'Literal', value: +m[2], raw: m[2] }, dir: /-/.test(m[1]) ? 'l' : 'r', fill: /0/.test(m[1]) && !/-/.test(m[1]) ? '0' : ' ' } : {}) });
    }
    if (last < f.length) items.push({ lit: f.slice(last) });
  } else return null;
  // merge neighbouring literals, then cut off the final newline
  const merged = [];
  for (const it of items) {
    const p = merged[merged.length - 1];
    if (it.lit !== undefined && p && p.lit !== undefined) p.lit += it.lit;
    else if (it.lit !== '') merged.push({ ...it });
  }
  let nl = false;
  const last = merged[merged.length - 1];
  if (last && last.lit !== undefined && last.lit.endsWith('\n')) { nl = true; last.lit = last.lit.slice(0, -1); if (!last.lit) merged.pop(); }
  return { items: merged, nl, spaced: merged.some(i => i.sep) };
}
function isPrint(st) {
  return st.type === 'ExpressionStatement' && st.expression.type === 'CallExpression' &&
    /^(console\.log|__izlaz|__ispis|__println|__print|__printf)$/.test(calleeName(st.expression));
}
function inputTarget(st) {
  // unos preko pokazivača: *p = ulaz
  if (st.type === 'ExpressionStatement' && st.expression.type === 'CallExpression' && calleeName(st.expression) === '__store' && st.expression.arguments.length === 2) {
    const [p, e] = st.expression.arguments, h = inputHint(e);
    return h === null ? null : { left: { type: 'CallExpression', callee: { type: 'Identifier', name: '__deref' }, arguments: [p], start: p.start, end: p.end }, hint: h, prompt: inputPrompt(e) };
  }
  if (st.type !== 'ExpressionStatement' || st.expression.type !== 'AssignmentExpression' || st.expression.operator !== '=') return null;
  const h = inputHint(st.expression.right);
  return h === null ? null : { left: st.expression.left, hint: h, prompt: inputPrompt(st.expression.right) };
}
// tekst u input("...") / prompt("...")
function inputPrompt(n) {
  if (!n || n.type !== 'CallExpression') return null;
  const name = calleeName(n);
  if (name === '__in') return n.arguments[1] || null;
  if (/^(prompt|readline|input)$/.test(name)) return n.arguments[0] || null;
  if (/^(Number|parseInt|parseFloat|String)$/.test(name)) return inputPrompt(n.arguments[0]);
  return null;
}

/* ---------- targets ---------- */
const PREC = { '||': 4, '&&': 5, '==': 9, '!=': 9, '===': 9, '!==': 9, '<': 10, '>': 10, '<=': 10, '>=': 10, '+': 13, '-': 13, '*': 14, '/': 14, '%': 14, '**': 15, '<<': 12, '>>': 12, '>>>': 12, '&': 8, '^': 7, '|': 6 };
// Python: bitovni operatori vežu jače od usporedbi (a & 1 == 0 je a & (1 == 0) samo u C-u, C++-u, Javi, JS-u i C#-u)
const PPY = { '&': 11.8, '^': 11.5, '|': 11.2 };
const quote = v => JSON.stringify(v);

function makeTarget(lang) {
  const C = lang === 'c', CPP = lang === 'cpp', JAVA = lang === 'java', PY = lang === 'py', JS = lang === 'js', PS = lang === 'pseudo', CS = lang === 'cs';
  const CLIKE = C || CPP || JAVA || CS;
  const need = new Set();
  const T = { lang, need };
  const noTup = () => { throw new Error('C nema parove ni n-torke (pair, tuple), pa se ovaj program ne može prevesti'); };
  const BOXN = { int: 'Integer', double: 'Double', bool: 'Boolean', char: 'Character', string: 'String' };
  T.typeName = t => {
    if (isTup(t)) {
      const els = tupEls(t);
      if (C) noTup();
      if (PS) return (els.length === 2 ? 'par<' : 'ntorka<') + els.map(T.typeName).join(', ') + '>';
      if (CPP) { if (els.length !== 2) need.add('tuple'); if (els.includes('string')) need.add('cppstring'); return (els.length === 2 ? 'pair<' : 'tuple<') + els.map(T.typeName).join(', ') + '>'; }
      if (CS) return els.length === 1 ? 'Tuple<' + T.typeName(els[0]) + '>' : '(' + els.map(T.typeName).join(', ') + ')';
      if (JAVA) {
        if (els.length !== 2) throw new Error('Java nema n-torke s ' + els.length + ' člana (ima samo par SimpleEntry), pa se ovaj program ne može prevesti');
        need.add('pair'); return 'SimpleEntry<' + els.map(e => isTup(e) ? T.typeName(e) : BOXN[e] || 'Integer').join(', ') + '>';
      }
      return '';
    }
    if (/^st:/.test(t || '')) return PY || JS ? '' : t.slice(3);
    if (PS) return t === 'double' ? 'decimalni' : t === 'string' ? 'znakovi' : t === 'char' ? 'znak' : t === 'bool' ? 'logički' : 'cijeli';
    if (t === 'double') return 'double';
    if (t === 'string') return JAVA ? 'String' : CPP || CS ? 'string' : 'char';
    if (t === 'bool') { if (C) need.add('stdbool'); return JAVA ? 'boolean' : 'bool'; }
    if (t === 'char') return 'char';
    if (t === 'T' && CPP) return 'T';
    return 'int';
  };
  T.math = (name, args) => {
    if (name === 'sqr') return { s: '(' + args[0] + ' * ' + args[0] + ')', p: 20 };
    if (name === 'rand' || name === 'random') {
      if (PY) { need.add('random'); return { s: 'random.random()', p: 20 }; }
      if (CS) return { s: name === 'rand' ? 'new Random().Next(32768)' : 'new Random().NextDouble()', p: 20 };
      return { s: JAVA ? 'Math.random()' : JS ? 'Math.random()' : PS ? 'rand()' : 'rand()', p: 20 };
    }
    if (name === 'fabs') name = 'abs';
    if (PY) {
      if (/^(abs|min|max|round)$/.test(name)) return { s: name + '(' + args.join(', ') + ')', p: 20 };
      if (name === 'trunc') return { s: 'int(' + args[0] + ')', p: 20 };
      need.add('math'); return { s: 'math.' + name + '(' + args.join(', ') + ')', p: 20 };
    }
    if (CS) {
      const cn = { ceil: 'Ceiling', trunc: 'Truncate' }[name] || name[0].toUpperCase() + name.slice(1);
      return { s: 'Math.' + cn + '(' + args.join(', ') + ')', p: 20 };
    }
    if (JAVA || JS) return { s: 'Math.' + name + '(' + args.join(', ') + ')', p: 20 };
    // C nema min ni max: (a < b ? a : b)
    if (C && (name === 'min' || name === 'max') && args.length === 2) { if (/\+\+|--|\w\(/.test(args.join(' '))) { need.add('math'); return { s: '(int)f' + name + '(' + args.join(', ') + ')', p: 15 }; } const w = x => (/^[\w.\[\]]+$/.test(x) ? x : '(' + x + ')'); return { s: '(' + w(args[0]) + (name === 'min' ? ' < ' : ' > ') + w(args[1]) + ' ? ' + w(args[0]) + ' : ' + w(args[1]) + ')', p: 20 }; }
    if (C || CPP) { need.add('math'); if (C && name === 'abs') name = 'fabs'; }
    return { s: name + '(' + args.join(', ') + ')', p: 20 };
  };
  T.lit = n => {
    if (typeof n.value === 'string') return quote(n.value);
    if (typeof n.value === 'boolean') return PY ? (n.value ? 'True' : 'False') : PS ? (n.value ? 'istina' : 'laž') : C ? (need.add('stdbool'), String(n.value)) : String(n.value);
    if (n.value === null) return PY ? 'None' : JAVA || JS || CS ? 'null' : '0';
    return n.raw;
  };
  return T;
}

/* ---------- switch ---------- */
// break koji pripada switchu, naredbe iza kojih se ne propada u sljedeći slučaj
const swList = n => (!n ? [] : Array.isArray(n) ? n : n.type === 'BlockStatement' ? n.body : [n]);
const swHasB = n => swList(n).some(s => s.type === 'BreakStatement' || (s.type === 'IfStatement' ? swHasB(s.consequent) || swHasB(s.alternate) : s.type === 'BlockStatement' && swHasB(s)));
const swEnds = n => { const s = swList(n).filter(x => x.type !== 'EmptyStatement').slice(-1)[0]; return !!s && (/^(Break|Return|Continue)Statement$/.test(s.type) || s.type === 'BlockStatement' && swEnds(s) || s.type === 'IfStatement' && !!s.alternate && swEnds(s.consequent) && swEnds(s.alternate)); };
const swNot = t => { const b = bare(t), I = { '==': '!=', '!=': '==', '===': '!==', '!==': '===', '<': '>=', '>': '<=', '<=': '>', '>=': '<' }; return b.type === 'BinaryExpression' && I[b.operator] ? { ...b, operator: I[b.operator] } : b.type === 'UnaryExpression' && b.operator === '!' ? b.argument : { type: 'UnaryExpression', operator: '!', prefix: true, argument: t, start: t.start, end: t.end }; };
function swCut(L) {
  const o = [], bl = (b, n) => ({ type: 'BlockStatement', body: b, start: n.start, end: n.end });
  for (let k = 0; k < L.length; k++) {
    const s = L[k], rest = L.slice(k + 1);
    if (s.type === 'BreakStatement') return o;
    if (/^(Return|Continue)Statement$/.test(s.type)) { o.push(s); return o; }
    if (s.type === 'BlockStatement') { if (swHasB(s) || swEnds(s)) return [...o, ...swCut([...s.body, ...rest])]; o.push(...s.body); continue; }
    if (s.type === 'IfStatement' && (swHasB(s.consequent) || swHasB(s.alternate))) {
      const a = swCut([...swList(s.consequent), ...rest]), e = swCut([...swList(s.alternate), ...rest]);
      if (a.length || !e.length) o.push({ ...s, consequent: bl(a, s), alternate: e.length ? bl(e, s) : null }); else o.push({ ...s, test: swNot(s.test), consequent: bl(e, s), alternate: null });
      return o;
    }
    o.push(s);
  }
  return o;
}
// case 1, 2: (Java, C#) je isto što i case 1: case 2:
const swTests = c => (!c.test ? [] : bare(c.test).type === 'SequenceExpression' ? bare(c.test).expressions : [c.test]);
// switch → niz if / else if (Python, pseudokod; C i C++ kad se uspoređuje tekst; C# kad slučaj propada u sljedeći)
function swLow(st) {
  const G = []; let cur = null;
  for (const c of st.cases) { if (!cur) G.push(cur = { v: [], def: false, b: [], loc: c.loc }); if (c.test) cur.v.push(...swTests(c)); else cur.def = true; if (c.consequent.length) { cur.b = c.consequent; cur = null; } }
  const full = []; for (let k = G.length - 1; k >= 0; k--) full[k] = swEnds(G[k].b) || k === G.length - 1 ? G[k].b : [...G[k].b, ...full[k + 1]];
  G.forEach((g, k) => { g.o = swCut(full[k]); });
  const df = G.find(g => g.def), L = G.filter(g => !g.def && (g.o.length || df && df.o.length)), D = st.discriminant;
  let e = df && df.o.length ? { type: 'BlockStatement', body: df.o, start: st.start, end: st.end } : null;
  for (const g of L.reverse()) {
    const t = g.v.map(v => ({ type: 'BinaryExpression', operator: '==', left: bare(D), right: v, start: v.start, end: v.end })).reduce((a, b) => ({ type: 'LogicalExpression', operator: '||', left: a, right: b, start: a.start, end: b.end }));
    e = { type: 'IfStatement', test: t, consequent: { type: 'BlockStatement', body: g.o, start: st.start, end: st.end }, alternate: e, start: st.start, end: st.end };
  }
  return !e ? [] : e.type === 'BlockStatement' ? e.body.map((x, k) => (k ? x : { ...x })) : [{ ...e, loc: st.loc }];
}
function swPrep(ast, to, used) {
  const simple = d => /^(Identifier|Literal)$/.test(d.type) || d.type === 'MemberExpression' && !d.computed && simple(bare(d.object)) || d.type === 'MemberExpression' && d.computed && simple(bare(d.object)) && simple(bare(d.property));
  const go = L => {
    for (let i = 0; i < L.length; i++) {
      const s = L[i]; if (!s || typeof s !== 'object') continue;
      sub(s); if (s.type !== 'SwitchStatement') continue;
      const low = to === 'py' || to === 'pseudo' || to === 'cs' && s.cases.some((c, k) => k < s.cases.length - 1 && c.consequent.length && !swEnds(c.consequent));
      const txt = (to === 'c' || to === 'cpp') && s.cases.some(c => swTests(c).some(t => bare(t).type === 'Literal' && typeof bare(t).value === 'string'));
      const pre = [];
      if ((low || txt) && !simple(bare(s.discriminant))) {
        let n = 'izbor', k = 2; while (used.has(n)) n = 'izbor' + k++; used.add(n);
        const id = { type: 'Identifier', name: n, start: s.start, end: s.start };
        pre.push({ type: 'ExpressionStatement', start: s.start, end: s.start, loc: s.loc, expression: { type: 'AssignmentExpression', operator: '=', left: id, right: s.discriminant, start: s.start, end: s.start } });
        s.discriminant = id;
      }
      const r = [...pre, ...(low ? swLow(s) : [s])]; L.splice(i, 1, ...r); i += r.length - 1;
    }
  };
  const sub = n => {
    for (const k in n) {
      if (k === 'loc') continue; const c = n[k];
      if (Array.isArray(c)) { if (k === 'body' || k === 'consequent') go(c); else c.forEach(x => x && typeof x.type === 'string' && sub(x)); }
      else if (c && typeof c.type === 'string') {
        if (c.type === 'SwitchStatement') { const b = [c]; go(b); n[k] = b.length === 1 ? b[0] : { type: 'BlockStatement', body: b, start: c.start, end: c.end }; } else sub(c);
      }
    }
  };
  sub(ast);
}
// Python i pseudokod nemaju n++ unutar izraza: a[n++] = x → a[n] = x; n = n + 1   |   while (n-- > 0) { … } → while (n > 0) { n = n - 1; … } n = n - 1;
function lowUpd(ast) {
  const FN = /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/, sub = (n, f) => { for (const k in n) { if (k === 'loc') continue; const c = n[k]; if (Array.isArray(c)) { for (let i = 0; i < c.length; i++) if (c[i] && typeof c[i].type === 'string') c[i] = f(c[i]); } else if (c && typeof c.type === 'string') n[k] = f(c); } return n; };
  const has = n => { if (!n || FN.test(n.type)) return false; if (n.type === 'UpdateExpression') return true; let r = false; sub(n, c => { r = r || has(c); return c; }); return r; };
  const top = e => !e ? false : e.type === 'UpdateExpression' ? has(e.argument) : e.type === 'SequenceExpression' ? e.expressions.some(top) : has(e);
  const cl = n => (Array.isArray(n) ? n.map(cl) : n && typeof n === 'object' ? Object.fromEntries(Object.entries(n).filter(([k]) => k !== 'loc').map(([k, v]) => [k, cl(v)])) : n);
  const key = n => (n.type === 'Identifier' ? n.name : JSON.stringify(cl(n), (k, v) => (k === 'start' || k === 'end' ? undefined : v)));
  const bump = u => ({ type: 'ExpressionStatement', expression: { type: 'UpdateExpression', operator: u.operator, prefix: false, argument: cl(u.argument) } });
  const no = m => { throw new Error('++ ili -- ' + m + ' ne prevodi se; napiši to kao posebnu naredbu'); };
  // before: vrijednost se koristi iza promjene (return n++ → n = n + 1; return n - 1)
  // ++ iza &&, || ili ? : izvodi se samo ako se taj dio izraza računa → pomoćna varijabla i grananje
  const used = new Set(); walk(ast, n => { if (n.type === 'Identifier') used.add(n.name); });
  const fresh = b => { let n = b, k = 2; while (used.has(n)) n = b + k++; used.add(n); return n; }, id = n => ({ type: 'Identifier', name: n }), lit = v => ({ type: 'Literal', value: v, raw: String(v) }), asg = (n, v) => ({ type: 'ExpressionStatement', expression: { type: 'AssignmentExpression', operator: '=', left: id(n), right: v } });
  const dcl = (n, v) => ({ type: 'VariableDeclaration', kind: 'let', declarations: [{ type: 'VariableDeclarator', id: id(n), init: v }] }), iff = (t, a, b) => ({ type: 'IfStatement', test: t, consequent: { type: 'BlockStatement', body: a }, alternate: b ? { type: 'BlockStatement', body: b } : null }), neg = e => ({ type: 'UnaryExpression', operator: '!', prefix: true, argument: e });
  const condU = (n, c) => { if (!n || FN.test(n.type)) return false; if (n.type === 'UpdateExpression' && c) return true; if (n.type === 'LogicalExpression') return condU(n.left, c) || condU(n.right, true); if (n.type === 'ConditionalExpression') return condU(n.test, c) || condU(n.consequent, true) || condU(n.alternate, true); let r = false; sub(n, x => { r = r || condU(x, c); return x; }); return r; };
  const hard = e0 => {
    const pre = [], set = (v, f) => { const r = condU(v) ? hard(v) : low(v, false); return [...r.pre, f(r.e), ...r.post]; };
    const mods = n => { const r = new Set(); walk({ type: 'ExpressionStatement', expression: n }, x => { if (x.type === 'UpdateExpression') r.add(key(bare(x.argument))); else if (x.type === 'AssignmentExpression') r.add(key(bare(x.left))); }); return r; }, uses = (n, M) => { let r = false; walk({ type: 'ExpressionStatement', expression: n }, x => { if ((x.type === 'Identifier' || x.type === 'MemberExpression') && M.has(key(x))) r = true; }); return r; };
    const H = n => {
      if (!n || FN.test(n.type) || !has(n)) return n;
      if (n.type === 'UpdateExpression') { n.argument = H(n.argument); pre.push(bump(n)); return n.prefix ? n.argument : { type: 'BinaryExpression', operator: n.operator === '++' ? '-' : '+', left: n.argument, right: lit(1), start: n.start, end: n.end }; }
      if (n.type === 'LogicalExpression') {
        if (!has(n.right)) { n.left = H(n.left); return n; }
        const t = fresh('uvjet'); pre.push(...set(n.left, v => dcl(t, v)), iff(n.operator === '&&' ? id(t) : neg(id(t)), set(n.right, v => asg(t, v)))); return id(t);
      }
      if (n.type === 'ConditionalExpression') { n.test = H(n.test); if (!has(n.consequent) && !has(n.alternate)) return n; const t = fresh('rez'); pre.push({ type: 'VariableDeclaration', kind: 'let', declarations: [{ type: 'VariableDeclarator', id: id(t), init: null }] }, iff(n.test, set(n.consequent, v => asg(t, v)), set(n.alternate, v => asg(t, v)))); return id(t); }
      if (n.type === 'AssignmentExpression') { n.right = H(n.right); if (n.operator !== '=' || bare(n.left).type !== 'Identifier') n.left = H(n.left); return n; }
      const K = []; sub(n, x => { K.push(x); return x; }); const M = K.map(x => (has(x) ? mods(x) : new Set())); let i = 0;
      return sub(n, x => { const k = i++; if (n.type === 'MemberExpression' && !n.computed && k) return x; if (n.type === 'Property' && !k && !n.computed) return x; const v = H(x), L = new Set(M.slice(k + 1).flatMap(q => [...q])); if (!L.size || !uses(v, L)) return v; const t = fresh('prije'); pre.push(dcl(t, v)); return id(t); });
    };
    return { e: H(e0), pre, post: [] };
  };
  const low = (e, before) => { if (condU(e)) return hard(e); const c = cl(e); try { return low1(e, before); } catch (x) { if (!/više puta/.test(x.message)) throw x; return hard(c); } };
  const low1 = (e, before) => {
    const pre = [], post = [], seen = new Set();
    // ista varijabla više puta (x++ + ++x, x++ + x): računa se slijeva udesno s pomakom, a promjena se zapisuje jednom
    const ev = new Map(), dl = u => (u.operator === '++' ? 1 : -1);
    (function scan(n, cond) {
      if (!n || FN.test(n.type)) return; const E1 = (k, x) => { if (!ev.has(k)) ev.set(k, []); ev.get(k).push(x); };
      if (n.type === 'UpdateExpression') { sub(n.argument, c => (scan(c, cond), c)); E1(key(n.argument), { u: n, cond }); return; }
      if (n.type === 'AssignmentExpression') { scan(n.right, cond); if (n.operator === '=' && bare(n.left).type === 'Identifier') return; scan(n.left, cond); return; }
      if (n.type === 'LogicalExpression') { scan(n.left, cond); scan(n.right, true); return; }
      if (n.type === 'ConditionalExpression') { scan(n.test, cond); scan(n.consequent, true); scan(n.alternate, true); return; }
      if (n.type === 'Identifier' || n.type === 'MemberExpression' && !n.optional) E1(key(n), {});
      if (n.type === 'MemberExpression' && !n.computed) scan(n.object, cond); else if (n.type === 'Property') scan(n.value, cond); else sub(n, c => (scan(c, cond), c));
    })(e, false);
    const tg = e.type === 'AssignmentExpression' && e.operator === '=' ? key(bare(e.left)) : null;
    const mul = new Map(); for (const [k, L] of ev) { const U = L.filter(x => x.u); if (!U.length || L.length < 2 && k !== tg || U.some(x => x.cond)) continue; if (k !== tg && U.length === 1 && L[0].u && U[0].u.prefix) continue; if (k !== tg && U.length === 1 && !before && !U[0].u.prefix && L[L.length - 1].u) continue; mul.set(k, { o: 0, t: U.reduce((s, x) => s + dl(x.u), 0), u: U[0].u }); }
    const off = (a, k) => (k ? { type: 'BinaryExpression', operator: k > 0 ? '+' : '-', left: a, right: { type: 'Literal', value: Math.abs(k), raw: String(Math.abs(k)) }, start: a.start, end: a.end } : a);
    const bumpN = m => m.t === 0 ? [] : Math.abs(m.t) === 1 ? [bump({ operator: m.t > 0 ? '++' : '--', argument: m.u.argument })] : [{ type: 'ExpressionStatement', expression: { type: 'AssignmentExpression', operator: m.t > 0 ? '+=' : '-=', left: cl(m.u.argument), right: { type: 'Literal', value: Math.abs(m.t), raw: String(Math.abs(m.t)) } } }];
    for (const [k, m] of mul) if (k !== tg) (before ? pre : post).push(...bumpN(m));
    const go = (n, cond) => {
      if (mul.size && (n.type === 'Identifier' || n.type === 'MemberExpression') && mul.has(key(n))) { const m = mul.get(key(n)); return off(n, m.o - (before ? m.t : 0)); }
      if (n.type === 'UpdateExpression' && mul.has(key(n.argument))) { const m = mul.get(key(n.argument)), a = n.prefix ? (m.o += dl(n)) : (m.o += dl(n)) - dl(n); return off(n.argument, a - (before ? m.t : 0)); }
      if (FN.test(n.type) || !has(n) && !mul.size) return n;
      if (mul.size && n.type === 'MemberExpression' && !n.computed) { n.object = go(n.object, cond); return n; } if (mul.size && n.type === 'Property') { n.value = go(n.value, cond); return n; }
      if (n.type === 'UpdateExpression') {
        if (cond) no('unutar && , || ili ? :'); go(n.argument, cond); const k = key(n.argument); if (seen.has(k)) no('više puta za istu varijablu u jednom izrazu'); seen.add(k);
        if (n.prefix) { pre.push(bump(n)); return n.argument; }
        if (!before) { post.push(bump(n)); return n.argument; }
        pre.push(bump(n)); return { type: 'BinaryExpression', operator: n.operator === '++' ? '-' : '+', left: n.argument, right: { type: 'Literal', value: 1, raw: '1' } };
      }
      if (n.type === 'LogicalExpression') { n.left = go(n.left, cond); n.right = go(n.right, true); return n; }
      if (n.type === 'ConditionalExpression') { n.test = go(n.test, cond); n.consequent = go(n.consequent, true); n.alternate = go(n.alternate, true); return n; }
      if (n.type === 'AssignmentExpression') { n.right = go(n.right, cond); if (n.operator !== '=' || bare(n.left).type !== 'Identifier') n.left = go(n.left, cond); return n; }
      return sub(n, c => go(c, cond));
    };
    return { e: go(e, false), pre, post };
  };
  const inner = (b, ty, stop) => { let r = false; const go = n => { if (!n || r || FN.test(n.type)) return n; if (n.type === ty) { r = true; return n; } if (/^(While|DoWhile|For|ForOf)Statement$/.test(n.type) || ty === 'BreakStatement' && n.type === 'SwitchStatement') return n; return sub(n, go); }; go(b); return r; };
  const blk = body => ({ type: 'BlockStatement', body }), list = s => (!s ? [] : s.type === 'BlockStatement' ? s.body : [s]), brk = t => ({ type: 'IfStatement', test: { type: 'UnaryExpression', operator: '!', prefix: true, argument: t }, consequent: blk([{ type: 'BreakStatement' }]), alternate: null });
  const conj = e => (e.type === 'LogicalExpression' && e.operator === '&&' ? [...conj(e.left), ...conj(e.right)] : [e]), and = L => L.reduce((a, b) => ({ type: 'LogicalExpression', operator: '&&', left: a, right: b }));
  // continue u petlji: prije njega se izvodi i ono što bi se inače izvelo na kraju prolaza
  const cont = (b, f) => { const go = n => { if (!n || FN.test(n.type) || /^(While|DoWhile|For|ForOf|ForIn)Statement$/.test(n.type)) return n; if (n.type === 'ContinueStatement') return blk(f().concat(n)); return sub(n, go); }; return go(b); };
  const wh = s => { // while: { petlja, iza }
    // while (a && b++ < 3) → while (a) { b++; ako ne vrijedi: break; … }
    if (condU(s.test)) { const C = conj(s.test), k = C.findIndex(has); let B = []; for (const c of C.slice(k)) if (has(c)) { const r = low(c, true); B.push(...r.pre, brk(r.e)); } else B.push(brk(c)); s.test = k ? and(C.slice(0, k)) : { type: 'Literal', value: true, raw: 'true' }; s.body = blk([...B, ...list(s.body)]); return [s]; }
    const both = low(cl(s.test), false), body = list(s.body);
    if (!both.pre.length && !inner(s.body, 'BreakStatement')) { s.test = both.e; s.body = blk([...both.post, ...body]); return [s, ...both.post.map(cl)]; }
    const t = low(s.test, true); s.test = { type: 'Literal', value: true, raw: 'true' }; s.body = blk([...t.pre, brk(t.e), ...body]); return [s];
  };
  const st1 = s => { const r = low(s.test, true); s.test = r.e; return [...r.pre, s]; };
  const one = s => {
    const L = st(s); return L.length === 1 ? L[0] : blk(L);
  };
  const st = s => {
    if (!s || typeof s.type !== 'string') return [s];
    switch (s.type) {
      case 'BlockStatement': s.body = s.body.flatMap(st); return [s];
      case 'FunctionDeclaration': s.body.body = s.body.body.flatMap(st); return [s];
      case 'ExpressionStatement': { if (s.expression.type === 'SequenceExpression' || !top(s.expression)) return [s]; if (s.expression.type === 'UpdateExpression') { const r = low(s.expression.argument, false); s.expression.argument = r.e; return [...r.pre, s, ...r.post]; } const r = low(s.expression, false); s.expression = r.e; return [...r.pre, s, ...r.post]; }
      case 'VariableDeclaration': {
        // int k = a ? b++ : c; → k dobiva vrijednost u granama
        if (s.declarations.length === 1 && s.declarations[0].init) { const d = s.declarations[0], q = bare(d.init), set = v => st(asg(d.id.name, v)); if (d.id.type === 'Identifier' && q.type === 'ConditionalExpression' && condU(q) && !has(q.test)) { d.init = null; return [s, iff(q.test, set(q.consequent), set(q.alternate))]; } }
        if (s.declarations.length > 1 && s.declarations.some(d => d.init && has(d.init))) return s.declarations.flatMap(d => st({ ...s, declarations: [d] })); const pre = [], post = []; for (const d of s.declarations) if (d.init && has(d.init)) { const r = low(d.init, s.declarations.length > 1); d.init = r.e; pre.push(...r.pre); post.push(...r.post); }  return [...pre, s, ...post]; }
      case 'ReturnStatement': { if (!has(s.argument)) return [s]; const r = low(s.argument, true); s.argument = r.e; return [...r.pre, s]; }
      case 'IfStatement': { s.consequent = one(s.consequent); if (s.alternate) s.alternate = one(s.alternate); if (!has(s.test)) return [s];
        if (!s.alternate && condU(s.test) && s.test.type === 'LogicalExpression' && s.test.operator === '&&') { const C = conj(s.test), k = C.findIndex(has); if (k) { const q = { ...s, test: and(C.slice(k)) }; return [{ ...s, test: and(C.slice(0, k)), consequent: blk(st1(q)) }]; } }
        const r = low(s.test, true); s.test = r.e; return [...r.pre, s]; }
      case 'SwitchStatement': { s.cases.forEach(c => { c.consequent = c.consequent.flatMap(st); }); if (!has(s.discriminant)) return [s]; const r = low(s.discriminant, true); s.discriminant = r.e; return [...r.pre, s]; }
      case 'WhileStatement': s.body = one(s.body); return has(s.test) ? wh(s) : [s];
      case 'DoWhileStatement': { s.body = one(s.body); if (!has(s.test)) return [s]; if (inner(s.body, 'ContinueStatement')) { const T = s.test, E = () => { const r = low(cl(T), true); return [...r.pre, brk(r.e)]; }; s.body = cont(s.body, E); return [{ type: 'WhileStatement', start: s.start, end: s.end, loc: s.loc, test: lit(true), body: blk([...list(s.body), ...E()]) }]; } const r = low(s.test, true); s.test = r.e; s.body = blk([...list(s.body), ...r.pre]); return [s]; }
      case 'ForStatement': {
        let hd = false; s.body = one(s.body); if (s.init && (s.init.type === 'VariableDeclaration' ? s.init.declarations.some(d => has(d.init)) : top(s.init)) || top(s.update)) hd = true;
        if (!hd && !has(s.test)) return [s]; const upd = () => (s.update ? (s.update.type === 'SequenceExpression' ? s.update.expressions : [s.update]).flatMap(x => st({ type: 'ExpressionStatement', expression: cl(x) })) : []); if (inner(s.body, 'ContinueStatement') && s.update) s.body = cont(s.body, upd);
        const w = { type: 'WhileStatement', start: s.start, end: s.end, loc: s.loc, test: s.test || lit(true), body: blk([...list(s.body), ...upd()]) }; return [...(s.init ? st(s.init.type === 'VariableDeclaration' ? s.init : { type: 'ExpressionStatement', expression: s.init }) : []), ...(has(w.test) ? wh(w) : [w])];
      }
      case 'ForOfStatement': case 'ForInStatement': s.body = one(s.body); return [s];
    }
    return [s];
  };
  ast.body = ast.body.flatMap(st);
}

function emitProgram(src, ast, fe, to) {
  if (/\bswitch\b/.test(src)) { const used = new Set(); walk(ast, n => { if (n.type === 'Identifier') used.add(n.name); }); swPrep(ast, to, used); }
  // veličina polja s početnim vrijednostima zadana konstantom: [N + 1] → [5]
  if (/__init/.test(src) || fe.from === 'pseudo') {
    const cv = new Map(), set = (n, v0) => { const v = v0 && v0.type === 'CallExpression' && calleeName(v0) === '__ci' ? v0.arguments[0] : v0; cv.set(n, cv.has(n) || !v || v.type !== 'Literal' || !Number.isInteger(v.value) ? null : v.value); };
    walk(ast, n => { if (n.type === 'VariableDeclarator' && n.init) set(n.id.name, n.init); else if (n.type === 'AssignmentExpression') set(n.left.name, n.operator === '=' ? n.right : null); else if (n.type === 'UpdateExpression') set(n.argument.name, null); else if (/^For(?:Of|In)/.test(n.type)) set((n.left.declarations ? n.left.declarations[0].id : n.left).name, null); });
    const f = e => (e.type === 'Literal' ? e.value : e.type === 'Identifier' ? (cv.has(e.name) ? cv.get(e.name) : null) : e.type === 'BinaryExpression' && /^[-+*]$/.test(e.operator) ? ((a, b) => (typeof a !== 'number' || typeof b !== 'number' ? null : e.operator === '+' ? a + b : e.operator === '-' ? a - b : a * b))(f(e.left), f(e.right)) : null);
    walk(ast, n => { if (n.type === 'CallExpression' && calleeName(n) === '__init' && n.arguments[0] && n.arguments[0].type === 'CallExpression' && /^__arru?$/.test(calleeName(n.arguments[0]))) n.arguments[0].arguments = n.arguments[0].arguments.map((x, i) => { const v = i && x.type !== 'Literal' ? f(x) : null; return Number.isInteger(v) && v > 0 ? { type: 'Literal', value: v, raw: String(v), start: x.start, end: x.end } : x; }); });
  }
  // pseudokod: __init(__arru(0, 2, 3), [[…]], true) — jezici bez zadane veličine polja dobivaju polje dopunjeno početnim vrijednostima
  if (!/^(c|cpp|pseudo)$/.test(to)) walk(ast, n => {
    if (n.type !== 'CallExpression' || n.callee.type !== 'Identifier' || n.callee.name !== '__init' || !n.arguments[1] || n.arguments[1].type !== 'ArrayExpression') return;
    const d = n.arguments[0];
    if (!d || d.type !== 'CallExpression' || !/^__arru?$/.test(calleeName(d)) || !d.arguments.slice(1).every(x => x.type === 'Literal' && typeof x.value === 'number')) return;
    const sz = d.arguments.slice(1).map(x => x.value), v0 = d.arguments[0];
    const z = () => ({ ...v0 });
    const pad = (a, k) => { if (k >= sz.length) return a; const els = (a && a.type === 'ArrayExpression' ? a.elements : []).map(x => pad(x, k + 1)); while (els.length < sz[k]) els.push(k + 1 < sz.length ? pad(null, k + 1) : z()); return { type: 'ArrayExpression', elements: els, start: n.start, end: n.end }; };
    const r = pad(n.arguments[1], 0);
    for (const k of Object.keys(n)) if (k !== 'start' && k !== 'end') delete n[k];
    Object.assign(n, { type: 'ArrayExpression', elements: r.elements });
  });
  // JavaScript: [a, b] = [b, a] je zamjena kao u Pythonu
  if (to !== 'js') walk(ast, n => { if (n.type === 'AssignmentExpression' && n.left.type === 'ArrayPattern' && n.right.type === 'ArrayExpression' && n.right.elements.length === n.left.elements.length && n.right.elements.every(Boolean)) n.right = { type: 'CallExpression', callee: { type: 'Identifier', name: '__tup', start: n.right.start, end: n.right.start }, arguments: n.right.elements, start: n.right.start, end: n.right.end }; });
  // __arru: polje bez početnih vrijednosti (C: int a[5];) – isto kao __arr, uz oznaku
  walk(ast, n => {
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && /^__arr[ug]$/.test(n.callee.name)) { const g = n.callee.name === '__arrg', st = n.arguments[0] && n.arguments[0].value === ''; n.callee.name = '__arr'; n.unset = !(g && /^(?:py|js|pseudo)$/.test(to) || st && fe.from === 'cpp' && /^(?:py|js)$/.test(to)); if (st && fe.from === 'cpp') n.txt0 = true; }
    // Python [None] * 5: polje bez vrijednosti
    // C#: new string[n] ima null, koji se ispisuje kao prazan tekst
    if (fe.from === 'cs' && n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === '__arr' && n.arguments[0] && n.arguments[0].type === 'Literal' && n.arguments[0].value === '') { n.txt0 = true; n.unset = !/^(?:py|js)$/.test(to); }
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === '__arr' && n.arguments[0] && n.arguments[0].type === 'Literal' && n.arguments[0].value === null) { n.unset = true; n.arguments[0] = { type: 'Literal', value: 0, raw: '0', start: n.arguments[0].start, end: n.arguments[0].end }; }
  });
  // int b[n]; for (int i = 0; i < n; i++) b[i] = 7; → Python [7] * n, JavaScript new Array(n).fill(7)
  if (to === 'py' || to === 'js' || to === 'pseudo') {
    const str = n => (!n ? '' : n.type === 'Literal' ? JSON.stringify(n.value) : n.type === 'Identifier' ? n.name : n.type === 'BinaryExpression' ? n.operator === '+' && n.left.type === 'Literal' && n.right.type === 'Literal' && typeof n.left.value === 'number' ? String(n.left.value + n.right.value) : '(' + str(n.left) + n.operator + str(n.right) + ')' : JSON.stringify(n, (k, v) => (/^(?:start|end|loc|raw|optional)$/.test(k) ? undefined : v))), one = b => (b && b.type === 'BlockStatement' ? (b.body.length === 1 ? one(b.body[0]) : null) : b);
    const loopOf = f => { // { i, n, body } petlje od 0 do n
      if (!f || f.type !== 'ForStatement' || !f.init || !f.test || !f.update) return null; const d = f.init.type === 'VariableDeclaration' ? (f.init.declarations.length === 1 ? { n: f.init.declarations[0].id.name, v: f.init.declarations[0].init } : {}) : f.init.type === 'AssignmentExpression' ? { n: f.init.left.name, v: f.init.right } : {};
      if (!d.n || !d.v || d.v.value !== 0 || f.test.type !== 'BinaryExpression' || f.test.left.name !== d.n) return null; const u = f.update; if (!(u.type === 'UpdateExpression' && u.operator === '++' && u.argument.name === d.n || u.type === 'AssignmentExpression' && u.left.name === d.n && (u.operator === '+=' && str(u.right) === '1' || str(u.right) === '(' + d.n + '+1)'))) return null;
      const r = f.test.right; let n = f.test.operator === '<' ? r : f.test.operator === '<=' && r.type === 'BinaryExpression' && r.operator === '-' && r.right.value === 1 ? r.left : f.test.operator === '<=' && r.type === 'Literal' ? { type: 'Literal', value: r.value + 1 } : f.test.operator === '<=' ? { type: 'BinaryExpression', operator: '+', left: r, right: { type: 'Literal', value: 1 } } : null;
      return n && { i: d.n, n, body: one(f.body) };
    };
    walk(ast, b => {
      if (!Array.isArray(b.body)) return;
      for (let k = 0; k + 1 < b.body.length; k++) {
        const x = b.body[k], vd = x.type === 'VariableDeclaration' && x.declarations.length === 1 && x.declarations[0].init ? x.declarations[0] : null, e = x.type === 'ExpressionStatement' ? x.expression : vd ? { type: 'AssignmentExpression', operator: '=', left: vd.id, right: vd.init } : null; if (!e || e.type !== 'AssignmentExpression' || e.operator !== '=' || e.left.type !== 'Identifier' || e.right.type !== 'CallExpression' || calleeName(e.right) !== '__arr') continue;
        const dims = e.right.arguments.slice(1), L1 = loopOf(b.body[k + 1]), L2 = dims.length === 2 && L1 ? loopOf(L1.body) : null, q = dims.length === 2 ? L2 && L2.body : L1 && L1.body; if (dims.length > 2 || !q || q.type !== 'ExpressionStatement' || q.expression.type !== 'AssignmentExpression' || q.expression.operator !== '=') continue;
        const a = q.expression.left, v0 = q.expression.right, v = v0.type === 'CallExpression' && v0.arguments.length === 1 && /^(?:__\w+|Math\.trunc)$/.test(calleeName(v0) || '') && /^(?:Literal|UnaryExpression)$/.test(v0.arguments[0].type) ? v0.arguments[0] : v0, lit = v.type === 'Literal' || v.type === 'UnaryExpression' && v.argument.type === 'Literal', idx = (m, i) => m && m.type === 'MemberExpression' && m.computed && m.property.name === i;
        const ok = dims.length === 1 ? idx(a, L1.i) && a.object.name === e.left.name && str(L1.n) === str(dims[0]) : idx(a, L2.i) && idx(a.object, L1.i) && a.object.object.name === e.left.name && str(L1.n) === str(dims[0]) && str(L2.n) === str(dims[1]);
        const t0 = e.right.arguments[0]; if (!lit || !ok || t0.type !== 'Literal' || to === 'pseudo' && typeof t0.value !== typeof (v.type === 'Literal' ? v.value : 0) || to === 'pseudo' && /\./.test(t0.raw || '') !== /\./.test((v.raw || (v.argument && v.argument.raw)) || '')) continue;
        e.right.arguments[0] = v; e.right.unset = false; b.body.splice(k + 1, 1);
      }
    });
  }
  if (to === 'py' || to === 'pseudo') lowUpd(ast);
  const T = makeTarget(to), L = to;
  PRINT_TO = to;
  let tmpN = 0;
  const C = L === 'c', CPP = L === 'cpp', JAVA = L === 'java', PY = L === 'py', JS = L === 'js', PS = L === 'pseudo', CS = L === 'cs', TOK = !!fe.tok;
  // Python: vjerno čitanje kao u C/C++-u (riječ, redak, znak, preskakanje) iz cijelog ulaza s pokazivačem _poz
  // fe.wsl: čitanje retka preskače ostatak retka iza zadnje pročitane riječi (getline(cin >> ws, s), r = redak(), sc.skip("\\R?"))
  const STREAM = PY && (/^(c|cpp|py)$/.test(fe.from || '') && (fe.wsl ? /__in\("[ck]"\)|__ignore\(|__more\("c"\)/ : /__in\("[lck]"\)|__ignore\(|__more\("c"\)/).test(src) || /^(c|cpp|pseudo|java|cs|js)$/.test(fe.from || '') && /__in\("l"\)|\.nextLine\(/.test(src) && /(?:__more|ima_ulaza|\.hasNext\w*)\(/.test(src));
  const CLIKE = C || CPP || JAVA || CS, ALLMAN = C || CPP || CS || PS, U = '    ';
  // strukture: objekt je referenca (Python, JavaScript, Java, C#); Java i C# trebaju konstruktor za kopiju i za sva polja
  // pomoćna funkcija rijec() i popis rijeci ne smiju imati ime varijable iz programa (npr. char rijec[20])
  const UIDS = new Set(); walk(ast, n => { if (n.type === 'Identifier') UIDS.add(n.name); });
  const RJ = UIDS.has('rijec') ? '_rijec' : 'rijec', RJS = UIDS.has('rijeci') ? '_rijeci' : 'rijeci';
  const rjFix = ls => ls.map(l => l.replace(/\brijec\(\)/g, RJ + '()').replace(/\brijeci\b/g, RJS));
  // C++ iz C-a: niz znakova ostaje char x[N] (strcpy, strcat, strcmp, strlen); C: tekst dobiva ime _string_x
  const CHA = (C || CPP) ? CHARS : new Map();
  // članovi struktura: niz znakova iz C/C++ izvora (ca) ostaje niz znakova u C++-u; tekst u C-u je _string_ime
  const CAF = new Set(), STRF = new Set();
  for (const [, d] of STRUCTS) for (const f of d.fields) if (f.t.replace(/^(arr:)+/, '') === 'string') (f.ca ? CAF : STRF).add(f.n);
  for (const n of CAF) STRF.delete(n);
  const CAN = x => { const b = x && bare(x); return CPP && !!b && ((b.type === 'Identifier' && CHA.has(b.name)) || (b.type === 'MemberExpression' && !b.computed && CAF.has(b.property.name))); }, CSZ = v => CHA.get(v) || 100, STRN = new Set();
  // float (realni) ostaje float u C-u, C++-u, Javi, C#-u i pseudokodu
  const FL = (C || CPP || JAVA || CS || PS) ? FLT : new Set(), FLP = (PY || JS) ? FLT : new Set();
  const fname = x => { const b = x && bare(x); return !b ? null : b.type === 'Identifier' ? b.name : b.type === 'MemberExpression' ? (b.computed ? fname(b.object) : b.property.name) : null; };
  const isF = x => FL.size > 0 && FL.has(fname(x));
  // Java, C#: vrijednost tipa double u float varijabli traži f ili (float)
  const isDblEx = (x, env) => { let d = false; walk(x, n => { if (d) return false; if (n.type === 'Literal' && typeof n.value === 'number' && (!Number.isInteger(n.value) || /[.eE]/.test(String(n.raw || '')))) d = true; else if ((n.type === 'Identifier' || n.type === 'MemberExpression') && !isF(n) && typeOf(n, env) === 'double' && !(n.type === 'MemberExpression' && n.computed)) d = true; else if (n.type === 'CallExpression' && !isF(n.callee)) { const t = typeOf(n, env); if (t === 'double') d = true; return false; } else if (n.type === 'MemberExpression' && n.computed) { if (!isF(n) && /double/.test(typeOf(n.object, env) || '')) d = true; return false; } }); return d; };
  const fcast = (x, s, env) => { if (!(JAVA || CS)) return s; const b = bare(x); if (b.type === 'Literal' && typeof b.value === 'number') return /[.eE]/.test(s) || !Number.isInteger(b.value) ? s.replace(/^\(|\)$/g, '') + 'f' : s; if (b.type === 'UnaryExpression' && b.operator === '-' && b.argument.type === 'Literal' && typeof b.argument.value === 'number') return /[.eE]/.test(s) ? s + 'f' : s; return isDblEx(x, env) ? '(float) (' + s + ')' : s; };
  const STCOPY = new Set(), STCTOR = new Set(), STVAL = /^(c|cpp|pseudo)$/.test(fe.from || '') || !!fe.stval;
  // parametri-strukture po vrijednosti koje funkcija mijenja: poziv predaje kopiju
  const STMUT = {};
  if (STRUCTS.size) walk(ast, n => {
    if (n.type !== 'FunctionDeclaration') return;
    const fp = (fe.fparams || {})[n.id.name] || [], ix = new Set();
    n.params.forEach((p, i) => {
      if (p.type !== 'Identifier' || (fp[i] && !/^st:/.test(fp[i]))) return;
      walk(n.body, x => {
        const tg = x.type === 'AssignmentExpression' ? x.left : x.type === 'UpdateExpression' ? x.argument : null;
        let e = tg && bare(tg); while (e && e.type === 'MemberExpression') e = bare(e.object);
        if (e && e.type === 'Identifier' && e.name === p.name && tg.type === 'MemberExpression') ix.add(i);
      });
    });
    if (ix.size) STMUT[n.id.name] = ix;
  });
  // C#: struktura je struct (vrijednost, kao u C++-u); klasa ostaje samo kad program treba reference na strukture
  //   (pokazivač kao varijabla ili član, dva imena za isti objekt, promjena kroz foreach)
  const stB = t => String(t).replace(/^(?:arr:)+/, ''), stN = t => (/^st:/.test(stB(t)) ? STRUCTS.get(stB(t).slice(3)) : null);
  const stArr = d => !!d && d.fields.some(f => /^arr:/.test(f.t) || stArr(stN(f.t)));
  const stInitN = d => !!d && d.fields.some(f => /^arr:/.test(f.t) || f.t === 'string' || stInitN(stN(f.t)));
  const CSS = CS && STRUCTS.size > 0 && !csNeedsClass();
  function csNeedsClass() {
    for (const d of STRUCTS.values()) if (d.fields.some(f => /ptr:/.test(f.t) || (/^arr:/.test(f.t) && stInitN(stN(f.t))))) return true;
    const isP = t => typeof t === 'string' && /^(?:ptr|ptrarr):(?:arr:)*st:/.test(t), PN = new Set();
    walk(ast, n => { if (n.type === 'FunctionDeclaration') n.params.forEach((q, i) => { if (q.type === 'Identifier' && isP(((fe.fparams || {})[n.id.name] || [])[i])) PN.add(q.name); }); });
    for (const k in fe.types || {}) if (isP(fe.types[k]) && !PN.has(k)) return true;
    for (const f in fe.ftypes || {}) for (const k in fe.ftypes[f]) if (isP(fe.ftypes[f][k]) && !PN.has(k)) return true;
    const root = e => { e = bare(e); while (e && e.type === 'MemberExpression') e = bare(e.object); return e && e.type === 'Identifier' ? e.name : null; };
    const hasNew = e => { let r = false; walk(e, x => { if (x.type === 'CallExpression' && calleeName(x) === '__new') r = true; }); return r; };
    const mut = new Set(), SV = new Set(), asg = [], loops = new Set(); let bad = false;
    walk(ast, n => {
      const l = n.type === 'AssignmentExpression' ? n.left : n.type === 'UpdateExpression' ? n.argument : null;
      if (l && bare(l).type === 'MemberExpression' && !bare(l).computed) mut.add(root(l));
      const [a, b] = n.type === 'AssignmentExpression' && n.operator === '=' ? [n.left, n.right] : n.type === 'VariableDeclarator' && n.init ? [n.id, n.init] : [];
      if (a) { asg.push([a, bare(b)]); if (hasNew(b) && root(a)) SV.add(root(a)); }
      if (n.type === 'ForOfStatement') { const v = n.left.type === 'VariableDeclaration' ? n.left.declarations[0].id : n.left; if (v.type === 'Identifier') loops.add(v.name); }
      if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && STMUT[n.callee.name] && !STVAL) n.arguments.forEach((x, i) => { if (STMUT[n.callee.name].has(i) && bare(x).type === 'Identifier') mut.add(bare(x).name); });
    });
    for (const v of loops) if (mut.has(v)) return true;
    if (STVAL) return false;
    for (const [a, b] of asg) if (/^(Identifier|MemberExpression)$/.test(b.type) && SV.has(root(b)) && !(b.type === 'MemberExpression' && !b.computed) && (mut.has(root(a)) || mut.has(root(b)))) return true;
    // parametar koji se samo prosljeđuje funkciji koja ga mijenja
    walk(ast, f => { if (f.type === 'FunctionDeclaration') walk(f.body, n => { if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && STMUT[n.callee.name]) n.arguments.forEach((x, i) => { const k = bare(x).type === 'Identifier' ? f.params.findIndex(q => q.name === bare(x).name) : -1; if (STMUT[n.callee.name].has(i) && k >= 0 && !(STMUT[f.id.name] && STMUT[f.id.name].has(k))) bad = true; }); }); });
    return bad;
  }
  const REFL = PY || JS || JAVA || (CS && !CSS);
  // new Ime { ime = "", ocjene = new int[3] }: C# struct inače ima null u tekstu i poljima
  const csNew = name => {
    const d = STRUCTS.get(name); if (!stInitN(d)) return 'new ' + name + '()';
    return 'new ' + name + ' { ' + d.fields.map(csDef).filter(Boolean).join(', ') + ' }';
  };
  const csDef = f => {
    const b = stB(f.t);
    if (/^arr:/.test(f.t)) return f.n + ' = new ' + (/^st:/.test(b) ? b.slice(3) : T.typeName(b)) + (f.t.match(/arr:/g) || []).map((_, k) => '[' + ((f.size && f.size[k]) || 1) + ']').join('');
    return f.t === 'string' ? f.n + ' = ""' : stInitN(stN(f.t)) ? f.n + ' = ' + csNew(b.slice(3)) : '';
  };
  // Python, JavaScript, Java, C#: struktura predana po referenci ili pokazivaču je sam objekt (bez &, * i kutija)
  if (REFL && STRUCTS.size) {
    const strip = t => (typeof t === 'string' && /^(?:ref:|ptr:|ptrarr:)(?:arr:)*st:/.test(t) ? t.replace(/^(?:ref:|ptr:|ptrarr:)/, '') : t);
    const STV = new Set();
    const note = (k, t) => { if (typeof t === 'string' && /^(?:ref:|ptr:|ptrarr:)?(?:arr:)*st:/.test(t)) STV.add(k); };
    for (const k in fe.types || {}) { note(k, fe.types[k]); fe.types[k] = strip(fe.types[k]); }
    for (const f in fe.ftypes || {}) for (const k in fe.ftypes[f]) { note(k, fe.ftypes[f][k]); fe.ftypes[f][k] = strip(fe.ftypes[f][k]); }
    walk(ast, n => { if (n.type === 'FunctionDeclaration') { const fp = (fe.fparams || {})[n.id.name] || []; n.params.forEach((p, i) => p.type === 'Identifier' && note(p.name, fp[i])); } });
    for (const f in fe.fparams || {}) fe.fparams[f] = fe.fparams[f].map(strip);
    const baseId = e => { e = bare(e); while (e && e.type === 'MemberExpression') e = bare(e.object); return e && e.type === 'Identifier' ? e.name : null; };
    const un = x => { if (x && x.type === 'CallExpression' && x.callee.type === 'Identifier' && /^(__addr|__ref|__deref)$/.test(x.callee.name) && x.arguments.length === 1 && STV.has(baseId(x.arguments[0]))) { const a = un(x.arguments[0]); if (x.callee.name !== '__deref') a.stRef = true; return a; } return x; };
    walk(ast, n => { for (const k in n) { if (k === 'loc') continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x, i) => { c[i] = un(x); }); else if (c && typeof c.type === 'string') n[k] = un(c); } });
  }
  /* ---------- lambde i sortiranje: priprema ---------- */
  const mkId = name => ({ type: 'Identifier', name });
  const mkCall = (callee, args) => ({ type: 'CallExpression', callee: typeof callee === 'string' ? mkId(callee) : callee, arguments: args });
  const mkBin = (op, l, r) => ({ type: /^(&&|\|\|)$/.test(op) ? 'LogicalExpression' : 'BinaryExpression', operator: op, left: l, right: r });
  const mkNum = v => (v < 0 ? { type: 'UnaryExpression', operator: '-', prefix: true, argument: { type: 'Literal', value: -v, raw: String(-v) } } : { type: 'Literal', value: v, raw: String(v) });
  const mkCond = (t, c, a) => ({ type: 'ConditionalExpression', test: t, consequent: c, alternate: a });
  const cloneRen = (n, map) => {
    if (Array.isArray(n)) return n.map(x => cloneRen(x, map));
    if (!n || typeof n !== 'object') return n;
    const o = {};
    for (const k in n) o[k] = k === 'loc' ? n[k] : cloneRen(n[k], map);
    if (n.type === 'Identifier' && Object.prototype.hasOwnProperty.call(map, n.name)) o.name = map[n.name];
    if (n.type === 'MemberExpression' && !n.computed) o.property = n.property;
    return o;
  };
  // imena varijabli u izrazu (bez imena svojstava a.b)
  const idsIn = (n, acc = new Set()) => {
    if (!n || typeof n !== 'object') return acc;
    if (Array.isArray(n)) { n.forEach(x => idsIn(x, acc)); return acc; }
    if (n.type === 'Identifier') { acc.add(n.name); return acc; }
    for (const k in n) { if (k === 'loc' || (n.type === 'MemberExpression' && !n.computed && k === 'property')) continue; const c = n[k]; if (c && typeof c === 'object') idsIn(c, acc); }
    return acc;
  };
  const refs = (n, v) => idsIn(n).has(v);
  const isLam = n => n && (n.type === 'ArrowFunctionExpression' || n.type === 'FunctionExpression');
  const same = (a, b) => nkey(a) === nkey(b);
  // __lam("int|int", "bool", (a, b) => …): tipovi iz izvora
  walk(ast, n => {
    const un = x => {
      if (!x || x.type !== 'CallExpression' || x.callee.type !== 'Identifier' || x.callee.name !== '__lam') return x;
      const f = x.arguments[2];
      f.ptypes = String(x.arguments[0].value || '').split('|').map(t => t || null);
      f.rtype = x.arguments[1].value || null;
      return f;
    };
    for (const k in n) { if (k === 'loc') continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x, i) => { c[i] = un(x); }); else if (c && typeof c.type === 'string') n[k] = un(c); }
  });
  // (a > b) - (a < b)  →  __cmp3(a, b)  (Java i C# ne računaju s logičkim vrijednostima)
  walk(ast, n => {
    if (n.type !== 'BinaryExpression' || n.operator !== '-') return;
    const l = bare(n.left), r = bare(n.right);
    if (l.type !== 'BinaryExpression' || r.type !== 'BinaryExpression' || !same(l.left, r.left) || !same(l.right, r.right)) return;
    const args = l.operator === '>' && r.operator === '<' ? [l.left, l.right] : l.operator === '<' && r.operator === '>' ? [l.right, l.left] : null;
    if (!args) return;
    Object.assign(n, { type: 'CallExpression', callee: mkId('__cmp3'), arguments: args });
    delete n.operator; delete n.left; delete n.right;
  });
  const FDECL = {}, LAMV = {};
  walk(ast, n => {
    if (n.type === 'FunctionDeclaration') FDECL[n.id.name] = n;
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && isLam(n.init)) { LAMV[n.id.name] = n.init; n.init.lamName = n.id.name; }
    if (n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'Identifier' && isLam(n.right)) { LAMV[n.left.name] = n.right; n.right.lamName = n.left.name; }
  });
  const fnOf = c => { c = bare(c); return !c ? null : isLam(c) ? c : c.type === 'Identifier' ? FDECL[c.name] || LAMV[c.name] || null : null; };
  // tijelo kao jedan izraz: return E;  ili  if (t) return A; return B;
  const asExpr = f => {
    const b = f.body;
    if (b.type !== 'BlockStatement') return b;
    const one = l => {
      l = l.filter(s => s.type !== 'EmptyStatement');
      if (!l.length) return null;
      const s0 = l[0];
      if (s0.type === 'ReturnStatement') return l.length === 1 ? s0.argument : null;
      if (s0.type === 'IfStatement') {
        const list = s => (s.type === 'BlockStatement' ? s.body : [s]);
        const c = one(list(s0.consequent));
        const a = s0.alternate ? (l.length === 1 ? one(list(s0.alternate)) : null) : one(l.slice(1));
        return c && a ? mkCond(s0.test, c, a) : null;
      }
      return null;
    };
    return one(b.body);
  };
  // ključevi usporedbe: [{ k: izraz po x, desc }] ili null
  function keysOf(e, x, y, kind) {
    e = bare(e);
    if (!e) return null;
    const sw = n => cloneRen(n, { [x]: y, [y]: x });
    const pair = (L, R) => {
      if (refs(L, x) && !refs(L, y) && same(R, sw(L))) return { k: L, d: false };
      if (refs(L, y) && !refs(L, x) && same(R, sw(L))) return { k: sw(L), d: true };
      return null;
    };
    if (kind === 'b' && e.type === 'BinaryExpression' && /^[<>]=?$/.test(e.operator)) { const p = pair(e.left, e.right); return p ? [{ k: p.k, desc: e.operator[0] === '>' ? !p.d : p.d }] : null; }
    if (kind === 'i') {
      if (e.type === 'BinaryExpression' && e.operator === '-') { const p = pair(e.left, e.right); return p ? [{ k: p.k, desc: p.d }] : null; }
      if (e.type === 'CallExpression') {
        const c = e.callee;
        let L, R;
        if (calleeName(e) === '__cmp3' || (c.type === 'MemberExpression' && !c.computed && c.property.name === 'compare' && c.object.type === 'Identifier' && /^(Integer|Double|Long|Character|Boolean|Float)$/.test(c.object.name))) [L, R] = e.arguments;
        else if (c.type === 'MemberExpression' && !c.computed && /^(compareTo|CompareTo|localeCompare)$/.test(c.property.name)) { L = c.object; R = e.arguments[0]; }
        if (L && R) { const p = pair(L, R); return p ? [{ k: p.k, desc: p.d }] : null; }
      }
    }
    // K(x) != K(y) ? usporedba po K : ostatak
    if (e.type === 'ConditionalExpression' && bare(e.test).type === 'BinaryExpression' && /^(!==?|===?)$/.test(bare(e.test).operator)) {
      const t = bare(e.test), p = pair(t.left, t.right);
      if (!p) return null;
      const [fst, rest] = /^!/.test(t.operator) ? [e.consequent, e.alternate] : [e.alternate, e.consequent];
      const k1 = keysOf(fst, x, y, kind), k2 = keysOf(rest, x, y, kind);
      if (!k1 || !k2 || k1.length !== 1 || !same(k1[0].k, p.k)) return null;
      return [k1[0], ...k2];
    }
    // K1(x) < K1(y) || (K1(x) == K1(y) && ostatak)
    if (kind === 'b' && e.type === 'LogicalExpression' && e.operator === '||') {
      const k1 = keysOf(e.left, x, y, kind), r = bare(e.right);
      if (!k1 || k1.length !== 1 || r.type !== 'LogicalExpression' || r.operator !== '&&') return null;
      const eq = bare(r.left), p = eq.type === 'BinaryExpression' && /^===?$/.test(eq.operator) && pair(eq.left, eq.right);
      if (!p || !same(p.k, k1[0].k)) return null;
      const k2 = keysOf(r.right, x, y, kind);
      return k2 ? [k1[0], ...k2] : null;
    }
    return null;
  }
  // naredbe sortiranja → __sort s opisom (sortInfo)
  const sortInfo = e => {
    if (e.type === 'AssignmentExpression' && e.operator === '=' && e.left.type === 'Identifier') {
      // Java: a = Arrays.stream(a).boxed().sorted(c).mapToInt(…).toArray();
      let c = bare(e.right), cmp = null, ok = false;
      while (c && c.type === 'CallExpression' && c.callee.type === 'MemberExpression') {
        const pn = c.callee.property.name;
        if (pn === 'sorted') { cmp = c.arguments[0] || null; ok = true; }
        if (pn === 'stream' && c.callee.object.type === 'Identifier' && c.callee.object.name === 'Arrays') { const a = bare(c.arguments[0]); return ok && a && a.type === 'Identifier' && a.name === e.left.name ? { arr: a, end: null, cmp, kind: 'i' } : null; }
        c = bare(c.callee.object);
      }
      return null;
    }
    if (e.type !== 'CallExpression') return null;
    const nm = calleeName(e), a = e.arguments, isNull = x => !x || (bare(x).type === 'Literal' && bare(x).value === null);
    if (nm === '__sort') return { arr: a[0], end: isNull(a[1]) ? null : a[1], cmp: isNull(a[2]) ? null : a[2], kind: a[3] ? a[3].value : 'b' };
    if (nm === '__sortk') return { arr: a[0], end: isNull(a[1]) ? null : a[1], keyfn: isNull(a[2]) ? null : a[2], desc: !!(a[3] && bare(a[3]).value === true) };
    if (nm === 'sortiraj') return { arr: a[0], end: a[1] || null, cmp: a[2] || null, kind: 'b' };
    const c = e.callee;
    if (c.type === 'MemberExpression' && !c.computed && c.property.name === 'sort') {
      if (c.object.type === 'Identifier' && c.object.name === 'Arrays') {
        if (a.length === 1) return { arr: a[0], end: null, cmp: null, kind: 'i' };
        if (a.length === 2) return { arr: a[0], end: null, cmp: a[1], kind: 'i' };
        if (a.length >= 3 && bare(a[1]).type === 'Literal' && bare(a[1]).value === 0) return { arr: a[0], end: a[2], cmp: a[3] || null, kind: 'i' };
        return null;
      }
      if (c.object.type === 'Identifier' && !/^(Collections|Array)$/.test(c.object.name) && a.length <= 1) return { arr: c.object, end: null, cmp: a[0] || null, kind: 'i' };
    }
    return null;
  };
  const SORTS = [];
  const allIds = idsIn(ast);
  const PAIRS = [['a', 'b'], ['x', 'y'], ['p', 'q'], ['e1', 'e2'], ['prvi', 'drugi']];
  function finSort(info, top) {
    info.top = top;
    const isRev = c => { c = bare(c); return c && c.type === 'CallExpression' && c.callee.type === 'MemberExpression' && c.callee.property.name === 'reverseOrder'; };
    if (info.cmp && isRev(info.cmp)) { info.cmp = null; info.keyfn = null; info.desc = true; }
    const f = info.cmp ? fnOf(info.cmp) : info.keyfn ? fnOf(info.keyfn) : null;
    let keys = null, own = [];
    if (info.cmp) {
      if (f && f.params.length === 2 && f.params.every(p => p.type === 'Identifier')) {
        own = f.params.map(p => p.name);
        const e = asExpr(f);
        keys = e && keysOf(e, own[0], own[1], info.kind);
      }
    } else if (info.keyfn) {
      if (f && isLam(f) && f.params.length === 1 && f.params[0].type === 'Identifier') {
        own = [f.params[0].name, f.params[0].name === 'y' ? 'z' : 'y'];
        const e = asExpr(f), one = k => { k = bare(k); return k.type === 'UnaryExpression' && k.operator === '-' ? { k: k.argument, desc: !info.desc } : { k, desc: info.desc }; };
        if (e) keys = bare(e).type === 'CallExpression' && calleeName(bare(e)) === '__tup' ? bare(e).arguments.map(one) : [one(e)];
      } else { own = ['x', 'y']; keys = [{ k: mkCall(info.keyfn, [mkId('x')]), desc: info.desc }]; }
    } else { own = ['x', 'y']; keys = [{ k: mkId('x'), desc: !!info.desc }]; }
    // imena parametara usporedbe koja se ne sudaraju s varijablama programa
    const mine = new Set(f && isLam(f) ? idsIn(f) : []);
    const pick = PAIRS.find(([p, q]) => !((allIds.has(p) && !mine.has(p)) || (allIds.has(q) && !mine.has(q)))) || ['e1', 'e2'];
    info.names = pick;
    // funkcija usporedbe (C: const void *a): parametri su elementi polja
    { const c = info.cmp && bare(info.cmp); if (c && c.type === 'Identifier' && fe.fparams && fe.fparams[c.name]) fe.fparams[c.name] = fe.fparams[c.name].map((t, i) => (i < 2 ? null : t)); }
    if (keys) info.keys = keys.map(K => ({ k: cloneRen(K.k, { [own[0]]: pick[0], [own[1]]: pick[1] }), desc: K.desc }));
    SORTS.push(info);
    return info;
  }
  for (const top of ast.body) {
    walk(top, n => {
      if (n.type !== 'ExpressionStatement') return;
      const info = sortInfo(n.expression);
      if (!info) return;
      finSort(info, top);
      n.expression = { type: 'CallExpression', callee: mkId('__sort'), arguments: [info.arr, info.end].filter(Boolean), sortInfo: info, start: n.start, end: n.end, loc: n.loc };
      return false;
    });
  }
  // C, pseudokod (i Python za lambde s više naredbi): lambda postaje imenovana funkcija
  if (C || PS || PY) {
    let hk = 0;
    const hoisted = [];
    const varsOf = top => {
      const v = new Set();
      if (top.type === 'FunctionDeclaration') top.params.forEach(p => p.type === 'Identifier' && v.add(p.name));
      walk(top.type === 'FunctionDeclaration' ? top.body : top, n => {
        if (n !== top && isFn(n)) return false;
        if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') v.add(n.left.name);
        if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') v.add(n.id.name);
        if (n.type === 'ForOfStatement' && n.left.type === 'Identifier') v.add(n.left.name);
      });
      if (top.type !== 'FunctionDeclaration') ast.body.filter(t => t.type !== 'FunctionDeclaration').forEach(t => walk(t, n => { if (isFn(n)) return false; if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') v.add(n.left.name); if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') v.add(n.id.name); }));
      return v;
    };
    const LNAME = C ? 'C' : PS ? 'Pseudokod' : 'Python';
    const doHoist = (arrow, name, top, canCap) => {
      const body = arrow.body.type === 'BlockStatement' ? arrow.body
        : { type: 'BlockStatement', body: [{ type: 'ReturnStatement', argument: arrow.body, start: arrow.body.start, end: arrow.body.end, loc: arrow.body.loc }], start: arrow.start, end: arrow.end, loc: arrow.loc };
      const params = arrow.params.map(p => p.name);
      let caps = [];
      if (!PY) {
        const vars = varsOf(top), locals = new Set(params);
        walk(body, n => { if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') locals.add(n.left.name); if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') locals.add(n.id.name); });
        caps = [...idsIn(body)].filter(v => vars.has(v) && !locals.has(v) && v !== name);
        if (caps.length && !canCap) throw new Error(LNAME + ' nema lambdi: lambda (usporedba) koja koristi varijable ' + caps.join(', ') + ' ne može se pretvoriti u funkciju');
      }
      const fd = { type: 'FunctionDeclaration', id: mkId(name), params: [...arrow.params, ...caps.map(mkId)], body, start: arrow.start, end: arrow.end, loc: arrow.loc, hoisted: true };
      fe.fparams = fe.fparams || {}; fe.rets = fe.rets || {};
      if (arrow.ptypes) fe.fparams[name] = [...arrow.ptypes, ...caps.map(() => null)];
      if (arrow.rtype) fe.rets[name] = arrow.rtype;
      hoisted.push({ fd, top });
      FDECL[name] = fd;
      return caps;
    };
    const fresh = base => { let nm; do nm = base + (++hk); while (allIds.has(nm) || FDECL[nm]); return nm; };
    // imenovane lambde: let f = (…) => …;  /  f = (…) => …;
    for (const top of ast.body) {
      const lists = [];
      walk(top, n => { if (n !== top && isFn(n) && n.type !== 'FunctionDeclaration') return false; if (Array.isArray(n.body)) lists.push(n.body); else if (n.type === 'BlockStatement') lists.push(n.body); });
      if (top.type !== 'FunctionDeclaration') lists.push(ast.body);
      for (const list of lists) for (let i = 0; i < list.length; i++) {
        const st = list[i];
        let name = null, fn = null;
        if (st.type === 'VariableDeclaration' && st.declarations.length === 1 && isLam(st.declarations[0].init) && st.declarations[0].id.type === 'Identifier') { name = st.declarations[0].id.name; fn = st.declarations[0].init; }
        else if (st.type === 'ExpressionStatement' && st.expression.type === 'AssignmentExpression' && st.expression.operator === '=' && st.expression.left.type === 'Identifier' && isLam(st.expression.right)) { name = st.expression.left.name; fn = st.expression.right; }
        if (!fn || (PY && (asExpr(fn) || fn.body.type !== 'BlockStatement'))) continue;
        if (PY) continue; // Python: def na mjestu lambde
        const caps = doHoist(fn, name, top, true);
        list[i] = { type: 'EmptyStatement', start: st.start, end: st.end };
        if (caps.length) walk(top, n => { if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === name) n.arguments.push(...caps.map(mkId)); });
      }
    }
    // usporedbe u sortiranju koje nisu po ključu
    for (const s of SORTS) {
      if (s.keys || !s.cmp || !isLam(bare(s.cmp))) continue;
      const a = bare(s.cmp);
      if (PY && asExpr(a)) continue;
      const nm = fresh(s.kind === 'b' ? 'manje' : 'usporedi');
      doHoist(a, nm, s.top, false);
      s.cmp = mkId(nm);
    }
    // ostale lambde unutar izraza
    for (const top of ast.body) {
      walk(top, n => {
        for (const k in n) {
          if (k === 'loc') continue;
          const fix = x => {
            if (!isLam(x) || x.lamName) return x;
            if (PY && asExpr(x)) return x;
            const nm = fresh('lambda');
            doHoist(x, nm, top, false);
            return mkId(nm);
          };
          const c = n[k];
          if (Array.isArray(c)) c.forEach((x, i) => { c[i] = fix(x); }); else if (c && typeof c.type === 'string') n[k] = fix(c);
        }
      });
    }
    for (const { fd, top } of hoisted) {
      let i = top.type === 'FunctionDeclaration' ? ast.body.indexOf(top) : ast.body.findIndex(t => t.type !== 'FunctionDeclaration');
      if (i < 0) i = 0;
      ast.body.splice(i, 0, fd);
    }
  }
  // veličine polja (za sort cijelog polja)
  const ASZ = {};
  walk(ast, n => {
    let nm, v;
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') { nm = n.id.name; v = n.init; }
    else if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') { nm = n.left.name; v = n.right; }
    if (!nm || !v) return;
    v = bare(v);
    if (v.type === 'ArrayExpression') ASZ[nm] = mkNum(v.elements.length);
    else if (v.type === 'CallExpression' && /^__arru?$/.test(calleeName(v)) && v.arguments.length === 2) ASZ[nm] = v.arguments[1];
  });
  const isFull = (arr, end) => {
    arr = bare(arr); end = bare(end);
    if (end.type === 'MemberExpression' && !end.computed && end.property.name === 'length' && same(end.object, arr)) return true;
    const z = arr.type === 'Identifier' && ASZ[arr.name];
    return !!z && (same(z, end) || (bare(z).type === 'Literal' && end.type === 'Literal' && bare(z).value === end.value));
  };
  const seed = new Map(Object.entries(fe.types || {}));
  SDEEP = fe.from === 'js' && !fe.fixed;
  FIXED = new Set(fe.fixed ? Object.keys(fe.types || {}) : []);
  // tipovi deklarirani u samoj funkciji imaju prednost pred istoimenima iz drugih funkcija
  const withLocal = (sd, fn) => { const L = fe.ftypes && fe.ftypes[fn]; if (!L) return sd; const m = new Map(sd); for (const k in L) if (!/^(ptr|ref):/.test(L[k])) m.set(k, L[k]); return m; };
  const funcs = [], main = [];
  for (const n of ast.body) {
    if (n.type === 'FunctionDeclaration') { if (n.id.name === 'main') main.push(...n.body.body); else funcs.push(n); }
    else main.push(n);
  }
  // _template_int_ime, _template_double_ime … (C, pseudokod, Java, C#) u C++-u, Pythonu i JavaScriptu opet su jedna funkcija _template_ime
  // cjelobrojne varijable koje služe kao veličina ili indeks (n, i, j) nisu tipa T kad funkcija ima polje
  const szN = f => { const r = new Set(), ids = n => walk({ type: 'ExpressionStatement', expression: n }, x => { if (x.type === 'Identifier') r.add(x.name); }), dp = (fe.fparams && fe.fparams[f.id.name]) || []; let A = dp.some(t => /arr:/.test(t || '')); walk(f.body, n => { if (n.type === 'ForStatement') { if (n.init && n.init.type === 'VariableDeclaration') n.init.declarations.forEach(d => d.id.type === 'Identifier' && r.add(d.id.name)); const t = n.test && bare(n.test); if (t && t.type === 'BinaryExpression') [t.left, t.right].forEach(q => { let m = false; walk({ type: 'ExpressionStatement', expression: q }, x => { if (x.type === 'MemberExpression') m = true; }); if (!m) ids(q); }); } if (n.type === 'MemberExpression' && n.computed) { A = true; ids(n.property); } if (n.type === 'CallExpression' && calleeName(n) === '__range') n.arguments.forEach(a => ids(a)); }); return A ? r : new Set(); };
  if (CPP || (PY || JS) && !tplKeep) {
    const TR = /^_template_(int|double|float|string|char|bool|long(?:_long)?)_(\w+)$/, grp = {};
    for (const f of funcs) { const m = f.id.name.match(TR); if (m) (grp[m[2]] = grp[m[2]] || []).push([f, m[1] === 'float' ? 'double' : /^long/.test(m[1]) ? 'int' : m[1]]); }
    const ren = {}, addrFix = {};
    for (const b in grp) {
      const [[f0, t0], ...more] = grp[b], nm = '_template_' + b;
      for (const [f] of grp[b]) ren[f.id.name] = nm;
      const dp = (fe.fparams && fe.fparams[f0.id.name]) || [];
      // T je samo ono što je u svakoj izvedenici njezin tip (int R i u _template_double_f ostaje int)
      const PF = /^(?:ref:|ptr:|ptrarr:|(?:arr:)+)?/, isT = i => more.every(([f, t1]) => { const q = ((fe.fparams && fe.fparams[f.id.name]) || [])[i]; return !q || q.replace(PF, '') === t1; });
      if (fe.fparams) { fe.fparams[nm] = dp.map((t, i) => (t && t.replace(PF, '') === t0 && isT(i) ? (t.match(PF)[0].replace('ptrarr:', 'ptr:')) || null : t)); }
      // pseudokod: cijeli pom = *a ima pretvorbu u cijeli broj, koja u predlošku ne vrijedi
      const unCi = n => { for (const k in n) { const c = n[k]; if (k === 'loc' || !c || typeof c !== 'object') continue; if (Array.isArray(c)) c.forEach((x, i) => { if (x && x.type === 'CallExpression' && calleeName(x) === '__ci' && x.arguments.length === 1) c[i] = x.arguments[0]; }); else if (c.type === 'CallExpression' && calleeName(c) === '__ci' && c.arguments.length === 1) n[k] = c.arguments[0]; if (n[k] && typeof n[k] === 'object') unCi(n[k]); } };
      unCi(f0.body);
      if (fe.rets && fe.rets[f0.id.name] === t0) delete fe.rets[nm]; else if (fe.rets && fe.rets[f0.id.name]) fe.rets[nm] = fe.rets[f0.id.name];
      // lokalne varijable tipa iz imena (int pom u _template_int_ime) su tipa T
      const L0 = (fe.ftypes && fe.ftypes[f0.id.name]) || null, L = {}, tys = new Set(grp[b].map(x => x[1]));
      const LZ = t0 === 'int' ? szN(f0) : new Set(), lT = k => more.every(([f, t1]) => { const q = ((fe.ftypes || {})[f.id.name] || {})[k]; return !q || q === t1; });
      if (L0) for (const k in L0) L[k] = L0[k] === t0 && lT(k) && !LZ.has(k) ? 'T' : L0[k];
      else walk(f0.body, n => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && tys.has((fe.types || {})[n.id.name])) L[n.id.name] = 'T'; });
      fe.ftypes = fe.ftypes || {}; fe.ftypes[nm] = L;
      f0.src0 = f0.id.name; f0.id.name = nm;
      // C: niz znakova se predaje bez & (char *a), ostali tipovi s & (int *a): u zajedničkoj funkciji svi pozivi imaju adresu
      const P0 = (fe.fparams && fe.fparams[nm]) || [];
      for (const [f] of more) {
        const dq = (fe.fparams && fe.fparams[f.id.name]) || [], ix = P0.map((t, i) => (t === 'ptr:' && !/^(ptr|ref|ptrarr):/.test(dq[i] || '') ? i : -1)).filter(i => i >= 0);
        if (ix.length) addrFix[f.id.name] = ix;
      }
      for (const [f] of more) funcs.splice(funcs.indexOf(f), 1);
    }
    if (Object.keys(ren).length) walk(ast, n => {
      if (n.type !== 'CallExpression' || n.callee.type !== 'Identifier' || !ren[n.callee.name]) return;
      for (const i of addrFix[n.callee.name] || []) if (n.arguments[i]) { const a = n.arguments[i]; n.arguments[i] = { type: 'CallExpression', callee: { type: 'Identifier', name: '__addr' }, arguments: [a], start: a.start, end: a.end }; }
      n.callee.name = ren[n.callee.name];
    }, true);
  }
  // globalne varijable: izvan funkcija (C, C++, Java, C#: izvan main; pseudokod: prije početka;
  //   Python, JavaScript: varijable glavnog programa koje funkcije koriste)
  const hasMainFn = ast.body.some(n => n.type === 'FunctionDeclaration' && n.id.name === 'main');
  const tgts = st => { const r = []; if (st.type === 'VariableDeclaration') st.declarations.forEach(d => d.id.type === 'Identifier' && r.push(d.id.name)); else if (st.type === 'ExpressionStatement' && st.expression.type === 'AssignmentExpression' && st.expression.left.type === 'Identifier') r.push(st.expression.left.name); return r; };
  const GLOB = new Set(); let GSTMTS = [];
  // vlastita imena funkcije; u Pythonu je lokalna i svaka varijabla kojoj funkcija pridružuje vrijednost, osim uz global
  function ownN(f) {
    const own = new Set(f.params.map(p => p.name)); walk(f.body, n => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') own.add(n.id.name); });
    if (fe.from === 'py' && fe.pyg) { const g = fe.pyg[f.id.name] || new Set(), a = l => { if (!l) return; if (l.type === 'Identifier') { if (!g.has(l.name)) own.add(l.name); } else if (l.type === 'ArrayPattern') l.elements.forEach(a); }; walk(f.body, n => { if (n !== f.body && isFn(n)) return false; if (n.type === 'AssignmentExpression') a(n.left); if (n.type === 'UpdateExpression') a(n.argument); if (n.type === 'ForOfStatement') a(n.left); }); }
    return own;
  }
  if (hasMainFn) {
    // globalna varijabla bez početne vrijednosti (int n;) ima vrijednost 0
    ast.body.forEach(n => { if (n.type === 'VariableDeclaration') n.declarations.forEach(d => {
      if (d.init || d.id.type !== 'Identifier' || !fe.types) return; const t = fe.types[d.id.name], v = { int: 0, long: 0, double: 0, float: 0, string: '', char: '\0', bool: false }[t]; if (v === undefined) return;
      d.init = { type: 'Literal', value: v, raw: t === 'double' || t === 'float' ? '0.0' : t === 'char' ? "'\\0'" : JSON.stringify(v), start: d.end, end: d.end, loc: d.loc };
    }); });
    GSTMTS = normalize(ast.body.filter(n => n.type !== 'FunctionDeclaration'));
    const mb = (ast.body.find(n => n.type === 'FunctionDeclaration' && n.id.name === 'main') || { body: { body: [] } }).body.body;
    main.length = 0; main.push(...mb);
    GSTMTS.forEach(st => tgts(st).forEach(v => GLOB.add(v)));
    GSTMTS = GSTMTS.filter(st => !(st.type === 'VariableDeclaration' && st.declarations.every(d => !d.init)));
  } else if (funcs.length) {
    const ms = normalize(main), top = new Set();
    ms.forEach(st => walk(st, n => { if (isFn(n)) return false; if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') top.add(n.left.name); if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') top.add(n.id.name); }));
    const want = fe.globals ? new Set(fe.globals) : null;
    for (const f of funcs) {
      const own = ownN(f);
      walk(f.body, n => { if (n.type === 'Identifier' && top.has(n.name) && !own.has(n.name) && (!want || want.has(n.name))) GLOB.add(n.name); });
    }
    if (want) want.forEach(v => top.has(v) && GLOB.add(v));
    // početne vrijednosti globalnih varijabli: naredbe na početku programa koje ih postavljaju (bez učitavanja i poziva funkcija)
    const pure = st => { let ok = true; walk(st, n => { if (n.type === 'CallExpression' && !/^(__arru?|__new|__init|__ci|__tup|__pair)$/.test(calleeName(n) || '')) ok = false; }); return ok; };
    //   između njih smiju stajati i obične varijable (x = 5): one ostaju u glavnom programu
    if (GLOB.size) {
      const up = [], rest = [], done = new Set(), seen = new Set(); let k = 0;
      for (; k < ms.length && tgts(ms[k]).length && pure(ms[k]); k++) {
        const t = tgts(ms[k]), g = t.every(v => GLOB.has(v)); if (!g && t.some(v => GLOB.has(v))) break;
        if (g) { let dep = false; if (t.some(v => done.has(v) || seen.has(v)) && rest.length) break; walk(ms[k], n => { if (n.type === 'Identifier' && !t.includes(n.name) && seen.has(n.name)) dep = true; }); if (dep) break; up.push(ms[k]); t.forEach(v => done.add(v)); }
        else { rest.push(ms[k]); t.forEach(v => seen.add(v)); }
      }
      GSTMTS = up; main.length = 0; main.push(...rest, ...ms.slice(k));
    }
  }
  for (const [nm] of Object.entries(FDECL)) GLOB.delete(nm);
  let mainStmts = normalize(main);
  // a trailing "return 0" of main is not needed in the program body
  mainStmts = mainStmts.filter((s, i) => !(s.type === 'ReturnStatement' && i === mainStmts.length - 1));
  // tipovi globalnih varijabli vrijede u svim funkcijama
  const GS = scope(GSTMTS, withLocal(seed, 'main'));
  for (const v of GLOB) { const t = GS.env.get(v); if (t && !seed.get(v)) seed.set(v, t); }
  // function return types and parameter types
  for (const f of funcs) {
    const fs = scope(normalize(f.body.body), withLocal(seed, f.id.name), f.params.map(p => p.name));
    let rt;
    walk(f.body, n => { if (n !== f && isFn(n)) return false; if (n.type === 'ReturnStatement' && n.argument) rt = join(rt, typeOf(n.argument, fs.env) || 'int'); });
    seed.set('fn:' + f.id.name, (fe.rets && fe.rets[f.id.name]) || rt || 'void');
  }
  // imenovane lambde: povratni tip za pozive f(…)
  for (const nm in LAMV) if (!FDECL[nm]) { const f = LAMV[nm], le = new Map(seed); f.params.forEach((p, i) => le.set(p.name, (f.ptypes && f.ptypes[i]) || 'int')); seed.set('fn:' + nm, lamRet(f, le)); }
  for (const f in fe.tplRet || {}) if (funcs.some(x => x.id.name === f)) { seed.set('fn:' + f, 'T'); seed.set('tpl:' + f, fe.tplRet[f]); }
  let M = scope(mainStmts, withLocal(seed, 'main'), [...GLOB]);
  // globalne varijable koje funkcija ne deklarira sama
  const fGlob = f => { const own = ownN(f); return [...GLOB].filter(v => !own.has(v)); };
  // parameter types from the calls
  const ptypes = {}, pset = {};
  const allStmts = [...mainStmts, ...funcs];
  // argument unutar druge funkcije: tip njezina parametra ili lokalnog polja, a ne istoimene varijable glavnog programa
  const inFn = (g, a) => {
    a = a && bare(a); if (!g || g.type !== 'FunctionDeclaration' || !a || a.type !== 'Identifier') return null;
    const q = g.params.findIndex(p => p.name === a.name);
    if (q >= 0) { const d = ((fe.fparams && fe.fparams[g.id.name]) || [])[q]; return d && !/:$/.test(d) ? d.replace(/^ptrarr:/, 'arr:').replace(/^ref:/, '') : ptypes[g.id.name + ':' + a.name] || '?'; }
    let t = null; walk(g.body, n => { if (t) return false; if (isFn(n)) return false; if (n.type === 'VariableDeclarator' && n.id.name === a.name && n.init) t = typeOf(n.init, M.env); if (n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'Identifier' && n.left.name === a.name) t = typeOf(n.right, M.env); }); return t && /^arr:/.test(t) ? t : null;
  };
  const fromCalls = () => { fromCalls1(); for (let k = 0; k < 4; k++) { const b = JSON.stringify(ptypes); fromCalls1(); if (JSON.stringify(ptypes) === b) break; } };
  const fromCalls1 = () => allStmts.forEach(st => walk(st, n => {
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier') {
      const f = funcs.find(x => x.id.name === n.callee.name);
      if (f) f.params.forEach((p, i) => { const k = f.id.name + ':' + p.name, t = inFn(st, n.arguments[i]) || typeOf(n.arguments[i], M.env); if (t === '?') return; ptypes[k] = join(ptypes[k], t); (pset[k] = pset[k] || new Set()).add(t); });
    }
  }));
  fromCalls();
  // Python i JavaScript: povratni tip ovisi o tipovima parametara, a oni o pozivima: def g(x, y): return x + y uz g(1, 2.5) → double
  for (let k = 0; k < 4; k++) {
    let ch = false;
    for (const f of funcs) {
      const dp = (fe.fparams && fe.fparams[f.id.name]) || []; if (fe.rets && fe.rets[f.id.name] || dp.some(x => x && !/:$/.test(x)) || !/^(int|double)$/.test(seed.get('fn:' + f.id.name) || '')) continue;
      const le = new Map(withLocal(seed, f.id.name)); let any = false; f.params.forEach(p => { const t = ptypes[f.id.name + ':' + p.name]; if (/^(?:arr:)*(double|string)$/.test(t || '') || /^arr:/.test(t || '') && /^(?:py|js)$/.test(fe.from || '')) { le.set(p.name, t); any = true; } }); if (!any) continue;
      const fs = scope(normalize(f.body.body), le, f.params.map(p => p.name)); let rt; walk(f.body, n => { if (n !== f && isFn(n)) return false; if (n.type === 'ReturnStatement' && n.argument) rt = join(rt, typeOf(n.argument, fs.env) || 'int'); });
      if (/^(double|string)$/.test(rt || '') && rt !== seed.get('fn:' + f.id.name)) { seed.set('fn:' + f.id.name, rt); ch = true; }
    }
    if (!ch) break; for (const o of [ptypes, pset]) for (const x in o) delete o[x]; M = scope(mainStmts, withLocal(seed, 'main'), [...GLOB]); fromCalls();
  }
  // Python i JavaScript: funkcija koja u cjelobrojno polje upisuje decimalne vrijednosti: polje je decimalno i u pozivatelju
  if (/^(?:py|js)$/.test(fe.from || '') && !fe.fixed) for (let k = 0; k < 4; k++) {
    let ch = false;
    for (const f of funcs) {
      const le = new Map(withLocal(seed, f.id.name)); f.params.forEach(p => { const t = ptypes[f.id.name + ':' + p.name]; if (t) le.set(p.name, t); });
      if (!f.params.some(p => /^(?:arr:)+int$/.test(le.get(p.name) || ''))) continue; const fs = scope(normalize(f.body.body), le, f.params.map(p => p.name), true);
      if (f.params.some(p => /^(?:arr:)+double$/.test(fs.env.get(p.name) || '') && /^(?:arr:)+int$/.test(le.get(p.name) || '')) && seed.get('fn:' + f.id.name) === 'int') { let rt; walk(f.body, n => { if (n !== f && isFn(n)) return false; if (n.type === 'ReturnStatement' && n.argument) rt = join(rt, typeOf(n.argument, fs.env) || 'int'); }); if (rt === 'double') seed.set('fn:' + f.id.name, rt); }
      f.params.forEach((p, i) => {
        const t = fs.env.get(p.name); if (!/^(?:arr:)+int$/.test(le.get(p.name) || '') || !/^(?:arr:)+double$/.test(t || '')) return; ch = true; ptypes[f.id.name + ':' + p.name] = t;
        for (const g of [...mainStmts.map(s => [s, null]), ...funcs.map(s => [s.body, s])]) walk(g[0], n => {
          if (n.type !== 'CallExpression' || n.callee.type !== 'Identifier' || n.callee.name !== f.id.name || !n.arguments[i]) return; const a = bare(n.arguments[i]); if (a.type !== 'Identifier') return;
          if (g[1] && g[1].params.some(q => q.name === a.name)) { ptypes[g[1].id.name + ':' + a.name] = t; return; }
          if (GLOB.has(a.name) && !(g[1] && ownN(g[1]).has(a.name))) { seed.set(a.name, t); return; } fe.ftypes = fe.ftypes || {}; const fn = g[1] ? g[1].id.name : 'main'; (fe.ftypes[fn] = fe.ftypes[fn] || {})[a.name] = t;
        });
      });
    }
    if (!ch) break; M = scope(mainStmts, withLocal(seed, 'main'), [...GLOB]);
  }
  // funkcija usporedbe u sortiranju: parametri su elementi polja
  for (const so of SORTS) {
    const c = so.cmp && bare(so.cmp), f = c && c.type === 'Identifier' && funcs.find(x => x.id.name === c.name);
    const t = typeOf(so.arr, M.env) || '';
    if (f && t.startsWith('arr:')) f.params.slice(0, 2).forEach(p => { ptypes[f.id.name + ':' + p.name] = join(ptypes[f.id.name + ':' + p.name], t.slice(4)); });
  }

  /* pokazivači i reference
     C, C++, pseudokod: izravno (&a, *p); C++ reference ostaju, u C-u i pseudokodu postaju pokazivači;
     C#: pokazivač ili referenca kao parametar je ref parametar; inače (i u Javi, Pythonu, JS-u) "kutija": niz s jednim elementom */
  const derefs = (f, x) => { let u = false; walk(f.body, n => { if (n.type === 'CallExpression' && /^__(deref|store)$/.test(calleeName(n)) && n.arguments[0] && bare(n.arguments[0]).type === 'Identifier' && bare(n.arguments[0]).name === x) u = true; }); return u; };
  const FP = {};
  // C++: funkcija bez zadanih tipova (Python, JavaScript) koja se poziva s različitim tipovima postaje predložak
  //   def my_swap(_ref_a, _ref_b) pozvan s int, double i string  →  template <typename T> void my_swap(T &a, T &b)
  const TPL = {};
  if (CPP) for (const f of funcs) {
    const dp = (fe.fparams && fe.fparams[f.id.name]) || [], mark = /^_template_/.test(f.id.name);
    const tsOf = p => [...(pset[f.id.name + ':' + p.name] || [])].filter(Boolean).map(t => t.replace(/^(?:ref:|ptr:|(?:arr:)+)/, '')).sort(), SZ = mark ? szN(f) : new Set();
    const ok = (p, i) => !(dp[i] && !/^(?:ref:|ptr:|(?:arr:)+)$/.test(dp[i])) && !(SZ.has(p.name) && tsOf(p).join() === 'int') && tsOf(p).length && tsOf(p).every(t => /^(int|double|string|char|bool)$/.test(t));
    // s oznakom _template_: parametri s istim tipovima kao prvi takav (inače oni koji dobivaju različite tipove)
    const first = f.params.findIndex((p, i) => ok(p, i) && (tsOf(p).length > 1 || mark));
    const key = first >= 0 ? tsOf(f.params[first]).join() : null;
    const ix = f.params.map((p, i) => (ok(p, i) && (tsOf(p).length > 1 || (mark && tsOf(p).join() === key)) ? i : -1)).filter(i => i >= 0);
    // samo brojevi uz još jedan brojčani parametar: običan double, ne predložak
    if (ix.length && !mark && ix.every(i => tsOf(f.params[i]).every(t => /^(int|double)$/.test(t))) && f.params.some((p, i) => !ix.includes(i) && /^(int|double)$/.test(ptypes[f.id.name + ':' + p.name] || ''))) continue;
    if (ix.length) TPL[f.id.name] = ix;

    // z = 0; z += a[i] → T z = 0
    if (ix.length && /^(py|js)$/.test(fe.from)) {
      const N = new Set(ix.map(i => f.params[i].name)), Z = new Set(), num = e => { e = e && bare(e); return !!e && e.type === 'Literal' && typeof e.value === 'number'; }; walk(f.body, n => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && num(n.init)) Z.add(n.id.name); if (n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'Identifier' && num(n.right)) Z.add(n.left.name); });
      const isT = e => { e = bare(e); return e.type === 'Identifier' ? N.has(e.name) : e.type === 'MemberExpression' && e.computed ? isT(e.object) : e.type === 'BinaryExpression' && /^[-+*\/]$/.test(e.operator) ? isT(e.left) || isT(e.right) : e.type === 'CallExpression' && /^(max|min|abs)$/.test(calleeName(e)) ? e.arguments.some(isT) : false; };
      for (let k = 0; k < 3; k++) walk(f.body, n => { if (n.type === 'ForOfStatement' && isT(n.right)) { const l = n.left.declarations ? n.left.declarations[0].id : n.left; if (l.type === 'Identifier') N.add(l.name); } if (n.type === 'VariableDeclarator' && n.init && n.id.type === 'Identifier' && isT(n.init) && !SZ.has(n.id.name)) { N.add(n.id.name); if (fe.from === 'js') { fe.ftypes = fe.ftypes || {}; (fe.ftypes[f.id.name] = fe.ftypes[f.id.name] || {})[n.id.name] = 'T'; } } if (n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'Identifier' && !Z.has(n.left.name) && !SZ.has(n.left.name) && isT(n.right)) N.add(n.left.name); if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && Z.has(n.left.name) && !SZ.has(n.left.name) && isT(n.right)) { N.add(n.left.name); fe.ftypes = fe.ftypes || {}; (fe.ftypes[f.id.name] = fe.ftypes[f.id.name] || {})[n.left.name] = 'T'; } });
    }
  }
  // parametar koji se samo prosljeđuje dalje kao pokazivač je i sam pokazivač
  const passes = (f, x) => { let u = false; walk(f.body, n => { if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && FP[n.callee.name]) n.arguments.forEach((a, i) => { if (bare(a).type === 'Identifier' && bare(a).name === x && /^ptr:/.test(FP[n.callee.name][i] || '')) u = true; }); }); return u; };
  for (let k = 0; k < 3; k++) for (const f of funcs) {
    const dp = (fe.fparams && fe.fparams[f.id.name]) || [];
    FP[f.id.name] = f.params.map((p, i) => {
      // 'ref:' bez tipa: referenca prepoznata u Pythonu ili JavaScriptu (_ref_a), tip iz poziva
      const t = TPL[f.id.name] && TPL[f.id.name].includes(i) ? (/^(?:ref:|ptr:|(?:arr:)+)$/.test(dp[i] || '') ? dp[i] + 'T' : ((ptypes[f.id.name + ':' + p.name] || '').match(/^(?:arr:)+/) || [''])[0] + 'T')
        : dp[i] === 'ref:' ? 'ref:' + (ptypes[f.id.name + ':' + p.name] || 'int')
        : dp[i] === 'ptr:' || dp[i] === 'arr:' ? dp[i] + (ptypes[f.id.name + ':' + p.name] || 'int').replace(/^(ptr|ref|arr):/, '') : dp[i] || ptypes[f.id.name + ':' + p.name] || 'int';
      return t.startsWith('ptrarr:') ? (derefs(f, p.name) || passes(f, p.name) ? 'ptr:' : 'arr:') + t.slice(7) : t;
    });
  }
  // struktura iz Pythona, JavaScripta, Jave i C#-a koju funkcija mijenja: u C++-u referenca, u C-u i pseudokodu pokazivač
  //   (osim kad svaki poziv predaje kopiju: tada je to parametar po vrijednosti)
  if (!STVAL && (C || CPP || PS || CSS)) for (const f in STMUT) if (FP[f]) for (const i of STMUT[f]) {
    if (!/^st:/.test(FP[f][i] || '')) continue;
    let calls = 0, copies = 0;
    walk(ast, n => { if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === f && n.arguments[i]) { calls++; if (calleeName(bare(n.arguments[i])) === '__copy') copies++; } });
    if (!(calls && calls === copies)) FP[f][i] = 'ref:' + FP[f][i];
  }
  // povratni tip predloška: T ako vraća vrijednost tipa T; poziv tada ima tip argumenta (tpl:ime = indeks parametra)
  for (const f in TPL) {
    const fd = funcs.find(x => x.id.name === f), le = withLocal(seed, f);
    fd.params.forEach((p, i) => le.set(p.name, FP[f][i]));
    const fs = scope(normalize(fd.body.body), le, fd.params.map(p => p.name));
    let rt;
    walk(fd.body, n => { if (n !== fd && isFn(n)) return false; if (n.type === 'ReturnStatement' && n.argument) rt = rt || typeOf(n.argument, fs.env); });
    if (rt === 'T' && !(fe.rets && fe.rets[f])) for (const e of [seed, M.env]) { e.set('fn:' + f, 'T'); e.set('tpl:' + f, TPL[f][0]); }
  }
  const isPR = t => /^(ptr|ref):/.test(t || '');
  // Python i JavaScript: parametar-referenca (ili pokazivač na jednu vrijednost) vraća se iz funkcije
  //   void swap(int &a, int &b)  →  def swap(_ref_a, _ref_b): … return _ref_a, _ref_b   i   x, y = swap(x, y)
  //   int f(int &a)              →  … return vrijednost, _ref_a                          i   r, x = f(x)
  // kad to nije moguće (pokazivač u main, aritmetika pokazivača, poziv u uvjetu petlje …) ostaje "kutija" (niz s jednim elementom)
  const RTF = (PY || JS) ? refTuples() : null;
  function refTuples() {
    const RF = {};
    for (const f of funcs) { const ix = FP[f.id.name].map((t, i) => (isPR(t) && !/^(ptr|ref):(tup<|arr:)/.test(t) ? i : -1)).filter(i => i >= 0); if (ix.length) RF[f.id.name] = ix; }
    if (!Object.keys(RF).length) return null;
    if (Object.keys(fe.types || {}).some(k => isPR(fe.types[k]))) return null;
    const isCall = n => n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && RF[n.callee.name];
    const lval = a => { a = bare(a); if (a.type === 'CallExpression' && calleeName(a) === '__addr') a = bare(a.arguments[0]); return a.type === 'Identifier' || (a.type === 'MemberExpression' && (a.computed || STRUCTS.size > 0)) ? a : null; };
    let ok = true;
    // pozivi: samo kao naredba, x = f(…) ili deklaracija s f(…); argumenti za reference su varijable ili elementi polja
    const okCall = c => RF[c.callee.name].every(i => c.arguments[i] && lval(c.arguments[i])) && !c.arguments.some(a => { let x = false; walk(a, n => { if (isCall(n)) x = true; }); return x; });
    const stmtCall = st => {
      if (st.type === 'ExpressionStatement') {
        const e = st.expression;
        if (isCall(bare(e))) return { call: bare(e), target: null };
        if (e.type === 'AssignmentExpression' && e.operator === '=' && (e.left.type === 'Identifier' || (e.left.type === 'MemberExpression' && e.left.computed)) && isCall(bare(e.right))) return { call: bare(e.right), target: e.left };
      }
      if (st.type === 'VariableDeclaration' && st.declarations.length === 1 && st.declarations[0].init && st.declarations[0].id.type === 'Identifier' && isCall(bare(st.declarations[0].init))) return { call: bare(st.declarations[0].init), target: st.declarations[0].id, decl: true };
      return null;
    };
    const hasRF = n => { let x = false; walk(n, m => { if (isCall(m)) x = true; }); return x; };
    // if (…) swap(a, b);  →  blok, da poziv postane naredba u popisu naredbi
    [...mainStmts, ...funcs].forEach(r => walk(r, n => {
      for (const k of ['consequent', 'alternate', 'body']) {
        const c = n[k];
        if (c && !Array.isArray(c) && /^(ExpressionStatement|VariableDeclaration|ReturnStatement|IfStatement|WhileStatement|DoWhileStatement|SwitchStatement)$/.test(c.type) && hasRF(c) && /^(IfStatement|ForStatement|ForOfStatement|ForInStatement|WhileStatement|DoWhileStatement)$/.test(n.type))
          n[k] = { type: 'BlockStatement', body: [c], start: c.start, end: c.end };
      }
    }));
    const good = new Set();
    const scan = list => list.forEach(st => {
      const sc = stmtCall(st);
      if (sc && okCall(sc.call)) good.add(sc.call);
    });
    const lists = root => { const L = [root]; walk({ type: 'X', body: root }, n => { if (n.type === 'BlockStatement') L.push(n.body); if (n.type === 'SwitchCase') L.push(n.consequent); }); return L; };
    [mainStmts, ...funcs.map(f => f.body.body)].forEach(r => lists(r).forEach(scan));
    // poziv unutar izraza (cout << f(x), y = 2 * f(x), if (f(x) > 3), return f(x) + 1, while (f(x) < 9)):
    // izvlači se ispred naredbe u pomoćnu varijablu: _f, x = f(x)
    const heads = st => st.type === 'ExpressionStatement' ? [st.expression] : st.type === 'VariableDeclaration' ? st.declarations.map(d => d.init).filter(Boolean)
      : st.type === 'ReturnStatement' ? (st.argument ? [st.argument] : []) : /^(IfStatement|WhileStatement|DoWhileStatement)$/.test(st.type) ? [st.test] : st.type === 'SwitchStatement' ? [st.discriminant]
      : st.type === 'ForStatement' ? [st.init, st.test, st.update].filter(Boolean) : [];
    const HO = new Set(); // naredbe s pozivima koji se izvlače
    // argument za referencu mora biti varijabla ili element polja (bez poziva); poziv u lambdi ostaje kutija
    const okPR = c => RF[c.callee.name].every(i => c.arguments[i] && lval(c.arguments[i]) && !hasRF(c.arguments[i]));
    const scanH = list => list.forEach(st => {
      if (good.has((stmtCall(st) || {}).call)) return;
      const hs = heads(st);
      if (!hs.some(hasRF)) return;
      hs.forEach(h => walk(h, n => { if (isFn(n) && hasRF(n)) ok = false; if (isCall(n) && !okPR(n)) ok = false; }));
      HO.add(st);
    });
    [mainStmts, ...funcs.map(f => f.body.body)].forEach(r => lists(r).forEach(scanH));
    const hoisted = new Set();
    HO.forEach(st => heads(st).forEach(h => walk(h, n => { if (isCall(n)) hoisted.add(n); })));
    // pokazivač-parametar: samo *p, *p = v i predaja dalje; referenca: kao obična varijabla
    const all = [...mainStmts, ...funcs];
    all.forEach(r => walk(r, n => {
      if (n.type === 'CallExpression' && isCall(n) && !good.has(n) && !hoisted.has(n)) ok = false;
      if (n.type === 'Identifier' && RF[n.name]) { /* provjera ispod */ }
      if (n.type === 'CallExpression' && /^(__addr|__ref)$/.test(calleeName(n))) {
        let inArg = false;
        [...good, ...hoisted].forEach(c => RF[c.callee.name].forEach(i => { if (bare(c.arguments[i]) === n) inArg = true; }));
        if (!inArg) ok = false;
      }
    }));
    // ime funkcije bez poziva (npr. funkcija usporedbe)
    all.forEach(r => walk(r, n => { if (n.type === 'CallExpression') { n.arguments.forEach(a => { if (bare(a).type === 'Identifier' && RF[bare(a).name]) ok = false; }); } }));
    for (const f of funcs) {
      const ix = RF[f.id.name]; if (!ix) continue;
      for (const i of ix) {
        const p = f.params[i].name, ptr = FP[f.id.name][i].startsWith('ptr:');
        walk(f.body, n => {
          if (!ptr || n.type !== 'CallExpression') return;
          const nm = calleeName(n);
          if (/^__(deref|store)$/.test(nm) && bare(n.arguments[0]).type === 'Identifier' && bare(n.arguments[0]).name === p) { n.__okp = true; return; }
        });
        if (ptr) {
          // svaka druga pojava p (osim *p, *p = v i predaje funkciji kao pokazivač) → kutija
          const fine = new Set();
          walk(f.body, n => {
            if (n.type === 'CallExpression' && n.__okp) fine.add(bare(n.arguments[0]));
            if (isCall(n)) RF[n.callee.name].forEach(k => { const a = bare(n.arguments[k] || {}); if (a.type === 'Identifier' && a.name === p) fine.add(a); });
          });
          walk(f.body, n => { if (n.type === 'Identifier' && n.name === p && !fine.has(n)) ok = false; if (n.type === 'MemberExpression' && !n.computed && n.property.name === p) fine.add(n.property); });
        }
      }
    }
    if (!ok) return null;
    // promjene
    const ren = (node, map) => {
      const go = (n, parent, key) => {
        if (!n || typeof n !== 'object') return n;
        if (Array.isArray(n)) { for (let k = 0; k < n.length; k++) n[k] = go(n[k], n, k); return n; }
        if (typeof n.type !== 'string') return n;
        if (n.type === 'CallExpression' && n.__okp) {
          const id = { type: 'Identifier', name: map.get(bare(n.arguments[0]).name), start: n.start, end: n.end };
          if (calleeName(n) === '__deref') return id;
          return { type: 'AssignmentExpression', operator: '=', left: id, right: go(n.arguments[1], n, 'right'), start: n.start, end: n.end };
        }
        if (n.type === 'Identifier' && map.has(n.name) && !(parent && parent.type === 'MemberExpression' && key === 'property' && !parent.computed) && !(parent && parent.type === 'Property' && key === 'key')) return { ...n, name: map.get(n.name) };
        for (const k in n) { if (k === 'loc') continue; const c = n[k]; if (c && typeof c === 'object') n[k] = go(c, n, k); }
        return n;
      };
      return go(node, null, null);
    };
    const tup = (xs, s) => xs.length === 1 ? xs[0] : { type: 'CallExpression', callee: { type: 'Identifier', name: '__tup' }, arguments: xs, start: s.start, end: s.end, __rt: true };
    const info = {};
    for (const f of funcs) {
      const ix = RF[f.id.name]; if (!ix) continue;
      const map = new Map(ix.map(i => [f.params[i].name, '_ref_' + f.params[i].name]));
      const ret = seed.get('fn:' + f.id.name) || 'void', types = ix.map(i => FP[f.id.name][i].replace(/^(ptr|ref):/, ''));
      ren(f.body, map);
      ix.forEach(i => { f.params[i].name = map.get(f.params[i].name); FP[f.id.name][i] = types[ix.indexOf(i)]; });
      const refs = () => ix.map(i => ({ type: 'Identifier', name: f.params[i].name }));
      // povratak: vrijednost (ako je ima) i reference
      walk(f.body, n => { if (n !== f.body && isFn(n)) return false; if (n.type === 'ReturnStatement') { n.argument = tup([...(n.argument ? [n.argument] : []), ...refs()], n.argument || n); } });
      const bb = f.body.body, last = bb[bb.length - 1];
      if (!last || last.type !== 'ReturnStatement') bb.push({ type: 'ReturnStatement', argument: tup(refs(), f.body), start: f.body.end, end: f.body.end });
      const all = [...(ret === 'void' ? [] : [ret]), ...types];
      seed.set('fn:' + f.id.name, all.length === 1 ? all[0] : mkTup(all));
      info[f.id.name] = { void: ret === 'void' };
    }
    // pozivi: x, y = swap(x, y);  r, x = f(x)
    const fix = list => list.forEach((st, k) => {
      const sc = stmtCall(st); if (!sc || !good.has(sc.call)) return;
      const c = sc.call, ix = RF[c.callee.name];
      const tg = ix.map(i => { const x = lval(c.arguments[i]); c.arguments[i] = x; return x; });
      const res = info[c.callee.name].void ? [] : [sc.target ? sc.target : null];
      // rezultat u istoj varijabli kao referenca: vrijedi rezultat (pridruživanje je posljednje)
      const refT = tg.map(x => (sc.target && nkey(x) === nkey(sc.target) ? null : x));
      const els = [...res, ...refT];
      const left = els.length === 1 ? els[0] : { type: 'ArrayPattern', elements: els };
      list[k] = { type: 'ExpressionStatement', expression: { type: 'AssignmentExpression', operator: '=', left, right: c, start: st.start, end: st.end, __rt: true }, start: st.start, end: st.end, loc: st.loc };
    });
    [mainStmts, ...funcs.map(f => f.body.body)].forEach(r => lists(r).forEach(fix));
    // izvlačenje: izraz se "spušta" u naredbe ispred (redom izvođenja); && || ?: postaju if, petlje while (true)
    const used = new Set();
    [...mainStmts, ...funcs].forEach(r => walk(r, n => { if (n.type === 'Identifier') used.add(n.name); }));
    const fresh = b => { let k = 0, nm = b; while (used.has(nm)) nm = b + (++k); used.add(nm); return nm; };
    const repl = (root, from, to) => {
      const go = n => {
        if (!n || typeof n !== 'object') return n;
        if (n === from) return to;
        if (Array.isArray(n)) { for (let k = 0; k < n.length; k++) n[k] = go(n[k]); return n; }
        if (typeof n.type !== 'string') return n;
        for (const k in n) { if (k === 'loc') continue; const c = n[k]; if (c && typeof c === 'object') n[k] = go(c); }
        return n;
      };
      return go(root);
    };
    const id = nm => ({ type: 'Identifier', name: nm });
    const asg = (l, r) => ({ type: 'ExpressionStatement', expression: { type: 'AssignmentExpression', operator: '=', left: typeof l === 'string' ? id(l) : l, right: r, __rt: true } });
    const blk = b => ({ type: 'BlockStatement', body: b });
    const iff = (t, c, a) => ({ type: 'IfStatement', test: t, consequent: blk(c), alternate: a ? blk(a) : null });
    const not = t => notOf(t);
    const T0 = { type: 'Literal', value: true, raw: 'true' }, F0 = { type: 'Literal', value: false, raw: 'false' };
    let inMain = false;
    const declT = (nm, t) => { if (inMain) { M.names.push(nm); M.env.set(nm, t); } };
    const within = (arr, x) => { let f = false; arr.forEach(r => walk(r, n => { if (n === x) f = true; })); return f; };
    const low = (n, pre, C) => {
      if (!n || typeof n !== 'object' || typeof n.type !== 'string' || !hasRF(n) || isFn(n)) return n;
      if (n.type === 'LogicalExpression' && hasRF(n.right)) {
        const l = low(n.left, pre, C), t = fresh('_u');
        declT(t, 'bool');
        pre.push(asg(t, l));
        const inner = [];
        C.chain.push(inner); const r = low(n.right, inner, C); C.chain.pop();
        inner.push(asg(t, r));
        pre.push(iff(n.operator === '&&' ? id(t) : not(id(t)), inner));
        return id(t);
      }
      if (n.type === 'ConditionalExpression' && (hasRF(n.consequent) || hasRF(n.alternate))) {
        const tst = low(n.test, pre, C), t = fresh('_u'), a = [], b = [];
        declT(t, typeOf(n.consequent, M.env) || 'int');
        C.chain.push(a); const x = low(n.consequent, a, C); C.chain.pop(); a.push(asg(t, x));
        C.chain.push(b); const y = low(n.alternate, b, C); C.chain.pop(); b.push(asg(t, y));
        pre.push(iff(tst, a, b));
        return id(t);
      }
      if (isCall(n)) {
        const fn = n.callee.name, ix = RF[fn];
        n.arguments = n.arguments.map((a, i) => (ix.includes(i) ? a : low(a, pre, C)));
        const tg = ix.map(i => { const x = lval(n.arguments[i]); n.arguments[i] = x; return x; });
        const keys = new Set(tg.map(nkey));
        // ista varijabla pročitana prije poziva, a još nije izračunata: sačuva se stara vrijednost (cout << x << f(x))
        for (const r of C.reads) {
          if (!(r.end !== undefined && n.start !== undefined && r.end <= n.start && keys.has(nkey(r))) || C.rep.has(r) || within(C.chain, r)) continue;
          const nm = fresh('_' + (r.type === 'Identifier' ? r.name : 'staro'));
          declT(nm, typeOf(r, M.env) || 'int');
          const sn = asg(nm, r);
          C.chain[0].push(sn);
          C.rep.set(r, id(nm)); C.snap.set(r, sn);
        }
        const tmp = fresh('_' + fn), all = seed.get('fn:' + fn) || 'int';
        declT(tmp, isTup(all) ? tupEls(all)[0] : all);
        pre.push({ type: 'ExpressionStatement', expression: { type: 'AssignmentExpression', operator: '=', left: { type: 'ArrayPattern', elements: [id(tmp), ...tg] }, right: n, __rt: true } });
        return id(tmp);
      }
      for (const k in n) {
        if (k === 'loc') continue;
        const c = n[k];
        if (Array.isArray(c)) { for (let q = 0; q < c.length; q++) c[q] = low(c[q], pre, C); } else if (c && typeof c.type === 'string') n[k] = low(c, pre, C);
      }
      return n;
    };
    // pročitane varijable i elementi (bez lijeve strane pridruživanja)
    const readsOf = hs => {
      const R = [];
      hs.forEach(h => walk(h, n => {
        if (isFn(n)) return false;
        if (n.type === 'AssignmentExpression') { walk(n.right, m => { if (m.type === 'Identifier' || (m.type === 'MemberExpression' && m.computed)) R.push(m); }); return false; }
        if (n.type === 'Identifier' || (n.type === 'MemberExpression' && n.computed)) R.push(n);
      }));
      return R;
    };
    // stara vrijednost treba samo ako je pročitana varijabla ostala u konačnom izrazu
    const unsnap = (C, fin) => C.snap.forEach((sn, r) => {
      if (within(fin, r)) return;
      C.rep.delete(r);
      const i = C.chain[0].indexOf(sn); if (i >= 0) C.chain[0].splice(i, 1);
    });
    // izraz e kao niz naredbi: { pre, e }
    const lowE = e => { const pre = [], C = { chain: [pre], reads: readsOf([e]), rep: new Map() }; let x = low(e, pre, C); C.rep.forEach((to, from) => { x = repl(x, from, to); }); return { pre, e: x }; };
    const exprSt = e => ({ type: 'ExpressionStatement', expression: e });
    const hoist = list => {
      for (let k = 0; k < list.length; k++) {
        const st = list[k];
        if (!HO.has(st)) continue;
        let out;
        if (st.type === 'WhileStatement') {
          // while (f(x) < 9) { … }  →  while (true) { _f, x = f(x); if (!(_f < 9)) break; … }
          const body = st.body.type === 'BlockStatement' ? st.body.body : [st.body], t = lowE(st.test);
          out = [{ ...st, test: T0, body: blk([...t.pre, iff(not(t.e), [{ type: 'BreakStatement' }]), ...body]) }];
        } else if (st.type === 'DoWhileStatement') {
          const body = st.body.type === 'BlockStatement' ? st.body.body : [st.body], t = lowE(st.test);
          if (!hasContinue(blk(body))) out = [{ ...st, body: blk([...body, ...t.pre]), test: t.e }];
          else {
            // continue skače na uvjet: uvjet se provjerava na početku svakog prolaza osim prvog
            const fl = fresh('_prvi'); declT(fl, 'bool');
            out = [asg(fl, T0), { type: 'WhileStatement', test: T0, body: blk([iff(not(id(fl)), [...t.pre, iff(not(t.e), [{ type: 'BreakStatement' }])]), asg(fl, F0), ...body]) }];
          }
        } else if (st.type === 'ForStatement') {
          // for (init; uvjet; korak) s pozivom u zaglavlju  →  init; while (true) { uvjet; tijelo; korak }
          const body = st.body.type === 'BlockStatement' ? st.body.body : [st.body];
          const init = !st.init ? [] : st.init.type === 'VariableDeclaration' ? (() => { const r = []; st.init.declarations.forEach(d => { if (d.init) { const x = lowE(d.init); r.push(...x.pre, asg(d.id, x.e)); } }); return r; })() : (() => { const x = lowE(st.init); return [...x.pre, exprSt(x.e)]; })();
          const t = st.test ? lowE(st.test) : null, u = st.update ? lowE(st.update) : null;
          const test = t ? [...t.pre, iff(not(t.e), [{ type: 'BreakStatement' }])] : [], upd = u ? [...u.pre, exprSt(u.e)] : [];
          if (!hasContinue(blk(body))) out = [...init, { type: 'WhileStatement', test: T0, body: blk([...test, ...body, ...upd]) }];
          else {
            const fl = fresh('_prvi'); declT(fl, 'bool');
            out = [...init, asg(fl, T0), { type: 'WhileStatement', test: T0, body: blk([...(upd.length ? [iff(not(id(fl)), upd)] : []), asg(fl, F0), ...test, ...body]) }];
          }
        } else {
          const pre = [], C = { chain: [pre], reads: readsOf(heads(st)), rep: new Map(), snap: new Map() };
          if (st.type === 'ExpressionStatement') st.expression = low(st.expression, pre, C);
          else if (st.type === 'VariableDeclaration') st.declarations.forEach(d => { d.init = low(d.init, pre, C); });
          else if (st.type === 'ReturnStatement') st.argument = low(st.argument, pre, C);
          else if (st.type === 'IfStatement') st.test = low(st.test, pre, C);
          else if (st.type === 'SwitchStatement') st.discriminant = low(st.discriminant, pre, C);
          unsnap(C, heads(st));
          C.rep.forEach((to, from) => repl(st.type === 'IfStatement' ? st.test : st.type === 'SwitchStatement' ? st.discriminant : st, from, to));
          // naredba koja je ostala samo pomoćna varijabla (npr. a && f(x);) nije potrebna
          out = [...pre, ...(st.type === 'ExpressionStatement' && st.expression.type === 'Identifier' && /^_/.test(st.expression.name) ? [] : [st])];
        }
        list.splice(k, 1, ...out);
        k += out.length - 1;
      }
    };
    // unutarnji popisi prvi (petlja kopira svoje tijelo)
    inMain = true; lists(mainStmts).reverse().forEach(hoist);
    inMain = false; funcs.forEach(f => lists(f.body.body).reverse().forEach(hoist));
    return RF;
  }
  const BOXT = PY || JS || JAVA || CS;
  // varijable koje postaju kutije, za svaku funkciju posebno (istoimena varijabla druge funkcije ostaje obična)
  const BXS = new Map(); let bFn = null;
  const B = { add: n => { const k = GLOB.has(n) ? '*' : bFn; (BXS.get(k) || BXS.set(k, new Set()).get(k)).add(n); }, has: n => [bFn, '*'].some(k => BXS.has(k) && BXS.get(k).has(n)) };
  const PRN = new Set([...Object.keys(fe.types || {}).filter(k => isPR(fe.types[k]))]);
  const PRG = new Set(PRN); // pokazivači i reference izvan parametara (vrijede svugdje)
  for (const f of funcs) f.params.forEach((p, i) => { if (isPR(FP[f.id.name][i])) PRN.add(p.name); });
  // parametri-reference vrijede samo u svojoj funkciji: istoimena varijabla u main nije referenca
  let PRS = PRG;
  if (BOXT) {
    const scanB = n => {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'CallExpression') {
        const name = calleeName(n), fp = n.callee.type === 'Identifier' && FP[name];
        if (fp) n.arguments.forEach((a, i) => {
          const b = bare(a), t = fp[i];
          if (isPR(t) && b.type === 'CallExpression' && calleeName(b) === '__addr' && bare(b.arguments[0]).type === 'Identifier') { if (!CS) B.add(bare(b.arguments[0]).name); return; }
          if (t && t.startsWith('ref:') && b.type === 'Identifier' && !PRS.has(b.name)) { if (!CS) B.add(b.name); return; }
          scanB(a);
        });
        else {
          if ((name === '__addr' || name === '__ref') && bare(n.arguments[0]).type === 'Identifier') B.add(bare(n.arguments[0]).name);
          n.arguments.forEach(scanB);
        }
        return;
      }
      for (const k in n) { if (k === 'loc') continue; const c = n[k]; if (Array.isArray(c)) c.forEach(scanB); else if (c && typeof c.type === 'string') scanB(c); }
    };
    mainStmts.forEach(scanB);
    for (const f of funcs) { PRS = new Set([...PRG, ...f.params.filter((p, i) => isPR(FP[f.id.name][i])).map(p => p.name)]); bFn = f.id.name; scanB(f); }
    PRS = PRG; bFn = '*';
    // Java: varijabla koju lambda mijenja mora biti kutija (lambda smije mijenjati samo element polja)
    if (JAVA) [ast, ...SORTS.map(so => so.cmp).filter(Boolean)].forEach(root => walk(root, n => {
      if (!isLam(n)) return;
      const own = new Set(n.params.map(p => p.name));
      walk(n.body, x => { if (x.type === 'VariableDeclarator' && x.id.type === 'Identifier') own.add(x.id.name); });
      walk(n.body, x => {
        const t = x.type === 'AssignmentExpression' ? x.left : x.type === 'UpdateExpression' ? x.argument : null;
        if (t && t.type === 'Identifier' && !own.has(t.name) && M.env.has(t.name) && !/^(arr|ptr|ref):/.test(M.env.get(t.name) || '')) B.add(t.name);
      });
    }));
  }
  bFn = null;
  const ADDR = new Set(), ALIAS = new Set(); // ALIAS: niz koji samo dobiva drugi niz (p = a)
  { const other = new Set();
    allStmts.forEach(st => walk(st, n => {
      if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') (n.operator === '=' && bare(n.right).type === 'Identifier' ? ALIAS : other).add(n.left.name);
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) (bare(n.init).type === 'Identifier' ? ALIAS : other).add(n.id.name);
    }));
    other.forEach(v => ALIAS.delete(v)); }
  allStmts.forEach(st => walk(st, n => { if (n.type === 'CallExpression' && calleeName(n) === '__addr' && bare(n.arguments[0]).type === 'Identifier') ADDR.add(bare(n.arguments[0]).name); }));
  let curPR = new Set(); // parametri trenutne funkcije koji su pokazivači ili reference (C#: ref parametri)
  // C/C++: polje kao parametar ne zna svoju duljinu, pa funkcija dobiva i parametar int n (LENP: funkcija → [{ i, p, name }])
  let curLen = new Map(); const LENP = {};
  const lenArg = (a, env) => (a && a.type === 'ArrayExpression' ? String(a.elements.length) : ex({ type: 'MemberExpression', computed: false, object: a, property: { type: 'Identifier', name: 'length' } }, env).s);
  const deref = p => ({ type: 'CallExpression', callee: { type: 'Identifier', name: '__deref' }, arguments: [p], start: p.start, end: p.end });
  const boxInit = t => (t === 'double' ? '0.0' : t === 'bool' ? (PY ? 'False' : 'false') : t === 'string' ? '""' : t === 'char' ? "' '" : '0');
  const first = m => m.type === 'MemberExpression' && m.computed && bare(m.object).type === 'Identifier' && bare(m.property).type === 'Literal' && bare(m.property).value === 0;
  // argument za parametar-pokazivač ili referencu
  function argEx(a, t, env) {
    // znak kao argument parametra tipa char: 'x' (ne "x")
    if (t === 'char' && (JAVA || CS || C || CPP) && bare(a).type === 'Literal' && typeof bare(a).value === 'string' && bare(a).value.length === 1) return "'" + JSON.stringify(bare(a).value).slice(1, -1).replace(/'/g, "\\'") + "'";
    // polje zapisano izravno u pozivu: f({1, 2, 3})
    if ((JAVA || CS || C || CPP) && (/^(?:arr:)+(?:int|double|bool|char|string)$/.test(t) || CPP && t === 'arr:T' && (t = typeOf(bare(a), env))) && bare(a).type === 'ArrayExpression' && !(C && /string$/.test(t))) {
      const k = t.match(/arr:/g).length, B = T.typeName(t.replace(/^(?:arr:)+/, '')), s = ex(bare(a), env).s; let e0 = bare(a), dm = ''; for (let i = 1; i < k; i++) { e0 = bare(e0.elements[0] || {}); dm += '[' + (e0 && e0.elements ? e0.elements.length : 1) + ']'; }
      if (JAVA) return 'new ' + B + '[]'.repeat(k) + ' ' + s; if (CS && k === 1) return 'new ' + B + '[] ' + s; if (CS) return /^new\b/.test(s) ? s : 'new ' + B + '[' + ','.repeat(k - 1) + '] ' + s; if (C) return '(' + B + '[]' + dm + ')' + s;
      if (BOXQ) { const nm = boxName('_polje'); BOXQ.push({ pre: B + ' ' + nm + '[]' + dm + ' = ' + s + ';' }); return nm; }
    }
    if (!isPR(t)) return JS && isTup(typeOf(a, env)) && /^(Identifier|MemberExpression)$/.test(bare(a).type) ? '[...' + ex(a, env).s + ']' : ex(a, env).s;
    const b = bare(a), addr = b.type === 'CallExpression' && calleeName(b) === '__addr', x = addr ? bare(b.arguments[0]) : b;
    const rt = x.type === 'Identifier' ? env.get(x.name) || '' : '';
    if (CPP) return t.startsWith('ref:') ? (addr ? ex(b.arguments[0], env).s : ex(a, env).s) : ex(a, env).s;
    // C: niz znakova je već adresa (strcpy(a, …) mijenja niz pozivatelja)
    if (C && /^(ptr|ref):string$/.test(t)) return ex(x, env).s;
    if (C || PS) { if (addr) return ex(a, env).s; if (x.type === 'Identifier' && isPR(rt)) return x.name; return '&' + wrap(ex(a, env), 17); }
    if (CS) {
      if (x.type === 'Identifier' && isPR(rt) && !addr) return 'ref ' + (curPR.has(x.name) ? x.name : x.name + '[0]');
      return 'ref ' + ex(addr ? b.arguments[0] : a, env).s;
    }
    if (x.type === 'Identifier') return x.name;
    if (first(x)) return bare(x.object).name; // ref p[0] -> p
    if (BOXM && BOXQ && x.type === 'MemberExpression') {
      const e = ex(x, env).s, was = BOXQ.find(q => q.e === e); if (was) return was.n; const nm = boxName('_ref');
      BOXQ.push({ n: nm, e, t: JAVA ? T.typeName(typeOf(x, env) || 'int') : '' }); return nm;
    }
    if (addr) return ex(a, env).s;
    // element niza kao referenca: kopija u kutiji
    return PY || JS ? '[' + ex(a, env).s + ']' : 'new ' + T.typeName(typeOf(a, env) || 'int') + '[] { ' + ex(a, env).s + ' }';
  }
  // Java: element polja ili član objekta kao referenca: int[] _ref = {a[i]}; f(_ref); a[i] = _ref[0];
  var BOXQ, BOXN; const BOXM = JAVA || (PY || JS) && !RTF;
  function boxName(b) { BOXN = BOXN || new Set(allIds); let k = 1, n = b; while (BOXN.has(n) || FDECL[n]) n = b + ++k; BOXN.add(n); return n; }
  const boxCall = x => { let r = false; if (BOXM && x) walk(x, n => { if (isFn(n)) return false; if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && FP[n.callee.name]) n.arguments.forEach((a, i) => { if (!isPR(FP[n.callee.name][i])) return; let b = bare(a); if (b.type === 'CallExpression' && calleeName(b) === '__addr') b = bare(b.arguments[0]); if (b.type === 'MemberExpression' && !first(b)) r = true; }); }); return r; };

  /* expressions */
  // ostatak: 't' = kao u C-u (predznak djeljenika), 'f' = kao u Pythonu (prema dolje)
  // zaokruživanje (vidi isRound): svaki jezik dobiva oblik s istim ponašanjem na polovicama
  function roundEx(R, env) {
    const { x, nd, k } = R;
    const lit = nd === undefined ? null : typeof nd === 'number' ? nd : bare(nd).type === 'Literal' && typeof bare(nd).value === 'number' ? bare(nd).value : null;
    const ns = nd === undefined ? null : typeof nd === 'number' ? String(nd) : ex(nd, env).s;
    const X = ex(x, env);
    if (C || CPP) need.add('math');
    if (nd !== undefined) {
      if (PY && k === 'e') return { s: 'round(' + X.s + ', ' + ns + ')', p: 20 };
      if (PS && k !== 'u') return { s: (k === 'e' ? 'rint(' : 'round(') + X.s + ', ' + ns + ')', p: 20 };
      if (CS && k !== 'u') return { s: 'Math.Round(' + X.s + ', ' + ns + (k === 'a' ? ', MidpointRounding.AwayFromZero' : '') + ')', p: 20 };
    }
    const K = nd === undefined ? null : lit !== null ? '1' + '0'.repeat(lit) : (C || CPP ? 'pow(10, ' + ns + ')' : PY || PS ? '10 ** ' + ns : CS ? 'Math.Pow(10, ' + ns + ')' : 'Math.pow(10, ' + ns + ')');
    const Y = K ? wrap(X, 14) + ' * ' + K : X.s, Yp = K ? Y : wrap(X, 13), Ym = K ? Y : wrap(X, 14);
    const n1 = !K; // na cijeli broj: rezultat je cijeli broj
    let r;
    if (k === 'a') {
      if (C || CPP || PS) r = { s: 'round(' + Y + ')', p: 20 };
      else if (PY) { need.add('math'); r = { s: 'int(' + Yp + ' + math.copysign(0.5, ' + Y + '))', p: 20 }; }
      else if (JAVA) r = { s: '(int) (' + Yp + ' + Math.signum(' + Y + ') * 0.5)', p: 16 };
      else if (JS) r = { s: 'Math.trunc(' + Yp + ' + Math.sign(' + Y + ') * 0.5)', p: 20 };
      else r = { s: '(int)Math.Round(' + Y + ', MidpointRounding.AwayFromZero)', p: 16 };
    } else if (k === 'e') {
      if (C || CPP || PS) r = { s: 'rint(' + Y + ')', p: 20 };
      else if (PY) r = { s: 'round(' + Y + ')', p: 20 };
      else if (JAVA) r = n1 ? { s: '(int) Math.rint(' + Y + ')', p: 16 } : { s: 'Math.rint(' + Y + ')', p: 20 };
      else if (JS) r = { s: '(Math.abs(' + Ym + ' % 1) === 0.5 ? 2 * Math.round(' + Ym + ' / 2) : Math.round(' + Y + '))', p: 20 };
      else r = { s: '(int)Math.Round(' + Y + ')', p: 16 };
    } else {
      if (C || CPP || PS) r = { s: 'floor(' + Yp + ' + 0.5)', p: 20 };
      else if (PY) { need.add('math'); r = { s: 'math.floor(' + Yp + ' + 0.5)', p: 20 }; }
      else if (JAVA) r = n1 ? { s: '(int) Math.round(' + Y + ')', p: 16 } : { s: 'Math.round(' + Y + ')', p: 20 };
      else if (JS) r = { s: 'Math.round(' + Y + ')', p: 20 };
      else r = n1 ? { s: '(int)Math.Floor(' + Yp + ' + 0.5)', p: 16 } : { s: 'Math.Floor(' + Yp + ' + 0.5)', p: 20 };
    }
    if (n1) return r;
    return { s: wrap(r, 14) + ' / ' + (JAVA && lit !== null ? K + '.0' : JAVA ? '(double) ' + K : K), p: 14 };
  }
  function modEx(md, env) {
    const [l, r, k] = md, a = ex(l, env), b = ex(r, env);
    const ints = /^(int|char)$/.test(typeOf(l, env) || 'int') && /^(int|char)$/.test(typeOf(r, env) || 'int');
    const M = PS ? ' MOD ' : ' % ';
    if (k === 't') {
      if (PY) { need.add('math'); const f = 'math.fmod(' + a.s + ', ' + b.s + ')'; return ints ? { s: 'int(' + f + ')', p: 20 } : { s: f, p: 20 }; }
      if ((C || CPP) && !ints) { need.add('math'); return { s: 'fmod(' + a.s + ', ' + b.s + ')', p: 20 }; }
      return { s: wrap(a, 14) + M + wrap(b, 15), p: 14 };
    }
    if (PY || PS) return { s: wrap(a, 14) + ' % ' + wrap(b, 15), p: 14 };
    if (JAVA && ints) return { s: 'Math.floorMod(' + a.s + ', ' + b.s + ')', p: 20 };
    const bs = wrap(b, 15);
    if ((C || CPP) && !ints) { need.add('math'); return { s: 'fmod(fmod(' + a.s + ', ' + b.s + ') + ' + bs + ', ' + b.s + ')', p: 20 }; }
    return { s: '((' + wrap(a, 14) + M + bs + ') + ' + bs + ')' + M + bs, p: 14 };
  }
  // struktura kao vrijednost: (Ime){…} u C-u, Ime{…} u C++-u, {…} u pseudokodu, Ime(…) u Pythonu, new Ime(…) u JavaScriptu i Javi, new Ime { polje = … } u C#-u
  const stCh = (a, t) => { const b = bare(a); return t === 'char' && !PY && !JS && b.type === 'Literal' && typeof b.value === 'string' && b.value.length === 1 ? "'" + (b.value === "'" ? "\\'" : b.value === '"' ? '"' : JSON.stringify(b.value).slice(1, -1)) + "'" : null; };
  function stNew(n, env) {
    const name = n.arguments[0].value, d = STRUCTS.get(name) || { fields: [] }, args = n.arguments.slice(1);
    const val = (a, i) => {
      const f = d.fields[i], b = bare(a);
      if (b.type === 'ArrayExpression' && f && /^arr:/.test(f.t) && (JAVA || CS)) return 'new ' + T.typeName(f.t.replace(/^(arr:)+/, '')) + '[] ' + ex(b, env).s;
      return stCh(a, f && f.t) || ex(a, env).s;
    };
    const vs = args.map(val);
    if (CSS && !args.length) return { s: csNew(name), p: 20 };
    if (!args.length) return { s: C ? '(' + name + '){0}' : CPP ? name + '()' : PS ? '{}' : PY ? name + '()' : 'new ' + name + '()', p: 20 };
    if (C) return { s: '(' + name + '){' + vs.join(', ') + '}', p: 20 };
    if (CPP) return { s: name + '{' + vs.join(', ') + '}', p: 20 };
    if (PS) return { s: '{' + vs.join(', ') + '}', p: 20 };
    if (PY) return { s: name + '(' + vs.join(', ') + ')', p: 20 };
    if (CS) return { s: 'new ' + name + ' { ' + vs.map((v, i) => (d.fields[i] ? d.fields[i].n : '_' + i) + ' = ' + v).concat(CSS ? d.fields.slice(vs.length).map(csDef).filter(Boolean) : []).join(', ') + ' }', p: 20 };
    if (JAVA) STCTOR.add(name);
    return { s: 'new ' + name + '(' + vs.join(', ') + ')', p: 20 };
  }
  // početna vrijednost u vitičastim zagradama (C, C++, pseudokod): {a, {b, c}, {1, 2, 3}}
  function stInit(n, env) {
    const b = bare(n);
    if (b.type === 'CallExpression' && calleeName(b) === '__new') return '{' + b.arguments.slice(1).map((a, i) => stCh(a, ((STRUCTS.get(b.arguments[0].value) || { fields: [] }).fields[i] || {}).t) || stInit(a, env)).join(', ') + '}';
    if (b.type === 'ArrayExpression') return '{' + b.elements.map(a => stInit(a, env)).join(', ') + '}';
    return ex(n, env).s;
  }
  function ex(n, env) {
    switch (n.type) {
      case 'Literal': if (n.zbCh && !PY && !JS) return { s: stCh(n, 'char'), p: 20 }; return { s: T.lit(n), p: 20 };
      case 'Identifier': {
        if (n.name === 'undefined') return { s: PY ? 'None' : 'null', p: 20 };
        const t = env.get(n.name) || '';
        // referenca: C++ ime, C i pseudokod *r, C# ref parametar ime, inače kutija r[0]
        if (t.startsWith('ref:')) return CPP || (CS && curPR.has(n.name)) || (C && t === 'ref:string') ? { s: n.name, p: 20 } : C || PS ? { s: '*' + n.name, p: 17 } : { s: n.name + '[0]', p: 18 };
        if (BOXT && B.has(n.name) && !isPR(t)) return { s: n.name + '[0]', p: 18 };
        return { s: n.name, p: 20 };
      }
      case 'ParenthesizedExpression': return ex(n.expression, env);
      case 'ArrowFunctionExpression': case 'FunctionExpression': return lamEx(n, env);
      case 'TemplateLiteral': {
        const parts = [];
        n.quasis.forEach((q, i) => { if (q.value.cooked) parts.push({ type: 'Literal', value: q.value.cooked }); if (n.expressions[i]) parts.push(n.expressions[i]); });
        if (!parts.length) return { s: '""', p: 20 };
        return parts.slice(1).reduce((acc, p) => ex({ type: 'BinaryExpression', operator: '+', left: acc.__node || acc, right: p }, env), { ...ex(parts[0], env), __node: parts[0] });
      }
      case 'BinaryExpression': {
        let op = n.operator;
        if (op === '%') { const md = isMod(n); if (md) return modEx(md, env); }
        if (op === '/') {
          if (cDiv(n, env)) return ex({ type: 'CallExpression', callee: { type: 'Identifier', name: '__div', start: n.start, end: n.start }, arguments: [n.left, n.right], start: n.start, end: n.end }, env);
          const rn = isRound(n); if (rn) return roundEx(rn, env);
          // (double)a / b iz C-a: u Pythonu, JS-u i pseudokodu / je ionako pravo dijeljenje
          if (PY || JS || PS) {
            const L = unNum(n.left), R = unNum(n.right), it = x => /^(int|char)$/.test(typeOf(x, env) || 'int');
            if ((L !== bare(n.left) && it(L)) || (R !== bare(n.right) && it(R))) return ex({ ...n, real: true, left: it(L) ? L : n.left, right: it(R) ? R : n.right }, env);
          }
        }
        if (op === '===') op = '=='; if (op === '!==') op = '!=';
        const p = PY && PPY[op] || PREC[op] || 13;
        if (op === '**') {
          const a = ex(n.left, env).s, b = ex(n.right, env).s;
          if (PY || JS || PS) return { s: wrap(ex(n.left, env), 16) + ' ** ' + wrap(ex(n.right, env), 15), p: 15 };
          // cijeli ** nenegativni cijeli broj je cijeli broj; inače realan (2 ** -3 = 0.125, kao u Pythonu)
          const r = T.math('pow', [a, b]);
          return intPow(n, env) ? { s: (JAVA ? '(int) ' : '(int)') + r.s, p: 16 } : r;
        }
        // x * x u pseudokodu je sqr(x)
        if (op === '*' && PS && nkey(n.left) === nkey(n.right)) return { s: 'sqr(' + ex(n.left, env).s + ')', p: 20 };
        let ls = wrap(ex(n.left, env), p), rs = wrap(ex(n.right, env), p + 1);
        const lt = typeOf(n.left, env) || 'int', rt = typeOf(n.right, env) || 'int';
        // znak se uspoređuje sa znakom: c == 'e' (Java i C# izvor zapisuju ga kao tekst "e")
        if (op === '*') { const rp = isRep(n, env); if (rp) return repEx(rp[0], rp[1], env); }
        if ((CLIKE || PS) && /^([!=<>]=?=?|-)$/.test(op)) {
          const ch = x => { const b = bare(x); return b.type === 'Literal' && typeof b.value === 'string' && b.value.length === 1 ? "'" + (b.value === "'" ? "\\'" : b.value === '"' ? '"' : JSON.stringify(b.value).slice(1, -1)) + "'" : null; };
          if (lt === 'char' && ch(n.right)) rs = ch(n.right); else if (rt === 'char' && ch(n.left)) ls = ch(n.left);
        }
        if (op === '+' && PY && typeOf(n, env) === 'string') {
          if (lt !== 'string') ls = 'str(' + ex(n.left, env).s + ')';
          if (rt !== 'string') rs = 'str(' + ex(n.right, env).s + ')';
        }
        if (op === '+' && CPP && typeOf(n, env) === 'string' && lt !== 'string' && lt !== 'char' && n.left.type !== 'BinaryExpression') ls = 'to_string(' + ex(n.left, env).s + ')';
        if (op === '+' && CPP && typeOf(n, env) === 'string' && rt !== 'string' && rt !== 'char') rs = 'to_string(' + ex(n.right, env).s + ')';
        if (op === '/' && CLIKE && /^(int|char)$/.test(lt) && /^(int|char)$/.test(rt)) ls = (JAVA ? '(double) ' : '(double)') + (/ % |%/.test(ls) || cDiv0(n.left) ? wrap(ex(n.left, env), 16) : ls);
        // usporedba tekstova (<, >, <=, >=): Java compareTo, C# string.CompareOrdinal, C strcmp
        // Java: jednakost tekstova je a.equals(b) (== uspoređuje objekte)
        if (JAVA && /^[!=]==?$/.test(op) && lt === 'string' && rt === 'string' && !(bare(n.left).type === 'Literal' && bare(n.left).value === null) && !(bare(n.right).type === 'Literal' && bare(n.right).value === null)) {
          const lit = bare(n.left).type === 'Literal', a = ex(lit ? n.right : n.left, env), b = ex(lit ? n.left : n.right, env);
          return { s: (op[0] === '!' ? '!' : '') + wrap(a, 18) + '.equals(' + b.s + ')', p: op[0] === '!' ? 16 : 18 };
        }
        // C i niz znakova u C++-u: jednakost tekstova je strcmp(a, b) == 0 (== bi uspoređivao adrese)
        if (/^[!=]==?$/.test(op) && lt === 'string' && rt === 'string' && (C || CAN(n.left) || CAN(n.right))) {
          need.add(C ? 'string' : 'cstring');
          return { s: 'strcmp(' + ex(n.left, env).s + ', ' + ex(n.right, env).s + ') ' + (op[0] === '!' ? '!=' : '==') + ' 0', p };
        }
        if (/^[<>]=?$/.test(op) && lt === 'string' && rt === 'string' && (JAVA || CS || C || CAN(n.left) || CAN(n.right))) {
          const a = ex(n.left, env), b = ex(n.right, env);
          if (C) need.add('string'); else if (CPP) need.add('cstring');
          return { s: (JAVA ? wrap(a, 18) + '.compareTo(' + b.s + ')' : CS ? 'string.CompareOrdinal(' + a.s + ', ' + b.s + ')' : 'strcmp(' + a.s + ', ' + b.s + ')') + ' ' + op + ' 0', p };
        }
        if (PS) op = { '%': 'MOD', '&&': 'I', '||': 'ILI' }[op] || op;
        return { s: ls + ' ' + op + ' ' + rs, p };
      }
      case 'LogicalExpression': {
        const p = PREC[n.operator];
        const op = PY ? (n.operator === '&&' ? 'and' : 'or') : PS ? (n.operator === '&&' ? 'I' : 'ILI') : n.operator;
        return { s: wrap(ex(tru(n.left, env), env), p) + ' ' + op + ' ' + wrap(ex(tru(n.right, env), env), p + 1), p };
      }
      case 'UnaryExpression': {
        if (n.operator === '!') {
          if (PY) return { s: 'not ' + wrap(ex(n.argument, env), 7), p: 6 };
          if (PS) return { s: 'ne ' + wrap(ex(n.argument, env), 16), p: 16 };
          { const t = tru(n.argument, env); if (t !== n.argument) return ex({ ...t, operator: '==' }, env); return { s: '!' + wrap(ex(n.argument, env), 16), p: 16 }; }
        }
        if (n.operator === 'typeof' || n.operator === 'void') return { s: src.slice(n.start, n.end), p: 16 };
        { const a = wrap(ex(n.argument, env), 16); return { s: n.operator + (a[0] === n.operator ? '(' + a + ')' : a), p: 16 }; }
      }
      case 'UpdateExpression': {
        const a = ex(n.argument, env).s;
        if (PY || PS) return { s: a + (n.operator === '++' ? ' + 1' : ' - 1'), p: 13 };
        return { s: n.prefix ? n.operator + a : a + n.operator, p: 17 };
      }
      case 'AssignmentExpression': {
        { const ca = cAsg(n, env); if (ca) return ex(ca, env); }
        // struktura iz C-a, C++-a i pseudokoda je vrijednost: pridruživanje kopira (u jezicima s referencama izričita kopija)
        if ((REFL || CSS) && STVAL && n.operator === '=' && /^(Identifier|MemberExpression)$/.test(bare(n.right).type) && !n.right.stRef && !bare(n.right).stRef && stOf(typeOf(n.right, env)) && !/^(ptr|ref):/.test(typeOf(n.right, env)))
          return { s: ex(n.left, env).s + ' = ' + ex(mkCall('__copy', [n.right]), env).s, p: 2 };
        // JavaScript: polje se kopira da par ostane vrijednost (kao u C++-u i Pythonu)
        if (JS && n.operator === '=' && /^(Identifier|MemberExpression)$/.test(n.left.type) && /^(Identifier|MemberExpression)$/.test(bare(n.right).type) && isTup(typeOf(n.right, env)))
          return { s: ex(n.left, env).s + ' = [...' + ex(n.right, env).s + ']', p: 2 };
        // raspakiranje n-torke: [x, y] = t
        if (n.left.type === 'ArrayPattern' && n.operator === '=') {
          const tt0 = typeOf(n.right, env), els = Array.from({ length: Math.max(n.left.elements.length, isTup(tt0) ? tupEls(tt0).length : 0) }, (_, k) => n.left.elements[k] || null);
          const vs = els.map(e => (e ? ex(e, env).s : CPP ? 'ignore' : JS || JAVA || PS ? '' : '_')), R = bare(n.right);
          const tt = tt0 || mkTup(vs.map(() => 'int'));
          if (C) T.typeName(tt);
          const rs = PY && R.type === 'CallExpression' && calleeName(R) === '__tup' ? R.arguments.map(x => ex(x, env).s).join(', ') : ex(n.right, env).s;
          if (PY) return { s: vs.join(', ') + ' = ' + rs, p: 2 };
          if (JS) return { s: '[' + vs.join(', ') + '] = ' + rs, p: 2 };
          if (CS) return { s: '(' + vs.join(', ') + ') = ' + rs, p: 2 };
          if (CPP) { if (vs.length > 2) need.add('tuple'); return { s: 'tie(' + vs.join(', ') + ') = ' + rs, p: 2 }; }
          // Java i pseudokod: privremeni par pa element po element (pseudokod: svaka naredba u svom retku)
          const tn = T.typeName(tt), tmp = '_p' + (++tmpN);
          if (PS) return { s: tn + ' ' + tmp + ' = ' + rs + '\u0004' + vs.map((v, i) => v && v + ' = ' + tmp + '[' + i + ']').filter(Boolean).join('\u0004'), p: 2 };
          return { s: tn + ' ' + tmp + ' = ' + rs + '; ' + vs.map((v, i) => v && v + ' = ' + tmp + (i ? '.getValue()' : '.getKey()')).filter(Boolean).join('; '), p: 2 };
        }
        // promjena jednog elementa: Python i Java grade novu n-torku (ne mogu mijenjati element)
        if (n.operator === '=' && n.left.type === 'MemberExpression' && n.left.computed && isTup(typeOf(n.left.object, env)) && bare(n.left.property).type === 'Literal' && (PY || JAVA)) {
          const o = n.left.object, k = bare(n.left.property).value, cnt = tupEls(typeOf(o, env)).length;
          const parts = Array.from({ length: cnt }, (_, i) => i === k ? n.right : { type: 'MemberExpression', computed: true, object: o, property: { type: 'Literal', value: i, raw: String(i) } });
          return { s: ex(o, env).s + ' = ' + ex({ type: 'CallExpression', callee: { type: 'Identifier', name: '__tup' }, arguments: parts }, env).s, p: 2 };
        }
        // vezanje reference: int &q = b;
        if (n.operator === '=' && n.left.type === 'Identifier' && bare(n.right).type === 'CallExpression' && calleeName(bare(n.right)) === '__ref') {
          const x = bare(n.right).arguments[0], el = (env.get(n.left.name) || 'ref:int').slice(4);
          if (CPP) return { s: T.typeName(el) + ' &' + n.left.name + ' = ' + ex(x, env).s, p: 2 };
          if (C || PS) return { s: n.left.name + ' = ' + ex({ type: 'CallExpression', callee: { type: 'Identifier', name: '__addr' }, arguments: [x] }, env).s, p: 2 };
          return { s: n.left.name + ' = ' + (bare(x).type === 'Identifier' ? bare(x).name : ex(x, env).s), p: 2 };
        }
        // pokazivač ili kutija se postavlja bez [0]
        if (n.operator === '=' && n.left.type === 'Identifier' && isPR(env.get(n.left.name)) && !(env.get(n.left.name) || '').startsWith('ref:'))
          return { s: n.left.name + ' = ' + ex(n.right, env).s, p: 2 };
        // realna vrijednost u cijeloj varijabli: pseudokod pretvara sam, ostali jezici izričito
        if (n.operator === '=' && n.left.type === 'Identifier' && typeOf(n.left, env) === 'int') {
          const R = bare(n.right), cn = R.type === 'CallExpression' && R.arguments.length === 1 ? calleeName(R) : '';
          // pseudokod: realna vrijednost u cijeloj varijabli uz izričitu pretvorbu cijeli(…)
          if (PS && !cn.match(/^(trunc|__int|__ci)$/) && typeOf(n.right, env) === 'double')
            return { s: ex(n.left, env).s + ' = cijeli(' + ex(n.right, env).s + ')', p: 2 };
          if (!PS && typeOf(n.right, env) === 'double')
            return { s: ex(n.left, env).s + ' = ' + ex({ type: 'CallExpression', callee: { type: 'Identifier', name: '__ci' }, arguments: [n.right], start: n.right.start, end: n.right.end }, env).s, p: 2 };
        }
        let r = ex(n.right, env).s;
        if ((CLIKE || PS) && typeOf(n.left, env) === 'char' && n.right.type === 'Literal' && typeof n.right.value === 'string' && n.right.value.length === 1) r = "'" + (n.right.value === "'" ? "\\'" : n.right.value) + "'";
        if ((C || CAN(n.left)) && (n.operator === '=' || n.operator === '+=') && typeOf(n.left, env) === 'string' && (n.left.type === 'Identifier' || (n.left.type === 'MemberExpression' && (n.left.computed ? C && /^arr:/.test(typeOf(n.left.object, env) || '') : stOf(typeOf(n.left.object, env)))))) return cConcat(n, env);
        if ((JAVA || CS) && /^[-+*/]?=$/.test(n.operator) && isF(n.left)) r = fcast(n.right, r, env);
        // C#: a += d uz cijeli (ili float) a i realni d traži izričitu pretvorbu
        if (CS && /^[-+*/]=$/.test(n.operator) && (isF(n.left) ? typeOf(n.right, env) === 'double' && bare(n.right).type !== 'Literal' && !isF(n.right) && isDblEx(n.right, env) : typeOf(n.left, env) === 'int' && typeOf(n.right, env) === 'double')) { const L = ex(n.left, env).s; return { s: L + ' = (' + (isF(n.left) ? 'float' : 'int') + ')(' + L + ' ' + n.operator[0] + ' ' + (/^[\w.]+$/.test(r) || isF(n.left) ? r.replace(/^\(float\) /, '').replace(/^\(([\w.]+)\)$/, '$1') : '(' + r + ')') + ')', p: 2 }; }
        return { s: ex(n.left, env).s + ' ' + n.operator + ' ' + r, p: 2 };
      }
      case 'ConditionalExpression': {
        { const rn = isRound(n); if (rn) return roundEx(rn, env); }
        if (PY) return { s: wrap(ex(n.consequent, env), 4) + ' if ' + wrap(ex(tru(n.test, env), env), 4) + ' else ' + wrap(ex(n.alternate, env), 3), p: 3 };
        return { s: wrap(ex(tru(n.test, env), env), 4) + ' ? ' + wrap(ex(n.consequent, env), 3) + ' : ' + wrap(ex(n.alternate, env), 3), p: 3 };
      }
      case 'ArrayExpression': {
        const els = n.elements.map(e => ex(e, env).s).join(', ');
        return { s: CLIKE ? '{' + els + '}' : '[' + els + ']', p: 20 };
      }
      case 'MemberExpression': {
        if (n.computed && CS && n.object.type === 'MemberExpression' && n.object.computed && !isTup(typeOf(n.object, env)) && !isTup(typeOf(n.object.object, env))) return { s: ex(n.object, env).s.replace(/\]$/, '') + ', ' + ex(n.property, env).s + ']', p: 18 };
        // element para ili n-torke
        if (n.computed && isTup(typeOf(n.object, env)) && bare(n.property).type === 'Literal') {
          const k = bare(n.property).value, o = wrap(ex(n.object, env), 18), cnt = tupEls(typeOf(n.object, env)).length;
          if (CPP) return cnt === 2 ? { s: o + (k ? '.second' : '.first'), p: 18 } : { s: 'get<' + k + '>(' + ex(n.object, env).s + ')', p: 20 };
          if (CS) return { s: o + '.Item' + (k + 1), p: 18 };
          if (JAVA) return { s: o + (k ? '.getValue()' : '.getKey()'), p: 18 };
          if (C) T.typeName(typeOf(n.object, env));
        }
        if (n.computed && JAVA && typeOf(n.object, env) === 'string') return { s: wrap(ex(n.object, env), 18) + '.charAt(' + ex(n.property, env).s + ')', p: 18 };
        if (n.computed) return { s: wrap(ex(n.object, env), 18) + '[' + ex(n.property, env).s + ']', p: 18 };
        if (n.property.name === 'length') {
          const o = ex(n.object, env), t = typeOf(n.object, env);
          if (PY) return { s: 'len(' + o.s + ')', p: 20 };
          if ((C || CPP) && t !== 'string' && n.object.type === 'Identifier' && curLen.has(n.object.name)) return { s: curLen.get(n.object.name), p: 20 };
          if (CAN(n.object)) { need.add('cstring'); return { s: 'strlen(' + o.s + ')', p: 20 }; }
          if (C) return t === 'string' ? (need.add('string'), { s: 'strlen(' + o.s + ')', p: 20 }) : { s: 'sizeof(' + o.s + ') / sizeof(' + o.s + '[0])', p: 14 };
          if (CPP) return t === 'string' ? { s: wrap(o, 18) + '.length()', p: 18 } : { s: 'sizeof(' + o.s + ') / sizeof(' + o.s + '[0])', p: 14 };
          if (JAVA) return { s: wrap(o, 18) + (t === 'string' ? '.length()' : '.length'), p: 18 };
          // C#: matrica ima GetLength(0) redaka i GetLength(1) stupaca, m[i, j]
          if (CS) { let q = bare(n.object), k = 0; while (q.type === 'MemberExpression' && q.computed) { k++; q = bare(q.object); } if (q.type === 'Identifier') { const K = (String(typeOf(q, env) || '').match(/^(?:arr:)+/) || [''])[0].length / 4; if (K > 1 && k < K) return { s: q.name + '.GetLength(' + k + ')', p: 18 }; } }
          if (CS) return { s: wrap(o, 18) + '.Length', p: 18 };
          if (PS) return { s: 'duljina(' + o.s + ')', p: 20 };
          return { s: wrap(o, 18) + '.length', p: 18 };
        }
        // član strukture: p->x (C, C++, pseudokod) ili p.x
        if (stOf(typeOf(n.object, env))) {
          const ob = bare(n.object);
          if (ob.type === 'CallExpression' && calleeName(ob) === '__deref' && !(CLIKE && !C && !CPP) && !PY && !JS) return { s: wrap(ex(ob.arguments[0], env), 18) + '->' + n.property.name, p: 18 };
          return { s: wrap(ex(n.object, env), 18) + '.' + n.property.name, p: 18 };
        }
        return { s: src.slice(n.start, n.end), p: 18 };
      }
      case 'CallExpression': {
        const name = calleeName(n);
        // struktura: nova vrijednost, kopija; u Pythonu, JavaScriptu, Javi i C#-u je objekt već referenca (bez & i *)
        if (name === '__new') return stNew(n, env);
        if (name === '__copy') {
          const a = n.arguments[0], x = ex(a, env), st = stOf(typeOf(a, env));
          if (!st || C || CPP || PS || (CSS && !stArr(STRUCTS.get(st)))) return x;
          if (PY) { need.add('copy'); return { s: 'copy.deepcopy(' + x.s + ')', p: 20 }; }
          if (JS) return { s: 'structuredClone(' + x.s + ')', p: 20 };
          STCOPY.add(st); return { s: 'new ' + st + '(' + x.s + ')', p: 20 };
        }
        if ((name === '__addr' || name === '__deref') && REFL && stOf(typeOf(n.arguments[0], env))) return ex(n.arguments[0], env);
        // trostruka usporedba (-1, 0, 1)
        const cmpM = n.callee.type === 'MemberExpression' && !n.callee.computed && /^(?:compare|compareTo|CompareTo|localeCompare)$/.test(n.callee.property.name) && n.arguments.length === 1 && /^(?:string|int|double|char|bool)$/.test(typeOf(n.callee.object, env) || '');
        if (name === '__cmp3' || cmpM) {
          const [a, b] = cmpM ? [n.callee.object, n.arguments[0]] : n.arguments, t = typeOf(a, env) || 'int', as = ex(a, env), bs = ex(b, env);
          if (JAVA) return { s: t === 'string' ? wrap(as, 18) + '.compareTo(' + bs.s + ')' : (t === 'double' ? 'Double' : t === 'char' ? 'Character' : t === 'bool' ? 'Boolean' : 'Integer') + '.compare(' + as.s + ', ' + bs.s + ')', p: 20 };
          if (CS) return { s: wrap(as, 18) + '.CompareTo(' + bs.s + ')', p: 20 };
          if (JS && /^(int|double)$/.test(t)) return { s: wrap(as, 13) + ' - ' + wrap(bs, 14), p: 13 };
          if ((C || CAN(a)) && t === 'string') { need.add(C ? 'string' : 'cstring'); return { s: 'strcmp(' + as.s + ', ' + bs.s + ')', p: 20 }; }
          if (CPP && t === 'string') return { s: (as.s[0] === '"' ? 'string(' + as.s + ')' : wrap(as, 18)) + '.compare(' + bs.s + ')', p: 20 };
          return { s: '(' + as.s + ' > ' + bs.s + ') - (' + as.s + ' < ' + bs.s + ')', p: 13 };
        }
        // Java: poziv lambde kroz funkcijsko sučelje
        if (JAVA && n.callee.type === 'Identifier' && LAMV[n.callee.name] && !FDECL[n.callee.name]) {
          const f = LAMV[n.callee.name];
          let r = f.body.type !== 'BlockStatement';
          walk(f.body, x => { if (x.type === 'ReturnStatement' && x.argument) r = true; });
          const m = r ? (n.arguments.length ? 'apply' : 'get') : (n.arguments.length ? 'accept' : 'run');
          return { s: n.callee.name + '.' + m + '(' + n.arguments.map(a => ex(a, env).s).join(', ') + ')', p: 20 };
        }
        if (name === '__tup') {
          const a = n.arguments.map(x => { const q = bare(x); return (PS || CLIKE) && chArg(q) ? q.raw : ex(x, env).s; });
          if (C) T.typeName(typeOf(n, env));
          if (PY || PS) return { s: '(' + a.join(', ') + (a.length === 1 ? ',' : '') + ')', p: 20 };
          if (JS) return { s: '[' + a.join(', ') + ']', p: 20 };
          if (CS) return { s: a.length === 1 ? 'Tuple.Create(' + a[0] + ')' : '(' + a.join(', ') + ')', p: 20 };
          if (JAVA) { T.typeName(typeOf(n, env)); return { s: 'new SimpleEntry<>(' + a.join(', ') + ')', p: 20 }; }
          if (a.length !== 2) need.add('tuple');
          return { s: (a.length === 2 ? 'make_pair(' : 'make_tuple(') + a.join(', ') + ')', p: 20 };
        }
        if (name === '__addr') {
          const a = n.arguments[0], b = bare(a);
          if (C || CPP || PS) return b.type === 'Identifier' && (env.get(b.name) || '').startsWith('ref:') && !CPP ? { s: b.name, p: 20 } : { s: '&' + wrap(ex(a, env), 17), p: 17 };
          if (b.type === 'Identifier') return { s: b.name, p: 20 };
          if (first(b)) return { s: bare(b.object).name, p: 20 }; // &niz[0]: sam niz je kutija
          // adresa elementa niza: jezik bez pokazivača dobiva kopiju u kutiji
          return PY || JS ? { s: '[' + ex(a, env).s + ']', p: 20 } : { s: 'new ' + T.typeName(typeOf(a, env) || 'int') + '[] { ' + ex(a, env).s + ' }', p: 20 };
        }
        if (name === '__ref') { const b = bare(n.arguments[0]); return b.type === 'Identifier' && !(C || PS || CPP) ? { s: b.name, p: 20 } : ex(n.arguments[0], env); }
        if (name === '__deref') {
          const p = n.arguments[0], b = bare(p);
          if (C && /^(ptr|ref):string$/.test(typeOf(p, env) || '')) return ex(p, env);
          if (C || CPP || PS) return { s: '*' + wrap(ex(p, env), 17), p: 17 };
          if (CS && b.type === 'Identifier' && curPR.has(b.name)) return { s: b.name, p: 20 };
          return { s: wrap(ex(p, env), 18) + '[0]', p: 18 };
        }
        if (name === '__store') {
          const p = n.arguments[0], e = n.arguments[1], L = ex(deref(p), env).s, be = bare(e);
          // složeni oblik (*p += e, (*p)++) je označen trećim argumentom
          const how = n.arguments[2] && n.arguments[2].value;
          if (C && !how && /^(ptr|ref):string$/.test(typeOf(p, env) || '')) { need.add('string'); return { s: 'strcpy(' + L + ', ' + ex(e, env).s + ')', p: 20 }; }
          if (how && !PS && be.type === 'BinaryExpression' && callName(be.left) === '__deref' && nkey(bare(be.left).arguments[0]) === nkey(p)) {
            if (/^(\+\+|--)$/.test(how)) return { s: PY ? L + ' ' + how[0] + '= 1' : (C || CPP ? '(' + L + ')' : L) + how, p: 2 };
            if (!(PY && how === '%=') && !(how === '/=' && !(C || CPP))) return { s: L + ' ' + how + ' ' + ex(be.right, env).s, p: 2 };
          }
          // realna vrijednost u cijelom pokazivanom podatku
          if ((typeOf(deref(p), env) || 'int') === 'int') {
            const cn = be.type === 'CallExpression' && be.arguments.length === 1 ? calleeName(be) : '';
            if (PS && !cn.match(/^(trunc|__int|__ci)$/) && typeOf(e, env) === 'double')
              return { s: L + ' = cijeli(' + ex(e, env).s + ')', p: 2 };
            if (!PS && typeOf(e, env) === 'double')
              return { s: L + ' = ' + ex({ type: 'CallExpression', callee: { type: 'Identifier', name: '__ci' }, arguments: [e], start: e.start, end: e.end }, env).s, p: 2 };
          }
          return { s: L + ' = ' + ex(e, env).s, p: 2 };
        }
        { const md = isMod(n); if (md) return modEx(md, env); }
        const isM = n.callee.type === 'Identifier' || (n.callee.object && n.callee.object.name === 'Math');
        { const rn = isRound(n); if (rn) return roundEx(rn, env); }
        // pow(a, b) i (int)pow(a, b) -> a ** b ; sqr(x) -> x * x
        const pw = q => (callName(q) === 'pow' && bare(q).arguments.length === 2 ? bare(q) : null);
        { const p = pw(n) || (/^(trunc|__int)$/.test(name) && n.arguments.length === 1 ? pw(n.arguments[0]) : null);
          if (p && (p === bare(n) ? PY || JS || PS : intPow({ left: p.arguments[0], right: p.arguments[1] }, env))) return ex({ type: 'BinaryExpression', operator: '**', left: p.arguments[0], right: p.arguments[1], start: p.start, end: p.end }, env); }
        if (name === 'sqr' && n.arguments.length === 1) return ex({ type: 'BinaryExpression', operator: '*', left: n.arguments[0], right: n.arguments[0], start: n.start, end: n.end }, env);
        if ((name === 'abs' || name === 'fabs') && isM && n.arguments.length === 1 && (C || CPP)) {
          const dbl = (typeOf(n.arguments[0], env) || 'int') === 'double';
          if (C) { need.add(dbl ? 'math' : 'stdlib'); return { s: (dbl ? 'fabs(' : 'abs(') + ex(n.arguments[0], env).s + ')', p: 20 }; }
          need.add('math'); return { s: 'abs(' + ex(n.arguments[0], env).s + ')', p: 20 };
        }
        const d = isDiv(n);
        if (d) {
          const a = ex(d[0], env), b = ex(d[1], env);
          const ints = /^(int|char)$/.test(typeOf(d[0], env) || 'int') && /^(int|char)$/.test(typeOf(d[1], env) || 'int');
          if (d[2] === 'f') { // floor(a / b)
            if (PY) return { s: wrap(a, 14) + ' // ' + wrap(b, 15), p: 14 };
            if (JS) return { s: 'Math.floor(' + wrap(a, 14) + ' / ' + wrap(b, 15) + ')', p: 20 };
            if (PS) return { s: wrap(a, 14) + ' // ' + wrap(b, 15), p: 14 };
            if (JAVA) return ints ? { s: 'Math.floorDiv(' + a.s + ', ' + b.s + ')', p: 20 } : { s: 'Math.floor(' + wrap(a, 14) + ' / ' + wrap(b, 15) + ')', p: 20 };
            if (CS) return ints ? { s: '(int)Math.Floor((double)' + wrap(a, 16) + ' / ' + wrap(b, 15) + ')', p: 16 } : { s: 'Math.Floor(' + wrap(a, 14) + ' / ' + wrap(b, 15) + ')', p: 20 };
            need.add('math');
            return ints ? { s: '(int)floor((double)' + wrap(a, 16) + ' / ' + wrap(b, 15) + ')', p: 16 } : { s: 'floor(' + wrap(a, 14) + ' / ' + wrap(b, 15) + ')', p: 20 };
          }
          if (PY) return { s: 'int(' + wrap(a, 14) + ' / ' + wrap(b, 15) + ')', p: 20 };
          if (PS) return { s: wrap(a, 14) + ' DIV ' + wrap(b, 15), p: 14 };
          if (JS) return { s: 'Math.trunc(' + wrap(a, 14) + ' / ' + wrap(b, 15) + ')', p: 20 };
          // C i C++: floor, ceil i sl. vraćaju realan broj pa rezultat treba pretvoriti
          if (ints && !(!PY && !PS && /(?<!\(int\) ?(?:Math\.)?)\b(?:floor|ceil|round|rint|trunc|pow|sqrt|fabs)\(/i.test(a.s + ' ' + b.s))) return { s: wrap(a, 14) + ' / ' + wrap(b, 15), p: 14 };
          return { s: (JAVA ? '(int) (' : '(int)(') + wrap(a, 14) + ' / ' + wrap(b, 15) + ')', p: 16 };
        }
        const h = inputHint(n);
        if (h !== null) {
          // znak u izrazu (getchar(), cin.get())
          if (h === 'c' && C) return { s: 'getchar()', p: 20 };
          if (h === 'c' && CPP) return { s: 'cin.get()', p: 20 };
          return { s: inputExpr(HINT[h] || 'int', '', h === 'l', h), p: 20 };
        }
        // min / max nad cijelim poljem: min(a)
        if ((name === 'min' || name === 'max') && n.arguments.length === 1 && (n.callee.type === 'Identifier' || (n.callee.object && n.callee.object.name === 'Math')) && (n.arguments[0].type === 'SpreadElement' || /^arr:/.test(typeOf(n.arguments[0], env) || ''))) {
          const A = n.arguments[0].type === 'SpreadElement' ? n.arguments[0].argument : n.arguments[0];
          const a = ex(A, env).s, el = (typeOf(A, env) || 'arr:int').replace(/^arr:/, ''), dbl = el === 'double';
          if (PY || PS) return { s: name + '(' + a + ')', p: 20 };
          if (JS) return { s: 'Math.' + name + '(...' + a + ')', p: 20 };
          if (CS) { need.add('linq'); return { s: wrap(ex(A, env), 18) + '.' + (name === 'min' ? 'Min' : 'Max') + '()', p: 18 }; }
          if (JAVA) { need.add('arrays'); return { s: 'Arrays.stream(' + a + ').' + name + '().getAs' + (dbl ? 'Double' : 'Int') + '()', p: 18 }; }
          const len = ex({ type: 'MemberExpression', computed: false, object: A, property: { type: 'Identifier', name: 'length' } }, env).s;
          if (CPP) { need.add('algorithm'); return { s: '*' + name + '_element(' + a + ', ' + a + ' + ' + len + ')', p: 17 }; }
          // C: pomoćna funkcija minPolja / maxPolja
          const fn = name + 'Polja' + (dbl ? 'D' : '');
          need.add('cfn:' + name + ':' + (dbl ? 'double' : 'int'));
          return { s: fn + '(' + a + ', ' + len + ')', p: 20 };
        }
        if (name === '__lg') { if (!CLIKE) return ex(n.arguments[0], env); const q = ex(n.arguments[0], env); return /^\d+$/.test(q.s) ? { s: q.s + (JAVA || CS ? 'L' : 'LL'), p: 20 } : { s: (JAVA || CS ? '(long) ' : '(long long)') + wrap(q, 16), p: 16 }; }
        { const rp = isRep(n, env); if (rp) return repEx(rp[0], rp[1], env); }
        const args = n.arguments.map(a => ex(a, env).s);
        // odsijecanje decimala u C-u, C++-u, Javi i C#-u je pretvorba (int)
        // tekst u broj: cijeli("12"), decimalni("2.5")
        if (CPP && /^(?:cs|java)$/.test(SRCL) && name === '__int' && n.arguments[0].type === 'Literal' && /^'/.test(n.arguments[0].raw || '')) return { s: '(int)' + n.arguments[0].raw, p: 16 };
        if (/^(trunc|__int|parseInt|Number|parseFloat)$/.test(name) && n.arguments.length === 1 && typeOf(n.arguments[0], env) === 'string' && !(/^(?:cs|java)$/.test(SRCL) && n.arguments[0].type === 'Literal' && /^'/.test(n.arguments[0].raw || ''))) {
          const dbl = /^(Number|parseFloat)$/.test(name), a = args[0];
          if (C) need.add('stdlib');
          return { s: PY ? (dbl ? 'float(' : 'int(') + a + ')' : JS ? (dbl ? 'parseFloat(' : 'parseInt(') + a + ')' : PS ? (dbl ? 'decimalni(' : 'cijeli(') + a + ')'
            : C ? (dbl ? 'atof(' : 'atoi(') + a + ')' : CPP ? (dbl ? 'stod(' : 'stoi(') + a + ')' : JAVA ? (dbl ? 'Double.parseDouble(' : 'Integer.parseInt(') + a + ')' : (dbl ? 'double.Parse(' : 'int.Parse(') + a + ')', p: 20 };
        }
        if ((name === 'trunc' || name === '__int') && n.arguments.length === 1 && PS) return { s: 'cijeli(' + args[0] + ')', p: 20 };
        if (name === 'trunc' && n.arguments.length === 1 && (C || CPP || JAVA || CS)) return { s: (JAVA ? '(int) ' : '(int)') + wrap(ex(n.arguments[0], env), 16), p: 16 };
        if (MATHF.has(name) && (n.callee.type === 'Identifier' || (n.callee.object && n.callee.object.name === 'Math'))) return T.math(name, args);
        if (name === '__ci') {
          const a0 = n.arguments[0];
          if (/^(int|char)$/.test(typeOf(a0, env) || 'int') || PS) return ex(a0, env);
          return PY ? { s: 'int(' + args[0] + ')', p: 20 } : JS ? { s: 'Math.trunc(' + args[0] + ')', p: 20 } : { s: (JAVA ? '(int) ' : '(int)') + wrap(ex(a0, env), 16), p: 16 };
        }
        if (name === '__int' || name === 'parseInt') return PY ? { s: 'int(' + args[0] + ')', p: 20 } : PS ? { s: 'trunc(' + args[0] + ')', p: 20 } : JS ? { s: 'Math.trunc(' + args[0] + ')', p: 20 } : { s: (JAVA ? '(int) ' : '(int)') + wrap(ex(n.arguments[0], env), 16), p: 16 };
        if (name === 'Number' || name === 'parseFloat') return PY ? { s: 'float(' + args[0] + ')', p: 20 } : JS ? { s: 'Number(' + args[0] + ')', p: 20 } : PS ? { s: 'decimalni(' + args[0] + ')', p: 20 } : { s: (JAVA ? '(double) ' : '(double)') + wrap(ex(n.arguments[0], env), 16), p: 16 };
        if (name === '.toFixed' && !CS) {
          const o = ex(n.callee.object, env), k = args[0] || '0', dv = it => (typeOf(bare(it), env) === 'int' && !isDiv(it) ? (C || CPP ? '(double)' : '(double) ') + wrap(o, 16) : o.s);
          if (PY) return { s: 'f"{' + o.s.replace(/"/g, "'") + ':.' + k + 'f}"', p: 20 };
          if (JAVA) return { s: 'String.format("%.' + k + 'f", ' + dv(n.callee.object) + ')', p: 20 };
          if (JS) return { s: fxp(o, k) + '.toFixed(' + k + ')', p: 20 };
          if (C || CPP) { need.add('decimale'); if (C) need.add('string'); else need.add('cppstring'); }
          return { s: (C ? '_string_' : '') + 'decimale(' + o.s + ', ' + k + ')', p: 20 };
        }
        if (name === '.toFixed' && CS) return { s: wrap(ex(n.callee.object, env), 18) + '.ToString("F' + (args[0] || '0') + '")', p: 18 };
        if (name === 'String' || name === 'valueOf') return PY ? { s: 'str(' + args[0] + ')', p: 20 } : CS ? { s: 'Convert.ToString(' + args[0] + ')', p: 20 } : CPP ? { s: 'to_string(' + args[0] + ')', p: 20 } : JAVA ? { s: 'String.valueOf(' + args[0] + ')', p: 20 } : PS ? { s: 'znakovi(' + args[0] + ')', p: 20 } : JS ? { s: 'String(' + args[0] + ')', p: 20 } : { s: args[0], p: 20 };
        // logička vrijednost i znak iz broja: logički(x), znak(x)
        if (name === 'Boolean' && n.arguments.length === 1) return PY ? { s: 'bool(' + args[0] + ')', p: 20 } : JS ? { s: 'Boolean(' + args[0] + ')', p: 20 } : PS ? { s: 'logički(' + args[0] + ')', p: 20 } : CS ? { s: 'Convert.ToBoolean(' + args[0] + ')', p: 20 } : CPP ? { s: '(bool)' + wrap(ex(n.arguments[0], env), 16), p: 16 } : { s: wrap(ex(n.arguments[0], env), 10) + ' != 0', p: 9 };
        if ((name === '__chr' || name === '.fromCharCode') && n.arguments.length === 1) return PY ? { s: 'chr(' + args[0] + ')', p: 20 } : JS ? { s: 'String.fromCharCode(' + args[0] + ')', p: 20 } : PS ? { s: 'znak(' + args[0] + ')', p: 20 } : { s: (JAVA ? '(char) ' : '(char)') + wrap(ex(n.arguments[0], env), 16), p: 16 };
        if (name === '__init') return ex(n.arguments[1], env);
        if (SIZEOF.test(name) && n.arguments.length) {
          const a = n.arguments[0], b = bare(a);
          const TN = /^((?:unsigned |signed )?(?:long long|long double|long|short|int|double|float|char|bool|string)|(?:pozitivni )?(?:mali |veliki )?cijeli|decimalni|realni|(?:pozitivni )?znak|logički|logicki|znakovi)$/;
          let raw = b.type === 'Literal' && typeof b.value === 'string' && TN.test(b.value) && (fe.from !== 'py' || name === '__sizeof') ? b.value : b.type === 'Identifier' && !env.has(b.name) && /^(int|double|float|char|bool|string|long|short|cijeli|decimalni|realni|znak|logički|logicki|znakovi)$/.test(b.name) ? b.name : null;
          // Python: sys.getsizeof(0), (0.0), (" "), (False), ("") stoje za tipove
          if (!raw && fe.from === 'py' && b.type === 'Literal') raw = typeof b.value === 'boolean' ? 'bool' : typeof b.value === 'number' ? (/[.eE]/.test(b.raw || '') ? 'double' : 'int') : typeof b.value === 'string' ? (b.value.length === 1 ? 'char' : 'string') : null;
          if (raw && SZT[raw]) raw = SZT[raw];
          const base = r => r ? (/^(long long|long|short|unsigned.*|signed.*)$/.test(r) ? 'int' : r === 'float' || r === 'long double' ? 'double' : r) : null;
          if (raw) {
            const t = base(raw);
            if (C || CPP) return { s: 'sizeof(' + (C && raw === 'string' ? 'char *' : raw) + ')', p: 20 };
            if (PY) { need.add('sys'); return { s: 'sys.getsizeof(' + ({ int: '0', double: '0.0', char: '" "', bool: 'False', string: '""' }[t] || '0') + ')', p: 20 }; }
            if (PS) return { s: 'veličinaod(' + ({ short: 'mali cijeli', long: 'veliki cijeli', 'long long': 'veliki cijeli', 'unsigned int': 'pozitivni cijeli', 'unsigned short': 'pozitivni mali cijeli', 'unsigned long': 'pozitivni veliki cijeli', 'unsigned long long': 'pozitivni veliki cijeli', 'unsigned char': 'pozitivni znak', float: 'realni' }[raw] || T.typeName(t)) + ')', p: 20 };
            if (CS) return { s: t === 'string' ? String(SZB.string) : 'sizeof(' + ({ 'long long': 'long', 'unsigned int': 'uint', 'unsigned short': 'ushort', 'unsigned long': 'ulong', 'unsigned long long': 'ulong', 'unsigned char': 'byte' }[raw] || raw) + ')', p: 20 };
            if (JAVA) return { s: { int: 'Integer.BYTES', double: 'Double.BYTES', char: 'Character.BYTES', long: 'Long.BYTES', 'long long': 'Long.BYTES', short: 'Short.BYTES', float: 'Float.BYTES' }[raw] || String(SZB[raw] || 4), p: 20 };
            return { s: String(SZB[raw] || 4), p: 20 };
          }
          const x = ex(a, env), t = typeOf(a, env) || 'int', el = t.replace(/^(arr:)+/, ''), arr = t.startsWith('arr:');
          if (C || CPP) return { s: 'sizeof(' + x.s + ')', p: 20 };
          if (PY) { need.add('sys'); return { s: 'sys.getsizeof(' + x.s + ')', p: 20 }; }
          if (PS) return { s: 'veličinaod(' + x.s + ')', p: 20 };
          const one = CS ? (el === 'string' ? String(SZB.string) : 'sizeof(' + T.typeName(el) + ')') : JAVA ? ({ int: 'Integer.BYTES', double: 'Double.BYTES', char: 'Character.BYTES' }[el] || String(SZB[el] || 4)) : String(SZB[el] || 4);
          if (arr) return { s: wrap(x, 18) + (CS ? '.Length' : '.length') + ' * ' + one, p: 13 };
          return { s: one, p: 20 };
        }
        // ima li još ulaza (while (cin >> x), sc.hasNext(), ima_ulaza())
        if (isMore(n)) {
          if (STREAM) return n.arguments.length ? { s: '_poz < len(_ulaz)', p: 9 } : { s: '_ulaz[_poz:].strip()', p: 20 };
          if (PY) { need.add('ulaz'); return { s: '_ulaz', p: 20 }; }
          if (JAVA) { need.add('scanner'); return { s: 'sc.hasNext()', p: 20 }; }
          if (CPP) return n.arguments.length ? { s: 'cin.peek() != EOF', p: 9 } : { s: '!(cin >> ws).eof()', p: 15 };
          if (C) return n.arguments.length ? { s: '!feof(stdin)', p: 15 } : { s: 'scanf(" ") != EOF', p: 9 };
          if (PS) return { s: 'ima_ulaza()', p: 20 };
          need.add('rijec'); need.add('more');
          return { s: CS ? 'ImaRijeci()' : 'imaRijeci()', p: 20 };
        }
        if (name === '__arr' && PY && n.unset) args[0] = 'None';
        if (name === '__arr' && args.length > 2) {
          // višedimenzionalno polje: svaki redak je novi niz
          const mk = k => k === args.length - 1 ? (PY ? '[' + args[0] + '] * ' + wrap(ex(n.arguments[k], env), 15) : 'new Array(' + args[k] + ')' + (n.unset && JS ? '' : '.fill(' + args[0] + ')'))
            : PY ? '[' + mk(k + 1) + ' for _ in range(' + args[k] + ')]' : 'Array.from({ length: ' + args[k] + ' }, () => ' + mk(k + 1) + ')';
          if (PY || JS) return { s: mk(1), p: 20 };
        }
        // polje struktura: svaki element je novi objekt
        if (name === '__arr' && (PY || JS) && stOf(typeOf(n.arguments[0], env)) && args.length === 2) return PY ? { s: '[' + args[0] + ' for _ in range(' + args[1] + ')]', p: 20 } : { s: 'Array.from({ length: ' + args[1] + ' }, () => ' + args[0] + ')', p: 20 };
        // JavaScript: svaki element dobiva svoj par (fill bi svima dao isti)
        if (name === '__arr' && JS && isTup(typeOf(n.arguments[0], env))) return { s: 'Array.from({ length: ' + args[1] + ' }, () => ' + args[0] + ')', p: 20 };
        if (name === '__arr') return PY ? { s: '[' + args[0] + '] * ' + wrap(ex(n.arguments[1], env), 15), p: 14 } : { s: 'new Array(' + args[1] + ')' + (n.unset && JS ? '' : '.fill(' + args[0] + ')'), p: 20 };
        if (name === '.equals' && C && n.arguments.length === 1) return ex({ type: 'BinaryExpression', operator: '==', left: n.callee.object, right: n.arguments[0], start: n.start, end: n.end }, env);
        if (name === '.equals') return { s: wrap(ex(n.callee.object, env), 18) + (JAVA ? '.equals(' + args[0] + ')' : ' == ' + args[0]), p: JAVA ? 18 : 9 };
        if (name === '__arr' && CS) return { s: 'new ' + T.typeName(typeOf(n.arguments[0], env) || 'int') + '[' + args.slice(1).join(', ') + ']', p: 20 };
        // predložak: doslovni niz "Ana" bio bi const char *, pa se usporedba ne bi radila nad tekstom
        const tplStr = (f, i, a) => (CPP && TPL[f] && TPL[f].includes(i) && /^"/.test(a) ? 'string(' + a + ')' : a);
        if (n.callee.type === 'Identifier' && FP[name]) return { s: name + '(' + [...n.arguments.map((a, i) => (fe.tupRef && fe.tupRef.has(name + '#' + i) ? ex(a, env).s : tplStr(name, i, (REFL || CSS) && STVAL && STMUT[name] && STMUT[name].has(i) && /^st:/.test(FP[name][i] || '') && !a.stRef ? ex(mkCall('__copy', [a]), env).s : argEx(a, FP[name][i], env)))), ...(LENP[name] || []).map(x => lenArg(n.arguments[x.i], env))].join(', ') + ')', p: 20 };
        if (n.callee.type === 'Identifier') return { s: name + '(' + args.join(', ') + ')', p: 20 };
        return { s: src.slice(n.start, n.end), p: 18 };
      }
    }
    return { s: src.slice(n.start, n.end), p: 20 };
  }
  function wrap(r, min) { return r.p < min ? '(' + r.s + ')' : r.s; }
  function inputExpr(t, pr = '', line = false, hint = '') {
    if (STREAM) {
      if (line || hint === 'l') return 'redak()';
      if (hint === 'c') return 'znak()';
      if (hint === 'k' || t === 'char') return 'slovo()';
      if (t === 'bool') return 'rijec().lower() in ("true", "istina", "1")';
      return t === 'string' ? 'rijec()' : (t === 'double' ? 'float' : 'int') + '(rijec())';
    }
    // izvor čita riječ po riječ (scanf, cin >>, Scanner, ulaz): Python, JavaScript i C# čitaju do razmaka
    // Python: sve riječi ulaza odjednom (_ulaz = sys.stdin.read().split()); oznaka se na kraju zamijeni s _ulaz[k] ili _ulaz.pop(0)
    if (TOK && !line && PY) {
      need.add('ulaz');
      const w = curInd ? '__ZW_d__' : '__ZW_s__';
      if (t === 'bool') return w + '.lower() in ("true", "istina", "1")';
      return t === 'string' ? w : (t === 'double' ? 'float' : 'int') + '(' + w + ')';
    }
    if (PY && line) need.add('pyline');
    // znak: Java sc.next().charAt(0), C# prvi znak riječi
    if (t === 'char' && JAVA && !line) { need.add('scanner'); return 'sc.next().charAt(0)'; }
    if (TOK && !line && (PY || JS || CS)) {
      need.add('rijec');
      const w = CS ? 'Rijec()' : 'rijec()';
      if (t === 'char') return CS ? w + '[0]' : w;
      if (t === 'bool') return PY ? w + '.lower() in ("true", "istina", "1")' : JS ? '["true", "istina", "1"].includes(' + w + '.toLowerCase())' : 'bool.Parse(' + w + ')';
      if (PY) return t === 'string' ? w : (t === 'double' ? 'float' : 'int') + '(' + w + ')';
      if (JS) return t === 'string' ? w : t === 'double' ? 'parseFloat(' + w + ')' : 'Number(' + w + ')';
      return t === 'string' ? w : t === 'double' ? 'double.Parse(' + w + ')' : 'int.Parse(' + w + ')';
    }
    if (line && JAVA && t === 'string') { need.add('scanner'); return 'sc.nextLine()'; }
    if (t === 'bool') {
      if (PY) return 'input(' + pr + ').strip().lower() in ("true", "istina", "1")';
      if (JAVA) { need.add('scanner'); return 'sc.nextBoolean()'; }
      if (CS) return 'bool.Parse(Console.ReadLine())';
      if (JS) return '["true", "istina", "1"].includes(prompt(' + pr + ').trim().toLowerCase())';
    }
    if (PY) return t === 'string' ? 'input(' + pr + ')' : (t === 'double' ? 'float' : 'int') + '(input(' + pr + '))';
    if (JAVA) { need.add('scanner'); return t === 'string' ? 'sc.next()' : t === 'double' ? 'sc.nextDouble()' : 'sc.nextInt()'; }
    if (JS) return t === 'string' ? 'prompt(' + pr + ')' : t === 'double' ? 'parseFloat(prompt(' + pr + '))' : 'Number(prompt(' + pr + '))';
    if (CS) return t === 'string' ? 'Console.ReadLine()' : t === 'double' ? 'double.Parse(Console.ReadLine())' : 'int.Parse(Console.ReadLine())';
    return '0';
  }
  const need = T.need;
  // Java i C#: uvjet mora biti logički: if (n % 2) → if (n % 2 != 0)
  const tru = (n, env) => {
    if (!(JAVA || CS) || !n) return n; const b = bare(n);
    if (/^(?:LogicalExpression|Literal|AssignmentExpression)$/.test(b.type) && !(b.type === 'Literal' && typeof b.value === 'number') || b.type === 'UnaryExpression' && b.operator === '!') return n;
    if (b.type === 'BinaryExpression' && /^(?:[<>]=?|[!=]==?|instanceof|in)$/.test(b.operator)) return n;
    if (!/^(?:c|cpp|py|js)$/.test(SRCL) || !/^(?:int|char|double)$/.test(typeOf(b, env) || '')) return n;
    return { type: 'BinaryExpression', operator: '!=', left: b, right: { type: 'Literal', value: 0, raw: '0', start: n.end, end: n.end }, start: n.start, end: n.end, loc: n.loc };
  };

  /* komentari iz izvora (fe.comments): ispred naredbe, iza nje u istom retku, ili na kraju bloka */
  const CM = (fe.comments || []).map(c => ({ ...c, used: false }));
  const prot = new Set(); // reci naredbi koje se upravo prevode: njihov komentar ide iza naredbe
  const cmt = (c, ind) => c.text.map(t => ind + (PY ? '#' : '//') + (t ? ' ' + t : ''));
  function flush(lim, ind, out, lo = -Infinity) {
    for (const c of CM) if (!c.used && c.jl < lim && c.jl >= lo && !(!c.own && prot.has(c.jl))) { c.used = true; out.push(...cmt(c, ind)); }
  }
  function trail(st, out, idx) {
    for (const c of CM) if (!c.used && !c.own && c.jl === st.loc.start.line && out[idx] !== undefined) {
      c.used = true; out[idx] += '  ' + (PY ? '# ' : '// ') + c.text.join(' ').trim();
    }
  }

  /* print and input statements */
  let prevFix = false; // C++: fixed i setprecision ostaju na snazi do defaultfloat
  // C i C++: n /= 2 (i n *= 1.5) nad cijelom varijablom ostaje cijelo; Python, JavaScript i pseudokod trebaju n = cijeli dio
  function cAsg(e, env) {
    if (!(PY || JS || PS) || !/^(?:c|cpp)$/.test(SRCL) || !/^[-+*\/]=$/.test(e.operator) || typeOf(e.left, env) !== 'int') return null;
    const op = e.operator[0], ri = cInt(e.right, env); if (ri && op !== '/' || !ri && typeOf(e.right, env) !== 'double') return null;
    const call = (n, a) => ({ type: 'CallExpression', callee: { type: 'Identifier', name: n, start: e.start, end: e.start }, arguments: a, start: e.start, end: e.end, loc: e.loc });
    return { ...e, operator: '=', right: ri ? call('__div', [e.left, e.right]) : call('__int', [{ type: 'BinaryExpression', operator: op, left: e.left, right: e.right, real: true, start: e.start, end: e.end, loc: e.loc }]) };
  }
  function printLines(st, env, ind) {
    const P = printItems(st.expression, env);
    if (!P) return [ind + ex(st.expression, env).s + (PY ? '' : ';')];
    let items = P.items, spaced = P.spaced;
    const PREC = !PS && items.some(i => i.prec !== undefined); if (PREC) spaced = false;
    if (!PREC && (PY || ((PS || JS) && P.nl)) && !spaced && items.length > 1) {
      // "a %d b %d" iz C-a: razmak uz vrijednost postaje razdjelnik, pa print(a, b) ostaje print(a, b)
      const norm = [];
      items.forEach((it, i) => {
        if (it.lit === undefined) { norm.push(it); return; }
        let t = it.lit, lead = false, trail = false;
        const pv = i > 0 && items[i - 1].lit === undefined, nv = i < items.length - 1 && items[i + 1].lit === undefined;
        if (pv && /^ (?! )/.test(t)) { lead = true; t = t.slice(1); }
        if (nv && /[^ ] $/.test(t)) { trail = true; t = t.slice(0, -1); }
        if (lead) norm.push({ sep: true });
        if (t) norm.push({ lit: t });
        if (trail) norm.push({ sep: true });
      });
      if (norm.some(i => i.sep) && norm.every((it, i) => (i % 2 === 1) === !!it.sep) && norm.length % 2 === 1) { items = norm; spaced = true; }
    }
    if (!(PY || PS || JS) || !spaced) {
      // separators become ordinary spaces, joined to the neighbouring text
      const m = [];
      for (const it of items.map(i => (i.sep ? { lit: ' ' } : i))) {
        const p = m[m.length - 1];
        if (it.lit !== undefined && p && p.lit !== undefined) p.lit += it.lit; else m.push({ ...it });
      }
      items = m;
    }
    if (items.length && items.every(i => i.lit !== undefined) && (PY || JS)) {
      const q = quote(items.map(i => i.lit).join(''));
      return [ind + (PY ? 'print(' + q + (P.nl ? '' : ', end=""') + ')' : (P.nl ? 'console.log(' : 'process.stdout.write(') + q + ');')];
    }
    const nodeStr = (it, min) => wrap(ex(it.node, env), min);
    const tOf = it => typeOf(it.node, env) || 'int';
    if (PY) {
      const end = P.nl ? '' : 'end=""';
      if (spaced && items.every(i => i.sep || i.node || i.lit !== undefined) && items.every((it, i) => (i % 2 === 1) === !!it.sep)) {
        const a = items.filter(i => !i.sep).map(i => (i.lit !== undefined ? quote(i.lit) : ex(i.node, env).s));
        return [ind + 'print(' + [...a, end].filter(Boolean).join(', ') + ')'];
      }
      if (!items.length) return [ind + 'print(' + end + ')'];
      if (items.length === 1 && items[0].node && items[0].prec === undefined) return [ind + 'print(' + [ex(items[0].node, env).s, end].filter(Boolean).join(', ') + ')'];
      let f = '';
      for (const it of items) {
        if (it.sep) f += ' ';
        else if (it.lit !== undefined) f += JSON.stringify(it.lit).slice(1, -1).replace(/\{/g, '{{').replace(/\}/g, '}}');
        else f += '{' + ex(it.node, env).s.replace(/"/g, "'") + (it.prec !== undefined ? ':.' + it.prec + 'f' : '') + '}';
      }
      return [ind + 'print(f"' + f + '"' + (end ? ', ' + end : '') + ')'];
    }
    if (PS) {
      const q = i => (i.lit !== undefined ? quote(i.lit) : i.prec !== undefined ? 'decimale(' + ex(i.node, env).s + ', ' + i.prec + ')' : ex(i.node, env).s);
      // izlaz a, b: vrijednosti odvojene razmakom i novi red (cout << a << " " << b << endl)
      if (P.nl && spaced && items.every((it, i) => (i % 2 === 1) === !!it.sep)) return [ind + 'izlaz ' + items.filter(i => !i.sep).map(q).join(', ') + ';'];
      const its = items.map(i => (i.sep ? { lit: ' ' } : i));
      // izlaz dodaje razmak između dijelova koji ga nemaju: tada ispis (točno kako piše) pa izlaz za novi red
      const gapOk = its.every((it, k) => !k || (its[k - 1].lit !== undefined && /\s$/.test(its[k - 1].lit)) || (it.lit !== undefined && /^\s/.test(it.lit)));
      if (P.nl && gapOk) return [ind + 'izlaz' + (its.length ? ' ' + its.map(q).join(', ') : '') + ';'];
      const line = ind + 'ispis ' + its.map(q).join(', ') + ';';
      return P.nl ? [line, ind + 'izlaz;'] : its.length ? [line] : [];
    }
    if (JS) {
      if (P.nl && spaced && items.every((it, i) => (i % 2 === 1) === !!it.sep)) {
        return [ind + 'console.log(' + items.filter(i => !i.sep).map(i => (i.lit !== undefined ? quote(i.lit) : ex(i.node, env).s)).join(', ') + ');'];
      }
      const call = P.nl ? 'console.log(' : 'process.stdout.write(';
      if (items.length === 1 && items[0].node && items[0].prec === undefined) return [ind + call + (P.nl ? ex(items[0].node, env).s : 'String(' + ex(items[0].node, env).s + ')') + ');'];
      let f = '';
      for (const it of items) f += it.sep ? ' ' : it.lit !== undefined ? it.lit.replace(/[`\\$]/g, '\\$&').replace(/\n/g, '\\n') : '${' + fxp(ex(it.node, env), it.prec) + (it.prec !== undefined ? '.toFixed(' + it.prec + ')' : '') + '}';
      return [ind + call + '`' + f + '`);'];
    }
    if (CS) {
      const call = P.nl ? 'Console.WriteLine(' : 'Console.Write(';
      if (!items.length) return [ind + call + (P.nl ? '' : '""') + ');'];
      if (items.every(i => i.lit !== undefined)) return [ind + call + quote(items.map(i => i.lit).join('')) + ');'];
      if (items.length === 1 && items[0].node && items[0].prec === undefined) return [ind + call + ex(items[0].node, env).s + ');'];
      let f = '';
      for (const it of items) {
        if (it.sep) f += ' ';
        else if (it.lit !== undefined) f += JSON.stringify(it.lit).slice(1, -1).replace(/\{/g, '{{').replace(/\}/g, '}}');
        else f += '{' + wrap(ex(it.node, env), 4) + (it.prec !== undefined ? ':F' + it.prec : '') + '}';
      }
      return [ind + call + '$"' + f + '");'];
    }
    if (CPP) {
      const parts = items.map(it => {
        if (it.wid) {
          need.add('iomanip'); const t = tOf(it), lf = it.dir === 'l' || it.dir === 'a' && /^(?:string|char)$/.test(t), z = it.fill && it.fill !== ' ' ? "'" + (it.fill === "'" || it.fill === '\\' ? '\\' : '') + it.fill + "'" : null;
          let v; if (it.prec !== undefined) { v = 'fixed << setprecision(' + it.prec + ') << ' + (t === 'int' ? '(double)' + nodeStr(it, 16) : nodeStr(it, 13)); prevFix = true; } else if (prevFix && t === 'double') { v = 'defaultfloat << setprecision(6) << ' + nodeStr(it, 13); prevFix = false; } else v = nodeStr(it, 13);
          return (lf ? 'left << ' : '') + 'setw(' + ex(it.wid, env).s + ') << ' + (z ? 'setfill(' + z + ') << ' : '') + v + (lf ? ' << right' : '') + (z ? " << setfill(' ')" : '');
        }
        if (it.sep) return '" "';
        if (it.lit !== undefined) return quote(it.lit);
        if (it.prec !== undefined) { need.add('iomanip'); prevFix = true; return 'fixed << setprecision(' + it.prec + ') << ' + (tOf(it) === 'int' ? '(double)' + nodeStr(it, 16) : nodeStr(it, 13)); }
        if (prevFix && tOf(it) === 'double' && !(isRound(it.node) && isRound(it.node).nd === undefined)) { prevFix = false; return 'defaultfloat << setprecision(6) << ' + nodeStr(it, 13); }
        return nodeStr(it, 13);
      });
      if (P.nl) parts.push('endl');
      return [ind + 'cout << ' + (parts.length ? parts.join(' << ') : '""') + ';'];
    }
    if (C || (JAVA && items.some(i => i.prec !== undefined))) {
      let f = '';
      const args = [];
      for (const it of items) {
        if (it.sep) f += ' ';
        else if (it.lit !== undefined) f += JSON.stringify(it.lit).slice(1, -1).replace(/%/g, '%%');
        else {
          const t = tOf(it);
          const rn = isRound(it.node);
          const cd = C && (/^(floor|ceil)$/.test(callName(it.node)) && !isDiv(it.node) || (rn && rn.nd === undefined));
          f += t === 'double' || cd || it.prec !== undefined && t === 'int' ? (it.prec !== undefined ? '%.' + it.prec + 'f' : C ? '%g' : '%s') : t === 'string' ? '%s' : t === 'char' ? '%c' : t === 'bool' && JAVA ? '%b' : C && /^ptr:/.test(t || '') ? '%p' : '%d';
          args.push(it.prec !== undefined && t === 'int' ? (JAVA ? '(double) ' : '(double)') + wrap(ex(it.node, env), 16) : ex(it.node, env).s);
        }
      }
      if (P.nl) f += JAVA ? '%n' : '\\n';
      return [ind + (JAVA ? 'System.out.printf(' : 'printf(') + '"' + f + '"' + args.map(a => ', ' + a).join('') + ');'];
    }
    // Java
    const parts = items.map(it => (it.sep ? '" "' : it.lit !== undefined ? quote(it.lit) : nodeStr(it, 14)));
    if (parts.length > 1 && items[0].node && items[1].node && tOf(items[0]) !== 'string' && tOf(items[1]) !== 'string') parts.unshift('""');
    return [ind + 'System.out.' + (P.nl ? 'println' : 'print') + '(' + parts.join(' + ') + ');'];
  }
  function inputLines(group, env, ind, pr = '') {
    // čitanje retka i čitanje u element para idu u svoju naredbu; ostala čitanja ostaju zajedno
    const tupEl = L => L.type === 'MemberExpression' && L.computed && bare(L.property).type === 'Literal' && isTup(typeOf(L.object, env));
    const special = g => g.hint === 'l' || g.hint === 'c' || ((PY || JAVA) && tupEl(g.left));
    if (group.length > 1 && group.some(special)) {
      const res = []; let run = [];
      const go = r => { if (r.length) res.push(...inputLines(r, env, ind, res.length ? '' : pr)); };
      for (const g of group) { if (special(g)) { go(run); run = []; go([g]); } else run.push(g); }
      go(run);
      return res;
    }
    const targets = group.map(g => ({ s: ex(g.left, env).s, t: (g.left.type === 'Identifier' ? typeOf(g.left, env) : typeOf(g.left, env)) || HINT[g.hint] || 'int', line: g.hint === 'l', h: g.hint }));
    // čitanje retka nakon čitanja riječi: preskoči ostatak prethodnog retka (kao cin.ignore() u C++-u)
    if (CPP && targets.length === 1 && targets[0].line && targets[0].t === 'string') return [ind + (/__ignore\(/.test(src) ? 'getline(cin, ' : 'getline(cin >> ws, ') + targets[0].s + ');'];
    if (CPP && targets.length === 1 && targets[0].h === 'c') return [ind + 'cin.get(' + targets[0].s + ');'];
    if (C && targets.length === 1 && targets[0].h === 'c') return [ind + targets[0].s + ' = getchar();'];
    if (C && targets.length === 1 && targets[0].line && targets[0].t === 'string' && /^[\p{L}_](?:[\p{L}\p{N}_.\[\]]|->|(?<=\[[^\]]*) [-+*] (?=[^\]]*\]))*$/u.test(targets[0].s)) return /__ignore\(/.test(src) ? [ind + 'scanf("%99[^\\n]", ' + targets[0].s + ');', ind + 'getchar();'] : [ind + 'scanf(" %99[^\\n]", ' + targets[0].s + ');'];
    // element para: Python i Java grade novi par s pročitanom vrijednošću
    if ((PY || JAVA) && group.length === 1) {
      const L = group[0].left;
      if (tupEl(L)) {
        const k = bare(L.property).value, o = ex(L.object, env).s, cnt = tupEls(typeOf(L.object, env)).length;
        const v = inputExpr(targets[0].t, pr, targets[0].line, targets[0].h);
        const parts = Array.from({ length: cnt }, (_, i) => (i === k ? v : JAVA ? o + (i ? '.getValue()' : '.getKey()') : o + '[' + i + ']'));
        const pre = JAVA && targets[0].line ? [ind + 'sc.skip("\\\\R?");'] : [];
        return [...pre, ind + o + ' = ' + (PY ? '(' + parts.join(', ') + (cnt === 1 ? ',' : '') + ')' : 'new SimpleEntry<>(' + parts.join(', ') + ');')];
      }
    }
    if (JAVA && targets.length === 1 && targets[0].line && targets[0].t === 'string') return [ind + 'sc.skip("\\\\R?");', ind + targets[0].s + ' = ' + inputExpr('string', pr, true) + ';'];
    // pseudokod: cijeli redak (getline) je r = redak(), a ulaz r jedan podatak
    if (PS && targets.length === 1 && targets[0].line && targets[0].t === 'string') return [ind + targets[0].s + ' = redak();'];
    if (PS) return [ind + 'ulaz ' + targets.map(x => x.s).join(', ') + ';'];
    if (CPP) return [ind + 'cin >> ' + targets.map(x => x.s).join(' >> ') + ';'];
    const fT = x => FL.size > 0 && FL.has((x.s.replace(/\[[^\]]*\]/g, '').split(/\.|->/).pop().match(/[\p{L}_][\p{L}\p{N}_]*/u) || [])[0]);
    if (C) return [ind + 'scanf("' + targets.map(x => (x.t === 'double' ? (fT(x) ? '%f' : '%lf') : x.t === 'string' ? '%s' : x.t === 'char' ? ' %c' : '%d')).join(' ').replace(/ {2,}/g, ' ') + '"' + targets.map((x, i) => ', ' + (x.t === 'string' ? '' : /^\*[A-Za-z_]\w*$/.test(x.s) ? (x.s = x.s.slice(1), '') : '&') + x.s).join('') + ');'];
    return targets.map((x, i) => ind + x.s + ' = ' + ((JAVA || CS) && x.t === 'double' && fT(x) ? '(float) ' : '') + inputExpr(x.t, i ? '' : pr, x.line, x.h) + (PY ? '' : ';'));
  }

  /* statements */
  function block(head, body, env, ind, extra = {}) {
    const inner = stmts(body, env, ind + U);
    if (body.endLine) flush(body.endLine, ind + U, inner);
    if (PY) return [ind + head + ':', ...(inner.some(l => !/^\s*#/.test(l)) ? inner : [...inner, ind + U + 'pass'])];
    if (ALLMAN) return [ind + head, ind + '{', ...inner, ind + '}'];
    return [ind + head + ' {', ...inner, ind + '}'];
  }
  const bodyOf = n => { const a = n.type === 'BlockStatement' ? [...n.body] : [n]; if (n.type === 'BlockStatement' && n.loc) a.endLine = n.loc.end.line; return a; };
  function cond(n, env) { return ex(tru(n, env), env).s; }
  // negacija uvjeta: !(a) -> a, usporedba se okreće (a > b -> a <= b)
  function notOf(t) {
    const INV = { '<': '>=', '>': '<=', '<=': '>', '>=': '<', '==': '!=', '!=': '==', '===': '!==', '!==': '===' };
    if (t.type === 'UnaryExpression' && t.operator === '!') return t.argument;
    if (t.type === 'BinaryExpression' && INV[t.operator]) return { ...t, operator: INV[t.operator] };
    return { type: 'UnaryExpression', operator: '!', prefix: true, argument: t };
  }
  // while (true) { …; if (uvjet) break; } bez continue: petlja s uvjetom na kraju
  function asDoWhile(st) {
    if (!st || st.type !== 'WhileStatement' || !st.test || !(st.test.type === 'Literal' && st.test.value === true)) return st;
    const b = st.body && st.body.type === 'BlockStatement' ? st.body.body : null;
    if (!b || b.length < 2) return st;
    const last = b[b.length - 1];
    if (last.type !== 'IfStatement' || last.alternate) return st;
    const c = last.consequent, cb = c.type === 'BlockStatement' ? (c.body.length === 1 ? c.body[0] : null) : c;
    if (!cb || cb.type !== 'BreakStatement' || cb.label) return st;
    // continue ili break iz tijela bi se ponašali drugačije
    let bad = false;
    (function scan(n, loop, sw) {
      if (!n || typeof n.type !== 'string' || bad) return;
      if (/Function|Class/.test(n.type)) return;
      if (n.type === 'ContinueStatement' && (!loop || n.label)) { bad = true; return; }
      if (n.type === 'BreakStatement' && ((!loop && !sw) || n.label)) { bad = true; return; }
      const l2 = loop || /^(For|ForIn|ForOf|While|DoWhile)Statement$/.test(n.type), s2 = sw || n.type === 'SwitchStatement';
      for (const k in n) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(x => scan(x, l2, s2)); else if (v && typeof v.type === 'string') scan(v, l2, s2); }
    })({ type: 'Program', body: b.slice(0, -1) }, false, false);
    if (bad) return st;
    return { type: 'DoWhileStatement', body: { type: 'BlockStatement', body: b.slice(0, -1) }, test: notOf(last.test), loc: st.loc, start: st.start, end: st.end };
  }
  // je li varijabla pročitana nakon kraja petlje (prije nego što dobije novu vrijednost) u istoj funkciji
  const REFS = [];
  (function idx(n, fnNode, write) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression') fnNode = n;
    if (n.type === 'Identifier') { REFS.push({ name: n.name, start: n.start, write: !!write, fn: fnNode }); return; }
    if (n.type === 'AssignmentExpression' && n.operator === '=') { idx(n.right, fnNode); idx(n.left, fnNode, n.left.type === 'Identifier'); return; }
    if (n.type === 'VariableDeclarator') { idx(n.init, fnNode); idx(n.id, fnNode, true); return; }
    if (n.type === 'MemberExpression' && !n.computed) { idx(n.object, fnNode); return; }
    for (const k in n) { if (k === 'loc') continue; const c = n[k]; if (Array.isArray(c)) c.forEach(x => idx(x, fnNode)); else if (c && typeof c.type === 'string') idx(c, fnNode); }
  })(ast, null);
  const fnAt = pos => { let f = null; for (const r of REFS) if (r.start === pos) f = r.fn; return f; };
  function readAfter(loop, v) {
    const fn = fnAt(loop.init && loop.init.type === 'AssignmentExpression' ? loop.init.left.start : loop.start);
    const nx = REFS.filter(r => r.name === v && r.start > loop.end && r.fn === fn).sort((a, b) => a.start - b.start)[0];
    return !!nx && !nx.write;
  }
  const pyBackLine = f => {
    const k = f.step, a = Math.abs(k);
    if (PS) return f.v + ' = ' + f.v + (k > 0 ? ' - ' : ' + ') + a + ';';
    return a === 1 ? f.v + (k > 0 ? '--' : '++') + ';' : f.v + (k > 0 ? ' -= ' : ' += ') + a + ';';
  };
  // prva dodjela varijable na razini tijela (i = 0) postaje deklaracija s vrijednošću: int i = 0;
  const INLST = new Map();
  function prepInline(list, S, params) {
    const names = new Set(), seen = new Set(params || []);
    if (PY) return names;
    for (let i = 0; i < list.length; i++) {
      const st = list[i], e = st.type === 'ExpressionStatement' ? st.expression : null;
      if (e && e.type === 'AssignmentExpression' && e.operator === '=' && e.left.type === 'Identifier' && !inputTarget(st) && !whileToFor(st, list[i + 1])) {
        const v = e.left.name, t = S.env.get(v) || '';
        let selfRef = false; walk(e.right, n => { if (n.type === 'Identifier' && n.name === v) selfRef = true; });
        if (!seen.has(v) && !selfRef && S.names.includes(v) && (/^(int|double|bool|char|string)$/.test(t) || /^st:/.test(t) || (CPP && t === 'T') || (isTup(t) && !PS && !C) || (JS && /^arr:/.test(t))) && !((C || (CPP && CHA.has(v))) && t === 'string') && !B.has(v) && (!ADDR.has(v) || (CSS && /^st:/.test(t))) && !(ALIAS.has(v) && /^arr:/.test(t)) && !S.forOnly.has(v)) {
          names.add(v); INLST.set(st, v);
        }
      }
      walk(st, n => { if (n.type === 'Identifier') seen.add(n.name); });
    }
    return names;
  }
  // skraćeni oblik: i = i + 1, i += 1 → i++ (Python: i += 1); x = x * y → x *= y (pseudokod ima samo puni oblik)
  // x = x + y → x += y; x = y + x i x = y * x (brojevi) → x += y, x *= y
  function selfOp(e, env) {
    if (!e || e.type !== 'AssignmentExpression' || e.operator !== '=' || bare(e.right).type !== 'BinaryExpression') return e;
    if ((PY || JAVA) && e.left.type === 'MemberExpression' && e.left.computed && bare(e.left.property).type === 'Literal' && isTup(typeOf(e.left.object, env))) return e; // član para: nova vrijednost cijelog para
    const r = bare(e.right), num = typeOf(e.left, env) !== 'string';
    // dijeljenje i ostatak imaju svoja pravila (cjelobrojno dijeljenje se razlikuje po jezicima)
    if (/^[-+*]$/.test(r.operator) && nkey(r.left) === nkey(e.left)) return { ...e, operator: r.operator + '=', right: r.right };
    if (/^[+*]$/.test(r.operator) && num && nkey(r.right) === nkey(e.left)) return { ...e, operator: r.operator + '=', right: r.left };
    return e;
  }
  function canonAssign(e, env) {
    if (!e || PS) return e;
    e = selfOp(e, env);
    if (!PY && e.type === 'AssignmentExpression' && /^[-+]=$/.test(e.operator) && bare(e.right).type === 'Literal' && bare(e.right).value === 1 && typeOf(e.left, env) !== 'string')
      e = { type: 'UpdateExpression', operator: e.operator === '+=' ? '++' : '--', prefix: false, argument: e.left, start: e.start, end: e.end };
    return e;
  }
  function whileToFor(a, w) {
    if (!a || !w || a.type !== 'ExpressionStatement' || w.type !== 'WhileStatement') return null;
    const e = a.expression;
    if (e.type !== 'AssignmentExpression' || e.operator !== '=' || e.left.type !== 'Identifier') return null;
    const v = e.left.name, t = w.test;
    if (!t || t.type !== 'BinaryExpression' || !/^(<|<=|>|>=)$/.test(t.operator) || t.left.type !== 'Identifier' || t.left.name !== v) return null;
    const body = w.body.type === 'BlockStatement' ? w.body.body : [w.body], last = body[body.length - 1];
    if (!last || last.type !== 'ExpressionStatement') return null;
    const u = selfOp(last.expression);
    const okU = (u.type === 'UpdateExpression' && u.argument.type === 'Identifier' && u.argument.name === v) ||
      (u.type === 'AssignmentExpression' && /^[-+]=$/.test(u.operator) && u.left.type === 'Identifier' && u.left.name === v && bare(u.right).type === 'Literal');
    if (!okU || hasContinue({ type: 'BlockStatement', body: body.slice(0, -1) })) return null;
    // samo kad se brojač čita nakon petlje (inače Python ima for … in range)
    if (!readAfter({ type: 'ForStatement', init: e, start: a.start, end: w.end }, v)) return null;
    return { type: 'ForStatement', fromWhile: true, init: e, test: t, update: u, body: { type: 'BlockStatement', body: body.slice(0, -1), start: w.body.start, end: w.body.end },
      start: a.start, end: w.end, loc: a.loc && w.loc ? { start: a.loc.start, end: w.loc.end } : undefined };
  }
  function hasContinue(body) {
    let c = false;
    walk(body, x => { if (/^(For|ForOf|ForIn|While|DoWhile)Statement$/.test(x.type) || /Function/.test(x.type)) return false; if (x.type === 'ContinueStatement') c = true; });
    return c;
  }
  // petlja mijenja brojač ili varijable iz granice (i += 2, n--): Pythonov range to ne bi vidio
  function loopTouched(st, f) {
    const names = new Set([f.v]), base = x => { x = bare(x); while (x && x.type === 'MemberExpression') x = bare(x.object); return x && x.type === 'Identifier' ? x.name : null; };
    walk(f.to, x => { if (x.type === 'Identifier') names.add(x.name); });
    let hit = false;
    walk(st.body, x => {
      const t = x.type === 'AssignmentExpression' ? x.left : x.type === 'UpdateExpression' ? x.argument : x.type === 'CallExpression' && x.callee.type === 'MemberExpression' && /^(?:push|pop|shift|unshift|splice|add|remove|removeLast|erase|clear|insert|resize)$/.test((x.callee.property || {}).name || '') ? x.callee.object : null;
      if (t && names.has(base(t)) && !(x.type === 'AssignmentExpression' && bare(x.left).type === 'MemberExpression')) hit = true;
    });
    return hit;
  }
  // brojač se mijenja i prije svakog continue (Python i pseudokod: for je zapisan kao while)
  function updBeforeCont(n, upd) {
    if (!n || typeof n.type !== 'string' || /^(?:For|ForIn|ForOf|While|DoWhile)Statement$|Function|Class/.test(n.type)) return n;
    if (n.type === 'ContinueStatement' && !n.label) return { type: 'BlockStatement', body: [...upd, n], start: n.start, end: n.end, loc: n.loc };
    const r = { ...n };
    for (const k in n) { if (k === 'loc') continue; const c = n[k]; if (Array.isArray(c)) r[k] = c.map(x => (x && typeof x.type === 'string' ? updBeforeCont(x, upd) : x)); else if (c && typeof c.type === 'string') r[k] = updBeforeCont(c, upd); }
    return r;
  }
  const seqEx = e => (!e ? [] : e.type === 'SequenceExpression' ? e.expressions.flatMap(seqEx) : [e]);
  const asSt = e => ({ type: 'ExpressionStatement', expression: e, start: e.start, end: e.end });
  function forPattern(n, env) {
    const init = n.init, test = n.test, up = selfOp(n.update, env);
    let v, from;
    if (init && init.type === 'AssignmentExpression' && init.left.type === 'Identifier') { v = init.left.name; from = init.right; }
    else if (init && init.type === 'VariableDeclaration' && init.declarations.length === 1) { v = init.declarations[0].id.name; from = init.declarations[0].init; }
    if (!v || !test || test.type !== 'BinaryExpression' || test.left.type !== 'Identifier' || test.left.name !== v) return null;
    let step;
    if (up && up.type === 'UpdateExpression' && up.argument.name === v) step = up.operator === '++' ? 1 : -1;
    else if (up && up.type === 'AssignmentExpression' && up.left.name === v && /^[+-]=$/.test(up.operator)) {
      const r = up.right;
      const val = r.type === 'Literal' ? r.value : r.type === 'UnaryExpression' && r.operator === '-' && r.argument.type === 'Literal' ? -r.argument.value : null;
      if (val === null) return null;
      step = up.operator === '+=' ? val : -val;
    } else return null;
    return { v, from, to: test.right, op: test.operator, step };
  }
  // granica petlje se ne zbraja (5 - 1 ostaje 5 - 1), da se prijevod može vratiti u isti oblik
  const plusRaw = (node, k, env) => { const b = bare(node); if (b.type === 'BinaryExpression' && /^[-+]$/.test(b.operator) && bare(b.right).type === 'Literal' && bare(b.right).value === 1 && (b.operator === '+' ? 1 : -1) === -k) return ex(b.left, env).s; const s = ex(node, env); return wrap(s, 13) + (k > 0 ? ' + ' : ' - ') + Math.abs(k); };
  const plus = (node, k, env) => {
    if (node.type === 'Literal' && typeof node.value === 'number') return String(node.value + k);
    const s = ex(node, env);
    return k ? wrap(s, 13) + (k > 0 ? ' + ' : ' - ') + Math.abs(k) : s.s;
  };
  function stmts(list, env, ind) { const q = BOXQ; BOXQ = BOXM || CPP ? [] : null; try { return stmtsB(list, env, ind); } finally { BOXQ = q; } }
  function stmtsB(list, env, ind) {
    const out = [];
    let tr = null, bs = 0;
    const boxEnd = () => { if (!BOXQ || !BOXQ.length) return; const Q = BOXQ.splice(0); out.splice(bs, 0, ...Q.map(q => ind + (q.pre ? q.pre : JAVA ? q.t + '[] ' + q.n + ' = {' + q.e + '};' : (JS ? 'const ' : '') + q.n + ' = [' + q.e + ']' + (JS ? ';' : '')))); out.push(...Q.filter(q => !q.pre).map(q => ind + q.e + ' = ' + q.n + '[0]' + (PY ? '' : ';'))); };
    const doTrail = () => { if (tr) { prot.delete(tr.st.loc.start.line); trail(tr.st, out, tr.idx); tr = null; } };
    for (let i = 0; i < list.length; i++) {
      let st = list[i];
      curInd = ind;
      // i = a; while (i < b) { …; i++; } → for (i = a; i < b; i++) (tako ga Python dobiva iz for petlje)
      if (!PY) { const fw = whileToFor(st, list[i + 1]); if (fw) { st = fw; i++; } }
      doTrail(); boxEnd();
      // uvjet ili povratna vrijednost s takvim pozivom najprije se izračuna u pomoćnu varijablu
      if (BOXM && /^(?:IfStatement|ReturnStatement|SwitchStatement)$/.test(st.type)) {
        const k = st.type === 'IfStatement' ? 'test' : st.type === 'SwitchStatement' ? 'discriminant' : 'argument';
        if (boxCall(st[k])) { const t = typeOf(st[k], env) || (k === 'test' ? 'bool' : 'int'), nm = boxName(k === 'test' ? '_uvjet' : '_rez'); bs = out.length; out.push(ind + (JAVA ? T.typeName(t) + ' ' : JS ? 'const ' : '') + nm + ' = ' + ex(st[k], env).s + (PY ? '' : ';')); boxEnd(); env.set(nm, t); st = { ...st, [k]: { type: 'Identifier', name: nm, start: st[k].start, end: st[k].end } }; }
      } else if (BOXM && /^(?:While|DoWhile|For)Statement$/.test(st.type) && (boxCall(st.test) || boxCall(st.update))) throw new Error('element polja kao referenca u uvjetu petlje ovdje se ne prevodi; pozovi funkciju u zasebnoj naredbi');
      bs = out.length;
      if (st.loc) { flush(st.loc.start.line, ind, out); tr = { st, idx: out.length }; prot.add(st.loc.start.line); }
      if (INLST.has(st)) {
        const v = INLST.get(st), t = env.get(v);
        // struktura u C-u, C++-u i pseudokodu: Ime v;  Ime v = {a, b};
        const r0 = bare(st.expression.right);
        if (/^st:/.test(t || '') && (C || CPP || PS) && r0.type === 'CallExpression' && calleeName(r0) === '__new') {
          out.push(ind + T.typeName(t) + ' ' + v + (r0.arguments.length > 1 ? ' = ' + stInit(r0, env) : '') + ';');
          continue;
        }
        out.push(ind + (JS ? 'let ' : (PS ? T.typeName(t) : T.typeName(t)) + ' ') + ex(st.expression, env).s + ';');
        continue;
      }
      // niz znakova u C++-u (char x[N] = "") i povratni niz zb_r u C-u: prvo x = "" je suvišno
      if ((CPP || C) && st.type === 'ExpressionStatement' && st.expression.type === 'AssignmentExpression' && st.expression.operator === '=' && st.expression.left.type === 'Identifier' && (CPP ? CHA.has(st.expression.left.name) : st.expression.left.name === 'zb_r')) {
        const r0 = bare(st.expression.right), v = st.expression.left.name;
        if (r0.type === 'Literal' && r0.value === '' && !list.slice(0, i).some(p => { let u = false; walk(p, n => { if (n.type === 'Identifier' && n.name === v) u = true; }); return u; })) continue;
      }
      // struktura deklarirana na početku (C, C++, pseudokod) već ima početne vrijednosti: Ime s; … s = {}; je suvišno
      if ((C || CPP || PS) && st.type === 'ExpressionStatement' && st.expression.type === 'AssignmentExpression' && st.expression.operator === '=' && st.expression.left.type === 'Identifier') {
        const r0 = bare(st.expression.right), v = st.expression.left.name;
        if (r0.type === 'CallExpression' && calleeName(r0) === '__new' && r0.arguments.length === 1 && !list.slice(0, i).some(p => { let u = false; walk(p, n => { if (n.type === 'Identifier' && n.name === v) u = true; }); return u; })) continue;
      }
      if (st.type === 'VariableDeclaration') { out.push(...stmts(normalize([st]), env, ind)); continue; }
      if (st.type === 'EmptyStatement') continue;
      if (st.type === 'ExpressionStatement' && st.expression.type === 'CallExpression' && calleeName(st.expression) === 'main') continue;
      const it = inputTarget(st);
      if (it) {
        const g = [it];
        while (i + 1 < list.length && inputTarget(list[i + 1]) && !inputTarget(list[i + 1]).prompt) g.push(inputTarget(list[++i]));
        if (it.prompt && (PY || JS) && !TOK) out.push(...inputLines(g, env, ind, ex(it.prompt, env).s));
        else {
          // C, C++, Java, C#: tekst iz input()/prompt() postaje ispis u retku prije unosa
          if (it.prompt) out.push(...printLines({ type: 'ExpressionStatement', start: it.prompt.start, end: it.prompt.end, expression: { type: 'CallExpression', callee: { type: 'Identifier', name: '__print' }, arguments: [it.prompt], start: it.prompt.start, end: it.prompt.end } }, env, ind));
          out.push(...inputLines(g, env, ind));
        }
        continue;
      }
      if (isPrint(st)) {
        // Python i JavaScript: tekst koji završava s ": " ide u input()/prompt() ispod njega
        if ((PY || JS) && !TOK && i + 1 < list.length && inputTarget(list[i + 1])) {
          // ispis bez prelaska u novi red ispred unosa postaje tekst unosa
          const P = printItems(st.expression, env);
          if (P && !P.nl && P.items.length) {
            let pr;
            const its = P.items.map(x => (x.sep ? { lit: ' ' } : x));
            if (its.every(x => x.lit !== undefined)) pr = quote(its.map(x => x.lit).join(''));
            else if (PY) pr = 'f"' + its.map(x => x.lit !== undefined ? JSON.stringify(x.lit).slice(1, -1).replace(/\{/g, '{{').replace(/\}/g, '}}') : '{' + ex(x.node, env).s.replace(/"/g, "'") + (x.prec !== undefined ? ':.' + x.prec + 'f' : '') + '}').join('') + '"';
            else pr = '`' + its.map(x => x.lit !== undefined ? x.lit.replace(/[`\\$]/g, '\\$&').replace(/\n/g, '\\n') : '${' + fxp(ex(x.node, env), x.prec) + (x.prec !== undefined ? '.toFixed(' + x.prec + ')' : '') + '}').join('') + '`';
            const g = [];
            while (i + 1 < list.length && inputTarget(list[i + 1]) && !inputTarget(list[i + 1]).prompt) g.push(inputTarget(list[++i]));
            if (g.length) { out.push(...inputLines(g, env, ind, pr)); continue; }
          }
        }
        out.push(...printLines(st, env, ind)); continue;
      }
      // while (true) { …; if (!uvjet) break; } je petlja do-while (tako se ona piše u Pythonu)
      st = asDoWhile(st);
      switch (st.type) {
        case 'ExpressionStatement': {
          // p[0]++ i p[0] += e nad članom para: Python i Java grade novi par
          if (PY || JAVA) { const q = bare(st.expression), l = q.type === 'UpdateExpression' ? bare(q.argument) : q.type === 'AssignmentExpression' && /^[-+*\/%]=$/.test(q.operator) ? q.left : null; if (l && l.type === 'MemberExpression' && l.computed && bare(l.property).type === 'Literal' && isTup(typeOf(l.object, env))) st.expression = { ...q, type: 'AssignmentExpression', operator: '=', left: l, right: { type: 'BinaryExpression', operator: q.operator[0], left: l, right: q.right || { type: 'Literal', value: 1, raw: '1' } } }; }
          // exit(), System.exit(0)…: u glavnom programu povratak iz maina
          { const q = isExit(st.expression); if (q) { const a = q.arguments[0] ? ex(q.arguments[0], env).s : '0';
            if (curFnN === null && !PY) { out.push(ind + (PS ? 'vrati;' : C || CPP ? 'return ' + a + ';' : 'return;')); break; }
            if (!PS) { if (C || CPP) need.add('stdlib'); out.push(ind + (PY ? 'exit(' + (q.arguments[0] && a !== '0' ? a : '') + ')' : (JS ? 'process.exit(' : JAVA ? 'System.exit(' : CS ? 'Environment.Exit(' : 'exit(') + a + ');')); break; } } }
          // cin.ignore(…): Python (vjerno čitanje) preskoci(…), C++ cin.ignore(…); ostali jezici čitaju redak od novog retka
          if (st.expression.type === 'CallExpression' && calleeName(st.expression) === '__ignore') {
            const A = st.expression.arguments, neg = a => a && a.type === 'UnaryExpression' && a.operator === '-';
            if (STREAM) out.push(ind + 'preskoci(' + A.map((a, k) => (k === 0 && neg(a) ? 'len(_ulaz)' : ex(a, env).s)).join(', ') + ')');
            else if (C) out.push(...(A.length > 1 ? [ind + 'scanf("%*[^\\n]");'] : []), ind + 'getchar();');
            else if (CPP) { if (A.length && neg(A[0])) need.add('limits'); out.push(ind + 'cin.ignore(' + A.map((a, k) => (k === 0 && neg(a) ? 'numeric_limits<streamsize>::max()' : k === 1 && a.type === 'Literal' && typeof a.value === 'string' && a.value.length === 1 ? "'" + JSON.stringify(a.value).slice(1, -1) + "'" : ex(a, env).s)).join(', ') + ');'); }
            break;
          }
          if (st.expression.type === 'CallExpression' && st.expression.sortInfo) { out.push(...sortLines(st.expression.sortInfo, env, ind)); break; }
          { const e0 = st.expression; if (e0.type === 'AssignmentExpression' && e0.operator === '=' && e0.left.type === 'Identifier' && isLam(e0.right)) { out.push(...lamDecl(e0.left.name, e0.right, env, ind)); break; } }
          if (CPP && st.expression.type === 'AssignmentExpression' && st.expression.left.type === 'ArrayPattern') {
            const L0 = st.expression.left.elements, R0 = bare(st.expression.right), A = R0.type === 'CallExpression' && calleeName(R0) === '__tup' ? R0.arguments : [], k = x => ex(x, env).s;
            if (L0.length === 2 && A.length === 2 && L0.every(Boolean) && k(L0[0]) === k(A[1]) && k(L0[1]) === k(A[0])) { need.add('algorithm'); out.push(ind + 'swap(' + k(L0[0]) + ', ' + k(L0[1]) + ');'); break; }
          }
          if ((C || JAVA || PS || CS && st.expression.left && st.expression.left.type === 'ArrayPattern' && !st.expression.left.elements.every(x => x && x.type === 'Identifier')) && st.expression.type === 'AssignmentExpression' && st.expression.left.type === 'ArrayPattern') {
            // x, y = y, x u C-u: stare vrijednosti idu u pomoćne varijable (samo one koje se kasnije čitaju)
            const L0 = st.expression.left.elements, R0 = bare(st.expression.right);
            if (R0.type === 'CallExpression' && calleeName(R0) === '__tup' && R0.arguments.length === L0.length && L0.every(Boolean)) {
              const nk = x => ex(x, env).s, names = x => new Set(nk(x).match(/[A-Za-z_]\w*/g) || []), bs = x => { let q = bare(x); while (q.type === 'MemberExpression') q = bare(q.object); return q.name; };
              const id = nm => ({ type: 'Identifier', name: nm, start: st.start, end: st.end }), set = (l, r) => ({ type: 'ExpressionStatement', expression: { type: 'AssignmentExpression', operator: '=', left: l, right: r, start: st.start, end: st.end } });
              const pre = [], post = [], en = new Map(env);
              const tmp = x => { const t = typeOf(x, env) || 'int', nm = ['pom', 'pom2', 'pom3', 'pom4'].find(v => !curVars.has(v) && !UIDS.has(v)) || '_p' + (++tmpN); UIDS.add(nm); en.set(nm, t); if (C && t === 'string') STRN.add(nm); pre.push(...(C && t === 'string' ? [ind + 'char ' + nm + '[100];', ...stmts([set(id(nm), x)], en, ind)] : [ind + T.typeName(t) + ' ' + nm + ' = ' + nk(x) + ';'])); return id(nm); };
              // indeks koji se i sam mijenja (i, a[i] = …) čita se prije promjene
              const Lx = L0.map((l, i) => (L0.slice(0, i).some(q => bare(q).type === 'Identifier' && bs(q) !== bs(l) && names(l).has(bare(q).name)) ? null : l));
              if (Lx.every(Boolean)) {
                R0.arguments.forEach((r, i) => { const later = L0.slice(0, i).some(q => names(r).has(bs(q)) && !(bare(q).type === 'MemberExpression' && bare(r).type === 'MemberExpression' && nk(q) === nk(L0[i]))); if (nk(r) !== nk(L0[i])) post.push(set(L0[i], later ? tmp(r) : r)); });
                out.push(...pre, ...stmts(post, en, ind)); break;
              }
            }
          }
          let e = canonAssign(st.expression, env), szFix = null;
          // pseudokod: cijeli k[2][2] = {{…}} → __init(__arru(0, 2, 2), [[…]], true): polje s početnim vrijednostima i veličinama
          if (e.type === 'AssignmentExpression' && e.operator === '=' && e.right.type === 'CallExpression' && calleeName(e.right) === '__init' && e.right.arguments[1] && e.right.arguments[1].type === 'ArrayExpression') {
            const d = e.right.arguments[0];
            if (d && d.type === 'CallExpression' && /^__arru?$/.test(calleeName(d)) && d.arguments.slice(1).every(x => x.type === 'Literal' && typeof x.value === 'number')) szFix = d.arguments.slice(1).map(x => x.value);
            e = { ...e, right: e.right.arguments[1] };
          }
          if (e.type === 'AssignmentExpression' && e.left.type === 'Identifier' && e.operator === '=') {
            const t = env.get(e.left.name) || '';
            if (t.startsWith('arr:') && (e.right.type === 'ArrayExpression' || (e.right.type === 'CallExpression' && calleeName(e.right) === '__arr'))) {
              const el = t.replace(/^(arr:)+/, ''), name = e.left.name;
              const chL = a => (el === 'char' && CLIKE && a.type === 'Literal' && a.value === '' ? "'\\0'" : el === 'char' && !PY && !JS && a.type === 'Literal' && typeof a.value === 'string' && a.value.length === 1 ? "'" + (a.value === "'" ? "\\'" : JSON.stringify(a.value).slice(1, -1).replace(/\\"/g, '"')) + "'" : null);
              if (e.right.type === 'ArrayExpression') {
                const K = (t.match(/arr:/g) || []).length, br = a => a.type === 'ArrayExpression' ? '{' + a.elements.map(br).join(', ') + '}' : chL(a) || ((C || CPP) && calleeName(a) === '__new' ? stInit(a, env) : ex(a, env).s);
                // veličine dimenzija iz početnih vrijednosti (prva smije ostati prazna)
                const sz = szFix ? [...szFix] : []; if (!szFix) (function m(a, k) { if (a.type !== 'ArrayExpression') return; sz[k] = Math.max(sz[k] || 0, a.elements.length); a.elements.forEach(x => m(x, k + 1)); })(e.right, 0);
                // višedimenzionalno polje: sve veličine (int k[2][2][2]); jednodimenzionalno: int a[] = {…}
                const dims = K > 1 ? sz.slice(0, K).map(x => '[' + x + ']').join('') : szFix && szFix[0] > e.right.elements.length ? '[' + szFix[0] + ']' : '[]';
                if (C && el === 'string') {
                  // polje tekstova u C-u: char _string_s[][100] = {"a", "b"}; vrijednosti koje nisu tekst u navodnicima upisuje strcpy
                  if (!CHA.has(name)) STRN.add(name);
                  const lv = [], lit = a => a.type === 'ArrayExpression' ? a.elements.every(lit) : a.type === 'Literal';
                  if (lit(e.right)) out.push(ind + 'char ' + name + dims + '[100] = ' + br(e.right) + ';');
                  else {
                    (function m(a, l) { a.type === 'ArrayExpression' ? a.elements.forEach((x, i) => m(x, { type: 'MemberExpression', computed: true, object: l, property: { type: 'Literal', value: i, raw: String(i) } })) : lv.push([l, a]); })(e.right, e.left);
                    out.push(ind + 'char ' + name + sz.slice(0, K).map(x => '[' + x + ']').join('') + '[100];', ...lv.map(([l, a]) => ind + cConcat({ type: 'AssignmentExpression', operator: '=', left: l, right: a }, env).s.replace(/([^}])$/, '$1;')));
                  }
                }
                else if (C || CPP) out.push(ind + T.typeName(el) + ' ' + name + dims + ' = ' + br(e.right) + ';');
                else if (CS) out.push(ind + T.typeName(el) + '[' + ','.repeat(K - 1) + '] ' + name + ' = ' + br(e.right) + ';');
                else if (JAVA) out.push(ind + T.typeName(el) + '[]'.repeat(K) + ' ' + name + ' = ' + (isTup(el) && K === 1 ? 'new SimpleEntry[] ' : '') + br(e.right) + ';'); // Java ne dopušta polje generičkog tipa
                else if (PS) { const br = a => a.type === 'ArrayExpression' ? '{' + a.elements.map(br).join(', ') + '}' : chL(a) || (calleeName(a) === '__new' ? stInit(a, env) : ex(a, env).s); out.push(ind + (T.typeName(el) || 'cijeli') + ' ' + name + dims + ' = ' + br(e.right) + ';'); }
                else out.push(ind + name + ' = ' + ex(e.right, env).s + (PY ? '' : ';'));
              } else {
                const dims = e.right.arguments.slice(1).map(a => ex(a, env).s);
                // polje nula (npr. Python [0] * 5): izričite početne vrijednosti; VLA se ne smije inicijalizirati
                const v0 = e.right.arguments[0], isLit = v0.type === 'Literal' || v0.type === 'UnaryExpression' && v0.argument.type === 'Literal', nul = v0.type === 'Literal' && (!v0.value || el === 'char' && v0.value === '\u0000'), cst = dims.every(d => /^\d+$/.test(d));
                const zero = !e.right.unset && cst && !isTup(el) && !/^st:/.test(el) && !(CPP && el === 'string') && (nul || !isLit);
                // [0] * n, [7] * 5: vrijednosti se upisuju petljom kad ih deklaracija ne može postaviti
                // C++: element polja tekstova na početku je prazan tekst, u C-u je nasumičan, a u Javi null (osim ako se polje odmah učitava)
                if (e.right.txt0 && (C || JAVA) && !new RegExp('\\b' + name + '\\s*(?:\\[[^\\]]*\\]\\s*)+=\\s*(?:__in\\b|__rl\\b|Console\\s*\\.\\s*ReadLine)|(?:>>|\\bcin\\s*,)\\s*' + name + '\\s*\\[').test(src)) e.right.unset = false;
                const fill = !e.right.unset && isLit && !isTup(el) && !/^st:/.test(el) && dims.length <= 2 && (nul ? (C || CPP ? !cst && (C || el !== 'string') : (JAVA || CS) && el === 'string') : CLIKE || PS);
                const fillOut = () => {
                  if (!fill) return; const used = new Set([...curVars, ...dims.join(' ').split(/\W+/)]), iv = ['i', 'j', 'k', 'm', 'p', 'q', 'r', 'i__', 'j__'].filter(x => !used.has(x)), val = chL(v0) || ex(v0, env).s;
                  if (PS) { dims.forEach((d, k) => out.push(ind + U.repeat(k) + 'za ' + iv[k] + ' = 0 do ' + (/^\d+$/.test(d) ? d - 1 : / \+ 1$/.test(d) ? d.slice(0, -4) : d + ' - 1') + ' činiti')); out.push(ind + U.repeat(dims.length) + name + dims.map((d, k) => '[' + iv[k] + ']').join('') + ' = ' + val + ';'); return; }
                  if (C && el === 'string') { need.add('string'); out.push(ind + dims.map((d, k) => 'for (int ' + iv[k] + ' = 0; ' + iv[k] + ' < ' + d + '; ' + iv[k] + '++) ').join('') + 'strcpy(' + name + dims.map((d, k) => '[' + iv[k] + ']').join('') + ', ' + val + ');'); return; }
                  out.push(ind + dims.map((d, k) => 'for (int ' + iv[k] + ' = 0; ' + iv[k] + ' < ' + d + '; ' + iv[k] + '++) ').join('') + name + (CS ? '[' + dims.map((d, k) => iv[k]).join(', ') + ']' : dims.map((d, k) => '[' + iv[k] + ']').join('')) + ' = ' + val + ';');
                };
                // polje struktura u Javi i C#-u: svaki element dobiva novi objekt
                if (/^st:/.test(el) && dims.length === 1 && (CS || JAVA)) {
                  const iv = ['i', 'j', 'k', 'n', 'm'].find(x => !curVars.has(x)) || 'i__';
                  out.push(ind + T.typeName(el) + '[] ' + name + ' = new ' + T.typeName(el) + '[' + dims[0] + '];', ...(CSS && !stInitN(stN(el)) ? [] : [ind + 'for (int ' + iv + ' = 0; ' + iv + ' < ' + name + (CS ? '.Length' : '.length') + '; ' + iv + '++) ' + name + '[' + iv + '] = ' + (CSS ? csNew(stB(el).slice(3)) : 'new ' + T.typeName(el) + '()') + ';']));
                  break;
                }
                // polje parova: C++ ih sam postavlja na nule; C# i Java dobivaju početni par u svakom elementu
                if (isTup(el) && dims.length === 1 && (CS || JAVA)) {
                  const dv = ex(e.right.arguments[0], env).s;
                  if (CS) out.push(ind + T.typeName(el) + '[] ' + name + ' = new ' + T.typeName(el) + '[' + dims[0] + '];', ind + 'Array.Fill(' + name + ', ' + dv + ');');
                  else { need.add('arrays'); out.push(ind + T.typeName(el) + '[] ' + name + ' = new SimpleEntry[' + dims[0] + '];', ind + 'Arrays.fill(' + name + ', ' + dv + ');'); }
                  break;
                }
                if (C && el === 'string') {
                  if (!CHA.has(name)) STRN.add(name);
                  // C++ (i Python, C#, Java): element je na početku prazan tekst; u C-u to vrijedi samo uz početnu vrijednost
                  out.push(ind + 'char ' + name + dims.map(d => '[' + d + ']').join('') + '[100]' + (cst && !fill && !e.right.unset ? ' = {""}' : '') + ';');
                }
                else if (C || CPP) out.push(ind + T.typeName(el) + ' ' + name + dims.map(d => '[' + d + ']').join('') + (zero ? ' = {0}' : '') + ';');
                else if (CS) out.push(ind + T.typeName(el) + '[' + dims.map(() => '').join(',') + '] ' + name + ' = new ' + T.typeName(el) + '[' + dims.join(', ') + '];');
                else if (JAVA) out.push(ind + T.typeName(el) + dims.map(() => '[]').join('') + ' ' + name + ' = new ' + T.typeName(el) + dims.map(d => '[' + d + ']').join('') + ';');
                else if (PS) out.push(ind + (T.typeName(el) || 'cijeli') + ' ' + name + dims.map(d => '[' + d + ']').join('') + (!e.right.unset && /^(int|double)$/.test(el) && !fill ? ' = {0}' : '') + ';');
                else out.push(ind + name + ' = ' + ex(e.right, env).s + (PY ? '' : ';'));
                fillOut();
              }
              break;
            }
          }
          if (e.type === 'UpdateExpression') {
            const a = ex(e.argument, env).s;
            out.push(ind + (PY ? a + (e.operator === '++' ? ' += 1' : ' -= 1') : PS ? a + ' = ' + a + (e.operator === '++' ? ' + 1;' : ' - 1;') : (/^\*/.test(a) ? '(' + a + ')' : a) + e.operator + ';'));
            break;
          }
          if (e.type === 'AssignmentExpression' && e.operator !== '=') {
            const ca = cAsg(e, env); if (ca) { out.push(ind + ex(ca, env).s + (PY ? '' : ';')); break; }
            const op = e.operator.slice(0, -1);
            if (PS) { out.push(ind + ex(e.left, env).s + ' = ' + ex({ type: 'BinaryExpression', operator: op, left: e.left, right: e.right }, env).s + ';'); break; }
            if (PY && op === '%') { out.push(ind + ex(e.left, env).s + ' = ' + modEx([e.left, e.right, 't'], env).s); break; }
          }
          // x = x DIV y / x = x MOD y  ->  složeni oblik gdje jezik ima isto značenje
          if (e.type === 'AssignmentExpression' && e.operator === '=' && !PS) {
            const md = isMod(e.right), dv = !md && isDiv(e.right), q = md || dv;
            if (q && nkey(q[0]) === nkey(e.left)) {
              const ints = /^(int|char)$/.test(typeOf(q[0], env) || 'int') && /^(int|char)$/.test(typeOf(q[1], env) || 'int');
              let cop = null;
              if (PY) cop = q[2] === 'f' ? (md ? '%=' : '//=') : null;
              else if (q[2] === 't') cop = md ? ((C || CPP) && !ints ? null : '%=') : (ints && !JS ? '/=' : null);
              if (cop) { out.push(ind + ex(e.left, env).s + ' ' + cop + ' ' + ex(q[1], env).s + (PY ? '' : ';')); break; }
            }
          }
          if (e.type === 'AssignmentExpression' && e.operator === '=' && isDiv(e.right) && !PS && !JS) { /* fall through to generic */ }
          out.push(ind + ex(e, env).s + (PY ? '' : ';'));
          break;
        }
        case 'IfStatement': {
          let n = st, first = true;
          while (n) {
            const head = first ? (PY ? 'if ' : PS ? 'ako je ' : 'if (') : (PY ? 'elif ' : PS ? 'inače ako je ' : 'else if (');
            const c = cond(n.test, env);
            const h = PY ? head + c : PS ? head + c + ' onda' : head + c + ')';
            const b = block(h, bodyOf(n.consequent), env, ind);
            if (!first && !PY && !ALLMAN) { out[out.length - 1] += ' ' + b[0].trim(); out.push(...b.slice(1)); }
            else out.push(...b);
            first = false;
            const alt = n.alternate;
            if (alt && alt.type === 'IfStatement') { n = alt; continue; }
            if (alt) {
              const e = block(PS ? 'inače' : 'else', bodyOf(alt), env, ind);
              if (!PY && !ALLMAN) { out[out.length - 1] += ' ' + e[0].trim(); out.push(...e.slice(1)); }
              else out.push(...e);
            }
            n = null;
          }
          break;
        }
        case 'WhileStatement': {
          const nd0 = [need.has('rijec'), need.has('more')];
          const b = block(PY ? 'while ' + cond(st.test, env) : PS ? 'dok je ' + cond(st.test, env) + ' činiti' : 'while (' + cond(st.test, env) + ')', bodyOf(st.body), env, ind);
          // JavaScript, C#: dok ima redaka, a prva naredba čita cijeli redak: while ((r = prompt()) != null)
          if ((JS || CS) && isMore(st.test)) {
            const k = b[1] !== undefined && b[1].trim() === '{' ? 2 : 1, r = /^\s*(let |string )?([\p{L}_][\p{L}\p{N}_]*) = (prompt\(\)|Console\.ReadLine\(\));$/u.exec(b[k] || '');
            if (r) {
              if (r[1]) out.push(ind + r[1] + r[2] + ';');
              b[0] = b[0].replace(/while \(.*\)/, () => 'while ((' + r[2] + ' = ' + r[3] + ') != null)'); b.splice(k, 1);
              if (!nd0[1] && !b.some(l => /[iI]maRijeci\(/.test(l))) need.delete('more'); if (!nd0[0] && !b.some(l => /[rR]ijec[i(]/.test(l))) need.delete('rijec');
            }
          }
          // dok ima ulaza, a prva naredba tijela čita: while (cin >> a >> b) / while (scanf("%d", &x) == 1)
          if ((CPP || C) && isMore(st.test)) {
            const k = b[1] !== undefined && b[1].trim() === '{' ? 2 : 1;
            const r = (b[k] || '').match(CPP ? /^\s*cin >> (.+);$/ : /^\s*(scanf\("((?:[^"\\]|\\.)*)",.*\));$/);
            // dok ima znakova: while (cin.get(c)), while (getline(cin, s)), while ((c = getchar()) != EOF)
            const rc = st.test.arguments.length ? (b[k] || '').match(CPP ? /^\s*((?:cin\.get|getline)\(.+\));$/ : /^\s*([A-Za-z_]\w*) = getchar\(\);$/) : null;
            if (rc) {
              b[0] = b[0].replace(/while \((.*)\)/, () => 'while (' + (CPP ? rc[1] : '(' + rc[1] + ' = getchar()) != EOF') + ')');
              b.splice(k, 1);
            } else if (C && r && st.test.arguments.length && /\[\^\\n\]/.test(r[2])) { // dok ima redaka: while (scanf(" %99[^\n]", s) == 1)
              b[0] = b[0].replace(/while \((.*)\)/, () => 'while (' + r[1] + ' == 1)'); b.splice(k, 1); if (/^\s*getchar\(\);$/.test(b[k] || '')) b.splice(k, 1);
            } else if (r && !st.test.arguments.length) {
              b[0] = b[0].replace(/while \((.*)\)/, () => 'while (' + (CPP ? 'cin >> ' + r[1] : r[1] + ' == ' + (r[2].match(/%[^%]/g) || []).length) + ')');
              b.splice(k, 1);
            }
          }
          out.push(...b);
          break;
        }
        case 'DoWhileStatement':
          if (PY) {
            // Python nema do-while: while True: … if not uvjet: break
            const body = [...bodyOf(st.body), { type: 'IfStatement', test: notOf(st.test), consequent: { type: 'BreakStatement' }, alternate: null }];
            out.push(...block('while True', body, env, ind));
          } else if (PS) {
            // pseudokod: činiti { … } dok je uvjet;
            const b = block('činiti', bodyOf(st.body), env, ind);
            b[b.length - 1] += ' dok je ' + cond(st.test, env) + ';';
            out.push(...b);
          } else {
            const b = block('do', bodyOf(st.body), env, ind);
            b[b.length - 1] += ' while (' + cond(st.test, env) + ');';
            out.push(...b);
          }
          break;
        case 'ForStatement': {
          let f = forPattern(st, env);
          // Python: brojač nakon range() ostaje na zadnjoj vrijednosti (C ga poveća još jednom);
          // ako se brojač čita nakon petlje, while čuva značenje izvornog programa
          if (f && PY && (readAfter(st, f.v) || fe.from !== 'py' && loopTouched(st, f))) f = null;
          // decimalni brojač ili korak (x += 0.5): range() ga ne zna, a u pseudokodu bi granica 2 - 1 bila kriva
          if (f && fe.from !== 'py' && !Number.isInteger(f.step) && (PY || PS && f.op !== '<=' && f.op !== '>=')) f = null;
          if (f && fe.from !== 'py' && (PY || PS && f.op !== '<=' && f.op !== '>=') && (typeOf(f.from, env) === 'double' || typeOf({ type: 'Identifier', name: f.v }, env) === 'double')) f = null;
          // decimalna granica (i <= sqrt(n)): Pythonov range prima samo cijele brojeve
          const dLim = f && (PY || PS) && fe.from !== 'py' && typeOf(f.to, env) === 'double';
          // i != n uz korak 1 isto je što i i < n
          if (f && /^!==?$/.test(f.op)) f = Math.abs(f.step) === 1 ? { ...f, op: f.step > 0 ? '<' : '>' } : null;
          if (dLim && PS && f.op !== '<=' && f.op !== '>=') f = null;
          // obrnuto: izvorni Python ostavlja brojač na zadnjoj vrijednosti iz range()
          const pyBack = fe.from === 'py' && !PY && f && !st.fromWhile && readAfter(st, f.v);
          const outLen0 = out.length;
          if (f && (PY || PS)) {
            const k = f.step, from = ex(f.from, env).s;
            if (PY) {
              // range(4 + 1) ostaje zapisano tako (natrag: i <= 4)
              const to = dLim ? (/^[<>]=$/.test(f.op) === (f.op[0] === '<') ? 'int(' + ex(f.to, env).s + ')' + (f.op === '<=' ? ' + 1' : '') : (need.add('math'), 'math.ceil(' + ex(f.to, env).s + ')') + (f.op === '>=' ? ' - 1' : '')) : f.op === '<' || f.op === '>' ? ex(f.to, env).s : plusRaw(f.to, f.op === '<=' ? 1 : -1, env);
              const r = k === 1 && from === '0' ? 'range(' + to + ')' : k === 1 ? 'range(' + from + ', ' + to + ')' : 'range(' + from + ', ' + to + ', ' + k + ')';
              out.push(...block('for ' + f.v + ' in ' + r, bodyOf(st.body), env, ind));
            } else {
              // do 5 - 1 ostaje zapisano tako (natrag: i < 5)
              const to = f.op === '<=' || f.op === '>=' ? ex(f.to, env).s : plusRaw(f.to, f.op === '<' ? -1 : 1, env);
              out.push(...block('za ' + f.v + ' = ' + from + ' do ' + to + (k === 1 ? '' : ' korakom ' + k) + ' činiti', bodyOf(st.body), env, ind));
              if (pyBack) out.push(ind + pyBackLine(f));
            }
            break;
          }
          if (PY || PS) {
            if (st.init) out.push(...stmts(st.init.type === 'VariableDeclaration' ? normalize([st.init]) : seqEx(st.init).map(asSt), env, ind));
            const upd = seqEx(st.update).map(asSt), body = [...bodyOf(upd.length && hasContinue(st.body) ? updBeforeCont(st.body, upd) : st.body), ...upd];
            out.push(...block(PY ? 'while ' + (st.test ? cond(st.test, env) : 'True') : 'dok je ' + (st.test ? cond(st.test, env) : 'istina') + ' činiti', body, env, ind));
            break;
          }
          let init = '';
          // for (int i = 0, j = 6; …): više početnih vrijednosti
          const many = !st.init ? [] : st.init.type === 'VariableDeclaration' ? normalize([st.init]).map(x => x.expression) : seqEx(st.init);
          if (many.length > 1) {
            const fo = many.filter(a => a.left && curFO.has(a.left.name)), a0 = fo[0];
            if (a0) { for (const a of many) if (a !== a0) out.push(ind + (curFO.has((a.left || {}).name) ? (JS ? 'let ' : T.typeName(env.get(a.left.name) || 'int') + ' ') : '') + ex(a, env).s + ';'); init = (JS ? 'let ' : T.typeName(env.get(a0.left.name) || 'int') + ' ') + ex(a0, env).s; }
            else init = many.map(a => ex(a, env).s).join(', ');
          }
          else if (st.init) {
            const a = st.init.type === 'VariableDeclaration' ? { left: st.init.declarations[0].id, right: st.init.declarations[0].init } : st.init;
            const v = a.left && a.left.name;
            const pt = v && (C || CPP) && /^(?:ptr|arr):(int|double|float|bool|char|T)$/.exec(env.get(v) || ''), decl = v && curFO.has(v) ? (JS ? 'let ' : pt ? T.typeName(pt[1]) + ' *' : T.typeName(env.get(v) || 'int') + ' ') : '';
            init = decl + (a.left ? ex(a.left, env).s + ' = ' + ex(a.right, env).s : ex(st.init, env).s);
          }
          const u = canonAssign(st.update, env), ul = u && u.type === 'AssignmentExpression' && /^[-+]=$/.test(u.operator) && bare(u.right).type === 'Literal' && typeof bare(u.right).value === 'number' ? (u.operator === '+=' ? 1 : -1) * bare(u.right).value : null;
          // i += 1 → i++, i += -2 → i -= 2
          const up = !u ? '' : u.type === 'UpdateExpression' ? ex(u.argument, env).s + u.operator
            : ul === 1 || ul === -1 ? ex(u.left, env).s + (ul > 0 ? '++' : '--') : ul !== null && ul < 0 ? ex(u.left, env).s + ' -= ' + -ul : ex(u, env).s;
          // i < n + 1 → i <= n, i <= n - 1 → i < n (oblik iz Pythonove range i pseudokoda)
          let tst = st.test;
          if (tst && tst.type === 'BinaryExpression' && /^(<|<=|>|>=)$/.test(tst.operator) && bare(tst.right).type === 'BinaryExpression') {
            const r = bare(tst.right), one = bare(r.right).type === 'Literal' && bare(r.right).value === 1;
            const MAP = { '<+': '<=', '<=-': '<', '>-': '>=', '>=+': '>' }, nop = one && MAP[tst.operator + r.operator];
            if (nop) tst = { ...tst, operator: nop, right: r.left };
          }
          out.push(...block('for (' + init + '; ' + (tst ? cond(tst, env) : '') + '; ' + up + ')', bodyOf(st.body), env, ind));
          if (pyBack) out.push(ind + pyBackLine(f));
          break;
        }
        case 'ForOfStatement': {
          const v = st.left.type === 'VariableDeclaration' ? st.left.declarations[0].id.name : st.left.name;
          const arr = ex(st.right, env).s, t = typeOf(st.right, env) || 'arr:int';
          if (PY) out.push(...block('for ' + v + ' in ' + arr, bodyOf(st.body), env, ind));
          else if (PS) out.push(...block('za svaki ' + v + ' u ' + arr + ' činiti', bodyOf(st.body), env, ind));
          else if (JS) out.push(...block('for (const ' + v + ' of ' + arr + ')', bodyOf(st.body), env, ind));
          // znakovi teksta: tip varijable je char
          else if (t === 'string' && (CS || JAVA || CPP)) out.push(...block(CS ? 'foreach (char ' + v + ' in ' + arr + ')' : 'for (char ' + v + ' : ' + (JAVA ? wrap(ex(st.right, env), 18) + '.toCharArray()' : /^"/.test(arr) ? 'string(' + arr + ')' : arr) + ')', bodyOf(st.body), env, ind));
          else if (t === 'string' && C) { need.add('string'); out.push(ind + 'for (int ' + v + '_i = 0; ' + v + '_i < (int)strlen(' + arr + '); ' + v + '_i++)', ind + '{', ind + U + 'char ' + v + ' = ' + arr + '[' + v + '_i];', ...stmts(bodyOf(st.body), env, ind + U), ind + '}'); }
          else if (CS) out.push(...block('foreach (' + T.typeName(t.replace('arr:', '')) + ' ' + v + ' in ' + arr + ')', bodyOf(st.body), env, ind));
          else if (JAVA || (CPP && !(st.right.type === 'Identifier' && curLen.has(st.right.name)))) out.push(...block('for (' + T.typeName(t.replace('arr:', '')) + ' ' + v + ' : ' + arr + ')', bodyOf(st.body), env, ind));
          else if (C || CPP) {
            const k = v + '_i', et = t.replace('arr:', ''), len = st.right.type === 'Identifier' && curLen.has(st.right.name) ? curLen.get(st.right.name) : '(int)(sizeof(' + arr + ') / sizeof(' + arr + '[0]))';
            out.push(ind + 'for (int ' + k + ' = 0; ' + k + ' < ' + len + '; ' + k + '++)', ind + '{',
              ...(C && et === 'string' ? (STRN.add(v), need.add('string'), [ind + U + 'char ' + v + '[100];', ind + U + 'strcpy(' + v + ', ' + arr + '[' + k + ']);']) : [ind + U + T.typeName(et) + ' ' + v + ' = ' + arr + '[' + k + '];']), ...stmts(bodyOf(st.body), env, ind + U), ind + '}');
          }
          else out.push(ind + '// petlja po elementima (' + v + ' iz ' + arr + ') nije podržana u ovom jeziku');
          break;
        }
        case 'SwitchStatement': {
          const D = st.discriminant, dt = typeOf(D, env);
          // C, C++: switch ne uspoređuje tekst
          if ((C || CPP) && dt === 'string') { out.push(...stmts(swLow(st), env, ind)); break; }
          const h = ind + 'switch (' + ex(D, env).s + ')'; if (ALLMAN) out.push(h, ind + '{'); else out.push(h + ' {');
          const lab = v => { const b = bare(v); return dt === 'char' && !JS && b.type === 'Literal' && typeof b.value === 'string' && b.value.length === 1 ? "'" + (b.value === "'" ? "\\'" : JSON.stringify(b.value).slice(1, -1).replace(/\\"/g, '"')) + "'" : ex(v, env).s; };
          st.cases.forEach((c, k) => {
            if (c.test) swTests(c).forEach(v => out.push(ind + U + 'case ' + lab(v) + ':')); else out.push(ind + U + 'default:');
            out.push(...stmts(c.consequent, env, ind + U + U));
            if (CS && !swEnds(c.consequent) && (c.consequent.length || k === st.cases.length - 1)) out.push(ind + U + U + 'break;');
          });
          if (st.loc) flush(st.loc.end.line, ind + U + U, out);
          out.push(ind + '}'); break;
        }
        case 'BlockStatement': out.push(...stmts(st.body, env, ind)); break;
        case 'BreakStatement': out.push(ind + 'break' + (PY ? '' : ';')); break;
        case 'ContinueStatement': out.push(ind + 'continue' + (PY ? '' : ';')); break;
        case 'ReturnStatement':
          // prijevremeni kraj glavnog programa: return 1;
          if (st.mret && !(C || CPP)) { out.push(ind + (PY ? 'exit()' : PS ? 'vrati;' : 'return;')); break; }
          if (st.mret && !st.argument) { out.push(ind + 'return 0;'); break; }
          // pseudokod: vrati [tip] izraz;
          // pseudokod: vrati izraz; tip je u zaglavlju funkcije, a izraz drugog tipa dobiva izričitu pretvorbu
          if (PS) out.push(ind + 'vrati' + (st.argument ? ' ' + retConv(st.argument, env) : '') + ';');
          else {
            // cijela funkcija s realnom vrijednošću: izričita pretvorba (kao što C radi sam)
            let a = st.argument;
            if (a && curRet === 'int' && typeOf(a, env) === 'double') a = { type: 'CallExpression', callee: { type: 'Identifier', name: '__ci' }, arguments: [a], start: a.start, end: a.end };
            // C: tekst se vraća kroz statički niz (lokalni niz nestaje nakon povratka)
            if (C && a && curRet === 'string' && bare(a).type === 'Identifier' && bare(a).name === 'zb_r') out.push(ind + 'return zb_r;');
            else if (C && a && curRet === 'string' && !(bare(a).type === 'Literal')) {
              const cc = cConcat({ type: 'AssignmentExpression', operator: '=', left: { type: 'Identifier', name: 'zb_r' }, right: a }, env, 'zb_r');
              out.push(ind + 'static char zb_r[1000];', ind + cc.s + ';', ind + 'return zb_r;');
            } else if (PY && a && bare(a).type === 'CallExpression' && calleeName(bare(a)) === '__tup' && bare(a).arguments.length > 1) out.push(ind + 'return ' + bare(a).arguments.map(x => ex(x, env).s).join(', '));
            // struktura je vrijednost: return p[0] vraća kopiju elementa (lokalna varijabla ionako prestaje postojati)
            else if (a && (REFL || CSS) && STVAL && /^st:/.test(typeOf(a, env) || '') && (bare(a).type === 'MemberExpression' || (bare(a).type === 'Identifier' && (GLOB.has(bare(a).name) || (FDECL[curFnN] && FDECL[curFnN].params.some(q => q.name === bare(a).name)))))) out.push(ind + 'return ' + ex(mkCall('__copy', [a]), env).s + (PY ? '' : ';'));
            else out.push(ind + 'return' + (a ? ' ' + ((JAVA || CS) && FL.has(curFnN) ? fcast(a, ex(a, env).s, env) : ex(a, env).s) : '') + (PY ? '' : ';'));
          }
          break;
        default: out.push(ind + src.slice(st.start, st.end));
      }
    }
    doTrail(); boxEnd();
    return out;
  }

  /* declarations at the top of a scope (C, C++, Java, JS) */
  function decls(S, ind, skip = new Set()) {
    const al = S.names.filter(n => !skip.has(n) && ALIAS.has(n) && /^arr:[a-z]+$/.test(S.env.get(n) || ''));
    // JavaScript: i polje se deklarira (let), ako ga nije deklarirala prva dodjela
    let vars = S.names.filter(n => !skip.has(n) && !S.forOnly.has(n) && (!(S.env.get(n) || '').startsWith('arr:') || (JS && !al.includes(n))) && S.env.get(n) !== 'lambda');
    // C++ referenca se deklarira tamo gdje se veže
    if (CPP) vars = vars.filter(n => !(S.env.get(n) || '').startsWith('ref:'));
    const out = [];
    const ptrs = vars.filter(n => isPR(S.env.get(n))), boxes = BOXT ? vars.filter(n => B.has(n) && !isPR(S.env.get(n))) : [];
    vars = vars.filter(n => !ptrs.includes(n) && !boxes.includes(n));
    const el = n => S.env.get(n).replace(/^(ptr|ref):/, '');
    if (C || CPP || PS) {
      const g = new Map();
      for (const v of ptrs) { const tn = T.typeName(el(v)); if (!g.has(tn)) g.set(tn, []); g.get(tn).push('*' + v); }
      for (const [tn, vs] of g) out.push(ind + tn + ' ' + vs.join(', ') + ';');
    } else if (JAVA || CS) {
      const g = new Map();
      for (const v of ptrs) { const tn = T.typeName(el(v)) + '[]'; if (!g.has(tn)) g.set(tn, []); g.get(tn).push(v); }
      for (const v of boxes) { const tn = T.typeName(S.type(v)) + '[]'; if (!g.has(tn)) g.set(tn, []); g.get(tn).push(v + ' = { ' + boxInit(S.type(v)) + ' }'); }
      for (const [tn, vs] of g) out.push(ind + tn + ' ' + vs.join(', ') + ';');
    } else if (JS && (ptrs.length || boxes.length)) out.push(ind + 'let ' + [...ptrs, ...boxes.map(v => v + ' = [' + boxInit(S.type(v)) + ']')].join(', ') + ';');
    // niz koji je samo drugo ime za postojeći niz
    for (const v of al) {
      const e = S.env.get(v).slice(4);
      if (C || CPP) out.push(ind + T.typeName(e) + ' *' + v + ';');
      else if (JAVA || CS) out.push(ind + T.typeName(e) + '[] ' + v + ';');
      else if (JS) out.push(ind + 'let ' + v + ';');
    }
    return [...out, ...declsPlain(S, ind, vars)];
  }
  // kutije u Pythonu (nema deklaracija): x = [0] na početku
  const pyBoxes = (S, ind) => S.names.filter(n => B.has(n) && !isPR(S.env.get(n))).map(n => ind + n + ' = [' + boxInit(S.type(n)) + ']');
  function declsPlain(S, ind, vars) {
    if (!vars.length) return [];
    if (JS) return [ind + 'let ' + vars.join(', ') + ';'];
    if (PS) {
      const g = new Map();
      for (const v of vars) { const tn = T.typeName(S.type(v)); if (!tn) continue; if (!g.has(tn)) g.set(tn, []); g.get(tn).push(v); }
      return [...g].map(([tn, vs]) => ind + tn + ' ' + vs.join(', ') + ';');
    }
    const groups = new Map();
    for (const v of vars) { const t = S.type(v); if (!groups.has(t)) groups.set(t, []); groups.get(t).push(v); }
    const init = t => (/^st:/.test(t) && (JAVA || CS) ? ' = ' + (CSS ? csNew(t.slice(3)) : 'new ' + t.slice(3) + '()') : t === 'string' ? ' = ""' : t === 'bool' ? ' = false' : t === 'double' ? ' = 0.0' : t === 'char' ? " = ' '" : ' = 0');
    return [...groups].map(([t, vs]) => {
      if (C && t === 'string') {
        vs.forEach(v => { if (!CHA.has(v) && !/^zb_/.test(v)) STRN.add(v); });
        const ov = vs.filter(v => v !== 'zb_r');
        return [...(vs.includes('zb_r') ? [ind + 'static char zb_r[1000];'] : []), ...(ov.length ? [ind + 'char ' + ov.map(v => v + '[' + CSZ(v) + ']').join(', ') + ';'] : [])].join('\n');
      }
      if (CPP && t === 'string' && vs.some(v => CHA.has(v))) {
        const ca = vs.filter(v => CHA.has(v)), ot = vs.filter(v => !CHA.has(v));
        return [ind + 'char ' + ca.map(v => v + '[' + CSZ(v) + '] = ""').join(', ') + ';', ...(ot.length ? [ind + T.typeName(t) + ' ' + ot.map(v => v + init(t)).join(', ') + ';'] : [])].join('\n');
      }
      if (CS) return ind + T.typeName(t) + ' ' + vs.map(v => ADDR.has(v) ? v + init(t) : v).join(', ') + ';'; // ref traži početnu vrijednost
      if (JAVA) return ind + T.typeName(t) + ' ' + vs.join(', ') + ';';
      return ind + T.typeName(t) + ' ' + vs.join(', ') + ';';
    });
  }

  /* ---------- lambde i sortiranje: ispis ---------- */
  let curInd = '', curVars = new Set(M.names), curFO = M.forOnly;
  const BX = { int: 'Integer', double: 'Double', bool: 'Boolean', char: 'Character', string: 'String' };
  const jbox = t => (t ? (isTup(t) ? T.typeName(t) : BX[t] || 'Integer') : 'Integer');
  function lamPT(n, env) { return n.params.map((p, i) => {
    if (n.ptypes && n.ptypes[i]) return n.ptypes[i];
    if (n.sortElem) return n.sortElem;
    if (n.lamName) { let t; walk(ast, c => { if (!t && c.type === 'CallExpression' && c.callee.type === 'Identifier' && c.callee.name === n.lamName && c.arguments[i]) t = typeOf(c.arguments[i], env); }); if (t) return t; }
    return null;
  }); }
  function lamRet(n, lenv) {
    if (n.rtype) return n.rtype;
    const e = asExpr(n);
    if (e) return typeOf(e, lenv) || 'int';
    let rt;
    walk(n.body, x => { if (x !== n.body && isFn(x)) return false; if (x.type === 'ReturnStatement' && x.argument) rt = join(rt, typeOf(x.argument, lenv) || 'int'); });
    return rt || 'void';
  }
  // Python: imena koja tijelo lambde mijenja, a pripadaju glavnom programu
  function pyGlobals(body, params) {
    const own = new Set(params), g = new Set();
    walk(body, x => { if (x.type === 'VariableDeclarator' && x.id.type === 'Identifier') own.add(x.id.name); });
    walk(body, x => { const t = x.type === 'AssignmentExpression' ? x.left : x.type === 'UpdateExpression' ? x.argument : null; if (t && t.type === 'Identifier' && !own.has(t.name) && M.env.has(t.name)) g.add(t.name); });
    return [...g];
  }
  function lamParts(n, env) {
    // Java i C#: parametar lambde ne smije imati ime vanjske varijable
    const clash = p => curVars.has(p.name) && env.get(p.name) !== 'lambda';
    if ((JAVA || CS) && n.params.some(clash)) {
      const map = {};
      n.params.forEach(p => { if (clash(p)) { let k = 1; while (env.has(p.name + k) || usedNames.has(p.name + k)) k++; map[p.name] = p.name + k; usedNames.add(p.name + k); } });
      const n2 = { ...n, params: n.params.map(p => cloneRen(p, map)), body: cloneRen(n.body, map) };
      n = n2;
    }
    const ps = n.params.map(p => p.name), pt = lamPT(n, env), lenv = new Map(env);
    ps.forEach((p, i) => lenv.set(p, pt[i] || 'int'));
    return { n, ps, pt, lenv, rt: lamRet(n, lenv), e: asExpr(n) };
  }
  function lamBody(n, env, ps, lenv, rt, ind) {
    const body = normalize(n.body.body);
    const S = scope(body, lenv, ps);
    S.names = S.names.filter(v => !env.has(v));
    const save = curRet, si = curInd;
    curRet = rt;
    const inner = [...(PY ? [] : decls(S, ind + U, prepInline(body, S, ps))), ...stmts(body, S.env, ind + U)];
    curRet = save; curInd = si;
    return PY && !inner.length ? [ind + U + 'pass'] : inner;
  }
  function lamEx(n0, env) {
    const { n, ps, pt, lenv, rt, e } = lamParts(n0, env);
    const cap = [...idsIn(n.body)].some(v => !ps.includes(v) && env.has(v) && env.get(v) !== 'lambda');
    const cpar = (p, i) => (pt[i] ? T.typeName(pt[i]) : 'auto') + ' ' + p;
    const one = ps.length === 1 ? ps[0] : '(' + ps.join(', ') + ')';
    if (C || PS) throw new Error((C ? 'C' : 'Pseudokod') + ' nema lambdi');
    if (e) {
      const b = ex(e, lenv).s;
      if (JS) return { s: one + ' => ' + b, p: 2 };
      if (JAVA) return { s: one + ' -> ' + b, p: 2 };
      if (CS) return { s: one + ' => ' + b, p: 2 };
      if (PY) return { s: 'lambda ' + ps.join(', ') + ': ' + b, p: 2 };
      return { s: '[' + (cap ? '&' : '') + '](' + ps.map(cpar).join(', ') + ') { ' + (rt === 'void' ? b + ';' : 'return ' + b + ';') + ' }', p: 20 };
    }
    if (PY) throw new Error('Python: lambda s više naredbi ovdje se ne može prevesti');
    const ind = curInd, inner = lamBody(n, env, ps, lenv, rt, ind);
    const head = JS ? '(' + ps.join(', ') + ') =>' : JAVA ? '(' + ps.join(', ') + ') ->' : CS ? '(' + ps.join(', ') + ') =>' : '[' + (cap ? '&' : '') + '](' + ps.map(cpar).join(', ') + ')';
    return { s: head + ' {\n' + inner.join('\n') + '\n' + ind + '}', p: 2 };
  }
  // imenovana lambda: f = (…) => …
  function lamDecl(name, n0, env, ind) {
    const { n, ps, pt, lenv, rt, e } = lamParts(n0, env);
    if (JS) return [ind + 'const ' + name + ' = ' + lamEx(n, env).s + ';'];
    if (CPP) return [ind + 'auto ' + name + ' = ' + lamEx(n, env).s + ';'];
    if (JAVA) {
      need.add('function');
      const k = ps.length;
      const ty = rt === 'void' ? (k === 0 ? 'Runnable' : k === 1 ? 'Consumer<' + jbox(pt[0]) + '>' : k === 2 ? 'BiConsumer<' + jbox(pt[0]) + ', ' + jbox(pt[1]) + '>' : null)
        : (k === 0 ? 'Supplier<' + jbox(rt) + '>' : k === 1 ? 'Function<' + jbox(pt[0]) + ', ' + jbox(rt) + '>' : k === 2 ? 'BiFunction<' + jbox(pt[0]) + ', ' + jbox(pt[1]) + ', ' + jbox(rt) + '>' : null);
      if (!ty) throw new Error('Java: lambda s više od dva parametra ne može se prevesti');
      return [ind + ty + ' ' + name + ' = ' + lamEx(n, env).s + ';'];
    }
    if (CS) {
      const args = ps.map((p, i) => T.typeName(pt[i] || 'int'));
      const ty = rt === 'void' ? (args.length ? 'Action<' + args.join(', ') + '>' : 'Action') : 'Func<' + [...args, T.typeName(rt)].join(', ') + '>';
      return [ind + ty + ' ' + name + ' = ' + lamEx(n0, env).s + ';'];
    }
    if (PY) {
      if (e) return [ind + name + ' = lambda ' + ps.join(', ') + ': ' + ex(e, lenv).s];
      const g = pyGlobals(n.body, ps);
      return [ind + 'def ' + name + '(' + ps.join(', ') + '):', ...(g.length ? [ind + U + (curRet === null ? 'global ' : 'nonlocal ') + g.join(', ')] : []), ...lamBody(n, env, ps, lenv, rt, ind)];
    }
    throw new Error((C ? 'C' : 'Pseudokod') + ' nema lambdi');
  }
  const usedNames = new Set(allIds);
  const freshName = base => { let k = 0, nm = base; while (usedNames.has(nm) || FDECL[nm]) nm = base + (++k); usedNames.add(nm); return nm; };
  function sortLines(s, env, ind) {
    const A = ex(s.arr, env).s, at = typeOf(s.arr, env) || 'arr:int', el = at.startsWith('arr:') ? at.slice(4) : 'int';
    const [x, y] = s.names, X = mkId(x), Y = mkId(y);
    const lenv = new Map(env); lenv.set(x, el); lenv.set(y, el);
    const full = !s.end || isFull(s.arr, s.end);
    const N = s.end && !full ? ex(s.end, env).s : ex({ type: 'MemberExpression', computed: false, object: s.arr, property: mkId('length') }, env).s;
    const keys = s.keys;
    const ident = K => bare(K.k).type === 'Identifier' && bare(K.k).name === x;
    const idAsc = !!keys && keys.length === 1 && ident(keys[0]) && !keys[0].desc;
    const idDesc = !!keys && keys.length === 1 && ident(keys[0]) && keys[0].desc;
    // n-torka kao cjelina: usporedba član po član
    const ekeys = keys && keys.flatMap(K => (ident(K) && isTup(el) ? tupEls(el).map((_, i) => ({ k: { type: 'MemberExpression', computed: true, object: X, property: mkNum(i) }, desc: K.desc })) : [K]));
    const sw = n => cloneRen(n, { [x]: y, [y]: x });
    const kxy = K => (K.desc ? [sw(K.k), K.k] : [K.k, sw(K.k)]);
    const less = ks => { const [a, b] = kxy(ks[0]), l = mkBin('<', a, b); return ks.length === 1 ? l : mkBin('||', l, mkBin('&&', mkBin('==', ks[0].k, sw(ks[0].k)), less(ks.slice(1)))); };
    const three = ks => { const [a, b] = kxy(ks[0]), c = mkCall('__cmp3', [a, b]); return ks.length === 1 ? c : mkCond(mkBin('!=', c, mkNum(0)), c, three(ks.slice(1))); };
    const out = [];
    if (s.cmp && isLam(bare(s.cmp))) bare(s.cmp).sortElem = el;
    const nativeKind = CPP || PS ? 'b' : 'i';
    if (!keys && s.cmp && isLam(bare(s.cmp)) && !asExpr(bare(s.cmp)) && s.kind !== nativeKind) {
      const nm = freshName('usporedba');
      out.push(...lamDecl(nm, bare(s.cmp), env, ind));
      LAMV[nm] = bare(s.cmp); bare(s.cmp).lamName = nm;
      s.cmp = mkId(nm);
    }
    const callC = (p, q) => { const f = bare(s.cmp); if (isLam(f)) { const e = asExpr(f); if (e) return cloneRen(e, { [f.params[0].name]: p, [f.params[1].name]: q }); } return mkCall(f, [mkId(p), mkId(q)]); };
    const LESS = () => (keys ? less(ekeys) : s.kind === 'b' ? callC(x, y) : mkBin('<', callC(x, y), mkNum(0)));
    const THREE = () => (keys ? three(ekeys) : s.kind === 'i' ? callC(x, y) : mkCond(callC(x, y), mkNum(-1), mkCond(callC(y, x), mkNum(1), mkNum(0))));
    const lam = body => lamEx({ type: 'ArrowFunctionExpression', params: [X, Y], body, ptypes: [el, el] }, env).s;
    const cmpArg = kind => (!keys && s.kind === kind && (isLam(bare(s.cmp)) || CPP || JS) ? ex(s.cmp, env).s : lam(kind === 'b' ? LESS() : THREE()));
    if (CPP) {
      need.add('algorithm');
      const rng = A + ', ' + A + ' + ' + N;
      if (idAsc) out.push(ind + 'sort(' + rng + ');');
      else if (idDesc && !isTup(el)) { need.add('functional'); out.push(ind + 'sort(' + rng + ', greater<' + T.typeName(el) + '>());'); }
      else out.push(ind + 'sort(' + rng + ', ' + cmpArg('b') + ');');
    } else if (C) {
      need.add('stdlib');
      const nm = freshName('usporedba'), tn = T.typeName(el);
      const dl = el === 'string' ? [U + 'const char *' + x + ' = (const char *)pa;', U + 'const char *' + y + ' = (const char *)pb;']
        : [U + tn + ' ' + x + ' = *(const ' + tn + ' *)pa;', U + tn + ' ' + y + ' = *(const ' + tn + ' *)pb;'];
      fnLines.push('int ' + nm + '(const void *pa, const void *pb)', '{', ...dl, U + 'return ' + ex(THREE(), lenv).s + ';', '}', '');
      out.push(ind + 'qsort(' + A + ', ' + N + ', sizeof(' + A + '[0]), ' + nm + ');');
    } else if (JAVA) {
      need.add('arrays');
      const prim = /^(int|double|char|bool)$/.test(el);
      if (idAsc && el !== 'bool' && !isTup(el)) out.push(ind + 'Arrays.sort(' + A + (full ? '' : ', 0, ' + N) + ');');
      else if (prim) {
        if (!/^(int|double)$/.test(el)) throw new Error('Java ne može vlastitom usporedbom sortirati polje tipa ' + T.typeName(el));
        const conv = '.mapTo' + (el === 'int' ? 'Int(Integer::intValue)' : 'Double(Double::doubleValue)') + '.toArray()';
        if (full) out.push(ind + A + ' = Arrays.stream(' + A + ').boxed().sorted(' + cmpArg('i') + ')' + conv + ';');
        else out.push(ind + 'System.arraycopy(Arrays.stream(' + A + ', 0, ' + N + ').boxed().sorted(' + cmpArg('i') + ')' + conv + ', 0, ' + A + ', 0, ' + N + ');');
      } else out.push(ind + 'Arrays.sort(' + A + (full ? '' : ', 0, ' + N) + ', ' + cmpArg('i') + ');');
    } else if (CS) {
      if (idAsc) out.push(ind + 'Array.Sort(' + A + (full ? '' : ', 0, ' + N) + ');');
      else if (full) out.push(ind + 'Array.Sort(' + A + ', ' + cmpArg('i') + ');');
      else { need.add('generic'); out.push(ind + 'Array.Sort(' + A + ', 0, ' + N + ', Comparer<' + T.typeName(el) + '>.Create(' + cmpArg('i') + '));'); }
    } else if (PY) {
      let arg = '';
      if (keys) {
        const allSame = keys.every(K => K.desc === keys[0].desc), numK = K => /^(int|double|bool)$/.test(typeOf(K.k, lenv) || '');
        if (idAsc) arg = '';
        else if (allSame || keys.every(K => !K.desc || numK(K))) {
          const rev = allSame && keys[0].desc;
          const ks = keys.map(K => (K.desc && !rev ? '-' + wrap(ex(K.k, lenv), 17) : ex(K.k, lenv).s));
          const parts = [];
          if (!(keys.length === 1 && ident(keys[0]))) parts.push('key=lambda ' + x + ': ' + (ks.length === 1 ? ks[0] : '(' + ks.join(', ') + ')'));
          if (rev) parts.push('reverse=True');
          arg = parts.join(', ');
        } else { need.add('functools'); arg = 'key=cmp_to_key(' + lam(THREE()) + ')'; }
      } else { need.add('functools'); arg = 'key=cmp_to_key(' + (s.kind === 'i' ? ex(s.cmp, env).s : lam(THREE())) + ')'; }
      out.push(ind + (full ? A + '.sort(' + arg + ')' : A + '[:' + N + '] = sorted(' + A + '[:' + N + ']' + (arg ? ', ' + arg : '') + ')'));
    } else if (JS) {
      const c = idAsc && el === 'string' ? '' : cmpArg('i');
      out.push(ind + (full ? A + '.sort(' + c + ');' : A + '.splice(0, ' + N + ', ...' + A + '.slice(0, ' + N + ').sort(' + c + '));'));
    } else if (PS) {
      if (idAsc) out.push(ind + 'sortiraj(' + A + (full ? '' : ', ' + N) + ');');
      else {
        let fnm;
        if (!keys && s.kind === 'b' && bare(s.cmp).type === 'Identifier') fnm = bare(s.cmp).name;
        else {
          fnm = freshName('manje');
          const tn = T.typeName(el);
          fnLines.push('funkcija ' + fnm + '(' + tn + ' ' + x + ', ' + tn + ' ' + y + ')', '{', U + 'vrati ' + ex(LESS(), lenv).s + ';', '}', '');
        }
        out.push(ind + 'sortiraj(' + A + ', ' + N + ', ' + fnm + ');');
      }
    }
    return out;
  }
  // string(n, c), c.repeat(n), c * n
  function repEx(x, n, env) {
    const b = bare(x), k = ex(n, env), lit = b.type === 'Literal' && typeof b.value === 'string' ? b.value : null, ch = lit !== null && lit.length === 1 || typeOf(b, env) === 'char';
    const s = ex(b, env), N = bare(n).type === 'Literal' ? bare(n).value : null;
    const q = lit !== null && lit.length === 1 ? "'" + (lit === "'" ? "\\'" : lit === '"' ? '"' : JSON.stringify(lit).slice(1, -1)) + "'" : s.s;
    if (N === 1 && lit === null && typeOf(b, env) === 'char') { if (PY || JS) return s; if (JAVA) return { s: 'String.valueOf(' + s.s + ')', p: 20 }; if (CS) return { s: wrap(s, 18) + '.ToString()', p: 20 }; }
    if (PY) return { s: wrap(s, 14) + ' * ' + wrap(k, 15), p: 14 };
    if (JS) return { s: wrap(s, 18) + '.repeat(' + k.s + ')', p: 18 };
    if (PS) return { s: 'ponovi(' + (ch ? q : s.s) + ', ' + k.s + ')', p: 20 };
    if (JAVA) return { s: (lit !== null ? JSON.stringify(lit) : ch ? 'String.valueOf(' + s.s + ')' : wrap(s, 18)) + '.repeat(' + k.s + ')', p: 18 };
    if (CS) { if (ch) return { s: 'new string(' + q + ', ' + k.s + ')', p: 18 }; if (lit !== null && Number.isInteger(N) && N >= 0 && N * lit.length <= 200) return { s: JSON.stringify(lit.repeat(N)), p: 20 }; }
    if (lit !== null && Number.isInteger(N) && N >= 0 && N * lit.length <= 90 && (C || !ch)) return { s: JSON.stringify(lit.repeat(N)), p: 20 };
    // varijabla koja je uvijek jedan znak: z = "#" → z[0]
    if (!ch && b.type === 'Identifier') {
      let ok = 0, bad = 0; const v = e => { const q = e && bare(e); if (q && q.type === 'Literal' && typeof q.value === 'string' && q.value.length === 1) ok++; else bad++; };
      walk(ast, z => { if (z.type === 'VariableDeclarator' && z.id.name === b.name && z.init) v(z.init); if (z.type === 'AssignmentExpression' && z.left.type === 'Identifier' && z.left.name === b.name) z.operator === '=' ? v(z.right) : bad++; if (/^Function/.test(z.type) && z.params.some(p => p.name === b.name)) bad++; if (z.type === 'ForOfStatement' && nkey(z.left).includes(b.name)) bad++; }, true);
      if (ok && !bad) { if (CPP) return { s: 'string(' + k.s + ', ' + s.s + '[0])', p: 20 }; if (CS) return { s: 'new string(' + s.s + '[0], ' + k.s + ')', p: 18 }; need.add('string'); need.add('ponovi'); return { s: '_string_ponovi(' + s.s + '[0], ' + k.s + ')', p: 20 }; }
    }
    if (!ch) throw new Error('ponavljanje teksta (' + s.s + ') u ovom se jeziku prevodi samo za jedan znak u navodnicima ili uz zadan broj ponavljanja');
    if (CPP) return { s: 'string(' + k.s + ', ' + q + ')', p: 20 };
    need.add('string'); need.add('ponovi');
    return { s: '_string_ponovi(' + q + ', ' + k.s + ')', p: 20 };
  }
  /* functions */
  const fnLines = [];
  let curRet = null, curFnN = null;
  // C: s = a + "x" + b → strcpy(s, a); strcat(s, "x"); strcat(s, b); brojevi i znakovi sa sprintf
  function cConcat(n, env, fixedV) {
    need.add(C ? 'string' : 'cstring');
    const v = n.left.type === 'Identifier' ? n.left.name : ex(n.left, env).s, flat = x => { const b = bare(x); return b.type === 'BinaryExpression' && b.operator === '+' && typeOf(b, env) === 'string' ? [...flat(b.left), ...flat(b.right)] : [x]; };
    let parts = flat(n.right);
    if (n.operator === '+=') parts = [n.left, ...parts];
    const isV = x => !fixedV && nkey(bare(x)) === nkey(bare(n.left));
    // s = "x" + s: s se ne smije prebrisati prije čitanja → privremeni niz
    const tmp = parts.slice(1).some(isV), d = tmp ? 'zb_t' : v;
    const one = (x, first) => {
      let b = bare(x);
      if (b.type === 'CallExpression' && b.arguments.length === 1 && /^(String|valueOf)$/.test(calleeName(b))) b = bare(b.arguments[0]);
      const t = typeOf(b, env), e = ex(b, env).s;
      const cs = CPP && t === 'string' && b.type !== 'Literal' && !CAN(b) && /^(?:Identifier|MemberExpression|CallExpression)$/.test(b.type) && !(b.type === 'Identifier' && CHA.has(b.name)) ? '.c_str()' : '';
      if (t === 'string') return first ? (isV(b) && !tmp ? null : 'strcpy(' + d + ', ' + e + cs + ')') : 'strcat(' + d + ', ' + e + cs + ')';
      need.add('stdio');
      const f = t === 'double' ? '%g' : t === 'char' ? '%c' : '%d';
      return first ? 'sprintf(' + d + ', "' + f + '", ' + e + ')' : 'sprintf(' + d + ' + strlen(' + d + '), "' + f + '", ' + e + ')';
    };
    const out = parts.map((x, i) => one(x, i === 0)).filter(Boolean);
    if (tmp) return { s: '{ char zb_t[1000]; ' + out.join('; ') + '; strcpy(' + v + ', zb_t); }', p: 20 };
    return { s: out.join('; '), p: 20 };
  }
  function retConv(a, env) {
    const s = ex(a, env).s, t = typeOf(a, env), R = curRet;
    // tip funkcije u pseudokodu se zaključuje iz izraza iza vrati: nepoznat izraz u realnoj funkciji dobiva decimalni(…)
    if (!t && R === 'double') return 'decimalni(' + s + ')';
    if (!R || R === 'void' || !t || t === R || R.includes(':') || t.includes(':')) return s;
    const cn = bare(a).type === 'CallExpression' ? calleeName(bare(a)) : '';
    if (R === 'int' && t === 'double') return /^(trunc|__int)$/.test(cn) ? s : 'cijeli(' + s + ')';
    if (R === 'double' && (t === 'int' || t === 'char')) return a.type === 'Literal' && typeof a.value === 'number' ? s + '.0' : 'decimalni(' + s + ')';
    if (R === 'string') return 'znakovi(' + s + ')';
    if (R === 'bool') return 'logički(' + s + ')';
    if (R === 'char' && t === 'int') return 'znak(' + s + ')';
    if (R === 'int' && (t === 'char' || t === 'bool')) return 'cijeli(' + s + ')';
    return s;
  }
  // koja polja-parametre funkcija mjeri (len, petlja po elementima, min/max, predaja funkciji koja ih mjeri)
  if (C || CPP) for (let changed = true, g = 0; changed && g < 20; g++) {
    changed = false;
    for (const f of funcs) {
      const ps = f.params.map(p => p.name), fp = FP[f.id.name] || [], uses = new Set(), taken = new Set(ps);
      const un = x => (x && x.type === 'SpreadElement' ? x.argument : x);
      walk(f.body, n => {
        if (n.type === 'Identifier') taken.add(n.name);
        if (n.type === 'MemberExpression' && !n.computed && n.property.name === 'length' && n.object.type === 'Identifier') uses.add(n.object.name);
        if (n.type === 'ForOfStatement' && n.right.type === 'Identifier') uses.add(n.right.name);
        if (n.type === 'CallExpression' && /^(min|max)$/.test(calleeName(n)) && n.arguments.length === 1 && un(n.arguments[0]).type === 'Identifier') uses.add(un(n.arguments[0]).name);
        if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && LENP[n.callee.name]) for (const x of LENP[n.callee.name]) { const a = n.arguments[x.i]; if (a && a.type === 'Identifier') uses.add(a.name); }
      });
      const want = ps.map((p, i) => ({ p, i })).filter(({ p, i }) => /^arr:/.test(fp[i] || '') && uses.has(p));
      const nm = p => { let c = want.length === 1 ? 'n' : 'n' + p[0].toUpperCase() + p.slice(1); while (taken.has(c)) c += '_'; return c; };
      const res = want.map(({ p, i }) => ({ p, i, name: nm(p) }));
      if (JSON.stringify(res) !== JSON.stringify(LENP[f.id.name] || [])) { LENP[f.id.name] = res; changed = true; }
    }
  }
  // veličine matrice koju pozivi predaju funkciji (iz njezine deklaracije)
  function matDims(f, i, g = new Set()) {
    const key = f.id.name + ':' + i; if (i < 0 || g.has(key)) return null; g.add(key);
    // veličine zapisane u zaglavlju: m[5][5]
    if (fe.src) { const h = new RegExp('(?<![\\p{L}\\p{N}_])' + (f.src0 || f.id.name) + '\\s*\\([^(){};]*?(?<![\\p{L}\\p{N}_])' + f.params[i].name + '\\s*((?:\\[[^\\[\\]]*\\]\\s*){2,})[^(){};]*\\)\\s*\\{', 'u').exec(fe.src); if (h) { const d = [...h[1].matchAll(/\[([^\[\]]*)\]/g)].map(x => x[1].trim()); if (d.slice(1).every(Boolean)) return d; } }
    let r = null; const sz = e => { e = e && bare(e); if (!e) return null; if (e.type === 'ArrayExpression') { const d = []; (function m(a, k) { if (a.type !== 'ArrayExpression') return; d[k] = Math.max(d[k] || 0, a.elements.length); a.elements.forEach(x => m(x, k + 1)); })(e, 0); return d.length > 1 ? d : null; } if (e.type === 'CallExpression' && /^__arru?$/.test(calleeName(e)) && e.arguments.length > 2) return e.arguments.slice(1).map(a => ex(a, seed).s); return null; };
    const find = (root, nm) => { let d = null; walk(root, n => { if (d) return false; if (n !== root && isFn(n)) return false; if (n.type === 'VariableDeclarator' && n.id.name === nm) d = sz(n.init); if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && n.left.name === nm) d = sz(n.right); }); return d; };
    const all = [], cN = []; const look = (root, fn) => walk(root, n => { if (n !== root && isFn(n)) return false; if (n.type !== 'CallExpression' || n.callee.type !== 'Identifier' || n.callee.name !== f.id.name || !n.arguments[i]) return; const a = bare(n.arguments[i]); if (a.type !== 'Identifier') { r = sz(a); cN.push([n, r]); if (r) all.push(r); return; } const q = fn ? fn.params.findIndex(p => p.name === a.name) : -1; r = q >= 0 ? matDims(fn, q, g) : fn && find(fn.body, a.name) || null; for (const s of r ? [] : mainStmts) r = r || find(s, a.name); cN.push([n, r]); if (r) all.push(r); });
    for (const s of mainStmts) look(s, null); for (const h of funcs) if (h !== f) look(h.body, h);
    if ((C || CPP) && all.some(d => d.slice(1).join() !== all[0].slice(1).join())) throw Object.assign(new Error('funkcija ' + f.id.name + ' prima matrice s različitim brojem stupaca, a u C-u i C++-u je broj stupaca parametra stalan'), { mat: { n: f.id.name, c: cN.map(([n, d]) => [n.start, (d || all[0]).slice(1).join('_')]) } });
    return all[0] || null;
  }
  for (const f of funcs) {
    curLen = new Map((LENP[f.id.name] || []).map(x => [x.p, x.name]));
    if (f.loc) { // komentari iznad funkcije
      const lo = Math.max(-Infinity, ...[...funcs, ...mainStmts].filter(x => x.loc && x.loc.end.line < f.loc.start.line).map(x => x.loc.end.line));
      flush(f.loc.start.line, JAVA || CS ? U : '', fnLines, lo);
    }
    const params = f.params.map(p => p.name); bFn = f.id.name;
    const fseed = new Map(withLocal(seed, f.id.name));
    // Java, C#: lokalna varijabla istog imena kao ref parametar druge funkcije nije referenca
    if (/^(java|cs)$/.test(fe.from)) for (const [k, t] of fseed) if (typeof t === 'string' && /^ref:/.test(t) && !/^(fn|tpl):/.test(k)) fseed.set(k, t.slice(4));
    params.forEach((p, i) => fseed.set(p, FP[f.id.name][i]));
    curPR = new Set(params.filter((p, i) => isPR(FP[f.id.name][i])));
    const body = normalize(f.body.body);
    if (f.loc) body.endLine = f.loc.end.line;
    const fg = fGlob(f);
    const S = scope(body, fseed, [...params, ...fg]);
    curFO = S.forOnly;
    curVars = new Set([...S.names, ...params]);
    const rt = seed.get('fn:' + f.id.name) || 'void';
    curRet = rt; curFnN = bFn = f.id.name;
    // parametar: niz i znakovni niz imaju svoj zapis u svakom jeziku
    const par = p => {
      const t = S.type(p), el = t.startsWith('arr:') ? t.slice(4) : null;
      // matrica kao parametar: int m[][3], int[][] m (Java), int[,] m (C#)
      if (el && el.startsWith('arr:') && !JS && !PY) {
        const b = el.replace(/^(arr:)+/, ''), K = (t.match(/arr:/g) || []).length;
        if (JAVA || CS) return T.typeName(b) + (JAVA ? '[]'.repeat(K) : '[' + ','.repeat(K - 1) + ']') + ' ' + p;
        const D = matDims(f, params.indexOf(p)) || [], ds = '[]' + Array.from({ length: K - 1 }, (_, k) => '[' + (D[k + 1] || 100) + ']').join('');
        if (C && b === 'string') { if (!CHA.has(p)) STRN.add(p); return 'char ' + p + ds + '[100]'; }
        return T.typeName(b) + ' ' + p + ds;
      }
      if (isPR(t)) {
        const e = t.slice(4);
        if (C || PS || (CPP && t.startsWith('ptr:'))) return T.typeName(e) + ' *' + p;
        if (CPP) return T.typeName(e) + ' &' + p;
        if (CS) return 'ref ' + T.typeName(e) + ' ' + p;
        return T.typeName(e) + '[] ' + p;
      }
      if (PS) return T.typeName(el || t) + ' ' + p + (el ? '[]' : '');
      if (C && el === 'string') { if (!CHA.has(p)) STRN.add(p); return 'char ' + p + '[][100]'; }
      if (el) return JAVA || CS ? T.typeName(el) + '[] ' + p : T.typeName(el) + ' ' + p + '[]';
      if (C && t === 'string') { if (!CHA.has(p) && !/^zb_/.test(p)) STRN.add(p); return 'char ' + p + '[]'; }
      if (CPP && t === 'string' && CHA.has(p)) return 'char ' + p + '[]';
      return T.typeName(t) + ' ' + p;
    };
    if (C && rt === 'string') STRN.add(f.id.name);
    const retName = rt === 'void' ? 'void' : C && rt === 'string' ? 'char *' : rt.startsWith('arr:') ? T.typeName(rt.slice(4)) + (JAVA || CS ? '[]' : ' *') : T.typeName(rt);
    if (PY) {
      const bl = block('def ' + f.id.name + '(' + params.join(', ') + ')', body, S.env, ''); bl.splice(1, 0, ...pyBoxes(S, U));
      // globalna varijabla koju funkcija mijenja
      { const gs = new Set(); walk(f.body, x => { const t = x.type === 'AssignmentExpression' ? x.left : x.type === 'UpdateExpression' ? x.argument : null; if (t && t.type === 'Identifier' && fg.includes(t.name)) gs.add(t.name); }); if (gs.size) bl.splice(1, 0, U + 'global ' + [...gs].join(', ')); }
      // lambda koja mijenja varijable glavnog programa
      if (f.hoisted) { const g = pyGlobals(f.body, params); if (g.length) bl.splice(1, 0, U + 'global ' + g.join(', ')); }
      fnLines.push(...bl, '');
    }
    else {
      const sig = JS ? 'function ' + f.id.name + '(' + params.join(', ') + ')'
        : PS ? 'funkcija ' + (FL.has(f.id.name) && /double/.test(rt) ? 'realni ' : '') + f.id.name + '(' + params.map(par).join(', ') + ')'
        : (JAVA ? 'public static ' : CS ? 'static ' : '') + retName + ' ' + f.id.name + '(' + [...params.map(par), ...(LENP[f.id.name] || []).map(x => 'int ' + x.name)].join(', ') + ')';
      const ind = JAVA || CS ? U : '';
      const inner = [...decls(S, ind + U, prepInline(body, S, [...params, ...fg])), ...stmts(body, S.env, ind + U)];
      if (body.endLine) flush(body.endLine, ind + U, inner);
      if (TPL[f.id.name]) fnLines.push(ind + 'template <typename T>');
      if (ALLMAN) fnLines.push(ind + sig, ind + '{', ...inner, ind + '}', '');
      else fnLines.push(ind + sig + ' {', ...inner, ind + '}', '');
    }
  }
  curRet = null; curPR = new Set(); curLen = new Map(); curVars = new Set(M.names); curFO = M.forOnly;

  /* strukture: definicije u zapisu ciljnog jezika */
  function stDefLines() {
    const L = [], base = t => t.replace(/^(arr:)+/, ''), K = t => (t.match(/arr:/g) || []).length;
    const sz = (f, k) => (f.size && f.size[k]) || (f.t === 'string' && C ? 100 : 1);
    const jt = t => (/^st:/.test(t) ? t.slice(3) : T.typeName(t)) + '[]'.repeat(K(t));
    const jDef = f => {
      const b = base(f.t);
      if (K(f.t)) return 'new ' + (/^st:/.test(b) ? b.slice(3) : T.typeName(b)) + Array.from({ length: K(f.t) }, (_, k) => '[' + sz(f, k) + ']').join('');
      if (/^st:/.test(b)) return 'new ' + b.slice(3) + '()';
      return b === 'string' ? '""' : null;
    };
    // kopija (Java, C#) traži i kopije ugniježđenih struktura
    for (let ch = true; ch;) { ch = false; for (const n of STCOPY) for (const f of STRUCTS.get(n).fields) { const b = base(f.t); if (/^st:/.test(b) && !(CSS && (K(f.t) || !stArr(stN(b)))) && !STCOPY.has(b.slice(3))) { STCOPY.add(b.slice(3)); ch = true; } } }
    for (const [name, d] of STRUCTS) {
      const F = d.fields;
      if (C || CPP || PS) {
        const fl = f => {
          const b = base(f.t), k = K(f.t);
          if (C && b === 'string') return 'char ' + (f.ca ? f.n : '_string_' + f.n) + Array.from({ length: k }, (_, i) => '[' + sz(f, i) + ']').join('') + '[' + ((f.size && f.size[k]) || 100) + ']';
          if (CPP && b === 'string' && f.ca) return 'char ' + f.n + Array.from({ length: k }, (_, i) => '[' + sz(f, i) + ']').join('') + '[' + ((f.size && f.size[k]) || 100) + ']';
          return (/^st:/.test(b) ? b.slice(3) : T.typeName(b)) + ' ' + f.n + Array.from({ length: k }, (_, i) => '[' + sz(f, i) + ']').join('');
        };
        if (C) L.push('typedef struct', '{', ...F.map(f => U + fl(f) + ';'), '} ' + name + ';', '');
        else if (CPP) { if (F.some(f => base(f.t) === 'string')) need.add('cppstring'); L.push('struct ' + name, '{', ...F.map(f => U + fl(f) + ';'), '};', ''); }
        else L.push('struktura ' + name, '{', ...F.map(f => U + fl(f) + ';'), '}', '');
      } else if (PY) {
        need.add('dataclass');
        const pt = t => (K(t) ? 'list' : /^st:/.test(t) ? t.slice(3) : { int: 'int', double: 'float', string: 'str', bool: 'bool', char: 'str' }[t] || 'int');
        const pv = t => (/^st:/.test(t) ? t.slice(3) + '()' : { double: '0.0', string: '""', bool: 'False', char: "' '" }[t] || '0');
        const pd = f => {
          const b = base(f.t), k = K(f.t);
          if (k) { need.add('dcfield'); let e = '[' + pv(b) + '] * ' + sz(f, k - 1); if (/^st:/.test(b)) e = '[' + pv(b) + ' for _ in range(' + sz(f, k - 1) + ')]'; for (let i = k - 2; i >= 0; i--) e = '[' + e + ' for _ in range(' + sz(f, i) + ')]'; return 'field(default_factory=lambda: ' + e + ')'; }
          if (/^st:/.test(b)) { need.add('dcfield'); return 'field(default_factory=' + b.slice(3) + ')'; }
          return pv(b);
        };
        L.push('@dataclass', 'class ' + name + ':', ...F.map(f => U + f.n + ': ' + pt(f.t) + ' = ' + pd(f)), '', '');
      } else if (JS) {
        const jd = f => { const b = base(f.t), k = K(f.t); if (k) { let e = 'new Array(' + sz(f, k - 1) + ').fill(' + (/^st:/.test(b) ? '0' : { double: '0.0', string: '""', bool: 'false', char: '" "' }[b] || '0') + ')'; if (/^st:/.test(b)) e = 'Array.from({ length: ' + sz(f, k - 1) + ' }, () => new ' + b.slice(3) + '())'; for (let i = k - 2; i >= 0; i--) e = 'Array.from({ length: ' + sz(f, i) + ' }, () => ' + e + ')'; return e; } return /^st:/.test(b) ? 'new ' + b.slice(3) + '()' : { double: '0.0', string: '""', bool: 'false', char: '" "' }[b] || '0'; };
        L.push('class ' + name + ' {', U + 'constructor(' + F.map(f => f.n + ' = ' + jd(f)).join(', ') + ') {', ...F.map(f => U + U + 'this.' + f.n + ' = ' + f.n + ';'), U + '}', '}', '');
      } else {
        const P = CS ? 'public ' : '', I = U, I2 = U + U, I3 = U + U + U;
        const head = (h) => (CS ? [I + h, I + '{'] : [I + h + ' {']);
        const fl = f => { const v = CSS ? null : jDef(f); return I2 + P + jt(f.t) + ' ' + f.n + (v ? ' = ' + v : '') + ';'; };
        const body = [...head((CSS ? 'struct ' : CS ? 'class ' : 'static class ') + name), ...F.map(fl)];
        const ctor = (ps, lines) => [...(CS ? [I2 + P + name + '(' + ps + ')', I2 + '{'] : [I2 + name + '(' + ps + ') {']), ...lines.map(x => I3 + x), I2 + '}'];
        if (!CSS && (STCTOR.has(name) || STCOPY.has(name))) { body.push(''); body.push(...(CS ? [I2 + P + name + '() { }'] : [I2 + name + '() {', I2 + '}'])); }
        if (STCTOR.has(name)) { body.push(''); body.push(...ctor(F.map(f => jt(f.t) + ' ' + f.n).join(', '), F.map(f => 'this.' + f.n + ' = ' + f.n + ';'))); }
        if (STCOPY.has(name)) {
          body.push('');
          body.push(...ctor(name + ' o', F.map(f => { const b = base(f.t); return f.n + ' = ' + (K(f.t) ? (CS ? '(' + jt(f.t) + ')o.' + f.n + '.Clone()' : 'o.' + f.n + '.clone()') : /^st:/.test(b) && !(CSS && !stArr(stN(b))) ? 'new ' + b.slice(3) + '(o.' + f.n + ')' : 'o.' + f.n) + ';'; })));
        }
        body.push(I + '}', '');
        L.push(...body);
      }
    }
    return L;
  }

  /* globalne varijable: deklaracije izvan funkcija u zapisu ciljnog jezika */
  const GINIT = [];
  function globLines(ind) {
    if (!GLOB.size) return [];
    const G = scope(GSTMTS, seed), bareN = [...GLOB].filter(v => !G.names.includes(v)), gty = v => G.env.get(v) || seed.get(v) || 'int';
    let L = PY ? stmts(GSTMTS, G.env, ind) : [...decls(G, ind, prepInline(GSTMTS, G)), ...stmts(GSTMTS, G.env, ind)];
    if (!PY && bareN.length) {
      const arrs = bareN.filter(v => gty(v).startsWith('arr:')), pl = bareN.filter(v => !gty(v).startsWith('arr:'));
      L.push(...declsPlain({ type: gty, env: new Map(bareN.map(v => [v, gty(v)])) }, ind, pl));
      for (const v of arrs) L.push(ind + (JS ? 'let ' + v + ' = [];' : JAVA || CS ? T.typeName(gty(v).slice(4)) + '[] ' + v + ';' : T.typeName(gty(v).slice(4)) + ' ' + v + '[100];'));
    }
    L = L.flatMap(l => String(l).split('\n'));
    // int *p, a;  p = 0;  a = 5;  →  int *p = 0;  int a = 5;  (i polja s jednim elementom na koja se pokazuje)
    {
      const TW = /^((?:(?:unsigned|long|short|pozitivni|mali|veliki)\s+)*[\p{L}_][\p{L}\p{N}_]*(?:\[\])?)\s+(.+);$/u, A = /^([\p{L}_][\p{L}\p{N}_]*)(\[0\])? = (-?\d[\w.]*|NULL|null|nullptr|None|true|false|True|False|istina|laž|'[^']*'|"[^"]*");?$/u;
      const as = L.map(l => l.trim().match(A)), nm = as.map((m, i) => (m && as.findIndex(q => q && q[1] === m[1]) === i && L.filter(l => new RegExp('^\\s*' + m[1] + '(?:\\[.*\\])* =').test(l)).length === 1 ? m[1] : null)), drop = new Set();
      L.forEach((l, i) => {
        const m = PY || JS ? null : l.trim().match(TW); if (!m || /^(?:return|else|vrati)$/.test(m[1])) return;
        const ps = splitTop(m[2], ',').map(x => x.trim()); let ch = false;
        const q = ps.map(x => { const d = x.match(/^(\*?)([\p{L}_][\p{L}\p{N}_]*)( = \{\s*0\s*\})?$/u); if (!d) return x; const k = nm.indexOf(d[2]); if (k < i || as[k][2] && !d[3] || !as[k][2] && d[3]) return x; ch = true; drop.add(k); return d[1] + d[2] + ' = ' + (as[k][2] ? '{' + as[k][3] + '}' : as[k][3]); });
        if (ch || (JAVA || CS) && ps.length > 1) L[i] = q.map(x => ind + m[1] + ' ' + x + ';').join('\n');
      });
      if (PY) L.forEach((l, i) => { if (nm[i] && as[i][2]) L[i] = ind + nm[i] + ' = [' + as[i][3] + ']'; });
      L = L.filter((l, i) => !drop.has(i)).flatMap(l => l.split('\n'));
    }
    if (C || CPP || PS) {
      // izvan funkcija smiju stajati samo deklaracije: strcpy(s, "…") ide u deklaraciju, ostalo na početak glavnog programa
      const dec = /^[\p{L}_][\p{L}\p{N}_]*(?:\s*<.*>)?(?:\s*\*)?\s+\*?[\p{L}_]/u, kw = /^(?:return|else|vrati|ispis|izlaz|ulaz|ako|dok|za|delete)\b/u;
      const D = [], O = [];
      for (const l of L) { const t = l.trim(); if (dec.test(t) && !kw.test(t)) D.push(l); else O.push(l); }
      for (let i = O.length - 1; i >= 0; i--) {
        const m = O[i].trim().match(/^strcpy\((\w+), ("(?:[^"\\]|\\.)*")\);$/); if (!m) continue;
        const k = D.findIndex(d => new RegExp('^\\s*char\\s+(?:[^;]*,\\s*)?' + m[1] + '\\[\\d+\\]').test(d));
        if (k < 0) continue;
        const parts = splitTop(D[k].trim().replace(/^char\s+/, '').replace(/;$/, ''), ',').map(x => x.trim());
        const rest = parts.filter(x => !new RegExp('^' + m[1] + '\\[').test(x)), me = parts.find(x => new RegExp('^' + m[1] + '\\[').test(x));
        D.splice(k, 1, ...(rest.length ? [ind + 'char ' + rest.join(', ') + ';'] : []), ind + 'char ' + me + ' = ' + m[2] + ';');
        O.splice(i, 1);
      }
      GINIT.push(...O.map(l => l.replace(new RegExp('^' + ind), '')));
      L = D;
    }
    if (JAVA || CS) {
      // polja klase (static); ostale naredbe u statičkom bloku
      const F = [], B = [], dec = /^(?:[\p{L}\p{N}_.]+(?:<[^;=]*>)?(?:\[\])*|[\p{L}\p{N}_.]+\[,*\])\s+[\p{L}\p{N}_$]+(?:\s*=[\s\S]*)?;$/u;
      for (const l of L) { const t = l.trim(); if (dec.test(t) && !/^(?:return|throw|new|else)\b/.test(t)) F.push(ind + 'static ' + t); else B.push(U + l); }
      if (B.length) F.push('', ...(CS ? [ind + 'static Program()', ind + '{', ...B, ind + '}'] : [ind + 'static {', ...B, ind + '}']));
      L = F;
    }
    return L.length ? [...L, ''] : [];
  }

  curFnN = bFn = null; curRet = null;
  // povratak iz glavnog programa (ne iz lambde u njemu)
  mainStmts.forEach(r => walk(r, n => { if (isFn(n)) return false; if (n.type === 'ReturnStatement') n.mret = true; }));
  const GLL = globLines(JAVA || CS ? U : '');
  /* the whole program */
  const out = [];
  if (PY) {
    const body = [...pyBoxes(M, ''), ...stmts(mainStmts, M.env, '')];
    flush(Infinity, '', body);
    if (need.has('sys')) out.push('import sys');
    if (need.has('math')) out.push('import math');
    if (need.has('functools')) out.push('from functools import cmp_to_key');
    if (need.has('random')) out.push('import random');
    const SD = STRUCTS.size ? stDefLines() : [];
    if (need.has('copy')) out.push('import copy');
    if (need.has('dataclass')) out.push('from dataclasses import dataclass' + (need.has('dcfield') ? ', field' : ''));
    if (out.length) out.push('');
    if (SD.length && out.length) out.push('');
    let rest = [...SD, ...GLL, ...fnLines, ...body];
    if (STREAM) {
      // samo pomoćne funkcije koje program koristi
      const used = Object.keys(ULAZ_PY).filter(f => rest.some(l => new RegExp('\\b' + f + '\\(').test(l)));
      const imp = [...(used.some(f => f === 'rijec' || f === 'slovo') ? ['import re'] : []), ...(out.includes('import sys') ? [] : ['import sys'])];
      if (imp.length) { const o = out.filter(l => l); out.length = 0; out.push(...[...imp, ...o].sort((a, b) => a.localeCompare(b)), ''); }
      out.push('_ulaz, _poz = sys.stdin.read(), 0', '');
      // pseudokod: redak() iza ulaz x čita sljedeći redak, pa riječ uzima i kraj svojeg retka
      for (const f of used) out.push('', ...ULAZ_PY[f].map(l => (fe.wsl ? l.replace("(\\S+)')", "(\\S+)[ \\t]*\\n?')") : l)));
      out.push('', '');
      while (out[out.length - 1] === '' && out[out.length - 2] === '' && out[out.length - 3] === '') out.pop();
    } else if (need.has('ulaz')) {
      if (need.has('pyline')) {
        // uz čitanje cijelih redaka riječi se čitaju redak po redak
        need.add('rijec');
        rest = rest.map(l => l.replace(/__ZW_[sd]__/g, 'rijec()'));
      } else {
        const dyn = rest.some(l => l.includes('__ZW_d__'));
        let k = 0;
        rest = rest.map(l => l.replace(/__ZW_[sd]__/g, () => dyn ? '_ulaz.pop(0)' : '_ulaz[' + k++ + ']'));
        if (!out.includes('import sys')) out.unshift('import sys');
        if (out.length === 1) out.push('');
        // učitavanje ide na početak glavnog programa (iza funkcija)
        const bi = rest.length - body.length;
        rest.splice(bi, 0, '_ulaz = sys.stdin.read().split()', '');
      }
    }
    if (need.has('rijec')) out.push(...rjFix(RIJEC.py), '', '');
    out.push(...rest);
  } else if (PS) {
    const d = decls(M, U, prepInline(mainStmts, M)), b = stmts(mainStmts, M.env, U);
    flush(Infinity, U, b);
    out.push(...(STRUCTS.size ? stDefLines() : []), ...GLL, ...fnLines, 'početak;', ...GINIT.map(l => U + l), ...d, ...(d.length ? [''] : []), ...b, 'kraj;');
  } else if (JS) {
    const b = [...decls(M, '', prepInline(mainStmts, M)), ...stmts(mainStmts, M.env, '')];
    flush(Infinity, '', b);
    if (need.has('rijec')) out.push(...rjFix([...RIJEC.js, ...(need.has('more') ? RIJEC_MORE.js : [])]), '');
    out.push(...(STRUCTS.size ? stDefLines() : []), ...GLL, ...fnLines, ...b);
  } else if (CS) {
    const body = [...decls(M, U + U, prepInline(mainStmts, M)), ...stmts(mainStmts, M.env, U + U)];
    flush(Infinity, U + U, body);
    out.push('using System;', ...(need.has('generic') ? ['using System.Collections.Generic;'] : []), ...(need.has('linq') ? ['using System.Linq;'] : []), '', 'class Program', '{', ...GLL, ...(need.has('rijec') ? [...RIJEC.cs, ...(need.has('more') ? ['', ...RIJEC_MORE.cs] : [])].map(l => (l ? U + l : '')).concat(['']) : []), ...fnLines, U + 'static void Main()', U + '{', ...body, U + '}', '}');
  } else if (JAVA) {
    const body = [...decls(M, U + U, prepInline(mainStmts, M)), ...stmts(mainStmts, M.env, U + U)];
    flush(Infinity, U + U, body);
    if (need.has('pair')) out.push('import java.util.AbstractMap.SimpleEntry;', ...(need.has('scanner') || need.has('arrays') ? [] : ['']));
    if (need.has('arrays')) out.push('import java.util.Arrays;', ...(need.has('scanner') ? [] : ['']));
    if (need.has('function')) out.push('import java.util.function.*;', ...(need.has('scanner') ? [] : ['']));
    if (need.has('scanner')) out.push('import java.util.Scanner;', '');
    out.push('public class Main {');
    if (need.has('scanner')) out.push(U + 'static Scanner sc = new Scanner(System.in);', '');
    if (STRUCTS.size) out.push(...stDefLines());
    out.push(...GLL, ...fnLines, U + 'public static void main(String[] args) {', ...body, U + '}', '}');
  } else {
    const body = [...decls(M, U, prepInline(mainStmts, M)), ...stmts(mainStmts, M.env, U)];
    flush(Infinity, U, body);
    if (CPP) {
      out.push('#include <iostream>');
      if (need.has('math')) out.push('#include <cmath>');
      if (need.has('iomanip')) out.push('#include <iomanip>');
      if (need.has('limits')) out.push('#include <limits>');
      if (need.has('tuple')) out.push('#include <tuple>');
      if (need.has('algorithm')) out.push('#include <algorithm>');
      if (need.has('functional')) out.push('#include <functional>');
      if ([...M.env.values()].includes('string') || need.has('cppstring')) out.push('#include <string>');
      if (need.has('cstring')) out.push('#include <cstring>');
      out.push('using namespace std;', '');
    } else {
      out.push('#include <stdio.h>');
      if (need.has('stdlib')) out.push('#include <stdlib.h>');
      if (need.has('math')) out.push('#include <math.h>');
      if (need.has('stdbool')) out.push('#include <stdbool.h>');
      if (need.has('string')) out.push('#include <string.h>');
      out.push('');
      // najmanji / najveći element polja
      for (const k of [...need].filter(x => x.startsWith('cfn:')).sort()) {
        const [, f, t] = k.split(':'), nm = f + 'Polja' + (t === 'double' ? 'D' : ''), op = f === 'min' ? '<' : '>';
        out.push(t + ' ' + nm + '(' + t + ' a[], int n)', '{', U + t + ' m = a[0];', U + 'for (int i = 1; i < n; i++)', U + '{', U + U + 'if (a[i] ' + op + ' m)', U + U + '{', U + U + U + 'm = a[i];', U + U + '}', U + '}', U + 'return m;', '}', '');
      }
    }
    if (STRUCTS.size) { const SD = stDefLines(), at = out.length; out.splice(at, 0, ...SD); if (C && need.has('stdbool') && !out.includes('#include <stdbool.h>')) out.splice(1, 0, '#include <stdbool.h>'); if (CPP && need.has('cppstring') && !out.includes('#include <string>')) out.splice(out.indexOf('using namespace std;'), 0, '#include <string>'); }
    if (C && need.has('ponovi')) out.push('/*zb_ponovi*/', '');
    if (need.has('decimale')) out.push('/*zb_dec*/', '');
    out.push(...GLL, ...fnLines, 'int main()', '{', ...GINIT.map(l => U + l), ...body, U + 'return 0;', '}');
  }
  if (CS && STRUCTS.size) { const k = out.indexOf('class Program'); if (k >= 0) out.splice(k + 2, 0, ...stDefLines()); }
  // više naredbi iz jednog izraza (\u0004): svaka u svom retku, s istim uvlačenjem
  if (STRUCTS.size && (C || CPP || PS)) for (let i = 0; i < out.length; i++) out[i] = out[i].replace(/\(\*(\w+)\)\.(?=\w)/g, '$1->');
  if (RJ !== 'rijec' && (PY || JS)) for (let i = 0; i < out.length; i++) out[i] = out[i].replace(/(?<![\w.])rijec\(\)/g, RJ + '()');
  // float / realni: deklaracije, parametri, povratni tip i članovi struktura imena deklariranih kao float
  if (FL.size) {
    const DT = PS ? 'decimalni' : 'double', FT = PS ? 'realni' : 'float';
    const nm = it => (it.trim().match(/^[*&]?\s*([\p{L}_][\p{L}\p{N}_]*)/u) || [])[1];
    const decl = new RegExp('^(\\s*)((?:(?:public|private|static|const|final)\\s+)*)' + DT + '((?:\\s*\\[,*\\])*)\\s+([^()]*?|[^=()]+=.*?);\\s*$', 'u');
    for (let i = 0; i < out.length; i++) {
      if (/^\s*(#|\/\/)/.test(out[i])) continue;
      const mk = stMask(out[i]), m = mk.match(decl);
      if (m && !/^\s*[\p{L}_][\p{L}\p{N}_]*\s*\(/u.test(m[4])) {
        const its = splitTop(out[i].slice(out[i].length - mk.length + mk.indexOf(m[4], m[1].length + m[2].length + DT.length)).replace(/;\s*$/, ''), ',').map(x => x.trim());
        const f = its.filter(x => FL.has(nm(x))), d = its.filter(x => !FL.has(nm(x)));
        if (!f.length) continue;
        const L = [];
        if (d.length) L.push(m[1] + m[2] + DT + m[3] + ' ' + d.join(', ') + ';');
        // Java, C#: decimalni brojevi u {…} float polja dobivaju f
        const fx = x => (JAVA || CS) && /=\s*\{/.test(x) ? x.replace(/("(?:[^"\\]|\\.)*")|(?<![\w.])(\d+\.\d+(?:[eE][-+]?\d+)?)(?![\w.])/g, (w, q, d) => (q ? w : d + 'f')) : x;
        L.push(m[1] + m[2] + FT + m[3] + ' ' + f.map(x => fx(x.replace(new RegExp('\\bnew ' + DT + '\\b', 'g'), 'new ' + FT))).join(', ') + ';');
        out.splice(i, 1, ...L); i += L.length - 1;
        continue;
      }
      out[i] = out[i].replace(new RegExp('\\b' + DT + '(\\s*(?:\\[,*\\])*\\s*[*&]?\\s*)([\\p{L}_][\\p{L}\\p{N}_]*)', 'gu'), (w, mid, n) => (FL.has(n) && !/^(?:sizeof|BYTES)$/.test(n) ? FT + mid + n : w));
    }
  }
  // Python, JavaScript, Java: struktura Ime je klasa _struct_Ime, da se prijevodom natrag opet dobije struktura
  if ((PY || JS || JAVA) && STRUCTS.size) {
    const re = new RegExp('("(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|`(?:[^`\\\\]|\\\\.)*`|#[^\\n]*|//[^\\n]*)|(?<![\\p{L}\\p{N}_.])(' + [...STRUCTS.keys()].join('|') + ')(?![\\p{L}\\p{N}_])', 'gu');
    for (let i = 0; i < out.length; i++) out[i] = out[i].replace(re, (w, q, nm) => (q ? w : '_struct_' + nm));
  }
  // Python, JavaScript: float x (realni x) je _float_x, da se prijevodom natrag opet dobije float
  if (FLP.size) {
    const re = new RegExp('("(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|`(?:[^`\\\\]|\\\\.)*`|#[^\\n]*|//[^\\n]*)|(?<![\\p{L}\\p{N}_])(' + [...FLP].join('|') + ')(?![\\p{L}\\p{N}_])', 'gu');
    // pomoćni kod (rijec(), ulaz …) ostaje kakav jest
    const HLP = new Set([...Object.values(ULAZ_PY), ...Object.values(RIJEC), ...Object.values(RIJEC_MORE)].flat().filter(x => x.trim()));
    for (let i = 0; i < out.length; i++) if (!HLP.has(out[i]) && !HLP.has(out[i].trim())) out[i] = self.ZTip ? self.ZTip.rename(out[i], PY ? 'py' : 'js', nm => (FLP.has(nm) ? '_float_' + nm : nm)) : out[i].replace(re, (w, q, nm) => (q ? w : '_float_' + nm));
  }
  // C: tekst (string u drugim jezicima) je _string_ime; član strukture (.ime, ->ime) i tekst u navodnicima ostaju
  if (C && STRF.size) {
    const re = new RegExp('("(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|//[^\\n]*)|(\\.|->)(' + [...STRF].join('|') + ')\\b', 'g');
    for (let i = 0; i < out.length; i++) if (!/^#/.test(out[i])) out[i] = out[i].replace(re, (w, q, dot, nm) => (q ? w : dot + '_string_' + nm));
  }
  if (C && STRN.size) {
    // isto ime u drugoj funkciji može biti broj ili polje brojeva: svaka funkcija gleda svoje deklaracije
    const rn = (a, b) => {
      const t = out.slice(a, b).join('\n').replace(/"(?:[^"\\\n]|\\.)*"|\/\/[^\n]*/g, '""');
      const nm = [...STRN].filter(v => !new RegExp('\\b(?:int|long|short|unsigned|float|double|bool|struct\\s+\\w+)\\s+(?:[^;(){}]*,\\s*)?\\*?' + v + '\\b(?!\\s*\\()|\\bchar\\s+' + v + '\\s*[,;=)]|\\bchar\\s*\\*' + v + '\\s*[,)]').test(t) || new RegExp('\\bchar\\s+(?:[^;(){}]*,\\s*)?\\*?' + v + '\\[').test(t));
      if (!nm.length) return;
      const re = new RegExp('("(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|//[^\\n]*)|(\\.|->)?\\b(' + nm.join('|') + ')\\b', 'g');
      for (let i = a; i < b; i++) if (!/^#/.test(out[i])) out[i] = out[i].replace(re, (w, q, dot, nm) => (q || dot ? w : '_string_' + nm));
    };
    let a = 0; for (let i = 0; i < out.length; i++) if (/^\}/.test(out[i])) { rn(a, i + 1); a = i + 1; }
    rn(a, out.length);
  }
  return out.join('\n').replace(/^([ \t]*)(.*\u0004.*)$/gm, (m, ind, x) => ind + x.split('\u0004').join(';\n' + ind)).replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

/* ---------- komentari: skupljaju se iz izvora i umeću uz naredbe prijevoda ---------- */
function collectComments(code, from) {
  const res = [], lines = code.replace(/\r/g, '').split('\n');
  const clean = t => t.replace(/^\s*\*(?!\/)\s?/, '').trimEnd();
  if (from === 'py' || from === 'pseudo') {
    lines.forEach((raw, i) => {
      let k = -1;
      if (from === 'pseudo') k = pComment(raw.replace(/"(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?/g, m => 'x'.repeat(m.length)));
      else { let q = null; for (let j = 0; j < raw.length; j++) { const c = raw[j]; if (q) { if (c === '\\') j++; else if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '#') { k = j; break; } } }
      if (k < 0) return;
      const text = raw.slice(k + (from === 'py' ? 1 : 2)).replace(/^ /, '').trimEnd();
      res.push({ line: i + 1, own: !raw.slice(0, k).trim(), text: [text] });
    });
    return res;
  }
  // C, C++, Java, C#, JavaScript: // i /* */
  let i = 0, line = 1, lineStart = 0;
  while (i < code.length) {
    const c = code[i], n = code[i + 1];
    if (c === '\n') { line++; lineStart = i + 1; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { let j = i + 1; while (j < code.length && code[j] !== c) { if (code[j] === '\\') j++; else if (code[j] === '\n') line++, lineStart = j + 1; j++; } i = j + 1; continue; }
    if (c === '/' && n === '/') {
      let j = code.indexOf('\n', i); if (j < 0) j = code.length;
      res.push({ line, own: !code.slice(lineStart, i).trim(), text: [code.slice(i + 2, j).replace(/^ /, '').trimEnd()] });
      i = j; continue;
    }
    if (c === '/' && n === '*') {
      let j = code.indexOf('*/', i + 2); if (j < 0) j = code.length;
      const body = code.slice(i + 2, j).replace(/^\*/, '').split('\n').map(clean);
      while (body.length > 1 && !body[0].trim()) body.shift();
      while (body.length > 1 && !body[body.length - 1].trim()) body.pop();
      res.push({ line, own: !code.slice(lineStart, i).trim(), text: body.map(t => t.trim() ? t.replace(/^\s+/, m => (body.length > 1 ? m : '')) : '') });
      line += (code.slice(i, j).match(/\n/g) || []).length;
      const nl = code.lastIndexOf('\n', j); if (nl > i) lineStart = nl + 1;
      i = j + 2; continue;
    }
    i++;
  }
  return res;
}
/* čitanje riječ po riječ (do razmaka) u Pythonu, JavaScriptu i C#-u */
// Python: vjerno čitanje kao u C/C++-u; _ulaz je cijeli ulaz, _poz mjesto do kojeg se došlo čitanjem
const ULAZ_PY = {
  rijec: ['def rijec():                     # cin >> x', '    global _poz', "    m = re.compile(r'\\s*(\\S+)').match(_ulaz, _poz)", '    _poz = m.end()', '    return m.group(1)'],
  slovo: ['def slovo():                     # cin >> c (char): preskače razmake', '    global _poz', "    m = re.compile(r'\\s*(\\S)').match(_ulaz, _poz)", '    _poz = m.end()', '    return m.group(1)'],
  znak: ['def znak():                      # cin.get(c), getchar(): i razmak i novi red', '    global _poz', '    if _poz >= len(_ulaz):', "        return ''", '    _poz += 1', '    return _ulaz[_poz - 1]'],
  redak: ['def redak():                     # getline(cin, s)', '    global _poz', "    r = _ulaz[_poz:].partition('\\n')[0]", '    _poz += len(r) + 1', '    return r'],
  preskoci: ['def preskoci(n=1, znak=None):    # cin.ignore(n, znak)', '    global _poz', '    k = _ulaz.find(znak, _poz, _poz + n) if znak else -1', '    _poz = k + 1 if k >= 0 else _poz + n']
};
const RIJEC = {
  py: ['rijeci = []', '', '', 'def rijec():', '    global rijeci', '    while not rijeci:', '        rijeci = input().split()', '    return rijeci.pop(0)'],
  js: ['let rijeci = [];', 'function rijec() {', '    while (!rijeci.length) rijeci = prompt().split(" ").filter(x => x);', '    return rijeci.shift();', '}'],
  cs: ['static string[] rijeci = new string[0];', 'static int rp = 0;', '', 'static string Rijec()', '{', '    while (rp >= rijeci.Length)', '    {', '        rijeci = Console.ReadLine().Split(\' \', StringSplitOptions.RemoveEmptyEntries);', '        rp = 0;', '    }', '    return rijeci[rp++];', '}']
};
// uz rijec(): ima li još riječi na ulazu (petlja while (cin >> x))
const RIJEC_MORE = {
  js: ['function imaRijeci() {', '    while (!rijeci.length) {', '        const r = prompt();', '        if (r == null) return false;', '        rijeci = r.split(" ").filter(x => x);', '    }', '    return true;', '}'],
  cs: ['static bool ImaRijeci()', '{', '    while (rp >= rijeci.Length)', '    {', '        string r = Console.ReadLine();', '        if (r == null) return false;', '        rijeci = r.Split(\' \', StringSplitOptions.RemoveEmptyEntries);', '        rp = 0;', '    }', '    return true;', '}']
};
// prijevod s pomoćnom funkcijom rijec(): ukloni je i pretvori pozive u unos riječi
function unRijec(code, from) {
  // while ((r = prompt()) != null), while ((r = Console.ReadLine()) != null): dok ima redaka, čitanje je prva naredba tijela
  if (from === 'js' || from === 'cs') {
    const c = code.replace(/\bwhile\s*\(\s*\(\s*([\p{L}_][\p{L}\p{N}_]*)\s*=\s*(?:prompt\(\)|Console\s*\.\s*ReadLine\(\))\s*\)\s*!==?\s*null\s*\)(\s*)(\{|[^;{}]*;)/gu, (m, v, w, b) => 'while (__more("c"))' + (b === '{' ? w + '{ ' + v + ' = __in("l");' : ' { ' + v + ' = __in("l");' + w + b + ' }'));
    const r = unRijec1(c, from);
    return r === null ? (c === code ? null : c) : r.replace(from === 'js' ? /(?<![\w.$(])prompt\(\)(?=\s*;)/g : /(?<![\w.(])Console\s*\.\s*ReadLine\(\)(?=\s*;)/g, '__in("l")');
  }
  return unRijec1(code, from);
}
function unRijec1(code, from) {
  // Python: _ulaz = sys.stdin.read().split() i čitanje _ulaz[k] / _ulaz.pop(0)
  if (from === 'py' && /^[ \t]*_ulaz\s*=\s*sys\.stdin\.read\(\)\.split\(\)[ \t]*$/m.test(code)) {
    const w = '_ulaz\\s*(?:\\[\\s*\\d+\\s*\\]|\\.pop\\(\\s*0\\s*\\))';
    let c = code.replace(/^[ \t]*_ulaz\s*=\s*sys\.stdin\.read\(\)\.split\(\)[ \t]*\n?(?:[ \t]*\n)?/m, '');
    { const d = /^def\s+rijec\s*\(\s*\)\s*:[ \t]*\n[ \t]+return\s+_ulaz\.pop\(\s*0\s*\)[ \t]*\n(?:[ \t]*\n)*/m; if (d.test(c)) c = c.replace(d, '').replace(/(?<![\w.])rijec\(\)/g, '_ulaz.pop(0)'); }
    c = c.replace(new RegExp('\\bint\\(\\s*' + w + '\\s*\\)', 'g'), '__in("i")')
      .replace(new RegExp('\\bfloat\\(\\s*' + w + '\\s*\\)', 'g'), '__in("f")')
      .replace(new RegExp('\\b' + w + '\\s*\\[0\\]', 'g'), '__in("k")')
      .replace(new RegExp('\\b' + w, 'g'), '__in("s")')
      .replace(/\b_ulaz\b(?!\s*[\[.=])/g, '__more()');
    if (!/\bsys\./.test(c)) c = c.replace(/^[ \t]*import sys[ \t]*\n(?:[ \t]*\n)?/m, '');
    return c;
  }
  // Python s vjernim čitanjem: _ulaz, _poz = sys.stdin.read(), 0 i rijec(), redak(), znak(), slovo(), preskoci()
  if (from === 'py' && /^[ \t]*_ulaz\s*,\s*_poz\s*=\s*sys\.stdin\.read\(\)\s*,\s*0[ \t]*$/m.test(code)) {
    const H = Object.keys(ULAZ_PY), lines = code.split('\n'), keep = [];
    for (let i = 0; i < lines.length; i++) {
      const d = lines[i].match(/^def\s+(\w+)\s*\(/);
      if (d && H.includes(d[1])) { while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || (!lines[i + 1].trim() && i + 2 < lines.length && /^\s+\S/.test(lines[i + 2])))) i++; while (i + 1 < lines.length && !lines[i + 1].trim() && !(keep.length && keep[keep.length - 1].trim())) i++; continue; }
      if (/^[ \t]*_ulaz\s*,\s*_poz\s*=/.test(lines[i])) continue;
      keep.push(lines[i]);
    }
    let c = keep.join('\n').replace(/\n{3,}/g, '\n\n');
    c = c.replace(/\brijec\(\)\s*\[0\]/g, '__in("k")').replace(/\bint\(\s*rijec\(\)\s*\)/g, '__in("i")').replace(/\bfloat\(\s*rijec\(\)\s*\)/g, '__in("f")').replace(/\brijec\(\)/g, '__in("s")')
      .replace(/\bredak\(\)/g, '__in("l")').replace(/\bznak\(\)/g, '__in("c")').replace(/\bslovo\(\)/g, '__in("k")')
      .replace(/\bpreskoci\(\s*len\(\s*_ulaz\s*\)/g, 'preskoci(-1').replace(/\bpreskoci\(/g, '__ignore(')
      .replace(/\b_poz\s*<\s*len\(\s*_ulaz\s*\)/g, '__more("c")').replace(/\b_ulaz\[\s*_poz\s*:\s*\]\.strip\(\)/g, '__more()');
    if (!/\bre\./.test(c)) c = c.replace(/^[ \t]*import re[ \t]*\n/m, '');
    if (!/\bsys\./.test(c)) c = c.replace(/^[ \t]*import sys[ \t]*\n/m, '');
    return c.replace(/^\s*\n/, '');
  }
  const L = RIJEC[from];
  if (!L) return null;
  // preimenovana pomoćna funkcija (_rijec, _rijeci) kad program ima varijablu rijec ili rijeci
  if (/\b(?:def|function)\s+_rijec\s*\(|\b_rijeci\b/.test(code)) code = code.replace(/(?<![\w.])_rijec\(\)/g, 'rijec()').replace(/\b_rijeci\b/g, 'rijeci');
  const esc0 = x => x.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (RIJEC_MORE[from]) {
    const mr = new RegExp('[ \\t]*' + RIJEC_MORE[from].filter(x => x.trim()).map(esc0).join('\\s*') + '[ \\t]*\\n?(?:[ \\t]*\\n)?');
    if (mr.test(code)) code = code.replace(mr, '').replace(from === 'cs' ? /\bImaRijeci\(\)/g : /\bimaRijeci\(\)/g, '__more()');
  }
  const esc = x => x.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const lines = L.filter(x => x.trim());
  const re = new RegExp(lines.map(esc).join('\\s*'));
  const m = code.match(re);
  if (!m) return null;
  let c = code.slice(0, m.index) + code.slice(m.index + m[0].length).replace(/^[ \t]*\n/, '');
  const w = from === 'cs' ? 'Rijec\\(\\)' : 'rijec\\(\\)';
  const H = { py: ['int', 'float'], js: ['Number', 'parseFloat'], cs: ['int\\.Parse', 'double\\.Parse'] }[from];
  c = c.replace(new RegExp('\\b' + w + '\\s*\\[0\\]', 'g'), '__in("k")').replace(new RegExp('\\b' + H[0] + '\\(\\s*' + w + '\\s*\\)', 'g'), '__in("i")')
    .replace(new RegExp('\\b' + H[1] + '\\(\\s*' + w + '\\s*\\)', 'g'), '__in("f")')
    .replace(new RegExp('\\b' + w, 'g'), '__in("s")');
  return c;
}
// n-torke iz izvođenja C#-a i Jave (__tup, Item1, Key, getKey …) natrag u zajednički zapis: __tup(…) i t[k]
function tupBack(js, from, code) {
  const unwrap = (s, name, keep) => {
    let i;
    while ((i = s.indexOf(name + '(')) >= 0) {
      let d = 0, j = i + name.length;
      for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && !--d) break; }
      const args = splitTop(s.slice(i + name.length + 1, j), ',');
      s = s.slice(0, i) + keep(args) + s.slice(j + 1);
    }
    return s;
  };
  if (from === 'cs') {
    // imena članova: (int min, int max) i (ime: "Ana", dob: 15)
    const names = {};
    for (const m of code.matchAll(/\(([^()]*,[^()]*)\)/g)) splitTop(m[1], ',').forEach((p, k) => {
      const n = p.match(/^\w+(?:\[\])?\s+(\w+)$/) || p.match(/^(\w+)\s*:/);
      if (n && !(n[1] in names) && !/^Item\d+$/.test(n[1])) names[n[1]] = k;
    });
    js = unwrap(js, '__tn', a => a[0]);
    js = js.replace(/\b__tcp\(/g, '('); js = unwrap(js, '__tupn', a => '__tup(' + a.slice(1).join(', ') + ')');
    js = js.replace(/\.Item(\d)\b/g, (m, k) => '[' + (k - 1) + ']').replace(/\bnew\s+Pair\s*\(/g, '__tup(')
      .replace(/\.Key\b/g, '[0]').replace(/\.Value\b/g, '[1]');
    for (const n in names) js = js.replace(new RegExp('(?<!\\bMath)\\.' + n + '\\b(?!\\s*\\()', 'g'), '[' + names[n] + ']');
    // raspakiranje: let __d1 = E; x = __d1[0]; y = __d1[1];  →  [x, y] = E;
    js = js.replace(/(let )?__d(\d+) = ([^;]+); ((?:(?:let )?\w+ = __d\2\[\d+\];\s*)+)/g, (m, l, k, e, rest) => {
      const vs = [...rest.matchAll(/(let )?(\w+) = __d\d+\[(\d+)\]/g)];
      const arr = []; vs.forEach(v => { arr[+v[3]] = v[2]; });
      return (vs[0][1] ? 'let ' : '') + '[' + Array.from(arr, x => x || '').join(', ') + '] = ' + e + '; ';
    });
  } else if (from === 'java') {
    js = js.replace(/\bnew\s+Pair\s*\(/g, '__tup(').replace(/\.getKey\s*\(\s*\)/g, '[0]').replace(/\.getValue\s*\(\s*\)/g, '[1]');
  }
  return js;
}
// najmanji / najveći element cijelog polja u zajednički zapis min(a): *min_element(a, a + n), Arrays.stream(a).min().getAsInt()
function arrMinMax(code, from) {
  if (from === 'java') return code.replace(/\bArrays\s*\.\s*stream\s*\(\s*([\w.]+)\s*\)\s*\.\s*(min|max)\s*\(\s*\)\s*\.\s*getAs(?:Int|Double|Long)\s*\(\s*\)/g, 'Math.$2($1)');
  if (from !== 'cpp') return code;
  const re = /\*\s*(?:std\s*::\s*)?(min|max)_element\s*\(/g; let m, out = '', last = 0;
  while ((m = re.exec(code))) {
    let d = 0, j = m.index + m[0].length - 1;
    for (; j < code.length; j++) { if (code[j] === '(') d++; else if (code[j] === ')' && --d === 0) break; }
    const ps = splitTop(code.slice(m.index + m[0].length, j), ',').map(x => x.trim());
    if (ps.length === 2 && /^\w+$/.test(ps[0]) && new RegExp('^' + ps[0] + '\\s*\\+').test(ps[1])) { out += code.slice(last, m.index) + m[1] + '(' + ps[0] + ')'; last = j + 1; re.lastIndex = j + 1; }
  }
  return out + code.slice(last);
}
// pseudokod: duljina(x) → (x).length
function pdulj(s) {
  const re = /(?<![\w.])duljina\s*\(/g; let m, out = '', last = 0;
  while ((m = re.exec(s))) {
    let d = 0, j = m.index + m[0].length - 1;
    for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')' && --d === 0) break; }
    const inner = s.slice(m.index + m[0].length, j);
    out += s.slice(last, m.index) + (/^\s*[\w.\[\]]+\s*$/.test(inner) ? inner.trim() : '(' + pdulj(inner) + ')') + '.length'; last = j + 1; re.lastIndex = j + 1;
  }
  return out + s.slice(last);
}
// pseudokod: globalne varijable su deklaracije s tipom izvan funkcija, prije početka glavnog programa
function psGlobals(code) {
  const g = [], TY = /^(?:cijeli|decimalni|realni|znak|znakovi|logički|logicki|par\s*<.*?>|ntorka\s*<.*?>|[\p{Lu}][\p{L}\p{N}_]*)\s+(.+)$/u;
  let d = 0;
  for (const raw of stMask(code).split('\n')) {
    const t = raw.replace(/\/\/.*$/, '').trim();
    if (/^(?:početak|pocetak)\b/iu.test(t) && !d) break;
    if (!d && !/^(?:funkcija|potprogram|struktura)\b/iu.test(t)) { const m = t.match(TY); if (m && !/\(/.test(m[1].split('=')[0])) for (const p of splitTop(m[1].replace(/;\s*$/, ''), ',')) { const n = p.trim().match(/^\*?\s*([\p{L}_][\p{L}\p{N}_]*)/u); if (n) g.push(n[1]); } }
    for (const c of t) { if (c === '{') d++; else if (c === '}') d--; }
  }
  return g;
}
function toJs(code, from) {
  code = arrMinMax(code, from);
  if (from === 'pseudo') {
    // deklaracija bez vrijednosti ne postaje postavljanje varijable
    if (!/(?:funkcija|potprogram)[^\n(]*(?<![\p{L}\p{N}_])ponovi\s*\(/u.test(code)) code = code.replace(/(?<![\p{L}\p{N}_.])ponovi(?=\s*\()/gu, '__rep');
    self.__zbTrP = true; let js0; try { js0 = pseudo2js(code); } finally { self.__zbTrP = false; }
    const js = pdulj(js0).replace(/__tcp\(/g, '(').replace(/__defstruct\("[^"]*", \[(?:\]|.*?\}\])\); /g, '').replace(/([\p{L}_][\p{L}\p{N}_]*) = __pcopy\(\1\);/gu, '').replace(/[\p{L}_][\p{L}\p{N}_]*\s*=\s*__dekl\('\w'\);/gu, '')
      .replace(/__arrd\('i',/g, '__arru(0,').replace(/__arrd\('f',/g, '__arru(0.0,');
    return { js, types: pseudoTypes(code), fixed: true, globals: psGlobals(code) };
  }
  if (from === 'cs') {
    self.__zbCsTxt = !/[=!]=\s*null\b|\bis\s+(?:not\s+)?null\b|\?\?/.test(code); let js0; try { js0 = cs2js(code); } finally { self.__zbCsTxt = false; }
    const js = js0.replace(/\b__wl\(/g, '__println(').replace(/\b__w\(/g, '__print(')
      .replace(/\b__pi\(/g, 'parseInt(').replace(/\b__pd\(/g, 'parseFloat(').replace(/\b__rl\(\)/g, 'prompt()')
      .replace(/\b__s\(/g, 'String(').replace(/\b__round\(/g, '__csround(')
      .replace(/\b__fx\(((?:[^()]|\([^()]*\))*?),\s*"[Dd](\d+)"\)/g, (m, e, d) => '__wid(' + e + ', ' + d + ", 'r', '0')")
      .replace(/\b__fx\(((?:[^()]|\([^()]*\))*?),\s*"[Ff](\d*)"\)/g, (m, e, d) => '(' + e + ').toFixed(' + (d || 2) + ')');
    return { js: tupBack(js, 'cs', code), types: declTypes(code, 'int|long|short|byte|double|float|decimal|bool|char|string' + stAlt()) };
  }
  if (from === 'java') return { js: tupBack(java2js(code), 'java').replace(/\bMath\s*\.\s*round\s*\(/g, '__rup('), types: declTypes(code, 'int|long|short|byte|double|float|boolean|char|String' + stAlt()) };
  if (from === 'c' || from === 'cpp') { // ; unutar navodnika nije kraj naredbe
    const T = '\uE03B', v = code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, w => (w[0] === '/' ? w : w.replace(/;/g, T)));
    const r = c2js(v); if (v !== code) { if (typeof r === 'string') return r.split(T).join(';'); r.js = r.js.split(T).join(';'); } return r;
  }
  if (from === 'py') return py2js(code);
  // JavaScript polja: new Array(n).fill(0) (vrijednosti), new Array(n) (bez vrijednosti), Array.from({ length: a }, () => …)
  const P = '((?:[^()]|\\([^()]*\\))+)';
  const js = code
    .replace(new RegExp('Array\\.from\\(\\s*\\{\\s*length\\s*:\\s*' + P + '\\}\\s*,\\s*\\(\\s*\\)\\s*=>\\s*new\\s+Array\\(' + P + '\\)\\.fill\\(' + P + '\\)\\s*\\)', 'g'), (m, a, b, v) => '__arr(' + v + ', ' + a.trim() + ', ' + b + ')')
    .replace(new RegExp('Array\\.from\\(\\s*\\{\\s*length\\s*:\\s*' + P + '\\}\\s*,\\s*\\(\\s*\\)\\s*=>\\s*new\\s+Array\\(' + P + '\\)\\s*\\)', 'g'), (m, a, b) => '__arru(0, ' + a.trim() + ', ' + b + ')')
    .replace(new RegExp('new\\s+Array\\(' + P + '\\)\\.fill\\(' + P + '\\)', 'g'), (m, n, v) => '__arr(' + v + ', ' + n + ')')
    .replace(new RegExp('new\\s+Array\\(' + P + '\\)', 'g'), (m, n) => '__arru(0, ' + n + ')')
    // tri i više dimenzija: Array.from oko već prevedenog polja
    .replace(new RegExp('(?:Array\\.from\\(\\s*\\{\\s*length\\s*:\\s*' + P + '\\}\\s*,\\s*\\(\\s*\\)\\s*=>\\s*)+__arru?\\(' + P + '\\)\\)+', 'g'), m => { for (let q, r = new RegExp('Array\\.from\\(\\s*\\{\\s*length\\s*:\\s*' + P + '\\}\\s*,\\s*\\(\\s*\\)\\s*=>\\s*(__arru?)\\(([^,()]*), (' + P + ')\\)\\s*\\)'); (q = r.exec(m)); ) m = m.slice(0, q.index) + q[2] + '(' + q[3] + ', ' + q[1].trim() + ', ' + q[4] + ')' + m.slice(q.index + q[0].length); return m; });
  return { js: js.replace(/\bMath\s*\.\s*round\s*\(/g, '__rup('), types: {} };
}
// Python i JavaScript: parametri _ref_a su reference (tako ih prijevod piše):
//   def swap(_ref_a, _ref_b): … return _ref_a, _ref_b   i   x, y = swap(x, y)   →   swap(a, b) s referencama i swap(x, y)
function unRef(js, fe) {
  const fns = {};
  const re = /function\s+(\w+)\s*\(([^)]*)\)\s*\{/g;
  let m;
  while ((m = re.exec(js))) {
    const ps = m[2].split(',').map(x => x.trim()).filter(Boolean);
    const ix = ps.map((p, i) => (/^_ref_\w+$/.test(p) ? i : -1)).filter(i => i >= 0);
    if (ix.length) fns[m[1]] = { ix, refs: ix.map(i => ps[i]), n: ps.length, at: m.index + m[0].length - 1, nonvoid: false };
  }
  const names = Object.keys(fns);
  if (!names.length) return js;
  // tijela, od zadnjeg prema prvom
  for (const f of names.sort((a, b) => fns[b].at - fns[a].at)) {
    const F = fns[f];
    let d = 0, j = F.at;
    for (; j < js.length; j++) { if (js[j] === '{') d++; else if (js[j] === '}' && !--d) break; }
    let body = js.slice(F.at, j + 1), bad = false;
    body = body.replace(/\breturn\s+(__tup\(|\[|(?=_ref_\w+\s*;))/g, (mm, open, off) => {
      let k = off + mm.length, args;
      if (open) {
        let dd = 1, e = k;
        for (; e < body.length && dd; e++) { if ('([{'.includes(body[e])) dd++; else if (')]}'.includes(body[e])) dd--; }
        args = splitTop(body.slice(k, e - 1), ',').map(x => x.trim());
        F.cut = F.cut || []; F.cut.push([off, e]);
      } else { const e = body.indexOf(';', k); args = [body.slice(k, e).trim()]; F.cut = F.cut || []; F.cut.push([off, e]); }
      const tail = args.slice(args.length - F.refs.length);
      if (tail.join() !== F.refs.join() || args.length > F.refs.length + 1) bad = true;
      if (args.length === F.refs.length + 1) F.nonvoid = true;
      F.lead = F.lead || []; F.lead.push(args.length > F.refs.length ? args[0] : null);
      return mm;
    });
    if (bad || !F.cut) { delete fns[f]; continue; }
    // zamjena povrataka (od kraja)
    F.cut.map((c, i) => [c, F.lead[i]]).reverse().forEach(([[a, b], v]) => { body = body.slice(0, a) + 'return' + (v ? ' ' + v : '') + body.slice(b + (body[b] === ';' ? 0 : 0)); });
    // posljednji "return;" void funkcije nije potreban
    if (!F.nonvoid) body = body.replace(/\s*\breturn\s*;?\s*\}$/, '\n}');
    js = js.slice(0, F.at) + body + js.slice(j + 1);
  }
  // pozivi: [r, x, y] = f(…) → r = f(…);  [x, y] = f(…) → f(…);  x = f(x) → f(x)
  for (const f of Object.keys(fns)) {
    const F = fns[f], cr = new RegExp('\\]\\s*=\\s*' + f + '\\s*\\(', 'g');
    let mm;
    while ((mm = cr.exec(js))) {
      let d = 0, a = mm.index;
      for (; a >= 0; a--) { if (js[a] === ']') d++; else if (js[a] === '[' && !--d) break; }
      if (a < 0 || /[\w\])]\s*$/.test(js.slice(Math.max(0, a - 40), a))) continue;
      const els = splitTop(js.slice(a + 1, mm.index), ',').map(x => x.trim());
      if (els.length !== F.refs.length + (F.nonvoid ? 1 : 0)) continue;
      const rep = (F.nonvoid && els[0] && els[0] !== '_' ? els[0] + ' = ' : '') + f + '(';
      js = js.slice(0, a) + rep + js.slice(mm.index + mm[0].length);
      cr.lastIndex = a + rep.length;
    }
    // Python s elementima polja: v[i], v[j] = f(…) (bez uglatih zagrada)
    js = js.replace(new RegExp('^([ \\t]*)([^\\n=;\\[]*\\[[^\\n=;]*?)\\s*=\\s*(' + f + '\\s*\\()', 'gm'), (mm, ind, l, call) => {
      const els = splitTop(l, ',').map(x => x.trim());
      if (els.length < 2 || els.length !== F.refs.length + (F.nonvoid ? 1 : 0)) return mm;
      return ind + (F.nonvoid && els[0] && els[0] !== '_' ? els[0] + ' = ' : '') + call;
    });
    if (F.refs.length === 1 && !F.nonvoid) js = js.replace(new RegExp('(^|[;{}\\n]\\s*)[\\w.]+(?:\\[[^\\]]*\\])*\\s*=\\s*(' + f + '\\s*\\()', 'g'), '$1$2');
    fe.fparams = fe.fparams || {};
    fe.fparams[f] = Array.from({ length: F.n }, (_, i) => (F.ix.includes(i) ? 'ref:' : (fe.fparams[f] || [])[i] || null));
  }
  if (Object.keys(fns).length) {
    js = js.replace(/\b_ref_(\w+)\b/g, '$1');
    // let a, b, a; → let a, b; (ime reference može biti i ime varijable u glavnom programu)
    js = js.replace(/\blet\s+([A-Za-z_$][\w$]*(?:\s*,\s*[A-Za-z_$][\w$]*)*)\s*;/g, (mm, l) => 'let ' + [...new Set(l.split(',').map(x => x.trim()))].join(', ') + ';');
  }
  return js;
}
function cStrFns(code) {
  for (let k = 0; k < 200; k++) {
    const m = stMask(code), x = /\bstr(len|cmp)\s*\(/.exec(m); if (!x) break;
    let i = x.index + x[0].length, d = 1; for (; i < m.length && d; i++) { if (m[i] === '(') d++; else if (m[i] === ')') d--; }
    const inner = code.slice(x.index + x[0].length, i - 1), args = splitTop(inner, ',').map(a => a.trim());
    const a0 = inner.trim(), r = x[1] === 'len' ? (/^[A-Za-z_][\w.]*(?:\[[^\[\]]*\])*$/.test(a0) ? a0 : '(' + a0 + ')') + '.length' : '__cmp3(' + args.join(', ') + ')';
    // strcmp(a, b) < 0 → a < b (usporedba tekstova u svakom jeziku)
    const after = code.slice(i).match(/^\s*(==|!=|<=|>=|<|>)\s*0(?![\w.])/);
    if (x[1] === 'cmp' && after && args.length === 2) { code = code.slice(0, x.index) + '(' + args[0] + ' ' + after[1] + ' ' + args[1] + ')' + code.slice(i + after[0].length); continue; }
    code = code.slice(0, x.index) + r + code.slice(i);
  }
  return code;
}
// C: sprintf(s, "%d-%s", n, t); → s = String(n) + "-" + t;   sprintf(s + strlen(s), "%d", n); → s += String(n);
function cSprintf(code) {
  return code.replace(/\bsprintf\s*\(((?:[^;"']|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')*)\)\s*;/g, (w, body, at) => {
    const a = splitTop(body, ',').map(x => x.trim()); if (!/^"(?:[^"\\\n]|\\.)*"$/.test(a[1] || '')) return w;
    const add = a[0].match(/^([\s\S]+?)\s*\+\s*strlen\s*\(\s*([\s\S]+?)\s*\)$/), d = add ? add[1] : a[0], P = [], v = a.slice(2); if (add && add[1] !== add[2]) return w;
    for (const x of a[1].slice(1, -1).match(/%%|%(?:l{0,2}[dig]|lf|f|u|s|c)|(?:[^%\\]|\\.)+|%/g) || []) {
      if (x === '%' || x === '%f' || x === '%lf') return w;
      if (x === '%%') P.push('"%"'); else if (x[0] !== '%') P.push('"' + x + '"');
      else { const y = v.shift(); if (y === undefined) return w; P.push(x === '%s' || x === '%c' ? (/^[\w.[\]]+$|^"[^"]*"$|^'[^']*'$|^\w+\([^()]*\)$/.test(y) ? y : '(' + y + ')') : 'String(' + y + ')'); if (x === '%c') P[P.length - 1] = '\u0007' + P[P.length - 1]; }
    }
    if (v.length || !P.length) return w;
    const c0 = P[0][0] === '\u0007', S = P.map(x => x.replace('\u0007', '')), r = !add && c0 ? d + ' = ""; ' + S.map(x => d + ' += ' + x + ';').join(' ') : add && S.length > 1 && c0 ? S.map(x => d + ' += ' + x + ';').join(' ') : d + (add ? ' += ' : ' = ') + (S.length > 1 && S[0][0] === '"' && S[1][0] === '"' ? S[0].slice(0, -1) + S.slice(1).join(' + ').slice(1) : S.join(' + ')) + ';';
    // više naredbi umjesto jedne: u vitice ako je sprintf tijelo petlje ili uvjeta bez vitica
    return /;./.test(r.replace(/"(?:[^"\\]|\\.)*"/g, '')) && /(?:\)|\belse)\s*$/.test(code.slice(Math.max(0, at - 60), at)) ? '{ ' + r + ' }' : r;
  });
}
// C, C++: int a[5] = {1, 2}; → ostali elementi su nula; int a[100] = {0}; → sve nule; int m[2][2] = {1, 2, 3, 4}; → {{1, 2}, {3, 4}}
function arrInit(v, dims, el, src) {
  v = v.trim(); if (!/^\{[\s\S]*\}$/.test(v) || !dims.every(Boolean) || !/^(?:int|double|bool|string)$/.test(el)) return null;
  const z = el === 'string' ? '""' : el === 'double' ? '0.0' : el === 'bool' ? 'false' : '0';
  const parse = t => { t = t.trim(); return t[0] === '{' ? splitTop(t.slice(1, -1), ',').map(q => q.trim()).filter(Boolean).map(parse) : t; };
  let a = parse(v); const leaves = q => Array.isArray(q) ? q.flatMap(leaves) : [q], L = leaves(a);
  const cv = (d, k) => { let bad = k > 5; const s = d.replace(/[A-Za-z_]\w*/g, w => { const m = !bad && src.match(new RegExp('\\b(?:const(?:expr)?\\s+(?:int|let)|(?:int|let)\\s+const)\\s+' + w + '\\s*=\\s*([\\w \\t+*()-]+?)\\s*;')), v = m ? cv(m[1], k + 1) : NaN; if (!(v >= 0)) bad = true; return v; }); return !bad && /^[\d \t+*()-]+$/.test(s) ? Number(new Function('return ' + s)()) : NaN; };
  const sz = dims.map(d => { try { return cv(d.trim(), 0); } catch { return NaN; } });
  const tot = sz.reduce((x, y) => x * y, 1);
  if (L.every(q => /^(?:0|0?\.0*|0\.0*|false|"")$/.test(q)) && !(L.length >= tot)) return '__arr(' + z + ', ' + dims.join(', ') + ')';
  if (!(tot <= 10000)) return null;
  if (dims.length > 1 && !a.some(Array.isArray)) { for (let k = dims.length - 1; k > 0; k--) { const g = []; for (let i = 0; i < a.length; i += sz[k]) g.push(a.slice(i, i + sz[k])); a = g; } }
  const full = (q, k) => k >= sz.length || Array.isArray(q) && q.length >= sz[k] && q.every(y => full(y, k + 1)), br = q => Array.isArray(q) ? '[' + q.map(br).join(', ') + ']' : q;
  return full(a, 0) ? br(a) : '__init(__arru(' + z + ', ' + sz.join(', ') + '), ' + br(a) + ', true)';
}
function cStrOps(code) {
  // for (…) strcpy(a[i], "x");  →  naredba bez vitica iza zaglavlja petlje, uvjeta ili else
  code = code.replace(/(\b(?:for|while|if)\s*\((?:[^(){}"]|\((?:[^(){}"]|\([^(){}"]*\))*\))*\)|\belse)(\s*)(str(?:cpy|cat)\s*\((?:[^;"]|"(?:[^"\\]|\\.)*")*\)\s*;)/g, '$1$2\u0005$3');
  const re = /\bstr(cpy|cat)\s*\(/g; let m, out = '', last = 0;
  while ((m = re.exec(code))) {
    // samo kao naredba: ispred je početak retka, { ili ;
    if (!/(^|[;{}\u0005]\s*|\n\s*)$/.test(code.slice(Math.max(0, m.index - 40), m.index))) continue;
    let i = m.index + m[0].length, d = 1, q = null, comma = -1;
    for (; i < code.length && d; i++) {
      const c = code[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'") q = c; else if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && d === 1 && comma < 0) comma = i;
    }
    const semi = code.slice(i).match(/^\s*;/);
    if (comma < 0 || !semi) continue;
    const a = code.slice(m.index + m[0].length, comma).trim(), b = code.slice(comma + 1, i - 1).trim();
    out += code.slice(last, m.index) + a + (m[1] === 'cpy' ? ' = ' : ' += ') + b + ';';
    last = i + semi[0].length; re.lastIndex = last;
  }
  return (out + code.slice(last)).replace(/\u0005/g, '');
}
/* ---------- strukture: definicije se izdvajaju (retci ostaju), vrijednost je __new("Ime", polja…), kopija __copy(x) ---------- */
const stMask = c => c.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, m => m[0] + ' '.repeat(Math.max(0, m.length - 2)) + m[m.length - 1])
  .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, m => m.replace(/[^\n]/g, ' '));
const stBlank = t => t.replace(/[^\n]/g, ' ');
const stTop = t => { const r = []; let d = 0, a = 0; for (let k = 0; k < t.length; k++) { const c = t[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) { r.push(t.slice(a, k)); a = k + 1; } } if (t.slice(a).trim()) r.push(t.slice(a)); return r.map(x => x.trim()); };
const stClose = (m, k) => { let d = 0; for (let i = k; i < m.length; i++) { if (m[i] === '{') d++; else if (m[i] === '}' && --d === 0) return i; } return -1; };
const stEdit = (src, eds) => { eds.sort((a, b) => b[0] - a[0]); let last = Infinity; for (const [a, b, t] of eds) { if (b > last) continue; src = src.slice(0, a) + t + src.slice(b); last = a; } return src; };
// zadana vrijednost polja u zapisu izvornog jezika
function stDef(t, lang, size) {
  const py = lang === 'py';
  if (/^st:/.test(t)) return '__new("' + t.slice(3) + '")';
  if (/^arr:/.test(t)) { const el = t.replace(/^(arr:)+/, ''), n = (size && size[0]) || 1; return '__arr(' + stDef(el, lang) + ', ' + n + ')'; }
  if (t === 'string') return '""';
  if (t === 'double') return '0.0';
  if (t === 'bool') return py ? 'False' : 'false';
  if (t === 'char') return "' '";
  return '0';
}
// C, C++: struct Ime { … }; typedef struct { … } Ime;
function stParseC(code) {
  const m = stMask(code), defs = [], eds = [], alias = {};
  for (const x of m.matchAll(/\b(typedef\s+)?struct\s+(\w+)?\s*\{/g)) {
    const ob = x.index + x[0].length - 1, cb = stClose(m, ob); if (cb < 0) continue;
    const semi = m.indexOf(';', cb); if (semi < 0) continue;
    const tail = m.slice(cb + 1, semi).trim();
    if (!/^[\w\s,*]*$/.test(tail)) continue;
    const names = x[2] ? [x[2]] : [];
    let vars = '';
    if (x[1]) for (const a of tail.split(',')) { if (/^\w+$/.test(a.trim())) names.push(a.trim()); } else vars = tail;
    if (!names.length) continue;
    const fields = [];
    for (const st of m.slice(ob + 1, cb).split(';')) {
      const f = st.trim().match(/^(?:const\s+)?(?:struct\s+)?((?:(?:unsigned|signed|long|short)\s+)*(?:std\s*::\s*)?\w+)\s+([\s\S]+)$/); if (!f) continue;
      for (const dcl of f[2].split(',')) {
        const v = dcl.trim().match(/^(\*?)\s*(\w+)\s*((?:\[\s*\w*\s*\])*)$/); if (!v) continue;
        const bw = f[1].replace(/std\s*::\s*/, '').trim().split(/\s+/).pop(), dims = [...v[3].matchAll(/\[\s*(\w*)\s*\]/g)].map(z => +z[1] || /^[a-z_]\w*$/i.test(z[1]) && +((code.match(new RegExp('\\bconst(?:expr)?\\s+(?:int|auto|short|long|unsigned|size_t)\\s+' + z[1] + '\\s*=\\s*(\\d+)\\s*;|#define\\s+' + z[1] + '\\s+(\\d+)')) || []).slice(1).find(Boolean)) || 0);
        fields.push({ n: v[2], bw, dims, ptr: !!v[1] });
      }
    }
    defs.push({ name: names[0], raw: fields });
    for (const n of names.slice(1)) alias[n] = names[0];
    eds.push([x.index, semi + 1, stBlank(code.slice(x.index, semi + 1)) + (vars ? ' ' + names[0] + ' ' + vars + ';' : '')]);
  }
  return { defs, eds, alias };
}
function stFieldTypes(defs, code) {
  const names = new Set(defs.map(d => d.name));
  for (const d of defs) d.fields = d.raw.map(f => {
    const base = names.has(f.bw) ? 'st:' + f.bw : /^(int|long|short|unsigned)$/.test(f.bw) ? 'int' : /^(double|float)$/.test(f.bw) ? 'double' : f.bw === 'bool' ? 'bool' : f.bw === 'string' ? 'string' : f.bw === 'char' ? 'char' : 'int';
    if (base === 'char' && f.dims.length && !(code && charEl(code, f.n, f.dims.length))) return { n: f.n, t: f.dims.length > 1 ? 'arr:'.repeat(f.dims.length - 1) + 'string' : 'string', size: f.dims, ca: true };
    return { n: f.n, t: f.dims.length ? 'arr:'.repeat(f.dims.length) + base : base, size: f.dims.length ? f.dims : null };
  });
}
// { a, {b, c}, .x = 1 } → __new("Ime", a, __new("Pod", b, c), …) prema poljima strukture
function stBrace(init, name, lang) {
  const d = STRUCTS.get(name); if (!d) return init;
  const body = init.trim().replace(/^\{([\s\S]*)\}$/, '$1');
  const vals = new Array(d.fields.length).fill(undefined); let k = 0;
  for (let v of stTop(body)) {
    const des = v.match(/^\.(\w+)\s*=\s*([\s\S]+)$/);
    if (des) { k = d.fields.findIndex(f => f.n === des[1]); v = des[2]; if (k < 0) continue; }
    if (k >= d.fields.length) break;
    vals[k++] = v;
  }
  let last = vals.length - 1; while (last >= 0 && vals[last] === undefined) last--;
  const args = vals.slice(0, last + 1).map((v, i) => {
    const f = d.fields[i];
    if (v === undefined) return stDef(f.t, lang, f.size);
    v = v.trim();
    if (/^st:/.test(f.t) && /^\{/.test(v)) return stBrace(v, f.t.slice(3), lang);
    if (/^arr:/.test(f.t) && /^\{/.test(v)) { const el = f.t.slice(4); return '[' + stTop(v.slice(1, -1)).map(w => (/^st:/.test(el) && /^\{/.test(w) ? stBrace(w, el.slice(3), lang) : w)).join(', ') + ']'; }
    return v;
  });
  return '__new("' + name + '"' + args.map(a => ', ' + a).join('') + ')';
}
function stPreC(code, lang) {
  const P = stParseC(code);
  if (!P.defs.length) return code;
  stFieldTypes(P.defs, code);
  for (const d of P.defs) STRUCTS.set(d.name, { fields: d.fields });
  code = stEdit(code, P.eds);
  let m = stMask(code);
  const N = [...STRUCTS.keys()].join('|'), e2 = [];
  for (const x of m.matchAll(new RegExp('\\bstruct\\s+(?=(?:' + N + ')\\b)', 'g'))) e2.push([x.index, x.index + x[0].length, '']);
  for (const a in P.alias) for (const x of m.matchAll(new RegExp('\\b' + a + '\\b', 'g'))) e2.push([x.index, x.index + a.length, P.alias[a]]);
  code = stEdit(code, e2); m = stMask(code);
  // p->x → (*p).x
  code = code.replace(/(\b\w+(?:\s*\[[^\]\[]*\])*)\s*->\s*(?=\w)/g, '(*$1).'); m = stMask(code);
  // deklaracije: Ime a;  Ime b = {…};  Ime c[3];  Ime d[2] = {{…}, {…}};
  const e3 = [];
  for (const x of m.matchAll(new RegExp('(^|[;{}]\\s*|\\n\\s*)((?:const\\s+|static\\s+)*)(' + N + ')\\s+(?=[*&]?\\s*\\w+\\s*[=,;\\[{])', 'g'))) {
    const b0 = x.index + x[0].length; let d = 0, k = b0;
    for (; k < m.length; k++) { const c = m[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (c === ';' && !d) break; }
    if (m[k] !== ';') continue;
    if (/^\s*\w+\s*\(/.test(m.slice(b0, k))) continue; // funkcija
    const name = x[3], out = [];
    for (const dc of stTop(code.slice(b0, k))) {
      const q = dc.match(/^([*&]?)\s*(\w+)\s*((?:\[[^\]]*\])*)\s*(?:=\s*)?([\s\S]*)$/); if (!q) { out.push(dc); continue; }
      const init = q[4].trim(), dims = [...q[3].matchAll(/\[([^\]]*)\]/g)].map(z => z[1].trim());
      if (q[1]) { out.push(dc); continue; }
      if (!dims.length) out.push(q[2] + ' = ' + (!init ? '__new("' + name + '")' : /^\{/.test(init) ? stBrace(init, name, lang) : init));
      else if (!init) out.push(q[2] + q[3] + ' = __arr(__new("' + name + '"), ' + dims.join(', ') + ')');
      else if (/^\{/.test(init) && dims.length === 1) {
        const els = stTop(init.slice(1, -1)).map(w => (/^\{/.test(w) ? stBrace(w, name, lang) : w));
        while (/^\d+$/.test(dims[0]) && els.length < +dims[0]) els.push('__new("' + name + '")');
        out.push(q[2] + '[' + els.length + '] = [' + els.join(', ') + ']');
      } else out.push(dc);
    }
    e3.push([b0, k, out.join(', ')]);
  }
  if (lang !== 'cpp') { // C: (Ime){…}
    code = stEdit(code, e3); m = stMask(code);
    for (let from = 0; ; ) { const re = new RegExp('((?:[=(,{]|\\breturn)\\s*)\\(\\s*(' + N + ')\\s*\\)\\s*\\{', 'g'); re.lastIndex = from; const x = re.exec(m); if (!x) return code; const o = x.index + x[0].length - 1; let d = 0, c = o; for (; c < m.length; c++) { if (m[c] === '{') d++; else if (m[c] === '}' && !--d) break; } from = o; if (c >= m.length) return code; const v = code.slice(o, c + 1); code = code.slice(0, x.index + x[1].length) + (/^\{\s*0\s*\}$/.test(v) ? '__new("' + x[2] + '")' : stBrace(v, x[2], lang)) + code.slice(c + 1); m = stMask(code); }
  }
  const src = m; code = stEdit(code, e3); m = stMask(code);
  // a[1] = {…};  t = {…};  u.t = {…};  Ime{…}: vrijednost strukture
  const end = o => { let d = 0; for (let k = o; k < m.length; k++) { if (m[k] === '{') d++; else if (m[k] === '}' && !--d) return k; } return -1; };
  const FT = new Map(); for (const d of STRUCTS.values()) for (const f of d.fields) FT.set(f.n, FT.has(f.n) && FT.get(f.n) !== f.t ? '' : f.t);
  for (let from = 0; ; ) {
    const re = /((?:^|[;{}):]|\belse\b)\s*)((?:\(\s*\*\s*\w+\s*\)|\*?\s*[A-Za-z_]\w*)\s*(?:\[[^\[\]]*\]\s*|\.\s*\w+\s*)*)=\s*\{/g; re.lastIndex = from; const x = re.exec(m); if (!x) break; const o = x.index + x[0].length - 1, c = end(o); from = o;
    if (c < 0 || !/^\s*;/.test(m.slice(c + 1))) continue; const L = x[2].replace(/[\s()*]/g, ''), ix = (/(?:\[[^\]]*\])*$/.exec(L)[0].match(/\[/g) || []).length, f = /\.(\w+)(?:\[[^\]]*\])*$/.exec(L); let t = null;
    if (f) { const g = 'arr:'.repeat(ix); t = (FT.get(f[1]) || '').startsWith(g + 'st:') ? FT.get(f[1]).slice(g.length + 3) : null; }
    else { const r = /^\w+/.exec(L)[0], D = [...src.matchAll(new RegExp('(?<![\\w<.])(' + N + ')\\s*[*&]?\\s*(?:\\w+[^;(){}]*,\\s*)?' + r + '\\s*((?:\\[[^\\]]*\\]\\s*)*)(?=[=,;)])', 'g'))]; if (new Set(D.map(d => d[1])).size === 1 && D.every(d => (d[2].match(/\[/g) || []).length === ix)) t = D[0][1]; }
    if (!t || !STRUCTS.has(t)) continue; code = code.slice(0, o) + stBrace(code.slice(o, c + 1), t, lang) + code.slice(c + 1); m = stMask(code);
  }
  for (let from = 0; ; ) { const re = new RegExp('((?:[=(,]|\\breturn)\\s*)(' + N + ')\\s*\\{', 'g'); re.lastIndex = from; const x = re.exec(m); if (!x) return code; const o = x.index + x[0].length - 1, c = end(o); from = o; if (c < 0) return code; code = code.slice(0, x.index + x[1].length) + stBrace(code.slice(o, c + 1), x[2], lang) + code.slice(c + 1); m = stMask(code); }
}
// tip polja iz zapisa Jave, C#-a, Pythona, JavaScripta i pseudokoda
function stTypeW(w, names) {
  w = (w || '').trim();
  if (names.has(w)) return 'st:' + w;
  if (/^(int|long|short|byte|Integer|Long|cijeli)$/.test(w)) return 'int';
  if (/^(double|float|decimal|Double|Float|decimalni|realni)$/.test(w)) return 'double';
  if (/^(boolean|bool|Boolean|logički|logicki)$/.test(w)) return 'bool';
  if (/^(char|Character|znak)$/.test(w)) return 'char';
  if (/^(String|string|str|znakovi)$/.test(w)) return 'string';
  return null;
}
// tip iz početne vrijednosti (Python, JavaScript)
function stTypeV(v, names) {
  v = (v || '').trim();
  let m;
  if (/^(?:"[^"]*"|'[^']*')$/.test(v)) return { t: 'string' };
  if (/^-?\d+$/.test(v)) return { t: 'int' };
  if (/^-?\d*\.\d+$/.test(v)) return { t: 'double' };
  if (/^(True|False|true|false)$/.test(v)) return { t: 'bool' };
  if ((m = v.match(/^(?:new\s+)?(\w+)\s*\(\s*\)$/)) && names.has(m[1])) return { t: 'st:' + m[1] };
  if ((m = v.match(/^field\s*\(\s*default_factory\s*=\s*(\w+)\s*\)$/)) && names.has(m[1])) return { t: 'st:' + m[1] };
  if ((m = v.match(/^field\s*\(\s*default_factory\s*=\s*lambda\s*:\s*([\s\S]+)\)$/))) return stTypeV(m[1], names);
  // [0] * 3, [[0] * 3 for _ in range(2)], [X() for _ in range(3)], new Array(3).fill(0), Array.from({ length: 3 }, () => …)
  if ((m = v.match(/^\[([\s\S]+)\]\s*\*\s*(\d+)$/))) { const e = stTypeV(m[1], names); return e && { t: 'arr:' + e.t, size: [+m[2], ...(e.size || [])] }; }
  if ((m = v.match(/^\[([\s\S]+?)\s+for\s+\w+\s+in\s+range\s*\(\s*(\d+)\s*\)\s*\]$/))) { const e = stTypeV(m[1], names); return e && { t: 'arr:' + e.t, size: [+m[2], ...(e.size || [])] }; }
  if ((m = v.match(/^new\s+Array\s*\(\s*(\d+)\s*\)\s*\.fill\s*\(([\s\S]+)\)$/))) { const e = stTypeV(m[2], names); return e && { t: 'arr:' + e.t, size: [+m[1], ...(e.size || [])] }; }
  if ((m = v.match(/^Array\.from\s*\(\s*\{\s*length\s*:\s*(\d+)\s*\}\s*,\s*\(\s*\)\s*=>\s*([\s\S]+)\)$/))) { const e = stTypeV(m[2], names); return e && { t: 'arr:' + e.t, size: [+m[1], ...(e.size || [])] }; }
  if ((m = v.match(/^new\s+(\w+)\s*((?:\[\s*\d+\s*\])+)$/))) { const b = stTypeW(m[1], names) || 'int', d = [...m[2].matchAll(/\d+/g)].map(x => +x[0]); return { t: 'arr:'.repeat(d.length) + b, size: d }; }
  return null;
}
// poziv strukture u izvornom jeziku: Ime(…) / new Ime(…) → __new("Ime", …); imenovani argumenti po redu polja
function stCalls(code, lang, re) {
  // ugniježđeni pozivi: najprije unutarnji, pa ponovno
  for (let k = 0; k < 20; k++) { const c2 = stCalls1(code, lang, re); if (c2 === code) break; code = c2; }
  return code;
}
function stCalls1(code, lang, re) {
  const m = stMask(code), eds = [];
  for (const x of m.matchAll(re)) {
    const name = x[1], d = STRUCTS.get(name); if (!d) continue;
    const ob = x.index + x[0].length - 1; let dd = 0, cb = ob;
    for (; cb < m.length; cb++) { if (m[cb] === '(') dd++; else if (m[cb] === ')' && --dd === 0) break; }
    const args = stTop(code.slice(ob + 1, cb));
    const vals = new Array(d.fields.length).fill(undefined); let k = 0;
    for (const a of args) { const kw = a.match(/^(\w+)\s*=(?!=)\s*([\s\S]+)$/); if (kw && lang === 'py') { const i = d.fields.findIndex(f => f.n === kw[1]); if (i >= 0) vals[i] = kw[2]; } else vals[k++] = a; }
    let last = vals.length - 1; while (last >= 0 && vals[last] === undefined) last--;
    const vs = vals.slice(0, last + 1).map((v, i) => (v === undefined ? stDef(d.fields[i].t, lang, d.fields[i].size) : v));
    if ((lang === 'java' || lang === 'cs') && args.length === 1 && d.copy && !(d.fields.length === 1 && !/^st:/.test(d.fields[0].t))) { eds.push([x.index, cb + 1, '__copy(' + args[0] + ')']); continue; }
    eds.push([x.index, cb + 1, '__new("' + name + '"' + vs.map(v => ', ' + v).join('') + ')']);
  }
  return stEdit(code, eds);
}
// Java, C#: klasa (ili struct) bez metoda; glavna klasa ostaje
function stPreJ(code, lang) {
  let m = stMask(code);
  const defs = [], eds = [], VS = [];
  const MOD = /\b(?:public|private|protected|static|final|readonly|internal|sealed|partial)\s+/g;
  for (const h of m.matchAll(/(?:\b(?:public|private|protected|static|final|internal|sealed|partial)\s+)*\b(?:class|struct)\s+(\w+)[^{;]*\{/g)) {
    const ob = h.index + h[0].length - 1, cb = stClose(m, ob); if (cb < 0) continue;
    const body = m.slice(ob + 1, cb);
    if (/\b(?:class|struct)\s+\w+[^{;]*\{/.test(body) || /\b[Mm]ain\s*\(/.test(body)) continue;
    const X = h[1], raw = [], ctors = []; let i = 0, methods = 0;
    while (i < body.length) {
      while (i < body.length && /\s/.test(body[i])) i++;
      if (i >= body.length) break;
      let j = i, d = 0;
      for (; j < body.length; j++) { const c = body[j]; if (c === '(') d++; else if (c === ')') d--; else if (!d && (c === ';' || c === '{')) break; }
      if (j >= body.length) break;
      const head = code.slice(ob + 1 + i, ob + 1 + j).replace(MOD, '').trim();
      if (body[j] === ';') {
        const f = head.match(/^([\w.]+(?:\s*\[\s*\])*)\s+(\w+)\s*(?:=\s*([\s\S]+))?$/);
        if (f) raw.push({ n: f[2], w: f[1].replace(/\s+/g, ''), init: f[3] ? f[3].trim() : '' });
        i = j + 1; continue;
      }
      const e = stClose(body, j);
      const hm = head.match(/^(?:([\w.<>\[\], ]+?)\s+)?(\w+)\s*\(([^()]*)\)$/);
      if (hm && !hm[1] && hm[2] === X) ctors.push(hm[3].split(',').map(p => p.trim()).filter(Boolean));
      else methods++;
      i = (e < 0 ? body.length : e) + 1;
    }
    if (methods) throw new Error('struktura ' + X + ' ima metode, a prijevod podržava samo podatke (polja), pa se ovaj program ne može prevesti');
    if (/\bstruct\b/.test(h[0])) VS.push(X);
    defs.push({ name: X, raw, copy: ctors.some(ps => ps.length === 1 && new RegExp('^' + X + '\\s+\\w+$').test(ps[0])) });
    eds.push([h.index, cb + 1, stBlank(code.slice(h.index, cb + 1))]);
  }
  if (!defs.length) return code;
  const names = new Set(defs.map(d => d.name));
  for (const d of defs) {
    const fields = d.raw.map(f => {
      const arr = (f.w.match(/\[\]/g) || []).length, b = stTypeW(f.w.replace(/\[\]/g, ''), names) || 'int';
      const sv = f.init.match(/^new\s+\w+\s*((?:\[\s*\d+\s*\])+)/), size = sv ? [...sv[1].matchAll(/\d+/g)].map(x => +x[0]) : null;
      return { n: f.n, t: 'arr:'.repeat(arr) + b, size };
    });
    STRUCTS.set(d.name, { fields, copy: d.copy });
  }
  code = stEdit(code, eds);
  const N = [...names].join('|');
  // C# struct: X a; je odmah vrijednost (X a = new X();)
  if (lang === 'cs' && VS.length) {
    const e3 = [];
    for (const x of stMask(code).matchAll(new RegExp('((?:^|[;{}])\\s*(?:static\\s+)?(?:' + VS.join('|') + ')\\s+)(\\w+(?:\\s*,\\s*\\w+)*)\\s*(?=;)', 'g')))
      e3.push([x.index + x[1].length, x.index + x[0].length, x[2].split(',').map(n => n.trim() + ' = new ' + x[1].trim().split(/\s+/).pop().replace(/^[;{}]/, '') + '()').join(', ')]);
    code = stEdit(code, e3);
  }
  // C# struct nema početne vrijednosti polja: veličine su u new X { f = new int[3] }
  if (lang === 'cs') for (const x of stMask(code).matchAll(/\b(\w+)\s*=\s*new\s+\w+\s*((?:\[\s*\d+\s*\])+)\s*(?=[,}])/g))
    for (const d of STRUCTS.values()) for (const f of d.fields) if (f.n === x[1] && /^arr:/.test(f.t) && !f.size) f.size = [...x[2].matchAll(/\d+/g)].map(y => +y[0]);
  // C#: new X { a = 1, b = 2 } (ugniježđeni: najprije unutarnji)
  for (let pass = 0; pass < 20; pass++) {
  m = stMask(code); const e2 = [];
  for (const x of m.matchAll(new RegExp('\\bnew\\s+(' + N + ')\\s*(?:\\(\\s*\\))?\\s*\\{', 'g'))) {
    const ob = x.index + x[0].length - 1, cb = stClose(m, ob); if (cb < 0) continue;
    const d = STRUCTS.get(x[1]), vals = new Array(d.fields.length).fill(undefined);
    stTop(code.slice(ob + 1, cb)).forEach((a, k) => { const kw = a.match(/^(\w+)\s*=\s*([\s\S]+)$/); if (kw) { const i = d.fields.findIndex(f => f.n === kw[1]); if (i >= 0) vals[i] = kw[2]; } else vals[k] = a; });
    // vrijednosti koje su ionako početne ("" , new int[3], ugniježđena prazna struktura) ne ispisuju se
    const isDef = (v, f) => v === undefined || (f.t === 'string' && v.trim() === '""') || (/^arr:/.test(f.t) && /^new\s+\w+\s*(?:\[\s*\d+\s*\])+$/.test(v.trim())) || (/^st:/.test(f.t) && v.trim() === '__new("' + f.t.slice(3) + '")');
    if (lang === 'cs' && vals.some(v => v !== undefined)) while (vals.length && isDef(vals[vals.length - 1], d.fields[vals.length - 1])) vals.pop();
    let last = vals.length - 1; while (last >= 0 && vals[last] === undefined) last--;
    e2.push([x.index, cb + 1, '__new("' + x[1] + '"' + vals.slice(0, last + 1).map((v, i) => ', ' + (v === undefined ? stDef(d.fields[i].t, lang, d.fields[i].size) : v)).join('') + ')']);
  }
  if (!e2.length) break;
  code = stEdit(code, e2);
  }
  // polje objekata i punjenje novim objektima
  code = code.replace(new RegExp('^[ \\t]*for\\s*\\(\\s*int\\s+(\\w+)\\s*=\\s*0\\s*;\\s*\\1\\s*<\\s*(\\w+)\\s*\\.\\s*[Ll]ength\\s*;\\s*\\1\\s*\\+\\+\\s*\\)\\s*\\{?\\s*\\2\\s*\\[\\s*\\1\\s*\\]\\s*=\\s*(?:new\\s+(?:' + N + ')\\s*\\(\\s*\\)|__new\\("(?:' + N + ')"\\))\\s*;\\s*\\}?[ \\t]*$', 'gm'), '');
  code = code.replace(new RegExp('^[ \\t]*Arrays\\s*\\.\\s*setAll\\s*\\(\\s*\\w+\\s*,\\s*\\w+\\s*->\\s*new\\s+(?:' + N + ')\\s*\\(\\s*\\)\\s*\\)\\s*;[ \\t]*$', 'gm'), '');
  code = code.replace(new RegExp('\\bnew\\s+(' + N + ')\\s*\\[([^\\]]+)\\]', 'g'), (w, X, n) => '__arr(__new("' + X + '"), ' + n.trim() + ')');
  return stCalls(code, lang, new RegExp('\\bnew\\s+(' + N + ')\\s*\\(', 'g'));
}
// Python: @dataclass class X: polja s tipovima, ili class X: def __init__(self, a=…, …)
function stPrePy(code) {
  const lines = code.split('\n'), defs = [];
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^class\s+(\w+)\s*(?:\(\s*(?:object)?\s*\))?\s*:\s*(?:#.*)?$/); if (!h) continue;
    let a = i; if (i > 0 && /^@(?:dataclasses\.)?dataclass\b/.test(lines[i - 1])) a = i - 1;
    let j = i + 1; while (j < lines.length && (!lines[j].trim() || /^\s+/.test(lines[j]))) j++;
    while (j - 1 > i && !lines[j - 1].trim()) j--;
    const body = lines.slice(i + 1, j), raw = []; let ip = null, methods = 0;
    for (const l of body) {
      const t = l.trim(); if (!t || t.startsWith('#')) continue;
      let q;
      if ((q = t.match(/^def\s+(\w+)\s*\(\s*self\s*(?:,([\s\S]*))?\)\s*:/))) { if (q[1] === '__init__') { ip = []; for (const p of stTop(q[2] || '')) { const z = p.match(/^(\w+)\s*(?::\s*([\w\[\]]+))?\s*(?:=\s*([\s\S]+))?$/); if (z) ip.push({ n: z[1], w: z[2], v: z[3] }); } } else if (!/^__(repr|str|eq)__$/.test(q[1])) methods++; continue; }
      if (ip === null && (q = t.match(/^(\w+)\s*:\s*([\w\[\]., ]+?)\s*(?:=\s*([\s\S]+))?$/))) raw.push({ n: q[1], w: q[2], v: q[3] });
    }
    if (methods) throw new Error('klasa ' + h[1] + ' ima metode, a prijevod podržava samo podatke (polja), pa se ovaj program ne može prevesti');
    defs.push({ name: h[1], raw: ip || raw });
    for (let k = a; k < j; k++) lines[k] = '';
    i = j - 1;
  }
  if (!defs.length) return code;
  const names = new Set(defs.map(d => d.name));
  for (const d of defs) STRUCTS.set(d.name, { fields: d.raw.map(f => {
    const tv = stTypeV(f.v, names), tw = f.w && stTypeW(f.w.replace(/^List\[(\w+)\]$/, '$1'), names);
    return { n: f.n, t: tv ? tv.t : tw || 'int', size: tv ? tv.size || null : null };
  }) });
  code = lines.join('\n');
  code = code.replace(/^[ \t]*(?:from\s+dataclasses\s+import\s+[^\n]*|import\s+copy|from\s+copy\s+import\s+[^\n]*)[ \t]*$/gm, '');
  code = code.replace(/\bcopy\s*\.\s*(?:deep)?copy\s*\(|\bdeepcopy\s*\(/g, '__copy(');
  const N = [...names].join('|');
  code = code.replace(new RegExp('\\[\\s*(' + N + ')\\s*\\(\\s*\\)\\s+for\\s+\\w+\\s+in\\s+range\\s*\\(\\s*([^()]+?)\\s*\\)\\s*\\]', 'g'), (w, X, n) => '__arr(__new("' + X + '"), ' + n + ')');
  return stCalls(code, 'py', new RegExp('(?<![\\w.])(' + N + ')\\s*\\(', 'g'));
}
// JavaScript: class X { constructor(a = …, …) { this.a = a; … } }
function stPreJs(code) {
  let m = stMask(code);
  const defs = [], eds = [];
  for (const h of m.matchAll(/\bclass\s+(\w+)\s*\{/g)) {
    const ob = h.index + h[0].length - 1, cb = stClose(m, ob); if (cb < 0) continue;
    const body = code.slice(ob + 1, cb), mb = m.slice(ob + 1, cb);
    const c = mb.match(/\bconstructor\s*\(/); const raw = [];
    if (c) {
      const po = c.index + c[0].length - 1; let d = 0, pc = po; for (; pc < mb.length; pc++) { if (mb[pc] === '(') d++; else if (mb[pc] === ')' && --d === 0) break; }
      const ps = stTop(body.slice(po + 1, pc)).map(p => { const z = p.match(/^(\w+)\s*(?:=\s*([\s\S]+))?$/); return z ? { n: z[1], v: z[2] } : null; }).filter(Boolean);
      const bo = mb.indexOf('{', pc), bc = stClose(mb, bo), cbody = body.slice(bo + 1, bc);
      for (const x of cbody.matchAll(/this\.(\w+)\s*=\s*([^;\n]+)/g)) { const p = ps.find(q => q.n === x[2].trim()); raw.push({ n: x[1], v: p ? p.v : x[2] }); }
      const rest = mb.slice(0, c.index) + mb.slice(bc + 1);
      if (/\w+\s*\([^()]*\)\s*\{/.test(rest)) throw new Error('klasa ' + h[1] + ' ima metode, a prijevod podržava samo podatke (polja), pa se ovaj program ne može prevesti');
    }
    defs.push({ name: h[1], raw });
    eds.push([h.index, cb + 1, stBlank(code.slice(h.index, cb + 1))]);
  }
  if (!defs.length) return code;
  const names = new Set(defs.map(d => d.name));
  for (const d of defs) STRUCTS.set(d.name, { fields: d.raw.map(f => { const tv = stTypeV(f.v, names); return { n: f.n, t: tv ? tv.t : 'int', size: tv ? tv.size || null : null }; }) });
  code = stEdit(code, eds);
  const N = [...names].join('|');
  code = code.replace(new RegExp('Array\\.from\\(\\s*\\{\\s*length\\s*:\\s*([^{}]+?)\\s*\\}\\s*,\\s*\\(\\s*\\)\\s*=>\\s*new\\s+(' + N + ')\\s*\\(\\s*\\)\\s*\\)', 'g'), (w, n, X) => '__arr(__new("' + X + '"), ' + n + ')');
  code = code.replace(/\bstructuredClone\s*\(/g, '__copy(');
  return stCalls(code, 'js', new RegExp('\\bnew\\s+(' + N + ')\\s*\\(', 'g'));
}
/* nizovi znakova i tekst (bijekcija C ↔ ostali jezici)
   C nema tip string: tekst iz drugih jezika u C-u dobiva ime _string_ime (char _string_ime[100]), a iz C-a se _string_ime (i stari _str_ime) vraća u string ime.
   Pravi niz znakova (char ime[20]) iz C-a ili C++-a ostaje niz znakova u C-u i C++-u (s veličinom). */
let CHARS = new Map();
// C: char _str_a[100], b; → string a; char b;   char *_str_f(char _str_x[]) → string f(string x);   _str_a → a
function strIn(code) {
  const m = stMask(code);
  const eds = [];
  for (const x of m.matchAll(/\b(?:const\s+)?char\s+([^;(){}]*\b_str_[^;()]*);/g)) {
    const a = x.index + x[0].indexOf(x[1]), body = code.slice(a, a + x[1].length);
    const parts = splitTop(body, ',').map(q => q.trim()), out = [];
    for (const q of parts) {
      // zadnja veličina je duljina teksta; ostale su veličine polja tekstova: _str_s[2][100] → s[2]
      const d = q.match(/^\*?\s*_str_(\w+)\s*((?:\[[^\]]*\]\s*)*)(=[\s\S]*)?$/), dm = d ? (d[2].match(/\[[^\]]*\]/g) || []).slice(0, -1).join('') : '';
      out.push(d ? 'string ' + d[1] + dm + (d[3] ? ' ' + d[3] : '') + ';' : 'char ' + q + ';');
    }
    eds.push([x.index, x.index + x[0].length, out.join(' ')]);
  }
  for (const [a, b, t] of eds.reverse()) code = code.slice(0, a) + t + code.slice(b);
  // parametar: char _str_a[][100], char (*_str_a)[100] → string a[]
  code = code.replace(/\b(?:const\s+)?char\s*(?:\(\s*\*\s*_str_(\w+)\s*\)\s*\[[^\]]*\]|_str_(\w+)\s*((?:\[[^\]]*\]\s*)+)\[[^\]]*\])/g, (w, a, b, d) => 'string ' + (a || b) + (a ? '[]' : d));
  code = code.replace(/\b(?:const\s+)?char\s*(?:\*\s*_str_(\w+)|_str_(\w+)\s*\[[^\]]*\])/g, (w, a, b) => 'string ' + (a || b));
  return code.replace(/\b_str_(\w+)/g, '$1');
}
// char s[3][20] = {"ana", "ivo"}; … printf("%s", s[i]) → polje tekstova (_str_s); matrica znakova (samo m[i][j]) ostaje
// (a / b).toFixed(2): zagrade oko izraza koji nije jednostavan
const fxp = (e, prec) => (prec === undefined || /^[\p{L}_$][\p{L}\p{N}_$.]*(?:\[[^\[\]]*\])*$/u.test(e.s) || (e.p >= 20 && !/^[\d.-]/.test(e.s)) ? e.s : '(' + e.s + ')');
// char *f(…) koja vraća tekst (a ne adresu iz malloca ili NULL) → string f(…); atoi/atof → stoi/stod
function strFn(code) {
  let m = stMask(code); const ed = [];
  for (const x of m.matchAll(/^([ \t]*)((?:(?:const|static)\s+)*char\s*\*\s*)(?!main\b)(\w+)\s*\(([^()]*(?:\[[^\]]*\][^()]*)*)\)\s*([{;])/gm)) {
    if (/^_str(?:ing)?_/.test(x[3])) continue;
    let b = x.index + x[0].length - 1; if (x[5] === ';') { const d = new RegExp('\\b' + x[3] + '\\s*\\([^()]*\\)\\s*\\{').exec(m.slice(b)); if (!d) continue; b += d.index + d[0].length - 1; }
    let d = 0, k = b; for (; k < m.length; k++) { if (m[k] === '{') d++; else if (m[k] === '}' && !--d) break; }
    const body = m.slice(b, k); if (/\b(?:malloc|calloc|realloc|new|NULL|nullptr)\b|\breturn\s*[&(]|\breturn\s+\w+\s*\+/.test(body) || !/\breturn\b/.test(body)) continue;
    ed.push([x.index + x[1].length, x.index + x[1].length + x[2].length, 'string ']);
  }
  // stoi(s), atoi(s), stod(s.c_str()) → parseInt(s), parseFloat(s)
  for (const x of m.matchAll(/(?<![\w.])(?:std::)?(?:atoi|atol|atoll|stoi|stol|stoll|(atof|stod|stof))(?=\s*\()/g)) if (!new RegExp('\\b(?:int|long|double|float)\\s+' + x[0] + '\\s*\\(').test(m)) ed.push([x.index, x.index + x[0].length, x[1] ? 'parseFloat' : 'parseInt']);
  for (const [a, b, t] of ed.sort((p, q) => q[0] - p[0])) code = code.slice(0, a) + t + code.slice(b);
  return code;
}
function strArr(code) {
  if (!/\bchar\b[^;(){}]*\]\s*\[|\bchar\s*\(\s*\*/.test(code)) return code;
  const m = stMask(code), N = new Set();
  for (const x of m.matchAll(/\bchar\s+([^;(){}]*\][^;()]*);|\bchar\s+(\w+\s*(?:\[[^\]]*\]\s*){2,})[,)]|\bchar\s*\(\s*\*\s*(\w+)\s*\)\s*\[[^\]]*\]\s*[,)]/g)) {
    for (const q of x[3] ? [x[3] + '[][]'] : splitTop(x[1] || x[2], ',')) {
      const d = q.trim().match(/^(\w+)\s*((?:\[[^\]]*\]\s*){2,})/); if (!d || /^_str_/.test(d[1])) continue;
      const k = d[2].match(/\[/g).length - 1, u = new RegExp('(?<![\\w.>])' + d[1] + '\\s*(?:\\[(?:[^\\[\\]]|\\[[^\\[\\]]*\\])*\\]\\s*){' + k + '}(?![\\s\\[])', 'g');
      if (/=\s*\{[\s{]*"/.test(q) || u.test(m.replace(/sizeof\s*\([^()]*\)/g, ''))) N.add(d[1]);
    }
  }
  if (!N.size) return code;
  const re = new RegExp('"(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|(?<![\\w.>])(' + [...N].join('|') + ')\\b', 'g');
  return '\u0006' + code.replace(re, (w, n) => (n ? '_str_' + n : w));
}
// nizovi znakova u C/C++ izvoru: ime → veličina (ili null)
function charArrs(code) {
  const m = stMask(code), r = new Map();
  for (const x of m.matchAll(/\bchar\b/g)) {
    let k = x.index + 4, d = 0;
    for (; k < m.length; k++) { const c = m[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (!d && (c === ';' || c === '{')) break; }
    const param = /[(,]\s*(?:const\s+)?$/.test(m.slice(Math.max(0, x.index - 20), x.index));
    for (const q of splitTop(code.slice(x.index + 4, k), ',')) {
      const z = q.trim().match(/^(\*\s*)?([A-Za-z_]\w*)\s*((?:\[[^\]]*\]\s*)*)(?:=\s*("(?:[^"\\]|\\.)*"))?/);
      if (!z) break;
      if (/^zb_/.test(z[2])) continue;
      if (z[3]) { const n = (z[3].match(/\[\s*(\d+)\s*\]/) || [])[1]; r.set(z[2], n ? +n : z[4] ? Math.max(z[4].length - 1, 1) : null); }
      else if (z[1] && param) r.set(z[2], null);
      if (param) break;
    }
  }
  return r;
}
// imena deklarirana kao float (C, C++, Java, C#) ili realni (pseudokod): varijable, parametri, funkcije, članovi struktura
let FLT = new Set();
function floatNames(code, from) {
  const r = new Set(), kw = from === 'pseudo' ? 'realni' : 'float';
  if (from === 'py' || from === 'js') return r;
  const m = stMask(code), TYW = /^\s*(?:(?:const|unsigned|signed|long|short|static|final|ref|out)\s+)*(?:int|long|short|float|double|char|bool|boolean|string|String|void|cijeli|decimalni|realni|znak|znakovi|logički|logicki|[A-Z]\w*(?:<[^>]*>)?)\b/u;
  for (const x of m.matchAll(new RegExp('(?<![\\w])' + kw + '\\b(?!\\s*\\))', 'gu'))) {
    let k = x.index + x[0].length;
    for (;;) {
      const t = m.slice(k).match(/^\s*(?:\[\s*,*\s*\]\s*)*[*&]?\s*([\p{L}_][\p{L}\p{N}_]*)/u);
      if (!t) break;
      r.add(t[1]); k += t[0].length;
      if (/^\s*\(/.test(m.slice(k))) break;
      let d = 0;
      for (; k < m.length; k++) { const c = m[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (!d && (c === ',' || c === ';')) break; }
      if (m[k] !== ',') break;
      k++;
      if (TYW.test(m.slice(k))) break;
    }
  }
  return r;
}
// C: ponavljanje znaka (string(n, c) u C++-u)
// tekst broja sa zadanim brojem decimala: x.toFixed(2)
self.zbDec = {
  cpp: ['string decimale(double x, int n)', '{', '    char t[50];', '    snprintf(t, 50, "%.*f", n, x);', '    return t;', '}'],
  c: ['char *_string_decimale(double x, int n)', '{', '    static char t[4][50];', '    static int k = 0;', '    k = (k + 1) % 4;', '    sprintf(t[k], "%.*f", n, x);', '    return t[k];', '}'],
};
self.zbZbrojC = ['char *_string_zbroj(const char *a, const char *b)', '{', '    static char s[4][100];', '    static int k = 0;', '    char t[100];', '    strcpy(t, a);', '    strcat(t, b);', '    k = (k + 1) % 4;', '    strcpy(s[k], t);', '    return s[k];', '}'];
self.zbPonoviC = ['char *_string_ponovi(char c, int n)', '{', '    static char s[4][100];', '    static int k = 0;', '    k = (k + 1) % 4;', '    for (int i = 0; i < n; i++)', '    {', '        s[k][i] = c;', '    }', "    s[k][n] = '\\0';", '    return s[k];', '}'];
// string s("abc"), string(n, c), to_string(x) i pomoćna funkcija _string_ponovi → zajednički zapis
function strNorm(code, from) {
  // 1.5f → 1.5 (nastavak float broja u C-u i C++-u)
  if ((from === 'c' || from === 'cpp') && /\d\.?[fF]\b/.test(code)) code = code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|(?<![\w.])((?:\d+\.\d*|\.\d+|\d+(?=[eE]))(?:[eE][-+]?\d+)?)[fF]\b/g, (w, n) => (n ? (/\.$/.test(n) ? n + '0' : n) : w));
  if (from === 'cpp' && /\.\s*c_str\s*\(/.test(code)) code = code.replace(/"(?:[^"\\\n]|\\.)*"|\s*\.\s*c_str\s*\(\s*\)/g, w => (w[0] === '"' ? w : ''));
  // Java: String.valueOf(x) → String(x), a.compareTo(b) < 0 → a < b
  if (from === 'java' && /\bString\s*\.\s*valueOf\b|\.\s*compareTo\s*\(/.test(code)) {
    code = code.replace(/"(?:[^"\\\n]|\\.)*"|\bString\s*\.\s*valueOf(?=\s*\()/g, w => (w[0] === '"' ? w : 'String'));
    code = code.replace(/([A-Za-z_]\w*(?:\.\w+|\[[^\[\]]*(?:\[[^\[\]]*\][^\[\]]*)*\])*|"(?:[^"\\\n]|\\.)*")\s*\.\s*compareTo\s*\(((?:[^()"]|"(?:[^"\\\n]|\\.)*"|\([^()]*\))*)\)\s*(<=|>=|<|>|==|!=)\s*0(?![\w.])/g, (w, a, b, op) => a + ' ' + op + ' ' + (/^[\w.[\]"]+$/.test(b) ? b : '(' + b + ')'));
  }
  if (from === 'cpp' && /\bto_string\s*\(/.test(code) && !/\bstring\s+to_string\s*\(/.test(code)) code = code.replace(/"(?:[^"\\\n]|\\.)*"|(?<![\w.])(?:std\s*::\s*)?to_string(?=\s*\()/g, w => (w[0] === '"' ? w : 'String'));
  if (from === 'cpp' && /\bstring\b/.test(code)) {
    code = zbCall2(zbStrCtor(code), /(?<![\w<.])(?:std\s*::\s*)?string\s*\(/g, (a, b) => (/^".*"$|\bc?r?begin\s*\(/.test(a) ? 'string(' + a + ', ' + b + ')' : '__rep(' + b + ', ' + a + ')'));
  }
  // string s; … s += "a"; → string s = ""; (u drugim jezicima varijabla nema početnu vrijednost)
  if (from === 'cpp' && /\bstring\s+\w/.test(code)) {
    const m = zbMaskC(code), st = [], ins = [];
    for (const x of m.matchAll(/\bstruct\b[^;{}()]*\{/g)) { let d = 0, k = x.index + x[0].length - 1; for (; k < m.length; k++) { if (m[k] === '{') d++; else if (m[k] === '}' && !--d) break; } st.push([x.index, k]); }
    for (const x of m.matchAll(/(^|[;{}\n])[ \t]*(?:std\s*::\s*)?string\s+([A-Za-z_]\w*\s*(?:[,=][^;{}]*)?);/g)) {
      if (st.some(q => x.index >= q[0] && x.index <= q[1])) continue;
      const at = x.index + x[0].lastIndexOf(x[2]), end = x.index + x[0].length;
      // samo imena bez početne vrijednosti: string a, b = "x", c;
      let dp = 0; const top = [...x[2]].map(c => { if ('([{'.includes(c)) dp++; const r = dp ? '_' : c; if (')]}'.includes(c)) dp--; return r; }).join('');
      for (const n of top.matchAll(/(?<=^|,\s*)[A-Za-z_]\w*(?=\s*(?:[,;]|$))/g)) {
        const u = new RegExp('(?<![\\w.])' + n[0] + '\\b').exec(m.slice(end)); if (!u) continue;
        const L = m.slice(0, end + u.index), R = m.slice(end + u.index + n[0].length);
        if (!/>>\s*$|\bgetline\s*\(\s*cin\s*,\s*$/.test(L) && !/^\s*=[^=]/.test(R)) ins.push(at + n.index + n[0].length);
      }
    }
    for (const i of ins.sort((a, b) => b - a)) code = code.slice(0, i) + ' = ""' + code.slice(i);
  }
  // string(s) → s
  if (from === 'cpp') code = zbCall2(code, /(?<![\w<.])(?:std\s*::\s*)?string\s*\(/g, a => (/^"/.test(a) || /^\*/.test(a) ? 'string(' + a + ')' : /^[\w.\[\]]+$/.test(a) ? a : '(' + a + ')'), true);
  if (from === 'pseudo' && !/(?:funkcija|potprogram)[^\n(]*(?<![\p{L}\p{N}_])decimale\s*\(/u.test(code)) code = code.replace(/(?<![\p{L}\p{N}_.])decimale(?=\s*\()/gu, '__decT');
  if (self.zbDec[from] && code.includes('decimale')) {
    const re = new RegExp(self.zbDec[from].map(x => x.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*') + '[ \\t]*\\n?\\n?');
    if (re.test(code)) code = code.replace(re, '').replace(/\b(?:_string_)?decimale(?=\s*\()/g, '__decT');
  }
  if (from === 'c' && code.includes('_string_ponovi')) {
    const re = new RegExp(self.zbPonoviC.map(x => x.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*') + '[ \\t]*\\n?\\n?');
    if (re.test(code)) code = code.replace(re, '').replace(/\b_string_ponovi(?=\s*\()/g, '__rep');
  }
  if (from === 'c' && code.includes('_string_zbroj')) {
    const r2 = new RegExp(self.zbZbrojC.map(x => x.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*') + '[ \\t]*\\n?\\n?');
    if (r2.test(code)) code = code.replace(r2, '').replace(/\b_string_zbroj(?=\s*\()/g, '__cat');
  }
  return code;
}
let noLst = false;
// ostaci izvornog jezika u prijevodu (metode i pozivi kojih u ciljnom jeziku nema)
const FOREIGN = {
  c: /\.\w+\s*\(/, cpp: /\.(?:[A-Z]\w*|append\((?!\d)|push|add|get|set|remove|split|join|to\w+|char\w+|equals\w*|contains|includes|indexOf|map|filter|reduce|forEach|slice|concat|index|count|sort|reverse|pop|upper|lower|strip|trim\w*|replaceAll|find\w+|isEmpty|nextLine|nextInt|size\(\w)\s*\(/,
  py: /\.(?:[A-Z]\w*|push|add|get|set|size|to[A-Z]\w+|char\w+|equals\w*|contains|includes|indexOf|map|filter|reduce|forEach|slice|concat|isEmpty|trim|substring|next\w+)\s*\(|(?<!\w)(?:prompt|__join)\s*\(/,
  java: /\.(?:append|push|index|upper|lower|split\(\)|(?!(?:Entry|Scanner)\b)[A-Z]\w*|includes|filter|reduce|slice|count)\s*\(|(?<!\w)(?:prompt|__join|len)\s*\(/,
  cs: /(?<!System)\.(?:append|push|add|get|set|size|index|count|upper|lower|split|join|to[A-Z]\w+|includes|filter|reduce|slice|indexOf|charAt|sort)\s*\(|(?<!\w)(?:prompt|__join|len)\s*\(/,
  js: /\.(?:[A-Z]\w*|append|add|get|set|size|index|count|upper|lower|strip|equals\w*|contains|charAt\(\)|isEmpty|next\w+)\s*\(|(?<!\w)(?:__join|len)\s*\(/,
  pseudo: /\.\w+\s*\(|(?<!\w)(?:prompt|__join|len)\s*\(/
};
const foreign = (r, to) => FOREIGN[to] && FOREIGN[to].test(r.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*/g, '""'));
let tplKeep = false;
// matrice s različitim brojem stupaca: C i C++ dobivaju po jednu funkciju za svaki broj stupaca (ispisi_3, ispisi_4)
function matSplit(code, from, M, at) {
  const ms = stMask(code), L = '(?<![\\p{L}\\p{N}_.])', re = new RegExp(L + M.n + '\\s*\\(', 'gu'), py = from === 'py', occ = [...ms.matchAll(re)].map(m => m.index);
  const isDef = i => { const a = ms.lastIndexOf('\n', i - 1) + 1, h = ms.slice(a, i); return py ? /^[ \t]*def\s+$/.test(h) : from === 'js' ? /\bfunction\s+$/.test(h) : /[\p{L}\p{N}_\]>]\s+$/u.test(h) && !/(?<![\p{L}\p{N}_])(?:return|vrati|ispis|izlaz|else|inače|onda|činiti|do|i|ili)\s+$/u.test(h) && /^\([^()]*\)\s*(?:throws[\w\s,]+)?\{/.test(ms.slice(ms.indexOf('(', i))); };
  const D = occ.filter(isDef), calls = occ.filter(i => !isDef(i)); if (D.length !== 1 || calls.length !== at.length) return null;
  const a = ms.lastIndexOf('\n', D[0] - 1) + 1; let b;
  if (py) { const ind = /^[ \t]*/.exec(ms.slice(a))[0].length; b = ms.indexOf('\n', a) + 1; let last = b; while (b > 0 && b < ms.length) { const e = ms.indexOf('\n', b) < 0 ? ms.length : ms.indexOf('\n', b) + 1, l = ms.slice(b, e); if (l.trim() && /^[ \t]*/.exec(l)[0].length <= ind) break; if (l.trim()) last = e; b = e; } b = last; }
  else { let d = 0, k = ms.indexOf('{', D[0]); if (k < 0) return null; for (; k < ms.length; k++) { if (ms[k] === '{') d++; else if (ms[k] === '}' && !--d) break; } b = ms.indexOf('\n', k) < 0 ? ms.length : ms.indexOf('\n', k) + 1; }
  const G = [...new Set(M.c.map(x => x[1]))]; if (G.length < 2 || G.length > 9) return null; const nm = (g, k) => { let n = M.n + '_' + (/^\w+$/.test(g) ? g : k + 1); while (new RegExp(L + n + '(?![\\p{L}\\p{N}_])', 'u').test(ms)) n += '_'; return n; }, N = G.map(nm), by = new Map(M.c);
  const fn = code.slice(a, b), put = (s, L2) => L2.sort((x, y) => y[0] - x[0]).reduce((t, [i, n]) => t.slice(0, i) + n + t.slice(i + M.n.length), s);
  const copies = N.map(n => put(fn, occ.filter(i => i >= a && i < b).map(i => [i - a, n]))).map(s => (s.endsWith('\n') ? s : s + '\n')).join('\n');
  const out = calls.map((i, k) => [i, N[Math.max(0, G.indexOf(by.get(at[k])))]]).filter(x => x[0] < a || x[0] >= b);
  return put(code.slice(0, a), out.filter(x => x[0] < a)) + copies + put(code.slice(b), out.filter(x => x[0] >= b).map(x => [x[0] - b, x[1]]));
}
let widB = false;
const WIDR = {
  py: /[fF]["'][^\n]*\{[^{}\n]*:[^{}\n]?[<>]?(?:\d*[1-9]\d*|0?\{)[^{}\n]*|\{\w*:[^{}\n]?[<>]?\d*[1-9]\d*(?:\.\d+)?[dsf]?\}|%-?0?[1-9]\d*(?:\.\d+)?[dsf]/,
  js: /\.pad(?:Start|End)\s*\(/, java: /%-?0?[1-9]\d*(?:\.\d+)?[dscfb]|\bString\.format\s*\(\s*"%-?"\s*\+/,
  cs: /\.Pad(?:Left|Right)\s*\(|\{[^{}\n]*,\s*-?\d+\s*(?::[^{}\n]*)?\}|:D\d+\}/,
};
// zapisi širine iz drugih jezika → __wid
function widAst(ast) {
  const lit = v => ({ type: 'Literal', value: v, raw: JSON.stringify(v) }), id = (n, name) => ({ type: 'Identifier', name, loc: n.loc, start: n.start, end: n.start });
  const set = (n, a) => { n.type = 'CallExpression'; n.callee = id(n, '__wid'); n.optional = false; n.arguments = a; };
  const fix = (x, d) => ({ type: 'CallExpression', optional: false, callee: { type: 'MemberExpression', computed: false, optional: false, object: x, property: id(x, 'toFixed') }, arguments: [lit(+d)], loc: x.loc, start: x.start, end: x.end });
  const S = x => (x = bare(x), x.type === 'CallExpression' && x.callee.type === 'Identifier' && x.callee.name === 'String' && x.arguments.length === 1 ? x.arguments[0] : x.type === 'CallExpression' && x.callee.type === 'MemberExpression' && x.callee.property.name === 'ToString' && !x.arguments.length ? x.callee.object : x);
  const isW = x => x.type === 'CallExpression' && x.callee.type === 'Identifier' && x.callee.name === '__wid';
  (function go(n) {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(go); return; }
    for (const k in n) if (k !== 'loc') go(n[k]);
    if (n.type !== 'CallExpression') return; const c = n.callee, a = n.arguments;
    if (c.type === 'MemberExpression' && !c.computed && /^(?:padStart|padEnd|PadLeft|PadRight)$/.test(c.property.name) && a.length) set(n, [S(c.object), a[0], lit(/End|Right/.test(c.property.name) ? 'l' : 'r'), a[1] || lit(' ')]);
    else if (c.type === 'MemberExpression' && !c.computed && /^(?:__j)?replace$/.test(c.property.name) && isW(bare(c.object)) && a.length === 2 && a[0].value === ' ') { const q = bare(c.object).arguments; set(n, [q[0], q[1], q[2], a[1]]); }
    else if (c.type === 'Identifier' && c.name === '__padw' && a.length === 2) { if (isW(S(a[0]))) { set(n, S(a[0]).arguments); return; } const m = a[1].type === 'UnaryExpression' && a[1].operator === '-'; set(n, [S(a[0]), m ? a[1].argument : a[1], lit(m ? 'l' : 'r'), lit(' ')]); }
    else if (c.type === 'Identifier' && c.name === 'poravnaj' && a.length >= 2 && a.length <= 3) { const m = a[1].type === 'UnaryExpression' && a[1].operator === '-'; set(n, [a[0], m ? a[1].argument : a[1], lit(m ? 'l' : 'r'), a[2] || lit(' ')]); }
    else if (c.type === 'Identifier' && c.name === '__fmt' && a.length === 2) {
      let f = a[0], w = null, s; if (f.type === 'Literal') { const q = /^%(-?)(0?)([1-9]\d*)(?:\.(\d+))?([dscfb])$/.exec(f.value); if (!q) return; s = [q[1], q[2], q[4], q[5]]; w = lit(+q[3]); }
      else if (f.type === 'BinaryExpression' && f.operator === '+' && f.left.type === 'BinaryExpression' && f.left.operator === '+' && f.left.left.type === 'Literal' && f.right.type === 'Literal') { const q = /^%(-?)(0?)$/.exec(f.left.left.value), z = /^(?:\.(\d+))?([dscfb])$/.exec(f.right.value); if (!q || !z) return; s = [q[1], q[2], z[1], z[2]]; w = f.left.right; } else return;
      set(n, [s[3] === 'f' ? fix(a[1], s[2] || 6) : a[1], w, lit(s[0] ? 'l' : 'r'), lit(s[1] || ' ')]);
    }
  })(ast);
}
function translate0(code, from, to, old) {
  const SRC0 = code; if (usesFiles(from, code)) throw new Error('programi s datotekama zasad se ne prevode.');
  if (from === 'ps') from = 'pseudo';
  if (to === 'ps') to = 'pseudo';
  if (from === to) return code; SRCL = from; TGTL = to;
  // dinamička memorija i pokazivači u strukturama: poseban prevoditelj (dyn.js)
  if (self.ZDyn && !old) {
    const o = self.ZDyn.origin(code, from);
    if (o) return o.from === to ? o.code : /^(?:c|cpp|pseudo)$/.test(o.from) ? self.ZDyn.translate(o.code, o.from, to) : translate0(o.code, o.from, to);
    // liste promjenjive duljine i funkcije nad tekstom: preko C++-a s vector i string (lst.js)
    if (self.ZLst && !noLst && self.ZLst.uses(code, from)) {
      let x1; try { const c = self.ZLst.toCpp(code, from), r = to === 'cpp' ? c : /\b(?:pair|tuple)</.test(c) && self.ZPar ? (d => (to === 'c' ? self.ZPar.left(d) : d))(self.ZDyn.translate(self.ZPar.prep(c, to), 'cpp', to, c)) : self.ZDyn.translate(c, 'cpp', to, c); self.ZDyn.remember(to, r, code, from); return r; }
      catch (x) { x1 = x.lst ? x : new Error(x.dyn ? String(x.message).replace(/\s*\(redak \d+\)\s*$/, '') : 'ovaj zapis liste ili teksta se ne prevodi'); }
      // zapis bez lista promjenjive duljine (parovi, klase): prijašnji put, ali samo kad u prijevodu ne ostane tuđa metoda
      noLst = true; let r; try { r = translate0(code, from, to, old); } catch (y) { throw /nema parove/.test(y.message) ? y : x1; } finally { noLst = false; }
      if (foreign(r, to)) throw x1; return r;
    }
    // širina ispisa: preko C++-a sa setw
    if (to !== 'cpp' && !widB && WIDR[from] && WIDR[from].test(code)) { widB = true; let c = ''; try { c = translate0(code, from, 'cpp'); } catch (x) { /* prijašnji put */ } finally { widB = false; } if (/\bsetw\(/.test(c)) return translate0(c, 'cpp', to); }
    const raw = code; code = strNorm(code, from);
    if (from === 'pseudo') { const c2 = self.psChars ? self.psChars(code, 'tr') : code; if (self.psChars && self.psChars(code, 'run') !== code || /(?<![\p{L}\p{N}_])za\s+[\p{L}_][\p{L}\p{N}_]*\s*(?:=|:=|←)\s*'/u.test(code)) try { return self.ZDyn.translate(/^(?:js|py)$/.test(to) || !self.psChars ? c2 : self.psChars(code, 'src'), from, to, raw); } catch (x) { if (!x.dyn) throw x; } }
    if (self.ZDyn.uses(code, from)) try { return self.ZDyn.translate(code, from, to, raw); } catch (x) { if (x.dyn && !/\b(?:new|malloc|calloc|realloc|delete|novi)\b/.test(code)) x.message = x.message.replace(' uz dinamičku memoriju', ''); throw x; }
    // C: "a" + f(x) gdje f vraća tekst: stari prevoditelj to ne zna složiti
    if (to === 'c' && from !== 'c') { const ms = stMask(code), F = [...ms.matchAll(/(?:^|\n)[ \t]*(?:(?:public|private|internal|static)[ \t]+)*(?:funkcija[ \t]+)?(?:string|String|znakovi)[ \t]+([\p{L}_][\p{L}\p{N}_]*)[ \t]*\(/gu)].map(x => x[1]); if (F.length && new RegExp('\\([^;\\n]*(?:\\+\\s*(?:' + F.join('|') + ')\\s*\\(|(?<![\\p{L}\\p{N}_])(?:' + F.join('|') + ')\\s*\\([^;()]*\\)\\s*\\+)', 'u').test(ms)) try { return self.ZDyn.translate(code, from, to, raw); } catch (x) { /* prijašnji put */ } }
    if (self.ZDyn.extra(code, from)) try { return self.ZDyn.translate(code, from, to, raw); } catch (x) { if (!x.dyn || /ne zna duljinu/.test(x.message)) throw x; if (!/(?<!\w)switch\s*\(/.test(code)) try { return translate0(code, from, to, true); } catch (y) { /* javlja se prva greška */ } if (x.dyn) x.message = x.message.replace(' uz dinamičku memoriju', ''); throw x; }
    if (self.ZDyn.selfRef(code, from)) throw new Error('povezane liste i stabla prevode se iz C-a, C++-a i pseudokoda');
  }
  if (from === 'c' && /\b__cat\s*\(/.test(code)) code = zbCall2(code, /\b__cat\s*\(/g, (a, b) => '(' + a + ' + ' + b + ')');
  STRUCTS = new Map(); SRCL = from; TGTL = to;
  const csSt = from === 'cs' && /\bstruct\s+\w+/.test(stMask(code));
  FLT = floatNames(code, from === 'ps' ? 'pseudo' : from);
  // Python, JavaScript, Java nemaju strukture: klasa _struct_Ime je struktura Ime
  if (/^(py|js|java)$/.test(from) && /\b_struct_[\p{L}_]/u.test(code)) {
    const sp = code.split(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|#[^\n]*|\/\/[^\n]*)/);
    code = sp.map((x, k) => (k % 2 ? x : x.replace(/\b_struct_(?=[\p{L}_])/gu, ''))).join('');
  }
  // Python, JavaScript nemaju float: ime _float_x je float x u jezicima koji ga imaju
  if ((from === 'py' || from === 'js') && /\b_float_[\p{L}_]/u.test(code)) {
    const sp = code.split(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|#[^\n]*|\/\/[^\n]*)/);
    code = self.ZTip ? self.ZTip.rename(sp.join(''), from, w => (/^_float_[\p{L}_]/u.test(w) ? (FLT.add(w.slice(7)), w.slice(7)) : w)) : sp.map((x, k) => (k % 2 ? x : x.replace(/\b_float_([\p{L}_][\p{L}\p{N}_]*)/gu, (w, n) => (FLT.add(n), n)))).join('');
  }
  if (from === 'cpp') code = cTern(code);
  // C: _string_ime je tekst (string ime u drugim jezicima)
  if (from === 'c' && /\b_str(?:ing)?_\w/.test(code)) code = code.replace(/\b_string_(?=\w)/g, '_str_');
  if (from === 'c' || from === 'cpp') code = strFn(strArr(code));
  if (/\b_str_\w/.test(code) && (from === 'c' || code.includes('\u0006'))) code = strIn(code.replace(/\u0006/g, ''));
  if (from === 'c' || from === 'cpp') code = stPreC(code, from);
  else if (from === 'java' || from === 'cs') code = stPreJ(code, from);
  else if (from === 'py') code = stPrePy(code);
  else if (from === 'js') code = stPreJs(code);
  else if (from === 'pseudo') STRUCTS = pseudoStructs(code);
  self.__zbExtraTypes = [...STRUCTS.keys()];
  CT = CT0 + stAlt() + ')';
  // C#: struct je vrijednost (dodjela kopira), klasa je referenca
  fe0Structs = STRUCTS;
  CHARS = new Map();
  if ((from === 'c' || from === 'cpp') && (to === 'c' || to === 'cpp')) CHARS = charArrs(code);
  // C: strcpy(s, x); → s = x;   strcat(s, x); → s += x;   (niz znakova kao tekst)
  if ((from === 'c' || from === 'cpp') && /\bsprintf\s*\(/.test(code)) code = cSprintf(code);
  if ((from === 'c' || from === 'cpp') && /\bstr(cpy|cat)\s*\(/.test(code)) code = cStrOps(code);
  // C, C++: strlen(s) → duljina teksta, strcmp(a, b) → usporedba (svaki jezik ima svoj zapis)
  if ((from === 'c' || from === 'cpp') && /\bstr(len|cmp)\s*\(/.test(code)) code = cStrFns(code);
  tplKeep = /static_template_/.test(code); // primjerci predloška sa svojim statičkim varijablama ostaju zasebne funkcije
  // _template_int_ime … između C-a, pseudokoda, Jave i C#-a: preko C++ predloška (svaki jezik ima svoj zapis referenci i nizova)
  if (!/static_template_/.test(code) && /^(c|pseudo|java|cs)$/.test(from) && /^(c|pseudo|java|cs)$/.test(to) && /\b_template_(?:int|double|float|string|char|bool|long(?:_long)?)_\w+\s*\([^)]*\)\s*(?:\{|\n\s*\{)/.test(code)) return translate0(translate0(code, from, 'cpp'), 'cpp', to);
  // Python, JavaScript: funkcija _template_ime je predložak; za C, pseudokod, Javu i C# ide preko C++-a (_template_int_ime, _template_double_ime …)
  if (!/static_template_/.test(code) && (from === 'py' || from === 'js') && !/^(py|js|cpp)$/.test(to) && /\b(?:def|function)\s+_template_\w+\s*\(/.test(code)) return translate0(translate0(code, from, 'cpp'), 'cpp', to);
  // predložak funkcije (C++): obične funkcije za korištene tipove; Python i JavaScript dobivaju jednu funkciju, ostali jezici maks_int, maks_double …
  // string("Ana") je samo tekst "Ana" (tako se predlošku predaje niz)
  if (from === 'cpp') code = code.replace(/\bstring\s*\(\s*("(?:[^"\\\n]|\\.)*")\s*\)/g, '$1');
  // predložak koji vraća T (T maks(T a, T b)): u Pythonu i JavaScriptu poziv ima tip svog argumenta, a ne tip jedne izvedenice
  const tplRet = {};
  if (from === 'cpp') for (const m of code.matchAll(/\btemplate\s*<\s*(?:typename|class)\s+(\w+)\s*>\s*(?:const\s+)?(\w+)\s*&?\s*(\w+)\s*\(([^)]*)\)/g)) {
    if (m[2] !== m[1]) continue;
    const ix = m[4].split(',').findIndex(p => new RegExp('^\\s*(?:const\\s+)?' + m[1] + '\\b').test(p));
    if (ix >= 0) tplRet['_template_' + m[3]] = ix;
  }
  if (from === 'cpp' && /\btemplate\s*</.test(code) && typeof cppTpl === 'function') code = cppTpl(code, to === 'py' || to === 'js' ? 'single' : 'suffix').code;
  if (from === 'cpp' && /\bgetline\s*\(\s*(?:std\s*::\s*)?cin(?:\s*>>\s*(?:std\s*::\s*)?ws)?\s*,[^,;()]+,/.test(code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"/g, ''))) throw new Error('getline sa znakom razdvajanja zasad se prevodi samo za datoteke, ne i za unos s tipkovnice');
  const wsl = from === 'pseudo' || (from === 'cpp' ? /getline\s*\(\s*(?:std\s*::\s*)?cin\s*>>\s*(?:std\s*::\s*)?ws\s*,/ : from === 'c' ? /scanf\s*\(\s*" %\d*\[\^\\n\]/ : from === 'java' ? /\.skip\(\s*"\\\\R\?"\s*\)/ : /[rR]ijec\(\)/).test(code);
  if (from === 'java') code = code.replace(/^[ \t]*[A-Za-z_]\w*\s*\.\s*skip\(\s*"\\\\R\?"\s*\)\s*;[ \t]*\n/gm, '')
    // samostalni sc.nextLine(); iza nextInt() preskače ostatak retka
    .replace(/^([ \t]*|.*;[ \t]*)[A-Za-z_]\w*\s*\.\s*nextLine\(\s*\)\s*;/gm, '$1__ignore(1000, "\\n");');
  const ur = unRijec(code, from);
  const fe = toJs(ur === null ? code : ur, from);
  if (from === 'py' || from === 'js') fe.js = unRef(fe.js, fe);
  // Java ne dopušta ime _ (Python: for _ in range(n))
  if (to === 'java' && /(?<!\w)_(?!\w)/.test(fe.js)) fe.js = fe.js.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`|(?<!\w)_(?!\w)/g, w => (w === '_' ? '_i' : w));
  fe.from = from; if (/^(c|cpp|pseudo)$/.test(from)) fe.src = code; fe.stval = csSt; fe.wsl = wsl; if (from === 'py') fe.pyg = pyGlobs(code);
  if ((to === 'py' || to === 'js') && Object.keys(tplRet).length) fe.tplRet = tplRet;
  fe.tok = ur !== null || ['c', 'cpp', 'java', 'pseudo'].includes(from);
  // u C-u, C++-u, Javi i C#-u deklarirani tip varijable vrijedi do kraja
  if (/^(c|cpp)$/.test(from)) fe.ftypes = fnLocalTypes(code, 'int|long|short|float|double|char|bool|string|unsigned' + stAlt());
  if (/^(java|cs)$/.test(from)) fe.ftypes = fnLocalTypes(code, 'int|long|short|byte|float|double|decimal|char|bool|boolean|string|String' + stAlt());
  if (/^(c|cpp|java|cs)$/.test(from)) { fe.fixed = true; const g = fnSigs(code); fe.rets = { ...g.rets, ...(fe.rets || {}) }; fe.fparams = g.fparams; }
  // par predan po referenci (pair<int, int> &p): u JavaScriptu je polje ionako zajedničko; Python i Java ga ne mogu mijenjati
  fe.tupRef = new Set();
  for (const f in fe.fparams || {}) fe.fparams[f] = fe.fparams[f].map((t, i) => {
    if (!/^ref:tup</.test(t)) return t;
    if (to === 'js') { fe.tupRef.add(f + '#' + i); return t.slice(4); }
    if (to === 'py' || to === 'java') throw new Error((to === 'py' ? 'Python' : 'Java') + ' ne može mijenjati par ili n-torku predanu po referenci (&), pa se ova funkcija ne može prevesti');
    if (to === 'c') return t.slice(4);
    return t;
  });
  if (from === 'pseudo') {
    const fs = pseudoFns(code); fe.rets = {}; fe.fparams = {}; fe.ftypes = psLocalTypes(code);
    for (const k in fs) { if (fs[k].ret) fe.rets[k] = fs[k].ret; fe.fparams[k] = fs[k].params.map(p => p.type ? (p.arr ? arrT(p.type, p.k || 1) : p.type) : null); }
  }
  // redak komentara u JavaScriptu; komentar u vlastitom retku stoji ispred naredbe koja slijedi
  fe.comments = collectComments(ur === null ? code : ur, from).map(c => {
    let jl = c.line;
    if (fe.cpos && c.own && fe.cpos[c.line]) return { ...c, jl: fe.cpos[c.line] };
    if (fe.map) { const k = fe.map.findIndex(x => x >= c.line); jl = k < 0 ? fe.map.length + 1 : k + 1; if (c.own || fe.map[k] !== c.line) jl -= 0.5; }
    return { ...c, jl };
  });
  let ast;
  try { ast = (from === 'py' ? pyChain : x => x)(acorn.parse(fe.js, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, locations: true })); }
  catch (e) { if (/^(c|cpp)$/.test(from) && /\b(?:new\s+\w|delete\b|(?:malloc|calloc|realloc|free)\s*\()/.test(code)) throw new Error('dinamička memorija (new, delete, malloc, free) zasad se ne prevodi'); throw new Error('kod nije moguće pročitati' + (e.loc ? ' (oko retka ' + e.loc.line + ')' : '')); }
  ternStmt(ast, to, from); widAst(ast);
  // String.format("%.2f", x) i x.ToString("F2") → x.toFixed(2)
  walk(ast, n => {
    // C#: x.ToString() → String(x)
    if (from === 'cs' && n.type === 'CallExpression' && !n.arguments.length && n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.property.name === 'ToString') { n.arguments = [n.callee.object]; n.callee = { ...n.callee.property, type: 'Identifier', name: 'String' }; return; }
    if (n.type !== 'CallExpression' || !n.arguments.length) return; const c = n.callee, a0 = bare(n.arguments[0]), q = a0.type === 'Literal' && typeof a0.value === 'string' ? a0.value : '', num = v => ({ ...a0, value: +v, raw: String(+v) });
    if (c.type === 'Identifier' && c.name === '__fmt' && n.arguments.length === 2 && /^%\.\d+f$/.test(q)) { n.callee = { ...c, type: 'MemberExpression', computed: false, optional: false, object: n.arguments[1], property: { ...c, name: 'toFixed' } }; n.arguments = [num(q.slice(2, -1))]; }
    else if (c.type === 'MemberExpression' && !c.computed && c.property.name === 'ToString' && /^(?:[FN]\d*|0\.0+)$/.test(q) && n.arguments.length <= 2) { c.property.name = 'toFixed'; n.arguments = [num(/^0/.test(q) ? q.length - 2 : q.slice(1) || 2)]; }
  });
  walk(ast, n => { if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === '__decT' && n.arguments.length === 2) { const [a, k] = n.arguments; n.callee = { ...n.callee, type: 'MemberExpression', computed: false, optional: false, object: a, property: { ...n.callee, type: 'Identifier', name: 'toFixed' } }; n.arguments = [k]; } });
  const AK = []; walk(ast, n => { if (n.type === 'CallExpression' && n.callee.type === 'Identifier') AK.push([n.callee.name, n.start]); });
  let out; try { out = emitProgram(fe.js, ast, fe, to); } catch (x) { const c2 = x.mat && matSplit(SRC0, from, x.mat, AK.filter(q => q[0] === x.mat.n).map(q => q[1]).sort((a, b) => a - b)); if (!c2) throw x; return translate0(c2, from, to, old); }
  out = out.replace('/*zb_ponovi*/', () => self.zbPonoviC.join('\n')).replace('/*zb_dec*/', () => self.zbDec[to].join('\n'));
  // C++: predložak nosi svoje pravo ime (oznaka _template_ služi samo drugim jezicima)
  return to === 'cpp' && /\btemplate <typename T>/.test(out) ? out.replace(/\b_template_(\w+)/g, '$1') : out;
}
// a > b ? n++ : n--;   i   printf(a > b ? "da" : "ne");   →   if … else …
// znakovi u granama ('D' : 'N') ostaju znakovi
function ternStmt(ast, to, from) {
  const mk = (s, e) => ({ type: 'BlockStatement', body: [conv({ type: 'ExpressionStatement', expression: e, start: s.start, end: s.end, loc: s.loc })], start: s.start, end: s.end, loc: s.loc });
  const conv = s => {
    let e = bare(s.expression);
    if (e.type === 'CallExpression' && e.callee.type === 'Identifier' && e.callee.name === '__printf' && e.arguments.length && bare(e.arguments[0]).type === 'ConditionalExpression') {
      const c = bare(e.arguments[0]), w = x => ({ ...e, arguments: [bare(x), ...e.arguments.slice(1)] }), L = x => { x = bare(x); return x.type === 'ConditionalExpression' ? L(x.consequent) && L(x.alternate) : x.type === 'Literal' && typeof x.value === 'string'; };
      if (L(c)) e = { ...c, consequent: w(c.consequent), alternate: w(c.alternate), zb: true };
    }
    if (e.type !== 'ConditionalExpression' || !e.zb && /^(?:c|cpp|js)$/.test(to) && !/__print/.test(JSON.stringify(e))) return s;
    const T = e.test, a = mk(s, e.consequent), b = mk(s, e.alternate), nx = b.body[0];
    s.type = 'IfStatement'; delete s.expression; s.test = T; s.consequent = a; s.alternate = nx.type === 'IfStatement' ? nx : b; return s;
  };
  walk(ast, n => { if (n.type === 'ExpressionStatement') conv(n); });
  if (/^(?:c|cpp|java|cs|pseudo)$/.test(from)) walk(ast, n => { if (n.type === 'ConditionalExpression') for (const k of ['consequent', 'alternate']) { const x = bare(n[k]); if (x.type === 'Literal' && typeof x.value === 'string' && x.value.length === 1 && /^'/.test(x.raw || '')) x.zbCh = true; } });
}
/* #define: konstante postaju globalne konstante s prefiksom _define_ (u C-u i C++-u opet #define), makroi s parametrima se razviju ili (C ↔ C++) ostaju */
const DEFORG = new Map();
let DEFT = null, defBusy = false;
function translate(code, from, to, old) {
  const F = from === 'ps' ? 'pseudo' : from, TO = to === 'ps' ? 'pseudo' : to;
  if (F === TO) return code;
  if (F === 'java' && self.ZSImp) code = self.ZSImp(code);
  if (F === 'cpp' && typeof zbStrSub === 'function') code = zbStrSub(code);
  // C: _vector_int s pomoćnim funkcijama → vector<int>; ako se tako ne može prevesti, prevodi se kako je napisano
  if (F === 'c' && self.ZDyn && self.ZDyn.liftC && /\b_vector_\w/.test(code)) { const v = self.ZDyn.liftC(code); if (v !== null) try { return translate(v, from, to, old); } catch (e) { self.ZDyn.lerr = e; } }
  // program s datotekama: fio.js
  if (self.ZFio && usesFiles(F, code)) return self.ZFio.translate(code, F, TO, translate);
  if (!self.ZDef || defBusy || !self.ZDef.has(code, F)) return translate0(code, from, to, old);
  if (usesFiles(F, code)) return translate0(code, from, to, old);
  const og = DEFORG.get(F + '\n' + code.trim());
  if (og) return og.from === TO ? og.code : translate(og.code, og.from, TO);
  const C = l => l === 'c' || l === 'cpp', isExpr = b => !/[;{}=]|\b(?:for|while|if|return|do|cout|cin|printf|scanf)\b/.test(b.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/[=!<>]=/g, ''));
  defBusy = true;
  try {
    for (const keep of C(F) && C(TO) ? [true, false] : [false]) {
      const S = self.ZDef.split(code, F); let src = S.code, fns = [];
      if (keep) {
        // makroi s parametrima ostaju: kod se dijeli ponovno bez njih
        const names = S.fns.filter(x => isExpr(x.body)); if (!names.length && S.fns.length) continue;
        const cut = new Map(names.map(x => [x.n, x])), L = code.split('\n');
        if (names.length) {
          for (let i = 0; i < L.length; i++) { const m = /^\s*#\s*define\s+(\w+)\(/.exec(L[i]); if (m && cut.has(m[1])) { let k = i; while (/\\\s*$/.test(L[k])) L[k++] = ''; L[k] = ''; } }
          const Z = self.ZDef.split(L.join('\n'), F); src = Z.code; S.consts = Z.consts; fns = names;
        }
      }
      DEFT = { v: new Map(S.consts.map(o => ['_define_' + o.n, o.ty])), f: new Map(fns.map(x => [x.n, /\d\.|\.\d|\bsqrt\b|\bpow\b|\(double\)/.test(x.body) ? 'double' : /^[^?]*(?:==|!=|<|>|&&|\|\|)[^?]*$/.test(x.body) ? 'bool' : ''])) };
      let out; try { out = translate0(src, from, to, old); } catch (x) { if (keep && fns.length) continue; throw x; }
      const hid = self.ZDyn && self.ZDyn.origin(out, TO), res = self.ZDef.put(out, S, TO, fns);
      if (hid) DEFORG.set(TO + '\n' + res.trim(), { from: F, code });
      return res;
    }
  } finally { defBusy = false; DEFT = null; }
}
// version: mijenja se kad se prijevodi promijene, pa se zapamćeni stari prijevodi bloka više ne koriste
// program s datotekama
function usesFiles(lang, code) {
  if (lang === 'ps' || lang === 'pseudo') return !!self.psFiles(String(code));
  if (lang === 'js') return /\brequire\s*\(\s*["'](?:node:)?fs(?:\/promises)?["']|\bfrom\s+["'](?:node:)?fs(?:\/promises)?["']/.test(String(code).replace(/\/\*[\s\S]*?\*\/|(?:^|\s)\/\/.*/g, ' '));
  const m = String(code).replace(lang === 'py' ? /(["'])\1\1[\s\S]*?\1{3}|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|#.*/g : /\/\*[\s\S]*?\*\/|\/\/.*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, ' ');
  return lang === 'py' ? /(?<![\w.])open\s*\(/.test(m) && !/\bdef\s+open\b/.test(m) : lang === 'c' || lang === 'cpp' ? /\b(?:[io]?fstream|FILE)\b/.test(m) : lang === 'java' ? /\b(?:File|FileReader|FileWriter|FileInputStream|FileOutputStream|Files)\b|\bnew\s+PrintWriter\s*\(/.test(m.replace(/^\s*import\b.*$/gm, '')) : lang === 'cs' ? /\bFile\s*\.\s*[A-Z]|\b(?:StreamReader|StreamWriter|FileInfo|FileStream)\b/.test(m) : false;
}
self.ZTranslate = { translate: ((f, z) => (...a) => { const r = f(...a); return r.includes(z) ? r.split(z).join('\\0') : r; })(self.ZTip ? self.ZPok.wrap(self.ZTip.wrap(translate)) : translate, String.fromCharCode(0)), toJs, c2js, py2js, pyLines, fnSigs, usesFiles, version: '2027-01-03u' };
})();
