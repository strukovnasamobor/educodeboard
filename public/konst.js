// EduCodeBoard: konstante. Očitava const (C, C++, C#, JavaScript), final (Java) i konstanta (pseudokod),
// vraća ih u prijevod i javlja pokušaj promjene konstante.
(function () {
'use strict';
const CW = { c: ['const'], cpp: ['const', 'constexpr'], java: ['final'], cs: ['const', 'readonly'], js: ['const'], pseudo: ['konstanta'], py: [] };
const L0 = l => (l === 'ps' ? 'pseudo' : l);
const MOD = new Set('static public private protected internal inline extern register volatile abstract virtual override sealed async export default mutable transient statički statička statičko staticki staticka staticko'.split(' '));
const PRE = new Set('unsigned signed long short mali veliki pozitivni struct enum'.split(' '));
const NOTC = new Set('return new delete else goto case throw throws using import from package namespace typedef in out is as of if for while do switch break continue try catch finally class struct enum interface template typename operator sizeof typeof instanceof await yield this function let var const'.split(' '));
// riječi pseudokoda nisu rezervirane u drugim jezicima (npr. funkcija ispis ili varijabla kraj u C++-u)
const NOTP = new Set([...NOTC, ...('ulaz izlaz ispis vrati funkcija potprogram struktura klasa početak pocetak kraj za dok ako onda inače inace činiti ciniti čini cini korakom svaki novi obriši obrisi prekini nastavi div mod ili ne I je konstanta').split(' ')]);
let NOT = NOTP;
const SAFE = new Set('size length count at begin end cbegin cend empty front back substr find rfind c_str data charAt indexOf lastIndexOf includes contains contains startsWith endsWith get forEach map filter reduce join slice some every concat Substring IndexOf Contains Length Count ToString toString equals compareTo compare toUpperCase toLowerCase split trim toFixed'.split(' '));
const OPEN = { '(': ')', '[': ']', '{': '}' };

/* ---------- riječi; izrazi u `${…}`, $"{…}" i f"{…}" su dio koda ---------- */
function toks(src, lang, from = 0, to = src.length, T = []) {
  let i = from; const C = lang !== 'py', PS = lang === 'pseudo', push = (s, k, p) => T.push({ s, k, i: p, e: p + s.length });
  const inner = (a, b) => { T.push({ s: '(', k: 'op', i: a, e: a }); toks(src, lang, a, b, T); T.push({ s: ')', k: 'op', i: b, e: b }); };
  while (i < to) {
    const c = src[i], r = src.slice(i, i + 3);
    if (c === '\u0002' || /\s/.test(c)) { i++; continue; }
    if (c === '#' && (lang === 'py' || /^(c|cpp|cs)$/.test(lang) && !src.slice(src.lastIndexOf('\n', i - 1) + 1, i).trim())) { do { i = src.indexOf('\n', i + 1); if (i < 0) i = to; } while (C && i < to && src[i - 1] === '\\'); continue; }
    if (C && r.startsWith('/*')) { i = src.indexOf('*/', i + 2); i = i < 0 ? to : i + 2; continue; }
    if (C && r.startsWith('//')) {
      const p = T[T.length - 1];
      if (!PS || !p || /^[;{}]$/.test(p.s) || src.slice(p.e, i).includes('\n') || /^(onda|činiti|ciniti|čini|cini|inače|inace|početak|pocetak|kraj)$/i.test(p.s)) { i = src.indexOf('\n', i); if (i < 0) i = to; continue; }
      push('//', 'op', i); i += 2; continue;
    }
    let m = /^(?:[$@]{1,2}|[fFrRbBuU]{1,2})?("""|'''|"|'|`)/.exec(src.slice(i, i + 6));
    if (m && (m[0].length === 1 || lang === 'cs' && /^[$@]/.test(c) || lang === 'py' && /[a-z]/i.test(c)) && (m[1] !== '`' || lang === 'js') && (m[1].length === 1 || lang === 'py')) {
      const q = m[1], ip = q === '`' || lang === 'cs' && m[0].includes('$') || lang === 'py' && /^[a-z]*f/i.test(m[0]), raw = lang === 'cs' && m[0].includes('@'), a = i; let j = i + m[0].length; const S = [];
      while (j < to && !src.startsWith(q, j)) {
        if (src[j] === '\\' && !raw) { j += 2; continue; }
        if (q.length === 1 && q !== '`' && !raw && src[j] === '\n') break;
        if (ip && q !== '`' && src.startsWith('{{', j)) { j += 2; continue; }
        if (ip && (q === '`' ? src.startsWith('${', j) : src[j] === '{')) {
          const b = j + (q === '`' ? 2 : 1); let d = 1, k = b; while (k < to && d) { if (src[k] === '{') d++; else if (src[k] === '}') d--; k++; }
          S.push([b, k - 1]); j = k; continue;
        }
        j++;
      }
      T.push({ s: '"', k: 'str', i: a, e: Math.min(to, j + q.length) }); for (const [x, y] of S) inner(x, y);
      i = j + q.length; continue;
    }
    if ((m = /^[\p{L}_$][\p{L}\p{N}_$]*/u.exec(src.slice(i, i + 200)))) { push(m[0], 'id', i); i += m[0].length; continue; }
    if ((m = /^(?:0[xXbB][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+)[a-zA-Z]*/.exec(src.slice(i, i + 60)))) { push(m[0], 'num', i); i += m[0].length; continue; }
    m = /^(?:<<=|>>=|\*\*=|===|!==|->|=>|::|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\+=|-=|\*=|\/=|%=|&=|\|=|\^=|:=)/.exec(r); const s = m ? m[0] : c;
    push(s, 'op', i); i += s.length;
  }
  return T;
}
const closeOf = (T, i) => { const o = T[i].s, c = OPEN[o]; let d = 0; for (let j = i; j < T.length; j++) { if (T[j].s === o) d++; else if (T[j].s === c && !--d) return j; } return T.length - 1; };

/* ---------- deklaracije i promjene vrijednosti ---------- */
// all: i obične varijable prate se kao konstante (dec.mod: vrijednost se mijenja)
// pseudokod bez „;” na kraju retka: dodaje ga; uz keep zamjenjuje znak novog retka pa mjesta u tekstu ostaju ista
function semi(code, keep) {
  const T = toks(code, 'pseudo'), at = []; let d = 0, en = 0;
  for (let j = 0; j < T.length; j++) { const s = T[j].s, n = T[j + 1] ? T[j + 1].s : ''; if (s === '(' || s === '[') d++; else if (s === ')' || s === ']') d--; if (/^nabrajanje$/i.test(s)) en = 1; else if (en && s === '{') en = 2; else if (en && /^[};]$/.test(s)) en = 0; if (d > 0 || en === 2) continue; const k = T[j + 1] ? code.slice(T[j].e, T[j + 1].i).lastIndexOf('\n') : -1; if (k >= 0 && !/^(?:[{};,]|[-+*/=<>&|!.]+|onda|činiti|ciniti|inače|inace|ponavljaj|početak|pocetak)$/i.test(s) && !/^[{,]$/.test(n) && !/^[-+*/=<>|.]/.test(n)) at.push(keep ? T[j].e + k : T[j].e); }
  if (!at.length) return code; let o = '', p = 0; for (const i of at) { o += code.slice(p, i) + ';'; p = keep ? i + 1 : i; } return o + code.slice(p);
}
function scan(code, lang, all) {
  if (lang === 'pseudo') code = semi(code, true);
  NOT = lang === 'pseudo' ? NOTP : NOTC;
  const T = toks(code, lang), PS = lang === 'pseudo', JS = lang === 'js', KW = new Set(CW[lang]), CC = lang === 'c' || lang === 'cpp';
  const D = [], bad = [], calls = [], fns = new Map(), st = [{ m: new Map(), k: 'top', fn: '' }], par = [];
  let start = true, pend = null, cur = null, sid = 0, first = '', head = null, brace = 0;
  const S = n => (T[n] ? T[n].s : ''), id = n => T[n] && T[n].k === 'id';
  const top = () => st[st.length - 1], find = n => { for (let k = st.length - 1; k >= 0; k--) { const d = st[k].m.get(n); if (d) return d; } return null; };
  const add = d => { D.push(d); top().m.set(d.name, d); return d; };
  // tip na mjestu j: vraća mjesto iza tipa ili -1
  const typeAt = j => {
    let w = 0; while (id(j) && PRE.has(S(j)) && (!PS || id(j + 1))) { j++; w++; }
    if (id(j) && !NOT.has(S(j)) && !KW.has(S(j)) && !(w && !/^(int|char|double|long|short|cijeli|znak)$/.test(S(j)) && !/^(struct|enum)$/.test(S(j - 1)))) { j++; w++; while (S(j) === '::' && id(j + 1) || lang === 'cs' && S(j) === '.' && id(j + 1)) j += 2; }
    if (!w) return -1;
    if (S(j) === '<') { let d = 0, k = j; for (; k < T.length; k++) { const s = S(k); if (s === '<') d++; else if (s === '>') d--; else if (s === '>>') d -= 2; else if (!(id(k) || T[k].k === 'num' || /^(,|\*|&|\[|\]|::|\?|\.)$/.test(s))) return -1; if (d <= 0) break; } j = k + 1; if (CC && S(j) === '::' && /iterator$/.test(S(j + 1))) j += 2; }
    while (S(j) === '[' && S(j + 1) === ']' || lang === 'cs' && S(j) === '[' && S(j + 1) === ',') { while (S(j) !== ']') j++; j++; }
    if (S(j) === '?' && lang === 'cs') j++;
    return j;
  };
  // deklaracija na početku naredbe ili parametra
  const decl = (i, prm) => {
    let j = i, c = false, kw = null, stat = false;
    for (; id(j); j++) { if (KW.has(S(j))) { c = true; kw = kw || [T[j].i, T[j + 1] ? T[j + 1].i : T[j].e]; } else if (MOD.has(S(j)) && id(j + 1)) stat = stat || /^stati[cč]?/.test(S(j)); else break; }
    if (JS) {
      if (prm) { if (id(j) && !NOT.has(S(j))) { add({ name: S(j), fn: top().fn, c: false, prm: true, i: T[j].i, init: true, uses: [T[j].i] }); return j; } return -1; }
      if (!c && !/^(let|var)$/.test(S(j))) return -1;
      const k = c ? j - 1 : j++; if (!id(j)) return -1;
      if (/^(of|in)$/.test(S(j + 1))) { add({ name: S(j), fn: top().fn, c, i: T[j].i, init: true, rng: true, sid: ++sid, ts: T[k].i, te: T[k].e, ds: T[j].i, uses: [T[j].i] }); return j; }
      cur = { c, sid: ++sid, ts: T[k].i, te: T[k].e, d: par.length + brace, prm: false, kw }; return one(j);
    }
    const ts = T[j] && T[j].i; let k = typeAt(j); if (k < 0) return -1;
    const te = T[k - 1].e; let c2 = c, cp = false, ptr = false, ref = false, ds = T[k] && T[k].i;
    while (/^(\*|&|&&)$/.test(S(k)) || KW.has(S(k))) { if (S(k) === '*') ptr = (+ptr || 0) + 1; else if (/^&/.test(S(k))) ref = true; else if (ptr) cp = true; else c2 = true; k++; }
    if (!id(k) || NOT.has(S(k)) || KW.has(S(k))) return -1;
    const nx = S(k + 1);
    if (nx === '(' && !prm) {
      const e = closeOf(T, k + 1), a = S(e + 1), fnl = a === '{' || a === 'const' || a === 'throws' || a === ':' || (a === ';' && (top().k === 'top' && (k + 2 === e || typeAt(KW.has(S(k + 2)) ? k + 3 : k + 2) > 0 && !/^[),(]$/.test(S(typeAt(KW.has(S(k + 2)) ? k + 3 : k + 2))))));
      if (fnl) { head = { n: S(k), at: k + 1 }; return k; }
      if (!CC && !PS) return -1;
    } else if (!(nx === '' || /^(=|;|,|\)|\[|:|\{|:=)$/.test(nx) || PS && T[k + 1].k === 'id' && /^(u|iz)$/.test(nx))) return -1;
    cur = { c: c2, sid: ++sid, ts, te, d: par.length + brace, prm, kw, stat, cls: top().k === 'class', ds, cp }; return one(k, ptr, ref);
  };
  // jedno ime u deklaraciji (cur)
  const one = (k, ptr, ref) => {
    let j = k + 1, arr = false; while (S(j) === '[') { arr = true; j = closeOf(T, j) + 1; }
    const s = S(j), ty = code.slice(cur.ts, cur.te);
    const d = add({ name: S(k), fn: top().fn, c: cur.c, prm: cur.prm, i: T[k].i, init: cur.prm || /^(=|:=|\(|\{|:)$/.test(s) || JS && s === '=', rng: s === ':' && !cur.prm, arr: arr || /\]\s*$/.test(ty) || /</.test(ty), ptr: !!ptr, np: +ptr || 0, ref: !!ref, ty, sid: cur.sid, ts: cur.ts, te: cur.te, ds: ptr || ref || cur.first === undefined ? cur.ds || T[k].i : T[k].i, cp: cur.cp, kw: cur.kw, stat: cur.stat, cls: cur.cls, tok: k, uses: [T[k].i] });
    if (JS && (s === '=') && /^[[{]$/.test(S(j + 1)) || JS && S(j + 1) === 'new') d.arr = true;
    cur.first = 1; if (s === '{' && !cur.prm) T[j].x = true;
    return j - 1;
  };
  const say = (d, t) => { d.mod = true; if (d.c) bad.push({ name: d.name, i: t.i, e: t.e }); };
  const use = i => {
    const t = T[i], p = S(i - 1); if (p === '.' || p === '->' || p === '::' || p === '?') { if (p !== '?') return; }
    const d = find(t.s); if (!d) return; d.uses.push(t.i);
    if (top().k === 'class') return;
    let j = i + 1, path = false, fn = '';
    for (;;) { const s = S(j); if (s === '[') { path = true; j = closeOf(T, j) + 1; } else if ((s === '.' || s === '->') && id(j + 1)) { path = true; fn = S(j + 1); j += 2; } else break; }
    const s = S(j), asg = /^(=|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|<<=|>>=|\*\*=|:=|\+\+|--)$/.test(s);
    if (path && s === '(') { if (!SAFE.has(fn)) d.mod = true; return; }
    if (s === '=' && !path && /^[{,]$/.test(p) && brace) return; // new X { a = 1 }
    const pre = /^(\+\+|--)$/.test(p) && !(id(i - 2) || S(i - 2) === ')' || S(i - 2) === ']'), inp = first === 'cin' && p === '>>' || PS && first === 'ulaz' && (p === 'ulaz' || p === ',') && !par.length;
    if (asg || pre || inp) {
      if (lang === 'cs' || lang === 'java') { if (!d.init) { d.late = true; return; } }
      const der = p === '*' && (i < 2 || /^[;{}(]$/.test(S(i - 2)));
      if (d.ptr && (path || der)) { d.mod = true; if (d.c && !d.arr && !/^_string_/.test(d.name)) bad.push({ name: d.name, i: t.i, e: t.e, ptr: true }); return; }
      if (d.ptr && !all) { if (d.cp) bad.push({ name: d.name, i: t.i, e: t.e }); return; }
      if (path && !CC && !PS) { d.mod = true; return; }
      say(d, t); return;
    }
    if (p === '&' && (CC || PS) && /^[(,=]$|^return$/.test(S(i - 2))) { d.adr = true; }
    if (/^[(,]$/.test(p) || p === '&') { const q = par[par.length - 1]; if (q && q.f && /^[,)]$/.test(s) && !path) calls.push({ f: q.f, k: q.n, d }); }
  };
  for (let i = 0; i < T.length; i++) {
    const t = T[i], s = t.s, low = PS && t.k === 'id' ? s.toLowerCase() : s;
    if (t.k === 'id') {
      if (start) first = s;
      if (PS && (low === 'početak' || low === 'pocetak')) { st.push({ m: new Map(), k: 'block', fn: 'main' }); start = true; continue; }
      if (PS && low === 'kraj') { if (st.length > 1) st.pop(); start = true; continue; }
      if (PS && /^(onda|činiti|ciniti|čini|cini|inače|inace)$/.test(low)) { start = true; continue; }
      if (/^(class|struct|struktura|klasa|union|interface|enum)$/.test(s) && (start || S(i - 1) === 'typedef' || MOD.has(S(i - 1))) && (S(i + 1) === '{' || id(i + 1) && /^(\{|:|extends|implements|naslje(?:đ|d|dj)uje)$/iu.test(S(i + 2)))) { pend = 'class'; start = false; continue; }
      if (s === 'function' && JS) { head = id(i + 1) ? { n: S(i + 1), at: i + 2 } : { n: '', at: i + 1 }; start = false; if (id(i + 1)) i++; continue; }
      if (PS && /^(funkcija|potprogram)$/.test(low)) { let k = i + 1; while (T[k] && S(k) !== '(' && k < i + 14) k++; head = { n: S(k - 1), at: k }; i = k - 1; start = false; continue; }
      if (/^(else|do|try|finally)$/.test(s) && !PS) { start = true; continue; }
      if (/^(for|foreach|catch)$/.test(s) && S(i + 1) === '(') { head = { for: true, at: i + 1 }; start = false; continue; }
      if (start) { const r = decl(i, false); start = false; if (r >= 0) { i = r; continue; } if (KW.has(s) || MOD.has(s)) { start = MOD.has(s); continue; } }
      if (NOT.has(s) || KW.has(s)) continue;
      if (id(i + 1) === false && S(i + 1) === '(' && S(i - 1) !== '.' && top().k === 'class' && S(closeOf(T, i + 1) + 1) === '{') { head = { n: s, at: i + 1 }; continue; } // konstruktor
      use(i); continue;
    }
    start = false;
    if (s === '(') {
      const f = head && head.at === i, arrow = JS && !f && S(closeOf(T, i) + 1) === '=>' || lang === 'cpp' && S(i - 1) === ']' && /^(\{|->|mutable)$/.test(S(closeOf(T, i) + 1));
      if (f || arrow) {
        const h = f ? head : { n: '' }; head = null; const up = top();
        st.push({ m: new Map(), k: 'par', fn: h.for || !h.n ? up.fn : h.n }); if (h.n) fns.set(h.n, []);
        par.push({ s: st[st.length - 1], for: !!h.for, prm: !h.for, n: 0, own: h.n, cur });
        if (h.for) { start = true; first = ''; } else { const n0 = D.length, r = id(i + 1) ? decl(i + 1, true) : -1; if (D.length > n0 && h.n) fns.get(h.n).push(D[n0]); if (r >= 0) i = r; }
      } else par.push({ f: id(i - 1) && !NOT.has(S(i - 1)) ? S(i - 1) : '', n: 0 });
      continue;
    }
    if (s === ')') {
      const q = par.pop();
      if (q && q.s) { q.s.k = 'stmt'; cur = q.cur || null; start = S(i + 1) !== '{'; }
      else if (id(i) === false && !par.length) { let d = 0, k = i; for (; k >= 0; k--) { if (S(k) === ')') d++; else if (S(k) === '(' && !--d) break; } if (/^(if|while|switch)$/.test(S(k - 1))) start = true; }
      continue;
    }
    if (s === '{') {
      const p = S(i - 1), ex = t.x || /^(=|,|\(|\[|\]|return|:=)$/.test(p) && !(p === ']' && false) || JS && p === ':' || S(i - 2) === 'new' || p === ')' && S(i - 1) === ')' && /^new$/.test(S((() => { let d = 0, k = i - 1; for (; k >= 0; k--) { if (S(k) === ')') d++; else if (S(k) === '(' && !--d) break; } return k - 2; })())) || CC && brace > 0 && id(i - 1);
      if (ex || brace) { brace++; continue; }
      st.push({ m: new Map(), k: pend || 'block', fn: top().fn, below: top().k === 'stmt' }); pend = null; start = true; cur = null; continue;
    }
    if (s === '}') {
      if (brace) { brace--; continue; }
      while (st.length > 1 && top().k === 'stmt') st.pop();
      const b = st.length > 1 ? st.pop() : null; if (b && b.below) while (st.length > 1 && top().k === 'stmt') st.pop();
      start = true; cur = null; continue;
    }
    if (s === ';') { if (!par.length) { while (st.length > 1 && top().k === 'stmt') st.pop(); } start = true; first = ''; cur = null; continue; }
    if (s === ',') {
      const q = par[par.length - 1];
      if (q && !brace) { q.n++; if (q.prm) { const n0 = D.length, r = id(i + 1) ? decl(i + 1, true) : -1; if (D.length > n0 && q.own) fns.get(q.own).push(D[n0]); if (r >= 0) i = r; continue; } }
      if (cur && !cur.prm && cur.d === par.length + brace) { let k = i + 1, ptr = false, ref = false; cur.ds = T[k] && T[k].i; while (/^(\*|&)$/.test(S(k))) { if (S(k) === '*') ptr = true; else ref = true; k++; } if (id(k) && /^(=|,|;|\[|\(|\{|:=|)$/.test(S(k + 1))) { const n0 = D.length; i = one(k, ptr, ref); if (D[n0 - 1]) D[n0 - 1].more = true; } }
      continue;
    }
    if (s === ':' && !par.length && /^(case|default|public|private|protected)$/.test(first)) { start = true; continue; }
  }
  return { T, D: D.filter(d => !d.cls || (lang === 'java' ? d.stat : lang === 'cs' && (d.stat || d.c))), bad, calls, fns };
}

/* ---------- imena s oznakama: _string_ime, _float_x, _const_N ---------- */
const TAG = '(?:string|float|ref|define|template|decimal|long|short|byte|unsigned)';
const base = n => { let p; n = n.replace(/^_const_/, ''); do { p = n; n = n.replace(new RegExp('^_*' + TAG + '_(?=.)'), ''); } while (n !== p); return n; };
const tagC = n => '_const_' + n.replace(/^_/, '');
const untagC = n => { const r = n.slice(7); return new RegExp('^(?:static|' + TAG + ')_').test(r) ? '_' + r : r; };
const fnKey = f => base(f || '').replace(/^Main$/, 'main');
const cut = (code, E) => { E.sort((a, b) => b[0] - a[0] || b[1] - a[1]); for (const [a, b, s] of E) code = code.slice(0, a) + s + code.slice(b); return code; };

/* ---------- izvornik: popis konstanti i kod koji ostali prevoditelji razumiju ---------- */
function take(code, lang) {
  lang = L0(lang); const N = new Map(), put = (n, f, c) => { const b = base(n), o = N.get(b) || { all: true, any: false, f: new Map() }; if (c) o.any = true; else o.all = false; const k = fnKey(f); o.f.set(k, c && o.f.get(k) !== false); N.set(b, o); };
  if (/(?<![\p{L}\p{N}_$])_const_/u.test(code) && /^(py|js|cs)$/.test(lang)) {
    const E = []; for (const t of toks(code, lang)) if (t.k === 'id' && t.s.startsWith('_const_') && t.s.length > 7) { const n = untagC(t.s); E.push([t.i, t.e, n]); put(n, '', true); N.get(base(n)).all = 'sve'; }
    code = cut(code, E);
  }
  if (lang === 'py' || !new RegExp('(?<![\\p{L}\\p{N}_])(?:' + CW[lang].join('|') + ')(?![\\p{L}\\p{N}_])', 'u').test(code)) return { code, N: N.size ? N : null };
  const R = scan(code, lang), E = [];
  for (const d of R.D) put(d.name, d.fn, d.c && !(lang === 'js' && d.arr && d.mod) && !d.late);
  // const int &a: osnovni tip samo za čitanje isto je što i vrijednost
  if (lang === 'cpp') for (const d of R.D) if (d.prm && d.c && d.ref && !d.ptr && !d.arr && /^(?:(?:unsigned|long|short|signed)\s+)*(?:int|long|short|double|float|char|bool)$/.test(d.ty.trim())) { const g = code.slice(d.te, d.i); E.push([d.te, d.i, g.replace(/\bconst\b/, '     ').replace('&', '')]); }
  if (lang === 'java') for (const d of R.D) if (d.prm && d.kw) E.push([d.kw[0], d.kw[1], '']);
  if (lang === 'pseudo') for (const t of R.T) if (t.k === 'id' && t.s === 'konstanta') E.push([t.i, t.e + (/^[ \t]/.test(code.slice(t.e)) ? 1 : 0), '']);
  return { code: cut(code, E), N: [...N.values()].some(o => o.any) ? N : null };
}
const stOf = (N, n) => { const m = /^_static_(.+)$/u.exec(n); if (!m) return null; for (const [k, o] of N) if (m[1].endsWith('_' + k) && o.f.has(m[1].slice(0, -k.length - 1))) return [o, m[1].slice(0, -k.length - 1)]; return null; };
const want = (N, n, f) => { const t = !N.get(base(n)) && stOf(N, n); if (t) return !!(t[0].all || t[0].f.get(t[1])); const s = N.get('_static_' + fnKey(f) + '_' + base(n)); if (s) return s.any && !!s.all; const o = N.get(base(n)); if (!o || !o.any) return false; if (o.all) return true; const k = fnKey(f); if (o.f.has(k)) return o.f.get(k); return !k || k === 'main' ? !!(o.f.has('main') ? o.f.get('main') : o.f.get('')) : false; };

/* ---------- prijevod: konstante natrag u deklaracije ---------- */
function give(code, lang, N, from) {
  lang = L0(lang); const X = L0(from) === 'pseudo' && /^(c|cpp|cs|java)$/.test(lang) && /\b(?:const|final|readonly)\b/.test(code); if (!N && !X) return code; N = N || new Map();
  if (lang === 'py') return givePy(code, N);
  if (lang === 'c') code = code.replace(/\bchar (_string_\w+)\[(\d+)\];\n[ \t]*strcpy\(\1, ("(?:[^"\\\n]|\\.)*")\);/g, (m, n, k, s, at) => { const o = N.get(base(n)); return o && o.any && o.all && code.split('strcpy(' + n + ',').length === 2 ? 'char ' + n + '[' + k + '] = ' + s + ';' : m; });
  const R = scan(code, lang, true), CC = lang === 'c' || lang === 'cpp', E = [], G = new Map();
  const lam = d => /=>|->\s*\w+\s*\{|=\s*\[[&=]?\]\s*\(|^\s*(?:Func|Action|Function|BiFunction)\b/.test((d.ty || '') + ' ' + code.slice(d.i, (() => { const e = code.indexOf('\n', d.i); return e < 0 ? code.length : e; })()));
  const ok = new Set(R.D.filter(d => want(N, d.name, d.fn) && d.init && !d.mod && !(d.adr && !d.arr && !d.prm && CC === false) && !/^(auto|var)$/.test((d.ty || '').trim() && lam(d) ? d.ty.trim() : '') && !(lam(d) && !d.prm) && !(lang === 'java' ? false : d.prm && !(CC || lang === 'pseudo'))));
  // adresa ili polje predano funkciji koja ga smije mijenjati: ne može biti konstanta
  for (let ch = true; ch;) {
    ch = false;
    for (const c of R.calls) if (ok.has(c.d) && (CC || lang === 'pseudo')) {
      const P = R.fns.get(c.f), q = P && P[c.k]; if (!q) { if (c.d.adr && /^(scanf|fscanf|sscanf|fread|swap)$/.test(c.f)) { ok.delete(c.d); ch = true; } continue; }
      if ((q.ref || q.ptr || q.arr && !/</.test(q.ty)) && !ok.has(q)) { ok.delete(c.d); ch = true; }
    }
  }
  for (const d of R.D) { const g = G.get(d.sid) || []; g.push(d); G.set(d.sid, g); }
  const lit = (a, b) => toks(code, lang, a, b).every(t => t.k !== 'id' ? !/^[({[]$/.test(t.s) || t.s === '(' : /^(true|false|int|double|float|char|long)$/.test(t.s) || R.D.some(q => q.name === t.s && q.cst));
  const end = d => { let k = d.tok + 1, n = 0; for (; k < R.T.length; k++) { const s = R.T[k].s; if ('([{'.includes(s)) n++; else if (')]}'.includes(s)) { if (!n) break; n--; } else if (!n && (s === ',' || s === ';')) break; } return R.T[k - 1].e; };
  for (const g of G.values()) {
    if (g[0].c) { const d = g[0]; if (X && d.kw && !d.ptr && !d.prm && !g.some(q => want(N, q.name, q.fn))) E.push([d.kw[0], d.kw[1], '']); continue; }
    const y = g.filter(d => ok.has(d)); if (!y.length) continue;
    const a = g[0], q = code.slice(a.ts - 60 < 0 ? 0 : a.ts - 60, a.ts), ind = (code.slice(code.lastIndexOf('\n', a.ts - 1) + 1, a.ts).match(/^\s*/) || [''])[0];
    if (lang === 'js') { if (y.length === g.length) E.push([a.ts, a.te, 'const']); else for (const s of [0]) split(g, y, a, ind, E, 'const', code.slice(a.ts, a.te), '', end); continue; }
    if (lang === 'cs') {
      if (g.length > 1) continue;
      const e = end(a), eq = code.indexOf('=', a.i) + 1, prim = /^(?:int|long|short|byte|double|float|decimal|char|bool|string|uint|ulong|ushort|sbyte)$/.test(a.ty.trim());
      if (prim && !a.rng && lit(eq, e)) { a.cst = true; if (a.cls) { const m = /static\s+$/.exec(q); E.push([a.ts - (m ? m[0].length : 0), a.ts, 'const ']); } else E.push([a.ts, a.ts, 'const ']); }
      else if (a.cls) E.push([a.ts, a.ts, 'readonly ']);
      else for (const u of a.uses) E.push([u, u + a.name.length, tagC(a.name)]);
      continue;
    }
    const w = lang === 'java' ? 'final ' : lang === 'pseudo' ? 'konstanta ' : 'const ';
    if (y.length === g.length) E.push([a.ts, a.ts, w]);
    else split(g, y, a, ind, E, w, '', code.slice(a.ts, a.te) + ' ', end);
  }
  code = cut(code, E); return lang === 'pseudo' ? code.replace(/(^|[;{}]\s*|\n[ \t]*)statički(?=\s+konstanta)/gu, '$1statička') : code;
  // int a = 1, N = 5;  →  int a = 1;  const int N = 5;
  function split(g, y, a, ind, E, w, w0, ty, end) {
    if (/\(\s*$/.test(code.slice(0, a.ts))) return; const z = end(g[g.length - 1]);
    E.push([a.ts, z, g.map(d => (y.includes(d) ? w : w0) + (ty || ' ') + code.slice(d.ds, end(d)).trim()).join(';\n' + ind)]);
  }
}
// Python nema konstante: ime dobiva oznaku _const_
function givePy(code, N) {
  const T = toks(code, 'py'), L = code.split('\n'), pos = []; let p = 0; for (const l of L) { pos.push(p); p += l.length + 1; }
  const F = []; // funkcije: { n, a, b, prm }
  for (let i = 0; i < L.length; i++) { const m = /^(\s*)def\s+([\p{L}_][\p{L}\p{N}_]*)\s*\((.*)\)/u.exec(L[i]); if (!m) continue; let j = i + 1; while (j < L.length && (!L[j].trim() || /^\s*/.exec(L[j])[0].length > m[1].length)) j++; F.push({ n: m[2], a: pos[i], b: j < L.length ? pos[j] : code.length, prm: new Set(m[3].split(',').map(x => x.trim().replace(/[=:].*$/, '').trim())) }); }
  const inF = i => { let r = null; for (const f of F) if (i >= f.a && i < f.b) r = f; return r; }, A = new Map(), E = [];
  const get = (n, f) => { const k = (f ? f.n : '') + '\0' + n; if (!A.has(k)) A.set(k, { n, f, set: 0, mod: false }); return A.get(k); };
  T.forEach((t, i) => {
    if (t.k !== 'id' || i && T[i - 1].s === '.') return; const f = inF(t.i), nx = T[i + 1] ? T[i + 1].s : '', pv = i ? T[i - 1].s : '', bol = !code.slice(code.lastIndexOf('\n', t.i - 1) + 1, t.i).trim();
    if (bol && nx === '=') get(t.s, f).set++;
    else if (/^(\+=|-=|\*=|\/=|%=|\*\*=|&=|\|=|\^=|<<=|>>=)$/.test(nx) || pv === 'for' || pv === 'global' || pv === 'nonlocal' || bol && nx === ',' ) { get(t.s, f).mod = true; if (pv === 'global') get(t.s, null).mod = true; }
    else if (nx === '.' && T[i + 2] && T[i + 3] && T[i + 3].s === '(' && !SAFE.has(T[i + 2].s) || nx === '[' && bol) get(t.s, f).mod = true;
  });
  for (const a of A.values()) {
    if (a.set !== 1 || a.mod || a.f && a.f.prm.has(a.n) || !want(N, a.n, a.f ? a.f.n : 'main')) continue;
    const own = f => f && (f.prm.has(a.n) || A.has(f.n + '\0' + a.n) && A.get(f.n + '\0' + a.n).set);
    T.forEach((t, i) => { if (t.k !== 'id' || t.s !== a.n || i && T[i - 1].s === '.') return; const f = inF(t.i); if (a.f ? f === a.f : !own(f)) { if (T[i + 1] && T[i + 1].s === '=' && i && /^[(,]$/.test(T[i - 1].s)) return; E.push([t.i, t.e, tagC(a.n)]); } });
  }
  return cut(code, E);
}

/* ---------- prijevod s konstantama ---------- */
const MEM = new Map(), BACK = new Map();
const wrap = tr => (code, from, to, old) => {
  const F = L0(from), O = L0(to), mem = MEM.get(F + '\n' + String(code).trim());
  let I; try { I = take(String(code), F); } catch (e) { I = { code, N: null }; }
  const src = mem !== undefined ? mem : I.code, bk = BACK.get(O + '\n' + String(code).trim() + '\n' + F); if (bk !== undefined) return bk;
  const out = tr(src, from, to, old); if (typeof out !== 'string') return out;
  let r; try { r = give(out, O, I.N, F).replace(/(\b_string_ponovi\()const (?=char c, int n\))/g, '$1'); } catch (e) { return out; }
  if (I.code !== code && O !== F) { if (BACK.size > 200) BACK.clear(); BACK.set(F + '\n' + r.trim() + '\n' + O, code); }
  if (r !== out) { if (MEM.size > 200) MEM.clear(); MEM.set(O + '\n' + r.trim(), out); }
  return r;
};

/* ---------- provjera: promjena konstante ---------- */
function check(code, lang) {
  lang = L0(lang); if (lang === 'py' || !CW[lang] || !new RegExp('(?<![\\p{L}\\p{N}_])(?:' + CW[lang].join('|') + ')(?![\\p{L}\\p{N}_])', 'u').test(code)) return [];
  let R; try { R = scan(code, lang); } catch (e) { return []; }
  const at = (i, e, msg) => { const h = code.slice(0, i), l = h.split('\n').length, c = i - h.lastIndexOf('\n') - 1; return { l, c, c2: c + e - i, msg }; };
  const B = R.bad.map(b => at(b.i, b.e, b.ptr ? 'Vrijednost na koju pokazuje ' + b.name + ' je konstantna i ne može se mijenjati.' : 'Konstanta ' + b.name + ' ne može se mijenjati.'));
  if (lang === 'pseudo' || lang === 'cpp') for (const d of R.D) if (d.c && !d.init && !d.prm && !d.ptr && (lang === 'pseudo' ? !/^datoteka/.test(d.ty) && R.T[d.tok + 1] && /^[;,]$/.test(R.T[d.tok + 1].s) : /^(?:(?:unsigned|long|short)\s+)*(?:int|long|short|double|float|char|bool)$/.test(d.ty.trim()) && !/extern\s+$/.test(code.slice(0, d.kw ? d.kw[0] : 0)))) B.push(at(d.i, d.i + d.name.length, 'Konstanta ' + d.name + ' mora imati početnu vrijednost.'));
  return B.sort((a, b) => a.l - b.l || a.c - b.c);
}
// pseudokod za izvođenje: riječ konstanta postaje praznina (stupci i retci ostaju)
const blank = code => (/konstanta/.test(code) ? cut(code, toks(code, 'pseudo').filter((t, i, T) => t.k === 'id' && t.s === 'konstanta' && T[i + 1] && T[i + 1].k === 'id').map(t => [t.i, t.e, ' '.repeat(t.e - t.i)])) : code);
self.ZKonst = { semi, take, give, wrap, check, blank, scan, toks, SAFE };
if (self.ZTranslate) self.ZTranslate.translate = wrap(self.ZTranslate.translate);
})();
