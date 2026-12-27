/* lis.js – C++ list<T>: provjera (list nema [] ni it + 1) i svođenje na vector za prijevod u ostale jezike.
   Iterator liste ostaje na svom elementu; u prijevodu je iterator indeks, pa se nakon umetanja i brisanja pomiče. */
(function () {
'use strict';
const mask = s => s.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, w => (w[0] === '/' ? w.replace(/[^\n]/g, ' ') : w[0] + '\u0003'.repeat(Math.max(0, w.length - 2)) + w[0]));
// forward_list se čita kao list (razmaci čuvaju položaje)
const fl = c => c.replace(/\bforward_list(?=\s*<)/g, 'list        '), maskL = c => fl(mask(c));
const OP = { '(': ')', '[': ']', '{': '}' }, CL = { ')': 1, ']': 1, '}': 1 };
const endOf = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (OP[m[k]]) d++; else if (CL[m[k]] && !--d) return k; } return m.length - 1; };
const startOf = (m, i) => { let d = 0; for (let k = i; k >= 0; k--) { if (CL[m[k]]) d++; else if (OP[m[k]] && !--d) return k; } return 0; };
const closeT = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>') { if (!--d) return k; } else if (/[;{}]/.test(m[k])) return -1; } return -1; };
const args = (m, i) => { const z = endOf(m, i), A = []; let d = 0, a = i + 1; for (let k = i + 1; k <= z; k++) { if (k === z || m[k] === ',' && !d) { if (m.slice(a, k).trim()) A.push([a, k]); a = k + 1; } else if (OP[m[k]]) d++; else if (CL[m[k]]) d--; } return A; };
const recv = (m, i) => { for (;;) { while (i > 0 && /[)\]]/.test(m[i - 1])) i = startOf(m, i - 1); while (i > 0 && /\w/.test(m[i - 1])) i--; if (m[i - 1] === '.') i--; else if (m.slice(i - 2, i) === '->') i -= 2; else return i; } };
const has = code => /\b(?:list|forward_list)\s*</.test(code) && /\blist\s*<[^;{}()]*>/.test(maskL(code));
// nazivi varijabli, parametara i članova kojima tip sadrži list<…>
function names(m) {
  const N = new Map(), F = new Set(), al = new Map(); let t = m;
  for (const x of m.matchAll(/\b(?:using\s+(\w+)\s*=\s*(?:std\s*::\s*)?list\s*<|typedef\s+(?:std\s*::\s*)?list\s*<[^;]*>\s*(\w+)\s*;)/g)) al.set(x[1] || x[2], true);
  const re = new RegExp('\\b(?:list\\s*(?=<)|(' + ([...al.keys()].join('|') || '\\b\\B') + ')\\b(?!\\s*[=;]))', 'g');
  for (const x of t.matchAll(re)) {
    let e = x.index + x[0].length - 1; if (!x[1]) { e = closeT(m, m.indexOf('<', x.index)); if (e < 0) continue; } let deep = false; while (/^\s*>/.test(m.slice(e + 1))) { e = m.indexOf('>', e + 1); deep = true; } if (/^\s*,[^;{}()]*?>\s*\w/.test(m.slice(e + 1)) && /<[^;(){}<>]*$/.test(m.slice(0, x.index))) { e = m.indexOf('>', e + 1); deep = true; }
    let k = e + 1; const it = /^\s*::\s*(?:const_)?iterator\b/.exec(m.slice(k)); if (it) k += it[0].length; if (/^\s*::/.test(m.slice(k))) continue;
    for (;;) { const q = /^\s*[&*]*\s*(?:const\s+)?(\w+)\s*/.exec(m.slice(k)); if (!q) break; k += q[0].length; const at = k - q[0].length + q[0].lastIndexOf(q[1]);
      if (m[k] === '(' && /^\(\s*(?:\)|(?:const\s+)?(?:int|double|float|char|bool|string|long|list|vector|auto|[A-Z]\w*)\b\s*[<&*]?\s*[\w<&*])/.test(m.slice(k)) && /^\s*(?:const\s*)?[{;]/.test(m.slice(endOf(m, k) + 1)) && !it) { F.add(q[1]); break; }
      const o = N.get(q[1]) || []; o.push({ i: at, it: !!it, deep: deep || m[k] === '[' }); N.set(q[1], o);
      let d = 0; for (; k < m.length; k++) { if (OP[m[k]]) d++; else if (CL[m[k]]) { if (!d) break; d--; } else if (!d && (m[k] === ',' || m[k] === ';' || m[k] === ':')) break; } if (m[k] !== ',') break; k++; if (/^\s*(?:const\s+)?(?:std\s*::\s*)?\w+\s*(?:<[^;(){}]*>)?\s*[&*]*\s+[&*]*\w/.test(m.slice(k))) break; }
  }
  return { N, F, al };
}
// kraj bloka u kojem se vidi ime deklarirano na mjestu i
const scopeEnd = (m, i) => {
  let d = 0; for (let k = i - 1; k >= 0; k--) { const c = m[k]; if (c === ')' || c === ']' || c === '}') d++; else if (c === '(' && !d) { // zaglavlje petlje ili parametar
    const e = endOf(m, k); let b = e + 1; while (/\s/.test(m[b] || '')) b++; return m[b] === '{' ? endOf(m, b) : m.indexOf(';', b); } else if (c === '(' || c === '[') d--; else if (c === '{') { if (!d) return endOf(m, k); d--; } } return m.length; };
const isIt = (L, x) => new RegExp('^\\s*(?:std\\s*::\\s*)?(?:(' + L + ')\\s*(?:\\.|->)\\s*c?r?(?:begin|end|insert|erase|emplace|before_begin|insert_after|erase_after|emplace_after)\\s*\\(|(?:next|prev|find|find_if|find_if_not|min_element|max_element|lower_bound|upper_bound|begin|end)\\s*\\([\\s\\S]*?\\b(' + L + ')\\b)').exec(x);
// iteratori liste: { n, i (deklaracija), e (kraj vidljivosti), l (lista) }
function iters(m, N) {
  const lists = [...N].filter(([, o]) => o.some(x => !x.it)).map(x => x[0]), R = []; if (!lists.length) return R; const L = lists.map(x => x + '(?:\\s*\\[[^\\]]*\\])?').join('|');
  for (const [n, o] of N) for (const x of o) if (x.it) { const e = scopeEnd(m, x.i), a = new RegExp('(?<![\\w.])' + n + '\\s*=(?!=)([^;]*)', 'g'); a.lastIndex = x.i; let q, l = null; while (!l && (q = a.exec(m)) && q.index < e) { const z = isIt(L, q[1]); l = z && (z[1] || z[2]); } R.push({ n, i: x.i, e, l }); }
  for (let ch = true; ch; ) { ch = false;
    for (const x of m.matchAll(/\bauto\s+(\w+)\s*=\s*([^;]*)/g)) { const i = x.index + x[0].indexOf(x[1], 4); if (R.some(y => y.i === i)) continue; const z = isIt(L, x[2]), e = scopeEnd(m, i); let l = z && (z[1] || z[2]); if (!l) { const w = /^\s*(?:(?:std\s*::\s*)?(?:next|prev)\s*\(\s*)?(\w+)\s*[,);]?/.exec(x[2] + ';'), y = w && !/^\s*\w+\s*[.(\[+\-*/]/.test(x[2].replace(/^\s*(?:std\s*::\s*)?(?:next|prev)\s*\(/, '')) && R.find(y => y.n === w[1] && y.i < i && i <= y.e); l = y && y.l; } if (l) { R.push({ n: x[1], i, e, l }); ch = true; } }
  }
  return R;
}
const lc = (c, i) => { const p = c.slice(0, i).split('\n'); return { l: p.length, c: p[p.length - 1].length }; };
/* ---------- provjera ---------- */
function check(code) {
  if (!has(code)) return []; const m = maskL(code), { N } = names(m), E = [], put = (i, n, msg) => { const p = lc(code, i); E.push({ l: p.l, c: p.c, c2: p.c + n, msg }); };
  const FW = new Set(/\bforward_list\s*</.test(code) ? names(fl(mask(code).replace(/\blist(?=\s*<)/g, 'xxxx'))).N.keys() : []);
  const only = n => { const o = N.get(n); if (!o || o.some(x => x.it || x.deep)) return false; return !new RegExp('\\b(?!return\\b|else\\b)(?:int|double|float|char|bool|string|long|auto|vector\\s*<[^;(){}]*>)\\s*[&*]?\\s*(?:\\w+\\s*,\\s*)*' + n + '\\b').test(m.replace(/\blist\s*<[^;(){}]*>/g, '')); };
  for (const [n] of N) if (only(n)) {
    for (const x of m.matchAll(new RegExp('(?<![\\w.>])' + n + '\\s*\\[', 'g'))) { if (new RegExp('\\blist\\s*<[^;(){}]*>\\s*$').test(m.slice(0, x.index))) continue; put(x.index, n.length, (FW.has(n) ? 'forward_list' : 'list') + ' nema operator []: do elementa se dolazi iteratorom ili petljom.'); }
    for (const x of m.matchAll(new RegExp('\\b(?:stable_)?sort\\s*\\(\\s*' + n + '\\s*\\.\\s*r?begin\\s*\\(', 'g'))) put(x.index, x[0].indexOf('('), 'sort(begin, end) ne radi za list: napiši ' + n + '.sort().');
    for (const x of m.matchAll(new RegExp('(?<![\\w.>])' + n + '\\s*\\.\\s*(?:begin|end)\\s*\\(\\s*\\)\\s*[-+](?![-+>])', 'g'))) put(x.index, n.length, 'Iteratoru liste ne može se dodati broj: koristi next(' + n + '.begin(), n), prev ili advance.');
  }
  // naredbe kojih u toj vrsti liste nema
  const NO = { size: 'broji petljom ili s distance(#.begin(), #.end())', back: 'do zadnjeg se elementa dolazi petljom', push_back: 'koristi push_front ili insert_after', emplace_back: 'koristi emplace_front ili emplace_after', pop_back: 'koristi pop_front ili erase_after', insert: 'koristi insert_after', emplace: 'koristi emplace_after', erase: 'koristi erase_after', splice: 'koristi splice_after', rbegin: 'kroz nju se ide samo naprijed', rend: 'kroz nju se ide samo naprijed' };
  for (const [n] of N) if (only(n)) { const f = FW.has(n); for (const x of m.matchAll(new RegExp('(?<![\\w.>])' + n + '\\s*\\.\\s*(' + (f ? Object.keys(NO).join('|') : 'insert_after|erase_after|emplace_after|splice_after|before_begin') + ')\\s*\\(', 'g'))) put(x.index + x[0].lastIndexOf(x[1]), x[1].length, f ? 'forward_list nema ' + x[1] + '(): ' + NO[x[1]].replace(/#/g, n) + '.' : 'list nema ' + x[1] + '(): ta naredba postoji samo za forward_list.'); }
  for (const y of iters(m, N)) if (y.l && FW.has(y.l.replace(/\s*\[[\s\S]*$/, ''))) for (const x of m.slice(y.i, y.e).matchAll(new RegExp('--\\s*' + y.n + '\\b|(?<![\\w.*>])' + y.n + '\\s*--|\\bprev\\s*\\(\\s*' + y.n + '\\b', 'g'))) put(y.i + x.index, x[0].length, 'Kroz forward_list se ide samo naprijed: prethodni element pamti u drugom iteratoru (počni od before_begin()).');
  for (const y of iters(m, N)) for (const x of m.slice(y.i, y.e).matchAll(new RegExp('(?<![\\w.*>])' + y.n + '\\s*(?:[-+]=|[-+](?![-+=>])|[<>]=?(?![<>]))', 'g'))) if (!/<<\s*$/.test(m.slice(0, y.i + x.index))) put(y.i + x.index, y.n.length, /[<>]/.test(x[0]) ? 'Iteratori liste uspoređuju se samo s == i !=.' : 'Iteratoru liste ne može se dodati broj: koristi ++, --, next, prev ili advance.');
  return E.filter((e, i) => E.findIndex(x => x.l === e.l && x.c === e.c) === i).sort((a, b) => a.l - b.l || a.c - b.c);
}
function deref(code) {
  // vrijedi i za vector (ista duljina riječi čuva položaje)
  const mk = c => maskL(c).replace(/\bvector(?=\s*<)/g, 'list  '); if (!/\b(?:list|forward_list|vector)\s*</.test(code) || !/->|\(\s*\*/.test(code)) return code; let m = mk(code); const put = (a, b, t) => { code = code.slice(0, a) + t + code.slice(b); m = mk(code); };
  // metoda klase preko iteratora: it->getIme() → l[it - l.begin()].getIme()
  { const EL = new Map(); for (const x of m.matchAll(/\blist\s*<\s*([A-Za-z_]\w*)\s*>\s*[&*]?\s*(\w+(?:\s*,\s*\w+)*)/g)) for (const n of x[2].split(',')) EL.set(n.trim(), x[1]);
    const ed = []; for (const y of iters(m, names(m).N)) { const c = y.l && EL.get(y.l.replace(/\s*\[[\s\S]*$/, '')); if (!c || !new RegExp('\\b(?:class|struct)\\s+' + c + '\\b').test(m) || /^[^;]*\brbegin\b/.test(m.slice(y.i, y.e))) continue;
      for (const x of m.slice(y.i, y.e).matchAll(new RegExp('(?:(?<![\\w.>])' + y.n + '\\s*->|\\(\\s*\\*\\s*' + y.n + '\\s*\\)\\s*\\.)(?=\\s*\\w+\\s*\\()', 'g'))) ed.push([y.i + x.index, y.i + x.index + x[0].length, y.l + '[' + y.n + ' - ' + y.l + '.begin()].']); }
    for (const [p, q, t] of ed.sort((x, y) => y[0] - x[0])) put(p, q, t); }
  return code;
}
/* ---------- list → vector (za prijevod) ---------- */
function lower(code) {
  const bad = (msg, i) => { throw new Error(msg + (i === undefined ? '' : ' (redak ' + lc(code, i).l + ')')); };
  for (const e of check(code)) throw new Error(e.msg.replace(/\.$/, '') + ' (redak ' + e.l + ')');
  code = code.split('\n').map(l => l.replace(/^(\s*#\s*include\s*<\s*)forward_list/, '$1list')).join('\n'); { const q = mask(code), E = [...q.matchAll(/\bforward_list(?=\s*<)/g)].reverse(); for (const x of E) code = code.slice(0, x.index) + 'list' + code.slice(x.index + 12); }
  for (const x of mask(code).matchAll(/\blist\s*<\s*(\w+)\s*>/g)) if (new RegExp('~\\s*' + x[1] + '\\s*\\(|(?<![\\w~])' + x[1] + '\\s*\\(\\s*const\\s+' + x[1] + '\\s*&').test(code)) bad('Lista objekata klase ' + x[1] + ', koja ima destruktor ili konstruktor kopije, ne prevodi se: koristi list<' + x[1] + ' *>', x.index);
  let m = mask(code); const put = (a, b, t) => { code = code.slice(0, a) + t + code.slice(b); m = mask(code); };
  // it-- i it++ unutar poziva erase: l.erase(it++) → it = l.erase(it)
  const { N, F, al } = names(m); const lists = new Set([...N].filter(([, o]) => o.some(x => !x.it)).map(x => x[0])); const typ = [...al.keys()];
  const isL = r => { const t = r.replace(/\[[^\]]*\]/g, ''), n = (/(\w+)\s*$/.exec(t) || [])[1]; return lists.has(n); };
  // naredbe se obrađuju od kraja prema početku, pa mjesta ispred ostaju ista
  const M = [...m.matchAll(/(?:\.|->)\s*(push_front|emplace_front|pop_front|sort|reverse|remove|remove_if|unique|merge|splice|insert|emplace|erase|push_back|emplace_back|pop_back|resize|assign|swap|advance|insert_after|emplace_after|erase_after|splice_after)\s*\(/g)].map(x => x.index);
  const T0 = s => s.trim();
  for (const at of M.reverse()) {
    const x = /^(\.|->)\s*(\w+)\s*\(/.exec(m.slice(at)), f = x[2], a = recv(m, at), R = code.slice(a, at), r = x[1] === '->' ? '(*' + R + ')' : R; if (!isL(m.slice(a, at))) continue;
    const o = at + x[0].length - 1, z = endOf(m, o), A = args(m, o).map(([p, q]) => T0(code.slice(p, q))), sc = /^\s*;/.exec(m.slice(z + 1));
    let p = a; while (p > 0 && /\s/.test(m[p - 1])) p--; const pc = m[p - 1], bare = sc && (p === 0 || /[;{}]/.test(pc)), ctl = sc && !bare && (pc === ')' && /\b(?:if|while|for)\s*$/.test(m.slice(0, startOf(m, p - 1))) || /\b(?:else|do)$/.test(m.slice(0, p))), asg = sc && !bare && !ctl && /(?:^|[;{}])\s*(?:[\w:<>]+\s*[&*]?\s+)?(\w+)\s*=\s*$/.exec(m.slice(0, a)), stmt = bare || ctl;
    const beg = r + '.begin()', end = r + '.end()', I = iters(m, names(m).N).filter(y => y.i < a && a <= y.e && y.l && y.l.replace(/\s/g, '') === R.replace(/\s/g, ''));
    // iterator koji se i kasnije koristi
    const live = y => { const tail = z + 1, one = new RegExp('(?<![\\w.])' + y.n + '(?!\\w)(\\s*=(?!=))?', 'g'); one.lastIndex = tail; let q = one.exec(m); const nxt = q && q.index < y.e ? !q[1] : null; let lp = false; for (const w of m.slice(0, a).matchAll(/\b(?:for|while|do)\b/g)) { const h = w.index, u = /^(?:for|while)\s*\(/.exec(m.slice(h)); if (w[0] === 'do' && !/^do\s*\{/.test(m.slice(h))) continue; let hs = h, b = h + 2; if (u) { hs = h + u[0].length - 1; b = endOf(m, hs) + 1; } while (/\s/.test(m[b] || '')) b++; const le = m[b] === '{' ? endOf(m, b) : m.indexOf(';', b); if (le < a || b > a) continue; if (y.i > b) continue; // petlja u kojoj je iterator deklariran ne vraća njegovu vrijednost
        const s0 = w[0] === 'for' ? m.indexOf(';', hs) + 1 : hs; if (q && q.index < le) continue; one.lastIndex = s0; const k = one.exec(m); if (k && k.index < a && !k[1]) lp = true; } if (nxt === null) return lp; return nxt || lp; };
    const L = I.filter(live), done = (S, keep) => { S = S.filter(Boolean); const t = S.join(' '); if (keep) return t; put(a, z + 1 + sc[0].length, ctl && S.length > 1 ? '{ ' + t + ' }' : t); };
    const noVal = () => { if (!stmt) bad('list: vrijednost naredbe ' + f + ' unutar izraza se ne prevodi', a); }, fix = () => { if (L.length) bad('list: iterator ' + L[0].n + ' koristi se i nakon naredbe ' + f + ', a to se ne prevodi', a); };
    const ins = (pos, vals) => { // vals: [x] ili raspon
      const cnt = vals.length === 1 && !/^\{/.test(vals[0]) ? 1 : 0, S = [], shift = y => { if (!cnt) bad('list: iterator ' + y.n + ' koristi se i nakon umetanja više elemenata, a to se ne prevodi', a); return '++' + y.n + ';'; };
      const P = pos.replace(/\s/g, ''), begP = beg.replace(/\s/g, ''), endP = end.replace(/\s/g, ''); const pre = [], post = [];
      for (const y of L) { if (asg && y.n === asg[1]) continue; if (P === y.n || P === begP) post.push(shift(y)); else if (P !== endP) { if (!/^\w+$/.test(P)) bad('list: iterator ' + y.n + ' koristi se i nakon umetanja, a to se ne prevodi', a); pre.push('if (' + P + ' <= ' + y.n + ') ' + shift(y)); } }
      if (pre.length && post.length) pre.push(...post.splice(0)), S.length = 0;
      if (asg) { if (pre.length || post.length) { if (ctl) bad('list: umetanje se ne prevodi', a); put(z + 1 + sc[0].length, z + 1 + sc[0].length, ' ' + [...pre, ...post].join(' ')); } return; }
      if (!stmt) { if (pre.length || post.length) bad('list: umetanje unutar izraza se ne prevodi', a); return; }
      if (pre.length || post.length || !/^(?:insert)$/.test(f)) done([r + '.insert(' + pos + ', ' + vals.join(', ') + ');', ...pre, ...post]);
    };
    // iterator before_begin() je u prijevodu -1 i ne pomiče se s ostalima
    const bb = () => { const y = L.find(y => new RegExp('(?<![\\w.])' + y.n + '\\s*=(?!=)[^;]*before_begin').test(m.slice(y.i, y.e))); if (y) bad('forward_list: iterator ' + y.n + ' (before_begin) koristi se i nakon naredbe ' + f + ', a to se ne prevodi', a); };
    if (/^(?:push|emplace|pop)_front$/.test(f)) bb();
    if (/_after$/.test(f)) {
      const P = A[0], w = /^\w+$/.test(P), first = /\.\s*c?before_begin\s*\(\s*\)$/.test(P), Q = first ? beg : (w || /^[\w.]+\(\s*\)$/.test(P) ? P : '(' + P + ')') + ' + 1', O = L.filter(y => y.n !== P && !(asg && asg[1] === y.n)); if (O.length && first) bb();
      if (f === 'splice_after') { noVal(); if (A.length !== 2) bad('forward_list: splice_after s dijelom liste se ne prevodi', a); if (O.length) fix(); done([r + '.insert(' + Q + ', ' + A[1] + '.begin(), ' + A[1] + '.end());', A[1] + '.clear();']); continue; }
      const er = f === 'erase_after', V = f === 'emplace_after' && A.length !== 2 ? ['{' + A.slice(1).join(', ') + '}'] : A.slice(1), multi = er ? V.length > 0 : f === 'insert_after' && (V.length > 1 || /^\{/.test(V[0] || ''));
      if (multi && (O.length || !er && !stmt)) bad('forward_list: ' + f + ' s više elemenata ovdje se ne prevodi', a);
      if (O.length && (!first && !w || !stmt && !asg)) bad('forward_list: iterator ' + O[0].n + ' koristi se i nakon naredbe ' + f + ', a to se ne prevodi', a);
      const adj = O.map(y => (first ? '' : er ? 'if (' + Q + ' < ' + y.n + ') ' : 'if (' + P + ' < ' + y.n + ') ') + (er ? '--' : '++') + y.n + ';'), call = (er ? 'erase(' : 'insert(') + [Q, ...V].join(', ') + ')';
      if (stmt) done([...adj, r + '.' + call + ';']); else { put(at, z + 1, x[1] + call); if (adj.length) { const s0 = a - asg[0].replace(/^[;{}]?\s*/, '').length; put(s0, s0, adj.join(' ') + ' '); } } continue;
    }
    switch (f) {
      case 'push_front': case 'emplace_front': noVal(); ins(beg, [f === 'emplace_front' && A.length !== 1 ? '{' + A.join(', ') + '}' : A[0]].map((v, i) => v)); if (0) break; break;
      case 'insert': case 'emplace': if (f === 'emplace') { if (!stmt && !asg) bad('list: emplace unutar izraza se ne prevodi', a); if (asg) { put(at, z + 1, x[1] + 'insert(' + A[0] + ', ' + (A.length === 2 ? A[1] : '{' + A.slice(1).join(', ') + '}') + ')'); break; } } ins(A[0], f === 'emplace' && A.length !== 2 ? ['{' + A.slice(1).join(', ') + '}'] : A.slice(1)); break;
      case 'pop_front': noVal(); done([r + '.erase(' + beg + ');', ...L.map(y => '--' + y.n + ';')]); break;
      case 'erase': {
        const inc = /^(\w+)\s*(\+\+|--)$/.exec(A[0]); if (inc && A.length === 1) { noVal(); if (inc[2] === '--') { done([r + '.erase(' + inc[1] + ');', '--' + inc[1] + ';']); break; } done([inc[1] + ' = ' + r + '.erase(' + inc[1] + ');']); break; }
        const P = A[0].replace(/\s/g, ''), O = L.filter(y => y.n !== P && !(asg && asg[1] === y.n)); if (!O.length) break; if (A.length > 1 || !/^\w+$/.test(P) || !stmt && !asg) { if (P === beg.replace(/\s/g, '') && A.length === 1 && stmt) { done([r + '.erase(' + beg + ');', ...O.map(y => '--' + y.n + ';')]); break; } bad('list: iterator ' + O[0].n + ' koristi se i nakon brisanja, a to se ne prevodi', a); }
        const adj = O.map(y => 'if (' + P + ' < ' + y.n + ') --' + y.n + ';'); if (stmt) done([...adj, r + '.erase(' + P + ');']); else { const s0 = a - asg[0].replace(/^[;{}]?\s*/, '').length; put(s0, s0, adj.join(' ') + ' '); } break;
      }
      case 'sort': noVal(); fix(); done([A.length ? 'stable_sort(' + beg + ', ' + end + ', ' + A[0] + ');' : 'sort(' + beg + ', ' + end + ');']); break;
      case 'reverse': noVal(); fix(); done(['reverse(' + beg + ', ' + end + ');']); break;
      case 'remove': case 'remove_if': case 'unique': noVal(); fix(); if (f === 'unique' && A.length) bad('list: unique s funkcijom se ne prevodi', a); done([r + '.erase(' + f + '(' + [beg, end, ...A].join(', ') + '), ' + end + ');']); break;
      case 'merge': noVal(); fix(); done([r + '.insert(' + end + ', ' + A[0] + '.begin(), ' + A[0] + '.end());', A[0] + '.clear();', (A[1] ? 'stable_sort(' : 'sort(') + beg + ', ' + end + (A[1] ? ', ' + A[1] : '') + ');']); break;
      case 'splice': { noVal(); if (A[1] === R) bad('list: splice unutar iste liste se ne prevodi', a); if (A.length === 2) { const y = L.find(q => q.n === A[0]); if (L.some(q => q !== y)) fix(); done([y ? y.n + ' = ' + r + '.insert(' + A[0] + ', ' + A[1] + '.begin(), ' + A[1] + '.end());' : r + '.insert(' + A[0] + ', ' + A[1] + '.begin(), ' + A[1] + '.end());', ...(y ? ['advance(' + y.n + ', ' + A[1] + '.size());'] : []), A[1] + '.clear();']); } else if (A.length === 3) { const y = L.find(q => q.n === A[0]); if (L.some(q => q !== y)) fix(); done([r + '.insert(' + A[0] + ', *' + (/^\w+$/.test(A[2]) ? A[2] : '(' + A[2] + ')') + ');', ...(y ? ['++' + y.n + ';'] : []), A[1] + '.erase(' + A[2] + ');']); } else bad('list: splice s rasponom se ne prevodi', a); break; }
      case 'assign': case 'swap': case 'resize': if (f !== 'resize') fix(); break;
    }
  }
  code = deref(code).replace(/\.\s*c?before_begin\s*\(\s*\)/g, '.begin() - 1'); m = mask(code);
  // advance(it, n); → it += n;
  for (let q; (q = /\b(?:std\s*::\s*)?advance\s*\(/.exec(m)); ) { const o = q.index + q[0].length - 1, z = endOf(m, o), A = args(m, o).map(([u, v]) => T0(code.slice(u, v))); if (A.length !== 2) break; put(q.index, z + 1, /^-\s*\w+$/.test(A[1]) ? A[0] + ' -= ' + A[1].slice(1).trim() : A[0] + ' += ' + A[1]); }
  // tip i zaglavlje
  const hv = /#\s*include\s*<\s*vector\s*>/.test(code); code = code.replace(/^([ \t]*#\s*include\s*<\s*)list(\s*>)/gm, hv ? '' : '$1vector$2');
  m = mask(code); for (const x of [...m.matchAll(/\b(?:std\s*::\s*)?list(?=\s*<)/g)].reverse()) code = code.slice(0, x.index) + x[0].replace('list', 'vector') + code.slice(x.index + x[0].length);
  if (!/#\s*include\s*<\s*(?:algorithm|bits)/.test(code) && /\b(?:sort|stable_sort|reverse|remove|remove_if|unique)\s*\(/.test(mask(code))) code = code.replace(/^([ \t]*#\s*include\s*<\s*vector\s*>)/m, '$1\n#include <algorithm>');
  return code;
}
/* ---------- prijevod: izvorni zapis s listama pamti se za povratak u C++ ---------- */
if (self.ZTranslate && self.ZTranslate.translate) {
  const t0 = self.ZTranslate.translate, MEM = new Map(), nrm = s => String(s).replace(/\s+$/, ''), L0 = l => (l === 'ps' ? 'pseudo' : l), KL = self.ZKlase; if (KL && KL.forget) { const f = KL.forget; KL.forget = () => { f(); MEM.clear(); }; }
  self.ZTranslate.translate = Object.assign(function (code, F, G, ...r) {
    const a = L0(F), b = L0(G); if (a === b) return t0(code, F, G, ...r);
    let src = a === 'cpp' && has(String(code)) ? String(code) : a === 'cpp' && deref(String(code)) !== String(code) ? String(code) : MEM.get(a + '\u0001' + nrm(code)); if (src === undefined) return t0(code, F, G, ...r); if (b === 'cpp') return src;
    const t = t0(has(src) ? lower(src) : deref(src), 'cpp', G, ...r); if (MEM.size > 200) MEM.clear(); MEM.set(b + '\u0001' + nrm(t), src); return t;
  }, t0);
}
self.ZLis = { has, check, lower, deref };
})();
