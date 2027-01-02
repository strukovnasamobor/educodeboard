// EduCodeBoard: mapa i skup u pseudokodu za izvođenje. Naredbe nad mapom i skupom zapisuju se kao u C++-u (retci ostaju isti).
(function () {
'use strict';
const VK = self.ZVek; if (!VK) return;
const { mask, args, endOf, startOf, recv } = VK;
const ID = '(?<![\\p{L}\\p{N}_])', IE = '(?![\\p{L}\\p{N}_])', NM = '[\\p{L}_][\\p{L}\\p{N}_]*', esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), RX = (s, f = 'gu') => new RegExp(s, f);
const TR = RX(ID + '(mapa|skup)\\s*<', 'u'), lineAt = (c, i) => c.slice(0, i).split('\n').length;
const own = m => RX(ID + '(?:klasa|struktura)\\s+(?:mapa|skup)' + IE, 'u').test(m);
const has = c => { if (!TR.test(c)) return false; const m = mask(c); return TR.test(m) && !own(m); };
const fail = (code, i, t) => { const e = new Error(t + ' (redak ' + lineAt(code, i) + ')'); e.izn = true; e.dyn = true; throw e; };
const closeT = (m, i) => { let d = 0; for (let k = i; k < m.length; k++) { if (m[k] === '<') d++; else if (m[k] === '>') { if (!--d) return k; } else if (/[;{}\n]/.test(m[k])) return -1; } return -1; };
const tsplit = t => { const A = []; let d = 0, c = ''; for (const h of t) { if (h === '<') d++; else if (h === '>') d--; if (h === ',' && !d) { A.push(c.trim()); c = ''; } else c += h; } if (c.trim()) A.push(c.trim()); return A; };
const BT = /^(?:(?:pozitivni|mali|veliki)\s+)*(?:cijeli|decimalni|realni|znak|znakovi|logički|logicki)$/i;
// nazivi naredbi (s kvačicama i bez njih)
const MET = { 'sadrži': 'has', sadrzi: 'has', izbaci: 'del', dodaj: 'add', isprazni: 'clear', prvi: 'first', zadnji: 'last', duljina: 'size' };
/* tipovi: mapa<…> i skup<…> → jedno ime; vraća { code, DS, ty } */
function types(src) {
  let code = src, m = mask(code); const DS = new Map(), user = new Set(m.match(RX(NM)) || []); const cut = (a, z, t) => { code = code.slice(0, a) + t + code.slice(z); m = mask(code); };
  for (let g = 0; g < 500; g++) {
    const L = [...m.matchAll(RX(ID + '(mapa|skup)\\s*<', 'gu'))]; if (!L.length) break; const x = L.pop(), e = closeT(m, x.index + x[0].length - 1), mp = /^mapa$/.test(x[1]); if (e < 0) fail(code, x.index, 'nedovršen tip ' + x[1] + ': ' + (mp ? 'mapa<znakovi, cijeli>' : 'skup<cijeli>'));
    const A = tsplit(code.slice(x.index + x[0].length, e)); const rd = mp && A.length === 3 && /^redom$/i.test(A[2]); if (rd) A.pop(); const dz = A.length === (mp ? 3 : 2) && /^silazno$/i.test(A[A.length - 1]); if (dz) A.pop(); if (A.length !== (mp ? 2 : 1)) fail(code, x.index, mp ? 'mapa traži tip ključa i tip vrijednosti: mapa<znakovi, cijeli>' : 'skup traži jedan tip: skup<cijeli>');
    if (!BT.test(A[0])) fail(code, x.index, (mp ? 'ključ mape' : 'element skupa') + ' ne može biti tipa ' + (DS.get(A[0]) || { text: A[0] }).text + ': mogući su brojevi, znak i znakovi');
    const k = A[0], v = mp ? A[1].replace(/\s*\*\s*$/, ' *') : null; let V = [...DS.values()].find(d => d.mp === mp && d.k === k && d.v === v && d.ds === dz && d.rd === rd); if (!V) { let n = 'zbm' + DS.size + '_'; while (user.has(n)) n += '_'; V = { V: n, mp, k, v, ds: dz, rd, kind: mp ? 'mapa' : 'skup', text: (mp ? 'mapa' : 'skup') + '<' + k + (mp ? ', ' + (DS.get(v) ? DS.get(v).text   : v) : '') + (dz ? ', silazno' : rd ? ', redom' : '') + '>' }; DS.set(n, V); } cut(x.index, e + 1, V.V);
  }
  return { code, DS };
}
// tip izraza: m, this.m, f(x), m[k], p.vrijednost
function typer(m, DS) {
  const Q = VK.names(m, new Set(DS.keys()), 'pseudo'), LP = []; const KW = '(?:činiti|ciniti|čini|cini)';
  const ty = (r, i) => {
    let x = r.trim(), y; while (/^\(/.test(x) && endOf(x, 0) === x.length - 1) x = x.slice(1, -1).replace(/^\s*\*/, '').trim(); if (/\]$/.test(x)) { const t = ty(x.slice(0, startOf(x, x.length - 1)), i), d = DS.get(t); return d ? d.v : ''; }
    if ((y = /^([\p{L}_][\p{L}\p{N}_]*)\s*\.\s*(vrijednost|klju[čc])$/iu.exec(x))) { const l = LP.filter(l => l.n === y[1] && i >= l.a && i <= l.z).pop(); if (l && l.d.mp) return /^v/i.test(y[2]) ? l.d.v : l.d.k; } return Q.ty(x, i);
  };
  for (const x of m.matchAll(RX(ID + 'za\\s+svaki\\s+(?:[^\\n{]*?[\\s&])?(' + NM + ')\\s+(?:u|iz)\\s+([^\\n{]*?)\\s+' + KW, 'giu'))) { const sl = /\s+silazno\s*$/iu.exec(x[2]); if (sl) x[2] = x[2].slice(0, sl.index); const d = DS.get(ty(x[2], x.index)); if (!d) continue; let b = x.index + x[0].length; while (/\s/.test(m[b] || '')) b++; const z = m[b] === '{' ? endOf(m, b) : (m.indexOf('\n', b) + 1 || m.length + 1) - 1; LP.push({ n: x[1], a: x.index, z, d, x, e: x[2], b, rev: !!sl }); }
  return { ty, LP, Q };
}
function run(src) {
  const T = types(src), DS = T.DS; let code = T.code, m = mask(code), Q = typer(m, DS); const cut = (a, z, t) => { code = code.slice(0, a) + t + code.slice(z); m = mask(code); Q = typer(m, DS); };
  // petlje: p.ključ i p.vrijednost; … u m silazno činiti
  const E = []; for (const l of Q.LP) if (l.rev) { const a = l.x.index + l.x[0].search(RX('(?<=(?:^|\\s)(?:u|iz)\\s+)' + esc(l.e.trim()) + '\\s+silazno', 'iu')), e = a + l.e.trim().length, z = e + /^\s+silazno/iu.exec(m.slice(e))[0].length, d = l.d, x = code.slice(a, e); if (!/^[\p{L}\p{N}_.]+$/u.test(x)) fail(src, src.split('\n').slice(0, lineAt(code, a) - 1).join('\n').length + 1, 'silazno se piše uz varijablu: za svaki ' + l.n + ' u m silazno činiti'); E.push([a, z, (d.mp ? 'map' : 'set') + '<' + d.k + (d.mp ? ', ' + d.v : '') + (d.ds ? '' : ', greater<' + d.k + '>') + '>(' + x + '.begin(), ' + x + '.end())']); }
  for (const l of Q.LP) if (l.d.mp) { const B = m.slice(l.b, l.z + 1), P = [...B.matchAll(RX(ID + esc(l.n) + '\\s*\\.\\s*(klju[čc]|vrijednost)' + IE, 'giu'))], W = [...B.matchAll(RX(ID + '(?<!\\.\\s*)' + esc(l.n) + IE, 'gu'))]; if (W.length > P.length) { const w = W.find(w => !P.some(p => p.index === w.index)); fail(src, src.split('\n').slice(0, lineAt(code, l.b + w.index) - 1).join('\n').length + 1, 'element mape ' + l.n + ' koristi se kao ' + l.n + '.ključ i ' + l.n + '.vrijednost'); }
    const mod = P.some(p => /^v/i.test(p[1]) && /^\s*(?:=(?!=)|[-+*\/%]=|\+\+|--|\.|\[)/.test(B.slice(p.index + p[0].length))); for (const p of P) { const k = l.b + p.index + p[0].length - p[1].length; E.push([k, k + p[1].length, /^v/i.test(p[1]) ? 'second' : 'first']); } if (mod) { const h = l.x.index + l.x[0].search(RX(ID + esc(l.n) + '\\s+(?:u|iz)\\s', 'iu')); if (!/&\s*$/.test(m.slice(0, h))) E.push([h, h, '&']); } }
  // naredbe, od zadnje prema prvoj; duljina(m)
  for (const x of m.matchAll(RX('\\.\\s*(' + NM + ')\\s*\\('))) {
    const a = recv(m, x.index), d = DS.get(Q.ty(code.slice(a, x.index), a)); if (!d) continue; const n = MET[x[1]] || MET[x[1].toLowerCase()], o = x.index + x[0].length - 1, z = endOf(m, o), A = args(m, o), ns = x.index + x[0].indexOf(x[1]), at = src.split('\n').slice(0, lineAt(code, a) - 1).join('\n').length + 1;
    const F = { has: 1, del: 1, add: d.mp ? 2 : 1, clear: 0, first: 0, last: 0, size: 0 }; if (!n) fail(src, at, d.kind + ' nema naredbu ' + x[1] + ': postoje dodaj, izbaci, sadrži, isprazni, prvi i zadnji'); if (A.length !== F[n]) fail(src, at, x[1] + ' nad ' + (d.mp ? 'mapom' : 'skupom') + ' traži ' + (F[n] ? F[n] + (F[n] === 1 ? ' vrijednost' : ' vrijednosti: ključ i vrijednost') : 'prazne zagrade'));
    const st = /(?:^|[;{}\n]|onda|činiti|inače)\s*$/iu.test(m.slice(0, a)) && /^\s*(?:;|\n|\}|$)/.test(m.slice(z + 1));
    if (n === 'has') E.push([a, a, '('], [ns, o, 'count'], [z + 1, z + 1, ' > 0)']); else if (n === 'del') E.push(...(st ? [[ns, o, 'erase']] : [[a, a, '('], [ns, o, 'erase'], [z + 1, z + 1, ' > 0)']])); else if (n === 'add') { E.push([ns, o + 1, 'insert(' + (d.mp ? '{' : '')], [z, z + 1, (d.mp ? '}' : '') + ')' + (st ? '' : '.second')]); } else if (n === 'clear') E.push([ns, o, 'clear']); else if (n === 'size') E.push([ns, o, 'size']); else { const w = n === 'first' ? 'begin()' : 'rbegin()'; if (d.mp) E.push([ns, z + 1, w + '->first']); else E.push([a, a, '(*'], [ns, z + 1, w + ')']); }
  }
  for (const x of m.matchAll(RX(ID + 'duljina\\s*\\(', 'giu'))) { const o = x.index + x[0].length - 1, A = args(m, o); if (A.length === 1 && DS.has(Q.ty(code.slice(...A[0]), x.index))) E.push([x.index, A[0][0], ''], [A[0][1], endOf(m, o) + 1, '.size()']); }
  code = VK.cut(code, E);
  for (let g = 0; g < 9; g++) for (const d of DS.values()) code = code.replace(RX(ID + d.V + IE), () => (d.rd ? 'unordered_map' : d.mp ? 'map' : 'set') + '<' + d.k + (d.mp ? ', ' + d.v : '') + (d.ds ? ', greater<' + d.k + '>' : '') + '>');
  return code;
}
// mapa<znakovi, cijeli> → cijeli + razmaci (ista duljina)
function kaoTip(code) { for (let g = 0; g < 500; g++) { const m = mask(code), x = [...m.matchAll(RX(ID + '(?:mapa|skup)\\s*<', 'gu'))].pop(); if (!x) break; const e = closeT(m, x.index + x[0].length - 1); if (e < 0) break; code = code.slice(0, x.index) + 'cijeli'.padEnd(e + 1 - x.index) + code.slice(e + 1); } return code; }
self.ZMapR = { kaoTip, has, run, types, typer, MET, BT, tsplit, closeT };
// pseudokod kao C++: zaglavlja za map i set
if (self.ZDyn) hook(); else self.ZMapRHook = hook;
function hook() { const D = self.ZDyn, r0 = D.runSrc, u0 = D.uses; if (D.mpr) return; D.mpr = 1; const MS = /(?<![\p{L}\p{N}_])(?:unordered_)?(?:map|set)\s*<[^;=\n]*>/u; D.runSrc = function (code) { if (has(code)) code = run(code); const s = r0.call(D, code); return MS.test(code) ? s.replace('#include <algorithm>', '#include <bits/stdc++.h>') : s; }; D.uses = function (c, l, ...r) { return (l === 'pseudo' || l === 'ps') && (has(c) || MS.test(mask(c))) || u0.call(D, c, l, ...r); }; }
})();
