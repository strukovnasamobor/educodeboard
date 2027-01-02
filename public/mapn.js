// EduCodeBoard: mapa i skup iz pseudokoda i C-a natrag u C++ (i preko C++-a u ostale jezike).
// Program se svodi na istu ugrađenu klasu kao u mapa.js, prevodi se u C++, a klasu zatim zamjenjuju map i set.
(function () {
'use strict';
const VK = self.ZVek, MA = self.ZMapa, MR = self.ZMapR; if (!VK || !MA || !MR) return;
const { mask, args, endOf, startOf, recv } = VK, { MErr, lineAt } = MA;
const ID = '(?<![\\p{L}\\p{N}_])', IE = '(?![\\p{L}\\p{N}_])', NM = '[\\p{L}_][\\p{L}\\p{N}_]*', esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), RX = (s, f = 'gu') => new RegExp(s, f);
const T1 = t => { const x = t.toLowerCase(); return /^znakovi$/.test(x) ? 'string' : /^znak$/.test(x) ? 'char' : /^logi[čc]ki$/.test(x) ? 'bool' : /^cijeli$/.test(x) ? 'int' : /^(?:decimalni|realni)$/.test(x) ? 'double' : /cijeli$/.test(x) ? 'long' : t; };
const OPS = ['size', 'has', 'get', 'at', 'ref', 'set', 'add', 'del', 'clear', 'key', 'val', 'vref', 'vset', 'first', 'last'];
const opis = (V, mp, un, ds, k, v, enN, clsN) => { const kind = (un ? 'unordered_' : '') + (mp ? 'map' : 'set'); return { V, kind, mp, un, ds, k: T1(k), v: mp ? T1(v) : null, tk: null, tv: null, obj: mp && !MA.BASE.test(T1(v)) && !/\*$/.test(v) && !enN.has(v), cls: mp && clsN.has(v.replace(/\s*\*$/, '')), text: V }; };

/* ---------- pseudokod ---------- */
// ugrađena klasa s praznim naredbama: služi samo za tipove, u gotovom prijevodu je nema
function klasaP(d, i, K, W) {
  const s = d.k === 'string', x = (s ? 'konstanta ' : '') + K + ' x', y = !d.mp ? '' : d.obj ? 'konstanta ' + W + ' &y' : (d.v === 'string' ? 'konstanta ' : '') + W + ' y', O = [], M = (n, t, p, b, c) => O.push('', '    javna ' + (c ? 'konstantna ' : '') + 'funkcija ' + (t ? t + ' ' : '') + 'zb' + n + '_' + i + '(' + p + ')', '    {', ...b.map(q => '        ' + q), '    }'), R = d.obj ? 'konstanta ' + W + ' &' : W + ' ';
  const r = (n, t, p, b, c) => { O.push('', '    javna ' + (c ? 'konstantna ' : '') + 'funkcija ' + t + 'zb' + n + '_' + i + '(' + p + ')', '    {', '        ' + b, '    }'); };
  M('size', 'cijeli', '', ['vrati duljina(k);'], 1); M('has', 'logički', x, ['vrati k[0] == x;'], 1); M('key', K, 'cijeli i', ['vrati k[i];'], 1); M('first', K, '', ['vrati k[0];'], 1); M('last', K, '', ['vrati k[0];'], 1);
  M('add', 'logički', d.mp ? x + ', ' + y : x, ['k.dodaj(x);', ...(d.mp ? ['v.dodaj(y);'] : []), 'vrati istina;']); M('del', 'logički', x, ['k.isprazni();', ...(d.mp ? ['v.isprazni();'] : []), 'vrati istina;']); M('clear', '', '', ['k.isprazni();', ...(d.mp ? ['v.isprazni();'] : [])]);
  if (d.mp) { if (!d.obj) M('get', W, x, ['vrati v[0];'], 1); r('at', R, x, 'vrati v[0];', 1); r('val', R, 'cijeli i', 'vrati v[i];', 1); if (d.obj) { r('ref', W + ' &', x, 'vrati v[0];'); r('vref', W + ' &', 'cijeli i', 'vrati v[i];'); } M('set', '', x + ', ' + y, ['k.dodaj(x);', 'v.dodaj(y);']); M('vset', '', 'cijeli i, ' + y, ['v[i] = y;']); }
  return ['klasa ' + d.V, '{', '    privatni vektor<' + K + '> k;', ...(d.mp ? ['    privatni vektor<' + W + '> v;'] : []), ...O, '}', ''].map(q => q.replace(/\* (?=[xy]\b|zb)/g, '*'));
}
function izPs(src) {
  let T; try { T = MR.types(src); } catch (e) { throw new MErr(e.message.replace(/ \(redak (\d+)\)$/, ''), +(/redak (\d+)\)$/.exec(e.message) || [])[1] || 0); }
  let code = T.code, m = mask(code); const L0 = [...T.DS.values()], fail = (i, t) => { throw new MErr(t, lineAt(code, i)); };
  const clsN = new Set([...m.matchAll(RX(ID + '(?:klasa|struktura)\\s+(' + NM + ')', 'giu'))].map(x => x[1])), DS = new Map(), NN = new Map(), W = new Map(), used = new Set(m.match(RX(NM)) || []);
  for (const d of L0) { let v = d.v; if (d.mp) v = v.replace(/zbm\d+_+/g, w => NN.get(w) || w); let V = (d.rd ? 'u' : '') + (d.mp ? 'map_' : 'set_') + MA.nmT(T1(d.k)) + (d.mp ? '_' + MA.nmT(T1(v)) : '') + (d.ds ? '_silazno' : ''); while (used.has(V) || DS.has(V)) V += '_'; NN.set(d.V, V); const e = opis(V, d.mp, !!d.rd, d.ds, d.k, v || '', new Set(), clsN); if (d.mp && [...NN.values()].includes(v)) e.obj = true; W.set(V, [d.k, v]); DS.set(V, e); }
  code = code.replace(/zbm\d+_+/g, w => NN.get(w) || w); m = mask(code); const IX = [...DS.keys()], D2 = new Map([...DS].map(([V, d]) => [V, { ...d, v: W.get(V)[1], k: W.get(V)[0] }]));
  // m = {{…}, …} i mapa<…> m = {{…}, …}
  for (let g = 0; g < 200; g++) { const Q = MR.typer(m, D2), x = [...m.matchAll(/=\s*\{/g)].find(x => { const t = m.slice(0, x.index).match(RX('(' + NM + '(?:\\s*\\.\\s*' + NM + ')*)\\s*$', 'u')); return t && D2.has(x.t = Q.ty(x.r = t[1], x.index)); }); if (!x) break; const d = DS.get(x.t), o = x.index + x[0].length - 1, z = endOf(m, o), A = args(m, o), i = IX.indexOf(x.t), e = x.index - m.slice(0, x.index).match(/\s*$/)[0].length, ls = m.lastIndexOf('\n', e) + 1, ind = m.slice(ls).match(/^[ \t]*/)[0], dc = RX(ID + esc(x.t) + '\\s+' + esc(x.r) + '\\s*$', 'u').test(m.slice(ls, e)); const B = A.map(a => { if (!d.mp) return x.r + '.zbadd_' + i + '(' + code.slice(...a) + ');'; const p = args(m, a[0]); if (m[a[0]] !== '{' || p.length !== 2) fail(a[0], 'element mape se zadaje kao {ključ, vrijednost}'); return x.r + '.zbset_' + i + '(' + p.map(q => code.slice(...q)).join(', ') + ');'; }), q = (m.slice(z + 1).match(/^\s*;/) || [''])[0].length; code = code.slice(0, dc ? e : e - x.r.length) + [...(dc ? [';'] : [x.r + '.zbclear_' + i + '();']), ...B].join('\n' + ind) + code.slice(z + 1 + q); m = mask(code); }
  for (let x, g = 0; g < 100 && (x = RX('(^|\\n)([ \\t]*)(za\\s+svaki\\s+(?:znak\\s+)?' + NM + '\\s+u\\s+)"', 'iu').exec(m)); g++) { const o = x.index + x[0].length - 1, z = m.indexOf('"', o + 1); if (z < 0) break; let n = 'tekst', k = 2; while (used.has(n)) n = 'tekst' + k++; used.add(n); code = code.slice(0, x.index) + x[1] + x[2] + 'znakovi ' + n + ' = ' + code.slice(o, z + 1) + ';\n' + x[2] + x[3] + n + code.slice(z + 1); m = mask(code); }
  const Q = MR.typer(m, D2), E = [], add = (a, z, t) => E.push([a, z, t, E.length]), low = (a, z) => { let r = code.slice(a, z); for (const [p, q, t] of E.filter(e => e[0] >= a && e[1] <= z).sort((p, q) => q[0] - p[0] || q[1] - p[1] || q[3] - p[3])) r = r.slice(0, p - a) + t + r.slice(q - a); return r; };
  const stEnd = i => { let d = 0; for (let k = i; k < m.length; k++) { const h = m[k]; if ('([{'.includes(h)) d++; else if (')]}'.includes(h)) { if (--d < 0) return k; } else if (!d && (h === ';' || h === '\n')) return k; } return m.length; };
  const wrap = (t, op) => { const y = mask(t); let d = 0; for (let k = 1; k < y.length; k++) { if ('([{'.includes(y[k])) d++; else if (')]}'.includes(y[k])) d--; else if (!d && (op !== '+' && /[-+]/.test(y[k]) || /[<>=]/.test(y[k]))) return '(' + t + ')'; } return t; };
  const ST = i => /(?:^|[;{}\n]|onda|činiti|ciniti|inače|inace)\s*$/iu.test(m.slice(Math.max(0, i - 80), i)), KON = (() => { const L = []; for (const x of m.matchAll(RX(ID + 'konstantna\\s+[^\\n{]*funkcija[^{]*\\{|funkcija\\s+konstantna[^{]*\\{', 'giu'))) { const o = x.index + x[0].length - 1; L.push([o, endOf(m, o)]); } return L; })();
  const jeK = (r, i) => { const n = (r.match(RX('^(?:(?:this|ovaj)\\s*\\.\\s*)?(' + NM + ')', 'iu')) || [])[1]; if (!n) return false; const V = Q.Q.V.filter(v => v.n === n && (v.at || i >= v.a && i <= v.z)).sort((a, b) => b.a - a.a)[0]; if (!V) return false; if (V.at) return KON.some(k => i > k[0] && i < k[1]); return RX(ID + 'konstanta\\s+' + esc(V.t) + '\\s*&?\\s*' + esc(n) + IE, 'iu').test(m.slice(V.a, V.a + 600).split('{')[0]); };
  const CM = /^(?:duljina|prvi|zadnji|sadrži|sadrzi)$/i;
  const cst = (t, n) => { if (!n) return false; if (/^vektor/i.test(t) || DS.has(t)) return CM.test(n); return RX('konstantna\\s+[^\\n{]*' + esc(n) + '\\s*\\(', 'iu').test(m); };
  // pristup vrijednosti: a..z je zapis (m[k] ili p.vrijednost); f(oblik) daje početak poziva metode
  const pristup = (a, z, d, i, pre, k0, k1, rd) => {
    // pre('set') = 'm.zbset_0(' ; ključ je code[k0..k1) ili gotov tekst
    const aft = m.slice(z), bef = m.slice(0, a), key = k0 === null ? k1 : null; let y;
    const put = (op, end) => { if (key !== null) add(a, z, pre(op) + key + end); else { add(a + k0[2], k0[0], pre(op)); add(k0[1], z, end); } };
    if ((y = /^\s*(\+=|-=|\*=|\/=|%=|=(?!=))[ \t]*/.exec(aft)) && ST(a)) { const s = z + y[0].length, e = stEnd(s), op = y[1]; if (op === '=') { if (key !== null) add(a, s, pre('set') + key + ', '); else { add(a + k0[2], k0[0], pre('set')); add(k0[1], s, ', '); } LATE.push([e - (code.slice(s, e).match(/\s*$/)[0].length), ')']); } else CMP.push({ a, z, s, e, op: op[0], pre, k0, key, rd }); return; }
    if ((y = /^\s*(\+\+|--)/.exec(aft)) && ST(a)) { CMP.push({ a, z, s: null, e: z + y[0].length, op: y[1][0], pre, k0, key, rd }); return; }
    if (/(?:unos|ulaz)\s*$/iu.test(bef)) fail(a, 'vrijednost mape najprije učitaj u varijablu, pa je spremi u mapu');
    const mt = /^\s*(?:\.\s*([\p{L}_][\p{L}\p{N}_]*)|\[)/u.exec(aft); put(d.obj && mt && !cst(d.v, mt[1]) ? 'ref' : jeK(code.slice(a, k0 ? a + k0[2] : a), a) ? 'at' : d.obj && rd === 'get' ? 'ref' : rd, ')');
  }, LATE = [], CMP = [];
  // naredbe
  for (const x of m.matchAll(RX('\\.\\s*(' + NM + ')\\s*\\('))) {
    if (/^zb/.test(x[1])) continue; const a = recv(m, x.index), V = Q.ty(code.slice(a, x.index), a), d = D2.get(V); if (!d) continue; const n = MR.MET[x[1]] || MR.MET[x[1].toLowerCase()], o = x.index + x[0].length - 1, A = args(m, o), F = { has: 1, del: 1, add: d.mp ? 2 : 1, clear: 0, first: 0, last: 0, size: 0 };
    if (!n) fail(a, (d.mp ? 'mapa' : 'skup') + ' nema naredbu ' + x[1]); if (A.length !== F[n]) fail(a, x[1] + ' nad ' + (d.mp ? 'mapom' : 'skupom') + ' ima pogrešan broj vrijednosti'); add(x.index + x[0].indexOf(x[1]), o, 'zb' + n + '_' + IX.indexOf(V));
  }
  for (const x of m.matchAll(RX(ID + 'duljina\\s*\\(', 'giu'))) { const o = x.index + x[0].length - 1, A = args(m, o); if (A.length !== 1) continue; const V = Q.ty(code.slice(...A[0]), x.index); if (D2.has(V)) { add(x.index, A[0][0], ''); add(A[0][1], endOf(m, o) + 1, '.zbsize_' + IX.indexOf(V) + '()'); } }
  // petlje i p.ključ, p.vrijednost
  const LP = Q.LP.map(l => { const y = RX('^za\\s+svaki\\s+(?:[^\\n{]*?[\\s&])?' + esc(l.n) + '\\s+(?:u|iz)\\s+', 'iu').exec(l.x[0]), s = l.x.index + y[0].length; return { ...l, V: DV(l), I: (l.rev ? 'zbr_' : 'zbi_') + l.n, s, e: s + l.e.length }; });
  function DV(l) { for (const [V, d] of D2) if (d === l.d) return V; return ''; }
  const inL = (l, i) => i >= l.b && i <= l.z, REF = [];
  for (const l of LP) { const i = IX.indexOf(l.V), B = m.slice(l.b, l.z + 1), sh = LP.filter(q => q !== l && q.n === l.n && q.b >= l.b && q.z <= l.z); void i; for (const p of B.matchAll(RX(ID + '(?<!\\.\\s*)' + esc(l.n) + IE + (l.d.mp ? '\\s*\\.\\s*(klju[čc]|vrijednost)' + IE : ''), 'giu'))) { const a = l.b + p.index; if (sh.some(q => inL(q, a))) continue; REF.push([a, a + p[0].length, l, p[1]]); } }
  // indeksi, od unutarnjih prema vanjskima
  const IND = []; for (const x of m.matchAll(/\[/g)) { const e = x.index - m.slice(0, x.index).match(/\s*$/)[0].length; if (!/[\p{L}\p{N}_)\]]/u.test(m[e - 1] || '')) continue; const a = recv(m, e), V = Q.ty(code.slice(a, e), a); if (!D2.has(V)) continue; if (!D2.get(V).mp) fail(a, 'skup nema operator []'); IND.push([a, e, x.index, endOf(m, x.index), V]); }
  const LB = l => low(l.s, l.e);
  for (const l of LP.sort((p, q) => p.s - q.s)) { l.E = null; }
  const refOf = l => { if (l.E === null) { for (const r of REF) if (r[0] >= l.s && r[1] <= l.e) doRef(r); for (const x of IND) if (x[0] >= l.s && x[3] < l.e) doInd(x); l.E = LB(l); } return l.E; }, seen = new Set();
  function doRef(r) { if (seen.has(r)) return; seen.add(r); const [a, z, l, f] = r, i = IX.indexOf(l.V), E0 = refOf(l), pre = op => E0 + '.zb' + op + '_' + i + '('; if (!l.d.mp || /^k/i.test(f)) add(a, z, pre('key') + l.I + ')'); else { const d = D2.get(l.V); pristup(a, z, { ...d, obj: DS.get(l.V).obj }, i, op => pre({ set: 'vset', ref: 'vref', get: 'val', val: 'val', at: 'val' }[op]), null, l.I, 'val'); } }
  function doInd(x) { if (seen.has(x)) return; seen.add(x); const [a, e, o, z, V] = x, i = IX.indexOf(V); pristup(a, z + 1, { ...D2.get(V), obj: DS.get(V).obj }, i, op => '.zb' + op + '_' + i + '(', [o + 1, z, e - a], null, 'get'); }
  for (const l of LP) refOf(l); for (const r of REF) doRef(r); for (const x of IND) doInd(x);
  for (const [p, t] of LATE) add(p, p, t);
  for (const c of CMP) { const pr = c.pre, K = c.key !== null ? c.key : low(c.k0[0], c.k0[1]), R = c.key !== null ? '' : low(c.a, c.a + c.k0[2]), rh = c.s === null ? '1' : wrap(low(c.s, c.e).trimEnd(), c.op), t = R + pr('set') + K + ', ' + R + pr(c.rd) + K + ') ' + c.op + ' ' + rh + ')', e = c.s === null ? c.e : c.e - code.slice(c.s, c.e).match(/\s*$/)[0].length; for (let k = E.length - 1; k >= 0; k--) if (E[k][0] >= c.a && E[k][1] <= e) E.splice(k, 1); add(c.a, e, t); }
  for (const l of LP) { const i = IX.indexOf(l.V); for (let k = E.length - 1; k >= 0; k--) if (E[k][0] >= l.x.index && E[k][1] <= l.e) E.splice(k, 1); const h = l.x[0].match(/(?:činiti|ciniti|čini|cini)$/iu)[0]; add(l.x.index, l.x.index + l.x[0].length, 'za ' + l.I + ' = 0 do ' + l.E + '.zbsize_' + i + '() - 1 ' + h); }
  code = low(0, code.length);
  // {"Ana", 15} kao vrijednost strukture → pomoćna varijabla
  for (let g = 1; g < 500; g++) { m = mask(code); let h = null; for (const x of m.matchAll(/\.zb(?:set|add|vset)_(\d+)\(/g)) { const o = x.index + x[0].length - 1, A = args(m, o), a = A[1]; if (a && m[a[0]] === '{') { h = [a, DS.get(IX[+x[1]])]; break; } } if (!h) break; const [a, d] = h, ls = m.lastIndexOf('\n', a[0]) + 1, ind = code.slice(ls).match(/^[ \t]*/)[0], n = 'zbs' + g; if (!d.obj) fail(a[0], 'vrijednost u vitičastim zagradama se ne prevodi'); const t = code.slice(...a); code = code.slice(0, ls) + ind + d.v + ' ' + n + ' = ' + t + ';\n' + code.slice(ls, a[0]) + n + code.slice(a[1]); }
  // za svaki x u m[k] nad vektorom iz mape → brojač
  for (let g = 0; g < 200; g++) { m = mask(code); let h = null; for (const x of m.matchAll(RX(ID + 'za\\s+svaki\\s+(?:[^\\n{]*?[\\s&])?(' + NM + ')\\s+(?:u|iz)\\s+([^\\n{]*?\\.zb(?:val|vref|ref|at|get)_(\\d+)\\([^\\n{]*\\))\\s+(činiti|ciniti|čini|cini)' + IE, 'giu'))) { const d = DS.get(IX[+x[3]]), y = d && /^vektor\s*<([^]*)>$/i.exec(d.v); if (y && startOf(m, x.index + x[0].lastIndexOf(')')) > x.index) { h = { x, t: y[1].trim() }; break; } } if (!h) break; const { x, t } = h; let b = x.index + x[0].length; while (/\s/.test(m[b] || '')) b++; const br = m[b] === '{', z = br ? endOf(m, b) : stEnd2(b), ind = code.slice(code.lastIndexOf('\n', x.index) + 1).match(/^[ \t]*/)[0], J = 'zbj' + (g || ''), E2 = code.slice(x.index + x[0].indexOf(x[2]), x.index + x[0].indexOf(x[2]) + x[2].length), rf = /&\s*$/.test(x[0].slice(0, x[0].indexOf(x[1] + ' ')).trimEnd()); code = code.slice(0, x.index) + 'za ' + J + ' = 0 do duljina(' + E2 + ') - 1 ' + x[4] + '\n' + ind + '{\n' + ind + '    ' + t + ' ' + (rf ? '&' : '') + x[1] + ' = ' + E2 + '[' + J + '];' + (br ? code.slice(b + 1, z + 1) : '\n' + ind + '    ' + code.slice(b, z + 1) + '\n' + ind + '}') + code.slice(z + 1); }
  function stEnd2(i) { const y = m.indexOf('\n', i); return (y < 0 ? m.length : y) - 1; }
  // klase stoje ispred prve upotrebe
  for (const V of IX.slice().reverse()) { m = mask(code); const x = RX(ID + esc(V) + IE, 'u').exec(m); if (!x) continue; let d = 0, s = 0, B = false; for (let k = 0; k <= x.index && !B; k++) { if (m[k] === '{' || m[k] === '(') d++; else if (m[k] === '}' || m[k] === ')') d--; if (k === 0 || m[k - 1] === '\n') { B = !d && /^\s*(?:početak|pocetak)(?!\p{L})/iu.test(m.slice(k, k + 40)); if (!d && /^\s*(?:klasa|struktura|funkcija|predložak|predlozak|početak|pocetak|konstant|statičk|mapa|skup|map_|set_)/iu.test(m.slice(k, k + 40))) s = k; } } code = code.slice(0, s) + klasaP(DS.get(V), IX.indexOf(V), ...W.get(V)).join('\n') + '\n' + code.slice(s); }
  return { code, DS };
}

/* ---------- C ---------- */
const HR = { velicina: 'size', ima: 'has', citaj: 'get', element: 'ref', dohvati: 'at', postavi: 'set', dodaj: 'add', izbaci: 'del', isprazni: 'clear', kljuc: 'key', vrijednost: 'val', vrijednost_ref: 'vref', promijeni: 'vset', prvi: 'first', zadnji: 'last', mjesto: 'pos' };
const CS = m => [...m.matchAll(/typedef\s+struct\s+_((u?)(map|set)_\w+?)\s*\{([^{}]*)\}\s*\1\s*;/g)].filter(x => /_private_k\s*;/.test(x[4]) && (x[3] === 'set' || /_private_v\s*;/.test(x[4])));
function izC(src) {
  const m = mask(src), L = CS(m), DS = new Map(), IX = L.map(x => x[1]), ALT = IX.map(esc).join('|'), clsN = new Set([...m.matchAll(/typedef\s+struct\s+_(\w+)/g)].map(x => x[1])); let code = src;
  // tijela funkcija ugrađene klase nisu potrebna
  { const E = []; for (const x of m.matchAll(RX('(?:^|\\n)([^\\n;{}()]*?)_(' + ALT + ')_(' + Object.keys(HR).join('|') + ')\\(([^{};]*)\\)[^\\n{;]*\\s*\\{', 'gu'))) { const o = x.index + x[0].length - 1, z = endOf(m, o), t = x[1].trim(), mp = /^u?map/.test(x[2]), g = mp && /^(?:citaj|element|dohvati|vrijednost|vrijednost_ref)$/.test(x[3]) ? '_private_v' : '_private_k', ref = /\/\*\s*referenca/.test(src.slice(x.index, o)); if (x[3] === 'mjesto') { E.push([x.index + (x[0][0] === '\n' ? 1 : 0), z + 1, '']); continue; } E.push([o + 1, z, t === 'void' ? '\n' : /^bool$/.test(t) ? '\n    return true;\n' : x[3] === 'velicina' ? '\n    return _this->_private_k.n;\n' : '\n    return ' + (ref ? '&' : '') + '_this->' + g + '.a[0];\n']); } for (const [a, z, t] of E.reverse()) code = code.slice(0, a) + t + code.slice(z); }
  if (0)
  // pomoćne funkcije vektora koje sad više nitko ne poziva
  for (let g = 0; g < 200; g++) { const y = mask(code), x = [...y.matchAll(/(?:^|\n)[^\n;{}()]*?\b(vector_\w+)\([^{};]*\)\s*\{/g)].find(x => (y.match(new RegExp('\\b' + x[1] + '\\b', 'g')) || []).length === (y.slice(x.index, endOf(y, x.index + x[0].length - 1)).match(new RegExp('\\b' + x[1] + '\\b', 'g')) || []).length); if (!x) break; code = code.slice(0, x.index) + code.slice(endOf(y, x.index + x[0].length - 1) + 1); }
  code = code.replace(RX(ID + '_(' + ALT + ')_(' + Object.keys(HR).sort((a, b) => b.length - a.length).join('|') + ')' + IE, 'gu'), (w, V, n) => '_' + V + '_zb' + HR[n] + '_' + IX.indexOf(V));
  for (const x of L) { const V = x[1], T = f => { const y = x[4].match(new RegExp('_vector_(\\w+)\\s+_private_' + f + '\\s*;')); return y ? y[1] : ''; }, k = T('k'), vt = x[3] === 'map' ? T('v') : '', v = /^vector_/.test(vt) ? 'vector<' + vt.slice(7) + '>' : vt.replace(/_p$/, ' *'); const d = opis(V, x[3] === 'map', !!x[2], /_silazno_*$/.test(V), k, v, new Set(), clsN); DS.set(V, d); }
  return { code, DS };
}
const NA = { pseudo: { has: MR.has, low: izPs }, c: { has: c => /_private_k\s*;/.test(c) && CS(mask(c)).length > 0, low: izC } };
MA.natrag = NA;
})();
