
/* Prevođenje programa s dinamičkom memorijom i pokazivačima u strukturama (liste, stabla, dinamička polja).
   Izvor: C, C++ ili pseudokod (novi, obriši). Cilj: C, C++, Python, JavaScript, Java, C#, pseudokod.
   Parser s tipovima → ispis za svaki jezik; ono što se ne može točno prevesti javlja razumljivu poruku. */
(() => {
'use strict';
const bad = (msg, line) => { const e = new Error(msg + (line ? ' (redak ' + line + ')' : '')); e.dyn = true; throw e; };

/* ---------- leksička analiza ---------- */
function lex(src) {
  const T = [], re = /(\s+)|(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*")|('(?:[^'\\\n]|\\.)+')|(\d*\.\d+(?:[eE][+-]?\d+)?[fFlL]?|\d+\.(?:[eE][+-]?\d+)?[fFlL]?|\d+[eE][+-]?\d+|0[xX][\da-fA-F]+|\d+[uUlL]*)|([\p{L}_][\p{L}\p{N}_]*)|(::|->|\+\+|--|<<=|>>=|<<|>>|<=|>=|==|!=|&&|\|\||\+=|-=|\*=|\/=|%=|&=|\|=|\^=|[{}()\[\];,.?:+\-*\/%<>=!&|^~])/uy;
  let line = 1, i = 0, com = [], blank = false; const defs = {};
  src = src.replace(/\r/g, '').replace(/^[ \t]*#[ \t]*define[ \t]+(\w+)[ \t]+([^\n]+?)[ \t]*(?:\/\/[^\n]*)?$/gm, (m, n, v) => { defs[n] = v; return ' '.repeat(m.length); }).replace(/^[ \t]*#[^\n]*$/gm, m => ' '.repeat(m.length)).replace(/^[ \t]*using\s+namespace\s+\w+\s*;/gm, m => m.replace(/[^\n]/g, ' '));
  while (i < src.length) {
    re.lastIndex = i; const m = re.exec(src); if (!m) bad('neočekivan znak ' + src[i], line);
    const pos = i; i = re.lastIndex; const s = m[0], n = (s.match(/\n/g) || []).length;
    if (m[1]) { if (n > 1) blank = true; line += n; continue; }
    if (m[2]) {
      const txt = s.startsWith('//') ? s.slice(2).trim() : s.slice(2, -2).replace(/^\s*\*+/gm, '').trim();
      const last = T[T.length - 1];
      if (last && last.line === line && !com.length) last.trail = txt; else com.push({ txt, blank });
      blank = false; line += n; continue;
    }
    if (m[6] && defs[s] !== undefined) { for (const t of lex(defs[s]).slice(0, -1)) T.push({ ...t, line, pos, end: i }); continue; }
    if (s === 'std' && src.slice(i).match(/^\s*::/)) { i += src.slice(i).match(/^\s*::/)[0].length; continue; }
    T.push({ k: m[3] ? 'str' : m[4] ? 'chr' : m[5] ? 'num' : m[6] ? 'id' : 'op', s, line, com, blank, pos, end: i }); com = []; blank = false;
  }
  T.push({ k: 'eof', s: '', line, com, blank, pos: i, end: i });
  return T;
}

/* ---------- tipovi ---------- */
const ty = (k, p = 0, x = {}) => ({ k, p, ...x });
const INT = ty('int'), DBL = ty('double'), CHR = ty('char'), BOOL = ty('bool'), STR = ty('string'), VOID = ty('void'), NUL = ty('null', 1);
const isPtr = t => t.p > 0, isArr = t => !!(t.d && t.d.length), isNum = t => !isPtr(t) && !isArr(t) && /^(int|double|char|bool)$/.test(t.k);
const isInt = t => !isPtr(t) && !isArr(t) && /^(int|char|bool)$/.test(t.k);
const isSt = t => !isPtr(t) && !isArr(t) && t.k === 'struct';
// tip elementa: polje → element, pokazivač → ono na što pokazuje
const isV = t => !!t && t.k === 'vec' && !isPtr(t) && !isArr(t), isOb = t => isSt(t) || isV(t);
const elem = t => (isV(t) ? t.el : isArr(t) ? { ...t, d: t.d.slice(1) } : { ...t, p: t.p - 1 });

/* ---------- rad s tekstom ----------
   Pomoćne funkcije u C++-u. U Pythonu, JavaScriptu, Javi i C#-u poziv postaje ugrađena metoda (split, upper, …),
   a u C-u i pseudokodu prevodi se sama funkcija. */
const SF = {
  velika_slova: [STR, `string velika_slova(string s)
{
    for (int i = 0; i < s.length(); i++)
        if (s[i] >= 'a' && s[i] <= 'z')
            s[i] = s[i] - 32;
    return s;
}`],
  mala_slova: [STR, `string mala_slova(string s)
{
    for (int i = 0; i < s.length(); i++)
        if (s[i] >= 'A' && s[i] <= 'Z')
            s[i] = s[i] + 32;
    return s;
}`],
  dio: [STR, `string dio(string s, int a, int b)
{
    string r = "";
    for (int i = a; i < b && i < s.length(); i++)
        r += s[i];
    return r;
}`],
  nadji: [INT, `int nadji(string s, string t)
{
    for (int i = 0; i + t.length() <= s.length(); i++)
        if (dio(s, i, i + t.length()) == t)
            return i;
    return -1;
}`, ['dio']],
  nadji_zadnji: [INT, `int nadji_zadnji(string s, string t)
{
    int m = -1;
    for (int i = 0; i + t.length() <= s.length(); i++)
        if (dio(s, i, i + t.length()) == t)
            m = i;
    return m;
}`, ['dio']],
  bez_razmaka: [STR, `string bez_razmaka(string s)
{
    int a = 0, b = s.length();
    while (a < b && s[a] <= ' ')
        a++;
    while (b > a && s[b - 1] <= ' ')
        b--;
    return dio(s, a, b);
}`, ['dio']],
  zamijeni: [STR, `string zamijeni(string s, string a, string b)
{
    string r = "";
    int i = 0;
    while (i < s.length())
        if (dio(s, i, i + a.length()) == a)
        {
            r += b;
            i += a.length();
        }
        else
        {
            r += s[i];
            i++;
        }
    return r;
}`, ['dio']],
  broj_pojava: [INT, `int broj_pojava(string s, string t)
{
    int n = 0, i = 0;
    while (i + t.length() <= s.length())
        if (dio(s, i, i + t.length()) == t)
        {
            n++;
            i += t.length();
        }
        else
            i++;
    return n;
}`, ['dio']],
  pocinje_s: [BOOL, `bool pocinje_s(string s, string t)
{
    return dio(s, 0, t.length()) == t;
}`, ['dio']],
  zavrsava_s: [BOOL, `bool zavrsava_s(string s, string t)
{
    if (t.length() > s.length())
        return false;
    return dio(s, s.length() - t.length(), s.length()) == t;
}`, ['dio']],
  obrnuto: [STR, `string obrnuto(string s)
{
    string r = "";
    for (int i = s.length() - 1; i >= 0; i--)
        r += s[i];
    return r;
}`],
  podijeli: [ty('vec', 0, { el: STR }), `vector<string> podijeli(string s, string g)
{
    vector<string> r;
    int p = 0;
    for (int i = 0; i + g.length() <= s.length(); i++)
        if (i >= p && dio(s, i, i + g.length()) == g)
        {
            r.push_back(dio(s, p, i));
            p = i + g.length();
        }
    r.push_back(dio(s, p, s.length()));
    return r;
}`, ['dio']],
  rijeci: [ty('vec', 0, { el: STR }), `vector<string> rijeci(string s)
{
    vector<string> r;
    string t = "";
    for (int i = 0; i < s.length(); i++)
        if (s[i] > ' ')
            t += s[i];
        else if (t != "")
        {
            r.push_back(t);
            t = "";
        }
    if (t != "")
        r.push_back(t);
    return r;
}`],
  spoji: [STR, `string spoji(vector<string> &a, string g)
{
    string r = "";
    for (int i = 0; i < a.size(); i++)
    {
        if (i > 0)
            r += g;
        r += a[i];
    }
    return r;
}`],
  samo_znamenke: [BOOL, `bool samo_znamenke(string s)
{
    for (int i = 0; i < s.length(); i++)
        if (s[i] < '0' || s[i] > '9')
            return false;
    return s.length() > 0;
}`],
  samo_slova: [BOOL, `bool samo_slova(string s)
{
    for (int i = 0; i < s.length(); i++)
        if (!(s[i] >= 'a' && s[i] <= 'z' || s[i] >= 'A' && s[i] <= 'Z'))
            return false;
    return s.length() > 0;
}`],
  veliko_slovo: [CHR, `char veliko_slovo(char z)
{
    if (z >= 'a' && z <= 'z')
        return z - 32;
    return z;
}`],
  malo_slovo: [CHR, `char malo_slovo(char z)
{
    if (z >= 'A' && z <= 'Z')
        return z + 32;
    return z;
}`],
  decimale: [STR, `string decimale(double x, int n)
{
    char t[50];
    snprintf(t, 50, "%.*f", n, x);
    return t;
}`],
};
const sfText = (names, one) => { const L = []; const add = n => { if (L.includes(n)) return; (SF[n][2] || []).forEach(add); L.push(n); }; names.forEach(add); return L.map(n => (one ? SF[n][1].replace(/\s*\n\s*/g, ' ') : SF[n][1])).join(one ? ' ' : '\n\n'); };
// izvorni kod: poznate pomoćne funkcije se vade (visoki jezici) ili dodaju ako ih trebaju metode (C, pseudokod)
function sfPrep(src, to, run) {
  const on = new Set(); if (run) return { src, on };
  // dok ima ulaza: while (!(cin >> ws).eof()) { cin >> x; … } → while (cin >> x) { … }
  src = src.replace(/\bwhile\s*\(\s*!\s*\(\s*cin\s*>>\s*ws\s*\)\s*\.\s*eof\s*\(\s*\)\s*\)(\s*)\{(\s*)(getline\s*\(\s*cin\s*(?:>>\s*ws\s*)?,\s*[^;(){}]+\)|cin\s*>>\s*[^;(){}]+);/g, (m, s1, s2, r) => 'while (' + r + ')' + s1 + '{' + s2);
  // cin.ignore(); getline(cin, s) → getline(cin >> ws, s)
  src = src.replace(/\bcin\s*\.\s*ignore\s*\([^;]*?\)\s*;([^;]*?\bgetline\s*\(\s*cin)(?=\s*,)/g, (m, r) => m.slice(0, m.length - r.length).replace(/[^\n]/g, '') + r + ' >> ws');
  // cin.ignore() iza zadnjeg čitanja u petlji ili funkciji: redak se čita uz preskakanje praznina
  { const X = /\bcin\s*\.\s*ignore\s*\([^;]*?\)\s*;/g; if (X.test(src) && !/\bcin\s*\.\s*(?:get|peek|read)\b|\bnoskipws\b/.test(src)) src = src.replace(X, '').replace(/\bgetline\s*\(\s*cin(?=\s*,)/g, 'getline(cin >> ws'); }
  const obj = /^(py|js|java|cs)$/.test(to);
  for (const n in SF) {
    if (!src.includes(n)) continue;
    const re = new RegExp('(?<![\\w<>,&*] )(?<!\\w)' + SF[n][1].split(/\s+/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*').replace(/(\w)\\s\*(?=\w)/g, '$1\\s+')), m = re.exec(src);
    if (m && (obj || n === 'decimale')) { on.add(n); src = src.slice(0, m.index) + m[0].replace(/[^\n]/g, ' ') + src.slice(m.index + m[0].length); } else if (m) on.add('=' + n);
  }
  if (!obj && to !== 'cpp') {
    const q = src.replace(/"(?:[^"\\\n]|\\.)*"/g, '""'), need = new Set(); if (/\.\s*substr\s*\(/.test(q) || /\bstring\b/.test(q) && [...q.matchAll(/(\w*)\s*\.\s*(?:pop_back|insert|erase)\s*\(/g)].some(x => !x[1] || !new RegExp('\\bvector\\s*<[^;=()]*>\\s*&?\\s*' + x[1] + '\\b').test(q))) need.add('dio'); if (/\.\s*find\s*\(/.test(q)) need.add('nadji'); if (/\.\s*rfind\s*\(/.test(q)) need.add('nadji_zadnji');
    if (to === 'pseudo') { if (/\btoupper\s*\(/.test(q)) need.add('veliko_slovo'); if (/\btolower\s*\(/.test(q)) need.add('malo_slovo'); }
    if (need.size) { const L = []; const add = n => { (SF[n][2] || []).forEach(add); if (!L.includes(n)) L.push(n); }; need.forEach(add); const M = L.filter(n => !on.has('=' + n)); M.forEach(n => on.add('+' + n)); const i = /using\s+namespace\s+std\s*;/.exec(src), at = i ? i.index + i[0].length : /^(?:[ \t]*(?:#[^\n]*)?\r?\n)*/.exec(src)[0].length; src = src.slice(0, at) + ' ' + M.map(n => SF[n][1].replace(/\s*\n\s*/g, ' ')).join(' ') + src.slice(at); }
  }
  return { src, on };
}

/* ---------- parser (C i C++) ---------- */
// run: priprema za izvođenje na ploči (petlja for (… : …) i predlošci postaju običan C++, retci ostaju isti)
function parse(src, lang, run, to) {
  const sfp = sfPrep(src, to, run), sfOn = sfp.on; src = sfp.src;
  let T = lex(src), i = 0; const T0 = T;
  const P = { structs: new Map(), items: [], fns: new Map(), uses: new Set() };
  const tk = (o = 0) => T[Math.min(i + o, T.length - 1)], is = (s, o = 0) => tk(o).s === s && tk(o).k !== 'str' && tk(o).k !== 'chr';
  const eat = s => (is(s) ? (i++, true) : false), need = s => { if (!eat(s)) bad('očekuje se ' + s + ' kod "' + tk().s + '"', tk().line); };
  const ident = () => { if (tk().k !== 'id') bad('očekuje se ime kod "' + tk().s + '"', tk().line); return T[i++].s; };
  let alias = new Map(); const OBJT = /^(py|js|java|cs)$/.test(to);
  /* ----- predlošci: za svaki korišteni skup tipova nastaje obična struktura ili funkcija ----- */
  const tplS = new Map(), tplF = new Map(); let TP = new Map(), RN = null, ED = [];
  P.tpl = []; P.edits = ED;
  // izmjena izvornog teksta (samo za izvođenje)
  const note = (a, b, v) => { if (!run) return; for (let k = ED.length - 1; k >= 0; k--) if (ED[k].a >= a && ED[k].b <= b && ED[k].b > ED[k].a) ED.splice(k, 1); ED.push({ a, b, v }); };
  (() => {
    const R = []; let d = 0;
    for (let k = 0; k < T.length; k++) {
      const t = T[k]; if (t.s === '{') d++; else if (t.s === '}') d--;
      if (t.k !== 'id' || t.s !== 'template' || d) { R.push(t); continue; }
      let j = k + 1; if (T[j].s !== '<') bad('očekuje se < iza template', t.line);
      const ps = []; j++;
      while (T[j].s !== '>') { if (T[j].k === 'eof' || T[j].s === '{') bad('očekuje se > u zaglavlju predloška', t.line); const w = []; while (!/^[,>]$/.test(T[j].s) && T[j].k !== 'eof' && T[j].s !== '{') w.push(T[j++]); if (w.some(z => z.s === '=')) bad('podrazumijevani tip predloška se ne prevodi', t.line); if (w.length !== 2) bad('ovakav predložak se ne prevodi', t.line); ps.push({ n: w[1].s, val: !/^(typename|class)$/.test(w[0].s) }); if (T[j].s === ',') j++; }
      if (!ps.length) bad('posebna verzija predloška (template <>) se ne prevodi', t.line);
      const a = ++j, st = /^(struct|class)$/.test(T[a].s); if (T[a].s === 'class') bad('klase se ne prevode', t.line);
      let dd = 0; for (; j < T.length; j++) { if (T[j].k === 'eof') bad('nedostaje } u predlošku', t.line); if (T[j].k === 'str' || T[j].k === 'chr') continue; if (T[j].s === '{') dd++; else if (T[j].s === '}' && --dd === 0) break; else if (T[j].s === ';' && !dd) break; }
      const proto = T[j].s === ';'; if (st && !proto) { if (T[j + 1].s !== ';') bad('očekuje se ; iza strukture', T[j].line); j++; }
      let nm = null; if (st) nm = T[a + 1].s; else { let an = 0; for (let q = a; q < j; q++) { if (T[q].s === '<') an++; else if (T[q].s === '>') an--; else if (T[q].s === '>>') an -= 2; else if (T[q].s === '(' && !an) { nm = T[q - 1].s; break; } } }
      const tp = { st, name: nm, ps, toks: [...T.slice(a, j + 1), { k: 'eof', s: '', line: T[j].line, com: [], blank: false, pos: T[j].end, end: T[j].end }], com: t.com, blank: t.blank, head: t.pos, a: T[a].pos, b: T[j].end, inst: new Map(), line: t.line };
      if (!proto) { (st ? tplS : tplF).set(nm, tp); } P.tpl.push(Object.assign(tp, { proto })); k = j;
    }
    T = R;
  })();
  const inCtx = (toks, f) => { const o = [T, i, alias, TP, cur, RN, ED, fix, wd, scopes.splice(1)]; T = toks.map(t => ({ ...t })); i = 0; alias = new Map(alias); cur = null; fix = wd = null; try { return f(); } finally { scopes.splice(1); [T, i, alias, TP, cur, RN, ED, fix, wd] = o; scopes.push(...o[9]); } };
  const tKey = t => (t.val !== undefined ? String(t.val).replace(/\W/g, 'm') : (t.k === 'vec' ? 'vector_' + tKey(t.el) : t.k === 'struct' ? P.structs.get(t.s).name.replace(/^_template_/, '') : t.k === 'int' && t.lg ? 'long' : t.fl ? 'float' : t.k) + '_p'.repeat(t.p));
  const clean = t => (t.val !== undefined || open(t) ? t : { k: t.k, p: t.p, ...(t.el ? { el: t.el } : {}), ...(t.s ? { s: t.s } : {}), ...(t.fl ? { fl: true } : {}), ...(t.lg ? { lg: true } : {}) });
  const tArgs = t => { // <int, 5>
    const v = [], l = tk().line; need('<');
    while (!is('>') && !is('>>')) { const q = t.ps[v.length]; if (!q) bad('previše tipova za predložak ' + t.name, l); if (q.val) { const e = strip(un()); if (e.t !== 'num') bad('vrijednost u < > mora biti broj', l); v.push({ val: e.v, k: 'val', p: 0 }); } else v.push(clean(stars(base()))); if (!eat(',')) break; }
    if (is('>>')) T[i] = { ...T[i], s: '>', pos: T[i].pos + 1 }; else need('>');
    return v;
  };
  const open = t => !!t && (t.k === 'tpar' || t.k === 'vec' && open(t.el) || (t.ta || []).some(open));
  const bindT = (t, args) => { TP = new Map(t.ps.map((q, k) => [q.n, args[k]])); };
  const first = (t, toks) => { toks[0] = { ...toks[0], com: t.inst.size === 1 ? t.com : [], blank: t.blank }; return toks; };
  const stInst = (t, args) => {
    if (args.length !== t.ps.length) bad('predložak ' + t.name + ' traži ' + t.ps.length + ' tipa', tk().line);
    if (args.some(open)) return { tp: t.name, ta: args };
    const key = args.map(tKey).join('_'), name = '_template_' + key + '_' + t.name;
    if (!t.inst.has(name)) {
      const I = { name, args, E: [], t, n: t.inst.size }; t.inst.set(name, I); P.structs.set(name, { name, fields: null, tp: t.name, ta: args, I });
      inCtx(first(t, t.toks), () => { ED = I.E; bindT(t, args); alias.set(t.name, ty('struct', 0, { s: name, inj: true })); i = 1; note(tk().pos, tk().end, I); i = 2; const { com, blank } = T[0], S = structDef(name); P.items.push({ t: 'struct', S, com, blank }); });
    }
    return { s: name };
  };
  const fnPats = t => t.pats || (t.pats = inCtx(t.toks, () => {
    ED = []; TP = new Map(t.ps.map(q => [q.n, ty('tpar', 0, { n: q.n })])); const v = []; stars(base()); if (is('&')) bad('funkcija koja vraća referencu se ne prevodi', t.line); ident(); need('(');
    while (!is(')')) { let q = stars(base()); eat('&'); if (tk().k === 'id') i++; if (is('(')) bad('ovakav parametar predloška se ne prevodi', t.line); while (eat('[')) { while (!eat(']')) i++; q = { ...q, p: q.p + 1 }; } if (is('=')) bad('podrazumijevani argumenti se ne prevode', t.line); v.push(q); if (!eat(',')) break; }
    return v;
  }));
  const unify = (q, a, b) => {
    if (!a || a.k === 'null' || a.k === 'unk') return; if (isArr(a)) a = { ...a, p: a.p + a.d.length, d: null };
    if (a.lit) a = STR;
    if (q.k === 'tpar') { if (a.p >= q.p && !b.has(q.n)) b.set(q.n, clean({ ...a, p: a.p - q.p })); }
    else if (q.k === 'vec' && a.k === 'vec') unify(q.el, a.el, b);
    else if (q.tp && a.k === 'struct') { const S = P.structs.get(a.s); if (S.tp === q.tp) q.ta.forEach((z, k) => (z.k === 'tpar' ? !b.has(z.n) && b.set(z.n, S.ta[k]) : unify(z, S.ta[k], b))); }
  };
  const fnInst = (t, expl, a, l) => {
    const pt = fnPats(t), b = new Map(); expl.forEach((x, k) => b.set(t.ps[k].n, x)); pt.forEach((q, k) => a[k] && unify(q, a[k].ty, b));
    const miss = t.ps.find(q => !b.has(q.n)); if (miss) bad('nije moguće odrediti tip ' + miss.n + ' u pozivu ' + t.name, l);
    const args = t.ps.map(q => b.get(q.n)), name = '_template_' + args.map(tKey).join('_') + '_' + t.name;
    if (!t.inst.has(name)) {
      const I = { name, args, E: [], t, n: t.inst.size, fn: true }; if (t.inst.size > 30) bad('previše verzija predloška ' + t.name, l); t.inst.set(name, I);
      inCtx(first(t, t.toks), () => { ED = I.E; bindT(t, args); RN = I; top(); });
    }
    const f = P.fns.get(name); f.tpl = t; f.I = t.inst.get(name); return f;
  };
  const TW = /^(int|double|float|char|bool|string|void|long|short|unsigned|signed|size_t|auto|const|static|struct)$/;
  const isType = (o = 0) => isVT(o) || tk(o).k === 'id' && !(TP.has(tk(o).s) && TP.get(tk(o).s).val !== undefined) && (TP.has(tk(o).s) || tplS.has(tk(o).s) && is('<', o + 1) || TW.test(tk(o).s) || P.structs.has(tk(o).s) || alias.has(tk(o).s)) && !(P.structs.has(tk(o).s) && lookup(tk(o).s));
  const scopes = [new Map()]; let cur = null, fix = null, wd = null;
  // struktura (klasa) koja se spominje prije svoje definicije
  { const sn = new Set(); const td = new Set(); T.forEach((t, k) => { if (t.s === 'typedef' && T[k + 1] && T[k + 1].s === 'struct') { let d = 0, j = k + 2; for (; j < T.length; j++) { if (T[j].s === ';' && !d) break; if (T[j].s === '{') d++; else if (T[j].s === '}' && !--d) { if (T[j + 1] && T[j + 1].k === 'id' && T[j + 2] && T[j + 2].s === ';') td.add(j + 1); break; } } } });
    T.forEach((t, k) => { if (t.k !== 'id' || !T[k + 1]) return; if (T[k - 1] && T[k - 1].s === 'struct' && T[k + 1].s === '{' || td.has(k)) { if (sn.has(t.s) && !P.structs.has(t.s)) P.structs.set(t.s, { name: t.s, fields: null }); } else sn.add(t.s); }); }
  const lookup = n => { for (let k = scopes.length - 1; k >= 0; k--) if (scopes[k].has(n)) return scopes[k].get(n); return null; };
  const declare = (name, type, x = {}) => { const s = { name, type, ...x }; scopes[scopes.length - 1].set(name, s); return s; };
  const base = () => {
    const w = []; let cn = false, st = null;
    for (;;) {
      if (eat('const')) { cn = true; continue; }
      if (eat('static')) { st = true; continue; }
      if (!w.length && isVT()) { if (st) bad('static se ovdje ne prevodi', tk().line); return vecT(cn); }
      if (eat('struct')) { if (tplS.has(tk().s)) continue; const n = ident(); if (!P.structs.has(n)) P.structs.set(n, { name: n, fields: null }); w.push(n); break; }
      if (tk().k === 'id' && /^(int|double|float|char|bool|string|void|long|short|unsigned|signed|size_t|auto)$/.test(tk().s) && !(w.length && /^(string|auto|void)$/.test(tk().s))) { w.push(T[i++].s); continue; }
      if (!w.length && tk().k === 'id' && TP.has(tk().s)) { const o = T[i++], t = TP.get(o.s); note(o.pos, o.end, t); while (eat('const')) cn = true; return { ...t, cn }; }
      if (!w.length && tk().k === 'id' && tplS.has(tk().s) && is('<', 1)) { const o = T[i++], q = stInst(tplS.get(o.s), tArgs(tplS.get(o.s))), z = T[i - 1]; while (eat('const')) cn = true; if (q.tp) return ty('struct', 0, { ...q, cn }); note(o.pos, z.end, P.structs.get(q.s).I); return ty('struct', 0, { s: q.s, cn }); }
      if (!w.length && tk().k === 'id' && P.structs.has(tk().s)) { w.push(T[i++].s); while (eat('const')) cn = true; break; }
      if (!w.length && tk().k === 'id' && alias.has(tk().s)) { const o = T[i++], t = alias.get(o.s); if (t.inj) { note(o.pos, o.end, P.structs.get(t.s).I); return ty('struct', 0, { s: t.s, cn }); } return { ...t, cn }; }
      break;
    }
    if (!w.length) bad('nepoznat tip "' + tk().s + '"', tk().line);
    if (st && !(lang === 'c' && tk().s === 'zb_r')) bad('static se ovdje ne prevodi', tk().line);
    const j = w.join(' ');
    if (P.structs.has(j)) return ty('struct', 0, { s: j, cn });
    if (j === 'string') { P.uses.add('string'); return ty('string', 0, { cn }); }
    if (j === 'auto') return ty('auto', 0, { cn });
    if (/^(void|bool|char)$/.test(j)) return ty(j, 0, { cn });
    if (/^(signed|unsigned) char$/.test(j)) return ty('char', 0, { cn });
    if (/double/.test(j)) return ty('double', 0, { cn });
    if (j === 'float') return ty('double', 0, { fl: true, cn });
    return ty('int', 0, { cn, lg: (run ? /long|size_t/ : /long/).test(j) });
  };
  const stars = t => { t = { ...t }; while (is('*') || is('const')) if (T[i++].s === '*') t.p++; return t; };
  // C: char (*a)[100] je pokazivač na tekst, a char _string_ime[100] tekst
  const strPtr = t => { if (!(t.k === 'char' && !t.p && is('(') && is('*', 1))) return null; i += 2; const n = is(')') ? '' : ident(); need(')'); need('['); expr(); need(']'); P.uses.add('string'); return { name: n, t: { ...STR, p: 1 } }; };
  const cstr = (n, t) => { if (lang === 'c' && /^(_string_|zb_r$)/.test(n) && t.k === 'char' && isArr(t)) { P.uses.add('string'); const d = t.d.slice(0, -1); return { k: 'string', p: t.p, ...(d.length ? { d } : {}) }; } return t; };
  // malloc / calloc / realloc: tip iz konteksta (deklaracija, dodjela, pretvorba)
  const retype = (e, t) => {
    if (e && t && !run) { if (e.t === 'init' && (isV(t) || isSt(t) || isArr(t))) { const q = typI(e, t); if (q !== e) { delete e.v; Object.assign(e, q); } } }
    if (!e || !t || !isPtr(t)) return e;
    if (e.t === 'new' && e.mal && !e.set) { e.el = elem(t); e.set = true; e.ty = { ...t, cn: false }; mallocN(e); }
    else if (e.t === 'realloc' && !e.set) { e.el = elem(t); e.set = true; e.ty = { ...t }; mallocN(e); }
    else if (e.t === 'cond') { retype(e.b, t); retype(e.c, t); }
    return e;
  };
  // broj elemenata iz broja bajtova: n * sizeof(T), sizeof(T) * n, sizeof(T), n (za char)
  const mallocN = e => {
    const same = z => z && z.t === 'sizeof', b = strip(e.bytes);
    if (!b) return;
    if (e.zero && e.cnt) { e.n = strip(e.cnt); if (e.n.t === 'num' && e.n.v === 1) e.n = null; return; }
    if (same(b)) { e.n = null; return; }
    if (b.t === 'bin' && b.op === '*') { if (same(strip(b.b))) { e.n = strip(b.a); return; } if (same(strip(b.a))) { e.n = strip(b.b); return; } }
    if (!isPtr(e.el) && e.el.k === 'char') { e.n = b; return; }
    bad('veličina u malloc mora biti oblika n * sizeof(tip)', e.line);
  };
  const strip = e => { while (e && e.t === 'par') e = e.e; return e; };
  const isNew = e => { e = strip(e); return e && (e.t === 'new' || e.t === 'realloc'); };

  const PREC = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
  const expr = () => { const e = asg(); if (is(',')) bad('operator zarez se ne prevodi', tk().line); return e; };
  const asg = () => {
    const a = cond(), o = tk();
    if (o.k === 'op' && /^(=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<=|>>=)$/.test(o.s)) { i++; let b = is('{') ? initList() : asg(); if (o.s === '+=' && a.ty.k === 'string' && !isPtr(a.ty) && !isArr(a.ty) && strip(b).ty && strip(b).ty.k === 'int' && !isPtr(strip(b).ty)) b = { t: 'cast', e: b, ty: CHR, line: o.line }; retype(strip(b), a.ty); if (a.ty.it !== undefined && o.s === '=') { const q = toIt(b, o.line), r = strip(a); if (!a.ty.it) a.ty.it = q.c; else if (kE(a.ty.it) !== kE(q.c)) bad('iterator ' + (r.s ? r.s.name + ' ' : '') + 'prelazi na drugo polje, to se ne prevodi', o.line); if (r.t === 'id') r.s.type.it = a.ty.it; b = strip(b).t === 'vm' ? strip(b) : q.i; } else if (b.ty.it !== undefined && isPtr(a.ty)) bad('rezultat algoritma spremi u novu varijablu: auto p = …', o.line); return { t: 'asg', op: o.s, a, b, ty: a.ty, line: o.line }; }
    return a;
  };
  // min, max: tekstovi se uspoređuju (b < a ? b : a)
  const mm = (n, a, l) => {
    const S = x => x.t === 'str' || x.ty.k === 'string' && !isPtr(x.ty) && !isArr(x.ty);
    if (n !== 'abs' && a.length === 2 && a.every(x => x.t === 'str')) return (n === 'max' ? a[0].s < a[1].s : a[1].s < a[0].s) ? a[1] : a[0];
    if (n !== 'abs' && a.length === 2 && a.every(S)) return { t: 'cond', a: { t: 'bin', op: '<', a: n === 'max' ? a[0] : a[1], b: n === 'max' ? a[1] : a[0], ty: BOOL, line: l }, b: a[1], c: a[0], ty: STR, line: l };
    return { t: 'math', n, a, ty: a.find(x => x.ty.k === 'double') ? DBL : (a.find(x => x.ty.k === 'long') || { ty: INT }).ty, line: l };
  };
  const cond = () => { const a = bin(1); if (!eat('?')) return a; const b = asg(); need(':'); const c = asg(); return { t: 'cond', a, b, c, ty: isPtr(b.ty) && b.ty.k !== 'null' || !isPtr(c.ty) && b.ty.k === 'double' ? b.ty : c.ty.k === 'null' ? b.ty : c.ty, line: a.line }; };
  const bin = p => {
    let a = un();
    for (;;) {
      const o = tk(), q = o.k === 'op' ? PREC[o.s] : 0; if (!q || q < p) return a;
      i++; const b = bin(q + 1);
      { const sc = strip(a).scmp, z = strip(b); if (sc && z.t === 'num' && z.v === 0 && /^(==|!=|<|>|<=|>=)$/.test(o.s)) { a = { t: 'bin', op: o.s, a: sc[0], b: sc[1], ty: BOOL, line: o.line }; continue; } }
      if (!run && (a.ty.it !== undefined || b.ty.it !== undefined)) { a = itBin(o, a, b); continue; }
      if (!run && isV(a.ty) && isV(b.ty)) { a = vecEq(o, a, b); continue; }
      // par i n-torka uspoređuju se član po član
      if (!run && isPr(a.ty) && isPr(b.ty) && a.ty.s === b.ty.s && /^(==|!=|<|>|<=|>=)$/.test(o.s)) { const nt = /^(!=|<=|>=)$/.test(o.s), sw = /^(>|<=)$/.test(o.s), r = app(lamS(a.ty, /=/.test(o.s[1] || '') && !/^[<>]/.test(o.s) ? pairEq(a.ty, 'a', 'b') : pairLt(a.ty, 'a', 'b'), o.line), sw ? [b, a] : [a, b], o.line); a = nt ? { t: 'un', op: '!', e: r.t === 'par' ? r : { t: 'par', e: r, ty: BOOL, line: o.line }, ty: BOOL, line: o.line } : r; continue; }
      let t = INT;
      if (/^(==|!=|<|>|<=|>=|&&|\|\|)$/.test(o.s)) t = BOOL;
      else if (/^(<<|>>)$/.test(o.s) && a.ty.k === 'stream') t = a.ty;
      else if (o.s === '+' && [a, b].some(z => z.ty.k === 'string' && !isPtr(z.ty) && !isArr(z.ty))) t = STR;
      else if (isPtr(a.ty) || isArr(a.ty)) t = isPtr(b.ty) || isArr(b.ty) ? INT : isArr(a.ty) ? { ...elem(a.ty), p: elem(a.ty).p + 1 } : a.ty;
      else if (a.ty.k === 'string' || b.ty.k === 'string') t = STR;
      else if (a.ty.k === 'double' || b.ty.k === 'double') t = DBL;
      else if (a.ty.lg || b.ty.lg) t = { ...INT, lg: true };
      // broj elemenata: sizeof(a) / sizeof(a[0]), sizeof(a[0]) / sizeof(a[0][0])
      if (o.s === '/' && a.t === 'sizeof' && strip(b).t === 'sizeof') { const A = a.q && strip(a.q), B = strip(b).q && strip(strip(b).q); if (A && B && isArr(A.ty)) { let k = 0, z = B; while (z.t === 'idx' && kE(z) !== kE(A)) { z = strip(z.a); k++; } const D = A.ty.d.slice(0, k); if (k && kE(z) === kE(A) && D.every(x => x)) { a = { t: 'szr', A, B, n: D.reduce((x, y) => ({ t: 'bin', op: '*', a: x, b: y, ty: INT })), k, ty: INT, line: o.line }; continue; } } }
      a = { t: 'bin', op: o.s, a, b, ty: t, line: o.line };
    }
  };
  // int m[2][3] = {1, 2, 3, 4} i int m[3][3] = {0}: unutarnje vitice se smiju izostaviti
  const brElide = (q, d) => {
    if (d.length < 2 || q.t !== 'init' || !q.v.length) return q;
    const x = strip(d[1]), n = x && (x.t === 'num' ? x.v : x.t === 'id' && x.s ? x.s.cv : null), v = [];
    for (let k = 0; k < q.v.length;) { const y = q.v[k]; if (y.t === 'init' || strip(y).t === 'str') { v.push(brElide(y, d.slice(1))); k++; continue; } if (q.v.length === 1 && d.length === 2) { v.push({ ...q }); break; } const m = d.slice(1).reduce((a, z) => { z = strip(z); return a * (z && z.t === 'num' ? z.v : z && z.t === 'id' && z.s && z.s.cv || NaN); }, 1); if (!(m > 0) || typeof n !== 'number') return q; v.push(brElide({ ...q, v: q.v.slice(k, k + m) }, d.slice(1))); k += m; }
    return { ...q, v };
  };
  const initList = () => { const l = tk().line; need('{'); const v = []; while (!is('}')) { v.push(is('{') ? initList() : asg()); if (!eat(',')) break; } need('}'); return { t: 'init', v, ty: VOID, line: l }; };
  const un = () => {
    const o = tk();
    if (o.k === 'op' && /^(!|-|\+|~)$/.test(o.s)) { i++; const e = un(); return { t: 'un', op: o.s, e, ty: o.s === '!' ? BOOL : isInt(e.ty) ? (e.ty.lg ? e.ty : INT) : e.ty, line: o.line }; }
    if (is('++') || is('--')) { i++; const e = un(); return { t: 'pre', op: o.s, e, ty: e.ty, line: o.line }; }
    if (is('*')) { i++; const e = un(); if (e.ty.it !== undefined) return itAt(e, o.line); if (strip(e).t === 'addr' && strip(e).ps) return { t: 'par', e: strip(e).e, ty: strip(e).e.ty, line: o.line }; if (run && e.ty.k === 'unk') return e; if (!isPtr(e.ty) && !isArr(e.ty)) bad('* ispred vrijednosti koja nije pokazivač', o.line); return { t: 'deref', e, ty: elem(e.ty), line: o.line }; }
    if (is('&')) { i++; const e = un(); return { t: 'addr', e, ty: { ...e.ty, p: e.ty.p + 1, ref: false }, line: o.line }; }
    if (is('sizeof')) { i++; if (is('(') && isType(1)) { i++; stars(base()); if (eat('[')) { expr(); need(']'); } need(')'); return { t: 'sizeof', ty: INT, line: o.line }; } const q = un(); return { t: 'sizeof', q, ty: INT, line: o.line }; }
    if (is('new')) return newEx();
    if (is('(') && isType(1) && !(is('(', 2) && /^(string|int|double|float|char|bool)$/.test(tk(1).s))) { i++; let t = stars(base()); const sq = strPtr(t); if (sq) t = sq.t; need(')'); const e = un(); retype(strip(e), t); if (isPtr(t) && t.k !== 'void') return { ...e, ty: e.ty.k === 'null' ? e.ty : t }; if (isPtr(t)) return e; return { t: 'cast', e, ty: { ...t, cn: false }, line: o.line }; }
    return post();
  };
  const newEx = () => {
    const l = tk().line; i++;
    if (is('(')) { i++; if (!is('nothrow')) bad('new (…) se ne prevodi', l); i++; need(')'); }
    const el = stars(base()); let n = null, init = null, zero = false, arr = false; delete el.cn;
    if (eat('[')) { arr = true; n = is(']') ? null : expr(); need(']'); if (is('[')) bad('new s više dimenzija se ne prevodi', l); }
    if (is('(')) { i++; zero = true; const v = []; while (!is(')')) { v.push(asg()); if (!eat(',')) break; } need(')'); init = v.length && !arr ? { t: 'init', v, line: l } : null; }
    else if (is('{')) { zero = true; init = initList(); if (!init.v.length) init = null; }
    if (arr && !n) n = { t: 'num', v: init ? init.v.length : 0, s: String(init ? init.v.length : 0), ty: INT };
    return { t: 'new', el, n, init, zero, arr, ty: { ...el, p: el.p + 1 }, line: l };
  };
  const post = () => {
    let e = prim();
    for (;;) {
      const o = tk();
      if (is('[') && e.ty.it) { i++; const x = expr(); need(']'); e = itAt(itBin({ s: '+', line: o.line }, e, x), o.line); }
      else if (is('[')) { i++; const x = expr(); need(']'); if (!isPtr(e.ty) && !isArr(e.ty) && !isV(e.ty) && e.ty.k !== 'string') bad('[ ] iza vrijednosti koja nije polje', o.line); e = { t: 'idx', a: e, i: x, ty: e.ty.k === 'string' && !isPtr(e.ty) && !isArr(e.ty) ? CHR : elem(e.ty), line: o.line }; }
      else if (is('.') || is('->')) {
        i++; const n = ident();
        if (o.s === '->' && strip(e).t === 'addr' && strip(e).ps) e = strip(e).e;
        else if (o.s === '->' && e.ty.it !== undefined) e = itAt(e, o.line);
        else if (o.s === '->') { if (!isPtr(e.ty)) bad('-> iza vrijednosti koja nije pokazivač', o.line); e = { t: 'deref', e, ty: elem(e.ty), arrow: true, line: o.line }; }
        if (isV(e.ty) || isArr(e.ty) && e.ty.sa) { need('('); const a = args(); e = run ? { t: 'unk', a, ty: /^(front|back|at)$/.test(n) ? elem(e.ty) : /^c?r?(begin|end)$/.test(n) || /^(erase|insert|emplace)$/.test(n) ? ty('unk') : INT, line: o.line } : vecM(e, n, a, o.line); continue; }
        if (e.ty.k === 'string' && !isPtr(e.ty) && !run && /^c?r?(begin|end)$/.test(n)) { need('('); need(')'); e = vecM(e, n, [], o.line); continue; }
        if (e.ty.k === 'string' && !isPtr(e.ty)) { need('('); const a = args(); e = strM(e, n, a, o.line); continue; }
        const s = e.ty.k === 'struct' && P.structs.get(e.ty.s), f = s && s.fields && s.fields.find(q => q.name === n);
        if (!f) bad('.' + n + ' se ne prevodi', o.line);
        e = { t: 'mem', e, n, f, s, ty: f.type, line: o.line };
      }
      else if (is('++') || is('--')) { i++; e = { t: 'post', op: o.s, e, ty: e.ty, line: o.line }; }
      else return e;
    }
  };
  const strOnly = e => e, txt = e => (strip(e).ty.k === 'char' && !isPtr(strip(e).ty) && !isArr(strip(e).ty) ? (strip(e).t === 'chr' ? { t: 'str', s: strip(e).s === "'\"'" ? '"\\""' : '"' + strip(e).s.slice(1, -1).replace("\\'", "'") + '"', ty: { ...CHR, p: 1, lit: true }, line: e.line } : { t: 'rep', c: e, n: numE(1), ty: STR, line: e.line }) : e);
  // ugrađena radnja s tekstom ili poziv prevedene pomoćne funkcije
  const sf = (n, a, l, ex) => { if (OBJT || n === 'decimale' || !P.fns.has(n)) return { t: 'sf', n, a, ty: SF[n] ? SF[n][0] : DBL, line: l, ex }; const f = P.fns.get(n); f.used = true; return { t: 'call', f, a, ty: f.ret, line: l }; };
  P.sfOn = sfOn;
  const strM = (e, n, a, l) => {
    if (n === 'length' || n === 'size') return { t: 'len', e, ty: INT, line: l };
    if (n === 'empty') return { t: 'bin', op: '==', a: { t: 'len', e, ty: INT }, b: { t: 'num', v: 0, s: '0', ty: INT }, ty: BOOL, line: l };
    if (n === 'c_str') return e;
    if (!run) {
      const c = strOnly(e);
      // s.compare(t): -1, 0 ili 1; usporedba rezultata s nulom postaje usporedba tekstova
      if (n === 'compare' && a.length === 1) { const q = (o, x, y) => ({ t: 'cond', a: { t: 'bin', op: o, a: c, b: a[0], ty: BOOL, line: l }, b: x, c: y, ty: INT, line: l }); return { ...q('<', { t: 'num', v: -1, s: '-1', ty: INT, line: l }, q('>', numE(1), zero(l))), scmp: [c, a[0]] }; }
      if (n === 'substr') return sf('dio', [c, a[0], a[1] ? addE(a[0], a[1], l) : { t: 'len', e: c, ty: INT, line: l }], l, true);
      if (n === 'find' && a.length === 1) return sf('nadji', [c, txt(a[0])], l);
      if (n === 'rfind' && a.length === 1) return sf('nadji_zadnji', [c, txt(a[0])], l);
      if (n === 'back' || n === 'front' || n === 'at') return { t: 'idx', a: e, i: n === 'at' ? a[0] : n === 'front' ? zero(l) : addE({ t: 'len', e: c, ty: INT }, numE(1), l, '-'), ty: CHR, line: l };
      if (n === 'push_back' || n === 'append' && a.length === 1) return { t: 'asg', op: '+=', a: e, b: a[0], ty: STR, line: l };
      if (n === 'pop_back') return { t: 'asg', op: '=', a: e, b: sf('dio', [clone(e), zero(l), addE({ t: 'len', e: clone(e), ty: INT }, numE(1), l, '-')], l, true), ty: STR, line: l };
      // s.erase(it), s.erase(it1, it2), s.erase(remove(…), s.end()), s.erase(unique(…), s.end())
      if (n === 'erase' && a[0].ty.it !== undefined) {
        const q = strip(a[0]), I = z => ({ ...z, ty: INT }), rm = q.t === 'call' && (q.rem || q.unq);
        if (a.length === 1) a = [I(a[0]), numE(1)];
        else if (rm && rm.full && isLen(a[1], e)) { const x = q.unq ? [] : rm.x ? [rm.x] : []; return { t: 'asg', op: '=', a: e, b: help(null, { ...rm.R, lam: q.unq ? null : rm.lam }, l, { n: q.unq ? 'bez_ponavljanja' : 'bez_znakova', ret: 'string', p: x.length ? ['char x'] : [], x, b: 'string r = ""; FOR if (' + (q.unq ? 'i == 0 || a[i] != a[i - 1]' : x.length ? 'a[i] != x' : '!zb_p(a[i])') + ') r += a[i]; return r;' }), ty: STR, line: l }; }
        else if (q.t === 'call') bad('ovakav erase nad tekstom se ne prevodi', l);
        else { const lo = toIt(a[0], l).i, hi = toIt(a[1], l).i; a = [I(lo), addE(hi, clone(lo), l, '-')]; }
      }
      // s.insert(p, x), s.erase(p, n) na zadanom mjestu: spajanje dijelova
      if ((n === 'insert' && a.length === 2 || n === 'erase' && (a.length === 1 || a.length === 2)) && a[0].ty.k === 'int' && !isPtr(a[0].ty) && !isArr(a[0].ty)) {
        const len = () => ({ t: 'len', e: clone(e), ty: INT, line: l }), L = sf('dio', [clone(e), zero(l), a[0]], l, true), plus = (x, y) => ({ t: 'bin', op: '+', a: x, b: y, ty: STR, line: l });
        const R = n === 'insert' ? sf('dio', [clone(e), clone(a[0]), len()], l, true) : a[1] ? sf('dio', [clone(e), addE(clone(a[0]), a[1], l), len()], l, true) : null;
        return { t: 'asg', op: '=', a: e, b: n === 'insert' ? plus(plus(L, txt(a[1])), R) : R ? plus(L, R) : L, ty: STR, line: l };
      }
      if (n === 'clear') return { t: 'asg', op: '=', a: e, b: { t: 'str', s: '""', ty: { ...CHR, p: 1, lit: true }, line: l }, ty: STR, line: l };
    }
    if (run) return { t: 'unk', a, ty: /^(substr|append|insert|replace|erase)$/.test(n) ? STR : INT, line: l };
    return bad('.' + n + '() uz dinamičku memoriju se ne prevodi', l);
  };
  /* ----- vector, iteratori, lambde i algoritmi -----
     iterator je u prijevodu indeks: tip { k: 'int', it: spremnik }; algoritmi bez para u ciljnom jeziku postaju obične funkcije s petljom */
  const zero = l => ({ t: 'num', v: 0, s: '0', ty: INT, line: l }), numE = v => ({ t: 'num', v, s: String(v), ty: INT }), IT = (c, x) => ({ ...INT, it: c, ...x });
  const noIt = e => { e = strip(e); return e.ty.it === undefined ? e : { ...e, ty: INT }; };
  const eTy = t => (t.lit ? STR : t.it !== undefined ? INT : clean(t));
  const tyS = t => (t.k === 'vec' ? 'vector<' + tyS(t.el) + '>' : t.k === 'struct' ? t.s : t.k === 'int' && t.lg ? 'long long' : t.fl ? 'float' : t.k) + '*'.repeat(t.p);
  const elOf = C => { const t = C.ty; return t.k === 'string' && !isPtr(t) && !isArr(t) ? CHR : elem(t); };
  const lenOf = (C, l) => (isArr(C.ty) ? C.ty.d[0] : isPtr(C.ty) ? bad('duljina dinamičkog polja nije poznata', l) : { t: 'len', e: C, ty: INT, line: l });
  const isLen = (e, C) => { e = strip(e); return e.t === 'len' && !isPtr(e.e.ty) && kE(e.e) === kE(C) || isArr(C.ty) && kE(e) === kE(C.ty.d[0]); };
  // tekstni ključ izraza (za usporedbu istih izraza)
  const kE = e => { e = strip(e); if (!e) return ''; switch (e.t) { case 'id': return '#' + (e.s.sub ? kE(e.s.sub) : e.s.name); case 'num': return String(e.v); case 'idx': return kE(e.a) + '[' + kE(e.i) + ']'; case 'mem': return kE(e.e) + '.' + e.n; case 'len': return 'len(' + kE(e.e) + ')'; case 'deref': return '*' + kE(e.e); case 'bin': return '(' + kE(e.a) + e.op + kE(e.b) + ')'; case 'un': return e.op + kE(e.e); } return '?' + (kn++); };
  let kn = 0;
  // pokazivač ili iterator → { c: spremnik, i: indeks }
  const toIt = (x, l) => {
    x = strip(x); const t = x.ty; if (t.it !== undefined) { if (!t.it) bad('iterator nije postavljen na element', l); return { c: t.it, i: { ...x, ty: INT }, rev: t.rev }; }
    if (x.t === 'bin' && x.op === '+' && (isPtr(x.a.ty) || isArr(x.a.ty))) { const q = toIt(x.a, l); return { c: q.c, i: addE(q.i, x.b, l) }; }
    if (isPtr(t) || isArr(t)) return { c: x, i: zero(l) }; return bad('očekuje se početak ili kraj polja', l);
  };
  const addE = (a, b, l, op = '+') => { a = strip(a); b = strip(b); if (b.t === 'num' && b.v === 0) return a; if (op === '+' && a.t === 'num' && a.v === 0) return b; if (a.t === 'num' && b.t === 'num') return numE(op === '+' ? a.v + b.v : a.v - b.v); if (op === '-' && kE(a) === kE(b)) return numE(0); return { t: 'bin', op, a, b, ty: INT, line: l }; };
  const itBin = (o, a, b) => {
    const l = o.line, ia = a.ty.it !== undefined, ib = b.ty.it !== undefined, pt = x => isPtr(x.ty) || isArr(x.ty);
    if (/^[+-]$/.test(o.s) && ia && !ib && !pt(b)) return { ...addE(noIt(a), b, l, o.s), ty: IT(a.ty.it, { rev: a.ty.rev }) };
    if (o.s === '+' && ib && !ia) return { ...addE(noIt(b), a, l), ty: IT(b.ty.it, { rev: b.ty.rev }) };
    const A = toIt(a, l), B = toIt(b, l); if (kE(A.c) !== kE(B.c)) bad('usporedba iteratora različitih polja se ne prevodi', l);
    if (o.s === '-') return addE(A.i, B.i, l, '-');
    if (/^[!=]=$/.test(o.s)) for (const [x, y] of [[strip(a), B.i], [strip(b), A.i]]) if (x.t === 'call' && x.fnd && isLen(y, x.fnd.c) && hasN('contains', x.fnd.R, l)) { const c = { t: 'alg', n: 'contains', a: [x.fnd.c, x.fnd.x], ty: BOOL, line: l }; return o.s === '!=' ? c : { t: 'un', op: '!', e: c, ty: BOOL, line: l }; }
    return { t: 'bin', op: o.s, a: A.i, b: B.i, ty: BOOL, line: l };
  };
  const vecEq = (o, a, b) => { // v == w
    const l = o.line; if (!/^[!=]=$/.test(o.s)) bad('usporedba vectora operatorom ' + o.s + ' se ne prevodi', l);
    if (to === 'py' || to === 'cpp' || to === 'java' && !isSt(a.ty.el)) return { t: 'bin', op: o.s, a, b, ty: BOOL, line: l }; if (isSt(a.ty.el)) bad('strukture se ne mogu usporediti operatorom ==', l);
    const e = help(null, { c: a, lo: zero(l), hi: lenOf(a, l), lo0: true, full: true }, l, { n: 'jednaki', ret: 'bool', b: 'if (a.size() != b.size()) return false; FOR if (a[i] != b[i]) return false; return true;', p: ['const ' + tyS(clean(a.ty)) + ' &b'], x: [b] });
    return o.s === '==' ? e : { t: 'un', op: '!', e, ty: BOOL, line: l };
  };
  const itAt = (e, l) => { // *it
    const q = strip(e), C = q.ty.it; if (!C) bad('iterator nije postavljen na element (iterator kao parametar funkcije se ne prevodi)', l);
    if (q.t === 'call' && q.mx && hasN(q.mx.n, q.mx.R, l)) return { t: 'alg', n: q.mx.n, a: [C], ty: elOf(C), line: l };
    const i = noIt(q); return { t: 'idx', a: clone(C), i: q.ty.rev ? addE(addE(lenOf(C, l), numE(1), l, '-'), i, l, '-') : i, ty: elOf(C), line: l };
  };
  const pairT = (a, b) => { const nm = 'Par_' + tKey(a) + '_' + tKey(b); if (!P.structs.has(nm)) { const S = { name: nm, fields: [], pr: true }; S.fields.push({ name: 'first', type: a, init: null, st: S }, { name: 'second', type: b, init: null, st: S }); P.structs.set(nm, S); if (!run) P.items.push({ t: 'struct', S, com: [], blank: true }); } return ty('struct', 0, { s: nm }); };
  // n-torka: struktura s članovima e0, e1, …
  const tupT = L => { if (L.length === 2) return pairT(...L); const nm = 'Ntorka_' + L.map(tKey).join('_'); if (!P.structs.has(nm)) { const S = { name: nm, fields: [], pr: true }; L.forEach((type, k) => S.fields.push({ name: 'e' + k, type, init: null, st: S })); P.structs.set(nm, S); if (!run) P.items.push({ t: 'struct', S, com: [], blank: true }); } return ty('struct', 0, { s: nm }); };
  const isPr = t => isSt(t) && !isPtr(t) && !isArr(t) && !!(P.structs.get(t.s) || {}).pr;
  const gt = () => { if (is('>>')) T[i] = { ...T[i], s: '>', pos: T[i].pos + 1 }; else need('>'); };
  const vecT = cn => {
    const o = T[i++], l = o.line; need('<'); const el = stars(base()); delete el.cn; let t;
    if (el.k === 'auto' || el.k === 'void') bad('nepoznat tip elementa', l);
    if (o.s === 'array') { need(','); const n = bin(8); gt(); t = isArr(el) ? { ...el, d: [n, ...el.d], cn } : { ...el, d: [n], cn, sa: true }; }
    else if (o.s === 'pair') { need(','); const b = stars(base()); delete b.cn; gt(); t = { ...pairT(el, b), cn }; }
    else if (o.s === 'tuple') { const L = [el]; while (eat(',')) { const b = stars(base()); delete b.cn; L.push(b); } gt(); t = { ...tupT(L), cn }; }
    else { gt(); if (isArr(el)) bad('vector elemenata tipa array se ne prevodi', l); t = ty('vec', 0, { el, cn }); P.uses.add('vector'); }
    if (is('::')) { i++; const n = ident(); if (/iterator$/.test(n)) return run ? ty('unk') : IT(null, /^reverse/.test(n) ? { rev: true } : {}); if (n === 'size_type') return { ...INT }; if (n === 'value_type') return { ...elem(t) }; bad('::' + n + ' se ne prevodi', l); }
    while (eat('const')) t.cn = true;
    return t;
  };
  const isVT = (o = 0) => tk(o).k === 'id' && /^(vector|array|pair|tuple)$/.test(tk(o).s) && is('<', o + 1) && !lookup(tk(o).s);
  // { … } prema tipu
  const typI = (e, t) => {
    if (!e || !t) return e; const q = strip(e); if (q.t !== 'init') return e;
    if (isV(t)) return { t: 'vlit', v: q.v.map(x => typI(x, t.el)), ty: clean(t), line: q.line };
    if (isSt(t)) { const S = P.structs.get(t.s); if (q.v.length === 1 && strip(q.v[0]).t === 'num' && strip(q.v[0]).s === '0' && S.fields && S.fields[0] && S.fields[0].type.k === 'string' && !isPtr(S.fields[0].type)) return { ...q, v: [], ty: clean(t) }; return { ...q, v: q.v.map((x, k) => (S.fields && S.fields[k] ? typI(x, S.fields[k].type) : x)), ty: clean(t) }; }
    if (isArr(t)) return { ...q, v: q.v.map(x => typI(x, elem(t))) };
    return e;
  };
  // vector<int> v(3, 7), v(w), v(a, a + n)
  const vecC = (t, a, l) => {
    const t0 = clean(t); if (!a.length) return { t: 'vlit', v: [], ty: t0, line: l };
    if (a.length === 1 && isV(a[0].ty)) return a[0]; if (a.length === 1 && a[0].t === 'init') return typI(a[0], t);
    if (a.length === 2 && (a[0].ty.it !== undefined || isPtr(a[0].ty) || isArr(a[0].ty))) {
      const R = range(a, l, 'vector'); if (R.full && isV(R.c.ty) && !R.rev) return R.c; if (R.rev) { const r = help('obrnuta_kopija', { ...R, rev: false }, l); return r; }
      if (to === 'pseudo' || to === 'java' && !isV(R.c.ty) || to === 'cpp' || isOb(elOf(R.c)) && !/^(py|c)$/.test(to) || R.c.ty.k === 'string' && !isV(R.c.ty) && !isArr(R.c.ty)) return help('dio', R, l);
      return { t: 'vsub', a: [R.c, R.lo, R.hi], full: R.full, ty: t0, line: l };
    }
    return { t: 'vfill', n: a[0], b: a[1] ? typI(a[1], t.el) : null, ty: t0, line: l };
  };
  const vm = (n, e, a, l, x) => ({ t: 'vm', op: n, e, a, ty: VOID, line: l, ...x });
  const vecM = (e, n, a, l) => {
    const V = isV(e.ty), el = elOf(e), A = k => (a[k] ? typI(a[k], el) : bad('.' + n + ' traži vrijednost', l));
    if (n === 'size' || n === 'length') return { ...clone(lenOf(e, l)), ty: INT }; if (n === 'empty') return { t: 'bin', op: '==', a: lenOf(e, l), b: zero(l), ty: BOOL, line: l };
    if (n === 'begin' || n === 'cbegin') return { ...zero(l), ty: IT(e) }; if (n === 'end' || n === 'cend') return { ...clone(lenOf(e, l)), ty: IT(e) };
    if (n === 'rbegin' || n === 'crbegin') return { ...zero(l), ty: IT(e, { rev: true }) }; if (n === 'rend' || n === 'crend') return { ...clone(lenOf(e, l)), ty: IT(e, { rev: true }) };
    if (n === 'at') return { t: 'idx', a: e, i: a[0], ty: el, line: l }; if (n === 'front') return { t: 'idx', a: e, i: zero(l), ty: el, line: l };
    if (n === 'back') return { t: 'idx', a: e, i: addE(lenOf(e, l), numE(1), l, '-'), ty: el, line: l };
    if (n === 'fill') return { t: 'algS', n: 'fill', R: { c: e, lo: zero(l), hi: lenOf(e, l), full: true }, x: [a[0]], ty: VOID, line: l };
    if (n === 'swap') return { t: 'swap', a: [e, a[0]], ty: VOID, line: l };
    if (!V) return bad('.' + n + '() se ne prevodi', l);
    const ix = x => { const q = toIt(x, l); if (kE(q.c) !== kE(e)) bad('iterator ne pripada tom vectoru', l); return q.i; };
    if (n === 'push_back') return vm('push', e, [A(0)], l); if (n === 'emplace_back') return vm('push', e, [a.length === 1 ? A(0) : typI({ t: 'init', v: a, ty: VOID, line: l }, el)], l);
    if (n === 'pop_back') return vm('pop', e, [], l); if (n === 'clear') return vm('clear', e, [], l); if (/^(reserve|shrink_to_fit)$/.test(n)) return vm('none', e, [], l);
    if (n === 'resize') return vm('resize', e, a[1] ? [a[0], A(1)] : [a[0]], l);
    if (n === 'assign') return { t: 'asg', op: '=', a: e, b: vecC(e.ty, a, l), ty: e.ty, line: l };
    if (n === 'insert' || n === 'emplace') {
      const k = ix(a[0]), r = { ty: IT(e), k }; if (a.length === 2 && !(a[1].t === 'init' && (!isSt(el) && !isV(el) || isSt(el) && a[1].v.length && a[1].v.every(z => z.t === 'init' && !(q => isV(q) || isSt(q))(((P.structs.get(el.s) || {}).fields || [{ type: INT }])[0].type) || z.ty && isSt(z.ty) && z.ty.s === el.s)))) return { ...vm('insert', e, [k, typI(a[1], el)], l), ...r };
      const src = a.length === 2 ? typI(a[1], e.ty) : vecC(e.ty, a.slice(1), l); return { ...vm('insertR', e, [k, src], l), ...r };
    }
    if (n === 'erase') {
      if (a.length === 1) { const k = ix(a[0]); return { ...vm('erase', e, [k], l), ty: IT(e), k }; }
      const q = strip(a[0]), hi = ix(a[1]);
      if (q.t === 'call' && q.rem && isLen(hi, e) && kE(q.ty.it) === kE(e)) { if (q.rem.full && hasN('remif', q.rem.R, l)) return vm('remif', e, q.rem.x ? [q.rem.x] : [], l, q.rem.lam ? { lam: q.rem.lam, ...pc(q.rem.lam, el, l) } : {}); }
      const lo = ix(a[0]); if (isLen(hi, e)) return { ...vm('resize', e, [lo], l), ty: IT(e), k: lo };
      return { ...vm('eraseR', e, [lo, hi], l), ty: IT(e), k: lo };
    }
    return bad('.' + n + '() se ne prevodi', l);
  };
  const range = (a, l, w) => {
    const p = toIt(a[0], l), q = toIt(a[1], l); if (kE(p.c) !== kE(q.c)) bad(w + ': početak i kraj nisu iz istog polja', l);
    const z = strip(p.i), lo0 = z.t === 'num' && z.v === 0; return { c: p.c, lo: p.i, hi: q.i, lo0, full: lo0 && !isPtr(p.c.ty) && isLen(q.i, p.c), rev: p.rev };
  };
  /* ----- lambde ----- */
  let lamT = null;
  const lambda = l => {
    const caps = {}; let all = null; while (!is(']')) { if (eat('&')) { if (tk().k === 'id') caps[ident()] = '&'; else all = '&'; } else if (eat('=')) all = '='; else caps[ident()] = '='; if (!eat(',')) break; } need(']');
    const ps = [], p0 = i; scopes.push(new Map()); const lt = lamT;
    if (eat('(')) { while (!is(')')) { let t = stars(base()); if (eat('&')) t.ref = true; if (t.k === 'auto') { if (!lt) bad('lambda: zapiši tip parametra umjesto auto', l); t = { ...clean(lt), p: lt.p + t.p, ref: t.ref, cn: t.cn }; } if (t.ref && t.cn) t.ref = false; ps.push(declare(ident(), t, { param: true })); if (!eat(',')) break; } need(')'); }
    const p1 = i; eat('mutable'); let ret = null; if (eat('->')) ret = clean(stars(base()));
    const c0 = cur, b0 = i, F = { name: 'lambda', ret: ret || ty('auto'), params: ps, lam: true }; cur = F; const b = block(); cur = c0; scopes.pop();
    let e = b.length === 1 && b[0].t === 'return' && b[0].e ? b[0].e : null;
    if (!ret) { walkS(b, s => { if (s.t === 'return' && s.e && (!ret || ret.k === 'null')) ret = eTy(s.e.ty); }, () => {}); if (!ret) ret = VOID; }
    if (e && strip(e).ty.k !== ret.k && !isPtr(ret)) e = { t: 'cast', e, ty: ret, line: l };
    return { t: 'lam', ps, b, e, ret, caps, all, toks: { p: T.slice(p0 + 1, p1 - 1), b: T.slice(b0, i) }, ty: ty('lam'), line: l };
  };
  // varijable izvan lambde koje se u njoj koriste
  const outer = L => { if (!L || L.t !== 'lam') return L && L.t === 'id' && L.s.lam ? L.s.caps : []; const own = new Set(L.ps), r = new Set(); walkS(L.b, s => { if (s.t === 'decl') s.items.forEach(q => own.add(q.s)); }, () => {}); walkS(L.b, () => {}, e => { if (e.t === 'id' && !own.has(e.s) && !e.s.glob) r.add(e.s); }); return [...r]; };
  const fnName = n => { const all = t => t.some(z => z.k === 'id' && z.s === n); let k = 2; const n0 = n; while (P.fns.has(n) || all(T0) || lookup(n)) n = n0 + k++; return n; };
  const chgIn = (b, s) => { let r = false; const rt = e => { e = strip(e); while (e && /^(idx|mem)$/.test(e.t)) e = strip(e.t === 'idx' ? e.a : e.e); return e && e.t === 'id' && e.s === s; }; walkS(b, z => { if (z.t === 'in') z.a.forEach(q => { if (rt(q.e)) r = true; }); }, e => { if (e.t === 'asg' && rt(e.a) || /^(pre|post)$/.test(e.t) && rt(e.e) || e.t === 'vm' && rt(e.e) || e.t === 'swap' && e.a.some(rt) || e.t === 'alg' && /^(sort|reverse)$/.test(e.n) && rt(e.a[0]) || e.t === 'call' && e.a.some((q, k) => e.f.params[k] && e.f.params[k].type.ref && rt(q))) r = true; }); return r; };
  const capPar = (s, b, taken) => { const t = isArr(s.type) ? { ...elem(s.type), p: s.type.p + s.type.d.length } : { ...s.type }; if (t.it !== undefined) bad('iterator unutar lambde se ne prevodi', null); if (isArr(s.type) && s.type.d.length > 1) bad('višedimenzionalno polje unutar lambde se ne prevodi', null); delete t.d; t.cn = false; t.ref = !isPtr(t) && chgIn(b, s); return { name: taken.has(s.name) ? s.name + '_' : s.name, type: t, param: true }; };
  const reId = (b, map) => walkS(b, () => {}, e => { if (e.t === 'id' && map.has(e.s)) { e.s = map.get(e.s); e.ty = isArr(e.ty) ? e.s.type : e.ty; } });
  // lambda → obična funkcija (uhvaćene varijable su dodatni parametri)
  const lift = (L, n) => {
    if (L.f) return L; const cs = outer(L), own = new Set(L.ps.map(p => p.name)), np = cs.map(s => capPar(s, L.b, own)); reId(L.b, new Map(cs.map((s, k) => [s, np[k]])));
    const f = { name: fnName(n), ret: L.ret, params: [...L.ps, ...np], body: L.b, main: false }; L.f = f; L.cs = cs; f.gen = true; P.fns.set(f.name, f); P.items.push({ t: 'fn', f, com: [], blank: true }); return L;
  };
  const idE = s => ({ t: 'id', s, ty: s.type });
  // primjena uvjeta (lambda, imenovana lambda ili funkcija) na argumente
  const app = (p, a, l) => {
    if (p.t === 'id' && p.s.lam) return { t: 'call', f: p.s.lam, a: [...a, ...p.s.caps.map(idE)], ty: p.s.lam.ret, line: l };
    if (p.t === 'fref') return { t: 'call', f: p.f, a, ty: p.f.ret, line: l };
    if (p.t !== 'lam') return bad('očekuje se funkcija ili lambda', l);
    if (!p.e || p.f) { lift(p, 'uvjet'); return { t: 'call', f: p.f, a: [...a, ...p.cs.map(idE)], ty: p.f.ret, line: l }; }
    return { ...subst(p.e, new Map(p.ps.map((s, k) => { const x = a[k]; return [s, x.ty.k !== s.type.k && isNum(s.type) && isNum(x.ty) ? { t: 'cast', e: x, ty: clean(s.type) } : x]; }))), line: l };
  };
  const pc = (L, el, l) => { if (L.t === 'lam' && L.e && !L.f) return { ps: L.ps, c: L.e }; const s = { name: 'x', type: clean(el) }; return { ps: [s], c: app(L, [idE(s)], l) }; };
  // jezik ima gotovu naredbu za algoritam nad tim rasponom
  const hasN = (n, R, l) => {
    const el = elOf(R.c), V = isV(R.c.ty), num = isNum(el), nc = !R.lam || !outer(R.lam).length, lm = !R.lam || R.lam.t === 'fref' || !!R.lam.e, simple = num || el.k === 'string' && !isPtr(el);
    if (to === 'cpp') return /^(sort|reverse)$/.test(n) && nc; if (elOf(R.c) === CHR && !V && !isArr(R.c.ty)) return false;
    if (n === 'contains') return R.full && simple && (to === 'py' || to === 'js' || to === 'cs' && V || to === 'java' && V);
    if (n === 'max' || n === 'min') return !R.lam && (to === 'py' && simple && (V || isArr(R.c.ty)) || R.full && (to === 'js' && num && el.k !== 'char' || to === 'java' && V && simple || to === 'cs' && num));
    if (n === 'accumulate') return num && el.k !== 'char' && el.k !== 'bool' && (to === 'py' || R.full && /^(js|cs)$/.test(to));
    if (n === 'count') return simple && (to === 'py' || R.full && (/^(js|cs)$/.test(to) || to === 'java' && V));
    if (/^(count_if|all_of|any_of|none_of)$/.test(n)) return lm && (to === 'py' || R.full && (/^(js|cs)$/.test(to) || to === 'java' && V && nc));
    if (n === 'remif') return V && lm && simple | isSt(el) && (to === 'py' || to === 'js' || to === 'cs' || to === 'java' && nc);
    if (n === 'reverse') return to === 'py' || R.full && (to === 'js' || to === 'cs' || to === 'java' && V || to === 'pseudo' && V);
    if (n === 'sort') {
            if (to === 'py') return lm; if (to === 'pseudo') return R.lo0 && nc; if (to === 'c') return nc; if (!lm) return false;
      if (to === 'java') return V || !R.lam || !isNum(el); if (to === 'cs') return R.full || V && !R.lam || !R.lam && num; return R.full;
    }
    return false;
  };
  /* ----- pomoćne funkcije napisane u C++-u ----- */
  let PRED = null; const HC = new Map();
  const HS = {
    count: { n: 'prebroji', r: 'int', x: 1, b: 'int br = 0; FOR if (a[i] == x) br++; return br;' }, count_if: { n: 'prebroji_ako', r: 'int', b: 'int br = 0; FOR if (zb_p(a[i])) br++; return br;' },
    find: { n: 'pronadi', r: 'int', x: 1, b: 'FOR if (a[i] == x) return i; return HI;' }, find_if: { n: 'pronadi_ako', r: 'int', b: 'FOR if (zb_p(a[i])) return i; return HI;' }, find_if_not: { n: 'pronadi_ako_nije', r: 'int', b: 'FOR if (!zb_p(a[i])) return i; return HI;' },
    all_of: { n: 'svi', r: 'bool', b: 'FOR if (!zb_p(a[i])) return false; return true;' }, any_of: { n: 'postoji', r: 'bool', b: 'FOR if (zb_p(a[i])) return true; return false;' }, none_of: { n: 'nijedan', r: 'bool', b: 'FOR if (zb_p(a[i])) return false; return true;' },
    max_element: { n: 'mjesto_najveceg', r: 'int', b: 'int m = LO; for (int i = LO + 1; i < HI; i++) if (LT(a[m], a[i])) m = i; return m;' }, min_element: { n: 'mjesto_najmanjeg', r: 'int', b: 'int m = LO; for (int i = LO + 1; i < HI; i++) if (LT(a[i], a[m])) m = i; return m;' },
    lower_bound: { n: 'donja_granica', r: 'int', x: 1, b: 'int l = LO, d = HI; while (l < d) { int m = (l + d) / 2; if (LT(a[m], x)) l = m + 1; else d = m; } return l;' },
    upper_bound: { n: 'gornja_granica', r: 'int', x: 1, b: 'int l = LO, d = HI; while (l < d) { int m = (l + d) / 2; if (LT(x, a[m])) d = m; else l = m + 1; } return l;' },
    binary_search: { n: 'binarno_trazi', r: 'bool', x: 1, b: 'int l = LO, d = HI - 1; while (l <= d) { int m = (l + d) / 2; if (LT(a[m], x)) l = m + 1; else if (LT(x, a[m])) d = m - 1; else return true; } return false;' },
    unique: { n: 'izbaci_ponovljene', r: 'int', b: 'int k = LO; FOR if (i == LO || a[i] != a[k - 1]) { a[k] = a[i]; k++; } return k;' },
    remove: { n: 'izbaci_jednake', r: 'int', x: 1, b: 'int k = LO; FOR if (a[i] != x) { a[k] = a[i]; k++; } return k;' }, remove_if: { n: 'izbaci_ako', r: 'int', b: 'int k = LO; FOR if (!zb_p(a[i])) { a[k] = a[i]; k++; } return k;' },
    is_sorted: { n: 'sortirano', r: 'bool', b: 'for (int i = LO + 1; i < HI; i++) if (LT(a[i], a[i - 1])) return false; return true;' },
    __zbmaxl: { n: 'mjesto_zadnjeg_najveceg', r: 'int', b: 'int m = LO; for (int i = LO + 1; i < HI; i++) if (!(LT(a[i], a[m]))) m = i; return m;' },
    adjacent_find: { n: 'susjedni_jednaki', r: 'int', b: 'for (int i = LO; i < HI - 1; i++) if (a[i] == a[i + 1]) return i; return HI;' },
    reverse: { n: 'okreni', r: 'void', b: 'int l = LO, d = HI - 1; while (l < d) { E t = a[l]; a[l] = a[d]; a[d] = t; l++; d--; }' },
    sort: { n: 'sortiraj_umetanjem', r: 'void', b: 'for (int i = LO + 1; i < HI; i++) { E x = a[i]; int j = i - 1; while (j >= LO && LT(x, a[j])) { a[j + 1] = a[j]; j--; } a[j + 1] = x; }' },
    next_permutation: { n: 'sljedeca_permutacija', r: 'bool', b: 'int i = HI - 2; while (i >= LO && !(LT(a[i], a[i + 1]))) i--; if (i >= LO) { int j = HI - 1; while (!(LT(a[i], a[j]))) j--; E t = a[i]; a[i] = a[j]; a[j] = t; } int l = i + 1, d = HI - 1; while (l < d) { E t = a[l]; a[l] = a[d]; a[d] = t; l++; d--; } return i >= LO;' },
    prev_permutation: { n: 'prethodna_permutacija', r: 'bool', b: 'int i = HI - 2; while (i >= LO && !(LT(a[i + 1], a[i]))) i--; if (i >= LO) { int j = HI - 1; while (!(LT(a[j], a[i]))) j--; E t = a[i]; a[i] = a[j]; a[j] = t; } int l = i + 1, d = HI - 1; while (l < d) { E t = a[l]; a[l] = a[d]; a[d] = t; l++; d--; } return i >= LO;' },
    dio: { n: 'dio', r: 'vector<E>', b: 'vector<E> r; FOR r.push_back(a[i]); return r;' }, obrnuta_kopija: { n: 'obrnuta_kopija', r: 'vector<E>', b: 'vector<E> r; for (int i = HI - 1; i >= LO; i--) r.push_back(a[i]); return r;' },
    partition: { n: 'podijeli', r: 'int', b: 'int k = LO; FOR if (zb_p(a[i])) { E t = a[i]; for (int j = i; j > k; j--) a[j] = a[j - 1]; a[k] = t; k++; } return k;' }
  };
  const help = (n, R, l, o = {}) => {
    const H = HS[n], C = R.c, ct = C.ty, V = isV(ct), S = ct.k === 'string' && !isPtr(ct) && !isArr(ct), el = clean(elOf(C)), whole = R.full && (V || S);
    if (isArr(ct) && ct.d.length > 1) bad(n + ' nad poljem s više dimenzija se ne prevodi', l);
    const LO = whole || R.lo0 ? '0' : 'od', HI = whole ? 'a.size()' : R.lo0 ? 'n' : 'ispred', E = tyS(el), lam = R.lam;
    const lt = (x, y) => (lam ? 'zb_p(' + x + ', ' + y + ')' : pairLt(el, x, y) || x + ' < ' + y);
    let ret = o.ret || H.r, B = o.b || H.b; const back = to === 'pseudo' && S && ret === 'void'; if (back) { ret = 'string'; if (n !== 'reverse' || !R.full) B += ' return a;'; else B = 'string r = ""; for (int i = HI - 1; i >= 0; i--) r += a[i]; return r;'; }
    B = B.replace(/LT\((\w+(?:\[[^\]]*\])?), (\w+(?:\[[^\]]*\])?)\)/g, (m, x, y) => lt(x, y)).replace(/\bFOR\b/g, 'for (int i = LO; i < HI; i++)').replace(/\bLO \+ 1\b/g, LO === '0' ? '1' : 'od + 1').replace(/ >= LO\b/g, ' >= ' + LO).replace(/\bLO\b/g, LO).replace(/\bHI\b/g, HI).replace(/\bE\b/g, E); ret = ret.replace(/\bE\b/g, E);
    const key = lam ? null : [n, (o.p || []).join(),tyS(clean({ ...ct, p: isArr(ct) ? ct.p + 1 : ct.p })), LO, HI, ret, B].join('|'); let f = key && HC.get(key); const cs = lam ? (lam.t === 'lam' && lam.e && !lam.f ? outer(lam) : []) : [];
    if (lam && !(lam.t === 'lam' && lam.e)) { if (lam.t === 'lam') { lift(lam, 'uvjet'); cs.push(...lam.cs); } else if (lam.t === 'id') cs.push(...lam.s.caps); }
    if (!f) {
      const nm = fnName(o.n || H.n), RS = new Set(['a', 'n', 'od', 'ispred', 'x', 'i', 'j', 'k', 'm', 'br', 's', 'p', 'l', 'd', 't', 'r']), np = cs.map(s => capPar(s, [], RS));
      const src0 = ret + ' ' + nm + '(' + [V || S ? tyS(clean(ct)) + (back ? ' a' : ' &a') : E + ' *a', ...(whole ? [] : R.lo0 ? ['int n'] : ['int od', 'int ispred']), ...(H.x ? [(el.k === 'vec' ? '' : '') + E + ' x'] : []), ...(o.p || [])].join(', ') + ') { ' + B + ' }';
      const toks = lex(src0); toks.forEach(t => { t.line = l; t.com = []; t.blank = false; }); toks[0].blank = true;
      const p0 = PRED; PRED = lam; const st0 = P.items.length; inCtx(toks, () => { ED = []; top(); }); PRED = p0;
      f = P.fns.get(nm); f.gen = true; if (V && !/a\[[^\]]*\] = /.test(B)) { f.params[0].type.ro = true; f.params[0].type.ref = false; } else if (S && !/a\[[^\]]*\] = |swap|reverse/.test(B)) f.params[0].type.ref = false; if (cs.length) { f.params.push(...np); reId(f.body, new Map(cs.map((s, k) => [s, np[k]]))); } if (key) HC.set(key, f);
    }
    const a = [clone(C), ...(whole ? [] : R.lo0 ? [R.hi] : [R.lo, R.hi]), ...(o.x || []), ...cs.map(idE)], r = { t: 'call', f, a, ty: f.ret, line: l }; return back ? { t: 'asg', op: '=', a: clone(C), b: r, ty: C.ty, line: l } : r;
  };
  // usporedba parova član po član
  const pairLt = (el, x, y) => { if (!isSt(el) || !P.structs.get(el.s).pr) return isSt(el) ? bad('struktura ' + P.structs.get(el.s).name + ' nema usporedbu <; zadaj funkciju usporedbe') : null; const N = P.structs.get(el.s).fields, go = k => { const f = N[k].name, a = x + '.' + f, b = y + '.' + f, l = pairLt(N[k].type, a, b) || a + ' < ' + b; return k === N.length - 1 ? l : '(' + l + ' || (' + pairEq(N[k].type, a, b) + ' && ' + go(k + 1) + '))'; }; return go(0); };
  const pairEq = (t, a, b) => (isSt(t) ? P.structs.get(t.s).fields.map(f => pairEq(f.type, a + '.' + f.name, b + '.' + f.name)).join(' && ') : a + ' == ' + b);
  const ALE = /^(sort|stable_sort|partial_sort|reverse|min_element|max_element|count|count_if|find|find_if|find_if_not|accumulate|unique|remove|remove_if|binary_search|lower_bound|upper_bound|next_permutation|prev_permutation|all_of|any_of|none_of|is_sorted|adjacent_find|partition|stable_partition|nth_element|__zbmaxl|equal|inner_product|includes|is_permutation|distance|next|prev|begin|end|size)$/;
  const ALS = /^(for_each|fill|fill_n|iota|copy|copy_if|copy_n|transform|replace|replace_if|partial_sum|adjacent_difference|merge|rotate|generate|set_union|set_intersection|set_difference|set_symmetric_difference|swap_ranges)$/;
  const alg = (n, l) => { // iza (
    const a = []; const lt0 = lamT; while (!is(')')) { if (a.length === 1 || a.length === 2) { const t = a[0].ty; if (t.it) lamT = elOf(t.it); else if (isArr(t) || isPtr(t)) lamT = elem(t); } a.push(is('{') ? initList() : asg()); if (!eat(',')) break; } lamT = lt0; need(')');
    if (n === 'distance') return itBin({ s: '-', line: l }, a[1], a[0]); if (n === 'next' || n === 'prev') { const q = toIt(a[0], l); return itBin({ s: n === 'next' ? '+' : '-', line: l }, { ...q.i, ty: IT(q.c) }, a[1] || numE(1)); }
    if (/^(begin|end|size)$/.test(n)) { if (isV(a[0].ty) || a[0].ty.k === 'string' && !isPtr(a[0].ty)) return vecM(a[0], n, [], l); return n === 'size' ? clone(lenOf(a[0], l)) : { ...(n === 'begin' ? zero(l) : clone(lenOf(a[0], l))), ty: IT(a[0]) }; }
    if (n === 'copy_n' || n === 'fill_n') { const q = toIt(a[0], l); a.splice(1, 1, { ...addE(q.i, a[1], l), ty: IT(q.c) }); a[0] = { ...q.i, ty: IT(q.c) }; n = n.slice(0, -2); }
    if (n === 'partial_sort' || n === 'nth_element') { a.splice(1, 1); n = 'sort'; } if (n === 'stable_sort') n = 'sort'; if (n === 'stable_partition') n = 'partition';
    if (n === 'rotate') { const m = a.splice(1, 1)[0]; const R = range(a, l, n); return { t: 'algS', n, R, x: [toIt(m, l).i], ty: VOID, line: l }; }
    if (a.length < 2) bad(n + ': očekuju se početak i kraj', l);
    let R = range(a, l, n); const x = a.slice(2), el = elOf(R.c), fn = e => { if (!e || !(e.t === 'lam' || e.t === 'fref' || e.t === 'id' && e.s.lam)) return null; if (e.t === 'id' && !e.s.caps.length) return { t: 'fref', f: e.s.lam, ty: e.ty }; if (e.t === 'lam' && !e.e && !outer(e).length) { lift(e, 'uvjet'); return { t: 'fref', f: e.f, ty: e.ty }; } return e; }, I = e => ({ ...e, ty: IT(R.c) });
    if (R.rev) { if (n !== 'sort' || x.length) bad(n + ' od kraja prema početku (rbegin) se ne prevodi', l); R = { ...R, rev: false, lam: gr(el, '>', l) }; }
    if (ALS.test(n)) return { t: 'algS', n, R, x, ty: VOID, line: l };
    if (n === 'sort') { if (x[0]) R.lam = fn(x[0]) || bad('sort: treći argument mora biti funkcija usporedbe', l); else if (!R.lam && isV(el) && !/^(py|pseudo|cpp)$/.test(to)) {
        const c = { t: 'id', s: { name: 'a', type: el }, ty: el }, L = pairLt(el.el, 'a[i]', 'b[i]') || 'a[i] < b[i]', h = help(null, { c, lo: zero(l), hi: lenOf(c, l), lo0: true, full: true }, l, { n: 'manji_red', ret: 'bool', b: 'for (int i = 0; i < a.size() && i < b.size(); i++) if (a[i] != b[i]) return ' + L + '; return a.size() < b.size();', p: ['const ' + tyS(clean(el)) + ' &b'], x: [c] }); R.lam = { t: 'fref', f: h.f, ty: ty('lam') };
      } else if (!R.lam && isSt(el)) { pairLt(el, 'a', 'b'); R.lam = lamS(el, pairLt(el, 'a', 'b'), l); } if (!hasN('sort', R, l)) return help('sort', R, l); if (/^(pseudo|cpp)$/.test(to) && R.lam && R.lam.t === 'lam') lift(R.lam, 'manje'); let ps = null, c = null; if (R.lam) { ps = R.lam.t === 'lam' && !R.lam.f ? R.lam.ps : ['a', 'b'].map(z => ({ name: z, type: clean(el) })); c = R.lam.t === 'lam' && !R.lam.f ? R.lam.e : app(R.lam, ps.map(idE), l); } return { t: 'alg', n, a: [R.c, R.lo, R.hi], full: R.full, lo0: R.lo0, lam: R.lam, ps, c, ty: VOID, line: l }; }
    if (n === 'reverse') return hasN(n, R, l) ? { t: 'alg', n, a: [R.c, R.lo, R.hi], full: R.full, lo0: R.lo0, ty: VOID, line: l } : help(n, R, l);
    if (n === '__zbmaxl') { R.lam = fn(x[0]); const h = help(n, R, l); h.ty = IT(R.c); return h; }
    if (/^(equal|inner_product|includes|is_permutation)$/.test(n)) {
      // drugi raspon: b (cijeli) ili b od mjesta od2, uz ispred2 kad je zadan i kraj
      const q = toIt(x[0], l), ct2 = q.c.ty, V2 = isV(ct2) || ct2.k === 'string' && !isPtr(ct2) && !isArr(ct2), E2 = tyS(clean(elOf(q.c))), end2 = n === 'includes' || x[1] && x[1].ty.it !== undefined || x[1] && n !== 'inner_product' && (isArr(x[1].ty) || isPtr(x[1].ty)), R2 = end2 ? range(x.slice(0, 2), l, n) : null, z2 = strip(q.i), l0 = z2.t === 'num' && z2.v === 0;
      if (q.rev && !V2) bad(n + ' od kraja prema početku (rbegin) se ne prevodi', l);
      const p = [V2 ? 'const ' + tyS(clean(ct2)) + ' &b' : E2 + ' *b'], X = [clone(q.c)], rest = x.slice(end2 ? 2 : 1); let o2 = ''; if (!l0) { p.push('int od2'); X.push(q.i); o2 = 'od2'; }
      let hi2 = null; if (end2) { if (V2 && R2.full) hi2 = 'b.size()'; else { p.push('int ispred2'); X.push(R2.hi); hi2 = 'ispred2'; } }
      const sh = R.lo0 ? (o2 ? 'i + od2' : 'i') : o2 ? 'i - od + od2' : 'i - od', B2 = q.rev ? 'b[b.size() - 1 - ' + (sh === 'i' ? 'i' : '(' + sh + ')') + ']' : 'b[' + sh + ']';
      if (n === 'inner_product') { const t = eTy(rest[0].ty), z = strip(rest[0]), lit = z.t === 'num', S = tyS(t); if (rest[1]) bad('inner_product s vlastitim funkcijama se ne prevodi', l); return help(null, R, l, { n: 'skalarni_umnozak', ret: S, b: S + ' s = ' + (lit ? z.s : 'p') + '; FOR s = s + a[i] * ' + B2 + '; return s;', p: lit ? p : [...p, S + ' p'], x: lit ? X : [...X, rest[0]] }); }
      R.lam = fn(rest[0]); const eqv = (a, b) => (R.lam ? 'zb_p(' + a + ', ' + b + ')' : isSt(el) ? pairEq(el, a, b) : a + ' == ' + b);
      if (n === 'equal') return help(null, R, l, { n: 'jednaki', ret: 'bool', b: (hi2 ? 'if (HI' + (R.lo0 ? '' : ' - od') + ' != ' + hi2 + (o2 ? ' - od2' : '') + ') return false; ' : '') + 'FOR if (!(' + eqv('a[i]', B2) + ')) return false; return true;', p, x: X });
      if (n === 'is_permutation') { if (R.lam) bad('is_permutation s funkcijom usporedbe se ne prevodi', l); return help(null, R, l, { n: 'isti_elementi', ret: 'bool', b: 'for (int k = LO; k < HI; k++) { int br = 0, br2 = 0; FOR { if (a[i] == a[k]) br++; if (' + B2 + ' == a[k]) br2++; } if (br != br2) return false; } return true;', p, x: X }); }
      const j0 = o2 || '0'; return help(null, R, l, { n: 'sadrzi_sve', ret: 'bool', b: 'int i = LO; for (int j = ' + j0 + '; j < ' + hi2 + '; j++) { while (i < HI && ' + (R.lam ? 'zb_p(a[i], b[j])' : 'a[i] < b[j]') + ') i++; if (i >= HI || ' + (R.lam ? 'zb_p(b[j], a[i])' : 'b[j] < a[i]') + ') return false; i++; } return true;', p, x: X });
    }
    if (n === 'max_element' || n === 'min_element') { R.lam = fn(x[0]); const h = help(n, R, l); h.ty = IT(R.c); if (R.full) h.mx = { n: n.slice(0, 3), R }; return h; }
    if (/^(count_if|find_if|find_if_not|all_of|any_of|none_of|remove_if|partition)$/.test(n)) { R.lam = fn(x[0]) || bad(n + ': treći argument mora biti funkcija ili lambda', l); if (hasN(n, R, l)) return { t: 'alg', n, a: [R.c, R.lo, R.hi], full: R.full, lam: R.lam, ...pc(R.lam, el, l), ty: /_of$/.test(n) ? BOOL : INT, line: l }; const h = help(n, R, l); if (/^(find|remove|partition)/.test(n)) h.ty = IT(R.c); if (n === 'remove_if') h.rem = { full: R.full, R, lam: R.lam }; return h; }
    if (/^(count|find|remove)$/.test(n)) { const v = x[0]; if (n === 'count' && hasN(n, R, l)) return { t: 'alg', n, a: [R.c, R.lo, R.hi, v], full: R.full, ty: INT, line: l }; const h = help(n, R, l, { x: [v] }); if (n !== 'count') h.ty = IT(R.c); if (n === 'find' && R.full) h.fnd = { c: R.c, x: v, R }; if (n === 'remove') h.rem = { full: R.full, R, x: v }; return h; }
    if (/^(lower_bound|upper_bound|binary_search)$/.test(n)) { R.lam = fn(x[1]); const h = help(n, R, l, { x: [x[0]] }); if (n !== 'binary_search') h.ty = IT(R.c); return h; }
    if (/^(next_permutation|prev_permutation|is_sorted)$/.test(n)) { R.lam = fn(x[0]); return help(n, R, l); } if (/^(unique|adjacent_find)$/.test(n)) { const h = help(n, R, l); h.ty = IT(R.c); if (n === 'unique') h.unq = { full: R.full, R }; return h; }
    if (n === 'accumulate') {
      if (!x[0]) bad('accumulate traži početnu vrijednost', l); const t = eTy(x[0].ty), f = fn(x[1]), z = strip(x[0]), lit = /^(num|str)$/.test(z.t);
      if (!f && isNum(t) && t.k === el.k && !!t.lg === !!el.lg && hasN(n, R, l)) return { t: 'alg', n, a: [R.c, R.lo, R.hi, x[0]], full: R.full, ty: t, line: l };
      R.lam = f; const S = tyS(t); return help(null, R, l, { n: 'zbroji', ret: S, b: S + ' s = ' + (lit ? z.s : 'p') + '; for (int i = LO; i < HI; i++) s = ' + (f ? 'zb_p(s, a[i])' : 's + a[i]') + '; return s;', p: lit ? [] : [S + ' p'], x: lit ? [] : [x[0]] });
    }
    return bad(n + ' se ne prevodi', l);
  };
  HS.null = {};
  const lamS = (el, txt, l) => { const tk0 = lex('[](' + tyS(clean(el)) + ' a, ' + tyS(clean(el)) + ' b) { return ' + txt + '; }'); tk0.forEach(t => { t.line = l; }); return inCtx(tk0, () => { i = 1; cur = { params: [], ret: VOID }; return lambda(l); }); };
  const gr = (el, op, l) => lamS(el, pairLt(el, op[0] === '>' ? 'b' : 'a', op[0] === '>' ? 'a' : 'b') || 'a ' + op + ' b', l);
  // naredbe s algoritmima (for_each, fill, copy, transform …) → petlja na istom mjestu
  const topN = new Set();
  const algS = (e, l) => {
    const { n, R, x } = e, C = R.c, el = elOf(C), fn = q => q && (q.t === 'lam' || q.t === 'fref' || q.t === 'id' && q.s.lam) ? q : null, sub = {}, V = isV(C.ty) || isArr(C.ty) || C.ty.k === 'string' && !isPtr(C.ty);
    const run1 = (txt, extra = {}, pr = null) => {
      let toks = typeof txt === 'string' ? lex(txt) : txt; toks = toks.map(t => ({ ...t, line: l, com: [], trail: undefined, blank: false })); if (toks[toks.length - 1].k !== 'eof') toks.push({ k: 'eof', s: '', line: l, com: [], blank: false });
      const o = [T, i, PRED]; scopes.push(new Map()); for (const [k, v] of Object.entries({ zb_a: C, zb_lo: R.lo, zb_hi: R.hi, ...sub, ...extra })) declare(k, v.ty, { sub: v }); T = toks; i = 0; PRED = pr; const b = []; while (tk().k !== 'eof') put(b, stmt()); scopes.pop(); [T, i, PRED] = o; return { t: 'many', b, line: l };
    };
    // ime indeksa koje se ne koristi u toj naredbi
    const used = new Set(); [C, R.lo, R.hi, ...x].forEach(q => q && walkE(q, z => { if (z.t === 'id') used.add(z.s.name); })); x.forEach(q => { if (q && q.t === 'lam') walkS(q.b, s => { if (s.t === 'decl') s.items.forEach(y => used.add(y.s.name)); }, z => { if (z.t === 'id') used.add(z.s.name); }); });
    const nv = L => { const r = L.find(q => !used.has(q) && !lookup(q)) || L[0] + '_' + zb++; used.add(r); return r; }, I = nv(['i', 'j', 'k', 'l', 'm', 'r']), hd = (R.full && !R.lo0 ? '' : '') + 'for (int ' + I + ' = zb_lo; ' + I + ' < zb_hi; ' + I + '++) ', A = 'zb_a[' + I + ']';
    // varijable koje ostaju iza petlje (u istom bloku): svaka naredba dobiva svoje ime
    const tn = b => { let r = b, k = 2; while (used.has(r) || topN.has(r) || lookup(r)) r = b + k++; used.add(r); topN.add(r); return r; };
    // odredište: polje, vector ili back_inserter(v)
    const outp = q => { if (!q) bad(n + ': nedostaje odredište', l); if (q.t === 'bins') { sub.zb_o = q.e; return v => 'zb_o.push_back(' + v + ');'; } const o = toIt(q, l); sub.zb_o = o.c; sub.zb_oi = addE(addE({ t: 'id', s: { name: I, type: INT, zbi: true }, ty: INT }, R.lo, l, '-'), o.i, l); return (v, ix) => 'zb_o[' + (ix || 'zb_oi') + '] = ' + v + ';'; };
    const fixI = b => { walkS(b.b, () => {}, z => { if (z.t === 'id' && z.s.zbi) { const h = b.b.find(s => s.t === 'for'); z.s = h.a.items[0].s; } }); return b; };
    if (n === 'for_each') {
      const f = fn(x[0]) || bad('for_each: treći argument mora biti funkcija ili lambda', l);
      if (f.t === 'lam') {
        let d = 0, lp = false; const B = f.toks.b.map((t, k, L) => { if (t.k === 'id' && /^(for|while|do|switch)$/.test(t.s)) lp = true; if (t.k === 'id' && t.s === 'return' && L[k + 1].s === ';') { if (lp) bad('return unutar petlje u lambdi se ne prevodi', l); return { ...t, s: 'continue' }; } return t; });
        if (R.full) return run1([...lex('for (').slice(0, -1), ...f.toks.p, ...lex(': zb_a)').slice(0, -1), ...B]);
        return run1([...lex(hd + '{').slice(0, -1), ...f.toks.p, ...lex(' = ' + A + ';').slice(0, -1), ...B, ...lex('}')]);
      }
      const v = nv(['x', 'y', 'el']), ref = (f.f || f.s.lam).params[0].type.ref; return R.full ? run1('for (auto ' + (ref ? '&' : '') + v + ' : zb_a) zb_p(' + v + ');', {}, f) : run1(hd + 'zb_p(' + A + ');', {}, f);
    }
    if (n === 'fill') return run1(hd + A + ' = zb_x;', { zb_x: x[0] }); if (n === 'generate') { const f = x[0] && x[0].t === 'lam' && x[0].e && strip(x[0].e); if (f && f.t === 'asg') return run1(hd + '{ zb_s; ' + A + ' = zb_v; }', { zb_s: f, zb_v: f.a }); return run1(hd + A + ' = zb_p();', {}, fn(x[0])); }
    if (n === 'iota') { sub.zb_x = addE(x[0], addE({ t: 'id', s: { name: I, type: INT, zbi: true }, ty: INT }, R.lo, l, '-'), l); return fixI(run1(hd + A + ' = zb_x;')); }
    if (n === 'replace') return run1(hd + 'if (' + A + ' == zb_x) ' + A + ' = zb_y;', { zb_x: x[0], zb_y: x[1] }); if (n === 'replace_if') return run1(hd + 'if (zb_p(' + A + ')) ' + A + ' = zb_y;', { zb_y: x[1] }, fn(x[0]));
    if (n === 'copy') { const o = outp(x[0]); return fixI(run1(hd + o(A))); }
    if (n === 'copy_if') { const o = outp(x[0]), f = fn(x[1]); if (x[0].t === 'bins') return run1(hd + 'if (zb_p(' + A + ')) ' + o(A), {}, f); const k = tn('k'), oi = toIt(x[0], l).i; return run1('int ' + k + ' = zb_o0; ' + hd + 'if (zb_p(' + A + ')) { ' + o(A, k) + ' ' + k + '++; }', { zb_o0: oi }, f); }
    if (n === 'transform') { if (fn(x[1])) { const o = outp(x[0]); return fixI(run1(hd + o('zb_p(' + A + ')'), {}, fn(x[1]))); } const y = toIt(x[0], l), o = outp(x[1]); sub.zb_b = y.c; sub.zb_bi = addE(addE({ t: 'id', s: { name: I, type: INT, zbi: true }, ty: INT }, R.lo, l, '-'), y.i, l); return fixI(run1(hd + o('zb_p(' + A + ', zb_b[zb_bi])'), {}, fn(x[2]) || bad('transform traži funkciju', l))); }
    if (n === 'partial_sum') { const o = outp(x[0]), z = tn('zbroj'); return fixI(run1(tyS(clean(el)) + ' ' + z + ' = 0; ' + hd + '{ ' + z + ' += ' + A + '; ' + o(z) + ' }')); }
    if (n === 'adjacent_difference') { const o = outp(x[0]), z = tn('prije'), t = nv(['t', 'pom', 'tmp']), E = tyS(clean(el)); return fixI(run1(E + ' ' + z + ' = 0; ' + hd + '{ ' + E + ' ' + t + ' = ' + A + '; ' + o(t + ' - ' + z) + ' ' + z + ' = ' + t + '; }')); }
    if (n === 'rotate') { const f = help(null, { ...R, full: false, lo0: false }, l, { n: 'rotiraj', ret: 'void', p: ['int m'], x: [x[0]], b: 'while (m > od) { E t = a[od]; for (int i = od; i < ispred - 1; i++) a[i] = a[i + 1]; a[ispred - 1] = t; m--; }'.replace(/\bE\b/g, tyS(clean(el))) }); return { t: 'expr', e: f, line: l }; }
    if (n === 'swap_ranges') { const o = outp(x[0]); void o; const t = nv(['t', 'pom', 'tmp']); return fixI(run1(hd + '{ ' + tyS(clean(el)) + ' ' + t + ' = ' + A + '; ' + A + ' = zb_o[zb_oi]; zb_o[zb_oi] = ' + t + '; }')); }
    if (/^set_/.test(n)) {
      const b = range(x.slice(0, 2), l, n), bi = x[2], f = fn(x[3]); const p = tn('p'), q = tn('q'), k = bi.t === 'bins' ? '' : tn('r'); let o; if (bi.t === 'bins') { sub.zb_o = bi.e; o = v => 'zb_o.push_back(' + v + '); '; } else { const t = toIt(bi, l); sub.zb_o = t.c; sub.zb_oi = t.i; o = v => 'zb_o[' + k + '] = ' + v + '; ' + k + '++; '; }
      const a1 = 'zb_a[' + p + ']', b1 = 'zb_b[' + q + ']', lt = (u, v) => (f ? 'zb_p(' + u + ', ' + v + ')' : u + ' < ' + v), h1 = p + ' < zb_hi', h2 = q + ' < zb_h2', g1 = p + ' >= zb_hi', g2 = q + ' >= zb_h2';
      const B = n === 'set_intersection' ? 'while (' + h1 + ' && ' + h2 + ') { if (' + lt(a1, b1) + ') ' + p + '++; else if (' + lt(b1, a1) + ') ' + q + '++; else { ' + o(a1) + p + '++; ' + q + '++; } }'
        : n === 'set_difference' ? 'while (' + h1 + ') { if (' + g2 + ' || ' + lt(a1, b1) + ') { ' + o(a1) + p + '++; } else { if (!(' + lt(b1, a1) + ')) ' + p + '++; ' + q + '++; } }'
        : 'while (' + h1 + ' || ' + h2 + ') { if (' + g2 + ' || (' + h1 + ' && ' + lt(a1, b1) + ')) { ' + o(a1) + p + '++; } else if (' + g1 + ' || ' + lt(b1, a1) + ') { ' + o(b1) + q + '++; } else { ' + (n === 'set_union' ? o(a1) : '') + p + '++; ' + q + '++; } }';
      return run1('int ' + p + ' = zb_lo, ' + q + ' = zb_l2' + (bi.t === 'bins' ? '' : ', ' + k + ' = zb_oi') + '; ' + B, { zb_b: b.c, zb_l2: b.lo, zb_h2: b.hi }, f);
    }
    if (n === 'merge') { const b = range(x.slice(0, 2), l, n), bi = x[2]; const p = tn('p'), q = tn('q'), k = bi.t === 'bins' ? '' : tn('r'); let o; if (bi.t === 'bins') { sub.zb_o = bi.e; o = v => 'zb_o.push_back(' + v + ');'; } else { const t = toIt(bi, l); sub.zb_o = t.c; sub.zb_oi = t.i; o = v => 'zb_o[' + k + '] = ' + v + '; ' + k + '++;'; }
      return run1('int ' + p + ' = zb_lo, ' + q + ' = zb_l2' + (bi.t === 'bins' ? '' : ', ' + k + ' = zb_oi') + '; while (' + p + ' < zb_hi || ' + q + ' < zb_h2) { if (' + q + ' >= zb_h2 || (' + p + ' < zb_hi && zb_a[' + p + '] <= zb_b[' + q + '])) { ' + o('zb_a[' + p + ']') + ' ' + p + '++; } else { ' + o('zb_b[' + q + ']') + ' ' + q + '++; } }', { zb_b: b.c, zb_l2: b.lo, zb_h2: b.hi }); }
    return bad(n + ' se ne prevodi', l);
  };
  const args = () => { const v = []; while (!is(')')) { v.push(is('{') ? initList() : asg()); if (!eat(',')) break; } need(')'); return v; };
  const prim = () => {
    const o = T[i++], l = o.line;
    if (o.k === 'num') { const f = /[.eE]/.test(o.s) && !/^0x/i.test(o.s); const s = o.s.replace(/[fFlLuU]+$/, /^0x/i.test(o.s) ? x => x.replace(/[lLuU]/g, '') : ''); return { t: 'num', s, v: Number(s), ty: f ? DBL : INT, line: l }; }
    if (o.k === 'str') { let s = o.s; while (tk().k === 'str') s = s.slice(0, -1) + T[i++].s.slice(1); return { t: 'str', s, ty: { ...CHR, p: 1, lit: true }, line: l }; }
    if (o.k === 'chr') return { t: 'chr', s: o.s, ty: CHR, line: l };
    if (o.s === '[' && o.k === 'op' && (is(']') || is('&') || is('=') || tk().k === 'id')) { const L = lambda(l); return run ? { t: 'unk', a: [], ty: ty('unk'), line: l } : L; }
    if (o.s === '(') { const e = expr(); need(')'); return { t: 'par', e, ty: e.ty, line: l }; }
    if (o.k === 'id') {
      const n = o.s;
      if (n === 'true' || n === 'false') return { t: 'bool', v: n === 'true', ty: BOOL, line: l };
      if (n === 'EOF' && !lookup(n)) return { t: 'num', v: -1, s: '-1', ty: INT, line: l };
      if (n === 'NULL' || n === 'nullptr') return { t: 'null', ty: NUL, line: l };
      if (/^(cout|cin|endl|cerr)$/.test(n) && !lookup(n)) return { t: n, ty: ty('stream'), line: l };
      if (n === 'snprintf' && is('(') && T[i + 1].s === 'NULL' && !run) { i++; const a = args(); return { t: 'snlen', e: a[3], ty: INT, line: l }; }
      if (n === 'poravnaj' && is('(') && !lookup(n) && !P.fns.has(n)) { i++; const a = args(); if (a.length < 2) bad('poravnaj traži vrijednost i širinu', l); const c = a[2] && strip(a[2]); if (c && !/^(chr|str)$/.test(c.t)) bad('poravnaj: znak popune mora biti zadan u navodnicima', l); return { t: 'wid', e: a[0], w: a[1], fc: c ? chV(c) : ' ', ty: STR, line: l }; }
      if (/^(fixed|defaultfloat|setprecision|setw|setfill|left|right|boolalpha|noboolalpha)$/.test(n) && !lookup(n)) { let a = null; if (eat('(')) a = args()[0]; return { t: 'manip', n, a, ty: VOID, line: l }; }
      if (/^(int|double|float|char|bool|string)$/.test(n) && is('(')) { i++; const a = args(); if (n === 'string' && a.length === 2 && !run && a[0].ty.it !== undefined && a[1].ty.it !== undefined) { const R = range(a, l, 'string'), S = R.c.ty.k === 'string' && !isPtr(R.c.ty); if (!R.rev && R.full && S) return R.c; return help(null, { ...R, rev: false }, l, R.rev ? { n: 'obrnuto', ret: 'string', b: 'string r = ""; for (int i = HI - 1; i >= LO; i--) r += a[i]; return r;' } : { n: 'dio_teksta', ret: 'string', b: 'string r = ""; FOR r += a[i]; return r;' }); } if (n === 'string' && a.length === 2 && !isPtr(a[1].ty)) return run ? { t: 'unk', a, ty: STR, line: l } : { t: 'rep', c: a[1], n: a[0], ty: STR, line: l }; if (a.length !== 1) bad(n + '(…) se ne prevodi', l); if (n === 'string') return { ...a[0], ty: STR }; return { t: 'cast', e: a[0], ty: ty(n === 'float' ? 'double' : n), line: l }; }
      // vector<int>(3, 7), vector<int>{1, 2}, greater<int>()
      // get<0>(t)
      if (n === 'get' && !run && is('<') && tk(1).k === 'num' && !lookup(n)) { const k = +tk(1).s; i += 2; need('>'); need('('); const e = expr(); need(')'); const S = isPr(e.ty) && P.structs.get(e.ty.s), f = S && S.fields[k]; if (!f) bad('get nad vrijednosti koja nije pair ili tuple', l); return { t: 'mem', e, n: f.name, f, s: S, ty: f.type, line: l }; }
      if (/^(vector|pair|tuple|array)$/.test(n) && is('<') && !lookup(n) || alias.has(n) && /^(vec)$/.test(alias.get(n).k) && /^[({]$/.test(tk().s) && !lookup(n)) { i--; const t = base(); if (is('{')) { const q = initList(); return run ? { t: 'unk', a: [], ty: t, line: l } : typI(q, t); } need('('); const a = args(); return run ? { t: 'unk', a, ty: t, line: l } : isV(t) ? vecC(t, a, l) : typI({ t: 'init', v: a, ty: VOID, line: l }, t); }
      if (is('{') && !run && !lookup(n) && P.structs.has(n) && !P.structs.get(n).pr) return typI(initList(), ty('struct', 0, { s: n }));
      if (/^(greater|less|greater_equal|less_equal|plus|multiplies|minus)$/.test(n) && is('<') && !lookup(n)) { i++; let t = lamT; if (!is('>')) t = stars(base()); gt(); if (eat('(')) need(')'); else { need('{'); need('}'); } if (run) return { t: 'unk', a: [], ty: ty('unk'), line: l }; const op = { greater: '>', less: '<', greater_equal: '>=', less_equal: '<=', plus: '+', multiplies: '*', minus: '-' }[n]; return /[<>]/.test(op) ? gr(clean(t || INT), op, l) : lamS(clean(t || INT), 'a ' + op + ' b', l); }
      { const s = is('(') && lookup(n); if (s && s.lam) { i++; const a = args(); need(')'); return app({ t: 'id', s }, a, l); } }
      if (n === 'zb_p' && PRED) { i++; const a = args(); return app(PRED, a, l); }
      if (!run && !P.fns.has(n) && !tplF.has(n) && is('(') && !lookup(n)) {
        if (ALE.test(n) || ALS.test(n)) { i++; return alg(n, l); }
        if (n === 'inserter') { i++; const a = args(); const q = a[1] && strip(a[1]); if (!a[1] || a[1].ty.it === undefined || !isLen(toIt(q, l).i, a[0])) bad('inserter se prevodi samo na kraj vectora ili u skup', l); return { t: 'bins', e: a[0], ty: VOID, line: l }; }
        if (n === 'back_inserter') { i++; const a = args(); return { t: 'bins', e: a[0], ty: VOID, line: l }; }
        if (n === 'make_tuple') { i++; const a = args(); return { t: 'init', v: a, ty: tupT(a.map(x => eTy(x.ty))), line: l }; }
        if (n === 'make_pair') { i++; const a = args(); return { t: 'init', v: a, ty: pairT(eTy(a[0].ty), eTy(a[1].ty)), line: l }; }
        if (n === 'clamp') { i++; const a = args(); if (a.length !== 3) bad('clamp s funkcijom usporedbe se ne prevodi', l); return mm('max', [a[1], mm('min', [a[0], a[2]], l)], l); }
        if (/^(max|min)$/.test(n) && is('{', 1)) { i++; const a = initList(); need(')'); return a.v.reduce((x, y) => mm(n, [x, y], l)); }
      }
      // T(), T(x) u predlošku
      if (TP.has(n)) {
        const t = TP.get(n);
        if (t.val !== undefined) { note(o.pos, o.end, String(t.val)); return { t: 'num', s: String(t.val), v: t.val, ty: INT, line: l }; }
        if (is('(') || is('{')) { const c = is('(') ? ')' : '}'; i++; if (eat(c)) { if (isSt(t)) bad('T() za strukturu se ne prevodi', l); const z = isPtr(t) ? { t: 'null', ty: NUL } : t.k === 'string' ? { t: 'str', s: '""', ty: { ...CHR, p: 1, lit: true } } : t.k === 'bool' ? { t: 'bool', v: false, ty: BOOL } : t.k === 'char' ? { t: 'chr', s: "'\\0'", ty: CHR } : { t: 'num', s: t.k === 'double' ? '0.0' : '0', v: 0, ty: clean(t) }; note(o.pos, T[i - 1].end, z.t === 'null' ? 'NULL' : z.t === 'bool' ? 'false' : z.s); return { ...z, line: l }; } const e = asg(); need(c); note(o.pos, o.end, { cast: t }); return isPtr(t) || isSt(t) || t.k === 'string' ? { ...e, ty: t } : { t: 'cast', e, ty: clean(t), line: l }; }
      }
      let X = null; if (is('<') && tplF.has(n) && !lookup(n)) { X = tArgs(tplF.get(n)); X.end = T[i - 1].end; if (!is('(')) bad('očekuje se ( iza ' + n + '<…>', l); }
      if (is('(') && !lookup(n)) {
        i++;
        if (n === 'malloc') { const b = asg(); need(')'); return { t: 'new', mal: true, bytes: b, el: null, init: null, zero: false, ty: ty('void', 1), line: l }; }
        if (n === 'calloc') { const c = asg(); need(','); const b = asg(); need(')'); return { t: 'new', mal: true, zero: true, cnt: c, bytes: b, el: null, init: null, ty: ty('void', 1), line: l }; }
        if (n === 'realloc') { const p = asg(); need(','); const b = asg(); need(')'); return { t: 'realloc', p, bytes: b, ty: ty('void', 1), line: l }; }
        const a = args(), f = P.fns.get(n) || (/^_/.test(n) && !run ? fwd(n) : undefined);
        if (/^(?:to_string|String)$/.test(n) && a.length === 1 && !f) return { t: 'tostr', e: a[0], ty: STR, line: l };
        if (n === '__decT') return sf('decimale', a, l);
        if (sfOn.has(n)) return sf(n, a.map((x, k) => (/^(podijeli|spoji|zamijeni|nadji|nadji_zadnji|broj_pojava|pocinje_s|zavrsava_s)$/.test(n) && k ? txt(x) : x)), l);
        if (!f && !run && /^(stoi|stol|stoll|stod|stof|atoi|atof)$/.test(n)) return { t: 'sf', n: /^(stod|stof|atof)$/.test(n) ? 'stod' : 'stoi', a, ty: /^(stod|stof|atof)$/.test(n) ? DBL : INT, line: l };
        if (!f && !run && /^is(digit|alpha|upper|lower|space|alnum)$/.test(n)) return { t: 'sf', n, a, ty: BOOL, line: l };
        if (!f && !run && /^to(upper|lower)$/.test(n)) return sf(n === 'toupper' ? 'veliko_slovo' : 'malo_slovo', a, l);
        if (!f && !run && /^(round|rint|trunc|sin|cos|tan|log|exp|log10|atan)$/.test(n)) return { t: 'sf', n, a, ty: DBL, line: l };
        if (n === '__lg' && a.length === 1) return a[0].ty.k === 'double' ? { t: 'cast', e: a[0], ty: { ...INT, lg: true }, line: l } : { t: 'cast', lg: true, e: a[0], ty: { ...INT, lg: true }, line: l };
        if (n === '__cat' && a.length === 2) return { t: 'par', e: { t: 'bin', op: '+', a: { ...a[0], ty: a[0].ty.k === 'char' && strip(a[0]).t !== 'str' ? STR : a[0].ty }, b: a[1], ty: STR, line: l }, ty: STR, line: l };
        if (n === '__rep' && a.length === 2) return { t: 'rep', c: a[0], n: a[1], ty: STR, line: l };
        if (n === 'free') return { t: 'free', e: a[0], ty: VOID, line: l };
        if (/^(printf|scanf|puts|putchar)$/.test(n)) return { t: 'io', n, a, ty: VOID, line: l };
        if (n === 'getline') { if (!run && a[0] && a[0].t === 'bin' && a[0].op === '>>' && strip(a[0].a).t === 'cin' && strip(a[0].b).ws) return { t: 'getline', e: a[1], ws: true, ty: VOID, line: l }; if (!a[0] || a[0].t !== 'cin') bad('getline se ne prevodi u ovom obliku', l); return { t: 'getline', e: a[1], ty: VOID, line: l }; }
        if (/^(strlen)$/.test(n)) return { t: 'len', e: a[0], ty: INT, line: l, c: true };
        if (/^(strcpy|strcat|strcmp)$/.test(n)) return { t: n, a, ty: INT, line: l };
        if (/^(sqrt|pow|fabs|floor|ceil)$/.test(n)) return { t: 'math', n, a, ty: DBL, line: l };
        if (/^(abs|max|min)$/.test(n)) return mm(n, a, l);
        if (n === 'exit') return { t: 'exit', e: a[0], ty: VOID, line: l };
        if (n === 'sprintf' && a[1] && a[1].t === 'str' && /^"(?:%(?:[scdig]|l{1,2}d)|%%|[^%"\\]|\\.)+"$/.test(a[1].s)) {
          // sprintf(s, "%s%c", a, b) → s = a + b;  sprintf(s + strlen(s), "%c", c) → s += c
          const d = strip(a[0]), app = d.t === 'bin' && d.op === '+' && strip(d.b).t === 'len', q = a.slice(2), v = a[1].s.slice(1, -1).match(/%(?:[scdig]|l{1,2}d)|(?:%%|[^%\\]|\\.)+/g).map(x => { if (!/^%[^%]/.test(x)) return { t: 'str', s: '"' + x.replace(/%%/g, '%') + '"', ty: { ...CHR, p: 1, lit: true }, line: l }; const y = q.shift(); if (!y) bad('sprintf nema dovoljno vrijednosti', l); return /[sc]$/.test(x) ? y : { t: 'tostr', e: y, ty: STR, line: l }; });
          if (app && v.length !== 1) return { t: 'asg', op: '+=', a: strip(d.a), b: v.reduce((x, y) => ({ t: 'bin', op: '+', a: x, b: y, ty: STR, line: l })), ty: STR, line: l };
          return { t: 'asg', op: app ? '+=' : '=', a: app ? strip(d.a) : d, b: v.reduce((x, y) => ({ t: 'bin', op: '+', a: x, b: y, ty: STR, line: l })), ty: STR, line: l };
        }
        if (n === 'swap') return { t: 'swap', a, ty: VOID, line: l };
        if (tplF.has(n) && !f) { const g = fnInst(tplF.get(n), X || [], a, l); note(o.pos, X ? X.end : o.end, g.I); a.forEach((x, k) => g.params[k] && retype(strip(x), g.params[k].type)); return { t: 'call', f: g, a, ty: g.ret, line: l }; }
        if (!f && /^z[ftildcn]a\d+$/.test(n)) { const ret = { f: STR, t: STR, d: DBL, c: CHR, l: { ...INT, lg: true } }[n[1]] || INT; return { t: 'call', f: { name: n, params: [], ret, zo: true }, a, ty: ret, line: l }; } // oblici ispisa i unosa (obl.js)
        if (!f && /^(?:oblik|__uc[sidcnb])$/.test(n)) { const ret = { o: STR, s: STR, d: DBL, c: CHR }[n === 'oblik' ? 'o' : n[4]] || INT; return { t: 'call', f: { name: n, params: [], ret, zo: true }, a, ty: ret, line: l }; }
        if (!f && run) return { t: 'unk', a, ty: /^to_string$/.test(n) ? STR : /^(sin|cos|tan|exp|log|round)$/.test(n) ? DBL : INT, line: l };
        if (!f && /^(?:__gcd|gcd|lcm)$/.test(n) && a.length === 2) { const N = n === 'lcm' ? 'nzv' : 'nzd', mk = (nm, src) => { let g = P.gc && P.gc[nm]; if (g) return g; const toks = lex(src.replace(/@/g, fnName(nm))); toks.forEach(t => { t.line = l; t.com = []; t.blank = false; }); toks[0].blank = true; let r = null; inCtx(toks, () => { const o = ED; ED = []; r = tk(1).s; top(); ED = o; }); const q = P.fns.get(r); q.gen = true; (P.gc = P.gc || {})[nm] = q; return q; }; const g = mk('nzd', 'int @(int a, int b) { while (b != 0) { int t = a % b; a = b; b = t; } return a; }'), h = N === 'nzv' ? mk('nzv', 'int @(int a, int b) { return a / ' + g.name + '(a, b) * b; }') : g; return { t: 'call', f: h, a, ty: INT, line: l }; }
        if (!f) bad('funkcija ' + n + ' se uz dinamičku memoriju ne prevodi', l);
        a.forEach((x, k) => f.params[k] && retype(strip(x), f.params[k].type));
        return { t: 'call', f, a, ty: f.ret, line: l };
      }
      if (n === 'ws' && !lookup(n) && !run) return { t: 'num', v: 0, s: '0', ws: true, ty: INT, line: l };
      if (n === 'string' && is('::') && !lookup(n)) { i++; if (ident() !== 'npos') bad('string:: se ne prevodi', l); return numE(-1); }
      const s = lookup(n); if (!s && P.fns.has(n) && !is('(')) return run ? { t: 'unk', a: [], ty: ty('unk'), line: l } : { t: 'fref', f: P.fns.get(n), ty: ty('lam'), line: l };
      if (!s) { if (run && /^(hex|dec|oct|scientific|internal|(?:no)?(?:uppercase|showbase|showpos)|INT_MAX|INT_MIN|RAND_MAX|EOF|stdin|ws)$/.test(n)) return { t: 'unk', a: [], ty: INT, line: l }; bad('nepoznato ime ' + n, l); }
      if (s.sub && s.ps) return { t: 'addr', e: clone(s.sub), ty: { ...s.sub.ty, p: s.sub.ty.p + 1 }, ps: true, line: l };
      if (s.sub) return { t: 'par', e: clone(s.sub), ty: s.sub.ty, line: l };
      if (s.refp) return { t: 'deref', e: { t: 'id', s, ty: s.type, line: l }, ty: elem(s.type), line: l };
      return { t: 'id', s, ty: s.type, line: l };
    }
    return bad('neočekivano "' + o.s + '"', l);
  };
  // deklaracija: T *a = …, b[3], c;
  const declr = (t0, x) => {
    let t = stars(t0); if (eat('&')) t.ref = true;
    if (is('(')) return strPtr(t) || bad('ovakva deklaracija se ne prevodi', tk().line);
    const name = ident(), d = [];
    while (eat('[')) { d.push(is(']') ? null : expr()); need(']'); }
    if (d.length) t = cstr(name, { ...t, d });
    return { name, t };
  };
  const clone = e => { if (!e || typeof e !== 'object' || !e.t) return e; const r = { ...e }; for (const k of ['a', 'b', 'c', 'e', 'i', 'n', 'p', 'init']) if (Array.isArray(e[k])) r[k] = e[k].map(clone); else if (e[k] && e[k].t && k !== 'f') r[k] = clone(e[k]); return r; };
  const isLv = e => { e = strip(e); return e && (/^(id|deref)$/.test(e.t) || (e.t === 'idx' || e.t === 'mem') && (isPtr((e.a || e.e).ty) || isLv(e.a || e.e))); };
  // mijenja li se ime n (varijabla ili član) do kraja bloka
  const chg = n => {
    for (let k = i, d = 0; k < T.length; k++) {
      const s = T[k].s; if (T[k].k === 'op') { if (s === '{') d++; else if (s === '}' && --d < 0) return false; }
      if (T[k].k === 'eof') return false; if (T[k].k !== 'id' || s !== n) continue;
      const a = T[k - 1] ? T[k - 1].s : '', b = T[k + 1].s;
      if (/^(=|\+=|-=|\*=|\/=|%=|\+\+|--|&=|\|=|\^=|<<=|>>=)$/.test(b) || /^(\+\+|--|>>|&)$/.test(a) || /^[(,]$/.test(a) && /^[,)]$/.test(b) && callRef(k)) return true;
    }
    return false;
  };
  // ime kao argument funkcije koja prima referencu (ili predloška, swapa …)
  const callRef = k => { let d = 0, q = k - 1; for (; q > 0; q--) { const s = T[q].s; if (/^[)\]]$/.test(s)) d++; else if (/^[(\[]$/.test(s)) { if (!d) break; d--; } } const n = T[q - 1] ? T[q - 1].s : '', f = P.fns.get(n); return n === 'swap' || n === 'getline' || tplF.has(n) || !!f && f.params.some(p => p.type.ref); };
  // int &r = a[i];  →  r se zamjenjuje s a[i]; ako se i poslije mijenja, najprije se zapamti
  // int *r = &a[i]; koji se koristi samo kao *r: u jezicima bez pokazivača isto što i referenca
  const onlyStar = n => { for (let k = i, d = 0; k < T.length; k++) { const t = T[k]; if (t.k === 'eof') return true; if (t.k === 'op') { if (t.s === '{') d++; else if (t.s === '}' && --d < 0) return true; } if (t.k !== 'id' || t.s !== n || /^(\.|->)$/.test(T[k - 1].s)) continue; if (T[k + 1].s === '->') continue; if (T[k - 1].s !== '*' || !(T[k - 2].k === 'op' && !/^[)\]]$/.test(T[k - 2].s) || T[k - 2].s === 'return')) return false; } return true; };
  const refTo = (name, e, l) => {
    const pre = []; let k = 0;
    const keep = x => { if (isV(x.ty)) return x; const t = isArr(x.ty) ? { ...elem(x.ty), p: elem(x.ty).p + 1 } : { ...clean(x.ty) }; const q = strip(x); let n = (q.t === 'id' ? q.s.name : q.t === 'mem' ? q.n : 'mjesto') + '_' + name; if (k++) n += k; const s = declare(n, t); pre.push({ t: 'decl', items: [{ s, init: x }], line: l }); return { t: 'id', s, ty: t, line: l }; };
    const stable = x => { let ok = true; walkE(x, q => { if (/^(call|pre|post|asg|new|cond|unk)$/.test(q.t) || q.t === 'id' && !isArr(q.s.type) && (chg(q.s.name) || q.s.glob) || q.t === 'mem' && !isArr(q.ty) && !isSt(q.ty) && chg(q.n) || q.t === 'idx' && !isArr(q.ty)) ok = false; }); return ok ? x : keep(x); };
    const path = x => { x = strip(x); if (x.t === 'idx') return { ...x, a: isArr(x.a.ty) || isV(x.a.ty) || x.a.ty.k === 'string' && !isPtr(x.a.ty) ? path(x.a) : stable(x.a), i: stable(x.i) }; if (x.t === 'mem') return { ...x, e: path(x.e) }; if (x.t === 'deref') return { ...x, e: stable(x.e) }; return x; };
    e = strip(e);
    if (isV(e.ty) && /^(py|js|java|cs)$/.test(to)) { const s = declare(name, { ...clean(e.ty), ref: true }, { al: true }); return [{ t: 'decl', items: [{ s, init: e }], line: l }]; }
    // C, pseudokod: referenca je pokazivač (int *r = &a[i];  *r = 7;)
    if (isSt(e.ty) || /^(c|pseudo)$/.test(to) && !isArr(e.ty) && !isV(e.ty) && e.ty.k !== 'string') { const s = declare(name, { ...clean(e.ty), p: e.ty.p + 1 }, { refp: true }); return [{ t: 'decl', items: [{ s, init: e.t === 'deref' ? e.e : { t: 'addr', e, ty: s.type, line: l } }], line: l }]; }
    const q = path(e); declare(name, e.ty, { sub: q }); return pre;
  };
  const decl = () => {
    let AU = is('auto') ? tk() : is('const') && is('auto', 1) ? tk(1) : null; const l = tk().line, b = base(), items = [];
    do {
      const { name, t } = declr(b); let init = null, s;
      if (t.ref && !run) {
        let e; if (eat('=')) e = asg(); else if (eat('(')) { e = asg(); need(')'); } else if (eat('{')) { e = asg(); need('}'); } else bad('referenca ' + name + ' mora imati početnu vrijednost', l);
        delete t.ref;
        if (isLv(e)) { const q = refTo(name, e, l); if (items.length || is(',')) bad('referencu ' + name + ' zapiši u zasebnoj naredbi', l); return { t: 'many', b: q, line: l }; }
        if (!t.cn) bad('referenca ' + name + ' mora pokazivati na varijablu', l);
        const s = declare(name, t.k === 'auto' ? { ...clean(e.ty) } : t); items.push({ s, init: e }); continue;
      }
      if (/^(py|js|java|cs)$/.test(to) && t.p && !t.d && is('=') && is('&', 1)) {
        const k0 = i; i++; const e = strip(asg()), q = e.t === 'addr' && strip(e.e);
        if (q && !isSt(q.ty) && /^(idx|mem|deref)$/.test(q.t) && isLv(q) && is(';') && !items.length && onlyStar(name)) { const pre = refTo(name, q, l); lookup(name).ps = true; return { t: 'many', b: pre, line: l }; }
        i = k0;
      }
      // vector<int> g[5]: u jezicima s objektima popis popisa
      if (isArr(t) && t.k === 'vec' && !t.p && OBJT && !run) { let q = { ...t, d: null }; delete q.cn; for (const n of t.d.slice().reverse()) { q = { k: 'vec', p: 0, el: q, dn: n }; } s = declare(name, q); const mk = q => ({ t: 'vfill', n: q.dn, b: q.el.dn ? mk(q.el) : null, ty: clean(q), line: l }); let init = null; if (eat('=')) { init = is('{') ? initList() : asg(); retype(init, q); } items.push({ s, init: init && init.t !== 'init' && init.v && init.v.length ? init : mk(q) }); continue; }
      if (t.k !== 'auto') s = declare(name, t);
      if (s && to === 'pseudo' && t.p && is('=') && is('&', 1) && onlyStar(name)) s.one = true;
      if (eat('=')) init = is('{') ? initList() : asg(); else if (is('{')) init = initList(); else if (is('(')) { i++; if (isSt(t) && !isPtr(t) && !isArr(t) && P.structs.get(t.s).pr && !run) { const a = args(); init = a.length === P.structs.get(t.s).fields.length ? { t: 'init', v: a, line: l } : a.length === 1 ? a[0] : bad('pair ima dva člana', l); } else if (isV(t) && !run) { const a = args(); init = vecC(t, a, l); } else { init = asg(); while (eat(',')) asg(); need(')'); } }
      if (!run && init && init.ty && init.t === 'lam') { if (t.k !== 'auto') bad('lambdu spremi u varijablu tipa auto', l); const L = lift(init, name); declare(name, ty('lam'), { lam: L.f, caps: L.cs }); if (items.length || is(',')) bad('lambdu ' + name + ' zapiši u zasebnoj naredbi', l); return { t: 'many', b: [], line: l }; }
      if (!run && init && init.ty && (init.ty.it !== undefined || t.it !== undefined)) { const q = toIt(init, l); if (strip(init).t === 'vm') { s = t.k === 'auto' ? declare(name, IT(q.c)) : s; if (t.k !== 'auto') s.type = IT(q.c); return { t: 'many', b: [{ t: 'expr', e: strip(init), line: l }, { t: 'decl', items: [{ s, init: strip(init).k }], line: l }], line: l }; } const nt = IT(q.c, init.ty.rev ? { rev: true } : {}); if (t.k !== 'auto') s.type = nt; init = { ...q.i, ty: nt }; }
      if (t.k === 'auto') { s = declare(name, { ...init.ty, cn: false, lit: false }); if (run && AU && init.ty.k !== 'unk' && init.ty.k !== 'vec' && init.ty.k !== 'lam' && init.ty.p >= t.p && !isArr(init.ty) && !(init.ty.lit && !t.p) && !/^(stream|void|null)$/.test(init.ty.k)) note(AU.pos, AU.end, clean({ ...init.ty, p: init.ty.p - t.p })); }
      if (init) retype(strip(init), t);
      if (init && s && t.k === 'int' && !isPtr(t) && !isArr(t)) { const q = strip(init); if (q.t === 'num') s.cv = q.v; }
      if (init && init.t === 'init' && isArr(t) && t.d.length > 1 && t.k !== 'char') init = brElide(init, t.d);
      if (isArr(t) && t.d[0] === null) { const n = init && init.t === 'init' ? init.v.length : init && init.t === 'str' ? JSON.parse(cStr(init.s)).length + 1 : bad('polje ' + name + ' nema veličinu', l); s.type = { ...t, d: [{ t: 'num', v: n, s: String(n), ty: INT }, ...t.d.slice(1)] }; s.auto = true; }
      items.push({ s, init });
    } while (eat(','));
    return { t: 'decl', items, line: l };
  };
  const meta = f => { const a = tk(), st = f(); if (!st) return st; if (st.t === 'many') { if (a.com.length) st.b.unshift({ t: 'com', com: a.com, blank: a.blank }); else if (st.b.length && a.blank) st.b[0].blank = true; return st; } st.com = a.com; st.blank = a.blank; const z = T[i - 1]; if (st.t === 'if' || st.t === 'switch' || st.t === 'while' || st.t === 'for' || st.t === 'block' || st.t === 'do') { /* bilješka uz zaglavlje */ for (const t of T.slice(T.indexOf(a), i)) if (t.line === a.line && t.trail) { st.trail = t.trail; break; } } else if (z.trail) st.trail = z.trail; return st; };
  const put = (b, s) => { if (s && s.t === 'many') b.push(...s.b); else if (s) b.push(s); return b; };
  const body = () => { const s = stmt(); return s && s.t === 'block' ? s.b : put([], s); };
  const block = () => { need('{'); scopes.push(new Map()); const b = []; while (!is('}')) { if (tk().k === 'eof') bad('nedostaje }', tk().line); put(b, stmt()); } const e = tk(); i++; scopes.pop(); if (e.com.length) b.push({ t: 'com', com: e.com, blank: e.blank }); return b; };
  const stmt = () => meta(() => {
    const l = tk().line;
    if (is('{')) return { t: 'block', b: block(), line: l };
    if (eat(';')) return null;
    if (eat('if')) { need('('); const c = expr(); need(')'); const a = body(); let e = null; if (eat('else')) e = body(); return { t: 'if', c, a, e, line: l }; }
    if (eat('while')) {
      need('('); const c = expr(); need(')'); const M = more(c, l), b = body(); if (!M) return { t: 'while', c, b, line: l };
      // čitanje je prva naredba tijela; dodatni uvjet (cin >> x && x != 0) prekida petlju
      const pre = [M.r, ...(M.rest ? [{ t: 'if', c: neg(M.rest, l), a: [{ t: 'break', line: l }], e: null, line: l }] : [])];
      return { t: 'while', c: { t: 'more', ln: M.r.t === 'getline', ty: BOOL, line: l }, rest: M.rest, np: pre.length, b: [...pre, ...b], line: l };
    }
    if (eat('do')) { const b = body(); need('while'); need('('); const c = expr(); need(')'); need(';'); return { t: 'do', c, b, line: l }; }
    if (eat('for')) {
      const o0 = T[i - 1]; need('('); if (isRange()) return rangeFor(l, o0); scopes.push(new Map());
      let a = null, c = null, s = [];
      if (!is(';')) a = isType() ? decl() : { t: 'expr', e: expr(), line: l }; need(';');
      if (!is(';')) c = expr(); need(';');
      if (!is(')')) do s.push(asg()); while (eat(',')); need(')');
      const b = body(); scopes.pop(); return { t: 'for', a, c, s, b, line: l };
    }
    if (eat('switch')) {
      need('('); const c = expr(); need(')'); need('{'); scopes.push(new Map()); const cs = []; let sc = 0;
      if (isPtr(c.ty) || !/^(int|char|bool|unk)$/.test(c.ty.k)) bad('switch može birati samo po cijelom broju ili znaku', l);
      while (!is('}')) {
        const a = tk(); if (a.k === 'eof') bad('nedostaje }', a.line);
        if (is('case') || is('default')) {
          let q = cs[cs.length - 1]; if (!q || q.b.length) cs.push(q = { v: [], def: false, b: [], com: a.com, blank: a.blank, line: a.line }); else if (a.com.length) q.com = [...q.com, ...a.com];
          if (eat('default')) q.def = true; else { i++; q.v.push(cond()); } need(':'); continue;
        }
        if (!cs.length) bad('u switch se očekuje case', a.line);
        put(cs[cs.length - 1].b, stmt());
      }
      const e = tk(); if (e.com.length && cs.length) cs[cs.length - 1].b.push({ t: 'com', com: e.com, blank: e.blank }); i++; scopes.pop(); return { t: 'switch', c, cs, line: l };
    }
    if (is('goto')) bad(tk().s + ' se uz dinamičku memoriju ne prevodi', l);
    if (eat('return')) { let e = null; if (!is(';')) e = is('{') ? (run ? initList() : cur && cur.ret && (isV(cur.ret) || isSt(cur.ret)) && !isPtr(cur.ret) ? typI(initList(), cur.ret) : bad('return {…} se ne prevodi', l)) : expr(); need(';'); if (e && cur) retype(strip(e), cur.ret); return { t: 'return', e, line: l }; }
    if (eat('break')) { need(';'); return { t: 'break', line: l }; }
    if (eat('continue')) { need(';'); return { t: 'continue', line: l }; }
    if (is('delete')) { i++; let arr = false; if (eat('[')) { need(']'); arr = true; } const e = un(); need(';'); return { t: 'del', e, arr, line: l }; }
    if (isType() && !(is('(', 1) && !is('*', 2))) { const d = decl(); need(';'); return d; }
    const e = expr(); need(';');
    return st(e, l);
  });
  // for (tip x : polje)
  const isRange = () => { if (!isType() && !is('const')) return false; for (let k = i, d = 0; k < T.length; k++) { const s = T[k].s; if (T[k].k !== 'op') continue; if ('([{'.includes(s)) d++; else if (s === ')' && !d) return false; else if (')]}'.includes(s)) d--; else if (!d && s === ':') return true; else if (!d && (s === ';' || s === '?')) return false; } return false; };
  let zb = 0;
  const free = (L, a, b) => { const u = new Set(); for (let k = a; k < b; k++) if (T[k].k === 'id') u.add(T[k].s); return L.find(n => !u.has(n) && !lookup(n)) || L[0] + (100 + zb++); };
  const rangeFor = (l, o0) => {
    const h0 = i; scopes.push(new Map()); const t = stars(base()), ref = eat('&') || eat('&&'), nT = tk(), name = ident(); need(':');
    const a0 = tk(), e = is('{') ? initList() : expr(), a1 = T[i - 1]; need(')');
    const at = e.ty, str = at.k === 'string' && !isPtr(at) && !isArr(at), lst = e.t === 'init';
    if (!str && !lst && !isArr(at) && !isV(at)) bad(isPtr(at) ? 'for (… : …) ne zna duljinu dinamičkog polja (pokazivač je ne pamti); koristi petlju s indeksom' : 'for (… : …) preko ovoga se ne prevodi', l);
    const E0 = str ? CHR : lst ? (e.v[0] || {}).ty || INT : elem(at), et = t.k === 'auto' ? { ...clean(E0.lit ? STR : E0), ...(isArr(E0) ? { d: E0.d } : {}) } : { ...clean(t) };
    let N = str ? { t: 'len', e, ty: INT, line: l } : lst ? { t: 'num', v: e.v.length, s: String(e.v.length), ty: INT } : isV(at) ? { t: 'len', e, ty: INT, line: l } : at.d[0];
    let z = i, d = 0; for (; z < T.length - 1; z++) { if (T[z].k !== 'op') continue; if (T[z].s === '{') d++; else if (T[z].s === '}' && --d <= 0) break; else if (T[z].s === ';' && !d) break; }
    if (run) {
      const k = ++zb * 100, v = '__zb' + k, src0 = src.slice(a0.pos, a1.end), an = lst ? '__zb' + (k + 1) : null, par = T[i - 1];
      note(T[h0].pos, a1.end, ['int ' + v + ' = 0; ' + v + ' < ', lst ? String(e.v.length) : isV(at) ? '(' + src0 + ').size()' : str ? '(' + src0 + ').length()' : { dim: N, src: src0 }, '; ' + v + '++']);
      if (lst) note(o0.pos, o0.pos, ['{ ', et, ' ' + an + '[' + e.v.length + '] = ' + src0 + '; ']);
      const rw = isArr(et), dc = [rw ? { ...et, d: null, p: et.p + et.d.length } : et, rw ? ' ' + name : (ref && !t.cn ? ' &' : ' ') + name, ' = ' + (an || src0) + '[' + v + '];'];
      const blk = is('{'); if (blk) { note(tk().pos, tk().end, ' '); } note(par.end, par.end, [' { ', ...dc]);
      declare(name, et); body(); scopes.pop(); const w = T[i - 1].end; const tail = (blk ? '' : ' }') + (lst ? ' }' : ''); if (tail) note(w, w, tail); return { t: 'expr', e: { t: 'unk', a: [], ty: INT }, line: l };
    }
    const iv = declare(free(['i', 'j', 'k', 'l', 'm', 'r', 's', 'u'], i, z + 1), INT), pre = []; let A = e;
    if (lst) { const s = declare(free(['niz', 'niz2', 'niz3', 'niz4'], i, z + 1), { ...et, d: [N] }); pre.push({ t: 'decl', items: [{ s, init: e }], line: l }); A = { t: 'id', s, ty: s.type, line: l }; }
    else if (isV(at) && !isLv(e)) { const s = declare(free(['niz', 'niz2', 'niz3', 'niz4'], i, z + 1), clean(at)); pre.push({ t: 'decl', items: [{ s, init: e }], line: l }); A = { t: 'id', s, ty: s.type, line: l }; }
    else walkE(e, q => { if (/^(call|pre|post|asg|new)$/.test(q.t)) bad('for (… : …) preko rezultata funkcije se ne prevodi', l); });
    const id = () => ({ t: 'id', s: iv, ty: INT, line: l }), el = { t: 'idx', a: (N.t === 'len' && (N = { ...N, e: A }), A), i: id(), ty: E0.lit ? STR : E0, line: l };
    let hd, each = null;
    if (ref && !(t.cn && !isSt(E0) && !isArr(E0)) || isArr(E0)) { if (lst) el.a = A; hd = refTo(name, el, l); if (isSt(E0) || isV(E0) && hd.length) each = { s: hd[0].items[0].s, a: A, obj: true }; }
    else { const s = declare(name, et); hd = [{ t: 'decl', items: [{ s, init: el }], line: l }]; each = { s, a: A, str }; }
    const b = [...hd, ...body()]; scopes.pop();
    const f = { t: 'for', a: { t: 'decl', items: [{ s: iv, init: { t: 'num', v: 0, s: '0', ty: INT } }], line: l }, c: { t: 'bin', op: '<', a: id(), b: N, ty: BOOL, line: l }, s: [{ t: 'post', op: '++', e: id(), ty: INT, line: l }], b, each, rng: A, line: l };
    return pre.length ? { t: 'many', b: [...pre, f], line: l } : f;
  };
  // uvjet koji čita: cin >> a >> b, getline(cin, s), scanf("%d", &x) == 1, scanf(…) != EOF; uz to && uvjet
  const neg = (e, l) => { const q = strip(e), N = { '==': '!=', '!=': '==', '<': '>=', '>=': '<', '>': '<=', '<=': '>' }; return q.t === 'bin' && N[q.op] ? { ...q, op: N[q.op] } : q.t === 'un' && q.op === '!' ? q.e : { t: 'un', op: '!', e, ty: BOOL, line: l }; };
  const more = (e, l) => {
    e = strip(e);
    if (e.t === 'bin' && e.op === '&&') { const M = more(e.a, l); return M && { r: M.r, rest: M.rest ? { ...e, a: M.rest } : e.b }; }
    if (e.t === 'bin' && e.op === '>>') { const r = st(e, l); return r && r.t === 'in' ? { r } : null; }
    if (e.t === 'getline') return { r: { t: 'getline', e: e.e, ws: e.ws, line: l } };
    if (e.t === 'bin' && /^(==|!=|>|>=)$/.test(e.op)) { const q = strip(e.a); if (q.t === 'io' && q.n === 'scanf') { const r = io(q, l), v = strip(e.b); if (r && (e.op === '!=' || v.t === 'num' || v.t === 'un')) return { r }; } }
    return null;
  };
  // naredbe iz izraza: ispis, unos, free
  const st = (e, l) => {
    if (e.t === 'algS') return algS(e, l); if (e.t === 'vm' && e.op === 'none') return null;
    if (e.t === 'asg' && e.op === '=' && strip(e.b).t === 'vm') { const q = strip(e.b), r = strip(e.a); return { t: 'many', b: [{ t: 'expr', e: q, line: l }, ...(kE(r) === kE(q.k) ? [] : [{ t: 'expr', e: { ...e, b: q.k }, line: l }])], line: l }; }
    if (e.t === 'free') return { t: 'del', e: e.e, arr: null, line: l };
    if (e.t === 'getline') return { t: 'getline', e: e.e, ws: e.ws, line: l };
    if (e.t === 'io') return io(e, l);
    if (e.t === 'exit') return cur.main ? { t: 'return', e: e.e, line: l } : { t: 'exit', e: e.e, line: l };
    if (e.t === 'bin' && /^(<<|>>)$/.test(e.op)) {
      const it = []; let q = e; while (q.t === 'bin' && q.op === e.op) { it.unshift(q.b); q = q.a; }
      if (q.t === 'cout' && e.op === '<<') return couts(it, l);
      if (q.t === 'cin' && e.op === '>>') return { t: 'in', a: it.map(x => ({ e: x })), line: l };
    }
    return { t: 'expr', e, line: l };
  };
  let lf = false, fc = ' ', bA = false;
  // širina ispisa: w (broj) ili we (izraz), z (vodeće nule) ili fc (drugi znak popune)
  const setW = (sp, w, c) => { w = strip(w); if (w.t === 'num') sp.w = w.v; else { sp.w = 1; sp.we = w; } if (c === '0' && !sp.we) sp.z = true; else if (c && c !== ' ') sp.fc = c; };
  const couts = (it, l) => {
    const o = [];
    for (const x of it) {
      if (x.t === 'endl') o.push({ s: '\n' });
      else if (x.t === 'manip') { if (x.n === 'setprecision') { if (x.a.t !== 'num') bad('setprecision s varijablom se ne prevodi', l); fix = [x.a.v, fix && fix[1]]; if (!fix[1] && String(fix[0]) === '6') fix = null; } else if (x.n === 'defaultfloat') { fix = [fix ? fix[0] : 6, false]; if (String(fix[0]) === '6') fix = null; } else if (x.n === 'fixed') fix = [fix ? fix[0] : 6, true]; else if (x.n === 'setw') { wd = x.a; } else if (x.n === 'setfill') { const c = strip(x.a); if (c.t !== 'chr') bad('setfill prima samo jedan znak', l); fc = chV(c); } else if (x.n === 'boolalpha' || x.n === 'noboolalpha') bA = x.n === 'boolalpha'; else if (/^(left|right)$/.test(x.n)) lf = x.n === 'left'; }
      else if (bA && x.ty.k === 'bool' && !isPtr(x.ty) && !wd) o.push({ e: { t: 'cond', a: x, b: { t: 'str', s: '"true"', ty: { ...CHR, p: 1, lit: true } }, c: { t: 'str', s: '"false"', ty: { ...CHR, p: 1, lit: true } }, ty: { ...CHR, p: 1 }, line: l } });
      else if (x.t === 'str' && !wd) o.push({ s: JSON.parse(cStr(x.s)) });
      else if (strip(x).t === 'wid') { const q = strip(x), n = strip(q.w), sp = {}, neg = n.t === 'un' && n.op === '-' && strip(n.e); setW(sp, neg ? neg : n, q.fc); if (neg || n.t === 'num' && n.v < 0) sp.l = true; if (sp.w < 0) sp.w = -sp.w; o.push({ e: q.e, ...sp }); }
      else { const sp = {}; if (wd) { setW(sp, wd, fc); sp.l = lf; wd = null; } if (x.ty.k === 'double' && !isPtr(x.ty) && fix && fix[1]) sp.f = fix[0]; o.push({ e: x, ...sp }); }
    }
    return { t: 'out', o, line: l };
  };
  const io = (e, l) => {
    const [f, ...a] = e.a;
    if (e.n === 'puts') return { t: 'out', o: f.t === 'str' ? [{ s: JSON.parse(cStr(f.s)) + '\n' }] : [{ e: f }, { s: '\n' }], line: l };
    if (e.n === 'putchar') return { t: 'out', o: [{ e: f.ty.k === 'char' ? f : { t: 'cast', e: f, ty: CHR } }], line: l };
    if (!f || f.t !== 'str') bad(e.n + ' mora imati tekst kao prvi argument', l);
    const s = JSON.parse(cStr(f.s)), re = /%([-+ 0#]*)(\d+|\*)?(?:\.(\d+))?(?:ll|l|h|z)?([a-zA-Z%])|\[/g;
    if (e.n === 'scanf') { if (/%\d*\[/.test(s)) { if (a.length === 1) return { t: 'getline', e: a[0], ws: /^"? /.test(s) && T.some((q, i) => q.s === 'scanf' && T[i + 2] && !/\[/.test(T[i + 2].s)), line: l }; bad('scanf s %[…] se ne prevodi', l); } return { t: 'in', a: a.map(x => { x = strip(x); return { e: x.t === 'addr' ? x.e : (isPtr(x.ty) || isArr(x.ty)) && elem(x.ty).k !== 'char' ? { t: 'deref', e: x, ty: elem(x.ty) } : x }; }), line: l }; }
    const o = []; let k = 0, p = 0, pd = null;
    for (const m of s.matchAll(re)) {
      if (m[0] === '[') continue;
      if (m.index > p) o.push({ s: s.slice(p, m.index) }); p = m.index + m[0].length;
      if (m[4] === '%') { o.push({ s: '%' }); continue; }
      const we = m[2] === '*' ? a[k++] : null; let x = a[k++]; if (!x) bad('printf nema dovoljno argumenata', l);
      { const y = strip(x), z = y.t === 'rep' && strip(y.n), s1 = z && z.t === 'bin' && z.op === '-' && strip(z.b), c1 = s1 && s1.t === 'snlen' && strip(y.c); if (c1 && c1.t === 'chr') { const pr = o[o.length - 1], sp = {}; setW(sp, z.a, chV(c1)); if (pr && pr.e && !pr.w && a[k - 2] && (pr.e === a[k - 2] || strip(pr.e).e === a[k - 2])) Object.assign(pr, sp, { l: true }); else pd = sp; continue; } }
      if (!/[diufgcslx]/.test(m[4]) || m[4] === 'x') bad('%' + m[4] + ' se ne prevodi', l);
      if (m[4] === 'c' && x.ty.k !== 'char') x = { t: 'cast', e: x, ty: CHR };
      if (/[diu]/.test(m[4]) && x.ty.k === 'char') x = { t: 'cast', e: x, ty: INT };
      const sp = {}; if (m[2]) { if (we) setW(sp, we, ' '); else sp.w = +m[2]; sp.l = /-/.test(m[1]); if (/0/.test(m[1])) sp.z = true; } if (m[4] === 'f') sp.f = m[3] === undefined ? 6 : +m[3];
      if (pd) { Object.assign(sp, pd); pd = null; }
      o.push({ e: x, ...sp });
    }
    if (p < s.length) o.push({ s: s.slice(p) });
    return { t: 'out', o, line: l };
  };
  // struktura
  const structDef = name => {
    if (!P.structs.has(name)) P.structs.set(name, { name, fields: null });
    const S = P.structs.get(name), fs = []; need('{'); S.fields = fs; S.done = false;
    while (!is('}')) {
      const a = tk(), b = base();
      do { const { name: n, t } = declr(b); let init = null; if (eat('=')) init = is('{') ? initList() : asg(); if (is('(')) bad('funkcije unutar strukture se ne prevode', a.line); if (t.ref) bad('referenca kao član strukture se ne prevodi', a.line); fs.push({ name: n, type: t, init, st: S }); } while (eat(','));
      need(';'); const z = T[i - 1]; if (z.trail) fs[fs.length - 1].trail = z.trail;
    }
    i++; return S;
  };
  // metoda klase pozvana prije nego što je napisana: čita se samo njezino zaglavlje
  let HDR = false;
  const fwd = n => { let d = 0; for (let k = i; k < T.length - 1; k++) { const s = T[k].k === 'str' ? '' : T[k].s; if (s === '{') d++; else if (s === '}') d--; else if (s === n && T[k + 1].s === '(' && d <= 0) { let q = k + 1, e = 0; for (; q < T.length; q++) { if (T[q].s === '(') e++; else if (T[q].s === ')' && !--e) break; } if (!T[q + 1] || T[q + 1].s !== '{') continue; let b = k; while (b > 0 && !/^[;}]$/.test(T[b - 1].s)) b--; const i1 = i, c1 = cur; i = b; HDR = true; try { top(); } finally { HDR = false; i = i1; cur = c1; } return P.fns.get(n); } } };
  const top = () => {
    const a = tk(), l = a.line, com = a.com, blank = a.blank;
    if (is('class') || is('enum') || is('union') || is('namespace')) bad(tk().s + ' se uz dinamičku memoriju ne prevodi', l);
    if (is('using') && is('=', 2)) { i++; const n = ident(); i++; const t = stars(base()); need(';'); alias.set(n, t); return; }
    if (is('typedef')) {
      i++;
      if (eat('struct')) {
        const tag = tk().k === 'id' ? ident() : null;
        if (is('{')) {
          // ime iz typedef (iza }) vrijedi i za oznaku iza struct
          let d = 0, k = i; for (; k < T.length; k++) { if (T[k].s === '{') d++; else if (T[k].s === '}' && --d === 0) break; }
          const nm = T[k + 1].s;
          if (tag && tag !== nm) { const S0 = P.structs.get(tag) || { name: nm, fields: null }; S0.name = nm; P.structs.set(tag, S0); P.structs.set(nm, S0); }
          const S = structDef(nm); ident(); S.end = tk().end; need(';'); P.items.push({ t: 'struct', S, com, blank }); return;
        }
        const S = P.structs.get(tag) || { name: tag, fields: null }; P.structs.set(tag, S);
        const t = stars(ty('struct', 0, { s: tag })), n = ident(); need(';'); if (t.p) alias.set(n, t); else { P.structs.set(n, S); } return;
      }
      const t = stars(base()), n = ident(); need(';'); alias.set(n, t); return;
    }
    if (is('struct') && (is('{', 2) || is(';', 2))) {
      i++; const n = ident(); if (eat(';')) { if (!P.structs.has(n)) P.structs.set(n, { name: n, fields: null }); return; }
      const S = structDef(n); S.end = tk().end; if (!eat(';')) bad('varijabla iza } strukture se ne prevodi', l); P.items.push({ t: 'struct', S, com, blank }); return;
    }
    const b = base(), i0 = i, t = stars(b);
    if (tk().k === 'id' && is('(', 1) && !(isV(t) && (() => { i += 2; const r = !is(')') && !isType(); i -= 2; return r; })())) {
      const nT = tk(), n0 = ident(), name = RN ? RN.name : n0; if (RN) note(nT.pos, nT.end, RN); i++; delete t.cn;
      // C: char *_string_ime(…) vraća tekst (osim kad ga stvara malloc)
      if (lang === 'c' && /^_string_/.test(name) && t.k === 'char' && t.p === 1 && !isArr(t)) { let d = 0, al = false; for (let k = i; k < T.length && T[k].k !== 'eof'; k++) { if (T[k].s === '{' && T[k].k === 'op') d++; else if (T[k].s === '}' && T[k].k === 'op' && --d === 0) break; else if (T[k].s === ';' && !d) break; else if (/^(malloc|calloc|realloc)$/.test(T[k].s)) al = true; } if (!al) { P.uses.add('string'); t.k = 'string'; t.p = 0; } }
      const f = P.fns.get(name) || { name, ret: t, params: [], main: name === 'main' };
      scopes.push(new Map()); const ps = [];
      if (is('void') && is(')', 1)) i++;
      while (!is(')')) {
        const pb = base(); let q;
        // prototip bez imena parametra
        const s0 = stars(pb); if (is(',') || is(')') || is('&') && (is(',', 1) || is(')', 1))) { if (eat('&')) s0.ref = true; q = { name: 'p' + ps.length, t: s0 }; }
        else if (is('(')) { q = strPtr(s0) || bad('ovakav parametar se ne prevodi', l); }
        else { const r = eat('&'); const n = ident(), d = []; while (eat('[')) { d.push(is(']') ? null : expr()); need(']'); } let pt = { ...s0 }; if (r) pt.ref = true; if (d.length) { if (pt.k === 'vec' && !pt.p && OBJT && d.length === 1) pt = { k: 'vec', p: 0, el: clean(pt), ref: true }; else if (d.length === 1) pt.p++; else pt = { ...pt, d, pd: true }; } if (lang === 'c' && /^_string_/.test(n) && pt.k === 'char' && pt.p === 1) { P.uses.add('string'); pt = { ...STR, ref: !pt.cn }; } q = { name: n, t: pt }; }
        if (isArr(q.t) && !q.t.pd) { if (q.t.ref) q.t = { ...elem(q.t), p: elem(q.t).p + 1 }; else bad('array kao parametar po vrijednosti se ne prevodi', l); }
        if (q.t.ref && q.t.cn) { q.t.ref = false; if (isV(q.t)) q.t.ro = true; }
        if (eat('=')) bad('podrazumijevani argumenti se ne prevode', l);
        ps.push(declare(q.name, q.t, { param: true })); if (!eat(',')) break;
      }
      need(')'); f.params = ps; P.fns.set(name, f); if (HDR) { scopes.pop(); return; }
      if (eat(';')) { f.proto = true; scopes.pop(); return; }
      cur = f; f.body = block(); scopes.pop(); cur = null;
      if (lang === 'c' && t.k === 'string') f.body = zbOut(f.body);

      P.items.push({ t: 'fn', f, com, blank }); return;
    }
    i = i0; const items = [];
    do { const { name, t: q } = declr(b); let init = null; const s = declare(name, q, { glob: true }); if (eat('=')) init = is('{') ? initList() : asg(); else if (is('{')) init = initList(); if (init && q.k === 'int' && !isPtr(q) && !isArr(q) && strip(init).t === 'num') s.cv = strip(init).v; if (init && init.t === 'init' && isArr(q) && q.d.length > 1 && q.k !== 'char') init = brElide(init, q.d); if (init); else if (isV(q) && eat('(')) init = vecC(q, args(), l); if (init) retype(strip(init), q); if (isArr(q) && q.k === 'vec' && OBJT) { let z = { ...q, d: null }; for (const n of q.d.slice().reverse()) { init = { t: 'vfill', n, b: init, ty: { k: 'vec', p: 0, el: clean(z) }, line: l }; z = { k: 'vec', p: 0, el: clean(z) }; } s.type = z; } if (isArr(q) && !q.d[0]) { s.type = { ...q, d: [{ t: 'num', v: init.v.length, s: String(init.v.length), ty: INT }] }; } items.push({ s, init }); } while (eat(','));
    need(';'); P.items.push({ t: 'glob', d: { t: 'decl', items, line: l }, com, blank, trail: T[i - 1].trail });
  };
  while (tk().k !== 'eof') top();
  if (tk().com.length) P.items.push({ t: 'com', com: tk().com, blank: true });
  if (!P.fns.get('main') || !P.fns.get('main').body) bad('nedostaje funkcija main');
  // ime strukture iz oznake (struct cvor) → ime iz typedef
  P.sname = n => P.structs.get(n).name;
  return P;
}
const chV = c => { const s = c.s.slice(1, -1); return c.t === 'chr' ? (s === '"' ? s : JSON.parse('"' + cStr(s) + '"')) : JSON.parse(cStr(c.s)); };
const cStr = s => s.replace(/\\(x[\da-fA-F]{2}|[0-7]{1,3}|.)/g, (m, c) => (/^[ntrbf"\\\/]$/.test(c) ? m : c === '0' ? '\\u0000' : c === "'" ? "'" : c === 'a' ? '\\u0007' : /^x/.test(c) ? '\\u00' + c.slice(1) : c)).replace(/\t/g, '\\t');
const strip = e => { while (e && e.t === 'par') e = e.e; return e; };

/* ---------- analiza ---------- */
// C: strcpy(zb_r, x); return zb_r;  →  return x;
function zbOut(b) {
  const isZ = e => { e = strip(e); return !!e && e.t === 'id' && e.s.name === 'zb_r'; };
  const go = L => { for (let k = 0; k < L.length; k++) { const s = L[k]; for (const q of ['a', 'e', 'b']) if (Array.isArray(s[q]) && /^(if|while|do|for|block)$/.test(s.t)) go(s[q]); if (s.t === 'switch') s.cs.forEach(c => go(c.b)); const p = L[k - 1], e = p && p.t === 'expr' && strip(p.e); if (s.t === 'return' && isZ(s.e) && e && (e.t === 'strcpy' && isZ(e.a[0]) || e.t === 'asg' && e.op === '=' && isZ(e.a))) { L.splice(k - 1, 2, { ...s, e: e.t === 'asg' ? e.b : e.a[1], com: p.com, blank: p.blank }); k--; } } };
  go(b); let used = false; walkS(b, () => {}, e => { if (e.t === 'id' && e.s.name === 'zb_r') used = true; }); if (used) return b;
  const rm = L => { for (let k = L.length - 1; k >= 0; k--) { const s = L[k]; if (s.t === 'decl' && s.items.length === 1 && s.items[0].s.name === 'zb_r') { L.splice(k, 1); continue; } for (const q of ['a', 'e', 'b']) if (Array.isArray(s[q]) && /^(if|while|do|for|block)$/.test(s.t)) rm(s[q]); if (s.t === 'switch') s.cs.forEach(c => rm(c.b)); } }; rm(b); return b;
}
// kopija izraza u kojoj su varijable zamijenjene izrazima
function subst(e, map) {
  if (!e || typeof e !== 'object' || !e.t) return e; if (e.t === 'id' && map.has(e.s)) return { t: 'par', e: map.get(e.s), ty: map.get(e.s).ty, line: e.line };
  const r = { ...e }; for (const k of ['a', 'b', 'c', 'e', 'i', 'n', 'p', 'init', 'v']) if (Array.isArray(e[k])) r[k] = e[k].map(x => subst(x, map)); else if (e[k] && typeof e[k] === 'object' && e[k].t) r[k] = subst(e[k], map); return r;
}
function walkE(e, f) { if (!e || typeof e !== 'object') return; if (e.t) f(e); for (const k of ['a', 'b', 'c', 'e', 'i', 'n', 'p', 'init']) { const x = e[k]; if (Array.isArray(x)) x.forEach(y => walkE(y, f)); else if (x && typeof x === 'object' && x.t) walkE(x, f); } if (e.t === 'init' || e.t === 'vlit') e.v.forEach(y => walkE(y, f)); }
function walkS(b, fs, fe) {
  for (const s of b || []) {
    fs(s);
    if (s.t === 'decl') s.items.forEach(q => { if (q.init) walkE(q.init, fe); if (isArr(q.s.type)) q.s.type.d.forEach(z => walkE(z, fe)); });
    else if (s.t === 'if') { walkE(s.c, fe); walkS(s.a, fs, fe); walkS(s.e, fs, fe); }
    else if (s.t === 'while' || s.t === 'do') { walkE(s.c, fe); walkS(s.b, fs, fe); }
    else if (s.t === 'for') { if (s.a) walkS([s.a], fs, fe); walkE(s.c, fe); s.s.forEach(x => walkE(x, fe)); walkS(s.b, fs, fe); }
    else if (s.t === 'block') walkS(s.b, fs, fe);
    else if (s.t === 'switch') { walkE(s.c, fe); s.cs.forEach(q => { q.v.forEach(x => walkE(x, fe)); walkS(q.b, fs, fe); }); }
    else if (s.t === 'out') s.o.forEach(x => x.e && walkE(x.e, fe));
    else if (s.t === 'in') s.a.forEach(x => walkE(x.e, fe));
    else if (s.e) walkE(s.e, fe);
  }
}
// skupine pokazivača (tko komu dodjeljuje): pokazuje li skupina na polje (A) ili na jednu vrijednost
function groups(P) {
  const id = new Map(), par = [], flag = [], cell = [], rea = []; let nk = 0;
  const objs = new Map(), key = (o, d) => { if (!objs.has(o)) objs.set(o, nk++); const k = objs.get(o) + '@' + d; if (!id.has(k)) { id.set(k, par.length); par.push(par.length); flag.push(false); cell.push(false); rea.push(false); } return id.get(k); };
  const find = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  const place = e => {
    e = strip(e); if (!e) return null;
    if (e.t === 'id') return [e.s, 0]; if (e.t === 'mem') return [e.f, 0]; if (e.t === 'call') return [e.f, 0];
    if (e.t === 'idx' || e.t === 'deref') { const p = place(e.t === 'idx' ? e.a : e.e); return p && [p[0], p[1] + 1]; }
    if (e.t === 'addr') { const p = place(e.e); return p && [p[0], p[1] - 1]; }
    if (e.t === 'asg') return place(e.a); if (e.t === 'cond') return place(e.b) || place(e.c);
    if (e.t === 'bin' && (isPtr(e.ty) || isArr(e.ty))) return place(e.a);
    if (e.t === 'new' || e.t === 'realloc' || e.t === 'post' || e.t === 'pre') return e.t === 'new' || e.t === 'realloc' ? [e, 0] : place(e.e);
    return null;
  };
  const mark = (p, w) => { if (p) (w ? cell : flag)[find(key(p[0], p[1]))] = true; };
  const uni = (a, b, depth) => {
    if (!a || !b) return;
    for (let d = 0; d < depth; d++) { const x = find(key(a[0], a[1] + d)), y = find(key(b[0], b[1] + d)); if (x !== y) { par[x] = y; flag[y] = flag[y] || flag[x]; cell[y] = cell[y] || cell[x]; rea[y] = rea[y] || rea[x]; } }
  };
  const vd = t => (isV(t) ? 1 + vd(t.el) : t.p + (isArr(t) ? t.d.length : 0));
  const flow = (tyA, pa, e) => {
    e = strip(e); if (!e) return; const dep = vd(tyA); if (!dep) return;
    if (e.t === 'vlit') { e.v.forEach(x => flow(tyA.el, pa && [pa[0], pa[1] + 1], x)); return; } if (e.t === 'vfill') { if (e.b) flow(tyA.el, pa && [pa[0], pa[1] + 1], e.b); return; }
    if (e.t === 'cond') { flow(tyA, pa, e.b); flow(tyA, pa, e.c); return; }
    if (e.t === 'init') { e.v.forEach(x => flow(elem(tyA), pa && [pa[0], pa[1] + 1], x)); return; }
    if (e.t === 'addr' && strip(e.e).t === 'id' && !isArr(e.e.ty)) mark(pa, true);
    if (e.t === 'addr' && strip(e.e).t === 'id') { uni([pa[0], pa[1] + 1], place(e.e), dep - 1); return; }
    if (e.t === 'addr' && strip(e.e).t === 'mem') { mark(pa, true); uni([pa[0], pa[1] + 1], place(e.e), dep - 1); return; }
    if (e.t === 'addr' && pa && (pa[0].refp || pa[0].one) && strip(e.e).t !== 'id') { mark(pa, true); if (dep > 1) uni([pa[0], pa[1] + 1], place(e.e), dep - 1); return; }
    if (e.t === 'addr' && strip(e.e).t === 'idx' && isSt(e.e.ty) && pa && self.ZDyn.oo && self.ZDyn.oo.has(e.e.ty.s) && /^_(?:this$|ref_)/.test(pa[0].name || '')) return;
    if (e.t === 'addr' && strip(e.e).t === 'idx' && isSt(e.e.ty) && !(strip(strip(e.e).i).t === 'num' && strip(strip(e.e).i).v === 0)) { mark(pa, true); return; }
    uni(pa, place(e), dep);
  };
  const fe = fn => e => {
    if (e.t === 'asg' && e.op === '=') flow(e.a.ty, place(e.a), e.b);
    if (e.t === 'new') { if (e.n || e.arr) mark([e, 0]); if (e.init && isPtr(e.el)) e.init.v.forEach(x => flow(e.el, [e, 1], x)); if (e.init && isSt(e.el)) { const S = P.structs.get(e.el.s); const one = v => v.forEach((x, k) => S.fields[k] && flow(S.fields[k].type, [S.fields[k], 0], x)); if (e.n) e.init.v.forEach(x => x.t === 'init' && one(x.v)); else one(e.init.v); } }
    if (e.t === 'realloc') { mark([e, 0]); rea[find(key(e, 0))] = true; uni([e, 0], place(e.p), e.ty.p); }
    if (e.t === 'idx' && (isPtr(e.a.ty) || isArr(e.a.ty))) { const l = strip(e.i); if (!(l.t === 'num' && l.v === 0)) mark(place(e.a)); }
    if (e.t === 'bin' && (isPtr(e.ty) || isArr(e.ty)) && (isPtr(e.a.ty) || isArr(e.a.ty))) mark(place(e.a));
    if ((e.t === 'pre' || e.t === 'post') && isPtr(e.ty)) mark(place(e.e));
    if (e.t === 'bin' && /^[!=]=$/.test(e.op) && isPtr(e.a.ty) && isPtr(e.b.ty) && strip(e.b).t !== 'null' && strip(e.a).t !== 'null') uni(place(e.a), place(e.b), e.a.ty.p);
    if (e.t === 'call') e.a.forEach((x, k) => { const p = e.f.params[k]; if (p) { if (p.type.ref) uni([p, 0], place(x), vd(p.type)); else flow(p.type, [p, 0], x); } });
    if (e.t === 'vm' && /^(push|insert)$/.test(e.op)) { const p = place(e.e); flow(e.e.ty.el, p && [p[0], p[1] + 1], e.a[e.a.length - 1]); }
    if (e.t === 'swap') uni(place(e.a[0]), place(e.a[1]), e.a[0].ty.p);
  };
  const fs = fn => s => {
    if (s.t === 'decl') s.items.forEach(q => { if (isArr(q.s.type)) mark([q.s, 0]); if (q.init) { if (q.init.t === 'init' && isSt(q.s.type)) P.structs.get(q.s.type.s).fields.forEach((f, k) => q.init.v[k] && flow(f.type, [f, 0], q.init.v[k])); else flow(q.s.type, [q.s, 0], q.init); } });
    if (s.t === 'return' && s.e && fn) flow(fn.ret, [fn, 0], s.e);
    if (s.t === 'del' && s.arr) mark(place(s.e));
  };
  for (const S of new Set(P.structs.values())) (S.fields || []).forEach(f => { if (isArr(f.type)) mark([f, 0]); });
  for (const it of P.items) { if (it.t === 'fn') walkS(it.f.body, fs(it.f), fe(it.f)); if (it.t === 'glob') walkS([it.d], fs(null), fe(null)); }
  return { isR: e => { const p = place(e); return !!p && rea[find(key(p[0], p[1]))]; }, isA: e => { const p = place(e); return !!p && flag[find(key(p[0], p[1]))]; }, isAt: (o, d) => flag[find(key(o, d))], mixed: e => { const p = place(e); if (!p) return false; const r = find(key(p[0], p[1])); return flag[r] && cell[r]; } };
}

// C: parametar T *x koji se koristi samo kao *x (poziv f(&a)) → referenca, za jezike bez pokazivača
function toRefs(P, G) {
  const cand = new Set(), fns = P.items.filter(z => z.t === 'fn').map(z => z.f), calls = [];
  for (const f of fns) for (const p of f.params) { const t = p.type; if (isPtr(t) && !isArr(t) && !t.ref && !(t.p === 1 && /^(struct|char)$/.test(t.k)) && !G.isAt(p, 0)) cand.add(p); }
  const each = fe => { for (const it of P.items) if (it.t === 'fn') walkS(it.f.body, () => {}, fe); };
  each(e => { if (e.t === 'call') calls.push(e); });
  for (let ch = true; ch;) {
    ch = false; const ok = new Map(), all = new Map();
    each(e => {
      if (e.t === 'id' && cand.has(e.s)) all.set(e.s, (all.get(e.s) || 0) + 1);
      if (e.t === 'deref') { const q = strip(e.e); if (q.t === 'id' && cand.has(q.s)) ok.set(q.s, (ok.get(q.s) || 0) + 1); }
      if (e.t === 'call') e.a.forEach((x, k) => { const q = strip(x); if (q.t === 'id' && cand.has(q.s) && cand.has(e.f.params[k])) ok.set(q.s, (ok.get(q.s) || 0) + 1); });
    });
    const drop = new Set(); for (const [p, n] of all) if ((ok.get(p) || 0) !== n) drop.add(p);
    for (const e of calls) e.a.forEach((x, k) => { const p = e.f.params[k], q = strip(x); if (cand.has(p) && !(q.t === 'addr' || q.t === 'id' && cand.has(q.s))) drop.add(p); });
    for (const p of drop) { cand.delete(p); ch = true; }
  }
  for (const e of calls) e.a.forEach((x, k) => { if (cand.has(e.f.params[k])) { const q = strip(x); if (q.t === 'addr') e.a[k] = strip(q.e); } });
  const seen = new Set();
  each(e => {
    if (seen.has(e)) return; seen.add(e);
    if (e.t === 'deref') { const q = strip(e.e); if (q.t === 'id' && cand.has(q.s)) { const t = e.ty; delete e.e; delete e.arrow; e.t = 'id'; e.s = q.s; e.ty = { ...t, ref: true }; } }
    else if (e.t === 'id' && cand.has(e.s)) e.ty = { ...elem(e.s.type), ref: true };
  });
  for (const p of cand) p.type = { ...elem(p.type), ref: true };
}

function rawChars(P) {
  // atribut char a[10] koji se koristi samo po znakovima ostaje polje znakova (znak a[10])
  { const all = new Map(), el = new Map(), as = new Set(), inc = (m, f) => m.set(f, (m.get(f) || 0) + 1), top = e => { let k = 0; e = strip(e); while (e && e.t === 'idx') { k++; e = strip(e.a); } return e && e.t === 'mem' && e.f && e.f.type.k === 'char' && !e.f.type.p && isArr(e.f.type) && k === e.f.type.d.length ? e.f : null; };
    for (const it of P.items) if (it.t === 'fn') walkS(it.f.body, () => {}, e => { if (e.t === 'mem' && e.f) inc(all, e.f); if (e.t === 'idx') { const f = top(e); if (f) inc(el, f); } if (e.t === 'asg') { const f = top(e.a); if (f) as.add(f); } if (e.t === 'addr') { const f = top(e.e); if (f) as.delete(f), inc(all, f); } });
    for (const f of as) if (all.get(f) === el.get(f)) f.type.raw = true; }
  // isto za lokalna i globalna polja bez početne vrijednosti: char stog[50] nad kojim se radi samo stog[v]
  { const dc = new Set(), all = new Map(), el = new Map(), as = new Set(), inc = (m, f) => m.set(f, (m.get(f) || 0) + 1), top = e => { e = strip(e); const q = e && e.t === 'idx' ? strip(e.a) : null; return q && q.t === 'id' && q.s.type.k === 'char' && !q.s.type.p && isArr(q.s.type) && q.s.type.d.length === 1 ? q.s : null; };
    const D = s => { if (s.t === 'decl') s.items.forEach(q => { if (!q.init && q.s.type.k === 'char' && !q.s.type.p && isArr(q.s.type) && q.s.type.d.length === 1) dc.add(q.s); }); };
    const S = new Set(), E = e => { if (S.has(e)) return; S.add(e); if (e.t === 'id' && e.s && e.s.type) inc(all, e.s); if (e.t === 'idx') { const f = top(e); if (f) inc(el, f); } if (e.t === 'asg') { const f = top(e.a), b = strip(e.b); if (f) { as.add(f); if (b.t === 'chr' && /^'\\0'$/.test(b.s) || b.t === 'num') inc(all, f); } } if (e.t === 'addr') { const f = top(e.e); if (f) inc(all, f); } };
    for (const it of P.items) { if (it.t === 'fn') walkS(it.f.body, D, E); if (it.t === 'glob') walkS([it.d], D, E); }
    for (const f of as) if (dc.has(f) && all.get(f) === el.get(f)) f.type.raw = true; }
  // matrica znakova char p[8][9]: svugdje se koristi samo p[i][j] ili se cijela predaje funkciji
  { const M = s => s && s.type && s.type.k === 'char' && !s.type.p && isArr(s.type) && s.type.d.length === 2, ms = new Set(), no = new Set(), ok = new Set();
    const D = s => { if (s.t === 'decl') s.items.forEach(q => { if (M(q.s)) { ms.add(q.s); if (q.init) no.add(q.s); } }); };
    const E = e => { if (e.t === 'idx') { const a = strip(e.a); if (a.t === 'idx' && strip(a.a).t === 'id') ok.add(strip(a.a)); } if (e.t === 'call' && e.f && e.f.params) e.a.forEach((x, i) => { const q = strip(x); if (q.t === 'id' && M(q.s) && e.f.params[i] && M(e.f.params[i])) ok.add(q); }); };
    const F = e => { if (e.t === 'id' && M(e.s)) { ms.add(e.s); if (!ok.has(e)) no.add(e.s); } };
    for (const f of [E, F]) for (const it of P.items) { if (it.t === 'fn') { it.f.params.forEach(p => M(p) && ms.add(p)); walkS(it.f.body, D, f); } if (it.t === 'glob') walkS([it.d], D, f); }
    if (ms.size && !no.size) ms.forEach(s => { s.type.raw = true; }); }
  for (const it of P.items) if (it.t === 'fn') {
    const nw = new Map(), no = new Set(), id = e => { e = strip(e); return e && e.t === 'id' ? e.s : null; };
    const src = (s, e) => { const q = strip(e); if (s && s.type.k === 'char' && s.type.p === 1 && !isArr(s.type)) { if (q && q.t === 'new' && !q.init) nw.set(s, [...(nw.get(s) || []), q]); else if (q && q.t !== 'null') no.add(s); } };
    let el = new Set();
    walkS(it.f.body, s => { if (s.t === 'decl') s.items.forEach(q => q.init && src(q.s, q.init)); if (s.t === 'in') s.a.forEach(q => no.add(id(q.e))); if (/^(getline|return)$/.test(s.t)) no.add(id(s.e)); },
      e => { if (e.t === 'asg') { src(id(e.a), e.b); no.add(id(e.b)); const a = strip(e.a); if (a.t === 'idx' && id(a.a)) el.add(id(a.a)); } if (/^(strcpy|strcat|strcmp|call|swap|math)$/.test(e.t)) e.a.forEach(x => no.add(id(x))); if (/^(len|addr)$/.test(e.t)) no.add(id(e.e)); });
    for (const [s, N] of nw) if (!no.has(s) && el.has(s) && !s.glob && !s.param) { s.type.raw = true; N.forEach(n => { n.raw = true; n.el = { ...n.el, raw: true }; }); }
  }
}

/* ---------- switch → niz ako / inače ako (Python, pseudokod; C# kad slučajevi propadaju u sljedeći) ---------- */
function lowSwitch(P, to) {
  const PY = to === 'py' || to === 'pseudo', names = new Set();
  // break koji pripada ovom switchu
  const hasB = b => (b || []).some(s => s.t === 'break' || (s.t === 'if' ? hasB(s.a) || hasB(s.e) : s.t === 'block' ? hasB(s.b) : false));
  const ends = b => { const s = b.filter(z => z.t !== 'com').slice(-1)[0]; return !!s && (/^(break|return|continue)$/.test(s.t) || s.t === 'block' && ends(s.b) || s.t === 'if' && !!s.e && ends(s.a) && ends(s.e)); };
  const neg = c => { const q = strip(c), I = { '==': '!=', '!=': '==', '<': '>=', '>': '<=', '<=': '>', '>=': '<' }; return q.t === 'bin' && I[q.op] ? { ...q, op: I[q.op] } : q.t === 'un' && q.op === '!' ? q.e : { t: 'un', op: '!', e: q, ty: BOOL, line: c.line }; };
  const cut = b => {
    const o = [];
    for (let k = 0; k < b.length; k++) {
      const s = b[k], rest = b.slice(k + 1);
      if (s.t === 'break') return o; if (/^(return|continue)$/.test(s.t)) { o.push(s); return o; }
      if (s.t === 'block' && hasB(s.b)) { o.push(...cut([...s.b, ...rest])); return o; }
      if (s.t === 'if' && (hasB(s.a) || hasB(s.e))) { const e = cut([...(s.e || []), ...rest]); const a = cut([...s.a, ...rest]); if (a.length || !e.length) o.push({ ...s, a, e: e.length ? e : null }); else o.push({ ...s, c: neg(s.c), a: e, e: null }); return o; }
      o.push(s);
    }
    return o;
  };
  const low = s => {
    const full = s.cs.map(() => null); for (let k = s.cs.length - 1; k >= 0; k--) full[k] = ends(s.cs[k].b) || k === s.cs.length - 1 ? s.cs[k].b : [...s.cs[k].b, ...full[k + 1]];
    const br = s.cs.map((q, k) => ({ q, b: cut(full[k]) })), df = br.find(z => z.q.def); let L = br.filter(z => !z.q.def);
    if (!df || !df.b.some(z => z.t !== 'com')) L = L.filter(z => z.b.length);
    const pre = []; let c = strip(s.c); const nc = L.reduce((n, z) => n + z.q.v.length, 0);
    let simple = c.t === 'id' || c.t === 'mem' || c.t === 'num'; walkE(c, z => { if (/^(pre|post|asg|call)$/.test(z.t)) simple = false; }); if (c.t === 'idx') simple = nc === 1;
    if (!simple) { let n = 'izbor', k = 2; while (names.has(n)) n = 'izbor' + k++; names.add(n); const t = { k: c.ty.k === 'bool' ? 'int' : c.ty.k, p: 0, ...(c.ty.lg ? { lg: true } : {}) }, y = { name: n, type: t }; pre.push({ t: 'decl', items: [{ s: y, init: s.c }], line: s.line }); c = { t: 'id', s: y, ty: t, line: s.line }; }
    let e = df && df.b.length ? df.b : null, f = null;
    if (df && df.q.com.length && df.b.length) e = [{ t: 'com', com: df.q.com, blank: false }, ...df.b];
    for (const z of L.reverse()) { const cd = z.q.v.map(v => ({ t: 'bin', op: '==', a: { ...c }, b: v, ty: BOOL, line: s.line })).reduce((a, b) => ({ t: 'bin', op: '||', a, b, ty: BOOL, line: s.line })); f = { t: 'if', c: cd, a: z.q.com.length ? [{ t: 'com', com: z.q.com, blank: false }, ...z.b] : z.b, e, line: s.line }; e = [f]; }
    const r = [...pre, ...(e || (pre.length ? [] : [{ t: 'expr0' }]))].filter(z => z.t !== 'expr0'); if (r.length) { r[0] = { ...r[0], com: s.com, blank: s.blank, trail: r[0].trail || s.trail }; } return r;
  };
  const native = s => {
    if (PY) return false;
    if (to === 'java' && s.cs.some(q => q.v.some(v => !/^(num|chr|bool)$/.test(strip(v).t) && !(strip(v).t === 'un' && strip(strip(v).e).t === 'num')))) return false;
    if (/^(java|cs|js)$/.test(to) && s.c.ty.k === 'bool') return false;
    return to !== 'cs' || s.cs.every((q, k) => k === s.cs.length - 1 || ends(q.b));
  };
  const go = b => { const o = []; for (const s of b) {
    for (const q of ['a', 'e', 'b']) if (Array.isArray(s[q]) && /^(if|while|do|for|block)$/.test(s.t)) s[q] = go(s[q]);
    if (s.t === 'switch') { s.cs.forEach(q => { q.b = go(q.b); }); if (native(s)) o.push(s); else o.push(...low(s)); } else o.push(s);
  } return o; };
  for (const it of P.items) if (it.t === 'fn') { names.clear(); P.items.forEach(z => z.t === 'glob' && z.d.items.forEach(q => names.add(q.s.name))); it.f.params.forEach(q => names.add(q.name)); walkS(it.f.body, s => s.t === 'decl' && s.items.forEach(q => names.add(q.s.name)), () => {}); it.f.body = go(it.f.body); }
}

// Python, pseudokod: ++ i -- unutar uvjeta, ispisa i return (a[n++] = x i int y = a[n++] rješava hoist)
function lowUpdD(P) {
  const KS = ['a', 'b', 'c', 'e', 'i', 'n', 'p', 'init'], up = x => x.t === 'pre' || x.t === 'post';
  const has = x => { if (!x || typeof x !== 'object' || x.t === 'lam') return false; if (up(x)) return true; return KS.some(k => Array.isArray(x[k]) ? x[k].some(has) : x[k] && x[k].t && has(x[k])) || x.t === 'init' && x.v.some(has); };
  const no = l => bad('++ ili -- unutar && , || ili ? : se ovdje ne prevodi', l), ONE = { t: 'num', v: 1, s: '1', ty: INT };
  // ++ iza &&, || ili ? : izvodi se samo ako se taj dio izraza računa → pomoćna varijabla i grananje
  const names = new Set(), fresh = (b, ty) => { let n = b, k = 2; while (names.has(n)) n = b + k++; names.add(n); return { name: n, type: { ...ty, cn: false, ref: false } }; }, idn = s => ({ t: 'id', s, ty: s.type }), dcl = (s, init) => ({ t: 'decl', items: [{ s, init }] }), asgS = (s, b) => ({ t: 'expr', e: { t: 'asg', op: '=', a: idn(s), b, ty: s.type } }), neg = e => ({ t: 'un', op: '!', e, ty: BOOL }), LGC = x => x.t === 'bin' && /^(&&|\|\|)$/.test(x.op);
  const kidsO = (x, f) => { const one = k => { if (Array.isArray(x[k])) x[k].forEach((q, i) => f(q, k, i)); else if (x[k] && x[k].t && k !== 's') f(x[k], k); }; (x.t === 'asg' ? ['b', 'a'] : KS).forEach(one); if (x.t === 'init') x.v.forEach((q, i) => f(q, 'v', i)); };
  const condU = (x, c) => { if (!x || typeof x !== 'object' || x.t === 'lam') return false; if (up(x) && c) return true; let r = false; kidsO(x, (q, k) => { r = r || condU(q, c || LGC(x) && k === 'b' || x.t === 'cond' && k !== 'a'); }); return r; };
  const clE = x => (Array.isArray(x) ? x.map(clE) : x && typeof x === 'object' && x.t ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 's' || k === 'f' || k === 'ty' ? v : clE(v)])) : x);
  const rootS = e => { e = strip(e); while (e && e.t !== 'id') e = strip(e.t === 'mem' || e.t === 'deref' ? e.e : e.t === 'idx' ? e.a : null); return e && e.s; };
  const one1 = (v, f) => { if (condU(v)) { const r = hard(v); return [...r.pre, f(r.e)]; } const m = mul([v], false); if (m) return [f(m.r[0]), ...m.B]; const r = low(v, false); return [...r.pre, f(r.e), ...r.post]; };
  const hard = e0 => {
    const pre = [], mods = n => { const r = new Set(); walkE(n, x => { if (up(x)) r.add(rootS(x.e)); else if (x.t === 'asg') r.add(rootS(x.a)); }); return r; }, uses = (n, M) => { let r = false; walkE(n, x => { if (x.t === 'id' && M.has(x.s)) r = true; }); return r; };
    const H = x => {
      if (!x || typeof x !== 'object' || !has(x)) return x;
      if (up(x)) { const e = H(x.e); pre.push({ t: 'expr', line: x.line, e: { ...x, e } }); return x.t === 'pre' ? e : { t: 'bin', op: x.op[0] === '+' ? '-' : '+', a: e, b: ONE, ty: x.ty, line: x.line }; }
      if (LGC(x)) { if (!has(x.b)) return { ...x, a: H(x.a) }; const t = fresh('uvjet', BOOL); pre.push(...one1(x.a, v => dcl(t, v)), { t: 'if', c: x.op === '&&' ? idn(t) : neg(idn(t)), a: one1(x.b, v => asgS(t, v)), e: null }); return idn(t); }
      if (x.t === 'cond') { const c = H(x.a); if (!has(x.b) && !has(x.c)) return { ...x, a: c }; const t = fresh('rez', x.ty); pre.push(dcl(t, null), { t: 'if', c, a: one1(x.b, v => asgS(t, v)), e: one1(x.c, v => asgS(t, v)) }); return idn(t); }
      const K = []; kidsO(x, (q, k, i) => K.push([q, k, i])); const M = K.map(([q]) => (has(q) ? mods(q) : new Set())), y = { ...x };
      K.forEach(([q, k, i], n) => { let v = H(q); const L = new Set(M.slice(n + 1).flatMap(z => [...z])); if (L.size && uses(v, L) && q.ty && !isPtr(q.ty) && !isArr(q.ty) && /^(int|double|bool|char|string)$/.test(q.ty.k) && !(x.t === 'asg' && k === 'a')) { const t = fresh('prije', q.ty); pre.push(dcl(t, v)); v = idn(t); } if (i === undefined) y[k] = v; else { if (y[k] === x[k]) y[k] = [...x[k]]; y[k][i] = v; } });
      return y;
    };
    return { e: H(clE(e0)), pre, post: [] };
  };
  const conj = e => { e = strip(e); return e.t === 'bin' && e.op === '&&' ? [...conj(e.a), ...conj(e.b)] : [e]; }, and = L => L.reduce((a, b) => ({ t: 'bin', op: '&&', a, b, ty: BOOL, line: a.line })), brkN = c => ({ t: 'if', c: neg(c), a: [{ t: 'break' }], e: null });
  const cont = (L, f) => L.flatMap(s => { if (s.t === 'continue') return [...f(), s]; if (s.t === 'if' || s.t === 'block') for (const k of ['a', 'e', 'b']) if (Array.isArray(s[k])) s[k] = cont(s[k], f); return [s]; });
  const preB = c => { const m = condU(c) ? null : mul([c], true); if (m) { const r = has(m.r[0]) ? low(m.r[0], true) : { pre: [], e: m.r[0] }; return { pre: [...m.B, ...r.pre], e: r.e }; } return low(c, true); };
  const low = (e, before) => {
    if (condU(e)) return hard(e);
    const pre = [], post = [];
    const go = (x, c) => {
      if (!x || typeof x !== 'object' || !has(x)) return x;
      if (up(x)) { if (c) no(x.line); const q = { t: 'expr', e: { ...x } }; if (x.t === 'post' && !before) { post.push(q); return x.e; } pre.push(q); return x.t === 'pre' ? x.e : { t: 'bin', op: x.op[0] === '+' ? '-' : '+', a: x.e, b: ONE, ty: x.e.ty, line: x.line }; }
      const y = { ...x }; if (x.t === 'cond' || x.t === 'bin' && /^(&&|\|\|)$/.test(x.op)) { const f = 'a'; for (const k of ['a', 'b', 'c']) if (x[k]) y[k] = go(x[k], c || k !== f); return y; }
      for (const k of KS) if (Array.isArray(x[k])) y[k] = x[k].map(q => go(q, c)); else if (x[k] && x[k].t && k !== 's') y[k] = go(x[k], c); if (x.t === 'init') y.v = x.v.map(q => go(q, c)); return y;
    };
    return { e: go(e, false), pre, post };
  };
  // ista varijabla više puta u naredbi (x++ + ++x): slijeva udesno s pomakom, a promjena se zapisuje jednom
  const mul = (R, before) => {
    const ev = new Map(), LG = x => x.t === 'cond' || x.t === 'bin' && /^(&&|\|\|)$/.test(x.op), d = x => (x.op[0] === '+' ? 1 : -1), isId = x => strip(x).t === 'id' && strip(x).s && !isPtr(x.ty);
    const kids = (x, f) => { if (x.t === 'asg') { f(x.b, 'b'); if (x.op !== '=' || strip(x.a).t !== 'id') f(x.a, 'a'); return; } if (x.t === 'cond') { f(x.a, 'a'); f(x.b, 'b'); f(x.c, 'c'); return; } for (const k of KS) if (Array.isArray(x[k])) x[k].forEach((q, i) => f(q, k, i)); else if (x[k] && x[k].t && k !== 's') f(x[k], k); if (x.t === 'init') x.v.forEach((q, i) => f(q, 'v', i)); };
    const E1 = (s, z) => { if (!ev.has(s)) ev.set(s, []); ev.get(s).push(z); };
    const scan = (x, c) => { if (!x || typeof x !== 'object' || x.t === 'lam') return; if (up(x) && isId(x.e)) { E1(strip(x.e).s, { u: x, c }); return; } if (x.t === 'id' && x.s) { E1(x.s, {}); return; } if (LG(x)) { const f = 'a'; kids(x, (q, k) => scan(q, c || k !== f)); return; } kids(x, q => scan(q, c)); };
    R.forEach(x => scan(x, false)); const M = new Map(), tg = R.length === 1 && R[0].t === 'asg' && R[0].op === '=' && strip(R[0].a).t === 'id' ? strip(R[0].a).s : null;
    for (const [s, L] of ev) { const U = L.filter(z => z.u); if (!U.length || U.some(z => z.c)) continue; if (s !== tg) { if (L.length < 2) continue; if (U.length === 1 && (U[0].u.t === 'pre' ? L[0].u : !before && L[L.length - 1].u)) continue; } M.set(s, { o: 0, t: U.reduce((a, z) => a + d(z.u), 0), u: U[0].u }); }
    if (!M.size) return null;
    const off = (e, k) => (k ? { t: 'bin', op: k > 0 ? '+' : '-', a: e, b: { t: 'num', v: Math.abs(k), s: String(Math.abs(k)), ty: INT }, ty: e.ty.k === 'char' ? INT : e.ty, line: e.line } : e);
    const go = x => { if (!x || typeof x !== 'object' || x.t === 'lam') return x; if (up(x) && isId(x.e) && M.has(strip(x.e).s)) { const m = M.get(strip(x.e).s); m.o += d(x); return off(strip(x.e), m.o - (x.t === 'pre' ? 0 : d(x)) - (before ? m.t : 0)); } if (x.t === 'id') return M.has(x.s) ? off(x, M.get(x.s).o - (before ? M.get(x.s).t : 0)) : x; const y = { ...x }; kids(x, (q, k, i) => { if (i === undefined) y[k] = go(q); else { if (y[k] === x[k]) y[k] = [...x[k]]; y[k][i] = go(q); } }); return y; };
    const r = R.map(go), B = []; for (const [s, m] of M) if (s !== tg && m.t) { const id = strip(m.u.e), n = Math.abs(m.t); B.push({ t: 'expr', line: m.u.line, e: n === 1 ? { t: 'post', op: m.t > 0 ? '++' : '--', e: id, ty: id.ty, line: m.u.line } : { t: 'asg', op: m.t > 0 ? '+=' : '-=', a: id, b: { t: 'num', v: n, s: String(n), ty: INT }, ty: id.ty, line: m.u.line } }); }
    return { r, B };
  };
  const brk = (L, ty) => L.some(s => s.t === ty || (s.t === 'if' || s.t === 'block') && ['a', 'e', 'b'].some(k => Array.isArray(s[k]) && brk(s[k], ty)));
  const st = s => {
    for (const k of ['a', 'e', 'b']) if (Array.isArray(s[k]) && /^(if|while|do|for|block)$/.test(s.t)) s[k] = s[k].flatMap(st);
    return st0(s);
  };
  const st0 = s => {
    let m;
    if (s.t === 'if' && condU(s.c)) { const C = conj(s.c), k = C.findIndex(has); if (!s.e && k > 0) { const r = preB(and(C.slice(k))); return [{ ...s, c: and(C.slice(0, k)), a: [...r.pre, { ...s, c: r.e, com: null, trail: null, blank: false }] }]; } const r = hard(s.c); return [...r.pre, { ...s, c: r.e }]; }
    if (s.t === 'while' && s.c.t !== 'more' && condU(s.c)) { const C = conj(s.c), k = C.findIndex(has), B = []; for (const c of C.slice(k)) if (has(c)) { const r = preB(c); B.push(...r.pre, brkN(r.e)); } else B.push(brkN(c)); s.c = k ? and(C.slice(0, k)) : { t: 'bool', v: true, ty: BOOL }; s.b = [...B, ...s.b]; return [s]; }
    if (s.t === 'do' && has(s.c) && (brk(s.b, 'continue') || condU(s.c))) { const T = s.c, E = () => { const r = preB(clE(T)); return [...r.pre, brkN(r.e)]; }; if (!brk(s.b, 'continue')) { const r = preB(T); s.c = r.e; const D = r.pre.filter(z => z.t === 'decl'); s.b = [...s.b, ...r.pre]; if (!D.length) return [s]; s.c = { t: 'bool', v: true, ty: BOOL }; return [{ ...s, t: 'while', b: [...s.b, brkN(r.e)] }]; } s.b = [...cont(s.b, E), ...E()]; return [{ ...s, t: 'while', c: { t: 'bool', v: true, ty: BOOL } }]; }
    if (s.t === 'for' && (has(s.c) || (s.s || []).some(x => up(strip(x)) ? has(strip(x).e) : has(x)))) { const U = () => (s.s || []).flatMap(x => st({ t: 'expr', e: clE(x) })), W = { t: 'while', c: s.c || { t: 'bool', v: true, ty: BOOL }, b: [...cont(s.b, U), ...U()], line: s.line }; const R = [...(s.a ? st(s.a) : []), ...st0(W)]; if (R.length) R[0] = { ...R[0], com: s.com, blank: s.blank, trail: R[0].trail || s.trail }; return R; }
    if (/^(expr|decl)$/.test(s.t) && s.t === 'decl' && s.items.length > 1 && s.items.some(q => q.init && has(q.init))) return s.items.flatMap((q, k) => st({ ...s, items: [q], ...(k ? { com: null, trail: null, blank: false } : {}) }));
    if (s.t === 'decl' && s.items.length === 1 && s.items[0].init && condU(s.items[0].init)) { const q = s.items[0], x = strip(q.init); if (x.t === 'cond' && !has(x.a) && !isPtr(q.s.type)) { q.init = null; return [s, { t: 'if', c: x.a, a: one1(x.b, v => asgS(q.s, v)), e: one1(x.c, v => asgS(q.s, v)) }]; } const r = hard(q.init); q.init = r.e; return [...r.pre, s]; }
    if (s.t === 'expr' && s.e && condU(s.e)) { const r = hard(s.e); s.e = r.e; return [...r.pre, ...(/^(id|num|bool)$/.test(strip(r.e).t) ? [] : [s])]; }
    if (s.t === 'expr' && s.e && strip(s.e).t === 'asg' && has(s.e) && (m = mul([strip(s.e)], false))) { s.e = m.r[0]; return [s, ...m.B]; }
    if (s.t === 'decl' && s.items.length === 1 && s.items[0].init && has(s.items[0].init) && (m = mul([s.items[0].init], false))) { s.items[0].init = m.r[0]; return [s, ...m.B]; }
    if (s.t === 'return' && has(s.e) && (m = mul([s.e], true))) { s.e = m.r[0]; return [...m.B, ...st(s)]; }
    if (s.t === 'if' && has(s.c) && (m = mul([s.c], true))) { s.c = m.r[0]; return [...m.B, ...(has(s.c) ? st({ ...s, a: [], e: null }).slice(0, -1) : []), s]; }
    if (s.t === 'out' && s.o && s.o.some(q => q.e && has(q.e))) { const Q = s.o.filter(q => q.e); if ((m = mul(Q.map(q => q.e), false))) { const it = m.r[Symbol.iterator](); s.o = s.o.map(q => (q.e ? { ...q, e: it.next().value } : q)); const z = st(s); return [...z, ...m.B]; } }
    if (s.t === 'return' && has(s.e)) { const r = low(s.e, true); s.e = r.e; return [...r.pre, s]; }
    if (s.t === 'if' && has(s.c)) { const r = low(s.c, true); s.c = r.e; return [...r.pre, s]; }
    if (s.t === 'out' && s.o && s.o.some(q => q.e && has(q.e))) { const pre = [], post = []; s.o = s.o.map(q => { if (!q.e) return q; const r = low(q.e, false); pre.push(...r.pre); post.push(...r.post); return { ...q, e: r.e }; }); return [...pre, s, ...post]; }
    if (s.t === 'while' && s.c.t !== 'more' && has(s.c)) { const v0 = !brk(s.b, 'break') && mul([clE(s.c)], false); if (v0 && !has(v0.r[0])) { s.c = v0.r[0]; s.b = [...v0.B, ...s.b]; return [s, ...v0.B.map(q => ({ ...q }))]; } const v1 = mul([clE(s.c)], true); if (v1 && !has(v1.r[0])) { s.c = { t: 'bool', v: true, ty: BOOL }; s.b = [...v1.B, brkN(v1.r[0]), ...s.b]; return [s]; } const r = low(s.c, false); if (!r.pre.length && !brk(s.b, 'break')) { s.c = r.e; s.b = [...r.post, ...s.b]; return [s, ...r.post.map(q => ({ ...q }))]; } const q = low(s.c, true); s.c = { t: 'bool', v: true, ty: BOOL }; s.b = [...q.pre, { t: 'if', c: { t: 'un', op: '!', e: q.e, ty: BOOL }, a: [{ t: 'break' }], e: null }, ...s.b]; return [s]; }
    if (s.t === 'do' && has(s.c) && !brk(s.b, 'continue')) { const v1 = mul([clE(s.c)], true); if (v1 && !has(v1.r[0])) { s.c = v1.r[0]; s.b = [...s.b, ...v1.B]; return [s]; } const r = low(s.c, true); s.c = r.e; s.b = [...s.b, ...r.pre]; return [s]; }
    return [s];
  };
  for (const it of P.items) if (it.t === 'fn') { names.clear(); P.items.forEach(z => z.t === 'glob' && z.d.items.forEach(q => names.add(q.s.name))); it.f.params.forEach(q => names.add(q.name)); walkS(it.f.body, s => s.t === 'decl' && s.items.forEach(q => names.add(q.s.name)), () => {}); it.f.body = it.f.body.flatMap(st); }
}

/* ---------- ispis ---------- */
const RES = {
  py: /^(and|as|assert|async|await|class|def|del|elif|except|finally|from|global|import|in|is|lambda|nonlocal|not|or|pass|raise|try|with|yield|None|True|False|print|input|len|int|float|str|range|list|dict|set|min|max|abs|sum|sys|copy|math|random|rijec|redak)$/,
  js: /^(arguments|await|catch|class|debugger|delete|export|extends|finally|function|import|in|instanceof|let|new|super|this|throw|try|typeof|var|with|yield|null|undefined|console|process|prompt|rijec|rijeci|imaRijeci)$/,
  java: /^(abstract|assert|boolean|byte|catch|class|extends|final|finally|implements|import|instanceof|interface|native|new|null|package|private|protected|public|super|synchronized|this|throw|throws|transient|try|sc|args|Main|String|Math|System)$/,
  cs: /^(abstract|as|base|byte|catch|checked|class|decimal|delegate|event|explicit|extern|finally|fixed|foreach|implicit|in|interface|internal|is|lock|new|null|object|operator|out|override|params|private|protected|public|readonly|ref|sbyte|sealed|stackalloc|string|this|throw|try|typeof|uint|ulong|unchecked|unsafe|ushort|using|virtual|volatile|bool|Program|Main|Console|Math|rijeci|rp|Rijec|ImaRijeci)$/,
  c: /^(printf|scanf|malloc|free|main)$/, cpp: /^(class|new|delete|this|public|private|template|typename|namespace|using|try|catch|throw|cout|cin|endl|string|bool)$/,
  pseudo: /^(ako|je|onda|inače|inace|dok|činiti|ciniti|čini|cini|za|do|korakom|svaki|I|ili|ILI|ne|NE|div|DIV|mod|MOD|izlaz|ispis|ulaz|vrati|funkcija|struktura|početak|pocetak|kraj|novi|obriši|obrisi|istina|laž|laz|cijeli|decimalni|realni|znak|znakovi|logički|duljina)$/,
};
function emit(P, to, from) {
  const HL = /^(py|js|java|cs|pseudo)$/.test(to), OBJ = /^(py|js|java|cs)$/.test(to), PTRL = !OBJ, C = to === 'c', CPP = to === 'cpp', PY = to === 'py', JS = to === 'js', JV = to === 'java', CS = to === 'cs', PS = to === 'pseudo';
  lowSwitch(P, to);
  if (PY || PS) lowUpdD(P);
  // polje znakova je u višim jezicima tekst: prolazi se do njegova kraja
  if (HL) for (const it of P.items) if (it.t === 'fn') walkS(it.f.body, s => { if (s.t === 'for' && s.rng && isArr(s.rng.ty) && s.rng.ty.k === 'char' && !s.rng.ty.p && s.rng.ty.d.length === 1) s.c = { ...s.c, b: { t: 'len', e: s.rng, ty: INT } }; }, () => {});
  let G = groups(P); if (OBJ) { toRefs(P, G); G = groups(P); }
  const use = new Set(), IND = '    ';
  // pomoćne funkcije algoritama i imenovane lambde stoje ispred ostalih funkcija
  { const g = P.items.filter(z => z.t === 'fn' && z.f.gen), r = P.items.filter(z => !(z.t === 'fn' && z.f.gen)), k = r.findIndex(z => z.t === 'fn'); if (g.length) P.items = [...r.slice(0, k), ...g, ...r.slice(k)]; }
  const OOC = (OBJ0 => OBJ0 && self.ZDyn.oo)(PY || JS || JV || CS), SN = n => (OOC && OOC.has(n) ? n : PY || JS || JV ? '_struct_' + P.sname(n).replace(/^_template_/, 'template_') : P.sname(n));
  if (!C) for (const S of new Set(P.structs.values())) (S.fields || []).forEach(f => { f.name = f.name.replace(/^_string_/, ''); });
  // pseudokod: znak *s = novi znak[n] kad se s puni znak po znak, a ne koristi kao tekst
  if (PS) rawChars(P);
  const isTxt = t => !t.raw && (t.k === 'string' && !isPtr(t) && !isArr(t)) || (HL && !t.raw && t.k === 'char' && ((isPtr(t) && t.p === 1 && !isArr(t)) || (isArr(t) && t.d.length === 1 && !isPtr(t))));
  // tip teksta u razini 0; niz tekstova: char **, char a[3][20]
  const chT = t => HL && !t.raw && t.k === 'char' && (t.p + (isArr(t) ? t.d.length : 0)) >= 1;
  const isRefPar = s => s.type.ref;
  // provjera if (p == NULL) return 1; odmah iza malloc: u ostalim jezicima zauzimanje uvijek uspije
  if (HL) {
    const tgt = s => { if (!s) return null; if (s.t === 'decl') { const q = s.items[s.items.length - 1]; return q.init && /^(new|realloc)$/.test(strip(q.init).t) ? q.s : null; } const e = s.t === 'expr' && strip(s.e); return e && e.t === 'asg' && /^(new|realloc)$/.test(strip(e.b).t) && strip(e.a).t === 'id' ? strip(e.a).s : null; };
    const nulT = c => { c = strip(c); if (c.t === 'un' && c.op === '!') { const q = strip(c.e); return q.t === 'id' ? q.s : null; } if (c.t === 'bin' && c.op === '==') { const a = strip(c.a), b = strip(c.b); return b.t === 'null' && a.t === 'id' ? a.s : a.t === 'null' && b.t === 'id' ? b.s : null; } return null; };
    const go = b => { for (let k = b.length - 1; k >= 0; k--) { const s = b[k]; if (k && s.t === 'if' && !s.e && s.a.length && /^(return|exit)$/.test(s.a[s.a.length - 1].t) && nulT(s.c) && nulT(s.c) === tgt(b[k - 1])) { b.splice(k, 1); continue; } for (const q of ['a', 'e', 'b']) if (Array.isArray(s[q]) && /^(if|while|do|for|block)$/.test(s.t)) go(s[q]); } };
    for (const it of P.items) if (it.t === 'fn') go(it.f.body);
  }
  /* ----- varijable kojima se uzima adresa ----- */
  // funkcija bez vrijednosti s referencom: u jezicima bez referenci vraća novu vrijednost (k = dodaj(k, x))
  if (PY || JS || JV) for (const it of P.items) if (it.t === 'fn' && it.f.ret.k === 'void' && !isPtr(it.f.ret)) { const rs = it.f.params.filter(p => isRefPar(p) && !isOb(p.type)); if (rs.length && (rs.length === 1 || !JV)) { it.f.rs = rs; rs.forEach(p => (p.rs = true)); } }
  const boxed = new Set(), asgd = new Set(), copies = new Set();
  const root = e => { e = strip(e); return e.t === 'id' ? e.s : null; };
  const scan = (b) => walkS(b, s => { if (s.t === 'in') s.a.forEach(x => root(x.e) && asgd.add(root(x.e))); if (s.t === 'getline' && root(s.e)) asgd.add(root(s.e)); }, e => {
    if ((e.t === 'asg' && root(e.a))) asgd.add(root(e.a)); if ((e.t === 'pre' || e.t === 'post') && root(e.e)) asgd.add(root(e.e));
    if (e.t === 'swap') e.a.forEach(x => root(x) && asgd.add(root(x)));
    if ((e.t === 'strcpy' || e.t === 'strcat') && root(e.a[0])) asgd.add(root(e.a[0]));
    if (e.t === 'addr') { const s = root(e.e); if (s && !isSt(s.type) && !isArr(s.type) && !isTxt(s.type)) boxed.add(s); else if (s && isTxt(s.type)) boxed.add(s); }
    if (e.t === 'call') e.a.forEach((x, k) => { const p = e.f.params[k]; if (p && isRefPar(p) && !isOb(p.type)) { const s = root(x); if (s) { asgd.add(s); if (!CS && !p.rs && !isRefPar(s)) boxed.add(s); } } });
  });
  for (const it of P.items) if (it.t === 'fn') scan(it.f.body);
  if (PTRL) boxed.clear();
  const isBox = s => OBJ && (boxed.has(s) || (isRefPar(s) && !isOb(s.type) && !CS && !s.rs));
  /* ----- ista imena u ugniježđenim blokovima: C# ih ne dopušta, Java samo iza bloka, a u Pythonu bi unutarnja promijenila vanjsku ----- */
  if (CS || JV || PY) for (const it of P.items) if (it.t === 'fn') {
    const all = new Set(it.f.params.map(p => p.name)); walkS(it.f.body, s => s.t === 'decl' && s.items.forEach(q => all.add(q.s.name)), () => {});
    const own = b => new Set(b.filter(s => s.t === 'decl').flatMap(s => s.items.map(q => q.s.name)));
    const go = (b, up) => {
      const here = new Set(up); if (CS) own(b).forEach(n => here.add(n));
      for (const s of b) {
        const dc = d => d.items.forEach(q => { if (up.has(q.s.name)) { let k = 2; while (all.has(q.s.name + k)) k++; q.s.name += k; all.add(q.s.name); } here.add(q.s.name); });
        if (s.t === 'decl') dc(s);
        else if (s.t === 'for') { const u2 = new Set(here); if (s.a && s.a.t === 'decl') { s.a.items.forEach(q => { if (here.has(q.s.name)) { let k = 2; while (all.has(q.s.name + k)) k++; q.s.name += k; all.add(q.s.name); } u2.add(q.s.name); }); } go(s.b, u2); }
        else if (s.t === 'if') { go(s.a, here); if (s.e) go(s.e, here); }
        else if (/^(while|do|block)$/.test(s.t)) go(s.b, here);
        else if (s.t === 'switch') go(s.cs.flatMap(q => q.b), here);
      }
    };
    go(it.f.body, new Set(it.f.params.map(p => p.name)));
  }
  /* ----- imena ----- */
  const FLT = PY || JS;
  const nm = s => {
    if (s.out) return s.out; let n = s.name;
    if ((from === 'c' || from === 'pseudo') && !C) n = n.replace(/^_string_/, '');
    if (C && s.type && s.type.k === 'string') n = '_string_' + n;
    if (FLT && s.type && s.type.fl && !isPtr(s.type)) n = '_float_' + n;
    if (RES[to].test(n)) n += '_';
    return (s.out = n);
  };
  const fnm = f => { let n = f.name; if (f.zo) return n; if (from === 'c' && !C && f.ret.k === 'string') n = n.replace(/^_string_/, ''); if (C && f.ret.k === 'string' && !f.ret.p) n = '_string_' + n; if (RES[to].test(n)) n += '_'; return n; };
  /* ----- tipovi u ciljnom jeziku ----- */
  const NOARR = 'polje nepoznate veličine';
  const bt = t => {
    if (t.k === 'struct') return SN(t.s);
    if (t.k === 'vec') return C ? cVec(t) : CPP ? (P.uses.add('vector'), 'vector<' + bt({ ...t.el, p: 0 }) + (t.el.p ? ' ' + '*'.repeat(t.el.p) : '') + '>') : PS ? 'vektor<' + bt({ ...t.el, p: 0 }) + (t.el.p ? ' ' + '*'.repeat(t.el.p) : '') + '>' : JV || CS ? vT(t) : '';
    if (C || CPP) return t.k === 'int' ? (t.lg ? 'long long' : 'int') : t.k === 'double' ? (t.fl ? 'float' : 'double') : t.k === 'bool' ? (C && use.add('bool'), 'bool') : t.k === 'string' ? (C ? 'char' : 'string') : t.k;
    if (JV) return { int: t.lg ? 'long' : 'int', double: t.fl ? 'float' : 'double', char: 'char', bool: 'boolean', string: 'String', void: 'void' }[t.k];
    if (CS) return { int: t.lg ? 'long' : 'int', double: t.fl ? 'float' : 'double', char: 'char', bool: 'bool', string: 'string', void: 'void' }[t.k];
    if (PS) return { int: 'cijeli', double: t.fl ? 'realni' : 'decimalni', char: 'znak', bool: 'logički', string: 'znakovi', void: '' }[t.k];
    return '';
  };
  // Java, C#: pokazivač na polje → T[], pokazivač na strukturu → referenca, pokazivač na vrijednost → T[] s jednim elementom
  const oT = (t, o, d = 0) => {
    if (chT(t)) { const n = t.p + (isArr(t) ? t.d.length : 0) - 1; return (JV ? 'String' : 'string') + '[]'.repeat(n); }
    if (isV(t)) return vT(t, o, d);
    if (t.k === 'vec' && t.p === 1 && !isArr(t)) return vT({ ...t, p: 0 }, o, d);
    const lv = (isArr(t) ? t.d.length : 0) + t.p; let br = 0;
    for (let k = 0; k < lv; k++) if (!(t.k === 'struct' && k === lv - 1 && !(isArr(t) && k < t.d.length) && !(o && G.isAt(o, d + k)))) br++;
    return bt({ ...t, d: null, p: 0 }) + '[]'.repeat(br);
  };
  const num = e => ({ t: 'num', v: e, s: String(e), ty: INT });
  const cnum = e => { e = strip(e); return e && e.t === 'num' ? e.v : null; };
  // veličina polja zadana konstantom: const int N = 5; int a[N] = {…}
  const cnumK = e => { e = strip(e); return e && e.t === 'id' && e.s && typeof e.s.cv === 'number' && !asgd.has(e.s) ? e.s.cv : e && e.t === 'bin' && /^[-+*]$/.test(e.op) ? ((a, b) => (a === null || b === null ? null : e.op === '+' ? a + b : e.op === '-' ? a - b : a * b))(cnumK(e.a), cnumK(e.b)) : cnum(e); };
  /* ----- izrazi: { s, p } ----- */
  const W = (r, p) => (r.p < p ? '(' + r.s + ')' : r.s);
  const R = (s, p = 15) => ({ s, p });
  const nul = PY ? 'None' : C || CPP || PS ? 'NULL' : 'null';
  const qs = s => (PS || C || CPP ? '"' + s.replace(/[\\"]/g, '\\$&').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\0/g, '\\0').replace(/\r/g, '\\r') + '"' : JSON.stringify(s));
  const chv = s => { const v = JSON.parse(cStr('"' + s.slice(1, -1).replace(/^"$/, '\\"') + '"')); return v; };
  const def = (t, o, d = 0) => {
    if (isTxt(t)) return '""'; if (isV(t)) return vnew({ t: 'vlit', v: [] }, t, o, d).s;
    if (isArr(t)) return arrNew({ ...elem(t) }, t.d[0], o, d, null, true);
    if (isPtr(t)) return nul;
    if (t.k === 'struct' && OOC && OOC.get(t.s)) return nul;
    if (t.k === 'struct') return PY ? SN(t.s) + '()' : 'new ' + SN(t.s) + '()';
    if (t.k === 'double') return PY ? '0.0' : '0';
    if (t.k === 'bool') return PY ? 'False' : 'false';
    if (t.k === 'char') return PY || JS ? '""' : "'\\0'";
    return '0';
  };
  // novo polje od n elemenata (viši jezici)
  const helpers = new Map();
  const arrNew = (el, n, o, d, init, zero) => {
    const zr = q => (q.t === 'init' ? q.v.every(zr) : (q = strip(q), q.t === 'num' && q.v === 0 || q.t === 'bool' && !q.v)); if (init && init.v.length && /^(int|double|bool)$/.test(el.k) && !isPtr(el) && zr(init) && (cnumK(n) > 1)) init = null;
    const ns = d > 0 && (CS || JV) && strip(n).t === 'id' && strip(n).s && !strip(n).s.glob && cnumK(n) !== null ? R(String(cnumK(n)), 20) : ex(n), dv = def(el, o, d + 1), plain = !isArr(el) && (el.k === 'struct' && !isPtr(el) && OOC && OOC.get(el.s) || isPtr(el) && !chT(el) || (!isTxt(el) && el.k !== 'struct'));
    if (init) {
      const N = cnumK(n), L = init.v.map(x => val(x, el, o, d + 1));
      if (N === null || N > 200) bad('polje s početnim vrijednostima mora imati poznatu veličinu', init.line);
      while (L.length < N) L.push(dv);
      return PY ? '[' + L.join(', ') + ']' : JS ? '[' + L.join(', ') + ']' : 'new ' + jarr(el, o, d + 1) + ' { ' + L.join(', ') + ' }';
    }
    if (PY) return cnum(n) === 1 ? '[' + dv + ']' : plain || isTxt(el) ? '[' + dv + '] * ' + W(ns, 12) : '[' + dv + ' for _ in range(' + ns.s + ')]';
    if (JS) return cnum(n) === 1 ? '[' + dv + ']' : plain || isTxt(el) ? 'new Array(' + ns.s + ').fill(' + dv + ')' : 'Array.from({ length: ' + ns.s + ' }, () => ' + dv + ')';
    const et = oT(el, o, d + 1), b0 = et.replace(/\[\]/g, ''), rest = et.slice(b0.length);
    if (plain) return 'new ' + b0 + '[' + ns.s + ']' + rest;
    if (isArr(el) && !isTxt(el)) { const nx = el.d.length === 1 ? elem(el) : null; if (nx && !isPtr(nx) && !isTxt(nx) && nx.k !== 'struct') return JV ? 'new ' + b0 + '[' + ns.s + '][' + ex(el.d[0]).s + ']' : hlp(et, ns, dv); return hlp(et, ns, dv); }
    return hlp(et, ns, dv);
  };
  const jarr = (el, o, d) => { const et = oT(el, o, d), b0 = et.replace(/\[\]/g, ''); return b0 + '[]' + et.slice(b0.length); };
  // pomoćna funkcija: polje čiji su elementi objekti ili tekstovi
  const hlp = (et, ns, dv) => {
    const name = 'novoPolje' + (et.replace(/_struct_/g, '').replace(/\[\]/g, 'Polje').replace(/^./, c => c.toUpperCase()));
    // matrice s različitim brojem stupaca trebaju svaka svoju pomoćnu funkciju
    const k = name + dv; if (!helpers.has(k)) { const n = [...helpers.values()].filter(h => h.name0 === name).length; helpers.set(k, { name: n ? name + (n + 1) : name, name0: name, et, dv }); } return helpers.get(k).name + '(' + ns.s + ')';
  };
  const stNew = (t, init) => {
    const S = P.structs.get(t.s), L = init ? init.v : [];
    if (L.length > S.fields.length && !(L.length === 1 && isSt(L[0].ty) && L[0].t !== 'init')) bad('previše početnih vrijednosti za ' + S.name, init.line);
    if (init && L.length === 1 && isSt(L[0].ty) && L[0].t !== 'init') return copyOf(L[0]);
    if (C) return '(' + bt({ ...t, p: 0 }) + ')' + (L.length ? cbr(init) : '{0}'); if (CPP) return bt({ ...t, p: 0 }) + (L.length ? cbr(init) : '{}'); if (PS) bad('vrijednost u vitičastim zagradama najprije spremi u varijablu', init && init.line);
    if (!L.length) return PY ? SN(t.s) + '()' : 'new ' + SN(t.s) + '()';
    if (CS) return 'new ' + SN(t.s) + ' { ' + L.map((x, k) => S.fields[k].name + ' = ' + val(x, S.fields[k].type, S.fields[k], 0)).join(', ') + ' }';
    if (JV) { S.ctor = true; return 'new ' + SN(t.s) + '(' + S.fields.map((f, k) => (L[k] ? val(L[k], f.type, f, 0) : fdef(f))).join(', ') + ')'; }
    return (PY ? '' : 'new ') + SN(t.s) + '(' + L.map((x, k) => val(x, S.fields[k].type, S.fields[k], 0)).join(', ') + ')';
  };
  const fdef = f => (f.init ? val(f.init, f.type, f, 0) : def(f.type, f, 0));
  const lval = e => { e = strip(e); return /^(id|mem|idx|deref)$/.test(e.t); };
  const copyOf = e => { const x = ex(e); if (!lval(e)) return x.s; P.structs.get(strip(e).ty.s).cp = true; markCopy(strip(e).ty.s); return W(x, 14) + '.kopija()'; };
  const markCopy = n => { const S = P.structs.get(n); S.cp = true; S.fields.forEach(f => { let q = f.type; if (OOC) while (q && !isPtr(q) && (isV(q) || isArr(q))) q = isV(q) ? q.el : { ...q, d: [] }; if (OOC && q && q !== f.type && q.k === 'struct' && !isPtr(q) && !P.structs.get(q.s).cp) markCopy(q.s); if (f.type.k === 'struct' && !isPtr(f.type) && !P.structs.get(f.type.s).cp) markCopy(f.type.s); }); };
  // vrijednost za tip t (pretvorbe, kopija strukture, početne vrijednosti)
  const val = (e, t, o, d = 0) => {
    const q = strip(e); if (isV(t)) return o && o.al ? ex(q).s : vv(q, t, o, d);
    if (q.t === 'init') {
      if (isArr(t) && !isTxt(t)) return arrNew(elem(t), t.d[0], o, d, q);
      if (isSt(t)) return stNew(t, q);
      if (q.v.length === 1) return val(q.v[0], t, o, d); if (!q.v.length) return def(t, o, d);
      if (isTxt(t)) return qs(q.v.map(x => chv(strip(x).s)).join('').replace(/\0[\s\S]*/, ''));
      return bad('{ … } se ovdje ne prevodi', q.line);
    }
    if (isSt(t) && OBJ) return copyOf(q);
    return conv(e, t).s;
  };
  // pretvorba izraza e u tip t
  const conv = (e, t) => {
    if (isV(t)) return R(vv(e, t)); let x = ex(e); const f = strip(e).ty; if (bxd(e) && f.k !== t.k && isNum(t)) x = R('(' + bt(f) + ') ' + W(x, 13), 13);
    if (isPtr(t) || isArr(t) || isTxt(t) || t.k === 'struct' || t.k === 'void' || isPtr(f) || isArr(f)) {
      if (isTxt(t) && f.k === 'char' && !isPtr(f) && !isArr(f) && (JV || CS)) return R((JV ? '"" + ' : '"" + ') + W(x, 12), 11);
      if (t.k === 'bool' && isPtr(f) && !isPtr(t)) return cnd(e);
      return x;
    }
    if (f.k === t.k) { if (t.k === 'int' && f.lg && !t.lg && (JV || CS)) return R('(int) ' + W(x, 13), 13); if (t.k === 'double' && t.fl && (JV || CS) && !f.fl) return strip(e).t === 'num' ? R(x.s + 'f') : R('(float) ' + W(x, 13), 13); return x; }
    if (C || CPP) return x;
    const q = strip(e);
    if (t.k === 'int') {
      if (f.k === 'double') return PS ? R('cijeli(' + x.s + ')') : PY ? R('int(' + x.s + ')') : JS ? R('Math.trunc(' + x.s + ')') : R('(int) ' + W(x, 13), 13);
      if (f.k === 'char') return q.t === 'chr' ? R(String(chv(q.s).charCodeAt(0))) : PY ? R('ord(' + x.s + ')') : JS ? R(W(x, 14) + '.charCodeAt(0)') : PS ? R('kod_znaka(' + x.s + ')') : x;
      if (f.k === 'bool') return PY ? R('int(' + x.s + ')') : JS ? R('Number(' + x.s + ')') : PS ? R('cijeli(' + x.s + ')') : R(W(x, 3) + ' ? 1 : 0', 2);
    }
    if (t.k === 'double') { if (q.t === 'num' && t.fl && (JV || CS)) return x; if (f.k === 'char' && (PY || JS || PS)) return conv(e, INT); if (f.k === 'bool') return conv(e, INT); return x; }
    if (t.k === 'char') {
      if (q.t === 'num') return q.v === 0 ? R(PY || JS ? '""' : "'\\0'") : PY ? R('chr(' + x.s + ')') : JS ? R('String.fromCharCode(' + x.s + ')') : PS ? R('znak(' + x.s + ')') : R('(char) ' + x.s, 13);
      return PY ? R('chr(' + x.s + ')') : JS ? R('String.fromCharCode(' + x.s + ')') : PS ? R('znak(' + x.s + ')') : R('(char) ' + W(x, 13), 13);
    }
    if (t.k === 'bool') { if (q.t === 'num') return R(PY ? (q.v ? 'True' : 'False') : PS ? (q.v ? 'istina' : 'laž') : String(!!q.v)); return cnd(e); }
    return x;
  };
  // uvjet
  // kraj teksta u C-u: s[i] != '\0' → i < duljina(s); u ostalim jezicima iza zadnjeg znaka nema ničega
  const endC = (e, on) => { const q = strip(e); if (!HL || q.t !== 'idx' || !isTxt(strip(q.a).ty)) return null; return R(W(ex(q.i), 10) + (on ? ' < ' : ' >= ') + W(ex({ t: 'len', e: q.a, ty: INT, line: q.line }), 10), PY || PS ? 8 : 9); };
  const cnd = e => {
    const q = strip(e), t = q.ty;
    if (q.t === 'bin' && /^(&&|\|\|)$/.test(q.op) || q.t === 'un' && q.op === '!') return ex(q);
    if (PTRL && !PS) return ex(q);
    if (isPtr(t) && !isTxt(t)) { const x = ex(q); return PY ? R(W(x, 9) + ' is not None', 8) : R(W(x, 9) + ' != ' + nul, 8); }
    if (t.k === 'bool' || isPtr(t) || t.k === 'string') { if (isTxt(t)) return R(W(ex(q), 9) + ' != ' + nul, 8); return ex(q); }
    if (q.t === 'num') return R(PY ? (q.v ? 'True' : 'False') : PS ? (q.v ? 'istina' : 'laž') : String(!!q.v));
    if (t.k === 'char') { const z = endC(q, true); if (z) return z; }
    if (t.k === 'char') return PY || JS ? R(W(ex(q), 9) + ' != ""', 8) : R(W(ex(q), 9) + " != '\\0'", 8);
    return R(W(ex(q), 9) + ' != 0', 8);
  };
  const ari = e => { const t = strip(e).ty; return (PY || JS || PS) && (t.k === 'char' || t.k === 'bool') && !isPtr(t) && !isArr(t) ? conv(e, INT) : (JV || CS) && t.k === 'bool' ? conv(e, INT) : ex(e); };
  // adresa u višim jezicima: struktura je referenca, a varijabla jednostavnog tipa polje od jednog elementa
  const addrOf = (e, l) => {
    e = strip(e);
    if (e.t === 'deref') return ex(e.e);
    if (isOb(e.ty)) { const x = ex(e); return x; }
    if (e.t === 'id' && isBox(e.s)) return R(nm(e.s));
    if (e.t === 'idx' && cnum(e.i) === 0) return ex(e.a);
    return bad((PY ? 'Python' : JS ? 'JavaScript' : JV ? 'Java' : 'C#') + ' ne može predati adresu ' + (e.t === 'mem' ? 'člana strukture (' + e.n + ')' : 'elementa polja') + '; neka funkcija vrati novu vrijednost', l || e.line);
  };
  const callArgs = e => e.a.map((x, k) => {
    const p = e.f.params[k], q = strip(x);
    if (e.f.zo || /^z[ftildcn]a\d+$/.test(e.f.name)) return ex(x).s;
    if (!p) bad('previše argumenata za ' + e.f.name, e.line);
    if (p.rs) return ex(x).s;
    if (isV(p.type)) { if (CPP || PS) return isRefPar(p) ? ex(x).s : vv(x, p.type); if (isRefPar(p)) return C ? vAdr(x) : ex(x).s; return chgPar(e.f, p) || !lval(x) ? vv(x, p.type, p) : ex(x).s; }
    if (C && isSt(p.type) && !isRefPar(p) && hasVec(p.type) && lval(x) && chgPar(e.f, p)) return cpy(p.type, ex(x).s);
    if (isRefPar(p)) {
      if (CPP) return ex(x).s;
      if (C || PS) return q.t === 'deref' ? ex(q.e).s : q.t === 'id' && isRefPar(q.s) ? nm(q.s) : (C && isTxt(p.type)) ? ex(x).s : '&' + W(ex(x), 13);
      if (CS && !isSt(p.type)) return 'ref ' + ex(x).s;
      return addrOf(x, e.line).s;
    }
    return val(x, p.type, p, 0);
  }).join(', ');
  const PYOP = { '&&': 'and', '||': 'or' }, PSOP = { '&&': 'I', '||': 'ILI' };
  const OPP = { '||': 3, '&&': 4, '|': 5, '^': 6, '&': 7, '==': 8, '!=': 8, '<': 9, '>': 9, '<=': 9, '>=': 9, '<<': 10, '>>': 10, '+': 11, '-': 11, '*': 12, '/': 12, '%': 12 };
  const strz = (e) => isTxt(strip(e).ty) || strip(e).t === 'str';
  const ex = e => {
    switch (e.t) {
      case 'par': { const x = ex(e.e); return x; }
      case 'num': return R(PY || JS || PS || C || CPP ? e.s : e.ty.k === 'double' && !/[.eE]/.test(e.s) ? e.s + '.0' : e.s, e.s[0] === '-' ? 13 : 15);
      case 'str': return R(C || CPP ? e.s : qs(JSON.parse(cStr(e.s))));
      case 'chr': if (C || CPP) return R(e.s); { const v = chv(e.s); return v === '\0' ? R(PY || JS ? '""' : "'\\0'") : PY || JS ? R(JSON.stringify(v)) : R(e.s); }
      case 'bool': if (C) use.add('bool'); return R(PY ? (e.v ? 'True' : 'False') : PS ? (e.v ? 'istina' : 'laž') : String(e.v));
      case 'null': return R(nul);
      case 'tostr': {
        const x = ex(e.e); if (C) { const d = strip(e.e).ty.k === 'double'; use.add(d ? 'tekstd' : 'teksti'); return R((d ? '_string_decimalni(' : '_string_cijeli(') + x.s + ')'); } if (CPP) use.add('string');
        return R(PY ? 'str(' + x.s + ')' : JS ? 'String(' + x.s + ')' : JV ? 'String.valueOf(' + x.s + ')' : CS ? 'Convert.ToString(' + x.s + ')' : PS ? 'znakovi(' + x.s + ')' : 'to_string(' + x.s + ')');
      }
      case 'rep': {
        const c = strip(e.c), x = ex(c), k = ex(e.n), nn = strip(e.n), v = c.t === 'chr' ? chv(c.s) : null;
        if (k.s === '1' && v === null) { if (JS || PY) return x; if (JV) return R('String.valueOf(' + x.s + ')', 14); if (CS) return R(W(x, 14) + '.ToString()', 14); }
        if (PY) return R(W(x, 12) + ' * ' + W(k, 13), 12);
        if (JS) return R(W(x, 14) + '.repeat(' + k.s + ')', 14);
        if (JV) return R((v !== null ? JSON.stringify(v) : 'String.valueOf(' + x.s + ')') + '.repeat(' + k.s + ')', 14);
        if (CS) return R('new string(' + x.s + ', ' + k.s + ')', 14);
        if (CPP) return R('string(' + k.s + ', ' + x.s + ')');
        if (PS) return R('ponovi(' + x.s + ', ' + k.s + ')');
        if (v !== null && nn.t === 'num' && nn.v >= 0 && nn.v <= 90) return R(JSON.stringify(v.repeat(nn.v)));
        use.add('string.h'); use.add('ponovi'); return R('_string_ponovi(' + x.s + ', ' + k.s + ')');
      }
      case 'id': if (OBJ && isBox(e.s)) return R(nm(e.s) + '[0]', 14); if ((C || PS) && isRefPar(e.s) && !(PS && isV(e.s.type)) && !(C && isTxt(e.s.type))) return R('*' + nm(e.s), 13); return R(nm(e.s));
      case 'mem': {
        const q = strip(e.e), n = C && e.ty.k === 'string' && !/^_string_/.test(e.n) ? '_string_' + e.n : e.n.replace(/^_string_/, C ? '$&' : '');
        if (PTRL) {
          if (q.t === 'deref' && !(PS && G.isA(q.e))) return R(W(ex(q.e), 14) + '->' + n, 14);
          if ((C || PS) && q.t === 'id' && isRefPar(q.s)) return R(nm(q.s) + '->' + n, 14);
        }
        return R(W(ex(q), 14) + '.' + n, 14);
      }
      case 'idx': {
        const a = strip(e.a); const S = strz(e.a) && !isPtr(e.ty); if (isV(a.ty)) { const i = (e.i.ty.k === 'char' ? conv(e.i, INT) : ex(e.i)).s; return R(C ? vMem(a, 'a') + '[' + i + ']' : JV ? W(ex(a), 14) + '.get(' + i + ')' : W(ex(a), 14) + '[' + i + ']', 14); }
        if (JV && S) return R(W(ex(e.a), 14) + '.charAt(' + ex(e.i).s + ')', 14);
        if (OBJ && !S && isPtr(a.ty) && a.ty.k === 'struct' && a.ty.p === 1 && !isArr(a.ty) && !G.isA(a)) return ex(a);
        return R(W(ex(e.a), 14) + '[' + (e.i.ty.k === 'char' ? conv(e.i, INT) : ex(e.i)).s + ']', 14);
      }
      case 'deref': {
        const q = strip(e.e);
        if (C || CPP) return R('*' + W(ex(q), 13), 13);
        if (q.t === 'addr') return ex(q.e);
        const plus = q.t === 'bin' && /^[+-]$/.test(q.op) && !isPtr(q.b.ty);
        if (OBJ && (q.t === 'post' || q.t === 'pre')) bad('pokazivačka aritmetika (*p++) se ne može prevesti u ovaj jezik; koristi p[i]', e.line);
        if (plus) { const ix = q.op === '+' ? q.b : { t: 'un', op: '-', e: q.b, ty: INT }; return ex({ t: 'idx', a: q.a, i: ix, ty: e.ty, line: e.line }); }
        if (strz(q)) return ex({ t: 'idx', a: q, i: num(0), ty: e.ty, line: e.line });
        if (PS) return (G.isA(q) || isArr(q.ty)) && !(q.t === 'id' && q.s.param && fnCur && starP(fnCur, q.s)) ? R(W(ex(q), 14) + '[0]', 14) : R('*' + W(ex(q), 13), 13);
        if (e.ty.k === 'struct' && !isPtr(e.ty) && !isArr(q.ty) && !G.isA(q)) return ex(q);
        if (OBJ && q.ty && q.ty.k === 'vec' && q.ty.p === 1) return ex(q); // pokazivač na vector je sam objekt
        return R(W(ex(q), 14) + '[0]', 14);
      }
      case 'addr': if (PTRL) { const q = strip(e.e); if ((C || PS) && q.t === 'id' && isRefPar(q.s)) return R(nm(q.s)); return R('&' + W(ex(e.e), 13), 13); }
        { const q = strip(e.e); if (q.t === 'id' && isSt(q.ty) && false) return ex(q); return addrOf(e.e, e.line); }
      case 'sizeof': return bad('sizeof se ovdje ne prevodi', e.line);
      case 'new': return newEx(e);
      case 'realloc': return bad('realloc se prevodi samo kao p = realloc(p, …)', e.line);
      case 'cast': {
        if (e.ty.lg && !isPtr(e.ty)) { if (/^\d+$/.test(ex(e.e).s) && !PY && !JS && !PS) return R(ex(e.e).s + (C || CPP ? 'LL' : 'L'), 20); if (JV || CS) return R('(long) ' + W(ex(e.e), 13), 13); }
        if (C || CPP) return R('(' + bt(e.ty) + ')' + W(ex(e.e), 13), 13);
        const f = strip(e.e).ty; if (f.k === e.ty.k) return ex(e.e);
        if (e.ty.k === 'double' && (JV || CS)) return R('(double) ' + W(ex(e.e), 13), 13);
        if (e.ty.k === 'int' && f.k === 'char' && (JV || CS) && !isPtr(f)) return R('(int) ' + W(ex(e.e), 13), 13);
        if (e.ty.k === 'double' && PS) return R('decimalni(' + ex(e.e).s + ')'); return conv(e.e, e.ty);
      }
      case 'un':
        if (e.op === '!') {
          const q = strip(e.e);
          if (C || CPP) return R('!' + W(ex(q), 13), 13);
          if (isPtr(q.ty)) return PY ? R(W(ex(q), 9) + ' is None', 8) : R(W(ex(q), 9) + ' == ' + nul, 8);
          if (isNum(q.ty) && q.ty.k !== 'bool') return R(W(ari(q), 9) + ' == 0', 8);
          return PY ? R('not ' + W(cnd(q), 5), 4.5) : PS ? R('ne ' + W(cnd(q), 13), 4.5) : R('!' + W(cnd(q), 13), 13);
        }
        return R(e.op + W(ari(e.e), 13), 13);
      case 'pre': case 'post': {
        if (isPtr(e.ty) && OBJ) bad('pokazivačka aritmetika (p++) se ne može prevesti u ovaj jezik; koristi p[i]', e.line);
        if (PY || PS || (HL && e.ty.k === 'char' && JS)) bad((e.op) + ' unutar izraza se ovdje ne prevodi', e.line);
        const x = ex(e.e); return e.t === 'pre' ? R(e.op + W(x, 13), 13) : R(W(x, 14) + e.op, 14);
      }
      case 'asg': { if (PY && e.op !== '=' || PS) bad('dodjela unutar izraza se ne prevodi', e.line); const x = asgS(e); if (x.length !== 1) bad('dodjela unutar izraza se ne prevodi', e.line); return R(x[0], 1); }
      case 'cond': { if (PY) return R(W(conv(e.b, e.ty), 3) + ' if ' + W(cnd(e.a), 3) + ' else ' + W(conv(e.c, e.ty), 2), 2); return R(W(cnd(e.a), 3) + ' ? ' + W(conv(e.b, e.ty), 2) + ' : ' + W(conv(e.c, e.ty), 2), 2); }
      case 'vlit': case 'vfill': case 'vsub': return vnew(e, e.ty, null);
      case 'alg': return algE(e);
      case 'vm': return bad('naredba nad vectorom unutar izraza se ne prevodi', e.line);
      case 'szr': return C || CPP ? R('sizeof(' + ex(e.A).s + ') / sizeof(' + ex(e.B).s + ')', 12) : e.k === 1 && !isTxt(e.A.ty) ? PY ? R('len(' + ex(e.A).s + ')') : PS ? R('duljina(' + ex(e.A).s + ')') : JS || JV ? R(W(ex(e.A), 14) + '.length') : R(cnumK(e.n) !== null ? String(cnumK(e.n)) : ex(e.n).s, 12) : ex(e.n);
      case 'len': if (CPP && strip(e.e).t === 'str' && !/\\/.test(strip(e.e).s || '\\') && /^".*"$/.test(strip(e.e).s)) return R(String(strip(e.e).s.length - 2)); if (isV(strip(e.e).ty) && !PY && !PS) return R(C ? vMem(e.e, 'n') : W(ex(e.e), 14) + (CPP || JV ? '.size()' : CS ? '.Count' : '.length')); if (CPP) return e.c && strip(e.e).ty.k !== 'string' ? (use.add('cstring'), R('strlen(' + ex(e.e).s + ')')) : R(W(ex(e.e), 14) + '.length()'); if (C) { use.add('string.h'); return R('(int)strlen(' + ex(e.e).s + ')', 13); }
        return PY ? R('len(' + ex(e.e).s + ')') : PS ? R('duljina(' + ex(e.e).s + ')') : R(W(ex(e.e), 14) + (JV ? '.length()' : CS ? '.Length' : '.length'));
      case 'strcmp': if (CPP && e.a.some(x => strip(x).ty.k === 'string')) return R(W(ex(e.a[0]), 14) + '.compare(' + ex(e.a[1]).s + ')'); if (C || CPP) { use.add(C ? 'string.h' : 'cstring'); return R('strcmp(' + e.a.map(x => ex(x).s).join(', ') + ')'); } return bad('strcmp se prevodi samo u usporedbi s 0', e.line);
      case 'strcpy': case 'strcat': if (C || CPP) { use.add(C ? 'string.h' : 'cstring'); return R(e.t + '(' + e.a.map(x => ex(x).s).join(', ') + ')'); } return bad(e.t + ' unutar izraza se ne prevodi', e.line);
      case 'sf': return sfE(e);
      case 'math': {
        const a = e.a.map(x => ex(x).s).join(', '), n = e.n;
        if (C && /^(max|min)$/.test(n)) return R(W(ex(e.a[0]), 10) + (n === 'max' ? ' > ' : ' < ') + W(ex(e.a[1]), 10) + ' ? ' + W(ex(e.a[0]), 3) + ' : ' + W(ex(e.a[1]), 3), 2);
        if (C) { use.add(n === 'abs' ? 'stdlib.h' : 'math.h'); return R(n + '(' + a + ')'); }
        if (CPP) { use.add(/max|min/.test(n) ? 'algorithm' : 'cmath'); return R(n + '(' + a + ')'); }
        if (PY) { if (/^(sqrt|floor|ceil)$/.test(n)) { use.add('math'); return R('math.' + n + '(' + a + ')'); } return n === 'pow' ? R(W(ex(e.a[0]), 14) + ' ** ' + W(ex(e.a[1]), 14), 13.5) : R((n === 'fabs' ? 'abs' : n) + '(' + a + ')'); }
        if (PS) { const M = { sqrt: 'sqrt', pow: 'pow', abs: 'abs', fabs: 'abs', floor: 'floor', ceil: 'ceil', max: 'max', min: 'min' }; return R(M[n] + '(' + a + ')'); }
        const f = n === 'fabs' ? 'abs' : n === 'ceil' && CS ? 'ceiling' : n; return R('Math.' + (CS ? f[0].toUpperCase() + f.slice(1) : f) + '(' + a + ')');
      }
      case 'call': return R(fnm(e.f) + '(' + callArgs(e) + ')');
      case 'swap': return CPP ? (use.add('algorithm'), R('swap(' + e.a.map(x => ex(x).s).join(', ') + ')')) : bad('swap unutar izraza se ne prevodi', e.line);
      case 'bin': return binEx(e);
    }
    if (e.t === 'cin') bad('čitanje s cin prevodi se kao naredba ili kao uvjet petlje while, a ne unutar drugog izraza', e.line);
    return bad('izraz se uz dinamičku memoriju ne prevodi' + (e.t ? ' (' + e.t + ')' : ''), e.line);
  };
  /* ----- rad s tekstom ----- */
  const sfE = e => {
    const n = e.n, a = e.a, x = k => ex(a[k]).s, w = k => W(ex(a[k]), 14), L = k => { const q = strip(a[k]); return q.t === 'str' ? JSON.parse(cStr(q.s).replace(/\\'/g, "'")) : null; };
    const M = (py, js, jv, cs) => R(w(0) + '.' + (PY ? py : JS ? js : JV ? jv : cs)), F = (py, js, jv, cs, c, ps) => R(PY ? py : JS ? js : JV ? jv : CS ? cs : C ? c : ps);
    if (CPP) { if (n === 'decimale') { use.add('decimale'); use.add('cstdio'); } else if (!SF[n]) use.add(/^is/.test(n) ? 'cctype' : /^sto/.test(n) ? 'cstdlib' : 'cmath'); return R((n === 'veliko_slovo' ? 'toupper' : n === 'malo_slovo' ? 'tolower' : n) + '(' + a.map(q => ex(q).s).join(', ') + ')'); }
    switch (n) {
      case 'velika_slova': return M('upper()', 'toUpperCase()', 'toUpperCase()', 'ToUpper()');
      case 'mala_slova': return M('lower()', 'toLowerCase()', 'toLowerCase()', 'ToLower()');
      case 'bez_razmaka': return M('strip()', 'trim()', 'trim()', 'Trim()');
      case 'zamijeni': { const q = '(' + x(1) + ', ' + x(2) + ')'; return M('replace' + q, 'replaceAll' + q, 'replace' + q, 'Replace' + q); }
      case 'pocinje_s': return M('startswith(' + x(1) + ')', 'startsWith(' + x(1) + ')', 'startsWith(' + x(1) + ')', 'StartsWith(' + x(1) + ')');
      case 'zavrsava_s': return M('endswith(' + x(1) + ')', 'endsWith(' + x(1) + ')', 'endsWith(' + x(1) + ')', 'EndsWith(' + x(1) + ')');
      case 'nadji': return M('find(' + x(1) + ')', 'indexOf(' + x(1) + ')', 'indexOf(' + x(1) + ')', 'IndexOf(' + x(1) + ')');
      case 'nadji_zadnji': return M('rfind(' + x(1) + ')', 'lastIndexOf(' + x(1) + ')', 'lastIndexOf(' + x(1) + ')', 'LastIndexOf(' + x(1) + ')');
      case 'broj_pojava': return PY ? R(w(0) + '.count(' + x(1) + ')') : JS ? R(w(0) + '.split(' + x(1) + ').length - 1', 10.5) : R('(' + w(0) + (JV ? '.length() - ' + w(0) + '.replace(' + x(1) + ', "").length()) / ' + w(1) + '.length()' : '.Length - ' + w(0) + '.Replace(' + x(1) + ', "").Length) / ' + w(1) + '.Length'), 11);
      case 'obrnuto': if (CS) use.add('Linq'); return F(w(0) + '[::-1]', '[...' + x(0) + '].reverse().join("")', 'new StringBuilder(' + x(0) + ').reverse().toString()', 'new string(' + w(0) + '.Reverse().ToArray())');
      case 'samo_znamenke': return M('isdigit()', '', '', '').s && PY ? R(w(0) + '.isdigit()') : JS ? R('/^[0-9]+$/.test(' + x(0) + ')') : JV ? R(w(0) + '.matches("[0-9]+")') : (use.add('Linq'), R('(' + w(0) + ' != "" && ' + w(0) + '.All(char.IsDigit))'));
      case 'samo_slova': return PY ? R(w(0) + '.isalpha()') : JS ? R('/^[a-zA-Z]+$/.test(' + x(0) + ')') : JV ? R(w(0) + '.matches("[a-zA-Z]+")') : (use.add('Linq'), R('(' + w(0) + ' != "" && ' + w(0) + '.All(char.IsLetter))'));
      case 'dio': {
        const A = strip(a[1]), B = strip(a[2]), z0 = A.t === 'num' && A.v === 0, full = B.t === 'len' && ex(B.e).s === x(0), sm = full || e.ex;
        if (PY) return R(w(0) + '[' + (z0 ? '' : x(1)) + ':' + (full ? '' : x(2)) + ']');
        if (JS) return R(w(0) + (e.ex ? '.substring(' : '.slice(') + x(1) + (full ? '' : ', ' + x(2)) + ')');
        if (JV) return R(w(0) + '.substring(' + x(1) + (full ? '' : ', ' + (sm ? x(2) : 'Math.min(' + x(2) + ', ' + w(0) + '.length())')) + ')');
        const d = z0 ? null : { t: 'bin', op: '-', a: B, b: A, ty: INT }, isP = B.t === 'bin' && B.op === '+' && ex(B.a).s === x(1), dl = z0 ? x(2) : isP ? ex(B.b).s : A.t === 'num' && B.t === 'num' ? String(B.v - A.v) : ex(d).s;
        return R(w(0) + '.Substring(' + x(1) + (full ? '' : ', ' + (sm ? dl : 'Math.Min(' + x(2) + ', ' + w(0) + '.Length)' + (z0 ? '' : ' - ' + W(ex(A), 12)))) + ')');
      }
      case 'podijeli': {
        const g = L(1); if (PY || JS) return R(w(0) + '.split(' + x(1) + ')');
        if (JV) { use.add('ArrayList'); use.add('Arrays'); const r = g === null ? 'java.util.regex.Pattern.quote(' + x(1) + ')' : /^[.$|()[{^?*+\\]$/.test(g) ? '"\\\\' + (g === '\\' ? '\\\\' : g) + '"' : x(1); return R('new ArrayList<>(Arrays.asList(' + w(0) + '.split(' + r + ', -1)))'); }
        use.add('List'); return R('new List<string>(' + w(0) + '.Split(' + (g !== null && g.length === 1 ? (g === "'" ? "'\\''" : "'" + x(1).slice(1, -1).replace('\\"', '"') + "'") : 'new string[] { ' + x(1) + ' }, StringSplitOptions.None') + '))');
      }
      case 'rijeci': if (PY) return R(w(0) + '.split()'); if (JS) return R(w(0) + '.split(/\\s+/).filter(x => x)'); if (JV) { use.add('ArrayList'); use.add('Arrays'); return R('new ArrayList<>(Arrays.asList(' + w(0) + '.trim().split("\\\\s+")))'); } use.add('List'); return R('new List<string>(' + w(0) + ".Split(" + (P.fns.has('_zf_all') || P.fns.has('_zf_rest') ? "new[] { ' ', '\\n' }" : "' '") + ", StringSplitOptions.RemoveEmptyEntries))");
      case 'spoji': return PY ? R(w(1) + '.join(' + x(0) + ')') : JS ? R(w(0) + '.join(' + x(1) + ')') : R((JV ? 'String.join(' : 'string.Join(') + x(1) + ', ' + x(0) + ')');
      case 'decimale': { const d = strip(a[1]), v = isInt(strip(a[0]).ty) ? (PY || JS || PS ? x(0) : (JV ? '(double) ' : '(double)') + W(ex(a[0]), 13)) : x(0); if (d.t !== 'num' && !JS && !PS && !C) bad('broj decimala mora biti zadan brojem', e.line);
        if (C) { use.add('decimale'); use.add('stdio.h'); return R('_string_decimale(' + v + ', ' + x(1) + ')'); } if (PS) return R('decimale(' + v + ', ' + x(1) + ')');
        return F('f"{' + v.replace(/"/g, "'") + ':.' + d.v + 'f}"', w(0) + '.toFixed(' + x(1) + ')', 'String.format("%.' + d.v + 'f", ' + v + ')', (/^[\w.[\]]+$/.test(v) ? v : '(' + v + ')') + '.ToString("F' + d.v + '")'); }
      case 'stoi': if (C) use.add('stdlib.h'); return F('int(' + x(0) + ')', 'parseInt(' + x(0) + ')', 'Integer.parseInt(' + x(0) + ')', 'int.Parse(' + x(0) + ')', 'atoi(' + x(0) + ')', 'cijeli(' + x(0) + ')');
      case 'stod': if (C) use.add('stdlib.h'); return F('float(' + x(0) + ')', 'parseFloat(' + x(0) + ')', 'Double.parseDouble(' + x(0) + ')', 'double.Parse(' + x(0) + ')', 'atof(' + x(0) + ')', 'decimalni(' + x(0) + ')');
      case 'veliko_slovo': if (C) use.add('ctype.h'); return F(w(0) + '.upper()', w(0) + '.toUpperCase()', 'Character.toUpperCase(' + x(0) + ')', 'char.ToUpper(' + x(0) + ')', 'toupper(' + x(0) + ')', 'veliko_slovo(' + x(0) + ')');
      case 'malo_slovo': if (C) use.add('ctype.h'); return F(w(0) + '.lower()', w(0) + '.toLowerCase()', 'Character.toLowerCase(' + x(0) + ')', 'char.ToLower(' + x(0) + ')', 'tolower(' + x(0) + ')', 'malo_slovo(' + x(0) + ')');
      case 'isdigit': case 'isalpha': case 'isupper': case 'islower': case 'isspace': case 'isalnum': {
        const k = n.slice(2); if (C) { use.add('ctype.h'); return R(n + '(' + x(0) + ')'); }
        if (PY) return R(w(0) + '.' + n + '()');
        if (JS) return R({ digit: '/[0-9]/', alpha: '/[a-zA-Z]/', upper: '/[A-Z]/', lower: '/[a-z]/', space: '/\\s/', alnum: '/[a-zA-Z0-9]/' }[k] + '.test(' + x(0) + ')');
        if (JV) return R('Character.' + { digit: 'isDigit', alpha: 'isLetter', upper: 'isUpperCase', lower: 'isLowerCase', space: 'isWhitespace', alnum: 'isLetterOrDigit' }[k] + '(' + x(0) + ')');
        if (CS) return R('char.' + { digit: 'IsDigit', alpha: 'IsLetter', upper: 'IsUpper', lower: 'IsLower', space: 'IsWhiteSpace', alnum: 'IsLetterOrDigit' }[k] + '(' + x(0) + ')');
        const rg = (p, q) => x(0) + " >= '" + p + "' I " + x(0) + " <= '" + q + "'"; return R('(' + { digit: rg('0', '9'), upper: rg('A', 'Z'), lower: rg('a', 'z'), alpha: rg('a', 'z') + ' ILI ' + rg('A', 'Z'), alnum: rg('a', 'z') + ' ILI ' + rg('A', 'Z') + ' ILI ' + rg('0', '9'), space: x(0) + " == ' '" }[k] + ')');
      }
      case 'round': case 'rint': case 'trunc': case 'sin': case 'cos': case 'tan': case 'log': case 'exp': case 'log10': case 'atan': {
        const A = a.map(q => ex(q).s).join(', '); if (C) { use.add('math.h'); return R(n + '(' + A + ')'); } if (PS) return R(n + '(' + A + ')');
        if (PY) { if (n === 'rint') return R('round(' + A + ')'); use.add('math'); return n === 'round' ? R('math.floor(' + A + ' + 0.5)') : R('math.' + n + '(' + A + ')'); }
        if (JV) return R(n === 'trunc' ? '(int) ' + W(ex(a[0]), 13) : 'Math.' + n + '(' + A + ')', n === 'trunc' ? 13 : 20);
        if (CS) return n === 'round' ? R('Math.Round(' + A + ', MidpointRounding.AwayFromZero)') : R('Math.' + ({ rint: 'Round', trunc: 'Truncate', log10: 'Log10' }[n] || n[0].toUpperCase() + n.slice(1)) + '(' + A + ')');
        return R('Math.' + (n === 'rint' ? 'round' : n) + '(' + A + ')');
      }
    }
    return bad(n + ' se ne prevodi', e.line);
  };
  /* ----- vector i algoritmi ----- */
  const vkey = t => (t.k === 'vec' ? 'vector_' + vkey(t.el) : (t.k === 'struct' ? P.sname(t.s) : t.k === 'int' && t.lg ? 'long' : t.fl ? 'float' : t.k)) + '_p'.repeat(t.p || 0);
  const hasVec = t => !isPtr(t) && (t.k === 'vec' || t.k === 'struct' && (P.structs.get(t.s).fields || []).some(f => hasVec(f.type)));
  const box1 = (t, o, d) => { const x = oT(t, o, d); return { int: 'Integer', long: 'Long', double: 'Double', float: 'Float', char: 'Character', boolean: 'Boolean' }[x] || x; };
  const vT = (t, o, d = 0) => (JV ? (use.add('ArrayList'), 'ArrayList<' + box1(t.el, o, d + 1) + '>') : (use.add('List'), 'List<' + oT(t.el, o, d + 1) + '>'));
  const vMem = (e, m) => { const q = strip(e); return C && q.t === 'id' && isRefPar(q.s) ? nm(q.s) + '->' + m : W(ex(q), 14) + '.' + m; };
  const vAdr = e => { const q = strip(e); return q.t === 'id' && isRefPar(q.s) ? nm(q.s) : '&' + W(ex(q), 13); };
  const isVI = e => { e = strip(e); return !!e && e.t === 'idx' && isV(strip(e.a).ty); };
  // Java: vrijednost iz ArrayList<Integer> je objekt
  const bxd = e => { const q = strip(e); return JV && !!q && (isVI(q) || q.t === 'alg' && /^(max|min)$/.test(q.n)) && isNum(q.ty) && !isPtr(q.ty); };
  const pv = (a, rhs) => { const A = strip(a); return JV && isVI(A) ? W(ex(A.a), 14) + '.set(' + ex(A.i).s + ', ' + rhs + ')' : ex(a).s + ' = ' + rhs; };
  // element koji se sprema u spremnik (kopija, Javin objekt odgovarajućeg tipa)
  const ve = (x, el, o, d = 1) => {
    const q = strip(x);
    if (C) { if (q.t === 'init') return '(' + bt({ ...el, p: 0 }) + ')' + cbr(q); return vv(q, el, o, d); }
    if (PTRL) return q.t === 'init' || q.t === 'vlit' ? cbr(q) : conv(x, el).s;
    if (JV && isNum(el) && !isPtr(el)) { const f = q.ty, w = el.k === 'double' ? (el.fl ? 'float' : 'double') : el.lg ? 'long' : null; if (w && (f.k !== el.k || !!f.lg !== !!el.lg || !!f.fl !== !!el.fl) || q.t === 'num' && w) { if (q.t === 'num') return w === 'long' ? q.s + 'L' : w === 'float' ? q.s + 'f' : /[.eE]/.test(q.s) ? q.s : q.s + '.0'; return '(' + w + ') ' + W(ari(x), 13); } }
    return val(x, el, o, d);
  };
  // kopija
  const vH = new Map();
  const cpy = (t, s, o, d = 0) => {
    if (isSt(t)) { if (C) { if (!hasVec(t)) return s; cH('kopijaS', t); return 'kopija_' + bt(t) + '(' + s + ')'; } P.structs.get(t.s).cp = true; markCopy(t.s); return s + '.kopija()'; }
    if (!isV(t)) return s; if (C) { cH('kopija', t.el); return 'vector_kopija_' + vkey(t.el) + '(' + s + ')'; }
    const D = isOb(t.el); if (PY) { const r = D && lv1(); return D ? '[' + cpy(t.el, r, o, d + 1) + ' for ' + r + ' in ' + s + ']' : s + '[:]'; }
    if (JS) { const r = D && lv1(); return D ? s + '.map(' + r + ' => ' + cpy(t.el, r, o, d + 1) + ')' : s + '.slice()'; }
    if (!D) return 'new ' + (JV ? (use.add('ArrayList'), 'ArrayList<>') : vT(t, o, d)) + '(' + s + ')';
    const n = 'kopija_' + vkey(t); if (!vH.has(n)) { vH.set(n, null); const T = vT(t, o, d), E = oT(t.el, o, d + 1); vH.set(n, jm(T + ' ' + n + '(' + T + ' v)', [T + ' r = new ' + (JV ? 'ArrayList<>' : T) + '();', JV ? 'for (' + E + ' x : v) {' : 'foreach (' + E + ' x in v)', ...(JV ? [] : ['{']), IND + 'r.' + (JV ? 'add' : 'Add') + '(' + cpy(t.el, 'x', o, d + 1) + ');', '}', 'return r;'])); } return n + '(' + s + ')';
  };
  const jm = (h, b) => (JV ? [IND + 'static ' + h + ' {', ...b.map(z => IND + IND + z), IND + '}'] : [IND + 'static ' + h, IND + '{', ...b.map(z => IND + IND + z), IND + '}']);
  let lvN = null; const lv1 = (n = 'r') => lname(n);
  const vv = (e, t, o, d = 0) => { // vrijednost koja je vector ili struktura s vectorom
    const q = strip(e); if (q.t === 'cond' && isV(t) && !PTRL) return PY ? vv(q.b, t, o, d) + ' if ' + cnd(q.a).s + ' else ' + vv(q.c, t, o, d) : cnd(q.a).s + ' ? ' + vv(q.b, t, o, d) + ' : ' + vv(q.c, t, o, d);
    if (/^(vlit|vfill|vsub)$/.test(q.t)) return vnew(q, t, o, d).s; if ((OBJ || C) && isOb(t) && lval(q)) return cpy(t, ex(q).s, o, d); return ex(q).s;
  };
  const vnew = (e, t, o, d = 0) => {
    const el = t.el, D = isOb(el);
    if (e.t === 'vlit') {
      if (C) { if (!e.v.length) return R('(' + bt(t) + '){0}', 13); cH('od', el); const T = elC(el); return R('vector_od_' + vkey(el) + '((' + (T.s ? 'char[][100]' : T.t.trim() + '[]') + '){' + e.v.map(x => (strip(x).t === 'init' ? cbr(strip(x)) : ve(x, el, o, d + 1))).join(', ') + '}, ' + e.v.length + ')'); }
      if (PTRL) return R(bt(t) + '{' + e.v.map(x => ve(x, el, o, d + 1)).join(', ') + '}');
      const L = e.v.map(x => ve(x, el, o, d + 1)).join(', '); if (PY || JS) return R('[' + L + ']');
      if (JV) { use.add('ArrayList'); return R(L ? (use.add('Listj'), 'new ArrayList<>(List.of(' + L + '))') : 'new ArrayList<>()'); } return R('new ' + vT(t, o, d) + (L ? ' { ' + L + ' }' : '()'));
    }
    if (e.t === 'vfill') {
      const n = ex(e.n), z = e.b ? e.b : null, x = z ? ve(z, el, o, d + 1) : C ? cz(el) : def(el, o, d + 1);
      if (C) { cH('novi', el); return R('vector_novi_' + vkey(el) + '(' + n.s + ', ' + x + ')'); } if (PTRL) return R(bt(t) + '(' + n.s + (z ? ', ' + x : '') + ')');
      if (PY) return R(D ? '[' + x + ' for _ in range(' + n.s + ')]' : '[' + x + '] * ' + W(n, 12), D ? 15 : 12); if (JS) return R(D ? 'Array.from({ length: ' + n.s + ' }, () => ' + x + ')' : 'new Array(' + n.s + ').fill(' + x + ')');
      if (!D) return JV ? (use.add('ArrayList'), use.add('Collections'), R('new ArrayList<>(Collections.nCopies(' + n.s + ', ' + ve(z || zEl(el), el) + '))')) : (use.add('Linq'), use.add('List'), R('Enumerable.Repeat(' + (el.k === 'double' && !/[.a-z(]/i.test(x) ? x + '.0' + (el.fl ? 'f' : '') : el.lg && el.k === 'int' ? (/^-?\d+$/.test(x) ? x + 'L' : '(long) ' + W(ari(z || zEl(el)), 13)) : x) + ', ' + n.s + ').ToList()'));
      const f = 'novi_' + vkey(t); if (!vH.has(f)) { vH.set(f, null); const T = vT(t, o, d), E = oT(el, o, d + 1); vH.set(f, jm(T + ' ' + f + '(int n, ' + E + ' x)', [T + ' r = new ' + (JV ? 'ArrayList<>' : T) + '();', 'for (int i = 0; i < n; i++)' + (JV ? ' {' : ''), ...(JV ? [] : ['{']), IND + 'r.' + (JV ? 'add' : 'Add') + '(' + cpy(el, 'x', o, d + 1) + ');', '}', 'return r;'])); } return R(f + '(' + n.s + ', ' + x + ')');
    }
    const [c, lo, hi] = e.a, ct = c.ty, s = W(ex(c), 14), L = ex(lo).s, H = ex(hi).s, cnt = L === '0' ? H : ex(sub(hi, lo)).s;
    if (C) { cH('od', el); const p = isV(ct) ? vMem(c, 'a') : s; return R('vector_od_' + vkey(el) + '(' + p + (L === '0' ? '' : ' + ' + W(ex(lo), 11)) + ', ' + cnt + ')'); }
    if (PY) { const z = s + '[' + (L === '0' ? '' : L) + ':' + (e.full ? '' : H) + ']'; if (!D) return R(z); const r = lv1(); return R('[' + cpy(el, r, o, d + 1) + ' for ' + r + ' in ' + (e.full ? s : z) + ']'); }
    if (JS) return R(s + '.slice(' + (e.full ? '' : L + ', ' + H) + ')'); if (JV) { use.add('ArrayList'); return R('new ArrayList<>(' + (e.full ? s : s + '.subList(' + L + ', ' + H + ')') + ')'); }
    if (e.full) return R('new ' + vT(t, o, d) + '(' + s + ')'); if (isV(ct)) return R(s + '.GetRange(' + L + ', ' + cnt + ')'); use.add('Linq'); use.add('List'); return R(s + (L === '0' ? '' : '.Skip(' + L + ')') + '.Take(' + cnt + ').ToList()');
  };
  const zEl = el => (el.k === 'string' ? { t: 'str', s: '""', ty: STR } : el.k === 'bool' ? { t: 'bool', v: false, ty: BOOL } : el.k === 'char' ? { t: 'chr', s: "'\\0'", ty: CHR } : isPtr(el) ? { t: 'null', ty: NUL } : num(0));
  const sub = (a, b) => { a = strip(a); b = strip(b); if (a.t === 'num' && b.t === 'num') return num(a.v - b.v); if (a.t === 'bin' && a.op === '+' && ex(a.a).s === ex(b).s) return a.b; return { t: 'bin', op: '-', a, b, ty: INT }; };
  /* C: vector je struktura s dinamičkim poljem, brojem elemenata i kapacitetom */
  const cVt = new Map(), cHs = new Map();
  const elC = el => { if (el.k === 'string' && !isPtr(el)) return { s: true, t: 'char ', par: 'const char *x' }; const t = bt({ ...el, p: 0 }) + ' ' + '*'.repeat(el.p); return { s: false, t, par: t + 'x' }; };
  const cz = el => (el.k === 'string' && !isPtr(el) ? '""' : isPtr(el) ? 'NULL' : isOb(el) ? '(' + bt(el) + '){0}' : el.k === 'bool' ? 'false' : '0');
  const cVec = t => { const k = vkey(t.el), n = '_' + 'vector_' + k; if (!cVt.has(n)) { cVt.set(n, t); if (isV(t.el)) cVec(t.el); use.add('stdlib.h'); } return n; };
  const cH = (n, el) => {
    const K = n === 'kopijaS' ? bt(el) : vkey(el), id = n + '|' + K; if (cHs.has(id)) return; cHs.set(id, null); const X = L => { cHs.delete(id); cHs.set(id, L); };
    if (n === 'kopijaS') { X([K + ' kopija_' + K + '(' + K + ' x)', '{', ...P.structs.get(el.s).fields.filter(f => hasVec(f.type) && !isArr(f.type)).map(f => IND + 'x.' + f.name + ' = ' + cpy(f.type, 'x.' + f.name) + ';'), IND + 'return x;', '}']); return; }
    const V = cVec({ k: 'vec', el, p: 0 }), T = elC(el), set = (a, b) => { if (T.s) { use.add('string.h'); return 'strcpy(' + a + ', ' + b + ');'; } return a + ' = ' + b + ';'; }, dub = x => (hasVec(el) ? cpy(el, x) : x), F = (h, b) => X([h, '{', ...b.map(z => IND + z), '}']), S1 = T.s ? 'char (*)[100]' : T.t.trim() + (/\*$/.test(T.t) ? '*' : ' *'), Z = T.s ? '100' : 'sizeof(' + T.t.trim() + ')';
    if (n === 'dodaj') F('void vector_dodaj_' + K + '(' + V + ' *v, ' + T.par + ')', [...(T.s ? ['char t[100];', 'strcpy(t, x);'] : []), 'if (v->n == v->kap)', '{', IND + 'v->kap = v->kap ? 2 * v->kap : 4;', IND + 'v->a = (' + S1 + ')realloc(v->a, v->kap * ' + Z + ');', '}', set('v->a[v->n]', T.s ? 't' : 'x'), 'v->n++;']);
    if (n === 'umetni') { cH('dodaj', el); F('void vector_umetni_' + K + '(' + V + ' *v, int i, ' + T.par + ')', ['vector_dodaj_' + K + '(v, x);', ...(T.s ? ['char t[100];', 'strcpy(t, v->a[v->n - 1]);'] : []), 'for (int j = v->n - 1; j > i; j--)', '{', IND + set('v->a[j]', 'v->a[j - 1]'), '}', set('v->a[i]', T.s ? 't' : 'x')]); }
    if (n === 'izbaci') F('void vector_izbaci_' + K + '(' + V + ' *v, int i)', ['for (int j = i; j < v->n - 1; j++)', '{', IND + set('v->a[j]', 'v->a[j + 1]'), '}', 'v->n--;']);
    if (n === 'raspon') F('void vector_izbaci_raspon_' + K + '(' + V + ' *v, int od, int ispred)', ['for (int j = ispred; j < v->n; j++)', '{', IND + set('v->a[od + j - ispred]', 'v->a[j]'), '}', 'v->n -= ispred - od;']);
    if (n === 'novi') { cH('dodaj', el); F(V + ' vector_novi_' + K + '(int n, ' + T.par + ')', [V + ' v = {0};', 'for (int i = 0; i < n; i++)', '{', IND + 'vector_dodaj_' + K + '(&v, ' + dub('x') + ');', '}', 'return v;']); }
    if (n === 'od') { cH('dodaj', el); F(V + ' vector_od_' + K + '(' + (T.s ? 'char (*p)[100]' : T.t + '*p') + ', int n)', [V + ' v = {0};', 'for (int i = 0; i < n; i++)', '{', IND + 'vector_dodaj_' + K + '(&v, ' + dub('p[i]') + ');', '}', 'return v;']); }
    if (n === 'kopija') { cH('dodaj', el); F(V + ' vector_kopija_' + K + '(' + V + ' w)', [V + ' v = {0};', 'for (int i = 0; i < w.n; i++)', '{', IND + 'vector_dodaj_' + K + '(&v, ' + dub('w.a[i]') + ');', '}', 'return v;']); }
    if (n === 'velicina') { cH('dodaj', el); F('void vector_velicina_' + K + '(' + V + ' *v, int n, ' + T.par + ')', ['while (v->n < n)', '{', IND + 'vector_dodaj_' + K + '(v, ' + dub('x') + ');', '}', 'v->n = n;']); }
    if (n === 'sve') { cH('umetni', el); F('void vector_umetni_sve_' + K + '(' + V + ' *v, int i, ' + V + ' w)', ['for (int k = 0; k < w.n; k++)', '{', IND + 'vector_umetni_' + K + '(v, i + k, ' + dub('w.a[k]') + ');', '}']); }
    if (n === 'oslobodi') F('void vector_oslobodi_' + K + '(' + V + ' v)', ['for (int i = 0; i < v.n; i++)', '{', IND + cFree(el, 'v.a[i]'), '}', 'free(v.a);']);
  };
  const cFree = (t, s) => { if (!isV(t.el)) return 'free(' + s + '.a);'; cH('oslobodi', t.el); return 'vector_oslobodi_' + vkey(t.el) + '(' + s + ');'; };
  // C: (Ucenik){ime, 5} s tekstom koji nije stalan → pomoćna varijabla
  const cArg = (x, el, ind) => {
    const q = strip(x); if (q.t !== 'init' || !isSt(el)) return { pre: [], s: ve(x, el) };
    const nd = (y, t) => { y = strip(y); if (!y) return false; if (y.t === 'init') { if (isSt(t)) return y.v.some((z, k) => P.structs.get(t.s).fields[k] && nd(z, P.structs.get(t.s).fields[k].type)); if (isArr(t)) return y.v.some(z => nd(z, elem(t))); return false; } return isV(t) || t.k === 'string' && !isPtr(t) && !isArr(t) && y.t !== 'str'; };
    if (!nd(q, el)) return { pre: [], s: ve(q, el) };
    const n = fresh('novi'), pre = [bt(el) + ' ' + n + ' = {0}'];
    const go = (d, y, t) => { y = strip(y); if (y.t === 'init') { if (isSt(t)) P.structs.get(t.s).fields.forEach((f, k) => y.v[k] && go(d + '.' + (f.type.k === 'string' && !/^_string_/.test(f.name) ? '_string_' : '') + f.name, y.v[k], f.type)); else y.v.forEach((z, k) => go(d + '[' + k + ']', z, elem(t))); } else if (t.k === 'string' && !isPtr(t) && !isArr(t)) pre.push(...asgS({ t: 'asg', op: '=', a: { t: 'id', s: { name: d, out: d, type: STR }, ty: STR }, b: y, ty: STR })); else pre.push(d + ' = ' + (isOb(t) ? vv(y, t) : ex(y).s)); };
    go(n, q, el); return { pre, s: n };
  };
  const vmS = e => {
    const q = strip(e.e), t = q.ty, el = t.el, n = e.op, s = W(ex(q), 14), K = C && vkey(el), a = e.a, o = null, len = () => ex({ t: 'len', e: q, ty: INT }).s, A = k => ex(a[k]).s;
    const mth = (name, ...x) => [s + '.' + name + '(' + x.join(', ') + ')'], CPa = x => (A(x) === '0' ? s + '.begin()' : s + '.begin() + ' + W(ex(a[x]), 11));
    const val1 = k => { if (C) { const z = cArg(a[k], el); pre.push(...z.pre); return z.s; } return ve(a[k], el, o); }, pre = [], cf = (h, f, ...x) => { cH(h, el); return [...pre, f + '_' + K + '(' + [vAdr(q), ...x].join(', ') + ')']; };
    if (n === 'push') { const x = val1(0); return C ? cf('dodaj', 'vector_dodaj', x) : mth(PY ? 'append' : JS ? 'push' : JV ? 'add' : CS ? 'Add' : CPP ? 'push_back' : 'dodaj', x); }
    if (n === 'pop') return C ? [vMem(q, 'n') + '--'] : JV ? mth('remove', len() + ' - 1') : CS ? mth('RemoveAt', len() + ' - 1') : mth(CPP ? 'pop_back' : PS ? 'makniZadnji' : 'pop');
    if (n === 'clear') return C ? [vMem(q, 'n') + ' = 0'] : JS ? [s + '.length = 0'] : mth(CS ? 'Clear' : PS ? 'isprazni' : 'clear');
    if (n === 'insert') { const x = val1(1), k = A(0); return C ? cf('umetni', 'vector_umetni', k, x) : CPP ? mth('insert', CPa(0), x) : JS ? mth('splice', k, '0', x) : mth(PY ? 'insert' : JV ? 'add' : CS ? 'Insert' : 'umetni', k, x); }
    if (n === 'erase') { const k = A(0); return C ? cf('izbaci', 'vector_izbaci', k) : CPP ? mth('erase', CPa(0)) : PY ? ['del ' + s + '[' + k + ']'] : JS ? mth('splice', k, '1') : mth(JV ? 'remove' : CS ? 'RemoveAt' : 'izbaci', k); }
    // naredbe kojima se raspon računa više puta: poziv funkcije ide u pomoćnu varijablu
    const once = x => { let c = false; walkE(x, z => { if (/^(call|pre|post|asg)$/.test(z.t)) c = true; }); if (!c || PY || JS || C || PTRL) return x; const v = { name: fresh('k'), type: INT }; pre.push(...declS({ s: v, init: x }, '')); return idOf(v); };
    if (n === 'eraseR') { const lo = once(a[0]), hi = once(a[1]), l = ex(lo).s, h = ex(hi).s, c = l === '0' ? h : ex(sub(hi, lo)).s; return C ? cf('raspon', 'vector_izbaci_raspon', l, h) : [...pre, ...(PY ? ['del ' + s + '[' + (l === '0' ? '' : l) + ':' + h + ']'] : JS ? mth('splice', l, c) : JV ? [s + '.subList(' + l + ', ' + h + ').clear()'] : CS ? mth('RemoveRange', l, c) : CPP ? mth('erase', CPa(0), CPa(1)) : mth('izbaciOdDo', l, h))]; }
    if (n === 'insertR') { const x = !isOb(el) && ex(a[1]).s !== ex(q).s ? ex(a[1]).s : vv(a[1], t), k = A(0); return C ? cf('sve', 'vector_umetni_sve', k, ex(a[1]).s === ex(q).s ? vv(a[1], t) : ex(a[1]).s) : PY ? [k === len() ? s + '.extend(' + x + ')' : s + '[' + k + ':' + k + '] = ' + x] : JS ? (k === len() ? mth('push', '...' + x) : mth('splice', k, '0', '...' + x)) : JV ? (k === len() ? mth('addAll', x) : mth('addAll', k, x)) : CS ? (k === len() ? mth('AddRange', x) : mth('InsertRange', k, x)) : mth(CPP ? 'insert' : 'umetniSve', CPP ? (k === len() ? s + '.end()' : CPa(0)) : k, ...(CPP ? (/^vector<[^{}()]*>\{/.test(ex(a[1]).s) ? [ex(a[1]).s.replace(/^vector<[^{}()]*>(?=\{)/, '')] : [W(ex(a[1]), 14) + '.begin()', W(ex(a[1]), 14) + '.end()']) : [x])); }
    if (n === 'resize') {
      const nn = once(a[0]), N = ex(nn), z = !a[1], D = isOb(el), x = () => (a[1] ? ve(a[1], el, o) : C ? cz(el) : JV ? (D ? def(el, o, 1) : ve(zEl(el), el)) : def(el, o, 1)), shr = e.k !== undefined;
      if (CPP || PS) return mth(CPP ? 'resize' : 'promijeniDuljinu', N.s, ...(z ? [] : [x()]));
      if (shr) return [...pre, ...(PY ? ['del ' + s + '[' + N.s + ':]'] : JS ? [s + '.length = ' + N.s] : JV ? [s + '.subList(' + N.s + ', ' + len() + ').clear()'] : CS ? mth('RemoveRange', N.s, len() + ' - ' + W(N, 12)) : [vMem(q, 'n') + ' = ' + N.s])];
      if (C) return cf('velicina', 'vector_velicina', N.s, x()); if (PY) return [s + '[:] = ' + s + '[:' + N.s + '] + [' + x() + (D ? ' for _ in range(' + N.s + ' - ' + len() + ')]' : '] * (' + N.s + ' - ' + len() + ')')];
      return ['while (' + len() + ' < ' + W(N, 10) + ') ' + mth(JS ? 'push' : JV ? 'add' : 'Add', x())[0], ...(pre.length ? pre : []), JS ? s + '.length = ' + N.s : JV ? s + '.subList(' + N.s + ', ' + len() + ').clear()' : s + '.RemoveRange(' + N.s + ', ' + len() + ' - ' + W(N, 12) + ')'];
    }
    if (n === 'remif') {
      const p = e.lam ? e.ps[0] : { name: 'x', type: { ...el } }; lpn(p); const x = nm(p), c = e.c || { t: 'bin', op: '==', a: idOf(p), b: a[0], ty: BOOL };
      if (JV) return e.lam ? mth('removeIf', x + ' -> ' + cnd(c).s) : (use.add('Collections'), mth('removeAll', 'Collections.singleton(' + ve(a[0], el) + ')')); if (CS) return mth('RemoveAll', x + ' => ' + cnd(c).s);
      const nc = cnd(notE(c)).s; if (PY) return [s + '[:] = [' + x + ' for ' + x + ' in ' + s + ' if ' + nc + ']']; const r = root(q); return [r && !isRefPar(r) ? s + ' = ' + s + '.filter(' + x + ' => ' + nc + ')' : s + '.splice(0, ' + s + '.length, ...' + s + '.filter(' + x + ' => ' + nc + '))'];
    }
    return bad('vector: ' + n + ' se ne prevodi', e.line);
  };
  const notE = c => { const q = strip(c), I = { '==': '!=', '!=': '==', '<': '>=', '>': '<=', '<=': '>', '>=': '<' }; if (q.t === 'un' && q.op === '!') return q.e; return q.t === 'bin' && I[q.op] ? { ...q, op: I[q.op] } : { t: 'un', op: '!', e: c, ty: BOOL }; };
  // ime parametra lambde ne smije biti jednako imenu varijable u funkciji
  const locN = new Map(); const lname = b => {
    if (!locN.has(fnCur)) { const S = new Set(); const f = fnCur; if (f) { f.params.forEach(q => S.add(q.name)); walkS(f.body, z => z.t === 'decl' && z.items.forEach(q => S.add(q.s.name)), () => {}); } P.items.forEach(z => z.t === 'glob' && z.d.items.forEach(q => S.add(q.s.name))); locN.set(fnCur, S); }
    let n = b, k = 2; while (locN.get(fnCur).has(n)) n = b + k++; return n;
  };
  const lpn = p => { if (p.lp) return; p.lp = true; p.name = lname(p.name); };
  const algE = e => {
    const c = e.a[0], ct = c.ty, V = isV(ct), s0 = ex(c), s = W(s0, 14), el = elem(ct), AR = JV ? ' -> ' : ' => ';
    const sl = () => { if (e.full) return s; const l = ex(e.a[1]).s, h = ex(e.a[2]).s; return s + '[' + (l === '0' ? '' : l) + ':' + h + ']'; };
    if (e.n === 'contains') { const x = ex(e.a[1]); return PY ? R(W(x, 9) + ' in ' + s, 8) : R(s + (JS ? '.includes(' : JV ? '.contains(' : '.Contains(') + (JV ? ve(e.a[1], el) : x.s) + ')'); }
    if (e.n === 'max' || e.n === 'min') { if (PY) return R(e.n + '(' + (e.a[1] ? sl() : s) + ')'); if (JS) return R('Math.' + e.n + '(...' + s + ')'); if (JV) { use.add('Collections'); return R('Collections.' + e.n + '(' + s + ')'); } use.add('Linq'); return R(s + (e.n === 'max' ? '.Max()' : '.Min()')); }
    if (e.n === 'accumulate') { const z = strip(e.a[3]), i = ex(z).s, z0 = z.t === 'num' && z.v === 0; if (PY) return R('sum(' + sl() + (z0 ? '' : ', ' + i) + ')'); if (JS) { const a = lname('z'), b = lname('x'); return R(s + '.reduce((' + a + ', ' + b + ') => ' + a + ' + ' + b + ', ' + i + ')'); } use.add('Linq'); return z0 ? R(s + '.Sum()') : R(W(ex(z), 11) + ' + ' + s + '.Sum()', 11); }
    if (e.n === 'count') { const x = ex(e.a[3]); if (PY) return R(sl() + '.count(' + x.s + ')'); if (JV) { use.add('Collections'); return R('Collections.frequency(' + s + ', ' + ve(e.a[3], el) + ')'); } const p = lname('x'), t = p + ' == ' + W(x, 9); if (CS) use.add('Linq'); return R(JS ? s + '.filter(' + p + ' => ' + t + ').length' : s + '.Count(' + p + ' => ' + t + ')'); }
    const p = e.ps[0]; lpn(p); const x = nm(p), k = cnd(e.c).s, n = e.n; if (CS) use.add('Linq');
    if (n === 'count_if') return PY ? R('sum(1 for ' + x + ' in ' + sl() + ' if ' + k + ')') : JS ? R(s + '.filter(' + x + ' => ' + k + ').length') : JV ? R('(int) ' + s + '.stream().filter(' + x + ' -> ' + k + ').count()', 13) : R(s + '.Count(' + x + ' => ' + k + ')');
    const M = { all_of: ['all', 'every', 'allMatch', 'All'], any_of: ['any', 'some', 'anyMatch', 'Any'], none_of: ['any', 'some', 'noneMatch', 'Any'] }[n], no = n === 'none_of';
    if (PY) return R((no ? 'not ' : '') + M[0] + '(' + k + ' for ' + x + ' in ' + sl() + ')', no ? 4.5 : 15); if (JV) return R(s + '.stream().' + M[2] + '(' + x + ' -> ' + k + ')'); return R((no ? '!' : '') + s + '.' + (JS ? M[1] : M[3]) + '(' + x + ' => ' + k + ')', no ? 13 : 15);
  };
  // uvjet usporedbe c(a, b) → izraz usporedbe za sort (negativan, 0, pozitivan)
  const swp = (c, a, b) => subst(c, new Map([[a, idOf(b)], [b, idOf(a)]]));
  const mirror = (c, a, b) => { c = strip(c); if (c.t !== 'bin' || !/^[<>]=?$/.test(c.op)) return null; const has = (e, s) => { let r = false; walkE(e, z => { if (z.t === 'id' && z.s === s) r = true; }); return r; }; if (ex(swp(c.a, a, b)).s !== ex(c.b).s) return null; let x = c.a, d = c.op[0] === '>'; if (has(x, a) && has(x, b)) return null; if (has(x, b)) { d = !d; x = c.b; } return has(x, a) ? { key: x, desc: d } : null; };
  const cmpX = (c, a, b, top = true) => {
    c = strip(c); const m = mirror(c, a, b);
    if (m) { const k2 = swp(m.key, a, b), x = m.desc ? k2 : m.key, y = m.desc ? m.key : k2, t = strip(m.key).ty, X = ex(x), Y = ex(y); if (isTxt(t)) return JV ? W(X, 14) + '.compareTo(' + Y.s + ')' : CS ? 'string.CompareOrdinal(' + X.s + ', ' + Y.s + ')' : X.s + ' < ' + Y.s + ' ? -1 : ' + X.s + ' > ' + Y.s + ' ? 1 : 0';
      if (t.k === 'char' && JS) return W(conv(x, INT), 11) + ' - ' + W(conv(y, INT), 12); if (JS) return W(X, 11) + ' - ' + W(Y, 12); if (JV) return ({ int: t.lg ? 'Long' : 'Integer', double: t.fl ? 'Float' : 'Double', char: 'Character', bool: 'Boolean' }[t.k] || 'Integer') + '.compare(' + X.s + ', ' + Y.s + ')'; return W(X, 14) + '.CompareTo(' + Y.s + ')'; }
    if (c.t === 'cond') return cnd(c.a).s + ' ? ' + W(R(cmpX(c.b, a, b, false), 2), 3) + ' : ' + cmpX(c.c, a, b, false);
    // x != y && … ||: općenito
    return W(cnd(c), 3) + ' ? -1 : ' + W(cnd(swp(c, a, b)), 3) + ' ? 1 : 0';
  };
  const cmpC = new Map();
  const algSt = e => { // sort, reverse
    const [c, lo, hi] = e.a, ct = c.ty, V = isV(ct), s = W(ex(c), 14), el = elem(ct), L = ex(lo).s, H = ex(hi).s, cnt = L === '0' ? H : ex(sub(hi, lo)).s, D = isOb(el);
    if (e.n === 'reverse') { if (PY) return [e.full ? s + '.reverse()' : s + '[' + L + ':' + H + '] = ' + s + '[' + L + ':' + H + '][::-1]']; if (JS) return [s + '.reverse()']; if (JV) { use.add('Collections'); return ['Collections.reverse(' + s + ')']; } if (CS) return [V ? s + '.Reverse()' : 'Array.Reverse(' + s + ')']; if (CPP) { use.add('algorithm'); return ['reverse(' + rngC(c, e) + ')']; } return ['obrni(' + s + ')']; }
    let a, b, cc = e.c, dsc = false, key = null; if (e.ps) { [a, b] = e.ps; if (!PTRL) { lpn(a); lpn(b); } const m = cc && mirror(cc, a, b); if (m && strip(m.key).t === 'id') { dsc = m.desc; cc = dsc ? cc : null; key = dsc ? 'self' : null; } else if (m) { dsc = m.desc; key = m; } }
    if (PS) return ['sortiraj(' + s + (e.full && !e.lam ? '' : ', ' + H) + (e.lam ? ', ' + fnm(e.lam.f) : '') + ')']; if (CPP) { use.add('algorithm'); return ['sort(' + rngC(c, e) + (e.lam ? ', ' + fnm(e.lam.f) : '') + ')']; }
    if (C) {
      use.add('stdlib.h'); const S = el.k === 'string' && !isPtr(el), T = S ? 'char[100]' : bt({ ...el, p: 0 }) + (el.p ? ' ' + '*'.repeat(el.p) : ''), p1 = a || { name: 'a', type: el }, p2 = b || { name: 'b', type: el }; let B;
      if (S) { use.add('string.h'); p1.type = p2.type = { ...STR }; const x = nm(p1), y = nm(p2); B = ['const char *' + x + ' = p, *' + y + ' = q;', 'return ' + (!cc ? 'strcmp(' + x + ', ' + y + ')' : key === 'self' ? 'strcmp(' + y + ', ' + x + ')' : ex(cc).s + ' ? -1 : ' + ex(swp(cc, a, b)).s + ' ? 1 : 0') + ';']; }
      else { const x = nm(p1), y = nm(p2), q = T + (/\*$/.test(T) ? '' : ' '); B = [q + x + ' = *(' + 'const ' + q + '*)p;', q + y + ' = *(const ' + q + '*)q;', 'return ' + (!cc ? '(' + x + ' > ' + y + ') - (' + x + ' < ' + y + ')' : key === 'self' ? '(' + y + ' > ' + x + ') - (' + y + ' < ' + x + ')' : key && isStr(key.key) ? 'strcmp(' + ex(dsc ? swp(key.key, a, b) : key.key).s + ', ' + ex(dsc ? key.key : swp(key.key, a, b)).s + ')' : W(cnd(cc), 3) + ' ? -1 : ' + W(cnd(swp(cc, a, b)), 3) + ' ? 1 : 0') + ';']; if (key && key !== 'self' && isStr(key.key)) use.add('string.h'); if (el.p === 0 && el.p) B = B; }
      const k = B.join('\n'); let n = cmpC.get(k); if (!n) { n = freshF('usporedba'); cmpC.set(k, n); } const base = V ? vMem(c, 'a') : s; return ['qsort(' + base + (L === '0' ? '' : ' + ' + W(ex(lo), 11)) + ', ' + cnt + ', sizeof(' + (S ? T : T) + '), ' + n + ')'];
    }
    if (PY) { let ar = []; if (key === 'self') ar = ['reverse=True']; else if (key) { ar = ['key=lambda ' + nm(a) + ': ' + ex(key.key).s, ...(dsc ? ['reverse=True'] : [])]; } else if (cc) { use.add('cmp'); ar = ['key=cmp_to_key(lambda ' + nm(a) + ', ' + nm(b) + ': -1 if ' + (q => (/ if /.test(q) ? '(' + q + ')' : q))(cnd(cc).s) + ' else 1)']; } return [e.full ? s + '.sort(' + ar.join(', ') + ')' : s + '[' + (L === '0' ? '' : L) + ':' + H + '] = sorted(' + [s + '[' + (L === '0' ? '' : L) + ':' + H + ']', ...ar].join(', ') + ')']; }
    const A = JV ? ' -> ' : ' => ', Z = { name: 'a', type: el }, Y = { name: 'b', type: el }; let f = null;
    if (cc) f = '(' + nm(a) + ', ' + nm(b) + ')' + A + cmpX(cc, a, b); else if (JS && isNum(el) && !(el.k === 'char' && !isPtr(el))) f = '(a, b) => a - b'; else if (CS && isTxt(el)) f = 'string.CompareOrdinal';
    if (JS) return [s + '.sort(' + (f || '') + ')'];
    if (JV) { if (V) { const v = e.full ? s : s + '.subList(' + L + ', ' + H + ')'; if (!f) { use.add('Collections'); return ['Collections.sort(' + v + ')']; } return [v + '.sort(' + f + ')']; } use.add('Arrays'); return ['Arrays.sort(' + [s, ...(e.full ? [] : [L, H]), ...(f ? [f] : [])].join(', ') + ')']; }
    if (V) return [e.full ? s + '.Sort(' + (f || '') + ')' : s + '.Sort(' + L + ', ' + cnt + ', ' + (isTxt(el) ? 'StringComparer.Ordinal' : 'null') + ')']; return ['Array.Sort(' + [s, ...(e.full ? [] : [L, cnt]), ...(f ? [f] : [])].join(', ') + ')'];
  };
  const rngC = (c, e) => { const s = W(ex(c), 14), L = ex(e.a[1]).s, H = ex(e.a[2]); if (isV(c.ty)) return s + '.begin()' + (L === '0' ? '' : ' + ' + W(ex(e.a[1]), 11)) + ', ' + (e.full ? s + '.end()' : s + '.begin() + ' + W(H, 11)); return s + (L === '0' ? '' : ' + ' + W(ex(e.a[1]), 11)) + ', ' + s + ' + ' + W(H, 11); };
  const fnU = new Set(P.items.filter(z => z.t === 'fn').map(z => z.f.name)), freshF = n => { let m = n, k = 2; while (fnU.has(m)) m = n + k++; fnU.add(m); return m; };
  // parametar koji funkcija mijenja (tada poziv predaje kopiju)
  const chP = new Map(); const chgPar = (f, p) => { if (chP.has(p)) return chP.get(p); chP.set(p, false); const bs = e => { e = strip(e); while (e && /^(idx|mem|deref)$/.test(e.t)) e = strip(e.t === 'idx' ? e.a : e.e); return !!e && e.t === 'id' && e.s === p; }; let r = false; walkS(f.body || [], s => { if (s.t === 'in' && s.a.some(q => bs(q.e)) || s.t === 'getline' && bs(s.e)) r = true; if (s.t === 'decl' && s.items.some(q => q.init && isRefPar(q.s) && bs(q.init))) r = true; }, e => { if (e.t === 'asg' && bs(e.a) || /^(pre|post)$/.test(e.t) && bs(e.e) || e.t === 'vm' && bs(e.e) || e.t === 'swap' && e.a.some(bs) || e.t === 'alg' && /^(sort|reverse)$/.test(e.n) && bs(e.a[0]) || e.t === 'call' && e.a.some((q, k) => bs(q) && e.f.params[k] && isRefPar(e.f.params[k]) && !e.f.params[k].type.ro) || e.t === 'call' && e.a.some((q, k) => { const u = strip(q), g = e.f.params[k]; return u && u.t === 'addr' && bs(u.e) && g && isPtr(g.type) && !g.type.ro && chgPar(e.f, g); })) r = true; }); chP.set(p, r); return r; };
  const binEx = e => {
    const { op, a, b } = e, p = OPP[op], A = strip(a), B = strip(b), cmp = /^(==|!=|<|>|<=|>=)$/.test(op);
    // strcmp(a, b) == 0  →  a == b
    if ((HL || CPP && cmp && A.t === 'strcmp' && A.a.some(x => strip(x).ty.k === 'string')) && cmp && A.t === 'strcmp' && cnum(B) === 0) return cmpStr(op, A.a[0], A.a[1]);
    if (/^(&&|\|\|)$/.test(op)) { const x = cnd(a), y = cnd(b); if (PY) return R(W(x, p) + ' ' + PYOP[op] + ' ' + W(y, p), p); if (PS) return R(W(x, op === '||' ? p : p) + ' ' + PSOP[op] + ' ' + W(y, p), p); const w = z => (op === '||' && z.p === 4 ? '(' + z.s + ')' : W(z, p)); return R(w(x) + ' ' + op + ' ' + w(y), p); }
    if (isPtr(A.ty) && !strz(a) || isPtr(B.ty) && !strz(b) || isArr(A.ty) && !strz(a)) {
      if (cmp) { if (PY && /^[!=]=$/.test(op)) return R(W(ex(a), 9) + (op === '==' ? ' is ' : ' is not ') + W(ex(b), 9), 8); if (OBJ && !/^[!=]=$/.test(op)) bad('usporedba adresa se ne može prevesti', e.line); return R(W(ex(a), p) + ' ' + op + ' ' + W(ex(b), p + 1), p); }
      if (OBJ) bad('pokazivačka aritmetika se ne može prevesti u ovaj jezik; koristi p[i]', e.line);
      return R(W(ex(a), p) + ' ' + op + ' ' + W(ex(b), p + 1), p);
    }
    if (cmp && JV && isV(A.ty)) return R((op === '!=' ? '!' : '') + W(ex(a), 14) + '.equals(' + ex(b).s + ')', op === '!=' ? 13 : 14);
    if (cmp && (strz(a) || strz(b))) {
      if (A.t === 'null' || B.t === 'null') return R(W(ex(a), 9) + ' ' + (PY ? (op === '==' ? 'is' : 'is not') : op) + ' ' + W(ex(b), 9), 8);
      return cmpStr(op, a, b);
    }
    if (op === '+' && (e.ty.k === 'string')) { if (C) { use.add('string.h'); use.add('spoji2'); const g = x => (strip(x).ty.k === 'char' && !isPtr(strip(x).ty) && !isArr(strip(x).ty) ? (use.add('ponovi'), '_string_ponovi(' + ex(x).s + ', 1)') : ex(x).s); const ga = g(a), gb = g(b), cp = (x, y) => (/^[\p{L}_][\p{L}\p{N}_]*\(/u.test(x) && !/^_string_(?:zbroj|ponovi|cijeli|decimalni)\(/.test(x) && /[\p{L}\p{N}_]\(/u.test(y) ? '_string_zbroj(' + x + ', "")' : x); return R('_string_zbroj(' + cp(ga, gb) + ', ' + cp(gb, ga) + ')'); } const s = (x, l) => (strip(x).ty.k === 'char' && !isPtr(strip(x).ty) && l && (JV || CS) ? '"" + ' + W(ex(x), 12) : W(ex(x), 11)); return R(s(a, true) + ' + ' + W(ex(b), 12), 11); }
    if (cmp && HL && /^[!=]=$/.test(op)) { const nz = q => { q = strip(q); return q.t === 'chr' && /^'\\0+'$/.test(q.s) || q.t === 'num' && q.v === 0; }, z = nz(b) && endC(a, op === '!=') || nz(a) && endC(b, op === '!='); if (z) return z; }
    if (cmp) {
      const ca = A.ty.k === 'char', cb = B.ty.k === 'char', boolc = A.ty.k === 'bool' || B.ty.k === 'bool';
      const x = bxd(a) && bxd(b) ? R('(' + bt(A.ty) + ') ' + W(ex(a), 13), 13) : ca !== cb && HL || boolc && HL && A.ty.k !== B.ty.k ? conv(a, INT) : ex(a), y = ca !== cb && HL || boolc && HL && A.ty.k !== B.ty.k ? conv(b, INT) : ex(b);
      return R(W(x, 10) + ' ' + op + ' ' + W(y, 10), PY || PS ? 8 : p);
    }
    const x = ari(a), y = ari(b), I = isInt(A.ty) && isInt(B.ty);
    if (op === '/' && I) { if (PY) return R('int(' + W(x, 12) + ' / ' + W(y, 13) + ')'); if (JS) return R('Math.trunc(' + W(x, 12) + ' / ' + W(y, 13) + ')'); if (PS) return R(W(x, 12) + ' DIV ' + W(y, 13), 12); }
    if (op === '%') { if (PY) { use.add('math'); return R('int(math.fmod(' + x.s + ', ' + y.s + '))'); } if (PS) return R(W(x, 12) + ' MOD ' + W(y, 13), 12); }
    const bit = /^(<<|>>|&|\||\^)$/.test(op);
    return R(W(x, bit ? 13 : p) + ' ' + op + ' ' + W(y, bit ? 13 : p + 1), bit ? 5 : p);
  };
  const cmpStr = (op, a, b) => {
    const eq = /^[!=]=$/.test(op);
    if (C) { use.add('string.h'); return R('strcmp(' + ex(a).s + ', ' + ex(b).s + ') ' + op + ' 0', 8); }
    if (CPP) return R(W(ex(a), 9) + ' ' + op + ' ' + W(ex(b), 10), OPP[op]);
    if (JV) return eq ? R((op === '!=' ? '!' : '') + W(ex(a), 14) + '.equals(' + ex(b).s + ')', op === '!=' ? 13 : 14) : R(W(ex(a), 14) + '.compareTo(' + ex(b).s + ') ' + op + ' 0', 9);
    if (CS && !eq) return R('string.CompareOrdinal(' + ex(a).s + ', ' + ex(b).s + ') ' + op + ' 0', 9);
    return R(W(ex(a), 9) + ' ' + op + ' ' + W(ex(b), 10), 8);
  };
  /* ----- new / malloc ----- */
  const elT = t => { const q = { ...t, d: null }; return bt({ ...q, p: 0 }) + (t.p ? ' ' + '*'.repeat(t.p) : ''); };
  const newEx = e => {
    const el = e.el; if (!el) bad('tip u malloc nije poznat', e.line);
    const A = !!e.n || e.arr || G.isA(e);
    if (C) {
      use.add('stdlib.h'); if (e.init) bad('new s početnom vrijednošću se ovdje ne prevodi u C', e.line);
      const T0 = elT(el), T1 = bt({ ...el, p: 0 }) + ' ' + '*'.repeat(el.p + 1), z = (e.zero) || (el.k === 'struct' && !el.p && P.structs.get(el.s).fields.some(f => f.type.k === 'string') || el.k === 'struct' && !el.p && (function hv(n, g) { const q = P.structs.get(n); return q && g < 9 && q.fields.some(f => isV(f.type) || f.type.k === 'struct' && !isPtr(f.type) && hv(f.type.s, g + 1)); })(el.s, 0));
      if (el.k === 'string' && !el.p) return R('(char (*)[100])calloc(' + (e.n ? ex(e.n).s : '1') + ', sizeof(char[100]))', 13);
      const n = e.n ? ex(e.n) : null;
      return R('(' + T1 + ')' + (z ? 'calloc(' + (n ? n.s : '1') + ', sizeof(' + T0 + '))' : 'malloc(' + (n ? W(n, 12) + ' * ' : '') + 'sizeof(' + T0 + '))'), 13);
    }
    if (CPP) {
      if (G.isR(e)) { use.add('cstdlib'); const T0 = elT(el), T1 = bt({ ...el, p: 0 }) + ' ' + '*'.repeat(el.p + 1), n = e.n ? ex(e.n) : null; if (e.init || !el.p && (el.k === 'string' || el.k === 'struct' && P.structs.get(el.s).fields.some(f => f.type.k === 'string' && !isPtr(f.type)))) bad('new uz realloc se ne prevodi', e.line); return R('(' + T1 + ')' + (e.zero ? 'calloc(' + (n ? n.s : '1') + ', sizeof(' + T0 + '))' : 'malloc(' + (n ? W(n, 12) + ' * ' : '') + 'sizeof(' + T0 + '))'), 13); }
      const br = i => '{' + i.v.map(x => (x.t === 'init' ? br(x) : ex(x).s)).join(', ') + '}';
      const arr = e.mal ? A : !!e.n;
      return R('new ' + elT(el) + (arr ? '[' + (e.n ? ex(e.n).s : '1') + ']' : '') + (e.init ? (arr || el.k === 'struct' && !el.p ? br(e.init) : '(' + ex(e.init.v[0]).s + ')') : e.zero ? '()' : ''), 13);
    }
    if (PS) {
      const br = i => i.v.map(x => (x.t === 'init' ? '{' + br(x) + '}' : ex(x).s)).join(', ');
      if (!e.raw && chT({ ...el, p: el.p + 1 }) && !el.p) return R('""');
      const te = chT(el) ? 'znakovi' + '*'.repeat(el.p - 1) : bt({ ...el, p: 0 }) + '*'.repeat(el.p);
      return R('novi ' + te + (A ? '[' + (e.n ? ex(e.n).s : '1') + ']' : '') + (e.init ? (A ? '{' + br(e.init) + '}' : '(' + br(e.init) + ')') : e.zero && !(el.k === 'struct') && !el.p && !chT(el) ? '(' + (el.k === 'bool' ? 'laž' : el.k === 'string' ? '""' : '0') + ')' : ''), 13);
    }
    if (el.k === 'char' && !el.p) return R('""');
    if (!A && isSt(el)) return R(stNew(el, e.init), 14);
    const n = e.n || num(1);
    return R(arrNew(el, n, e, 0, e.init), PY && !e.init ? 12 : 14);
  };
  /* ----- dodjela ----- */
  const perField = (a, b, l) => {
    const t = strip(a).ty, S = P.structs.get(t.s), out = [];
    if (!lval(b)) bad('dodjela cijele strukture preko reference se ovdje ne prevodi', l);
    for (const f of S.fields) out.push(...asgS({ t: 'asg', op: '=', a: { t: 'mem', e: a, n: f.name, f, s: S, ty: f.type }, b: { t: 'mem', e: b, n: f.name, f, s: S, ty: f.type }, ty: f.type, line: l }));
    return out;
  };
  const asgS = e => {
    const { op, a, b } = e, A = strip(a), B = strip(b), t = A.ty, a1 = op.slice(0, -1);
    if (B.t === 'realloc') return realS(e, A, B);
    if (C && op === '=' && B.t === 'init' && isSt(t) && !isPtr(t) && !isArr(t)) { const q = cArg(B, t); if (q.pre.length) return [...q.pre, ex(a).s + ' = ' + q.s]; }
    if (isV(t)) {
      if (CPP || PS) return [ex(a).s + ' = ' + (B.t === 'vlit' ? cbr(B) : vv(b, t))]; const x = vv(b, t), L = ex(a).s, r = root(A);
      if (C) { let self = false; const bs = e => { e = strip(e); while (e && /^(idx|mem)$/.test(e.t)) e = strip(e.t === 'idx' ? e.a : e.e); return e && e.t === 'id' ? e.s : null; }; walkE(b, z => { if (z.t === 'id' && z.s === bs(A)) self = true; }); if (!self) return [cFree(t, W(ex(a), 14)).slice(0, -1), L + ' = ' + x]; const n = fresh('novi'); return [bt(t) + ' ' + n + ' = ' + x, cFree(t, W(ex(a), 14)).slice(0, -1), L + ' = ' + n]; }
      if (!r || !(isRefPar(r) || r.al)) return [pv(a, x)]; if (PY) return [L + '[:] = ' + x]; if (JS) return [L + '.splice(0, ' + L + '.length, ...' + x + ')'];
      if (/^new \S+\(\)$/.test(x)) return [L + (JV ? '.clear()' : '.Clear()')]; const n = fresh('novi'); return [vT(t) + ' ' + n + ' = ' + x, L + (JV ? '.clear()' : '.Clear()'), L + (JV ? '.addAll(' : '.AddRange(') + n + ')'];
    }
    if (JV && isVI(A) && !(op === '=' && isSt(t) && B.t !== 'init' && false)) {
      if (op === '=') { if (B.t === 'asg') return [...asgS(B), ...asgS({ ...e, b: B.a })]; return [pv(a, ve(b, t))]; }
      return [pv(a, ve({ t: 'cast', e: { t: 'bin', op: a1, a, b, ty: t.k === 'string' ? STR : t.k === 'double' || B.ty.k === 'double' ? DBL : { ...INT, ...(t.lg ? { lg: true } : {}) }, line: e.line }, ty: t }, t))];
    }
    if (C && B.t === 'new' && B.init) {
      // g = new Cvor{x, g}: stara vrijednost se još čita, pa najprije pomoćni pokazivač
      const L = ex(a).s; let self = false; walkE(B.init, z => { if (z !== B.init && /^(id|mem|idx|deref)$/.test(z.t) && ex(z).s === L) self = true; });
      if (!self) return cInit(ex(a), B, L + ' = ');
      const n = fresh('novi'); return [...cInit(R(n), B, bt({ ...B.el, p: 0 }) + ' ' + '*'.repeat(B.el.p + 1) + n + ' = '), L + ' = ' + n];
    }
    if (isTxt(t) || (t.k === 'string' && !isPtr(t))) {
      if (C) { use.add('string.h'); const d = ex(a).s; if (op === '=' && B.t === 'bin' && B.ty.k === 'string') { const L = []; let q = B; while (q.t === 'bin' && q.op === '+' && q.ty.k === 'string') { L.unshift(q.b); q = strip(q.a); } L.unshift(q); const f = L.map(x => (isTS(x) ? numF(strip(x).e) : strip(x).ty.k === 'char' && !isPtr(strip(x).ty) && !isArr(strip(x).ty) ? '%c' : '%s')).join(''); if (ex(L[0]).s === d) return L.slice(1).flatMap(x => asgS({ ...e, op: '+=', b: x })); return ['sprintf(' + d + ', "' + f + '", ' + L.map(x => ex(isTS(x) ? strip(x).e : x).s).join(', ') + ')']; }
        if (isTS(B)) return ['sprintf(' + d + (op === '+=' ? ' + strlen(' + d + ')' : '') + ', "' + numF(B.e) + '", ' + ex(B.e).s + ')'];
        if (op === '+=' && B.ty.k === 'char' && !isPtr(B.ty) && !isArr(B.ty)) return ['sprintf(' + d + ' + strlen(' + d + '), "%c", ' + ex(b).s + ')'];
        return [(op === '=' ? 'strcpy(' : 'strcat(') + d + ', ' + ex(b).s + ')']; }
      if (op === '+=' && PS) return [ex(a).s + ' = ' + ex(a).s + ' + ' + W(ex(b), 11)];
      return [ex(a).s + ' ' + op + ' ' + (op === '=' && B.t === 'new' ? '""' : conv(b, op === '=' ? t : { ...t }).s)];
    }
    // s[i] = znak: tekst se u višim jezicima ne mijenja po znakovima
    if (HL && A.t === 'idx' && strz(A.a) && op === '=') {
      { const q = strip(A.i); if (!PS && /^(post|pre)$/.test(q.t)) { const n = { ...e, a: { ...A, i: q.e } }, c = asgS({ t: 'asg', op: q.op[0] + '=', a: q.e, b: { t: 'num', s: '1', v: 1, ty: INT, line: e.line }, ty: INT, line: e.line }); return q.t === 'post' ? [...asgS(n), ...c] : [...c, ...asgS(n)]; } }
      const s = ex(A.a).s, i = ex(A.i), z = B.t === 'chr' && chv(B.s) === '\0' || cnum(B) === 0, n1 = i.p === 15 && /^\d+$/.test(i.s) ? String(+i.s + 1) : W(i, 11) + ' + 1';
      const cut0 = PY ? s + '[:' + i.s + ']' : JS || JV ? s + '.substring(0, ' + i.s + ')' : CS ? s + '.Substring(0, ' + i.s + ')' : null, cv = conv(b, CHR);
      if (PS) return [(/^\*[\p{L}_]/u.test(s) ? '(' + s + ')' : s) + '[' + i.s + '] = ' + (z ? "'\\0'" : cv.s)];
      if (z) return [pv(A.a, cut0)];
      const chr = W(cv, 12), first = i.s === '0';
      if (PY || JS) return [s + ' = ' + (first ? '' : cut0 + ' + ') + chr + ' + ' + (PY ? s + '[' + n1 + ':]' : s + '.substring(' + n1 + ')')];
      const H = JV ? 'zamijeniZnak' : 'ZamijeniZnak'; use.add('znak'); return [pv(A.a, H + '(' + s + ', ' + i.s + ', ' + cv.s + ')')];
    }
    if (OBJ && isSt(t) && op === '=') {
      const s = root(A), alias = A.t === 'deref' && !(A.arrow) || s && (isRefPar(s) || taken.has(s));
      if (OOC && OOC.has(t.s) && B.t !== 'init') { if (alias && A.t !== 'idx') return [W(ex(a), 14) + '.pridruzi(' + ex(b).s + ')']; }
      else if (alias && A.t !== 'idx' && !(CS && s && isRefPar(s) && false)) { if (B.t === 'init') bad('{ … } u dodjeli preko pokazivača se ne prevodi', e.line); return perField(a, b, e.line); }
      return [ex(a).s + ' = ' + val(b, t, A, 0)];
    }
    if (B.t === 'init') { if (CPP) return [ex(a).s + ' = ' + cbr(B)]; if (C) return [ex(a).s + ' = (' + bt(t) + ')' + cbr(B)]; if (PS) return [ex(a).s + ' = ' + cbr(B)]; }
    if (op === '=' && B.t === 'asg' && B.op === '=') {
      if (PS || B.a.ty.k !== t.k || isSt(t) || isTxt(t)) return [...asgS(B), ...asgS({ ...e, b: B.a })];
      const y = asgS(B); if (y.length !== 1 || !y[0].startsWith(ex(B.a).s + ' = ')) return [...y, ...asgS({ ...e, b: B.a })];
      return [ex(a).s + ' = ' + y[0]];
    }
    const L = ex(a).s; if (C && op === '=' && isSt(t) && hasVec(t)) return [L + ' = ' + vv(b, t)];
    if (op === '=') { const v = conv(b, t).s; if (e.a && B.t === 'bin' && PY && B.op !== '%' && ex(B.a).s === L && /^[-+*]$/.test(B.op) && isNum(t) && t.k !== 'char') return [L + ' ' + B.op + '= ' + ex(B.b).s]; return [L + ' = ' + v]; }
    // složena dodjela
    if (HL) {
      const full = { t: 'bin', op: a1, a, b, ty: t.k === 'double' || B.ty.k === 'double' ? DBL : INT, line: e.line };
      if (PS || t.k === 'char' && !(JV || CS) || a1 === '%' && PY || a1 === '/' && (PY || JS) && isInt(t) || (PY || JS) && t.k === 'int' && B.ty.k === 'double' || (B.ty.k === 'char' && (PY || JS)) || CS && /^[-+*\/]$/.test(a1) && B.ty.k === 'double' && !isPtr(B.ty) && (t.k === 'int' || t.fl && !B.ty.fl && B.t !== 'num')) return [L + ' = ' + conv(full, t).s];
    }
    return [L + ' ' + op + ' ' + (HL ? ari(b) : ex(b)).s];
  };
  const cbr = i => '{' + i.v.map(x => (x.t === 'init' || x.t === 'vlit' && !C ? cbr(x) : isV(x.ty) ? vv(x, x.ty) : ex(x).s)).join(', ') + '}';
  // C: new s početnim vrijednostima → malloc pa dodjela
  const cInit = (L, B, head) => {
    const init = B.init, el = B.el, o = [head + newEx({ ...B, init: null, zero: B.n && init ? true : B.zero && !init }).s], l = L.s;
    if (!init) return o;
    const set = (d, x, t) => { if (x.t === 'init') { if (!isSt(t)) bad('{ … } se ovdje ne prevodi u C', init.line); P.structs.get(t.s).fields.forEach((f, k) => x.v[k] && set(d + '.' + (f.type.k === 'string' ? '_string_' : '') + f.name, x.v[k], f.type)); } else if (t.k === 'string' && !isPtr(t) || isArr(t) && t.k === 'char') { use.add('string.h'); o.push('strcpy(' + d + ', ' + ex(x).s + ')'); } else o.push(d + ' = ' + ex(x).s); };
    if (el.k === 'string' && !el.p && !B.n) set('*' + W(L, 13), init.v[0], el);
    else if (B.n) init.v.forEach((x, k) => set(W(L, 14) + '[' + k + ']', x, el));
    else if (isSt(el) && init.v.length === 1 && isSt(init.v[0].ty) && init.v[0].ty.s === el.s && init.v[0].t !== 'init') set('*' + W(L, 13), init.v[0], el); // new A(b): kopija cijele strukture
    else if (isSt(el)) P.structs.get(el.s).fields.forEach((f, k) => init.v[k] && set(W(L, 14) + '->' + (f.type.k === 'string' ? '_string_' : '') + f.name, init.v[k], f.type));
    else o.push('*' + W(L, 13) + ' = ' + ex(init.v[0]).s);
    return o;
  };
  const realS = (e, A, B, head) => {
    const L = ex(e.a).s, p = ex(B.p).s, n = B.n ? ex(B.n) : R('1'), el = B.el;
    if (C || CPP) { use.add(C ? 'stdlib.h' : 'cstdlib'); const T0 = elT(el), T1 = bt({ ...el, p: 0 }) + ' ' + '*'.repeat(el.p + 1); return [L + ' = (' + T1 + ')realloc(' + p + ', ' + W(n, 12) + ' * sizeof(' + T0 + '))']; }
    if (el.k === 'char' && !el.p) return L === p ? [] : [L + ' = ' + p];
    if (el.k === 'struct' && !el.p) bad('realloc polja struktura se ne prevodi u ovaj jezik', e.line);
    const dv = def(el, B, 1);
    if (PS) return [L + ' = promijeni(' + p + ', ' + n.s + ')'];
    if (PY) return [L + ' = (' + p + ' + [' + dv + '] * ' + W(n, 13) + ')[:' + n.s + ']'];
    if (JS) return [L + ' = Array.from({ length: ' + n.s + ' }, (_, i) => i < ' + p + '.length ? ' + p + '[i] : ' + dv + ')'];
    if (JV) { use.add('Arrays'); return [L + ' = Arrays.copyOf(' + p + ', ' + n.s + ')']; }
    if (L === p) return ['Array.Resize(ref ' + L + ', ' + n.s + ')']; return bad('realloc u drugu varijablu se ne prevodi u C#', e.line);
  };
  // varijable strukture kojima se negdje uzima adresa: dodjela mijenja članove, a ne zamjenjuje objekt
  const taken = new Set();
  for (const it of P.items) if (it.t === 'fn') walkS(it.f.body, () => {}, e => { if (OOC && e.t === 'call') e.a.forEach((x, k) => { const q = strip(x); if (q.t === 'addr' && (/^_/.test(e.f.name) && !k || e.f.params[k] && /^_ref_/.test(e.f.params[k].name))) q.sf = true; }); if (e.t === 'addr' && !e.sf && root(e.e)) taken.add(root(e.e)); if (e.t === 'call') e.a.forEach((x, k) => { if (e.f.params[k] && isRefPar(e.f.params[k]) && root(x)) taken.add(root(x)); }); });
  /* ----- naredbe ----- */
  const END = PY || false ? '' : ';';
  const CM = PY ? '# ' : '// ';
  const out = []; let fnCur = null;
  const O = { fx: null };
  const comL = (st, ind, L) => { (st.com || []).forEach((c, k) => { if (c.blank && L.length && L[L.length - 1] !== '' && !/[{:]$/.test(L[L.length - 1])) L.push(''); c.txt.split('\n').forEach(x => L.push(ind + CM + x.trim())); }); if (st.blank && !(st.com || []).length && L.length && L[L.length - 1] !== '' && !/[{:]$/.test(L[L.length - 1])) L.push(''); };
  const body = (b, ind, x = {}) => {
    const L = [], I = ind + IND, bl = seq(b, I, x); if (PY && !bl.some(l => l.trim() && !/^\s*#/.test(l))) bl.push(I + 'pass');
    if (PY) return bl; return bl;
  };
  const wrapB = (head, b, ind, x = {}) => {
    const L = [], bl = body(b, ind, x), tr = x.trail ? '  ' + CM + x.trail : '';
    if (PY) return [ind + head + ':' + tr, ...bl];
    if (JS || JV) return [ind + head + ' {' + tr, ...bl, ind + '}'];
    return [ind + head + tr, ind + '{', ...bl, ind + '}'];
  };
  const psS = [];
  // C: oslobađanje memorije vectora na kraju bloka i prije return / break / continue
  const vS = []; const noteV = s => { if (vS.length && fnCur) vS[vS.length - 1].v.push(s); };
  const freeV = (S, ind, no) => S.flatMap(z => z.v).filter(s => s !== no).map(s => ind + cFree(s.type, nm(s)));
  const seq = (b, ind, x = {}) => {
    if (C) vS.push({ v: x.vp || [], loop: x.loop });
    psS.push(new Map()); try { const L = seq0(b, ind, { ...x, vp: null, loop: null }); if (C) { const z = b.filter(q => q.t !== 'com').slice(-1)[0]; if (!z || !/^(return|break|continue|exit)$/.test(z.t)) L.push(...freeV([vS[vS.length - 1]], ind)); } return L; } finally { psS.pop(); if (C) vS.pop(); }
  };
  const seq0 = (b, ind, x) => {
    const L = [];
    for (const s of b) {
      const r = stmt(s, ind, x); comL(s, ind, L);
      if (s.trail && r.length && !/^(if|while|for|do|block|switch)$/.test(s.t)) r[r.length - 1] += '  ' + CM + s.trail;
      L.push(...r);
    }
    return L;
  };
  // Python, pseudokod: a[i++] = x → a[i] = x; i = i + 1
  const hoist = (e, top = true) => {
    const pre = [], post = []; if (!(PY || PS || JS || JV)) return { e, pre, post };
    const go = (x, top) => {
      if (!x || typeof x !== 'object') return x;
      if ((x.t === 'pre' || x.t === 'post') && !top && (PY || PS || JS && x.ty.k === 'char' || JV && isVI(x.e))) { (x.t === 'pre' ? pre : post).push({ t: 'expr', e: { ...x } }); return x.e; }
      if (/^(cond)$/.test(x.t) || (x.t === 'bin' && /^(&&|\|\|)$/.test(x.op))) return x;
      const y = { ...x };
      for (const k of ['a', 'b', 'c', 'e', 'i', 'n', 'p', 'init']) if (Array.isArray(x[k])) y[k] = x[k].map(q => go(q)); else if (x[k] && x[k].t && k !== 's') y[k] = go(x[k]);
      if (x.t === 'init') y.v = x.v.map(q => go(q));
      return y;
    };
    return { e: go(e, top), pre, post };
  };
  const incS = e => { // i++ kao naredba
    const t = strip(e.e).ty, one = { t: 'num', v: 1, s: '1', ty: INT }, o = e.op[0];
    if (isPtr(t) && OBJ) bad('pokazivačka aritmetika (p++) se ne može prevesti u ovaj jezik; koristi p[i]', e.line);
    if (JV && isVI(e.e)) return [pv(e.e, ve({ t: 'cast', e: { t: 'bin', op: o, a: e.e, b: one, ty: t.k === 'double' ? DBL : INT }, ty: t }, t))];
    if (PY && t.k !== 'char') return [ex(e.e).s + ' ' + o + '= 1'];
    if (PS && isPtr(t)) return [ex(e.e).s + ' = ' + ex(e.e).s + ' ' + o + ' 1'];
    if (PS || (PY || JS) && t.k === 'char') return [ex(e.e).s + ' = ' + conv({ t: 'bin', op: o, a: e.e, b: one, ty: t.k === 'double' ? DBL : INT }, t).s];
    const x = ex(e.e); return [W(x, 14) + e.op];
  };
  const exprS = e => {
    e = strip(e);
    if (e.t === 'pre' || e.t === 'post') return incS(e);
    if (e.t === 'asg') return asgS(e);
    if (e.t === 'vm') return vmS(e); if (e.t === 'alg' && /^(sort|reverse)$/.test(e.n)) return algSt(e);
    if (CPP && /^strc(py|at)$/.test(e.t) && strip(e.a[0]).ty.k === 'string') return [ex(e.a[0]).s + (e.t === 'strcpy' ? ' = ' : ' += ') + ex(e.a[1]).s];
    if (HL && e.t === 'strcpy') return [ex(e.a[0]).s + ' = ' + ex(e.a[1]).s];
    if (HL && e.t === 'strcat') return PS ? [ex(e.a[0]).s + ' = ' + ex(e.a[0]).s + ' + ' + W(ex(e.a[1]), 11)] : [ex(e.a[0]).s + ' += ' + ex(e.a[1]).s];
    if (e.t === 'swap' && !CPP) {
      const [a, b] = e.a, x = ex(a).s, y = ex(b).s, t = strip(a).ty;
      if (PY && !isSt(t)) return [x + ', ' + y + ' = ' + y + ', ' + x];
      if (JS && !isSt(t)) return ['[' + x + ', ' + y + '] = [' + y + ', ' + x + ']'];
      return bad('swap se ne prevodi u ovaj jezik', e.line);
    }
    if (e.t === 'call' && e.f.rs && e.f.rs.length === 1 && JV) return [pv(e.a.find((x, k) => e.f.params[k].rs), ex(e).s)];
    if (e.t === 'call' && e.f.rs) { const L = e.a.filter((x, k) => e.f.params[k].rs).map(x => ex(x).s); return [(JS && L.length > 1 ? '[' + L.join(', ') + ']' : L.join(', ')) + ' = ' + ex(e).s]; }
    if (e.t !== 'call' && !CPP && !C) bad('naredba nema učinka', e.line);
    return [ex(e).s];
  };
  const sm = (ss, ind) => ss.map(s => ind + s + END);
  const declS = (q, ind) => {
    const s = q.s, t = s.type, n = nm(s), I = q.init && strip(q.init), L = [];
    if (t.k === 'vec' && isPtr(t)) bad('pokazivač na vector se ne prevodi; koristi referencu', I && I.line);
    if (t.k === 'vec' && PTRL) {
      const h = bt({ ...t, d: null }) + ' ' + n + (isArr(t) ? t.d.map(d => '[' + ex(d).s + ']').join('') : ''); if (C && !isArr(t)) noteV(s);
      if (!I || I.t === 'vlit' && !I.v.length) return [h + (C ? ' = {0}' : '')]; if (isArr(t)) return [h + ' = ' + cbr(I)];
      if (!C && I.t === 'vfill') return [h + vnew(I, t).s.slice(bt(t).length)]; return [h + ' = ' + (!C && I.t === 'vlit' ? cbr(I) : vv(I, t))];
    }
    if (C && isSt(t) && hasVec(t)) { if (!I) return [bt(t) + ' ' + n + ' = {0}']; if (I.t !== 'init') return [bt(t) + ' ' + n + ' = ' + vv(I, t)]; }
    if (C && isSt(t) && I && I.t === 'init') { const z = cArg(I, t); if (z.pre.length) return [bt(t) + ' ' + n + ' = {0}', ...z.pre.slice(1).map(l => l.split(z.s + '.').join(n + '.'))]; }
    if (C || CPP) {
      let dims = isArr(t) ? t.d.map((d, k) => '[' + (k === 0 && I && I.t === 'init' && s.auto ? '' : C && I && I.t === 'init' && cnumK(d) !== null ? cnumK(d) : ex(d).s) + ']').join('') : '';
      if (C && t.k === 'string' && !isPtr(t)) dims += '[100]';
      const h = C && t.k === 'string' && t.p === 1 && !isArr(t) ? 'char (*' + n + ')[100]' : (t.cn ? 'const ' : '') + bt({ ...t, p: 0, d: null }) + ' ' + '*'.repeat(t.p) + n + dims;
      if (!I && C && !s.glob && t.k === 'struct' && !t.p && (P.structs.get(t.s) || {}).pr) return [h + ' = {0}'];
      if (!I) return [h + (C && t.k === 'string' && !isPtr(t) ? (!isArr(t) ? ' = ""' : t.d.every(d => /^\d+$/.test(ex(d).s)) ? ' = {""}' : '') : '')];
      if (I.t === 'realloc') return [h, ...realS({ a: { t: 'id', s, ty: t }, line: I.line }, null, I)];
      if (C && I.t === 'new' && I.init) return cInit(R(n), I, h + ' = ');
      if (C && t.k === 'string' && !isPtr(t) && !isArr(t) && I.t !== 'str') return [h + ' = ""', ...asgS({ op: '=', a: { t: 'id', s, ty: t }, b: I, line: I.line })];
      if (I.t === 'init') return [h + ' = ' + (I.v.length ? cbr(I) : C ? '{0}' : '{}')];
      return [h + ' = ' + ex(I).s];
    }
    const bx = isBox(s); let v;
    if (I && I.t === 'realloc') { return [...declS({ s, init: { t: 'null', ty: NUL } }, ind), ...realS({ a: { t: 'id', s, ty: t }, line: I.line }, null, I)]; }
    if (PS && psS.length) {
      const M = psS[psS.length - 1], o = M.get(n);
      if (o && o.k === t.k && o.p === t.p && o.s === t.s && !isArr(t) && !isArr(o)) { if (!I) return []; return exprS({ t: 'asg', op: '=', a: { t: 'id', s, ty: t }, b: q.init, ty: t, line: I.line }); }
      if (o) { let k = 2; while (M.has(n + k)) k++; s.out = n + k; M.set(s.out, t); return declS(q, ind); } else M.set(n, t);
    }
    if (PS) {
      if (chT(t)) { const lv = t.p + (isArr(t) ? t.d.length : 0) - 1; return ['znakovi ' + chD(t, n) + (I ? ' = ' + (lv && I.t === 'init' ? cbr(I) : val(I, t, s)) : lv ? '' : ' = ""')]; }
      const h = bt({ ...t, p: 0, d: null }) + ' ' + '*'.repeat(t.p) + n + (isArr(t) ? t.d.map(d => '[' + ex(d).s + ']').join('') : '');
      if (I && I.t === 'asg') return [h, ...asgS({ op: '=', a: { t: 'id', s, ty: t }, b: I })];
      return [h + (I ? ' = ' + (I.t === 'init' ? cbr(I) : conv(I, t).s) : '')];
    }
    v = I ? val(I, t, s, 0) : def(t, s, 0);
    if (PY) return [n + ' = ' + (bx ? '[' + v + ']' : v)];
    if (JS) return ['let ' + n + ' = ' + (bx ? '[' + v + ']' : v)];
    const T = oT(t, s, 0);
    if (bx) return [T + '[] ' + n + ' = { ' + v + ' }'];
    return [T + ' ' + n + ' = ' + v];
  };
  const chD = (t, n) => { const d = isArr(t) ? (t.p ? t.d : t.d.slice(0, -1)) : []; return '*'.repeat(isArr(t) ? Math.max(0, t.p - 1) : t.p - 1) + n + d.map(x => '[' + ex(x).s + ']').join(''); };
  const mainRet = () => PY || JS ? 'return' : 'return';
  const stepS = s => s.flatMap(e => exprS(e));
  /* ----- pomoćne varijable ispred naredbe -----
     C: tekst iz funkcije ili spajanja unutar izraza  →  char _string_t[100]; strcpy(t, …);
     Python, Java, JavaScript: referenca na element ili član (zamijeni(a[0], a[2]))  →  int[] ref = { a[2] }; zamijeni(a, ref); a[2] = ref[0]; */
  const litF = new Map();
  const litS = e => { e = strip(e); return e.t === 'str' || e.t === 'cond' && litS(e.b) && litS(e.c) || e.t === 'call' && isLitF(e.f); };
  const isLitF = f => { if (litF.has(f)) return litF.get(f); litF.set(f, false); let ok = !!f.body; walkS(f.body || [], s => { if (s.t === 'return' && s.e && !litS(s.e)) ok = false; }, () => {}); litF.set(f, ok); return ok; };
  const isStr = e => { const t = strip(e).ty; return !!t && t.k === 'string' && !isPtr(t) && !isArr(t); };
  const isSC = e => e.t === 'call' && isStr(e) && !isLitF(e.f);
  const lazy = x => x.t === 'cond' || x.t === 'bin' && /^(&&|\|\|)$/.test(x.op);
  // parametar-pokazivač koji se koristi samo kao *p
  const starP = (f, p) => { let all = 0, ok = 0; walkS(f.body || [], () => {}, e => { if (e.t === 'id' && e.s === p) all++; if (e.t === 'deref' && root(e.e) === p || e.t === 'idx' && root(e.a) === p && cnum(e.i) === 0) ok++; }); return all === ok; };
  const kidsOf = (x, f) => { const y = { ...x }; for (const k of ['a', 'b', 'c', 'e', 'i', 'n', 'p', 'init']) if (Array.isArray(x[k])) y[k] = x[k].map(f); else if (x[k] && typeof x[k] === 'object' && x[k].t) y[k] = f(x[k]); if (x.t === 'init') y.v = x.v.map(f); return y; };
  const idOf = s => ({ t: 'id', s, ty: s.type });
  const liftS = s => {
    if (!(C || OBJ) || !/^(expr|decl|return|out|if|switch)$/.test(s.t) || s.lifted) return null;
    const pre = [], post = []; let any = false;
    const tmp = (n, e, l) => { const v = { name: fresh(n), type: { ...strip(e).ty, cn: false, lit: false } }; pre.push({ t: 'decl', items: [{ s: v, init: e }], line: l, lifted: true }); any = true; return v; };
    const roots = s.t === 'decl' ? s.items.map(q => q.init).filter(Boolean) : s.t === 'out' ? s.o.map(q => q.e).filter(Boolean) : [s.t === 'if' || s.t === 'switch' ? s.c : s.e].filter(Boolean);
    if (C) {
      // printf računa argumente bilo kojim redom: poziv koji mijenja varijablu dobiva svoj printf
      if (s.t === 'out' && s.o.filter(q => q.e).length > 1) {
        const mut = e => { let m = false; walkE(e, z => { if (/^(pre|post|asg)$/.test(z.t) || z.t === 'call' && z.a.some((q, k) => z.f.params[k] && isRefPar(z.f.params[k]) && !z.f.params[k].type.cn || strip(q).t === 'addr')) m = true; }); return m; };
        if (s.o.some(q => q.e && mut(q.e))) { const L = [[]]; for (const q of s.o) { if (q.e && L[L.length - 1].some(z => z.e) && (mut(q.e) || L[L.length - 1].some(z => z.e && mut(z.e)))) L.push([]); L[L.length - 1].push(q); } if (L.length > 1) { const P1 = L.map((o, k) => ({ t: 'out', o, line: s.line })); return { pre: P1.slice(0, -1), s: { ...P1[P1.length - 1] }, post }; } }
      }
      let n = 0, cat = false; roots.forEach(e => walkE(e, z => { if (isSC(z)) n++; if (z.t === 'bin' && z.op === '+' && isStr(z)) cat = true; }));
      if (!n && !cat) return null;
      const go = (x, m, d) => { // m: src (izvor za strcpy), cat (dio spajanja), in (unutar izraza)
        if (x.t === 'par') return { ...x, e: go(x.e, m, d) };
        if (lazy(x)) return x;
        if (x.t === 'asg' && isStr(x.a)) { const D = ex(x.a).s; return { ...x, b: go(x.b, 'src', D) }; }
        if (x.t === 'bin' && x.op === '+' && isStr(x)) {
          const y = { ...x, a: strip(x.a).t === 'bin' && isStr(x.a) ? go(strip(x.a), 'cat', d) : go(x.a, 'cat1', d), b: go(x.b, 'cat', d) };
          return m === 'in' ? idOf(tmp('t', y, s.line)) : y;
        }
        const y = kidsOf(x, q => go(q, 'in', null));
        if (isSC(x) && m !== 'src' && (n > 1 || s.t === 'return' && /^cat/.test(m))) return idOf(tmp('t', y, s.line));
        // s = "x" + s: stari tekst se prvo sačuva
        if (m === 'cat' && d && isStr(x) && lval(x) && ex(x).s === d) return idOf(tmp('t', y, s.line));
        return y;
      };
      if (s.t === 'decl') { const it = s.items.map(q => (q.init ? { ...q, init: go(q.init, isStr({ t: 'id', ty: q.s.type }) ? 'src' : 'in', null) } : q)); return any ? { pre, s: { ...s, items: it }, post } : null; }
      if (s.t === 'out') {
        // cout << a + b  →  cout << a << b
        const o = []; for (const q of s.o) { if (!q.e) { o.push(q); continue; } const L = []; let z = strip(q.e); while (!q.w && z.t === 'bin' && z.op === '+' && isStr(z)) { L.unshift(z.b); z = strip(z.a); } L.unshift(z); if (L.length > 1) any = true; L.forEach(w => { const v = strip(w); o.push(v.t === 'str' && !q.w ? { s: JSON.parse(cStr(v.s)) } : { ...q, e: go(w, 'in', null) }); }); }
        return any ? { pre, s: { ...s, o }, post } : null;
      }
      const k = s.t === 'if' || s.t === 'switch' ? 'c' : 'e', v = go(s[k], s.t === 'return' && fnCur.ret.k === 'string' ? 'src' : 'in', s.t === 'return' ? 'zb_r' : null); return any ? { pre, s: { ...s, [k]: v }, post } : null;
    }
    // element ili član kao referenca
    const need1 = (f, x, k) => { const p = f.params[k], q = strip(x); if (!p) return null; if (isRefPar(p) && !isOb(p.type) && !p.rs) return CS ? (isVI(q) ? q : null) : /^(idx|mem)$/.test(q.t) && !(q.t === 'idx' && cnum(q.i) === 0) ? q : null; if (q.t === 'addr') { const w = strip(q.e); return /^(idx|mem)$/.test(w.t) && !isSt(w.ty) && !(w.t === 'idx' && cnum(w.i) === 0) && starP(f, p) ? w : null; } return null; };
    let hit = false; roots.forEach(e => walkE(e, z => { if (z.t === 'call' && z.a.some((x, k) => need1(z.f, x, k))) hit = true; })); if (!hit) return null;
    const go = (x, top) => {
      if (x.t === 'par') return { ...x, e: go(x.e, top) };
      if (lazy(x)) return x;
      if (x.t === 'asg' && top) return { ...x, b: go(x.b, true) };
      const y = kidsOf(x, q => go(q, false)); if (x.t !== 'call') return y;
      const back = [], mods = new Set(x.a.filter((q, k) => x.f.params[k] && isRefPar(x.f.params[k])).map(root).filter(Boolean));
      y.a = y.a.map((q, k) => {
        let w = need1(x.f, q, k); if (!w) return q;
        // f(i, a[i]): indeks se pamti prije poziva
        if (w.t === 'idx') { let ch = false; walkE(w.i, z => { if (z.t === 'id' && (mods.has(z.s) || z.s.glob) || /^(pre|post|asg|call)$/.test(z.t)) ch = true; }); if (ch) w = { ...w, i: idOf(tmp('k', w.i, x.line)) }; }
        const v = tmp('ref', w, x.line); boxed.add(v); back.push({ t: 'expr', e: { t: 'asg', op: '=', a: w, b: idOf(v), ty: w.ty, line: x.line }, line: x.line, lifted: true });
        return isRefPar(x.f.params[k]) ? idOf(v) : { t: 'addr', e: idOf(v), ty: { ...w.ty, p: w.ty.p + 1 }, line: x.line };
      });
      if (!back.length) return y;
      if (top) { post.push(...back); return y; }
      const v = tmp('rez', y, x.line); pre.push(...back); return idOf(v);
    };
    if (s.t === 'decl') { const it = s.items.map(q => (q.init ? { ...q, init: go(q.init, s.items.length === 1) } : q)); return any ? { pre, s: { ...s, items: it }, post } : null; }
    if (s.t === 'out') { // ono što stoji ispred poziva ispisuje se prije njega
      let o = []; for (const q of s.o) { if (!q.e) { o.push(q); continue; } const n = pre.length, e = go(q.e, false); if (pre.length > n && o.some(z => z.e)) { pre.splice(n, 0, { t: 'out', o, line: s.line, lifted: true }); o = []; } o.push({ ...q, e }); }
      return any ? { pre, s: { ...s, o }, post } : null; }
    const k = s.t === 'if' || s.t === 'switch' ? 'c' : 'e', v = go(s[k], s.t === 'expr'); return any ? { pre, s: { ...s, [k]: v }, post } : null;
  };
  const stmt = (s, ind, x) => {
    { const f = liftS(s); if (f) return [...f.pre.flatMap(z => stmt(z, ind, x)), ...stmt({ ...f.s, lifted: true }, ind, x), ...f.post.flatMap(z => stmt(z, ind, x))]; }
    const I = ind + IND;
    switch (s.t) {
      case 'com': return [];
      case 'block': if (PY) return seq(s.b, ind, x); if (PS) return seq0(s.b, ind, x); return [ind + '{', ...seq(s.b, I, x), ind + '}'];
      case 'decl': {
        if (C || CPP || PS) { // jednostavne varijable istog tipa u istom retku
          const simple = s.items.length > 1 && s.items.every(q => !isPtr(q.s.type) && !isArr(q.s.type) && !(C && q.s.type.k === 'string') && (!q.init || !/^(init|new|asg)$/.test(strip(q.init).t)));
          if (simple) { const p = s.items.map(q => declS(q, ind)[0]), h = p[0].slice(0, p[0].indexOf(' ') + (p[0].startsWith('long long') ? 5 : 0)); if (p.every(z => z.startsWith(h + ' '))) return [ind + h + ' ' + p.map(z => z.slice(h.length + 1)).join(', ') + ';']; }
        }
        return s.items.flatMap(q => { const h = q.init ? hoist(q.init, false) : { e: null, pre: [], post: [] }; return [...h.pre.flatMap(z => stmt(z, ind, x)), ...sm(declS({ s: q.s, init: h.e }, ind), ind), ...h.post.flatMap(z => stmt(z, ind, x))]; });
      }
      case 'expr': {
        if (strip(s.e).t === 'swap' && !CPP) { const r = swapS(strip(s.e), ind); if (r) return r; }
        const h = hoist(s.e); return [...h.pre.flatMap(z => stmt(z, ind, x)), ...sm(exprS(h.e), ind), ...h.post.flatMap(z => stmt(z, ind, x))]; }
      case 'del': return del(s, ind);
      case 'if': {
        const a = s.a, r = [], tr = { ...x, trail: s.trail }, c = cnd(s.c).s;
        const head = PY ? 'if ' + c : PS ? 'ako je ' + c + ' onda' : 'if (' + c + ')';
        // grana u kojoj je samo delete ostaje prazna u jezicima bez ručnog oslobađanja
        const empty = b => OBJ && b && b.length && b.every(z => z.t === 'del');
        if (empty(a) && !s.e) return [];
        r.push(...wrapB(head, a, ind, tr));
        if (s.e && !empty(s.e)) {
          const e1 = s.e.length === 1 && s.e[0].t === 'if' && !(s.e[0].com || []).length && !liftS(s.e[0]) ? stmt(s.e[0], ind, x) : null;
          const w = PS ? 'inače' : 'else';
          if (e1 && e1.length) { e1[0] = ind + (PY ? 'el' + e1[0].trim() : w + ' ' + e1[0].trim()); if (JS || JV) { r[r.length - 1] += ' ' + e1[0].trim(); r.push(...e1.slice(1)); } else r.push(...e1); }
          else { const e2 = wrapB(w, s.e, ind, x); if (JS || JV) { r[r.length - 1] += ' ' + e2[0].trim(); r.push(...e2.slice(1)); } else r.push(...e2); }
        }
        return r;
      }
      case 'while': if (s.c.t === 'more') {
        const r = s.b[0], one = (r.t === 'in' ? inS(r, '') : getS(r, ''))[0].replace(/;$/, '');
        if (C || CPP) { const c = C ? one + ' == ' + (r.t === 'in' ? r.a.length : 1) : one; return wrapB('while (' + c + (s.rest ? ' && ' + W(cnd(s.rest), 5) : '') + ')', s.b.slice(s.np), ind, { step: null, trail: s.trail, loop: 1 }); }
        if (!PS) { use.add('in'); use.add('more'); }
        const ln = s.c.ln, c = PS ? 'ima_ulaza()' : PY ? (use.has('line') || ln ? (ln ? '_poz < len(_ulaz)' : '_ulaz[_poz:].strip()') : '_ulaz') : JV ? (ln ? 'sc.hasNextLine()' : 'sc.hasNext()') : JS ? 'imaRijeci()' : 'ImaRijeci()';
        if (PY && !ln) use.add('moreW');
        if (ln && (JS || CS)) { const v = ex(r.e).s; return wrapB('while ((' + v + ' = ' + (JS ? 'prompt()' : 'Console.ReadLine()') + ') != null)', s.b.slice(1), ind, { step: null, trail: s.trail, loop: 1 }); }
        return wrapB(PY ? 'while ' + c : PS ? 'dok je ' + c + ' činiti' : 'while (' + c + ')', s.b, ind, { step: null, trail: s.trail, loop: 1 });
      }
      if (OBJ && s.b.length && s.b.every(z => z.t === 'del')) return []; return wrapB(PY ? 'while ' + cnd(s.c).s : PS ? 'dok je ' + cnd(s.c).s + ' činiti' : 'while (' + cnd(s.c).s + ')', s.b, ind, { step: null, trail: s.trail, loop: 1 });
      case 'do': {
        const c = cnd(s.c);
        if (PY) { const n = cnd({ t: 'un', op: '!', e: s.c, ty: BOOL }); const q = strip(s.c); const inv = q.t === 'bin' && { '==': '!=', '!=': '==', '<': '>=', '>': '<=', '<=': '>', '>=': '<' }[q.op]; const cc = inv && !(isPtr(q.a.ty)) ? ex({ ...q, op: inv }).s : n.s; return [ind + 'while True:', ...seq(s.b, I, { step: null, contBad: true, loop: 1 }), I + 'if ' + cc + ':', I + IND + 'break']; }
        const b = seq(s.b, I, { step: null, loop: 1 });
        if (JS || JV) return [ind + 'do {', ...b, ind + '} while (' + c.s + ');'];
        return [ind + (PS ? 'činiti' : 'do'), ind + '{', ...b, ind + '}' + (PS ? ' dok je ' + c.s : ' while (' + c.s + ')') + ';'];
      }
      case 'for': return forS(s, ind, x);
      case 'switch': {
        const L = [ind + 'switch (' + ex(s.c).s + ')' + (JS || JV ? ' {' : '') + (s.trail ? '  ' + CM + s.trail : '')], I3 = I + IND; if (!JS && !JV) L.push(ind + '{');
        for (const q of s.cs) {
          comL(q, I, L); for (const v of q.v) L.push(I + 'case ' + conv(v, s.c.ty.k === 'char' ? CHR : INT).s + ':'); if (q.def) L.push(I + 'default:');
          // C: iza case ne smije stajati deklaracija bez { }
          const b = seq(q.b, I3, { ...x, sw: true }), dc = (C || CPP) && b.some(l => l.startsWith(I3) && /^(?!return|break|continue|delete|goto)[\p{L}_][\p{L}\p{N}_ ]* +\(?\**[\p{L}_][\p{L}\p{N}_]*\)?(?:\[.*\])*(?: = |;)/u.test(l.slice(I3.length)));
          if (dc) L.push(I3 + '{', ...b.map(l => (l ? IND + l : l)), I3 + '}'); else L.push(...b); const z = q.b.filter(w => w.t !== 'com').slice(-1)[0];
          if (CS && !(z && /^(break|return|continue)$/.test(z.t))) L.push(I3 + 'break;');
        }
        L.push(ind + '}'); return L;
      }
      case 'break': if (C && !x.sw) { let k = vS.length - 1; while (k > 0 && !vS[k].loop) k--; const f = freeV(vS.slice(k), ind); if (f.length) return [...f, ind + 'break;']; } return [ind + 'break' + END];
      case 'continue': if (C) { let k = vS.length - 1; while (k > 0 && !vS[k].loop) k--; const f = freeV(vS.slice(k), ind); if (f.length) return [...f, ind + 'continue;']; } if (x.contBad) bad('continue u petlji do–while se ne prevodi u Python', s.line); return [...(x.step ? sm(x.step, ind) : []), ind + 'continue' + END];
      case 'return': {
        if (fnCur && fnCur.main) {
          if (x.last) return C || CPP ? [ind + 'return ' + (s.e ? ex(s.e).s : '0') + ';'] : [];
          if (C || CPP) return [...(C ? freeV(vS, ind) : []), ind + 'return ' + (s.e ? ex(s.e).s : '0') + ';']; return [ind + (PS ? 'vrati' : 'return') + END];
        }
        if (!s.e && fnCur.rs) return [ind + rsRet(fnCur)];
        if (!s.e) return [...(C ? freeV(vS, ind) : []), ind + (PS ? 'vrati' : 'return') + END];
        const h = hoist(s.e), e = strip(h.e), R0 = PS ? 'vrati ' : 'return ';
        if (h.post.length) bad('++ u naredbi return se ne prevodi', s.line);
        const pre = h.pre.flatMap(z => stmt(z, ind, x));
        if (C && vS.some(z => z.v.length)) {
          const own = e.t === 'id' && vS.some(z => z.v.includes(e.s)) ? e.s : null, F = freeV(vS, ind, own); let us = false; walkE(e, z => { if (z.t === 'id' && vS.some(y => y.v.includes(z.s))) us = true; });
          if (own) return [...F, ind + 'return ' + nm(own) + ';']; if (F.length && !us) { const o = vS.map(z => z.v); vS.forEach(z => (z.v = [])); const r = stmt(s, ind, x); vS.forEach((z, k) => (z.v = o[k])); return [...F, ...r]; }
          if (F.length && fnCur.ret.k !== 'string') { const n = fresh('rez'); return [ind + bt({ ...fnCur.ret, p: 0 }) + ' ' + '*'.repeat(fnCur.ret.p) + n + ' = ' + (isOb(fnCur.ret) ? vv(e, fnCur.ret) : conv(e, fnCur.ret).s) + ';', ...F, ind + 'return ' + n + ';']; }
        }
        if (isV(fnCur.ret)) return [...pre, ind + R0 + (e.t === 'id' && !e.s.glob && !isRefPar(e.s) && !(e.s.param && !chgPar(fnCur, e.s)) ? ex(e).s : PTRL && !C && e.t === 'vlit' ? cbr(e) : vv(e, fnCur.ret, fnCur)) + END];
        if (PS && e.t === 'init') bad('vrijednost u vitičastim zagradama najprije spremi u varijablu', s.line);
        if (C && isSt(fnCur.ret) && e.t === 'init') { const z = cArg(e, fnCur.ret); return [...sm(z.pre, ind), ind + 'return ' + z.s + ';']; }
        if (e.t === 'realloc' || C && e.t === 'new' && e.init) { const q = { s: { name: 'novi_' + fnCur.name, type: { ...fnCur.ret } }, init: e }; return [...sm(declS(q, ind), ind), ind + R0 + nm(q.s) + END]; }
        // C: tekst se vraća kroz statički niz (lokalni niz nestaje nakon povratka)
        if (C && fnCur.ret.k === 'string' && !fnCur.ret.p && !litS(e) && e.t !== 'call') { fnCur.zb = true; use.add('string.h'); return [...sm(asgS({ t: 'asg', op: '=', a: { t: 'id', s: { name: 'zb_r', out: 'zb_r', type: { ...STR } }, ty: { ...STR } }, b: e, ty: { ...STR }, line: s.line }), ind), ind + 'return zb_r;']; }
        // struktura se vraća kao kopija, osim lokalne varijable
        const loc = e.t === 'id' && isSt(e.ty) && !e.s.glob && !isRefPar(e.s) && !taken.has(e.s);
        return [...pre, ind + R0 + (OBJ && isSt(fnCur.ret) && !loc ? val(e, fnCur.ret, fnCur) : conv(e, fnCur.ret).s) + END];
      }
      case 'exit': if (!C && !CPP) bad('exit unutar funkcije se ne prevodi', s.line); use.add(C ? 'stdlib.h' : 'cstdlib'); return [ind + 'exit(' + ex(s.e).s + ');'];
      case 'out': return outS(s, ind);
      case 'in': return inS(s, ind);
      case 'getline': return getS(s, ind);
    }
    return bad('naredba se ne prevodi', s.line);
  };
  // swap(a, b) → pom = a; a = b; b = pom;
  let pomN = null;
  const fresh = b => {
    if (!pomN) { pomN = new Set(); for (const it of P.items) if (it.t === 'fn') { it.f.params.forEach(q => { pomN.add(q.name); pomN.add(String(q.name).replace(/^_ref_/, '')); }); walkS(it.f.body, z => z.t === 'decl' && z.items.forEach(q => pomN.add(q.s.name)), () => {}); } }
    let n = b, k = 2; while (pomN.has(n)) n = b + k++; pomN.add(n); return n;
  };
  const swapS = (e, ind) => {
    const [a, b] = e.a, t = strip(a).ty, sch = q => { q = strip(q); if (q.t !== 'idx') return false; const z = strip(q.a).ty; return z.k === 'string' && !isPtr(z) && !isArr(z); };
    // zamjena znakova u tekstu: s[i] se u ovim jezicima mijenja novim tekstom
    if (!C && !CPP && (sch(a) || sch(b))) { const s = { name: fresh('pom'), type: { ...CHR, cn: false } }, q = { t: 'id', s, ty: { ...CHR, cn: false } }; return sm([(PY ? '' : JS ? 'const ' : oT(CHR, s) + ' ').replace(/^.*/, PS ? 'znak ' : '$&') + nm(s) + ' = ' + ex(a).s, ...asgS({ t: 'asg', op: '=', a, b, ty: CHR, line: e.line }), ...asgS({ t: 'asg', op: '=', a: b, b: q, ty: CHR, line: e.line })], ind); }
    if ((PY || JS) && !isSt(t)) return null;
    if (C && t.k === 'string' && !isPtr(t)) { use.add('string.h'); const n = nm({ name: fresh('pom'), type: { ...STR } }), x = ex(a).s, y = ex(b).s; return sm(['char ' + n + '[100]', 'strcpy(' + n + ', ' + x + ')', 'strcpy(' + x + ', ' + y + ')', 'strcpy(' + y + ', ' + n + ')'], ind); }
    const n = fresh('pom');
    const o = strip(a).t === 'id' ? strip(a).s : strip(a), x = ex(a).s, y = ex(b).s, sv = isSt(t) && OBJ && [a, b].some(q => { const z = root(q); return z && (taken.has(z) || isRefPar(z)); });
    if (sv) { const c1 = copyOf(a); return sm([(PY ? '' : JS ? 'const ' : oT(t, o) + ' ') + n + ' = ' + c1, ...perField(a, b, e.line)], ind).concat(P.structs.get(t.s).fields.map(f => ind + y + '.' + f.name + ' = ' + n + '.' + f.name + END)); }
    const T = PY ? '' : JS ? 'const ' : JV || CS ? oT(t, G.isA(a) || !isPtr(t) ? o : o) + ' ' : PS && chT(t) ? 'znakovi ' : bt({ ...t, p: 0, d: null }) + ' ' + '*'.repeat(t.p);
    if (isV(t) && [a, b].some(q => { const r = root(q); return r && isRefPar(r) && OBJ; })) { const u = fresh('pom'); return [...sm([(PY ? '' : JS ? 'const ' : oT(t, o) + ' ') + n + ' = ' + cpy(t, x)], ind), ...sm(asgS({ t: 'asg', op: '=', a, b, ty: t }), ind), ...sm(asgS({ t: 'asg', op: '=', a: b, b: { t: 'par', e: { t: 'id', s: { name: n, type: t }, ty: t }, ty: t }, ty: t }), ind)]; }
    return sm([T + n + ' = ' + x, pv(a, y), pv(b, n)], ind);
  };
  const del = (s, ind) => {
    if (OBJ) return [];
    if (PS && strz(s.e)) return [];
    const x = ex(s.e); if (PS) return [ind + 'obriši ' + x.s + ';'];
    if (C) return [ind + 'free(' + x.s + ');'];
    if (G.isR(s.e)) { use.add('cstdlib'); return [ind + 'free(' + x.s + ');']; }
    return [ind + 'delete' + (s.arr === true || s.arr === null && G.isA(s.e) ? '[]' : '') + ' ' + W(x, 13) + ';'];
  };
  const mods = (b, s) => { let r = false; walkS(b, z => { if (z.t === 'in' && z.a.some(q => root(q.e) === s)) r = true; }, e => { if ((e.t === 'asg' && root(e.a) === s) || ((e.t === 'pre' || e.t === 'post') && root(e.e) === s) || (e.t === 'addr' && root(e.e) === s) || (e.t === 'vm' && root(e.e) === s) || (e.t === 'call' && e.a.some((q, k) => e.f.params[k] && isRefPar(e.f.params[k]) && root(q) === s))) r = true; }); return r; };
  const forS = (s, ind, x) => {
    const onlyDel = OBJ && s.b.length && s.b.every(z => z.t === 'del'); if (onlyDel) return [];
    const st = s.s.map(strip), c = s.c && strip(s.c);
    const CPE = s.each && CPP && from === 'c' && isV(strip(s.each.a).ty) && !s.each.obj; if (s.each && (OBJ || PS || CPE)) {
      const E = s.each, v = E.s, b = s.b.slice(1), base = e => { e = strip(e); while (e && /^(mem|idx)$/.test(e.t)) e = strip(e.t === 'mem' ? e.e : e.a); return e && e.t === 'id' ? e.s : null; };
      let wr = false; if (!E.obj) { const w = e => { if (base(e) === v) wr = true; }; walkS(b, z => { if (z.t === 'in') z.a.forEach(q => w(q.e)); if (z.t === 'getline') w(z.e); }, e => { if (e.t === 'asg') w(e.a); if (/^(pre|post|addr)$/.test(e.t)) w(e.e); if (e.t === 'swap') e.a.forEach(w); if (/^(strcpy|strcat)$/.test(e.t)) w(e.a[0]); if (e.t === 'call') e.a.forEach((q, k) => e.f.params[k] && (isRefPar(e.f.params[k]) || isSt(e.f.params[k].type)) && w(q)); }); }
      const at = strip(E.a).ty; let chg = false; { const ar = base(E.a); if (!E.obj) walkS(b, z => { if (z.t === 'in') z.a.forEach(q => { if (base(q.e) === ar) chg = true; }); }, e => { if (e.t === 'asg' && base(e.a) === ar || e.t === 'vm' && base(e.e) === ar) chg = true; }); }
      if (!wr && !chg && !isBox(v) && !(PS && E.obj) && !(isArr(at) && isPtr(v.type) && !E.obj)) {
        const a = ex(E.a).s, T = JV || CS ? oT(v.type, v) + ' ' : '', X = { step: null, trail: s.trail, loop: 1 };
        return wrapB(CPE ? 'for (' + bt({ ...v.type, p: 0, cn: false }) + ' ' + '*'.repeat(v.type.p || 0) + nm(v) + ' : ' + a + ')' : PY ? 'for ' + nm(v) + ' in ' + a : PS ? 'za svaki ' + nm(v) + ' u ' + a + ' činiti' : JS ? 'for (const ' + nm(v) + ' of ' + a + ')' : JV ? 'for (' + T + nm(v) + ' : ' + a + (E.str || isTxt(at) ? '.toCharArray()' : '') + ')' : 'foreach (' + T + nm(v) + ' in ' + a + ')', b, ind, X);
      }
    }
    if (!(PY || PS)) {
      let a = '';
      if (s.a) { if (s.a.t === 'decl') { const p = s.a.items.flatMap(q => declS(q, '')); if (p.length > 1 && s.a.items.length === p.length) { const h = p[0].slice(0, p[0].search(/\s\S+\s*=/)); a = p[0] + p.slice(1).map(z => ', ' + z.slice(h.length + 1)).join(''); } else if (p.length === 1) a = p[0]; else bad('početak petlje for se ne prevodi', s.line); } else a = exprS(s.a.e).join(', '); }
      return wrapB('for (' + a + ';' + (c ? ' ' + cnd(c).s : '') + ';' + (st.length ? ' ' + stepS(st).join(', ') : '') + ')', s.b, ind, { step: null, trail: s.trail, loop: 1 });
    }
    // for i in range(a, b, k) / za i = a do b činiti
    const d = s.a && s.a.t === 'decl' && s.a.items.length === 1 ? { v: s.a.items[0].s, e: s.a.items[0].init, own: true } : s.a && s.a.t === 'expr' && strip(s.a.e).t === 'asg' && root(strip(s.a.e).a) ? { v: root(strip(s.a.e).a), e: strip(s.a.e).b } : null;
    if (d && d.e && d.v.type.k === 'int' && !isPtr(d.v.type) && !isBox(d.v) && !isRefPar(d.v) && st.length === 1 && c && c.t === 'bin' && /^(<|<=|>|>=)$/.test(c.op) && root(c.a) === d.v && strip(c.b).ty.k !== 'double' && !mods(s.b, d.v)) {
      let k = null; const z = st[0];
      if (/^(pre|post)$/.test(z.t) && root(z.e) === d.v) k = z.op === '++' ? 1 : -1; else if (z.t === 'asg' && root(z.a) === d.v && /^[+-]=$/.test(z.op) && cnum(z.b) !== null) k = z.op === '+=' ? cnum(z.b) : -cnum(z.b);
      let fixedLim = true; walkE(c.b, q => { if (q.t === 'len' && isV(strip(q.e).ty) && !root(q.e) && (() => { let r = false; walkS(s.b, () => {}, z => { if (z.t === 'vm') r = true; }); return r; })()) fixedLim = null; if (q.t === 'id' && mods(s.b, q.s) || q.t === 'call' || q.t === 'mem' || q.t === 'deref' || q.t === 'len') fixedLim = q.t === 'len' ? fixedLim : false; });
      const usedAfter = !d.own;
      if (k && (k > 0) === /^</.test(c.op) && (PS || fixedLim) && !(PY && usedAfter)) {
        const add = (e, n) => { const v = cnum(e); if (v !== null) return String(v + n); const r = ex(e); const q = strip(e); if (q.t === 'bin' && /^[+-]$/.test(q.op) && cnum(q.b) !== null && isInt(q.a.ty)) { const w = (q.op === '+' ? 1 : -1) * cnum(q.b) + n; return ex(q.a).s + (w ? (w > 0 ? ' + ' : ' - ') + Math.abs(w) : ''); } return W(r, 11) + (n > 0 ? ' + ' : ' - ') + Math.abs(n); };
        const a = ex(d.e).s, inc = /=/.test(c.op);
        if (PY) { const e = inc ? add(c.b, k > 0 ? 1 : -1) : ex(c.b).s; return wrapB('for ' + nm(d.v) + ' in range(' + (a === '0' && k === 1 ? '' : a + ', ') + e + (k !== 1 ? ', ' + k : '') + ')', s.b, ind, { step: null, trail: s.trail, loop: 1 }); }
        const e = inc ? ex(c.b).s : add(c.b, k > 0 ? -1 : 1);
        return wrapB('za ' + nm(d.v) + ' = ' + a + ' do ' + e + (k !== 1 ? ' korakom ' + k : '') + ' činiti', s.b, ind, { step: null, trail: s.trail, loop: 1 });
      }
    }
    const L = s.a ? stmt(s.a, ind, x) : [], step = stepS(st);
    const w = c ? cnd(c).s : PY ? 'True' : 'istina', r = wrapB(PY ? 'while ' + w : 'dok je ' + w + ' činiti', s.b, ind, { step, trail: s.trail, loop: 1 });
    const last = s.b[s.b.length - 1], add = last && /^(return|break)$/.test(last.t) ? [] : sm(step, I2(ind));
    if (PY) { while (r[r.length - 1].trim() === 'pass' && add.length) r.pop(); return [...L, ...r, ...add]; }
    return [...L, ...r.slice(0, -1), ...add, r[r.length - 1]];
  };
  const I2 = ind => ind + IND;
  // C: to_string(n) unutar spajanja ili ispisa je %d (%g) u sprintf / printf
  const isTS = x => strip(x).t === 'tostr', numF = x => { const t = strip(x).ty; return t.k === 'double' ? '%g' : t.lg ? '%lld' : '%d'; };
  const outSp = q => { if (q.s !== undefined) return [q]; const x = strip(q.e); if (x.t === 'str' && !q.w) return [{ s: JSON.parse(cStr(x.s)) }]; if (isTS(x)) return [{ ...q, e: x.e }]; return x.t === 'bin' && x.op === '+' && x.ty.k === 'string' && !q.w ? [...outSp({ e: x.a }), ...outSp({ e: x.b })] : [q]; };
  /* ----- ispis ----- */
  const outS = (s, ind) => {
    // spajanje teksta
    const it = []; for (const q of C ? s.o.flatMap(outSp) : s.o) { const l = it[it.length - 1]; if (q.s !== undefined && l && l.s !== undefined) l.s += q.s; else it.push({ ...q }); }
    if (!it.length) return [];
    for (const q of it) if (q.e && isPtr(strip(q.e).ty) && !strz(q.e) && !(strip(q.e).ty.k === 'char')) bad('ispis adrese se ne prevodi', s.line);
    if (C) {
      let f = ''; const a = [];
      for (const q of it) {
        if (q.s !== undefined) { f += q.s.replace(/%/g, '%%'); continue; }
        if (q.fc) { const y = { ...q, fc: undefined, we: undefined, w: 0, l: false, z: false }, t0 = strip(q.e).ty, fm = '%' + (isTxt(t0) ? 's' : t0.k === 'double' ? (q.f !== undefined ? '.' + q.f + 'f' : 'g') : t0.k === 'char' ? 'c' : t0.lg ? 'lld' : 'd'), pad = '_string_ponovi(' + chLit(q.fc) + ', ' + W(q.we ? ex(q.we) : R(String(q.w)), 12) + ' - snprintf(NULL, 0, "' + fm + '", ' + ex(q.e).s + '))'; void y; use.add('ponovi'); if (q.l) { f += fm + '%s'; a.push(ex(q.e).s, pad); } else { f += '%s' + fm; a.push(pad, ex(q.e).s); } continue; }
        const t = strip(q.e).ty, w = (q.l ? '-' : '') + (q.z ? '0' : '') + (q.we ? '*' : q.w || ''); if (q.we) a.push(ex(q.we).s);
        f += '%' + w + (isTxt(t) || isPtr(t) || isArr(t) ? 's' : t.k === 'double' ? (q.f !== undefined ? (q.f === 6 ? 'f' : '.' + q.f + 'f') : 'g') : t.k === 'char' ? 'c' : t.lg ? 'lld' : 'd'); a.push(ex(q.e).s);
      }
      return [ind + 'printf(' + [qs(f), ...a].join(', ') + ');'];
    }
    if (CPP) {
      const p = [];
      for (const q of it) {
        if (q.s !== undefined) { const m = q.s.split(/(\n)$/); if (m.length > 1) { if (m[0]) p.push(qs(m[0])); p.push('endl'); } else p.push(qs(q.s)); continue; }
        const t = strip(q.e).ty;
        if (q.w) { use.add('iomanip'); if (q.l) p.push('left'); p.push('setw(' + (q.we ? ex(q.we).s : q.w) + ')'); if (q.z || q.fc) p.push('setfill(' + chLit(q.z ? '0' : q.fc) + ')'); }
        if (t.k === 'double' && !isPtr(t) && !isArr(t)) { if (q.f !== undefined && O.fx !== q.f) { use.add('iomanip'); p.push('fixed', 'setprecision(' + q.f + ')'); O.fx = q.f; } else if (q.f === undefined && O.fx !== null) { p.push('defaultfloat', 'setprecision(6)'); O.fx = null; } }
        p.push(W(ex(q.e), 11)); if (q.w && q.l) p.push('right'); if (q.z || q.fc) p.push("setfill(' ')");
      }
      return [ind + 'cout << ' + p.join(' << ') + ';'];
    }
    // retci ispisa
    const lines = [[]];
    for (const q of it) { if (q.s === undefined) { lines[lines.length - 1].push(q); continue; } q.s.split('\n').forEach((z, k) => { if (k) lines.push([]); if (z) lines[lines.length - 1].push({ s: z }); }); }
    const res = [];
    lines.forEach((p, k) => {
      const nl = k < lines.length - 1; if (!nl && !p.length) return;
      res.push(ind + line(p, nl) + END);
    });
    return res;
  };
  const esc = (s, q) => { const j = JSON.stringify(s).slice(1, -1); return q === 'js' ? j.replace(/\\"/g, '"').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') : j.replace(/[{}]/g, '$&$&'); };
  const chLit = c => (c === "'" ? "'\\''" : c === '\\' ? "'\\\\'" : "'" + c + "'");
  const bchr = q => { const t = strip(q.e).ty; return t.k === 'bool' ? conv(q.e, INT) : ex(q.e); };
  const line = (p, nl) => {
    const spec = p.some(q => q.w || q.f !== undefined);
    if (PS) {
      const A = p.map(q => { if (q.s !== undefined) return qs(q.s); let s = ex(q.e).s; if (q.f !== undefined) s = 'decimale(' + s + ', ' + q.f + ')'; if (q.w) s = 'poravnaj(' + s + ', ' + (q.l ? '-' : '') + (q.we ? W(ex(q.we), q.l ? 14 : 0) : q.w) + (q.z || q.fc ? ', ' + qs(q.z ? '0' : q.fc) : '') + ')'; return s; });
      if (!nl) return 'ispis ' + A.join(', ');
      if (!A.length) return 'izlaz'; if (A.length === 1) return 'izlaz ' + A[0];
      // a << " " << b: razmak između vrijednosti daje sam izlaz
      if (p.length % 2 && p.every((q, k) => (k % 2 ? q.s === ' ' : q.s === undefined || !/^\s|\s$/.test(q.s)))) return 'izlaz ' + A.filter((_, k) => !(k % 2)).join(', ');
      return 'ispis ' + A.join(', ') + ';\n\u0001izlaz';
    }
    if (PY) {
      const e = nl ? '' : ', end=""'; if (!p.length) return 'print()';
      if (p.length === 1 && !spec) return 'print(' + (p[0].s !== undefined ? qs(p[0].s) : bchr(p[0]).s) + e + ')';
      if (!spec && nl && p.length % 2 && p.every((q, k) => (k % 2 ? q.s === ' ' : q.s === undefined))) return 'print(' + p.filter((_, k) => !(k % 2)).map(q => bchr(q).s).join(', ') + ')';
      return 'print(f"' + p.map(q => (q.s !== undefined ? esc(q.s) : '{' + (x => (/"/.test(x) ? x.replace(/"((?:[^"\\']|\\.)*)"/g, "'$1'") : x))(bchr(q).s) + (q.w || q.f !== undefined ? ':' + (q.fc ? esc(q.fc) : '') + (q.l ? '<' : q.w ? '>' : '') + (q.z ? '0' : '') + (q.we ? '{' + ex(q.we).s + '}' : q.w || '') + (q.f !== undefined ? '.' + q.f + 'f' : '') : '') + '}')).join('') + '"' + e + ')';
    }
    if (JS) {
      const one = q => { let x = bchr(q); let s = x.s; if (q.f !== undefined) s = W(x, 14) + '.toFixed(' + q.f + ')'; if (q.w) s = (q.f !== undefined ? s : 'String(' + s + ')') + (q.l ? '.padEnd(' : '.padStart(') + (q.we ? ex(q.we).s : q.w) + (q.z || q.fc ? ', ' + qs(q.z ? '0' : q.fc) : '') + ')'; return s; };
      const t = p.length === 1 && p[0].s !== undefined ? qs(p[0].s) : '`' + p.map(q => (q.s !== undefined ? esc(q.s, 'js') : '${' + one(q) + '}')).join('') + '`';
      if (nl && !p.length) return 'console.log()'; if (nl && p.length === 1 && p[0].s === undefined && !spec) return 'console.log(' + one(p[0]) + ')';
      return (nl ? 'console.log(' : 'process.stdout.write(') + t + ')';
    }
    if (JV) {
      const f = 'System.out.print' + (nl ? 'ln' : ''); if (!p.length) return f + '()';
      if (spec) { let s = ''; const a = []; for (const q of p) { if (q.s !== undefined) { s += q.s.replace(/%/g, '%%'); continue; } const t = strip(q.e).ty; if (q.we || q.fc) { const cv1 = isTxt(t) ? 's' : t.k === 'double' ? (q.f !== undefined ? '.' + q.f + 'f' : 's') : t.k === 'char' ? 'c' : 'd'; s += '%s'; a.push('String.format("%' + (q.l ? '-' : '') + (q.we ? '" + ' + W(ex(q.we), 13) + ' + "' : q.w) + cv1 + '", ' + bchr(q).s + ')' + (q.fc ? ".replace(' ', " + chLit(q.fc) + ')' : '')); continue; } s += '%' + (q.l ? '-' : '') + (q.z ? '0' : '') + (q.w || '') + (isTxt(t) ? 's' : t.k === 'double' ? (q.f !== undefined ? '.' + q.f + 'f' : 's') : t.k === 'char' ? 'c' : 'd'); a.push(bchr(q).s); } return 'System.out.printf(' + [JSON.stringify(s).slice(0, -1) + (nl ? '%n' : '') + '"', ...a].join(', ') + ')'; }
      const S = p.map(q => (q.s !== undefined ? qs(q.s) : W(bchr(q), p.length > 1 ? 12 : 0))); const str = q => q && (q.s !== undefined || isTxt(strip(q.e).ty));
      return f + '(' + (p.length > 1 && !str(p[0]) && !str(p[1]) ? '"" + ' : '') + S.join(' + ') + ')';
    }
    const f = 'Console.Write' + (nl ? 'Line' : ''); if (!p.length) return f + '()';
    if (p.length === 1 && !spec) return f + '(' + (p[0].s !== undefined ? qs(p[0].s) : bchr(p[0]).s) + ')';
    return f + '($"' + p.map(q => (q.s !== undefined ? esc(q.s) : q.we || q.fc ? '{(' + W(bchr(q), 15) + (isTxt(strip(q.e).ty) ? '' : '.ToString(' + (q.f !== undefined ? '"F' + q.f + '"' : '') + ')') + (q.l ? '.PadRight(' : '.PadLeft(') + (q.we ? ex(q.we).s : q.w) + (q.fc ? ', ' + chLit(q.fc) : '') + '))}' : '{' + (x => (x.p < 3 || /"/.test(x.s) ? '(' + x.s + ')' : x.s))(bchr(q)) + (q.w && !(q.z && q.f === undefined) ? ',' + (q.l ? '-' : '') + q.w : '') + (q.f !== undefined ? ':F' + q.f : q.z ? ':D' + q.w : '') + '}')).join('') + '")';
  };
  /* ----- unos ----- */
  const inS = (s, ind) => {
    const A = s.a.map(q => q.e);
    if (CPP) return [ind + 'cin >> ' + A.map(e => ex(e).s).join(' >> ') + ';'];
    if (PS) return [ind + 'ulaz ' + A.map(e => ex(e).s).join(', ') + ';'];
    if (C) { const f = A.map(e => { const t = strip(e).ty; return t.k === 'string' || isPtr(t) || isArr(t) ? '%s' : t.k === 'double' ? (t.fl ? '%f' : '%lf') : t.k === 'char' ? ' %c' : t.lg ? '%lld' : '%d'; }).join(' ').replace(/ {2}/g, ' ').trimStart(); return [ind + 'scanf("' + (strip(A[0]).ty.k === 'char' && !isPtr(strip(A[0]).ty) && !isArr(strip(A[0]).ty) ? ' ' : '') + f + '", ' + A.map(e => { const t = strip(e).ty, x = ex(e); return t.k === 'string' || isPtr(t) || isArr(t) ? x.s : strip(e).t === 'deref' ? ex(strip(e).e).s : '&' + W(x, 13); }).join(', ') + ');']; }
    use.add('in');
    return A.map(e => {
      const t = strip(e).ty, r = PY ? 'rijec()' : JS ? 'rijec()' : JV ? 'sc.next()' : 'Rijec()';
      let v = isTxt(t) ? r : t.k === 'double' ? (PY ? 'float(' + r + ')' : JS ? 'parseFloat(' + r + ')' : JV ? (t.fl ? 'sc.nextFloat()' : 'sc.nextDouble()') : (t.fl ? 'float' : 'double') + '.Parse(' + r + ')') : t.k === 'char' ? (JV ? r + '.charAt(0)' : r + '[0]') : t.k === 'bool' ? (PY ? 'bool(int(' + r + '))' : JS ? 'Number(' + r + ') != 0' : JV ? 'sc.nextInt() != 0' : 'int.Parse(' + r + ') != 0') : PY ? 'int(' + r + ')' : JS ? 'Number(' + r + ')' : JV ? (t.lg ? 'sc.nextLong()' : 'sc.nextInt()') : (t.lg ? 'long' : 'int') + '.Parse(' + r + ')';
      return ind + pv(e, JV && isVI(e) && t.k === 'double' ? v : v) + END;
    });
  };
  const getS = (s, ind) => {
    const x = ex(s.e).s;
    if (CPP) return [ind + (strip(s.e).ty.k === 'string' ? 'getline(cin' + (s.ws ? ' >> ws' : '') + ', ' + x + ');' : 'cin.getline(' + x + ', 100);')];
    if (C) return [ind + 'scanf(" %99[^\\n]", ' + x + ');']; if (PS) return [ind + x + ' = redak();'];
    use.add('in'); use.add('line'); if (s.ws) use.add('lws'); return [ind + pv(s.e, PY ? (s.ws ? 'redak(True)' : 'redak()') : JS ? 'prompt()' : JV ? (s.ws ? 'sc.skip("\\\\s*").nextLine()' : 'sc.nextLine()') : 'Console.ReadLine()') + END];
  };
  /* ----- strukture, funkcije, program ----- */
  const fieldD = f => { const t = f.type; let dims = isArr(t) ? t.d.map(d => '[' + ex(d).s + ']').join('') : ''; const n = (C && t.k === 'string' && !/^_string_/.test(f.name) ? '_string_' : '') + f.name.replace(/^_string_/, C ? '$&' : ''); if (C && t.k === 'string' && !isPtr(t)) dims += '[100]'; if (C && t.k === 'string' && isPtr(t)) return 'char (*' + n + dims + ')[100]'; return (C && t.k === 'struct' ? (isPtr(t) ? 'struct ' : '') : '') + bt({ ...t, p: 0 }) + ' ' + '*'.repeat(t.p) + n + dims; };
  const cpF = (f, o) => { const t = f.type, n = o + '.' + f.name; if (isSt(t)) return n + '.kopija()'; if (isV(t)) return cpy(t, n, f); if (isArr(t) && !isTxt(t)) { if (OOC && t.d.length === 2 && isTxt(elem(t))) { return PY ? n + '[:]' : JS ? '[...' + n + ']' : JV ? n + '.clone()' : '(string[])' + n + '.Clone()'; } if (OOC && t.d.length <= 2) { const ob = t.k === 'struct' && !isPtr(t); if (ob && t.d.length === 1) { P.structs.get(t.s).cp = true; markCopy(t.s); if (CS) use.add('Linq'); return PY ? '[x.kopija() for x in ' + n + ']' : JS ? n + '.map(x => x.kopija())' : JV ? 'java.util.Arrays.stream(' + n + ').map(x -> x.kopija()).toArray(' + SN(t.s) + '[]::new)' : n + '.Select(x => x.kopija()).ToArray()'; }
      if (!ob && t.d.length === 2) { if (CS) use.add('Linq'); const e1 = PY || JS ? '' : oT(elem(t), f); return PY ? '[x[:] for x in ' + n + ']' : JS ? n + '.map(x => [...x])' : JV ? 'java.util.Arrays.stream(' + n + ').map(x -> x.clone()).toArray(' + e1.replace(/\[\]$/, '') + '[][]::new)' : n + '.Select(x => (' + e1 + ')x.Clone()).ToArray()'; } }
      if (t.d.length > 1 || t.k === 'struct' && !isPtr(t)) bad('kopija strukture s poljem struktura se ne prevodi'); return PY ? n + '[:]' : JS ? '[...' + n + ']' : JV ? n + '.clone()' : '(' + oT(t, f) + ')' + n + '.Clone()'; } return n; };
  const structL = (S, ind) => {
    const I = ind + IND, N = SN(S.name), F = S.fields, tr = f => (f.trail ? '  ' + CM + f.trail : '');
    // klasa: opis atributa za jez.js, koji od njega slaže klasu ciljnog jezika
    if (OOC && OOC.has(S.name)) return ['\u0002K' + JSON.stringify({ n: S.name, cp: !!S.cp, F: F.map(f => ({ n: f.name, ty: JV || CS ? oT(f.type, f, 0) : '', d: fdef(f), nd: isOb(f.type) || isArr(f.type) || isTxt(f.type) || !!f.init, cp: S.cp ? cpF(f, '_this') : '', tr: f.trail || '' })) })];
    if (C) return ['typedef struct ' + S.name, '{', ...F.map(f => IND + fieldD(f) + ';' + tr(f)), '} ' + S.name + ';'];
    if (CPP) return ['struct ' + S.name, '{', ...F.map(f => IND + fieldD(f) + (f.init ? ' = ' + (f.init.t === 'init' ? cbr(f.init) : ex(f.init).s) : '') + ';' + tr(f)), '};'];
    if (PS) return ['struktura ' + S.name, '{', ...F.map(f => IND + (chT(f.type) ? 'znakovi ' + chD(f.type, f.name) : fieldD(f)) + ';' + tr(f)), '}'];
    if (PY) {
      use.add('dataclass');
      const h = t => (isTxt(t) ? 'str' : isV(t) || isArr(t) || isPtr(t) && !(t.k === 'struct' && t.p === 1) ? 'list' : t.k === 'struct' ? '"' + SN(t.s) + '"' : { int: 'int', double: 'float', bool: 'bool', char: 'str' }[t.k]);
      const L = ['@dataclass', 'class ' + N + ':', ...F.map(f => { let d = fdef(f); const mut = isArr(f.type) && !isTxt(f.type) || isOb(f.type); if (mut) { use.add('field'); d = isSt(f.type) && !f.init ? 'field(default_factory=lambda: ' + d + ')' : 'field(default_factory=lambda: ' + d + ')'; } return IND + f.name + ': ' + h(f.type) + ' = ' + d + tr(f); })];
      if (S.cp) L.push('', IND + 'def kopija(self):', IND + IND + 'return ' + N + '(' + F.map(f => cpF(f, 'self')).join(', ') + ')'); return L;
    }
    if (JS) { const L = ['class ' + N + ' {', IND + 'constructor(' + F.map(f => f.name + ' = ' + fdef(f)).join(', ') + ') {', ...F.map(f => IND + IND + 'this.' + f.name + ' = ' + f.name + ';' + tr(f)), IND + '}']; if (S.cp) L.push('', IND + 'kopija() {', IND + IND + 'return new ' + N + '(' + F.map(f => cpF(f, 'this')).join(', ') + ');', IND + '}'); return [...L, '}']; }
    const pub = CS ? 'public ' : '', jd = f => isOb(f.type) || isArr(f.type) || isTxt(f.type) || f.init, L = F.map(f => I + pub + oT(f.type, f, 0) + ' ' + f.name + (jd(f) ? ' = ' + fdef(f) : '') + ';' + tr(f));
    if (JV && S.ctor) { L.push('', I + N + '() { }', '', I + N + '(' + F.map(f => oT(f.type, f, 0) + ' ' + f.name).join(', ') + ') {', ...F.map(f => I + IND + 'this.' + f.name + ' = ' + f.name + ';'), I + '}'); }
    if (S.cp) { const cb = [N + ' k = new ' + N + '();', ...F.map(f => 'k.' + f.name + ' = ' + cpF(f, 'this').replace(/this\./, '') + ';'), 'return k;']; L.push('', I + pub + N + ' kopija()' + (JV ? ' {' : ''), ...(JV ? [] : [I + '{']), ...cb.map(z => I + IND + z), I + '}'); }
    return [ind + (JV ? 'static ' : '') + 'class ' + N + (JV ? ' {' : ''), ...(JV ? [] : [ind + '{']), ...L, ind + '}'];
  };
  const parS = p => {
    const t = p.type; let n = nm(p); if (t.pd && (C || CPP || PS)) n += t.d.map(x => '[' + (x ? ex(x).s : '') + ']').join('');
    if (isV(t) && PTRL) return CPP && t.ro ? 'const ' + bt(t) + ' &' + n : bt(t) + ' ' + (isRefPar(p) ? (C ? '*' : '&') : '') + n;
    if (C || CPP) { if (C && t.k === 'string' && t.p === 1 && !t.ref) return 'char (*' + n + ')[100]'; if (C && t.k === 'string' && !isPtr(t)) return (t.ref ? '' : 'const ') + 'char *' + n + (!t.ref && fnCur && fnCur.params.includes(p) && chgPar(fnCur, p) ? '0' : ''); return (t.cn && (isPtr(t)) ? 'const ' : '') + bt({ ...t, p: 0 }) + ' ' + '*'.repeat(t.p + (C && t.ref ? 1 : 0)) + (CPP && t.ref ? '&' : '') + n; }
    if (PY || JS) return n;
    if (PS) return (chT(t) && t.p + (t.ref ? 1 : 0) > 0 ? 'znakovi ' + '*'.repeat(t.p - 1 + (t.ref ? 1 : 0)) : bt({ ...t, p: 0 }) + ' ' + '*'.repeat(t.p + (t.ref ? 1 : 0))) + n;
    return (CS && isRefPar(p) && !isOb(t) ? 'ref ' : '') + oT(t, p, 0) + (isBox(p) ? '[]' : '') + ' ' + n;
  };
  const rsRet = f => { const L = f.rs.map(nm); return 'return ' + (JS && L.length > 1 ? '[' + L.join(', ') + ']' : L.join(', ')) + END; };
  const fnL = (f, ind) => {
    fnCur = f; const I = ind + IND; let b = f.body; const pre = [];
    // C: tekst koji se u funkciji mijenja: kopija parametra
    if (C) for (const p of f.params) if (p.type.k === 'string' && !isPtr(p.type) && !isArr(p.type) && !p.type.ref && chgPar(f, p)) { use.add('string.h'); pre.push(I + 'char ' + nm(p) + '[100];', I + 'strcpy(' + nm(p) + ', ' + nm(p) + '0);'); }
    // parametar kojem se uzima adresa: polje s jednim elementom; struktura po vrijednosti koja se mijenja: kopija
    if (OBJ) for (const p of f.params) {
      if (boxed.has(p)) { if (JV || CS) bad('adresa parametra ' + p.name + ' se ne prevodi', null); pre.push(I + nm(p) + ' = [' + nm(p) + ']' + END); }
    }
    let L = seq(b, I, C ? { vp: f.params.filter(p => isV(p.type) && !isRefPar(p) && chgPar(f, p)) } : {});
    if (PY) { const g = new Set(); walkS(b, s => { if (s.t === 'in') s.a.forEach(q => { const r = root(q.e); if (r && r.glob) g.add(nm(r)); }); }, e => { const r = (e.t === 'asg' && root(e.a)) || ((e.t === 'pre' || e.t === 'post') && root(e.e)); if (r && r.glob && !isBox(r)) g.add(nm(r)); }); if (g.size) pre.unshift(I + 'global ' + [...g].join(', ')); if (!L.length && !pre.length) L.push(I + 'pass'); }
    const ps = f.params.map(parS).join(', ');
    if (f.rs && !(b.length && b[b.length - 1].t === 'return')) { if (PY && L.length === 1 && L[0].trim() === 'pass') L = []; L.push(I + rsRet(f)); }
    L = [...pre, ...L];
    if (PY) return [ind + 'def ' + fnm(f) + '(' + ps + '):', ...L];
    if (JS) return [ind + 'function ' + fnm(f) + '(' + ps + ') {', ...L, ind + '}'];
    if (PS) return ['funkcija ' + (isTxt(f.ret) ? 'znakovi ' : f.ret.k !== 'void' || isPtr(f.ret) ? bt({ ...f.ret, p: 0 }) + ' ' + '*'.repeat(f.ret.p) : '') + fnm(f) + '(' + ps + ')', '{', ...L, '}'];
    if (JV) return [ind + 'static ' + (f.rs ? oT(f.rs[0].type, f.rs[0], 0) : oT(f.ret, f, 0)) + ' ' + fnm(f) + '(' + ps + ') {', ...L, ind + '}'];
    if (CS) return [ind + 'static ' + oT(f.ret, f, 0) + ' ' + fnm(f) + '(' + ps + ')', ind + '{', ...L, ind + '}'];
    if (f.zb) L.unshift(I + 'static char zb_r[1000];');
    return [bt({ ...f.ret, p: 0 }) + ' ' + '*'.repeat(f.ret.p + (C && f.ret.k === 'string' ? 1 : 0)) + fnm(f) + '(' + ps + ')', '{', ...L, '}'];
  };
  const main = P.fns.get('main'), mb = main.body.slice(), top = [];
  // return 0 na kraju maina
  let tail = null; if (mb.length && mb[mb.length - 1].t === 'return') tail = mb.pop();
  let early = false; walkS(mb, s => { if (s.t === 'return') early = true; }, () => {});
  const ind0 = JV || CS ? IND : '';
  const body0 = [], parts = [], gI = [];
  for (const it of P.items) {
    const c = [], ci = ind0; if (it.com && it.com.length) it.com.forEach(z => z.txt.split('\n').forEach(q => c.push(ci + CM + q.trim())));
    if (it.t === 'struct') parts.push({ k: 'st', S: it.S, c });
    else if (it.t === 'com') parts.push({ k: 'com', L: c });
    else if (it.t === 'glob') { fnCur = null; if (C) for (const q of it.d.items) if (q.s.type.k === 'vec' && q.init && !(strip(q.init).t === 'vlit' && !strip(q.init).v.length)) { gI.push({ t: 'expr', e: { t: 'asg', op: '=', a: idOf(q.s), b: q.init, ty: q.s.type } }); q.init = null; }
      const L = seq([{ ...it.d, trail: it.trail }], ind0, {}); parts.push({ k: 'gl', L: [...c, ...(JV || CS ? L.map(z => ind0 + 'static ' + z.trim()) : L)] }); }
    else if (it.f.main) {
      fnCur = main; const I = JV || CS ? ind0 + IND : C || CPP || PS || early && !PS ? IND : '';
      const L = seq([...gI, ...mb], I, {});
      if (tail && tail.com && tail.com.length) comL(tail, I, L);
      let M;
      if (C || CPP) M = ['int main()', '{', ...L, IND + 'return ' + (tail && tail.e ? ex(tail.e).s : '0') + ';', '}'];
      else if (PS) M = ['početak;', ...L, 'kraj;'];
      else if (JV) M = [ind0 + 'public static void main(String[] args) {', ...L, ind0 + '}'];
      else if (CS) M = [ind0 + 'static void Main()', ind0 + '{', ...L, ind0 + '}'];
      else if (early) M = PY ? ['def main():', ...(g => (g.length ? [IND + 'global ' + g.join(', ')] : []))([...asgd].filter(s => s.glob && !isBox(s)).map(nm)), ...L, '', 'main()'] : ['function main() {', ...L, '}', '', 'main();'];
      else M = L;
      parts.push({ k: 'main', L: [...c, ...M] });
    }
    else parts.push({ k: 'fn', gen: it.f.gen && it.f, L: [...c, ...fnL(it.f, ind0)] });
  }
  // pomoćne funkcije koje se na kraju ne koriste (max(v), v.count(x) …)
  const dead = new Set(); for (let ch = true; ch;) { ch = false; for (const p of parts) if (p.gen && !dead.has(p.gen)) { const re = new RegExp('(?<![\\p{L}\\p{N}_.])' + fnm(p.gen) + '(?![\\p{L}\\p{N}_])', 'u'); if (!parts.some(q => q !== p && !(q.gen && dead.has(q.gen)) && q.L && q.L.some(l => re.test(l))) && ![...cmpC.keys()].some(l => re.test(l))) { dead.add(p.gen); ch = true; } } }
  for (let k = parts.length - 1; k >= 0; k--) if (dead.has(parts[k].gen)) parts.splice(k, 1);
  for (const p of parts) if (p.k === 'st') p.L = [...p.c, ...structL(p.S, ind0)];
  // konstanta kao veličina polja u strukturi: u C-u broj, inače njezina deklaracija ide ispred strukture
  if (C || CPP || PS) { const CV = new Map(); parts.forEach((p, k) => { if (p.k === 'gl') p.L.forEach(l => { const m = /^(?:(?:const|konstanta) )?[\p{L}_ ]*?([\p{L}\p{N}_]+) = (\d+);/u.exec(l); if (m) CV.set(m[1], [m[2], p]); }); });
    if (CV.size) for (const p of parts.filter(p => p.k === 'st' || C && p.k === 'gl')) p.L = p.L.map(l => l.replace(/\[([\p{L}_][\p{L}\p{N}_]*)\]/gu, (w, n) => { const v = CV.get(n); if (!v) return w; if (C) return '[' + v[0] + ']'; const a = parts.indexOf(v[1]), b = parts.indexOf(p); if (a > b) { parts.splice(a, 1); parts.splice(b, 0, v[1]); } return w; })); }
  // prototipovi kad se funkcija zove prije definicije
  const proto = [];
  if (C || CPP) { const seen = new Set(); const need = new Set(); for (const it of P.items) if (it.t === 'fn') { seen.add(it.f); walkS(it.f.body, () => {}, e => { if (e.t === 'call' && !seen.has(e.f)) need.add(e.f); if (e.t === 'alg' && e.lam && e.lam.f) need.add(e.lam.f); if (C && e.t === 'alg' && e.c) walkE(e.c, z => { if (z.t === 'call') need.add(z.f); }); }); } for (const f of need) if (!dead.has(f)) proto.push(bt({ ...f.ret, p: 0 }) + ' ' + '*'.repeat(f.ret.p + (C && f.ret.k === 'string' ? 1 : 0)) + fnm(f) + '(' + f.params.map(parS).join(', ') + ');'); }
  const H = [];
  if (C) { H.push('#include <stdio.h>'); for (const h of ['stdlib.h', 'stdbool.h', 'string.h', 'math.h', 'ctype.h']) if (use.has(h) || h === 'stdbool.h' && use.has('bool')) H.push('#include <' + h + '>'); }
  if (CPP) { H.push('#include <iostream>'); for (const h of ['iomanip', 'cstdio', 'cstdlib', 'cstring', 'cctype', 'cmath', 'algorithm']) if (use.has(h)) H.push('#include <' + h + '>'); if (P.uses.has('string')) H.push('#include <string>'); if (P.uses.has('vector')) H.push('#include <vector>'); H.push('using namespace std;'); }
  if (PY) {
    if (use.has('math')) H.push('import math'); if (use.has('line')) H.push('import re'); if (use.has('in')) H.push('import sys'); if (use.has('cmp')) H.push('from functools import cmp_to_key');
    if (use.has('dataclass')) H.push('from dataclasses import dataclass' + (use.has('field') ? ', field' : ''));
    if (use.has('line')) H.push('', '_ulaz, _poz = sys.stdin.read(), 0', '', 'def rijec():', '    global _poz', "    m = re.compile(r'\\s*(\\S+)').match(_ulaz, _poz)", '    _poz = m.end()', '    return m.group(1)', '', use.has('lws') ? 'def redak(preskoci=False):' : 'def redak():', '    global _poz', ...(use.has('lws') ? ['    if preskoci:', "        _poz = re.compile(r'\\s*').match(_ulaz, _poz).end()"] : []), "    r = _ulaz[_poz:].partition('\\n')[0]", '    _poz += len(r) + 1', '    return r');
    else if (use.has('in')) H.push('', ...(use.has('more') ? ['_ulaz = sys.stdin.read().split()', '', 'def rijec():', '    return _ulaz.pop(0)'] : ['_ulaz = iter(sys.stdin.read().split())', '', 'def rijec():', '    return next(_ulaz)']));
  }
  if (JS && use.has('in')) H.push('let rijeci = [];', 'function rijec() {', '    while (!rijeci.length) rijeci = prompt().split(" ").filter(x => x);', '    return rijeci.shift();', '}', ...(use.has('more') ? ['function imaRijeci() {', '    while (!rijeci.length) {', '        const r = prompt();', '        if (r == null) return false;', '        rijeci = r.split(" ").filter(x => x);', '    }', '    return true;', '}'] : []));
  if (JV) { if (use.has('ArrayList')) H.push('import java.util.ArrayList;'); if (use.has('Arrays')) H.push('import java.util.Arrays;'); if (use.has('Collections')) H.push('import java.util.Collections;'); if (use.has('Listj')) H.push('import java.util.List;'); if (use.has('in')) H.push('import java.util.Scanner;'); }
  if (CS) { H.push('using System;'); if (use.has('List')) H.push('using System.Collections.Generic;'); if (use.has('Linq')) H.push('using System.Linq;'); }
  const pre = [];
  if (C && use.has('ponovi')) pre.push(self.zbPonoviC);
  for (const [k, n, t, f] of [['teksti', 'cijeli', 'int', '%d'], ['tekstd', 'decimalni', 'double', '%g']]) if (C && use.has(k)) pre.push(['char *_string_' + n + '(' + t + ' x)', '{', '    static char s[4][30];', '    static int k = 0;', '    k = (k + 1) % 4;', '    sprintf(s[k], "' + f + '", x);', '    return s[k];', '}']);
  if (C && use.has('spoji2')) pre.push(self.zbZbrojC);
  if ((C || CPP) && use.has('decimale')) pre.push(self.zbDec[to]);
  if (JV && use.has('in')) pre.push([IND + 'static Scanner sc = new Scanner(System.in);']);
  if (CS && use.has('in')) pre.push(['    static string[] rijeci = new string[0];', '    static int rp = 0;'], ['    static string Rijec()', '    {', '        while (rp >= rijeci.Length)', '        {', "            rijeci = Console.ReadLine().Split(' ', StringSplitOptions.RemoveEmptyEntries);", '            rp = 0;', '        }', '        return rijeci[rp++];', '    }'], ...(use.has('more') ? [['    static bool ImaRijeci()', '    {', '        while (rp >= rijeci.Length)', '        {', '            string r = Console.ReadLine();', '            if (r == null) return false;', "            rijeci = r.Split(' ', StringSplitOptions.RemoveEmptyEntries);", '            rp = 0;', '        }', '        return true;', '    }']] : []));
  if (use.has('znak') && JV) pre.push([IND + 'static String zamijeniZnak(String s, int i, char c) {', IND + IND + 'return s.substring(0, i) + c + (i + 1 < s.length() ? s.substring(i + 1) : "");', IND + '}']);
  if (use.has('znak') && CS) pre.push([IND + 'static string ZamijeniZnak(string s, int i, char c)', IND + '{', IND + IND + 'return s.Substring(0, i) + c + (i + 1 < s.Length ? s.Substring(i + 1) : "");', IND + '}']);
  for (const h of helpers.values()) { const b0 = h.et.replace(/\[\]/g, ''), T = b0 + '[]' + h.et.slice(b0.length), nw = 'new ' + b0 + '[n]' + h.et.slice(b0.length); pre.push(JV ? [IND + 'static ' + T + ' ' + h.name + '(int n) {', IND + IND + T + ' p = ' + nw + ';', IND + IND + 'for (int i = 0; i < n; i++) {', IND + IND + IND + 'p[i] = ' + h.dv + ';', IND + IND + '}', IND + IND + 'return p;', IND + '}'] : [IND + 'static ' + T + ' ' + h.name + '(int n)', IND + '{', IND + IND + T + ' p = ' + nw + ';', IND + IND + 'for (int i = 0; i < n; i++)', IND + IND + '{', IND + IND + IND + 'p[i] = ' + h.dv + ';', IND + IND + '}', IND + IND + 'return p;', IND + '}']); }
  for (const h of vH.values()) pre.push(h);
  const sts = parts.filter(p => p.k === 'st'), rest = parts.filter(p => p.k !== 'st');
  const blocks = [];
  if (H.length) blocks.push(H.join('\n'));
  // C: tipovi vectora ispred struktura koje ih sadrže
  const stL = [], dn = new Set(), dV = n => { if (dn.has(n)) return; dn.add(n); const t = cVt.get(n), el = t.el; if (isV(el)) dV(cVec(el)); const late = el.k === 'struct' && !dn.has(el.s), T = elC(el); stL.push('typedef struct\n{\n' + IND + (T.s ? 'char (*a)[100]' : (late ? 'struct ' : '') + T.t + '*a') + ';\n' + IND + 'int n, kap;\n} ' + n + ';'); };
  for (const p of sts) { if (C) (p.S.fields || []).forEach(f => { if (f.type.k === 'vec') dV(cVec({ ...f.type, d: null, p: 0 })); }); dn.add(p.S.name); stL.push(p.L.join('\n')); }
  if (C) { [...cVt.keys()].forEach(dV); }
  const cmpL = [...cmpC].map(([b, n]) => ['int ' + n + '(const void *p, const void *q)', '{', ...b.split('\n').map(z => IND + z), '}'].join('\n'));
  const J = [...stL, ...pre.map(p => p.join('\n')), ...[...cHs.values()].filter(Boolean).map(p => p.join('\n')), ...(proto.length ? [proto.join('\n')] : []), ...cmpL];
  let g = []; const flush = () => { if (g.length) { J.push(g.join('\n')); g = []; } };
  for (const p of rest) { if (p.k === 'gl') g.push(...p.L); else { flush(); if (p.L.length) J.push(p.L.join('\n')); } } flush();
  let res;
  if (JV || CS) res = [...blocks, (JV ? 'public class Main {\n' : 'class Program\n{\n') + J.join('\n\n') + '\n}'].join('\n\n');
  else res = [...blocks, ...J].join('\n\n');
  // izlaz; iza ispisa u svom retku
  if (PS) res = res.split('\n').reduce((L, l) => { if (l.startsWith('\u0001')) { const pr = L[L.length - 1].match(/^\s*/)[0]; L.push(pr + l.slice(1)); } else L.push(l); return L; }, []).join('\n');
  if (PY || JS) res = oneTpl(P, res);
  return res.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n') + '\n';
}

function oneTpl(P, res) {
  let U = P.tpl.filter(t => t.inst.size); if (!U.length) return res;
  const nms = t => [...t.inst.keys()].map(n => (t.st ? n.replace(/^_template_/, 'template_') : n)), bs = t => (t.st ? 'template_' : '_template_') + t.name;
  const norm = (x, U) => { for (const t of U) for (const n of nms(t)) x = x.replace(new RegExp((t.st ? '' : '(?<!\\w)') + n + '(?!\\w)', 'g'), bs(t)); return x; };
  const parts = res.split(/\n\n(?=\S)/), of = t => nms(t).map(n => parts.find(q => new RegExp('^(?:(?:#|\\/\\/|@)[^\\n]*\\n)*(?:def|function|class) ' + (t.st ? '_struct_' : '') + n + '(?!\\w)').test(q)));
  for (let ch = true; ch;) { ch = false; for (const t of U) { const v = of(t).map(x => x === undefined ? Math.random() : norm(x, U).replace(/^(?:(?:#|\/\/)[^\n]*\n)+/, '')); if (new Set(v).size > 1) { U = U.filter(z => z !== t); ch = true; break; } } }
  const drop = new Set(U.flatMap(t => of(t).slice(1))); return parts.filter(q => !drop.has(q)).map(q => norm(q, U)).join('\n\n');
}

/* ---------- datoteke u pseudokodu s vektorima i dinamičkom memorijom: naredbe C++-a (za izvođenje; retci ostaju isti) ---------- */
function psf2cpp(code, own) {
  code = self.psFNorm(code);
  const ID = '[\\p{L}_][\\p{L}\\p{N}_]*', NB = '(?<![\\p{L}\\p{N}_.])', NA = '(?![\\p{L}\\p{N}_])', X = (s, f = 'gu') => new RegExp(s, f), strs = [], comm = [];
  let L = code.replace(/\r/g, '').split('\n').map(l => { l = l.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, m => { strs.push(m); return '\u0005' + (strs.length - 1) + '\u0005'; }); const c = typeof pComment === 'function' ? pComment(l) : l.indexOf('//'); if (c >= 0) { comm.push(l.slice(c)); l = l.slice(0, c) + '\u0006' + (comm.length - 1) + '\u0006'; } return l; });
  const all = L.join('\n'), H = new Set([...all.matchAll(X(NB + 'datoteka\\s+([^;)\\n]*)'))].flatMap(m => splitC(m[1]).map(p => (X('^&?\\s*(' + ID + ')', 'u').exec(p) || [])[1]).filter(Boolean)));
  for (const m of all.matchAll(X('(' + ID + ')\\s*=\\s*otvori\\s*\\('))) if (!own.has('otvori')) H.add(m[1]);
  const block = i => { let d = 0, s = ''; for (let k = i; k < L.length; k++) { s += L[k] + '\n'; for (const c of L[k]) if (c === '{') d++; else if (c === '}') d--; if (k > i && d <= 0 && s.includes('{')) break; } return s; };
  const mode = s => self.pfMode(s) || 'r', KD = k => (/^p/.test(k) ? 2 : /^r/.test(k) ? 0 : 1);
  // vrsta toka: prema otvaranju ili uporabi
  const kind = (n, txt) => { const o = X(NB + n + '\\s*=\\s*otvori\\s*\\([^;\\n]*?(?:,([^,;\\n]*))?\\)\\s*(?:;|$)', 'mu').exec(txt); if (o) return KD(mode(o[1])); const w = X(NB + '(?:(?:ispis|izlaz)\\s+|_zp_isb\\(\\s*)' + n + NA, 'iu').test(txt); return w && X(NB + '(?:ulaz\\s+|(?!zatvori|_zp_)' + ID + '\\(\\s*|_zp_ulb\\(\\s*)' + n + NA, 'iu').test(txt) ? 2 : w ? 1 : 0; }, T = ['ifstream', 'ofstream', 'fstream'];
  const FN = { _zp_ulb: 'ulb', _zp_isb: 'isb', _zp_pom: 'pom', _zp_kra: 'kra', _zp_pol: 'pol', ima_ulaza: 'has', ima_redaka: 'hal', ima_znakova: 'hal', redak: 'red', ostatak: 'ost', 'sljedeći_znak': 'znk', sljedeci_znak: 'znk', postoji: 'pos', 'sadržaj': 'sad', sadrzaj: 'sad', 'obriši_datoteku': 'del', obrisi_datoteku: 'del', preimenuj: 'ren' };
  const op = (a, k) => { const v = splitC(a); const q = mode(v[1]); if (self.pfBad(q)) bad(self.pfBad(q), 1); const z = [...q.replace(/^[rwp]/, '')].map(c => ({ a: 'ios::app', t: 'ios::trunc', b: 'ios::binary' })[c]); return '__zps_n(' + v[0] + ', ' + (k === 1 || /[at]/.test(q) ? 1 : 0) + ')' + (z.length ? ', ' + (k === 2 ? 'ios::in | ios::out | ' : '') + z.join(' | ') : ''); };
  let decl = new Set();
  L = L.map((l, i) => {
    const m0 = /^(\s*(?:\}\s*)?)([\s\S]*?)(\s*(?:\u0006\d+\u0006)?\s*)$/.exec(l), ind = m0[1], tail = m0[3]; let t = m0[2], m;
    if (/^(?:funkcija|potprogram)(?![\p{L}\p{N}_])/iu.test(t)) { const b = block(i); decl = new Set(); t = t.replace(X(NB + 'datoteka\\s+&?\\s*(' + ID + ')'), (m, n) => { decl.add(n); const hd = X('^\\S+\\s+(?:\\S+\\s+)?(' + ID + ')\\s*\\((.*)\\)', 'u').exec(t) || [], pi = splitC(hd[2] || '').findIndex(p => X('(?:^|[\\s&])' + n + '$', 'u').test(p.trim())), p2 = hd[1] && [...all.matchAll(X(NB + hd[1] + '\\s*\\(([^()\\n]*(?:\\([^()\\n]*\\)[^()\\n]*)*)\\)'))].some(c => { const a = (splitC(c[1])[pi] || '').trim(); return X('^' + ID + '$', 'u').test(a) && a !== n && X(NB + a + '\\s*=\\s*otvori').test(all) && kind(a, all) === 2; }); return T[p2 ? 2 : kind(n, b)] + ' &' + n; }); return ind + t + tail; }
    if (/^(?:početak|pocetak)(?![\p{L}\p{N}_])/iu.test(t)) decl = new Set();
    const semi = /;\s*$/.test(t) ? ';' : ';', b = t.replace(/;\s*$/, '');
    if ((m = X('^datoteka\\s+(.+)$', 'iu').exec(b))) {
      t = splitC(m[1]).map(p => { const q = X('^(' + ID + ')\\s*(?:=\\s*otvori\\s*\\((.*)\\))?$', 'u').exec(p.trim()); if (!q) return p; decl.add(q[1]); const k = q[2] !== undefined ? KD(mode(splitC(q[2])[1])) : kind(q[1], L.slice(i).join('\n')); return T[k] + ' ' + q[1] + (q[2] !== undefined ? '(' + op(q[2], k) + ')' : ''); }).join('; ') + semi;
    } else if ((m = X('^(' + ID + ')\\s*=\\s*otvori\\s*\\((.*)\\)$', 'u').exec(b)) && !own.has('otvori')) {
      const k = KD(mode(splitC(m[2])[1])), a = op(m[2], k); t = decl.has(m[1]) ? '__zps_z(' + m[1] + '); ' + m[1] + '.open(' + a + ');' : T[k] + ' ' + m[1] + '(' + a + ');'; decl.add(m[1]);
    } else if ((m = /^(ulaz|izlaz|ispis)\s+(.+)$/iu.exec(b)) && H.has(splitC(m[2])[0])) {
      const k = m[1].toLowerCase(), a = splitC(m[2]), d = a.shift();
      t = k === 'ulaz' ? d + ' >> ' + a.join(' >> ') + ';' : d + (k === 'ispis' ? a.map(x => ' << (' + x + ')').join('') : (a.length ? ' << ' : '') + a.map(x => '(' + x + ')').join(' << \u0005S\u0005 << ') + ' << \u0005N\u0005') + ';';
    } else if ((m = X('^zatvori\\s*\\(\\s*(' + ID + ')\\s*\\)$', 'u').exec(b)) && !own.has('zatvori')) t = m[1] + '.close();';
    t = t.replace(X(NB + '(' + ID + ')\\s*\\((?!\\s*\\))'), (m, n) => (Object.hasOwn(FN, n) && !own.has(n) ? '__zps_' + FN[n] + '(' : m));
    return ind + t + tail;
  });
  return L.join('\n').replace(/\u0006(\d+)\u0006/g, (m, i) => comm[i]).replace(/\u0005(\d+|S|N)\u0005/g, (m, i) => (i === 'S' ? '" "' : i === 'N' ? '"\\n"' : strs[i]));
}

/* ---------- pseudokod s novi / obriši → C++ (pa dalje istim putem) ---------- */
function ps2cpp(src) {
  if (!/(?:funkcija|potprogram)[^\n(]*(?<![\p{L}\p{N}_])ponovi\s*\(/u.test(src)) src = zbCall2(src, /(?<![\p{L}\p{N}_.])ponovi\s*\(/gu, (a, b) => { const q = /^"((?:[^"\\]|\\.)*)"$/.exec(a); if (q) { if (/^(?:[^\\]|\\.)$/.test(q[1])) a = "'" + (q[1] === "'" ? "\\'" : q[1] === '\\"' ? '"' : q[1]) + "'"; else if (/^\d{1,3}$/.test(b)) return '"' + q[1].repeat(+b) + '"'; else bad('ponovi uz vektor ponavlja samo jedan znak, npr. ponovi(\'*\', n)', 1); } return 'string(' + b + ', ' + a + ')'; });
  const strs = [], comm = []; const ID = '[\\p{L}_][\\p{L}\\p{N}_]*';
  let s = src.replace(/\r/g, '').split('\n').map(l => {
    l = l.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, m => { strs.push(m); return '\u0002' + (strs.length - 1) + '\u0002'; });
    const c = typeof pComment === 'function' ? pComment(l) : l.indexOf('//');
    if (c >= 0) { comm.push(l.slice(c)); l = l.slice(0, c) + '\u0003' + (comm.length - 1) + '\u0003'; }
    return l.replace(/\/\//g, '/');
  }).join('\n');
  const W = (w, r, f = 'gu') => { s = s.replace(new RegExp('(?<![\\p{L}\\p{N}_])(?:' + w + ')(?![\\p{L}\\p{N}_])', f), r); };
  const TY = [['cijeli', 'int'], ['decimalni', 'double'], ['realni', 'float'], ['znakovi', 'string'], ['znak', 'char'], ['logički|logicki', 'bool']];
  // "a" uz znak je znak: s[0] == "a", z = "x", kod_znaka("A")
  {
    const one = n => { const q = /^"([^"\\]|\\.)"$/.exec(strs[n]); if (q) strs[n] = "'" + (q[1] === "'" ? "\\'" : q[1] === '\\"' ? '"' : q[1]) + "'"; };
    const nm = (w, a) => { const y = new Set(), n = new Set(); for (const x of s.matchAll(new RegExp('(?<![\\p{L}\\p{N}_])(' + w + ')\\s+(' + ID + '\\s*(?:\\[[^\\]\\n]*\\])?(?:\\s*=[^,;\\n()]*)?(?:,\\s*(?!(?:cijeli|decimalni|realni|znakovi|znak|logički)\\s)' + ID + '\\s*(?:\\[[^\\]\\n]*\\])?(?:\\s*=[^,;\\n()]*)?)*)', 'gu'))) for (const p of x[2].split(',')) { const q = new RegExp('^\\s*(' + ID + ')\\s*(\\[)?', 'u').exec(p); if (q) (!!q[2] === a ? y : n).add(q[1]); } return [...y].filter(x => !n.has(x)); };
    const S = nm('znakovi', false), Z = nm('znak', false), op = [...(S.length ? ['(?<![\\p{L}\\p{N}_.\\]])(?:' + S.join('|') + ')\\s*\\[(?:[^\\[\\]\\n]|\\[[^\\[\\]\\n]*\\])*\\]'] : []), ...(Z.length ? ['(?<![\\p{L}\\p{N}_.\\]])(?:' + Z.join('|') + ')(?![\\p{L}\\p{N}_\\[(])'] : [])].join('|');
    for (const x of s.matchAll(/(?<![\p{L}\p{N}_])kod_znaka\s*\(\s*\u0002(\d+)\u0002\s*\)/gu)) one(x[1]);
    if (op) { for (const x of s.matchAll(new RegExp('(?:' + op + ')\\s*(?:=|:=|←|[=!<>]=|<|>)\\s*\\u0002(\\d+)\\u0002(?!\\s*\\+)', 'gu'))) one(x[1]); for (const x of s.matchAll(new RegExp('(?<!\\+\\s*)\\u0002(\\d+)\\u0002\\s*(?:[=!<>]=|<|>)\\s*(?:' + op + ')', 'gu'))) one(x[1]); }
  }
  const struct = [...s.matchAll(new RegExp('^\\s*struktura\\s+(' + ID + ')', 'gmu'))].map(m => m[1]);
  W('vektor', 'vector'); W('struktura', 'struct'); W('novi', 'new'); W('obriši|obrisi', '\u0004'); W('istina', 'true'); W('laž|laz', 'false'); W('ILI|ili', '||'); W('I', '&&'); W('NE|ne', '!'); W('DIV|div', '/'); W('MOD|mod', '%'); for (const [a, b] of [['duljina', 'strlen'], ['korijen', 'sqrt'], ['pot', 'pow'], ['pod', 'floor'], ['strop', 'ceil'], ['promijeni', '__realloc']]) s = s.replace(new RegExp('(?<![\\p{L}\\p{N}_])' + a + '(?=\\s*\\()', 'gu'), b);
  s = s.replace(/(?<![\p{L}\p{N}_])kod_znaka(?=\s*\()/gu, '(int)');
  for (let z0 = null; z0 !== s; ) { z0 = s; s = s.replace(/strlen\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g, (m, x) => (/^[\p{L}\p{N}_.\[\]]+$/u.test(x.trim()) ? x.trim() : '(' + x + ')') + (/(?<![\p{L}\p{N}_])vector\s*</u.test(s) ? '.size()' : '.length()')); }
  if (self.ZTip) s = s.replace(new RegExp(self.ZTip.ADJ, 'gu'), (w, a, t) => (/pozitivni/.test(a) ? 'unsigned ' : '') + (t === 'znak' ? 'char' : (/mali/.test(a) ? 'short ' : /veliki/.test(a) ? 'long long ' : '') + 'int'));
  for (const [a, b] of TY) W(a, b);
  // vector: v.dodaj(x), v.makniZadnji(), v.umetni(i, x), v.izbaci(i), sortiraj(v), obrni(v) …
  if (/(?<![\p{L}\p{N}_])(?:vector\s*<|(?:sortiraj|obrni)\s*\()/u.test(s)) {
    const call = (re, f) => { for (let k = 0, m; k < 5000; k++) { re.lastIndex = 0; if (!(m = re.exec(s))) break; let d = 1, q = m.index + m[0].length; while (q < s.length && d && s[q] !== '\n') { if (s[q] === '(') d++; else if (s[q] === ')') d--; q++; } if (d) break; s = s.slice(0, m.index) + f(m, splitC(s.slice(m.index + m[0].length, q - 1))) + s.slice(q); } };
    const OB = '((?:\\(\\*' + ID + '\\)|\\(\\*' + ID + '\\((?:[^()\\n]|\\([^()\\n]*\\))*\\)\\)|' + ID + ')(?:\\[[^\\n]*?\\]|(?:\\.|->)' + ID + ')*)', B = (o, i) => o + '.begin() + ' + (/^[\p{L}\p{N}_.]+$/u.test(i) ? i : '(' + i + ')');
    for (const [a, f] of Object.entries({ dodaj: (o, x) => o + '.push_back(' + x.join(', ') + ')', makniZadnji: o => o + '.pop_back()', isprazni: o => o + '.clear()', promijeniDuljinu: (o, x) => o + '.resize(' + x.join(', ') + ')', umetni: (o, x) => o + '.insert(' + B(o, x[0]) + ', ' + x[1] + ')', izbaciOdDo: (o, x) => o + '.erase(' + B(o, x[0]) + ', ' + B(o, x[1]) + ')', izbaci: (o, x) => o + '.erase(' + B(o, x[0]) + ')', umetniSve: (o, x) => /^[^{]*\(/.test(x[1]) ? '{ auto zbt = ' + x[1] + '; ' + o + '.insert(' + B(o, x[0]) + ', zbt.begin(), zbt.end()); }' : /^(?:vector\s*<.*>\s*)?\{/.test(x[1]) ? o + '.insert(' + B(o, x[0]) + ', ' + x[1].slice(x[1].indexOf('{')) + ')' : o + '.insert(' + B(o, x[0]) + ', ' + x[1] + '.begin(), ' + x[1] + '.end())' })) call(new RegExp(OB + '\\.' + a + '\\s*\\(', 'u'), (m, x) => f(m[1], x));
    const isVec = n => new RegExp('vector\\s*<[^;\\n()=]*>\\s*&?\\s*(?:[^;\\n()]*,\\s*)?' + n + '(?![\\p{L}\\p{N}_])', 'u').test(s) || !new RegExp('(?:^|[;{}(,\\n])\\s*' + ID + '\\s+' + n + '\\s*\\[|(?:int|double|float|string|char|bool)\\s[^;\\n]*(?<![\\p{L}\\p{N}_])' + n + '\\s*\\[|\\*\\s*' + n + '(?![\\p{L}\\p{N}_])', 'u').test(s);
    const own = n => new RegExp('(?:funkcija|potprogram)[^\\n(]*(?<![\\p{L}\\p{N}_])' + n + '\\s*\\(', 'u').test(s);
    for (const [a, b] of [['sortiraj', 'sort'], ['obrni', 'reverse']]) if (!own(a)) call(new RegExp('(?<![\\p{L}\\p{N}_.])' + a + '\\s*\\(', 'u'), (m, x) => { const v = isVec((x[0].match(/^[\p{L}_][\p{L}\p{N}_]*/u) || [''])[0]) || /\[|\./.test(x[0]), n = x[1] && !/^strlen\(|\.(?:length|size)\(\)$/.test(x[1]) ? x[1] : null; return b + '(' + (v || !x[1] ? (v ? x[0] + '.begin(), ' + (n ? B(x[0], n) : x[0] + '.end()') : 'begin(' + x[0] + '), end(' + x[0] + ')') : x[0] + ', ' + x[0] + ' + ' + x[1]) + (x[2] ? ', ' + x[2] : '') + ')'; });
  }
  const T = '(?:(?:(?:unsigned |short |long long )*int)|unsigned char|double|float|string|char|bool|(?:vector|(?:unordered_)?(?:map|set))\\s*<[^;=()\\n]*>' + struct.map(x => '|' + x).join('') + ')(?![\\p{L}\\p{N}_])';
  const fnRet = new Map(), L = s.split('\n'), out = []; let inMain = false, seenMain = false, fn = null, stD = false;
  // tip funkcije bez zapisanog tipa: iz naredbe vrati (varijabla, novi) unutar funkcije
  const src0 = s, bodyOf = i => { let d = 0, a = -1; for (let k = i; k < s.length; k++) { if (s[k] === '{') { if (a < 0) a = k; d++; } else if (s[k] === '}' && --d === 0) return s.slice(a, k); } return ''; };
  for (const m of s.matchAll(new RegExp('^\\s*(?:funkcija|potprogram)\\s+(' + T + '\\s*\\**\\s*)?(' + ID + ')\\s*\\(([^\\n]*)\\)', 'gmu'))) {
    let t = m[1] && m[1].trim();
    if (!t) {
      const b = bodyOf(m.index), rs = [...b.matchAll(/(?<![\p{L}\p{N}_])vrati[ \t]+([^;\n]+)/gu)].map(x => x[1].trim()); t = 'void';
      const tyV = e => { let q; if ((q = new RegExp('^new\\s+(' + T + ')(\\**)').exec(e))) return q[1] + ' *' + q[2]; if ((q = new RegExp('^(' + ID + ')$', 'u').exec(e))) { const d = new RegExp('(' + T + ')\\s+(?:[^;\\n(){}]*,\\s*)?(\\**)\\s*' + q[1] + '(?![\\p{L}\\p{N}_])', 'u').exec(m[3] + ';' + b); if (d) return d[1] + (d[2] ? ' ' + d[2] : ''); } if ((q = new RegExp('^(' + ID + ')\\s*\\(', 'u').exec(e)) && fnRet.has(q[1])) return fnRet.get(q[1]); if (/^\d+$/.test(e)) return 'int'; if (/^(true|false)$|[<>!=]=|&&|\|\|/.test(e)) return 'bool'; if (/^\u0002/.test(e)) return 'string'; return null; };
      if (rs.length) t = rs.map(tyV).find(Boolean) || (/double|float/.test(m[3] + b) ? 'double' : 'int');
    }
    fnRet.set(m[2], t);
  }
  const eqs = c => c.replace(/(?<![=!<>+\-*\/%])=(?!=)/g, '==');
  const CIN = '(?:činiti|ciniti|čini|cini)', known = new Set(); let dp = 0;
  const dcAny = n => new RegExp('(?:' + T + '\\s*[&*]*\\s*(?:[^;\\n(){}]*,\\s*[&*]*\\s*)?|(?:za|svaki|ulaz|struct|[\\p{L}_][\\p{L}\\p{N}_]*(?:\\s*<[^;\\n()=]*>)?)[ \\t]+[&*]*)(?<![\\p{L}\\p{N}_])' + n + '(?![\\p{L}\\p{N}_])', 'u').test(src0.replace(/(?<![\p{L}\p{N}_])(?:ispis|izlaz|vrati|je|do|ako|dok|korakom|new)(?=\s)/gu, '(').replace(/(svaki\s+&?\s*[\p{L}\p{N}_]+\s+)u(?=\s)/gu, '$1(').replace(/=\s*\{(?:[^{}\n]|\{[^{}\n]*\})*\}/g, '= 0').replace(/(?<==[^;,\n(]*)\([^()\n]*\)/g, ''));
  for (let ln of L) {
    const cm = ln.match(/\s*\u0003\d+\u0003\s*$/), tail = cm ? cm[0] : ''; if (cm) ln = ln.slice(0, -cm[0].length);
    const ind = ln.match(/^\s*/)[0]; let t = ln.trim(), pre = '', m, r = null, br = '';
    if ((m = t.match(/^\}\s*/)) && t.length > m[0].length) { pre = '} '; t = t.slice(m[0].length); }
    if (t.length > 1 && t.endsWith('{')) { br = ' {'; t = t.slice(0, -1).trim(); }
    const b = t.replace(/;\s*$/, '').trim(), re = (x, f = 'iu') => b.match(new RegExp(x, f));
    if (/^(početak|pocetak)$/iu.test(b)) { r = 'int main() {'; inMain = true; }
    else if (/^kraj$/iu.test(b)) r = 'return 0; }';
    else if ((m = re('^(?:funkcija|potprogram)\\s+(?:' + T + '\\s*\\**\\s*)?(' + ID + ')\\s*\\((.*)\\)$'))) { r = fnRet.get(m[1]) + ' ' + m[1] + '(' + m[2] + ')'; }
    else if ((m = re('^vrati(?:\\s+(.*))?$'))) r = 'return' + (inMain ? ' 0' : m[1] ? ' ' + m[1] : '') + ';';
    else if ((m = re('^\\u0004\\s*(.+)$'))) r = '__free(' + m[1] + ');';
    else if ((m = re('^izlaz(?:\\s+(.*))?$'))) r = 'cout << ' + (m[1] ? splitC(m[1]).map(x => '(' + x + ')').reduce((a, x, k, A) => { const lit = y => { const q = y.match(/^\((?:\u0002(\d+)\u0002)\)$/); return q ? strs[q[1]].slice(1, -1) : null; }; const p = k ? lit(A[k - 1]) : null, c = lit(x); return a + (k ? (p !== null && /\s$/.test(p) || c !== null && /^\s/.test(c) ? ' << ' : ' << " " << ') : '') + x; }, '') + ' << ' : '') + 'endl;';
    else if ((m = re('^ispis(?:\\s+(.*))?$'))) r = 'cout << ' + splitC(m[1] || '').map(x => '(' + x + ')').join(' << ') + ';';
    else if ((m = re('^ulaz\\s+(.*)$'))) r = 'cin >> ' + splitC(m[1]).join(' >> ') + ';';
    else if ((m = re('^za\\s+(' + ID + ')\\s*(?:=|:=)\\s*(.+?)\\s+do\\s+(.+?)(?:\\s+korakom\\s+(.+?))?\\s+' + CIN + '$'))) { const neg = m[4] && /^-/.test(m[4]); const zc = /^\u0002(\d+)\u0002$/.exec(m[2].trim()); r = 'for (' + (zc && strs[zc[1]][0] === "'" ? 'char ' : 'int ') + m[1] + ' = ' + m[2] + '; ' + m[1] + (neg ? ' >= ' : ' <= ') + m[3] + '; ' + (m[4] ? m[1] + (neg ? ' -= ' + m[4].slice(1) : ' += ' + m[4]) : m[1] + '++') + ')'; }
    else if ((m = re('^za\\s+svaki\\s+(&?\\s*' + ID + ')\\s+u\\s+(.+?)\\s+' + CIN + '$'))) r = 'for (auto ' + m[1] + ' : ' + m[2] + ')';
    else if ((m = re('^dok\\s+(?:je\\s+)?(.+?)\\s+' + CIN + '$'))) r = 'while (' + eqs(m[1]) + ')';
    else if (re('^' + CIN + '$')) r = 'do';
    else if ((m = re('^dok\\s+(?:je\\s+)?(.+)$'))) r = 'while (' + eqs(m[1]) + ');';
    else if ((m = re('^(?:inače|inace)\\s+ako\\s+(?:je\\s+)?(.+?)\\s+onda$'))) r = 'else if (' + eqs(m[1]) + ')';
    else if ((m = re('^ako\\s+(?:je\\s+)?(.+?)\\s+onda$'))) r = 'if (' + eqs(m[1]) + ')';
    else if (re('^(?:inače|inace)$')) r = 'else';
    else if ((m = re('^struct\\s+(' + ID + ')$'))) { r = 'struct ' + m[1]; stD = true; }
    else if (stD && b === '}') { r = '};'; stD = false; }
    // varijabla bez deklaracije: prvo pridruživanje u tijelu funkcije ili glavnog programa određuje tip
    else if ((m = re('^(' + ID + ')\\s*=(?!=)\\s*(.+)$')) && dp === 1 && !known.has(m[1]) && !dcAny(m[1])) { known.add(m[1]); const q = /^\u0002(\d+)\u0002$/.exec(m[2]); r = (q && strs[q[1]][0] === '"' ? 'string ' : 'auto ') + b + ';'; }
    else r = t && t !== '{' && t !== '}' ? b + ';' : t;
    for (const c of pre + r + br) { if (c === '{') dp++; else if (c === '}' && !--dp) known.clear(); }
    out.push(ind + pre + r + br + tail);
  }
  let c = out.join('\n').replace(/(?<![\w])(?<!new\s+)(int|double|char|float|bool)\s*\(/g, '($1)(');
  // decimalni(x), cijeli(x): pretvorba; svejedno je oblik u C++-u isti
  c = c.replace(/\u0003(\d+)\u0003/g, (m, i) => comm[i]).replace(/\u0002(\d+)\u0002/g, (m, i) => strs[i]);
  // promijeni(p, n) → (T *)realloc(p, n * sizeof(T)); tip iz deklaracije
  c = c.replace(/__realloc\(\s*([^,]+),\s*(.+)\)(?=\s*;)/g, (m, x, n) => {
    const v = (x.replace(/\[[^\]]*\]/g, '').match(new RegExp(ID + '(?=[)\\s]*$)', 'u')) || [''])[0], lv = (x.match(/^[(\s]*(\**)/)[1] || '').length + (x.match(/\[/g) || []).length;
    const d = new RegExp('(?:^|[^\\p{L}\\p{N}_])(' + T + ')\\s*(\\*+)\\s*(?:[^;\\n()]*,\\s*\\*+\\s*)?' + v + '(?![\\p{L}\\p{N}_])', 'u').exec(c); if (!v || !d || d[2].length <= lv) return bad('promijeni: ' + x + ' nije deklariran kao pokazivač');
    const st = '*'.repeat(d[2].length - lv - 1); return '(' + d[1] + ' *' + st + ')realloc(' + x + ', ' + (/^[\p{L}\p{N}_]+$/u.test(n.trim()) ? n.trim() : '(' + n + ')') + ' * sizeof(' + d[1] + (st ? ' ' + st : '') + '))';
  });
  // cijeli("12"), decimalni(s): broj iz teksta; znakovi(x): tekst iz broja ili znaka
  if (/\((?:int|double|float)\)\(|(?<![\p{L}\p{N}_])string\(/u.test(c)) {
    const TN = '(int|double|float|char|bool|string|vector\\s*<[^;=()\\n]*>|auto)';
    // zadnja deklaracija imena ispred zadanog mjesta
    const tyAt = (n, at) => { let r = null; const fs = Math.max(0, ...[...c.slice(0, at).matchAll(/(?:^|\n)(?=[^\s{}#/])/g)].map(x => x.index)); for (const x of c.slice(0, at).matchAll(new RegExp('(?<![\\p{L}\\p{N}_<])' + TN + '\\s*&?\\s*(?:(?!' + TN + '\\b)[^;\\n()]*,\\s*)?(?<![\\p{L}\\p{N}_])' + n + '(?![\\p{L}\\p{N}_])(\\s*\\[)?(\\s*:\\s*' + ID + ')?', 'gu'))) if (x.index >= fs || !x.index || c[x.index - 1] === '\n') r = { t: x[1].replace(/\s+/g, ''), arr: !!x[3], of: x[4] && x[4].replace(/[\s:]/g, ''), at: x.index }; if (r && r.t === 'auto') { const q = r.of && tyAt(r.of, r.at); return q ? { t: q.t === 'string' && !q.arr ? 'char' : q.arr ? q.t : q.t.slice(7, -1) } : null; } return r; };
    const tyE = (a, at) => {
      a = a.trim(); let m; if (/^\((.*)\)$/.test(a) && !/\).*\(/.test(a)) return tyE(a.slice(1, -1), at); if (/^"/.test(a)) return 'string'; if (/^'/.test(a)) return 'char';
      if ((m = new RegExp('^(' + ID + ')((?:\\[[^\\[\\]]*\\])*)$', 'u').exec(a))) { const q = tyAt(m[1], at); if (!q) return ''; let t = q.t, k = (m[2].match(/\[/g) || []).length; if (q.arr && k) k--; while (k--) t = t === 'string' ? 'char' : /^vector</.test(t) ? t.slice(7, -1) : t; return t; }
      if ((m = new RegExp('^(' + ID + ')\\([^()]*(?:\\([^()]*\\)[^()]*)*\\)$', 'u').exec(a))) return fnRet.get(m[1]) || (/^string$/.test(m[1]) ? 'string' : '');
      if ((m = new RegExp('^[\\p{L}\\p{N}_.\\[\\]>()*-]*(?:->|\\.)(' + ID + ')$', 'u').exec(a))) { const T = new Set([...c.matchAll(new RegExp('\\n[ \\t]+([\\p{L}_][\\p{L}\\p{N}_<>]*)[ \\t]+' + m[1] + '[ \\t]*;', 'gu'))].map(x => x[1]).filter(t => t !== 'return')); if (T.size === 1) return [...T][0]; } return '';
    };
    c = c.replace(/\((int|double|float)\)\(((?:[^()"\n]|"(?:[^"\\\n]|\\.)*"|\([^()\n]*\))*)\)/g, (m, t, a, at) => (tyE(a, at) === 'string' ? (t === 'int' ? 'stoi(' : 'stod(') + a + ')' : m));
    c = c.replace(/(?<![\p{L}\p{N}_]|new )string\(((?:[^()"\n]|"(?:[^"\\\n]|\\.)*"|\((?:[^()\n]|\([^()\n]*\))*\))*)\)/gu, (m, a, at) => { const t = tyE(a, at); return /^\s*\d+\s*,/.test(a) || splitC(a).length > 1 ? m : t === 'string' ? '(' + a + ')' : t === 'char' ? 'string(1, ' + a + ')' : 'to_string(' + a + ')'; });
  }
  c = c.replace(/(?:(?<![\p{L}\p{N}_])\(("(?:[^"\\\n]|\\.)*")\)|("(?:[^"\\\n]|\\.)*"))\s*\.\s*(?=(?:length|size)\(\))/gu, (m, a, b) => 'string(' + (a || b) + ').');
  c = c.replace(/(\bfor \(auto &?\s*[\p{L}\p{N}_]+ : )\(?("(?:[^"\\\n]|\\.)*")\)?(?=\))/gu, '$1string($2)');
  c = c.replace(/(?<!string\()"(?:[^"\\\n]|\\.)*"(?=\s*(?:<=?|>=?|==|!=)\s*")/g, (m, at) => (/<<\s*$/.test(c.slice(0, at)) ? m : 'string(' + m + ')'));
  // s = redak() → getline(cin >> ws, s)
  if (/(?<![\p{L}\p{N}_.])redak\s*\(\s*\)/u.test(c) && !fnRet.has('redak')) c = c.replace(/(?<![\p{L}\p{N}_.>])(string\s+)?([\p{L}_](?:[\p{L}\p{N}_.\[\]]|->)*)\s*=\s*redak\s*\(\s*\)/gu, (m, t, n) => (t ? 'string ' + n + '; ' : '') + 'getline(cin >> ws, ' + n + ')');
  // dok je ima_ulaza() činiti { ulaz x; … } → while (cin >> x) { … }
  c = c.replace(/while \(\s*ima_ulaza\s*\(\s*\)\s*\)(\s*\{?\s*)(cin >> [^;\n]+|getline\(cin >> ws, [^;\n]+\));/g, 'while ($2)$1');
  if (/\bima_ulaza\s*\(/.test(c)) bad('ima_ulaza() uz vektor i dinamičku memoriju mora biti uvjet petlje dok, a ulaz prva naredba u petlji', 1);
  return c.replace(/__free\((.+)\);/g, 'free($1);');
}
const splitC = s => { const r = []; let d = 0, a = 0; for (let k = 0; k < s.length; k++) { const c = s[k]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) { r.push(s.slice(a, k).trim()); a = k + 1; } } if (s.slice(a).trim()) r.push(s.slice(a).trim()); return r; };

/* ---------- priprema C++-a za izvođenje na ploči: for (… : …) i predlošci → običan C++ (retci ostaju isti) ---------- */
function forRun(src) {
  src = src.replace(/\r/g, ' ');
  const P = parse(src, 'cpp', true), all = P.tpl.flatMap(t => [...t.inst.values()]); let K = 1;
  all.forEach(I => { I.out = I.n ? I.t.name + '__zb' + ++K : I.t.name; });
  const DIM = N => { const q = strip(N); return q.t === 'num' ? q.s : null; };
  const tx = t => (t.val !== undefined ? String(t.val) : (t.k === 'vec' ? 'vector<' + tx(t.el) + '>' : t.k === 'struct' ? (P.structs.get(t.s).I ? P.structs.get(t.s).I.out : P.structs.get(t.s).pr ? (P.structs.get(t.s).fields.length === 2 ? 'pair<' : 'tuple<') + P.structs.get(t.s).fields.map(f => tx(f.type)).join(', ') + '>' : P.structs.get(t.s).name) : t.k === 'int' && t.lg ? 'long long' : t.fl ? 'float' : t.k) + (t.p ? ' ' + '*'.repeat(t.p) : ''));
  const V = v => (typeof v === 'string' ? v : Array.isArray(v) ? v.map(V).join('') : v.out ? v.out : v.dim ? DIM(v.dim) || '(sizeof(' + v.src + ') / sizeof(' + v.src + '[0]))' : v.cast ? '(' + tx(v.cast) + ')' : tx(v));
  const apply = (E, a, b) => { let r = src.slice(a, b); E.map((e, k) => ({ ...e, k })).filter(e => e.a >= a && e.b <= b).sort((x, y) => y.a - x.a || y.b - x.b || y.k - x.k).forEach(e => { r = r.slice(0, e.a - a) + V(e.v) + r.slice(e.b - a); }); return r; };
  const blank = x => x.replace(/[^\n]/g, ' '), one = x => x.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ').trim();
  // struktura korištena kao tip predloška mora biti ispred njega
  const late = I => Math.max(0, ...I.args.map(t => { if (t.k !== 'struct') return 0; const S = P.structs.get(t.s); return S.I ? late(S.I) : S.end || 0; }));
  const E = P.edits.slice(), tail = [], ins = [], lineOf = p => src.slice(0, p).split('\n').length;
  for (const t of P.tpl) {
    const L = [...t.inst.values()], put = I => apply(I.E, t.a, t.b); let here = blank(src.slice(t.a, t.b));
    for (const I of L) {
      const x = put(I), at = late(I), far = at > t.head;
      if (t.st) { if (!I.n && !far) here = x; else ins.push({ p: far ? at : t.b, o: 0, v: ' ' + one(x) }); }
      else { const pr = one(x.slice(0, x.indexOf('{'))) + ';'; if (!I.n && !far) here = x; else { tail.push([x, lineOf(t.a)]); ins.push({ p: far ? at : t.head, o: 1, v: ' ' + pr + ' ' }); } }
    }
    E.push({ a: t.head, b: t.a, v: blank(src.slice(t.head, t.a)) }, { a: t.a, b: t.b, v: here });
  }
  ins.sort((x, y) => x.o - y.o).forEach(z => E.push({ a: z.p, b: z.p, v: z.v }));
  let code = apply(E, 0, src.length); const map = {}; let at = code.split('\n').length + 1;
  for (const [x, l] of tail) { const n = x.split('\n').length; for (let k = 0; k < n; k++) map[at + k] = l + k; at += n; code += '\n' + x; }
  return { code, map: tail.length ? map : null };
}

const ORG = new Map(), OBJL = /^(py|js|java|cs)$/, CKW = /^(int|double|float|char|bool|string|new|delete|class|struct|if|else|while|for|return|this|void|long|short|switch|case|default|cout|cin|endl|main|break|continue|const|auto|using|namespace|operator|public|private)$/;
const mask = s => s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, m => ' '.repeat(m.length));
/* C: qsort nad poljem uz dinamičku memoriju → sort(a, a + n, usporedba) s usporedbom bool f(T a, T b); broj redaka ostaje isti */
const liftQ = code => {
  const m = mask(code); if (!/\bqsort\s*\(/.test(m)) return code; const END = (i, s = m) => { let d = 0; for (let j = i; j < s.length; j++) { if ('([{'.includes(s[j])) d++; else if (')]}'.includes(s[j]) && !--d) return j; } return -1; }, CUT = (a, z) => { const A = []; let d = 0, p = a; for (let j = a; j <= z; j++) { if (j === z || m[j] === ',' && !d) { A.push(code.slice(p, j).trim()); p = j + 1; } else if ('([{'.includes(m[j])) d++; else if (')]}'.includes(m[j])) d--; } return A; };
  const E = [], F = new Map(), nl = (a, b) => '\n'.repeat(Math.max(0, code.slice(a, b).split('\n').length - 1));
  for (const x of m.matchAll(/\bqsort\s*\(/g)) { const o = x.index + x[0].length - 1, z = END(o), A = z > 0 ? CUT(o + 1, z) : [], f = A[3] && A[3].replace(/^&\s*/, ''); if (A.length !== 4 || !/^\w+$/.test(f)) return code; if (!F.has(f)) F.set(f, []); const nm = (/^&?\s*([A-Za-z_]\w*)/.exec(A[0]) || [])[1], off = /^&\s*([\w.>\-]+)\s*\[([^\]]*)\]$/.exec(A[0]), a = off ? off[1] + ' + ' + (/^\w+$/.test(off[2]) ? off[2] : '(' + off[2] + ')') : A[0], dc = nm && [...m.slice(0, x.index).matchAll(new RegExp('\\bchar\\s+(?:[^;()]*,\\s*)?' + nm + '\\s*\\[[^\\]]*\\]\\s*\\[', 'g'))].length, n = /^[\w.\[\]]+$/.test(A[1]) ? A[1] : '(' + A[1] + ')'; F.get(f).push({ a: x.index, z: z + 1, t: 'sort(' + a + ', ' + a + ' + ' + n + ', ' + f + ')', row: dc ? nm : '' }); }
  for (const [f, C] of F) {
    const h = new RegExp('(?:^|(?<=[\\n;}]))([ \\t]*(?:static\\s+)?)int\\s+' + f + '\\s*\\(\\s*(?:const\\s+)?void\\s*(?:const\\s*)?\\*\\s*(?:const\\s+)?(\\w+)\\s*,\\s*(?:const\\s+)?void\\s*(?:const\\s*)?\\*\\s*(?:const\\s+)?(\\w+)\\s*\\)\\s*(\\{|;)', 'g'), H = [...m.matchAll(h)], D = H.find(x => x[4] === '{'); if (!D) return code; const other = [...m.matchAll(new RegExp('\\b' + f + '\\b', 'g'))].length - H.length - C.length; if (other) return code;
    const o = D.index + D[0].length - 1, z = END(o), p = D[2], q = D[3]; let b = code.slice(o, z + 1), T = null; const typ = t => { t = t.replace(/\bconst\b/g, '').replace(/\bstruct\s+/g, '').replace(/\s+/g, ' ').trim(); if (T && T !== t) T = '?'; else T = t; };
    // *(int *)a → a; ((Osoba *)a)->ime → a.ime; (char *)a uz redak znakova → a
    const PQ = '(' + p + '|' + q + ')', TY = '((?:const\\s+)?(?:struct\\s+)?[A-Za-z_][\\w ]*?(?:\\s*\\*)*?)\\s*(?:const\\s*)?\\*\\s*(?:const\\s*)?', AL = new Map(); let bad = false;
    // više varijabli u jednoj deklaraciji: svaka u svoju naredbu
    for (let g = 0; g < 20; g++) { const b0 = b; b = b.replace(/((?:^|[;{}])\s*)((?:const\s+)?(?:struct\s+)?[A-Za-z_]\w*(?:\s+[A-Za-z_]\w*)*?)(\s*\*\s*|\s+)(\w+\s*=\s*(?:[^;,()]|\((?:[^()]|\([^()]*\))*\))+),\s*(\*?\s*\w+\s*=[^;]*;)/, (w, s, t, st, e, r) => (/^(?:return|else)$/.test(t) ? w : s + t + st + e + '; ' + t + ' ' + r)); if (b === b0) break; }
    // pomoćne varijable: const Osoba *x = a;  const Osoba *x = (Osoba *)a;  int x = *(int *)a;
    b = b.replace(new RegExp('((?<=^|[;{}]))(\\s*)(?:const\\s+)?((?:struct\\s+)?[A-Za-z_]\\w*(?:\\s+[A-Za-z_]\\w*)*)\\s*((?:\\*\\s*(?:const\\s+)?)*)(\\w+)\\s*=\\s*(\\*?)\\s*(?:\\(' + TY.replace(/^\(/, '(?:') + '\\)\\s*)?' + PQ + '\\s*;', 'g'), (w, s, i, t, st, n, d, v) => { if (/^(?:return|else)$/.test(t)) return w; const k = (st.match(/\*/g) || []).length; if (d) { typ(t + (k ? ' ' + '*'.repeat(k) : '')); AL.set(n, [v, 0]); } else if (k) { if (k === 1 && /^char$/.test(t.trim()) && C.every(c => c.row)) { T = 'string'; AL.set(n, [v, 0]); } else { typ(t + (k > 1 ? ' ' + '*'.repeat(k - 1) : '')); AL.set(n, [v, 1]); } } else bad = true; return s + i; });
    b = b.replace(new RegExp('\\*\\s*\\(' + TY + '\\)\\s*' + PQ + '\\b', 'g'), (w, t, v) => { typ(t); return v; });
    b = b.replace(new RegExp('\\(\\s*\\(' + TY + '\\)\\s*' + PQ + '\\s*\\)\\s*->\\s*', 'g'), (w, t, v) => { typ(t); return v + '.'; });
    b = b.replace(new RegExp('\\(\\s*\\*\\s*\\(' + TY + '\\)\\s*' + PQ + '\\s*\\)\\s*\\.\\s*', 'g'), (w, t, v) => { typ(t); return v + '.'; });
    b = b.replace(new RegExp('\\((?:const\\s+)?char\\s*\\*\\s*\\)\\s*' + PQ + '\\b', 'g'), (w, v) => { if (!C.every(c => c.row)) bad = true; T = T && T !== 'string' ? '?' : 'string'; return v; });
    if (C.every(c => c.row) && !T && /\bstrcmp\s*\(/.test(b)) T = 'string';
    for (const [n, [v, ptr]] of AL) { if (ptr) b = b.replace(new RegExp('\\(\\s*\\*\\s*' + n + '\\s*\\)\\s*\\.', 'g'), v + '.').replace(new RegExp('\\b' + n + '\\s*->\\s*', 'g'), v + '.').replace(new RegExp('\\*\\s*' + n + '\\b', 'g'), v); b = b.replace(new RegExp('(?<![\\w.>])' + n + '\\b', 'g'), v); }
    if (bad || !T || T === '?' || /\bvoid\b|->/.test(b) || new RegExp('\\*\\s*' + PQ + '\\b').test(b) && !/[\w)\]]\s*\*\s*\w/.test(b)) return code; if (/^char \*+$/.test(T)) T = T === 'char *' ? 'string' : T;
    const one = s => { s = s.trim(); let k; const S = '((?:[^()\\-<>?&|]|\\((?:[^()]|\\([^()]*\\))*\\))+)'; while (/^\(/.test(s) && END(0, s) === s.length - 1) s = s.slice(1, -1).trim(); if (/^-\s*\d+$/.test(s)) return 'true'; if (/^\d+$/.test(s)) return 'false';
      if ((k = /^([\s\S]*?)\?([^?:]*):([\s\S]*)$/.exec(s)) && /^\s*-?\s*\d+\s*$/.test(k[2])) { const A = one(k[2]), B = one(k[3]), c = k[1].trim().replace(/^\(([^()]*)\)$/, '$1'); return A === 'true' ? (B === 'false' ? c : c + ' || ' + B) : B === 'true' ? '!(' + c + ')' : B === 'false' ? 'false' : '!(' + c + ') && (' + B + ')'; }
      if ((k = /^\(([^()]*)>([^()]*)\)\s*-\s*\(([^()]*)<([^()]*)\)$/.exec(s)) && k[1].trim() === k[3].trim() && k[2].trim() === k[4].trim()) return k[1].trim() + ' < ' + k[2].trim(); if ((k = /^(-?)\s*strcmp\s*\(([^,()]*),([^,()]*)\)$/.exec(s))) return T === 'string' ? k[2].trim() + (k[1] ? ' > ' : ' < ') + k[3].trim() : 'strcmp(' + k[2].trim() + ', ' + k[3].trim() + ')' + (k[1] ? ' > 0' : ' < 0'); if ((k = new RegExp('^' + S + '-' + S + '$').exec(s))) return k[1].trim() + ' < ' + k[2].trim(); return '(' + s + ') < 0'; };
    b = b.replace(/\breturn\b\s*([^;]*);/g, (w, e) => 'return ' + one(e) + ';'); if (T === 'string') b = b.replace(/\bstrcmp\s*\(([^,()]*),([^,()]*)\)/g, '$1.compare($2)').replace(/\.compare\(\s+/g, '.compare(');
    // poredak < ili > : ugrađena usporedba
    { const k = new RegExp('^\\{\\s*return (?:' + p + ' (<|>) ' + q + '|' + q + ' (<|>) ' + p + ');\\s*\\}$').exec(b); if (k && /^(?:string|int|double|float|char|long|long long)$/.test(T)) { const up = k[1] === '<' || k[2] === '>'; for (const x of H) { const e = x[4] === ';' ? x.index + x[0].length : z + 1, g = /^[ \t]*\n(?:[ \t]*\n)?/.exec(code.slice(e)); E.push([x.index, e, nl(x.index, e)]); void g; } for (const c of C) { E.push([c.a, c.z, c.t.replace(new RegExp(', ' + f + '\\)$'), up ? ')' : ', greater<' + T + '>())')]); if (c.row && !E.some(y => y[2] === c.row)) for (const y of m.matchAll(new RegExp('\\bchar(\\s+)' + c.row + '\\s*(\\[[^\\]]*\\])\\s*\\[[^\\]]*\\](?=\\s*[;=])', 'g'))) if (!E.some(q => q[0] === y.index)) E.push([y.index, y.index + y[0].length, 'string' + y[1] + c.row + y[2]]); } continue; } }
    for (const x of H) E.push([x.index, x.index + x[0].length, x[1] + 'bool ' + f + '(' + T + ' ' + p + ', ' + T + ' ' + q + ')' + (x[4] === ';' ? ';' : nl(x.index + x[0].indexOf(')'), x.index + x[0].length - 1) || ' ')]); if (E[E.length - 1]) { const e = E.find(y => y[0] === D.index); const w = b.split('\n').length, t = code.slice(o, z + 1).split('\n').length; e[1] = z + 1; e[2] += b + '\n'.repeat(Math.max(0, t - w)); }
    for (const c of C) E.push([c.a, c.z, c.t]);
  }
  for (const [a, z, t] of E.sort((x, y) => y[0] - x[0])) code = code.slice(0, a) + t + code.slice(z); return code;
};
/* C: struktura _vector_int s pomoćnim funkcijama (vector_dodaj_int, …) vraća se u vector<int> prije prevođenja; null: nema je ili je kod ručno mijenjan pa se ne prepoznaje */
const liftC = code => {
  const TY = /\btypedef\s+struct(?:\s+\w+)?\s*\{\s*([^{};]*?);\s*int\s+n\s*(?:,|;\s*int)\s*kap\s*;\s*\}\s*_vector_(\w+)\s*;[ \t]*\n*/g, m0 = mask(code), EL = new Map();
  for (const x of m0.matchAll(TY)) { const q = /^char\s*\(\s*\*\s*a\s*\)\s*\[\s*\d+\s*\]$/.test(x[1]) ? 'string' : (/^([\s\S]*?)\*\s*a$/.exec(x[1]) || [])[1]; if (!q || new RegExp('\\bvector_(?:unisti|preseli)_' + x[2] + '\\s*\\(').test(m0)) return null; EL.set(x[2], q.trim()); }
  if (!EL.size) return null; const no = () => { throw new Error('vector'); }, KS = [...EL.keys()].sort((a, b) => b.length - a.length).join('|');
  const tag = t => t.replace(/\bstruct\s+(\w+)/g, (w, n) => (new RegExp('\\}\\s*' + n + '\\s*;').test(m0) ? n : new RegExp('\\}\\s*' + n.replace(/^_/, '') + '\\s*;').test(m0) ? n.replace(/^_/, '') : w)), kOf = t => { const x = /^(?:const\s+)?_vector_(\w+)$/.exec(t.trim()); return x && EL.has(x[1]) ? x[1] : null; }, vt = k => { const q = kOf(EL.get(k)); return 'vector<' + (q ? vt(q) : tag(EL.get(k)).replace(/\s+/g, ' ')) + '>'; };
  const end = (m, i) => { let d = 0; for (let j = i; j < m.length; j++) { if ('([{'.includes(m[j])) d++; else if (')]}'.includes(m[j]) && !--d) return j; } return no(); }, beg = (m, i) => { let d = 0; for (let j = i; j >= 0; j--) { if (')]}'.includes(m[j])) d++; else if ('([{'.includes(m[j]) && !--d) return j; } return no(); };
  const split = (s, m = mask(s)) => { const A = []; let d = 0, q = 0; for (let j = 0; j <= m.length; j++) { if (j === m.length || m[j] === ',' && !d) { A.push(s.slice(q, j).trim()); q = j + 1; } else if ('([{'.includes(m[j])) d++; else if (')]}'.includes(m[j])) d--; } return A.length === 1 && !A[0] ? [] : A; };
  const cut = (s, E) => { let o = '', p = 0, t0 = null; for (const [a, b, t] of E.sort((x, y) => x[0] - y[0] || x[1] - y[1])) { if (a < p) { if (b <= p && t0 === '') continue; no(); } t0 = t; o += s.slice(p, a) + t; p = b; } return o + s.slice(p); };
  const FH = /^([A-Za-z_][\w \t]*?[\s*]+)(\w+)[ \t]*\(([^;{}]*)\)[ \t]*(\n?\{|;)/gm, FNK = new RegExp('^vector_(?:dodaj|umetni|umetni_sve|izbaci|izbaci_raspon|novi|od|kopija|velicina|oslobodi)_(?:' + KS + ')$');
  // pomoćne funkcije i strukture se miču
  { const E = []; for (const x of m0.matchAll(TY)) E.push([x.index, x.index + x[0].length, '']);
    for (const x of m0.matchAll(FH)) { const pr = x[4] === ';', o = x.index + x[0].length - 1, z = pr ? o + 1 : end(m0, o) + 1, b = m0.slice(o, z), kp = /^kopija_(\w+)$/.exec(x[2]); if (!(FNK.test(x[2]) || kp && x[1].trim() === kp[1] && (pr || new RegExp('^\\{(?:\\s*(?:zbq\\d+_)?x\\.\\w+ = (?:vector_)?kopija_\\w+\\((?:zbq\\d+_)?x\\.\\w+\\);)+\\s*return (?:zbq\\d+_)?x;\\s*\\}$').test(b)))) continue; let e = z; while (code[e] === '\n') e++; E.push([x.index, e, '']); }
    code = cut(code, E); }
  code = code.replace(/^[ \t]*([\w.>\[\]\-]+)(\.|->)a = NULL;\s*\1\2n = 0;\s*\1\2kap = 0;[ \t]*\n/gm, '');
  // _string_cijeli(x) → to_string(x), _string_zbroj(a, b) → string(a) + b
  { const H = []; code = code.replace(/^char \*(_string_(?:cijeli|zbroj)\d*)\([^()]*\)\s*\{\n\s*static char s\[4\]\[\d+\];\n[^{}]*\}[ \t]*\n*/gm, (w, n) => { H.push(n); return ''; });
    if (H.length) for (const R = new RegExp('\\b(?:' + H.join('|') + ')\\(', 'g'); ;) { const m = mask(code), x = [...m.matchAll(R)].pop(); if (!x) break; const o = x.index + x[0].length - 1, z = end(m, o), A = split(code.slice(o + 1, z), m.slice(o + 1, z)); code = code.slice(0, x.index) + (A.length === 1 ? 'to_string(' + A[0] + ')' : (/^(?:to_string|string)\(/.test(A[0]) ? A[0] : 'string(' + A[0] + ')') + ' + ' + A[1]) + code.slice(z + 1); } }
  // tipovi varijabli, parametara i članova
  let m = mask(code); const FN = [], FLD = new Map(), GLB = new Map(), RET = new Map(), RETP = new Map(), REFP = new Map(), SV = new Set(); for (const x of m.matchAll(FH)) { const o = x.index + x[0].length - 1; FN.push({ n: x[2], a: x.index, p: x.index + x[0].indexOf('('), z: x[4] === ';' ? o : end(m, o), V: new Map() }); const k = kOf(x[1]), kp = k ? null : /\*\s*$/.test(x[1]) ? kOf(x[1].replace(/\*\s*$/, '')) : null; if (k) RET.set(x[2], k); if (kp) RETP.set(x[2], kp); }
  const fnAt = i => FN.find(f => i >= f.a && i <= f.z), inPar = (f, i) => f && i > f.p && i < end(m, f.p), stAt = i => { let d = 0; for (let j = i; j >= 0; j--) { if (m[j] === '}') d++; else if (m[j] === '{' && --d < 0) return /\bstruct\b[^;{}()]*$/.test(m.slice(0, j)); } return false; };
  const DC = new RegExp('(\\bconst\\s+)?\\b_vector_(' + KS + ')\\b(\\s*)', 'g'), E = [];
  for (const x of m.matchAll(DC)) {
    const i = x.index, e = i + x[0].length, f = fnAt(i), P = inPar(f, i), k = x[2], pre = m.slice(0, i).trimEnd().slice(-1); if (pre === '(' && /^\s*(?:\[\d*\]\s*\)\s*\{|\*\s*\)\s*\w)/.test(m.slice(e))) { E.push([i, e, (x[1] ? 'const ' : '') + vt(k) + x[3]]); continue; } if (/^\s*\)/.test(m.slice(e)) && pre === '(') { if (/^\)\s*\{\s*0?\s*\}/.test(m.slice(e)) || /\bsizeof\(\s*$/.test(m.slice(0, i))) { E.push([i, e, vt(k)]); continue; } no(); }
    if (P) { const q = /^(\*?)\s*(\w+)/.exec(m.slice(e)); if (!q) no(); f.V.set(q[2], { k }); if (q[1]) { const at = split(m.slice(f.p + 1, i)).length - (/,\s*$/.test(m.slice(f.p + 1, i)) ? 1 : 0); (REFP.get(f.n) || REFP.set(f.n, new Set()).get(f.n)).add(at); } const wr = q[1] && new RegExp('\\b(?:strcpy|strcat|scanf|sprintf)\\((?:"[^"]*", )?&?(?:\\(\\*' + q[2] + '\\)\\.|' + q[2] + '->)a\\[').test(code.slice(f.p, f.z)); if (wr) x[1] = undefined; E.push([i, e + q[1].length, (x[1] ? 'const ' : '') + vt(k) + (q[1] || x[1] ? ' &' : ' ')]); continue; }
    const z = m.indexOf(';', e), h = /^\s*(\*?)\s*(\w+)\s*\(/.exec(m.slice(e)); if (h && !f || f && i < f.p) { E.push([i, e, vt(k) + ' ']); continue; } const M = stAt(i) ? FLD : f ? f.V : GLB; let q = e;
    for (const d of split(code.slice(e, z))) { const y = /^(\*?)\s*(\w+)/.exec(d); if (!y) no(); M.set(y[2], { k, p: !!y[1] }); q = code.indexOf(d, q); const w = /\s*=\s*\{\s*0?\s*\}$/.exec(d); if (w) E.push([q + w.index, q + d.length, '']); q += d.length; } E.push([i, e, (x[1] ? 'const ' : '') + vt(k) + ' ']);
  }
  // T t = {0}; za strukturu s vectorom: T t;
  for (let g = 0; g < 5; g++) for (const x of m.matchAll(/\bstruct\b\s*(\w*)\s*\{([^{}]*)\}\s*(\w*)\s*;/g)) if (/\b_vector_/.test(x[2]) || [...SV].some(n => new RegExp('\\b' + n + '\\s+\\w').test(x[2]))) { if (x[1]) SV.add(x[1]); if (x[3]) SV.add(x[3]); }
  for (const n of SV) for (const x of m.matchAll(new RegExp('\\b' + n + '\\s+\\w+(\\s*=\\s*\\{\\s*0?\\s*\\})(?=\\s*;)', 'g'))) E.push([x.index + x[0].length - x[1].length, x.index + x[0].length, '']);
  // tip izraza v, t.v, _this->v, m.a[1], (*v), f(x)
  const start = i => { let j = i; for (;;) { while (j > 0 && /[)\]]/.test(m[j - 1])) j = beg(m, j - 1); while (j > 0 && /\w/.test(m[j - 1])) j--; if (m[j - 1] === '.') j--; else if (m.slice(j - 2, j) === '->') j -= 2; else return j; } };
  const type = (a, b) => { let i = a, t; const f = fnAt(a); if (m[i] === '(') { const z = end(m, i); let q = i + 1; const st = m[q] === '*'; if (st || m[q] === '&') q++; t = type(q, z); if (t && st) t = { ...t, p: false }; i = z + 1; } else { const n = /^\w+/.exec(m.slice(i, b)); if (!n) return null; i += n[0].length; if (m[i] === '(') { t = RET.has(n[0]) ? { k: RET.get(n[0]) } : RETP.has(n[0]) ? { k: RETP.get(n[0]), p: true } : null; i = end(m, i) + 1; } else t = f && f.V.get(n[0]) || GLB.get(n[0]) || null; }
    while (i < b) { if (m[i] === '[') { if (t && t.arr) { const q = kOf(EL.get(t.k)); t = q ? { k: q } : null; } i = end(m, i) + 1; continue; } const x = /^(?:\.|->)(\w+)/.exec(m.slice(i, b)); if (!x) return null; if (t && !t.arr) { if (x[1] !== 'a') return null; t = { k: t.k, arr: true }; } else t = FLD.get(x[1]) || null; i += x[0].length; } return t; };
  for (const x of m.matchAll(/(\.|->)(a|n)\b(?!\s*\()/g)) {
    const i = x.index, a = start(i), t = type(a, i); if (!t || t.arr) continue; const e = i + x[0].length, r = m.slice(e), S = /[;{}\n)]\s*$/.test(m.slice(0, a)), D = t.p && x[1] === '->' ? '->' : '.'; let y;
    if (x[2] === 'a') { if (r[0] === '[') { if (D === '.') E.push([i, e, '']); else { E.push([a, a, '(*']); E.push([i, e, ')']); } } else if (/\bfree\(\s*$/.test(m.slice(0, a)) && r[0] === ')') { const q = m.slice(0, a).lastIndexOf('free('), z = /^\);[ \t]*\n?/.exec(r); if (!z) no(); let b = q; while (/[ \t]/.test(code[b - 1])) b--; E.push([code[b - 1] === '\n' ? b : q, e + z[0].length, '']); } else if (/\bqsort\(\s*$/.test(m.slice(0, a))) E.push([i, e, D + '\u0001']); else if (/\bvector_od_\w+\(\s*$/.test(m.slice(0, a)) && /^(?: \+ [^,]*)?,/.test(r)) E.push([i, e, D + '\u0002']); else no(); }
    else if ((y = /^--(?=;)/.exec(r)) && S) E.push([i, e + 2, D + 'pop_back()']); else if ((y = /^\s*=\s*([^=;][^;]*);/.exec(r)) && S) { const v = e + y[0].indexOf(y[1]); if (y[1].trim() === '0') E.push([i, e + y[0].length - 1, D + 'clear()']); else { E.push([i, v, D + 'resize(']); E.push([e + y[0].length - 1, e + y[0].length - 1, ')']); } } else if ((y = /^\s*==\s*0(?![\w.])/.exec(r))) E.push([i, e + y[0].length, D + 'empty()']); else if (/^\s*(?:\+\+|--|[-+*\/%]=|=(?!=))/.test(r) || /(?:\+\+|--)$/.test(m.slice(0, a))) no(); else E.push([i, e, D + 'size()']);
  }
  // referenca: f(&v) → f(v), *v → v
  for (const [n, S] of REFP) for (const x of m.matchAll(new RegExp('\\b' + n + '\\(', 'g'))) { if (FN.some(f => f.p === x.index + n.length)) continue; const o = x.index + n.length, z = end(m, o); let d = 0, k = 0, q = o + 1; for (let j = q; j <= z; j++) { if (j === z || m[j] === ',' && !d) { if (S.has(k)) { while (/\s/.test(m[q])) q++; if (m[q] === '&') E.push([q, q + 1, '']); } k++; q = j + 1; } else if ('([{'.includes(m[j])) d++; else if (')]}'.includes(m[j])) d--; } }
  for (const f of FN) for (const [n, t] of f.V) if (!t.p) for (const x of m.slice(f.p, f.z).matchAll(new RegExp('(?<![\\w)\\]]\\s*)\\*(?=' + n + '\\b)', 'g'))) { const i = f.p + x.index; if (!inPar(f, i)) E.push([i, i + 1, '']); }
  { const U = new Map(); for (const x of E) U.set(x[0] + ' ' + x[1] + ' ' + x[2], x); code = cut(code, [...U.values()]); }
  // usporedba za qsort → sort: poredak < ili >, inače funkcija bool usporedba(a, b)
  const SRT = new Map(); for (const c of new Set([...mask(code).matchAll(/\bqsort\([^;]*,\s*(\w+)\s*\);/g)].map(x => x[1]))) {
    const h = new RegExp('^int\\s+' + c + '\\s*\\([^)]*\\)\\s*\\{\\s*(?:const\\s+char\\s*\\*\\s*(\\w+) = (?:zbq\\d+_)?p, \\*(\\w+) = (?:zbq\\d+_)?q;|(?:const\\s+)?([A-Za-z_][\\w <>]*?\\**)\\s*(\\w+) = \\*\\((?:const\\s+)?[^()]*\\)\\s*(?:zbq\\d+_)?p;\\s*(?:const\\s+)?[A-Za-z_][\\w <>]*?[\\s*]+(\\w+) = \\*\\((?:const\\s+)?[^()]*\\)\\s*(?:zbq\\d+_)?q;)\\s*return ([^;]*);\\s*\\}[ \\t]*\\n*', 'm').exec(code); if (!h) continue;
    const S = !!h[1], x = h[1] || h[4], y = h[2] || h[5], T = S ? 'string' : h[3].trim(), e = h[6].replace(/\s+/g, ' ').trim(), gt = 'greater<' + T + '>()'; let w = null, b = null, k;
    if (S && e === `strcmp(${x}, ${y})` || e === `(${x} > ${y}) - (${x} < ${y})`) w = ''; else if (S && e === `strcmp(${y}, ${x})` || e === `(${y} > ${x}) - (${y} < ${x})`) w = gt; else if ((k = /^(\w+)\((\w+), (\w+)\) \? -1 : /.exec(e)) && k[2] === x && k[3] === y) w = k[1]; else { k = /^([\s\S]*?) \? -1 : ([\s\S]*) \? 1 : 0$/.exec(e); b = k && !/\?/.test(k[1]) ? k[1] : '(' + e + ') < 0'; w = c; }
    SRT.set(c, w); const used = new RegExp('\\b' + c + '\\b', 'g'), other = (mask(code).match(used) || []).length - 1 - [...mask(code).matchAll(new RegExp('\\bqsort\\([^;]*,\\s*' + c + '\\s*\\);', 'g'))].length; if (b !== null) { if (other > 0) { SRT.delete(c); continue; } code = code.replace(h[0], () => `bool ${c}(${T} ${x}, ${T} ${y})\n{\n    return ${b};\n}\n\n`); } else if (!other) code = code.replace(h[0], '');
  }
  // pozivi pomoćnih funkcija, od zadnjeg prema prvome
  const CL = new RegExp('\\bvector_(dodaj|umetni_sve|umetni|izbaci_raspon|izbaci|novi|od|kopija|velicina|oslobodi)_(' + KS + ')\\(|\\bkopija_(\\w+)\\(|\\bqsort\\(', 'g'), zero = x => /^(?:0(?:\.0+)?|""|false|NULL|'\\0'|\([^()]*\)\s*\{\s*0?\s*\}|vector<[^()]*>\(\))$/.test(x);
  for (let g = 0; ; g++) {
    if (g > 5000) no(); m = mask(code); const x = [...m.matchAll(CL)].pop(); if (!x) break; const o = x.index + x[0].length - 1, z = end(m, o), A = split(code.slice(o + 1, z), m.slice(o + 1, z)), n = x[1], k = x[2]; let v = A[0], t; const isS = !n && x[3];
    if (isS) { if (!SV.has(x[3]) || A.length !== 1) no(); t = v; }
    else if (!n) { const q = /^([\s\S]*)(\.|->)\u0001$/.exec(v), c = A[3]; if (!SRT.has(c) || !q && !/^\w+$/.test(v) || !q && new RegExp('\\*\\s*' + v + '\\s*[;,=)]').test(code) && !new RegExp('\\b' + v + '\\[').test(code)) no(); const w = SRT.get(c), B = q ? q[1] + q[2] : '', N = /^[\w.()]+$/.test(A[1]) ? A[1] : '(' + A[1] + ')'; t = 'sort(' + (q ? B + 'begin(), ' + (A[1] === B + 'size()' ? B + 'end()' : B + 'begin() + ' + N) : v + ', ' + v + ' + ' + N) + (w ? ', ' + w : '') + ')'; }
    else if (n === 'kopija') t = v;
    else if (n === 'oslobodi') { let b = x.index, e = z + 1; if (code[e] !== ';') no(); e++; while (/[ \t]/.test(code[b - 1])) b--; if (code[e] === '\n') e++; code = code.slice(0, b) + code.slice(e); continue; }
    else if (n === 'novi' || n === 'od') { const y = /^\((?:[^()]|\([^()]*\))*\)\s*(\{[\s\S]*\})$/.exec(v), D = new RegExp('(\\bvector<[^;=()]*> \\w+) = $').exec(code.slice(0, x.index)); if (n === 'od' && y) t = (/[^=!<>]= $/.test(code.slice(0, x.index)) && code[z + 1] === ';' && D ? '' : vt(k)) + y[1]; else { const h = /^([\s\S]*)\u0002(?: \+ ([\s\S]*))?$/.exec(v), a = h ? [h[1] + 'begin()' + (h[2] ? ' + ' + h[2] : ''), h[1] + 'begin() + ' + (h[2] ? (/^\d+$/.test(h[2]) && /^\d+$/.test(A[1]) ? +h[2] + +A[1] : h[2] + ' + ' + (/^[^-+?:<>=&|]*$/.test(A[1]) ? A[1] : '(' + A[1] + ')')) : A[1])] : n === 'od' ? [v, v + ' + ' + A[1]] : zero(A[1]) ? [v] : A, s = '(' + a.join(', ') + ')'; if (D && code[z + 1] === ';') { code = code.slice(0, x.index - 3) + s + code.slice(z + 1); continue; } t = vt(k) + s; } }
    else if (n === 'umetni_sve' && !/^[\w.>\[\]\-]+$/.test(A[2])) { let b = x.index; while (/[ \t]/.test(code[b - 1])) b--; if (code[b - 1] !== '\n' || code[z + 1] !== ';') no(); const I = code.slice(b, x.index); let q = 'novi', c = 2; while (new RegExp('\\b' + q + '\\b').test(code)) q = 'novi' + c++; code = code.slice(0, b) + I + vt(k) + ' ' + q + ' = ' + A[2] + ';\n' + I + code.slice(x.index, o + 1) + A[0] + ', ' + A[1] + ', ' + q + code.slice(z); continue; }
    else { const J = n === 'dodaj' ? 1 : 2; if (/^(?:dodaj|umetni)$/.test(n) && A[J]) A[J] = A[J].replace(/^\((?:struct )?\w+\)\s*(?=\{)/, '').replace(/^\((vector<[^()]*>)\)\s*\{\s*0?\s*\}$/, '$1()'); const amp = v[0] === '&', f = !amp && new RegExp('\\bvector<[^;=()]*> \\*' + v + '\\b').test(code); if (amp) v = v.slice(1).trim(); const cp = !amp && /^(\w+)\([^]*\)$/.exec(v), d = v + (f || cp && RETP.has(cp[1]) ? '->' : '.'), at = i => (i === '0' ? d + 'begin()' : i === d + 'size()' ? d + 'end()' : d + 'begin() + ' + (/^[\w.\[\]]+$|^[^?:<>=&|]*$/.test(i) ? i : '(' + i + ')'));
      t = d + (n === 'dodaj' ? 'push_back(' + A[1] : n === 'umetni' ? 'insert(' + at(A[1]) + ', ' + A[2] : n === 'umetni_sve' ? 'insert(' + at(A[1]) + ', ' + A[2] + '.begin(), ' + A[2] + '.end()' : n === 'izbaci' ? 'erase(' + at(A[1]) : n === 'izbaci_raspon' ? 'erase(' + at(A[1]) + ', ' + at(A[2]) : 'resize(' + A[1] + (zero(A[2]) ? '' : ', ' + A[2])) + ')'; }
    code = code.slice(0, x.index) + t + code.slice(z + 1);
  }
  if (/\b_vector_\w|[\u0001\u0002]/.test(mask(code))) no();
  // for (int i = 0; i < v.size(); i++) { int x = v[i]; … } → for (int x : v)
  for (let g = 0, at = 0; g < 500; g++) { const R = /\bfor \(int (\w+) = 0; \1 < ([\w.>\-]+)\.size\(\); \1\+\+\)(\s*\{)\n[ \t]*(?:([A-Za-z_][\w ]*?[ *]+)(\w+) = \2\[\1\];|char (\w+)\[\d+\](?: = "")?;\s*strcpy\(\6, \2\[\1\]\);)[ \t]*(?=\n)/g; R.lastIndex = at; const x = R.exec(code); if (!x) break; at = x.index + 1; const o = x.index + x[0].indexOf('{', x[0].indexOf(')')), z = end(mask(code), o), rest = mask(code).slice(x.index + x[0].length, z); if (new RegExp('\\b' + x[1] + '\\b').test(rest) || new RegExp('(?<!\\w)' + x[2].replace(/[.]/g, '\\.') + '(?!\\w)').test(rest)) continue; code = code.slice(0, x.index) + 'for (' + (x[4] ? x[4] + x[5] : 'string ' + x[6]) + ' : ' + x[2] + ')' + x[3] + code.slice(x.index + x[0].length); }
  return code;
};
self.ZDyn = {
  liftC: code => { try { return liftC(code); } catch (e) { self.ZDyn.lerr = e; return null; } },
  // treba li programu ovaj prevoditelj
  uses(code, from) {
    if (this.force || self.__zbFrcD) return true; const m = mask(code);
    if (from === 'pseudo') return /(?<![\p{L}\p{N}_])kod_znaka\s*\(/u.test(m) || /(?<![\p{L}\p{N}_])znakovi\s*\*[\s\S]*\(\*[\p{L}_][\p{L}\p{N}_]*\)\[[^\]\n]*\]\s*=(?!=)/u.test(m) || /(?<![\p{L}\p{N}_])(?:vektor\s*<|novi\s+[\p{L}_]|(?:obriši|obrisi)\s+[\p{L}_*(]|NULL(?![\p{L}\p{N}_])|promijeni\s*\()/u.test(m) || [...m.matchAll(/^\s*struktura\b[^{}]*\{([^{}]*)\}/gm)].some(x => /\*/.test(x[1]));
    if (from !== 'c' && from !== 'cpp') return false;
    if (/\bvector\s*</.test(m)) return true;
    // string &s kojemu funkcija mijenja znak: s[i] = z
    if (from === 'cpp') for (const x of m.matchAll(/(?<!const\s+)\bstring\s*&\s*(\w+)\s*(?=[,)][^;{}]*\{)/g)) { let d = 0, q = m.indexOf('{', x.index), z = q; for (; z < m.length; z++) if (m[z] === '{') d++; else if (m[z] === '}' && !--d) break; if (new RegExp('\\b' + x[1] + '\\s*\\[[^\\]]*\\]\\s*=(?!=)').test(m.slice(q, z))) return true; }
    if (/\b(?:new\s+[\w(]|delete\b|(?:malloc|calloc|realloc|free)\s*\()/.test(m)) return true;
    // pokazivač kao član strukture
    return [...m.matchAll(/\bstruct\b[^;{}()]*\{([^{}]*)\}/g)].some(x => /\*/.test(x[1]));
  },
  // zapamćeni prijevodi: iz neizmijenjenog prijevoda se dalje prevodi izvorni program (Python nema pokazivače ni delete)
  sfText,
  remember(to, res, code, from) { ORG.set(to + '\n' + res.trim(), { code, from }); },
  origin(code, lang) { return ORG.get(lang + '\n' + code.trim()) || null; },
  // povezana lista ili stablo u jeziku bez pokazivača: struktura koja sadrži samu sebe
  selfRef(code, lang) {
    if (lang === 'java' || lang === 'cs') return [...mask(code).matchAll(/\bclass\s+(\w+)[^{]*\{/g)].some(x => new RegExp('(?:^|[;{}])\\s*(?:public\\s+|private\\s+)?' + x[1] + '\\s+\\w+\\s*(?:;|,|=\\s*null)', 'm').test(mask(code).slice(x.index + x[0].length).split(/\(|\n\s*\}/)[0]));
    if (lang === 'py') return [...code.matchAll(/^class\s+(\w+)/gm)].some(x => new RegExp(':\\s*["\']?' + x[1] + '["\']?\\s*=\\s*None').test(code)) || /^\s+self\.\w+\s*=\s*None\s*$/m.test(code);
    if (lang === 'js') return /\bclass\b/.test(code) && (/constructor\([^)]*=\s*null/.test(code) || /this\.\w+\s*=\s*null/.test(code));
    return false;
  },
  translate(code, from, to, raw) {
    if (from === 'c') { const q = liftQ(code); if (q !== code) { raw = raw || code; code = q; } }
    const P = parse(from === 'pseudo' ? ps2cpp(code) : code, from === 'pseudo' ? 'cpp' : from, false, to), res = emit(P, to, from);
    if (ORG.size > 200) ORG.clear();
    if (OBJL.test(to) || P.tpl.length || from === 'cpp' && (P.uses.has('vector') || this.algs(mask(code))) || /\bswitch\b|&\s*[\p{L}_]\w*\s*[=:]|\bfor\s*\([^;()]*:/u.test(mask(code))) ORG.set(to + '\n' + res.trim(), { code: raw || code, from });
    return res;
  },
  // običan program (bez dinamičke memorije) koji stari prevoditelj ne zna: switch, for (… : …), predložak strukture
  extra(code, from) {
    const m = mask(code); if (/^(c|cpp|pseudo)$/.test(from) && /(?:^|[;{}])\s*[\p{L}_][\p{L}\p{N}_]*\s*\*+\s*[\p{L}_][\p{L}\p{N}_]*\s*=\s*&\s*[^;,()\n]*(?:[.\[]|->)/mu.test(m)) return true;
    if (from === 'pseudo' && /(?<![\p{L}\p{N}_])poravnaj\s*\(/u.test(m)) return true;
    if (from !== 'c' && from !== 'cpp') return false;
    if (from === 'c' && (/\b__cat\s*\(/.test(m) || /\b\w+\s*\((?:[^(){};]*,)?\s*char\s*\*\s*_string_\w+[^(){};]*\)\s*\{/.test(m))) return true;
    if (from === 'cpp' && this.algs(m)) return true;
    // radnje s tekstom koje stari prevoditelj ne prevodi: s.substr(1, 2), s.find("a") …
    if (from === 'cpp' && /\bstring\b/.test(m) && /\.\s*(?:substr|find|at|back|front|empty|push_back|pop_back|clear|append|insert|erase)\s*\(/.test(m)) return true;
    if (from === 'c' && /\bprintf\s*\(\s*"(?:[^"\\\n]|\\.)*%[-+ 0]*[1-9*]/.test(code)) return true;
    // širina ispisa: setw, setfill, left, boolalpha
    if (from === 'cpp' && /<<\s*(?:std\s*::\s*)?(?:setw\s*\(|setfill\s*\(|(?:left|right|boolalpha)\b(?!\s*[.\[(]))/.test(m) && !/\b(?:int|double|float|bool|string|char|auto)\s*[&*]?\s*(?:left|right)\b/.test(m)) return true;
    // polje s veličinom kao parametar (int a[5], int m[5][5]), petlja while (cin >> x) bez vitica oko if ili for
    if (/[\w>\]]\s+[*&]*\s*\w+\s*\([^(){};=]*\b(?:int|double|float|char|bool|string|long|short|[A-Z]\w*)\s+\w+\s*(?:\[\s*\w+\s*\]|(?:\[\s*\w*\s*\]\s*){2})[^(){};]*\)\s*\{/.test(m) || /\bwhile\s*\(\s*cin\s*>>[^(){};]*\)\s*(?:if|for|while|do)\b/.test(m)) return true;
    // isto ime s različitim tipovima u raznim funkcijama (string a, int a[])
    if (this.clash(m)) return true;
    // računanje sa znakovima: c - 'a', char('0' + n), c++, s[i] + 1 (Python i JavaScript trebaju ord i charCodeAt)
    if (this.chars(code.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, x => (x[0] === '"' ? '""' : x[0] === "'" ? "'_'" : ' ')))) return true;
    // referenca na element, člana ili strukturu (int &r = a[i]; U &x = u[1];)
    const ref = [...m.matchAll(/(?:^|[;{}(])\s*(?:const\s+)?([A-Za-z_]\w*)\s*&\s*\w+\s*=\s*([^;=][^;]*);/gm)].some(x => /[.\[]|->/.test(x[2]) || !/^(int|double|float|char|bool|string|long|short|unsigned|auto|return)$/.test(x[1]) && x[1] !== 'return');
    if (from === 'cpp' && ref) return true;
    return /(?<!\w)switch\s*\(/.test(m) || from === 'cpp' && (this.range(m) || /\btemplate\s*<[^{};]*>\s*struct\b/.test(m));
  },
  // algoritmi nad običnim poljima (sort, max_element i min_element od prije zna i stari prevoditelj)
  algs: m => /(?<![\w.])(?:__gcd|gcd|lcm)\s*\(/.test(m) && !/\b(?:int|long|unsigned|auto|T)\s+(?:gcd|lcm)\s*\(/.test(m) && /#\s*include\s*<(?:algorithm|numeric|bits\/stdc\+\+\.h)>/.test(m) && !/\b(?:tuple|map|set|queue|stack|deque)\s*</.test(m) || /\bstd::array\b|\barray\s*<|\bswap\s*\([^;()]*\[|\bswap\s*\(\s*\w+\s*,\s*\w+\s*\)\s*;(?<!\bswap\s*\([^;{}]*\)\s*\{[^]*)(?![^]*\bswap\s*\([^;{}]*\)\s*\{)|\b(?:max|min)_element\s*\([^;]*\)\s*-|\b(?:stable_sort|partial_sort|reverse|count|count_if|find|find_if|find_if_not|accumulate|unique|remove|remove_if|binary_search|lower_bound|upper_bound|next_permutation|prev_permutation|all_of|any_of|none_of|is_sorted|adjacent_find|partition|for_each|fill|fill_n|iota|copy|copy_if|copy_n|transform|replace|replace_if|partial_sum|merge|rotate|generate|nth_element|equal|inner_product|includes|is_permutation|set_union|set_intersection|set_difference|set_symmetric_difference|swap_ranges|__zbmaxl|adjacent_difference|clamp)\s*\([^;]*,/.test(m) && /#\s*include\s*<(?:algorithm|numeric|array|bits\/stdc\+\+\.h|vector|iostream)>/.test(m) && !/\b(?:tuple|map|set|queue|stack|deque)\s*</.test(m),
  clash(m) {
    const T = new Map();
    for (const x of m.matchAll(/(?<![\w<,]\s*)\b(?:const\s+)?(int|double|float|char|bool|string|long\s+long|long|short)\s+([^;(){}]*?)(?=[;)]|\{|\()|(?<=[(,]\s*(?:const\s+)?)(int|double|float|char|bool|string|long\s+long)\s*&?\s+(\w+\s*(?:\[[^\]]*\])*)(?=\s*[,)])/g)) {
      const t = (x[1] || x[3]).replace(/^float$/, 'double').replace(/^(?:long|short).*/, 'int');
      for (const d of (x[2] || x[4]).replace(/\{[^{}]*\}/g, '').split(',')) { const q = /^\s*(\*?)\s*(\w+)\s*((?:\[[^\]]*\]\s*)*)(=|$)/.exec(d); if (!q || /^\d/.test(q[2])) continue; const k = t + (q[1] || q[3] ? '[]' : ''), o = T.get(q[2]); if (o === undefined) T.set(q[2], k); else if (o !== k && (/string|\[\]/.test(o + k) || o !== 'double' && k !== 'double')) return true; }
    }
    return false;
  },
  chars(m) {
    if (/'[^'\n]*'\s*[-+*%](?!=)|(?<!\+)[-+]=?\s*'|\(\s*char\s*\)|(?<![\w<,(]\s*|\w\s)\bchar\s*\(/.test(m.replace(/\(\s*char\s*\)\s*(?=\w+\s*(?:\+\+|--))/g, '(char)'))) return true;
    const V = [...m.matchAll(/\bchar\s+(\w+)\s*(?=[=;,)])((?:[^;(){}]*,\s*\w+\s*(?=[=;,]))*)/g)].flatMap(x => [x[1], ...[...x[2].matchAll(/,\s*(\w+)/g)].map(y => y[1])]);
    const S = [...m.matchAll(/\b(?:string|char)\b\s*&?\s*(\w+)/g)].map(x => x[1]), av = (L, x) => L.length && new RegExp(x.replace(/N/g, '\\b(?:' + [...new Set(L)].join('|') + ')')).test(m);
    return av(V, 'N\\s*(?:\\+\\+|--|[-+*/%&|^]=?(?![-+&|])|<<=|>>=)|(?:\\+\\+|--)\\s*N\\b|[-+*/%]\\s*N\\b(?!\\s*[\\[(])') || av(S, 'N\\s*\\[[^\\]\\n]*\\]\\s*(?:\\+\\+|--|[-+*/%]=?(?!\\s*["\\u0001]))|[-*/%]\\s*N\\s*\\[|\\bint\\s*\\)\\s*N\\s*\\[|\\bint\\s*(?:\\w+\\s*=\\s*|\\(\\s*)N\\s*\\[[^\\]\\n]*\\]\\s*[;)]');
  },
  range: m => /\bfor\s*\([^;(){}?]*[^:;(){}?]:[^:;{}][^;{}]*\)/.test(m),
  // treba li pripremu za izvođenje
  needRun(code) { const m = mask(code); return this.range(m) || /\bauto\s*\*/.test(m) || /\btemplate\s*</.test(m) && (/\btemplate\s*<[^{};]*>\s*struct\b/.test(m) || /\bnew\b/.test(m)); },
  forRun,
  // pokretanje: pseudokod kao C++ (isti retci, K redaka zaglavlja), slova izvan ASCII-ja u imenima zamijenjena
  K: 4,
  enc: n => n.replace(/[^\x00-\x7f]/g, c => '_u' + c.charCodeAt(0).toString(16) + '_').replace(CKW, '_uk_$1'),
  dec: s => s.replace(/_uk_/g, '').replace(/_u([0-9a-f]{2,4})_/g, (m, h) => String.fromCharCode(parseInt(h, 16))),
  runSrc(code) {
    // PI je ugrađena konstanta, osim ako je program sam uvodi
    if (/(?<![\p{L}\p{N}_.])PI(?![\p{L}\p{N}_])/u.test(code) && !/(?:cijeli|decimalni|realni)\s+PI(?![\p{L}\p{N}_])/iu.test(code)) code = code.replace(/\/\/.*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|(?<![\p{L}\p{N}_.])PI(?![\p{L}\p{N}_])/gu, x => (x === 'PI' ? '3.141592653589793' : x));
    // program bez riječi početak: naredbe iza definicija čine glavni program (retci ostaju na svojim mjestima)
    let noM = -1; if (!/^[ \t]*po[čc]etak(?![\p{L}\p{N}_])/imu.test(code)) {
      const M = mask(code).split('\n'); let d = 0, def = false, loose = -1, bad = false; noM = 0;
      M.forEach((l, i) => { const t = l.trim(); if (!t || t[0] === '#') return; if (!d && !def) { if (/^(?:funkcija|potprogram|(?:apstraktna\s+)?klasa|struktura|predlo[žz]ak|template|union|unija)(?![\p{L}\p{N}_])/iu.test(t)) { def = true; if (loose >= 0) bad = true; } else if (t !== ';') { if (!/^(?:konstanta\s+)?(?:cijeli|decimalni|realni|znak|znakovi|logi[čc]ki|vektor)(?![\p{L}\p{N}_])/iu.test(t) && loose < 0) loose = i; } } let o = false; for (const c of t) { if (c === '{') { d++; o = true; } else if (c === '}') { d--; o = true; } } if (def && o && !d) { def = false; noM = i + 1; } });
      if (bad) noM = -1; else code = [...code.split('\n').slice(0, noM), 'početak', ...code.split('\n').slice(noM), 'kraj'].join('\n'); }
    const FO = self.psFiles && self.psFiles(code); if (FO) code = psf2cpp(code, FO);
    const PK = /^(početak|pocetak|kraj|ulaz|izlaz|ispis|za|do|korakom|činiti|ciniti|čini|cini|dok|je|ako|onda|inače|inace|funkcija|potprogram|vrati|svaki|struktura|novi|obriši|obrisi|istina|laž|laz|cijeli|decimalni|realni|znak|znakovi|logički|logicki|NULL|div|mod|ili|ne|break|continue)$/iu;
    const e = code.split('\n').map(l => { const p = l.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/); return p.map((x, k) => (k % 2 ? x : x.replace(/[\p{L}_][\p{L}\p{N}_]*/gu, w => (PK.test(w) ? w : self.ZDyn.enc(w))))).join(''); }).join('\n');
    return '#include <' + (FO || /(?:redak|decimale)\s*\(/.test(code) ? 'fstream' : 'iostream') + '>\n#include <cmath>\n#include <algorithm>\nusing namespace std;\n' + (noM < 0 ? ps2cpp(e) : (L => { L.splice(noM, 2, L[noM] + ' ' + (L[noM + 1] || '')); return L.join('\n'); })(ps2cpp(e).split('\n')));
  },
  ps2cpp,
};
if (self.ZMapRHook) self.ZMapRHook();
})();
