/* EduCodeBoard: prijevod programa s datotekama između jezika.
   1. front(kod, jezik): naredbe za datoteke → pozivi pomoćnih funkcija _zf_…(…) u istom jeziku (uz njihove prazne definicije),
      a ispis u datoteku → običan ispis s oznakom \uE010naziv\uE011 na početku;
   2. translate.js i dyn.js prevedu takav program kao i svaki drugi;
   3. back(kod, jezik): pozivi i oznake → naredbe za datoteke ciljnog jezika.
   Pozivi: _zf_or(naziv) čitanje, _zf_ow pisanje, _zf_oa dodavanje, _zf_close(d), _zf_ri/rd/rs/rc(d) cijeli/decimalni/riječ/znak,
   _zf_rl(d) redak, _zf_rh(d) znak s razmacima, _zf_skip(d) ostatak retka, _zf_has/hasl/hasc(d) ima li još riječi/redaka/znakova,
   _zf_ex(naziv) postoji, _zf_del(naziv), _zf_ren(a, b), _zf_all(naziv) cijeli sadržaj, _zf_b() razdvaja ispise.
   Način otvaranja uz _zf_o: r, w, p (čitanje i pisanje), a = na kraj, b = binarna; _zf_seek(d, p), _zf_send(d), _zf_tell(d) položaj,
   _zf_brd(d, x), _zf_bwr(d, x) binarno čitanje i pisanje varijable.
   Imena datoteka u programu: _zfr_ime (čitanje), _zfw_ime (pisanje), _zfr_zfp_ime (čitanje i pisanje). */
(function () {
  'use strict';
  const I = '[\\p{L}_][\\p{L}\\p{N}_]*', M0 = '\uE010', M1 = '\uE011', M2 = '\uE012', S0 = '\uE001', S1 = '\uE002', STR = S0 + '\\d+' + S1;
  const bad = t => { throw new Error('u programu s datotekama ne prevodi se: ' + t + '.'); };
  const RX = (s, f = 'gu') => new RegExp(s, f);

  /* ---------- pomoćno ---------- */
  function mask(code, lang) {
    const A = [], re = lang === 'py'
      ? /[rbfuRBFU]{0,2}("""|''')[\s\S]*?\1|[rbfuRBFU]{0,2}(?:"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|#[^\n]*/g
      : lang === 'js' ? /`(?:[^`\\]|\\[\s\S])*`|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g
        : /\$?@?"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;
    const s = code.replace(/\r/g, '').replace(re, (m, a, off, all) => {
      const w = lang === 'py' ? /^[A-Za-z]/.test(m) && /[\w]/.test(all[(typeof off === 'number' ? off : a) - 1] || '') : false; if (w) return m;
      A.push(m); return (/^(?:\/\/|\/\*|#)/.test(m) ? '\uE003' : S0) + (A.length - 1) + (/^(?:\/\/|\/\*|#)/.test(m) ? '\uE004' : S1);
    });
    return { s, A };
  }
  const unmask = (s, A) => { for (let k = 0; k < 3 && /[\uE001\uE003]/.test(s); k++) s = s.replace(/[\uE001\uE003](\d+)[\uE002\uE004]/g, (m, i) => A[+i]); return s; };
  const endOf = (s, i) => { let d = 0; for (; i < s.length; i++) { if ('([{'.includes(s[i])) d++; else if (')]}'.includes(s[i]) && --d === 0) return i; } return -1; };
  const top = (t, c = ',') => { const r = []; let d = 0, a = 0; for (let k = 0; k < t.length; k++) { const h = t[k]; if ('([{'.includes(h)) d++; else if (')]}'.includes(h)) d--; else if (!d && t.startsWith(c, k)) { r.push(t.slice(a, k).trim()); a = k + c.length; k = a - 1; } } r.push(t.slice(a).trim()); return r.length === 1 && !r[0] ? [] : r; };
  const semi = (s, i) => { let d = 0; for (; i < s.length; i++) { if ('([{'.includes(s[i])) d++; else if (')]}'.includes(s[i])) { if (--d < 0) return i; } else if (s[i] === ';' && !d) return i; } return s.length; };
  // poziv funkcije: re završava s \( ; fn(argumenti, poklapanje, kraj) → tekst ili null
  function call(s, re, fn) {
    re = new RegExp(re.source || re, 'gu'); let m;
    while ((m = re.exec(s))) {
      const o = m.index + m[0].length - 1, e = endOf(s, o); if (e < 0) continue;
      const r = fn(top(s.slice(o + 1, e)), m, s.slice(e + 1), s.slice(0, m.index)); if (r === null || r === undefined) continue;
      s = s.slice(0, m.index) + r + s.slice(e + 1); re.lastIndex = m.index + (/^_zf_/.test(r) ? 4 : 0) + (r.length ? 0 : 0) || m.index; if (re.lastIndex <= m.index) re.lastIndex = m.index + Math.min(1, r.length);
    }
    return s;
  }
  // naredba od mjesta i: blok { … }, if/else/while … ili do ;
  function stmtEnd(s, i) {
    while (/\s/.test(s[i] || '')) i++;
    if (s[i] === '{') return endOf(s, i) + 1;
    const m = /^(?:if|while|for)\s*\(/.exec(s.slice(i, i + 40));
    if (m) { let e = stmtEnd(s, endOf(s, i + m[0].length - 1) + 1); const el = /^\s*else\b/.exec(s.slice(e)); if (/^if/.test(m[0]) && el) e = stmtEnd(s, e + el[0].length); return e; }
    return semi(s, i) + 1;
  }
  const OKY = '(?:[rwp](?:ab?|ba?|tb?|bt)?|ab?|ba)', WH = '^_zf(?:w_|r_zfp_)', kd = k => (k[0] === 'r' ? 'r' : k[0] === 'p' ? 'p' : 'w'); let TO = '';
  const HN = '_zf[rw]_[\\p{L}\\p{N}_]+', RD = { int: 'ri', double: 'rd', string: 'rs', char: 'rc' };

  /* ---------- prazne definicije pozvanih funkcija ---------- */
  const SIG = { ...Object.fromEntries('r w p ra rb rab rba wb a ab ba pa pb pab pba'.split(' ').map(k => ['o' + k, 'string>int'])), seek: 'int,int>void', send: 'int>void', tell: 'int>int', brd: 'int,int>void', bwr: 'int,int>void', bvi: 'int>int', bvd: 'int>double', bvc: 'int>char', close: 'int>void', ri: 'int>int', rd: 'int>double', rs: 'int>string', rc: 'int>char', rl: 'int>string', rh: 'int>char', skip: 'int>void', has: 'int>bool', hasl: 'int>bool', hasc: 'int>bool', ex: 'string>bool', del: 'string>void', ren: 'string,string>void', all: 'string>string', rest: 'int>string', rt: 'int,string>string', ni: 'int>int', nd: 'int>double', rb: 'int>string', rz: 'int>char', b: '>void' };
  function stubs(s, lang) {
    const L = []; for (const n in SIG) if (new RegExp('\\b_zf_' + n + '\\b').test(s)) L.push(n);
    return L.map(n => {
      const [p, r] = SIG[n].split('>'), ps = p ? p.split(',') : [], nm = ['zfa', 'zfb'], f = '_zf_' + n;
      const T = { cpp: { string: 'string', bool: 'bool' }, c: { string: 'string', bool: 'bool' }, java: { string: 'String', bool: 'boolean' }, cs: { string: 'string', bool: 'bool' } }[lang] || {}, t = x => T[x] || x;
      const v = { int: '0', double: '0.5', string: '""', char: lang === 'py' ? 'chr(97)' : lang === 'js' ? 'String.fromCharCode(97)' : "'a'", bool: 'true' }[r];
      if (lang === 'py') return 'def ' + f + '(' + ps.map((x, i) => nm[i]).join(', ') + '):\n    ' + (r === 'void' ? 'pass' : 'return ' + (r === 'bool' ? 'True' : v)) + '\n';
      if (lang === 'js') return 'function ' + f + '(' + ps.map((x, i) => nm[i]).join(', ') + ') {\n    ' + (r === 'void' ? '' : 'return ' + v + ';') + '\n}\n';
      if (lang === 'pseudo') return 'funkcija ' + ({ int: 'cijeli ', double: 'decimalni ', string: 'znakovi ', char: 'znak ', bool: 'logički ' }[r] || '') + f + '(' + ps.map((x, i) => (x === 'int' ? 'cijeli ' : 'znakovi ') + nm[i]).join(', ') + ')\n{\n    ' + (r === 'void' ? '' : 'vrati ' + (r === 'bool' ? 'istina' : v) + ';') + '\n}\n';
      return (/^(java|cs)$/.test(lang) ? 'static ' : '') + t(r) + ' ' + f + '(' + ps.map((x, i) => (lang === 'c' && x === 'string' ? 'char ' + nm[i] + '[]' : t(x) + ' ' + nm[i])).join(', ') + ')\n{\n' + (r === 'void' ? '' : '    return ' + v + ';\n') + '}\n';
    }).join('\n');
  }

  /* ---------- zajedničko za jezike s vitičastim zagradama ---------- */
  // imena datoteka: ista riječ može redom biti datoteka za čitanje pa za pisanje
  // opens: [{ i, n, k }] mjesta otvaranja, use(ime, dio koda) → 'r' | 'w' prema uporabi
  function rename(s, names, opens, use) {
    const fns = []; { const re = /\)\s*(?:const\s*)?(?:throws\s+[\w.,\s]+?)?\s*\{/g; let m, d = 0; void d; while ((m = re.exec(s))) { let a = m.index, b = s.indexOf('{', a), dd = 0, k = a; for (; k >= 0; k--) { if (s[k] === ')') dd++; else if (s[k] === '(' && --dd === 0) break; } if (/\b(?:if|while|for|switch|foreach|catch|using|try|lock)\s*$/.test(s.slice(Math.max(0, k - 12), k))) continue; const e = endOf(s, b); fns.push([k, e]); re.lastIndex = e > 0 ? e : re.lastIndex; } }
    const fnAt = i => fns.find(f => i >= f[0] && i <= f[1]) || [0, s.length];
    const ed = [];
    for (const n of names) for (const m of s.matchAll(RX('(?<![\\p{L}\\p{N}_.])' + n + '(?![\\p{L}\\p{N}_])'))) {
      const f = fnAt(m.index), O = opens.filter(o => o.n === n && o.i >= f[0] && o.i <= f[1]), P = O.filter(o => o.i <= m.index);
      const k = P.length ? P[P.length - 1].k : O.length ? O[0].k : use(n, s.slice(f[0], f[1])) || use(n, s) || (opens.find(o => o.n === n) || {}).k || 'r';
      ed.push([m.index, n, k]);
    }
    // ista varijabla otvorena i za čitanje i pisanje i samo za jedno: jedna datoteka u cijeloj funkciji
    for (const e of ed) if (e[2] === 'p') { const f = fnAt(e[0]); for (const g of ed) if (g[1] === e[1] && g[0] >= f[0] && g[0] <= f[1]) g[2] = 'p'; }
    ed.sort((a, b) => b[0] - a[0]); for (const [i, n, k] of ed) s = s.slice(0, i) + (k === 'p' ? '_zfr_zfp_' : '_zf' + k + '_') + n + s.slice(i + n.length);
    // datoteka za čitanje i pisanje predana funkciji: i parametar je takav
    for (let g = 0, go = true; go && g < 20; g++) { go = false; for (const m of s.matchAll(RX('(' + I + ')\\s*\\(([^(){};]*)\\)\\s*\\{'))) { const P = top(m[2]), j = P.findIndex((x, i) => { const h = /_zf[rw]_(?!zfp_)[\p{L}\p{N}_]+$/u.exec(x); return h && [...s.matchAll(RX('(?<![\\p{L}\\p{N}_.])' + m[1] + '\\s*\\('))].some(c => { const o = c.index + c[0].length - 1; return /^_zfr_zfp_/.test(top(s.slice(o + 1, endOf(s, o)))[i] || ''); }); }); if (j < 0) continue; const h = RX(HN + '$', 'u').exec(P[j])[0], e = endOf(s, m.index + m[0].length - 1) + 1; s = s.slice(0, m.index) + s.slice(m.index, e).replace(RX(h + '(?![\\p{L}\\p{N}_])'), '_zfr_zfp_' + h.slice(5)) + s.slice(e); go = true; break; } }
    return s;
  }
  // while (uvjet) i if (uvjet) u kojima se čita: [re za uvjet] → while (_zf_has(d)) { čitanje; … }
  function condRead(s, f) {
    const re = /\b(while|if)\s*\(/g; let m;
    while ((m = re.exec(s))) {
      const o = m.index + m[0].length - 1, e = endOf(s, o); if (e < 0) continue;
      const c = s.slice(o + 1, e), P = top(c, '&&'); let r = null, pk = 0; for (; pk < P.length; pk++) if ((r = f(P[pk], s.slice(e + 1)))) break; if (!r) continue; const PRE = P.slice(0, pk); if (pk) r = { ...r, c: PRE.join(' && ') + ' && ' + r.c }; P.splice(0, pk);
      let b = e + 1; while (/\s/.test(s[b] || '')) b++;
      const w = m[1] === 'while'; if (!r.rd && P.length < 2) { s = s.slice(0, o + 1) + r.c + s.slice(e); continue; }
      const extra = P.length > 1 ? (w ? ' if (!(' + P.slice(1).join(' && ') + ')) break;' : bad('složeni uvjet s čitanjem: if (' + c.replace(/[\uE000-\uF8FF]/g, '') + ')')) : '';
      if (s[b] === '{') s = s.slice(0, o + 1) + r.c + ')' + s.slice(e + 1, b + 1) + ' ' + r.rd + extra + s.slice(b + 1);
      else { const z = stmtEnd(s, b); s = s.slice(0, o + 1) + r.c + ') { ' + r.rd + extra + ' ' + s.slice(b, z) + ' }' + s.slice(z); }
    }
    return s;
  }
  // provjera otvaranja iza otvaranja: d = open(N); if (!d) {…} → if (!_zf_ex(N)) {…} d = open(N);
  function okPass(s) {
    s = s.replace(RX('!\\s*_zf_ok\\((_zfw_[\\p{L}\\p{N}_]+)\\)'), 'false').replace(RX('_zf_ok\\((_zfw_[\\p{L}\\p{N}_]+)\\)'), 'true');
    for (let g = 0; g < 50; g++) { const m = /\bif\s*\(\s*(false|true)\s*\)\s*/.exec(s); if (!m) break; const b = m.index + m[0].length, e = stmtEnd(s, b), un = t => (t.trim()[0] === '{' ? t.trim().slice(1, -1) : t), el = /^\s*else\b/.exec(s.slice(e)), e2 = el ? stmtEnd(s, e + el[0].length) : e; s = s.slice(0, m.index) + (m[1] === 'true' ? un(s.slice(b, e)) : el ? un(s.slice(e + el[0].length, e2)) : '') + s.slice(e2); }
    s = s.replace(/\bfalse\s*\|\|\s*|\s*\|\|\s*false\b/g, '').replace(/\btrue\s*&&\s*|\s*&&\s*true\b/g, '');
    const OP = RX('(?:int\\s+)?(_zfr_[\\p{L}\\p{N}_]+)\\s*=\\s*_zf_o[rp][abt]{0,2}\\(');
    for (let g = 0; g < 60; g++) {
      const i = s.indexOf('_zf_ok('); if (i < 0) break;
      const k = s.lastIndexOf('if', i), o = s.indexOf('(', k), e = endOf(s, o); if (k < 0 || i > e) bad('provjera otvaranja datoteke izvan naredbe if');
      const cond = s.slice(o + 1, e), hs = [...cond.matchAll(RX('_zf_ok\\((' + HN + ')\\)'))].map(m => m[1]), OPN = [...s.slice(0, k).matchAll(OP)];
      const last = h => OPN.filter(m => m[1] === h).pop(), nm = h => { const m = last(h); if (!m) bad('provjera otvaranja datoteke ' + h.slice(5)); const a = m.index + m[0].length - 1; return s.slice(a + 1, endOf(s, a)); };
      const c2 = cond.replace(RX('_zf_ok\\((' + HN + ')\\)'), (m, h) => '_zf_ex(' + nm(h) + ')');
      // otvaranja neposredno ispred if sele se iza provjere
      let a = k; const mv = []; for (;;) { const m = RX('(?:^|[;{}\\s])((?:int\\s+)?_zf[rw]_[\\p{L}\\p{N}_]+\\s*=\\s*_zf_o' + OKY + '\\([^;]*\\);)(?:\\s|\\uE003\\d+\\uE004)*$', 'u').exec(s.slice(0, a)); if (!m) break; const at = m.index + m[0].indexOf(m[1]); mv.unshift(m[1]); a = at; }
      const b = e + 1, z1 = stmtEnd(s, b), el = /^\s*else\b/.exec(s.slice(z1)), body = t => (t.trim()[0] === '{' ? t.trim().slice(1, -1) : ' ' + t.trim() + ' ');
      if (!mv.length) { s = s.slice(0, o + 1) + c2 + s.slice(e); continue; }
      const neg = /^\s*!/.test(cond), O = mv.join(' '), B1 = body(s.slice(b, z1)), z2 = el ? stmtEnd(s, z1 + el[0].length) : z1, B2 = el ? body(s.slice(z1 + el[0].length, z2)) : '';
      const later = hs.some(h => s.slice(z2).replace(RX('_zf_close\\(' + h + '\\);'), '').includes(h));
      if (neg && !el) s = s.slice(0, a) + 'if (' + c2 + ') {' + B1 + '}\n' + O + s.slice(z1);
      else {
        let rest = s.slice(z2), cl = ''; if (!later) for (const x of mv) { const h = RX(HN, 'u').exec(x)[0]; if (rest.includes('_zf_close(' + h + ');')) { rest = rest.replace('_zf_close(' + h + ');', ''); cl += ' _zf_close(' + h + ');'; } }
        const D = later ? mv.map(x => 'int ' + RX(HN, 'u').exec(x)[0] + ';').join(' ') + ' ' : '', OO = later ? O.replace(/\bint\s+(?=_zf)/g, '') : O;
        s = s.slice(0, a) + D + 'if (' + c2 + ') {' + (neg ? '' : ' ' + OO) + B1 + (neg ? '' : cl) + '}' + (el || neg ? ' else {' + (neg ? ' ' + OO : '') + B2 + (neg ? cl : '') + '}' : '') + rest;
      }
    }
    return s;
  }
  // try { … } catch (iznimka datoteke) { … } → if (postoji) { … } else { … }
  // try { b.ucitaj("x.txt"); } …: datoteku otvara pozvana funkcija, a njezin je naziv argument poziva → izraz s nazivom
  function openIn(s, B, py) {
    for (const x of B.matchAll(RX('(?<![\\p{L}\\p{N}_])(' + I + ')\\('))) { if (/^(?:if|for|while|switch|catch|return|print|_zf_\w+)$/.test(x[1])) continue;
      const h = RX(py ? '(?:^|\\n)([ \\t]*)def ' + x[1] + '\\(([^()]*)\\)[^\\n]*:' : '(?:^|\\n)[ \\t]*(?:[\\p{L}\\p{N}_<>\\[\\],]+[ \\t]+)*' + x[1] + '\\s*\\(([^()]*)\\)[^;{}()]*\\{', 'u').exec(s); if (!h) continue;
      const P = (py ? h[2] : h[1]).split(',').map(p => (/(?:^|\s)([\p{L}_][\p{L}\p{N}_]*)\s*$/u.exec(p.replace(/[=:].*$/, '')) || [])[1]).filter(p => p !== 'self'), a = h.index + h[0].length; let b; if (py) { const m = RX('\\n(?=[ \\t]{0,' + h[1].length + '}\\S)', 'u').exec(s.slice(a)); b = s.slice(a, m ? a + m.index : undefined); } else b = s.slice(a, endOf(s, a - 1));
      const o = RX('_zf_(?:or|all)\\(\\s*(' + I + ')\\s*\\)', 'u').exec(b), k = o ? P.indexOf(o[1]) : -1; if (k < 0) continue; const p = x.index + x[0].length - 1, A = top(B.slice(p + 1, endOf(B, p))); if (A[k]) return A[k].trim(); }
    return null;
  }
  function tryPass(s, prt) {
    for (let g = 0; g < 30; g++) {
      const L = [...s.matchAll(/\btry\s*\{/g)], m = L[L.length - 1]; if (!m) break;
      const o = m.index + m[0].length - 1, e = endOf(s, o); if (e < 0) break;
      const B = s.slice(o + 1, e); let p = e + 1, C = null, F = ''; const oth = [];
      for (;;) {
        const h = /^\s*(catch\s*(?:\(([^()]*)\))?|finally)\s*\{/.exec(s.slice(p)); if (!h) break;
        const a = p + h[0].length - 1, z = endOf(s, a), b = s.slice(a + 1, z); p = z + 1;
        if (/^finally/.test(h[1])) { F = b; continue; }
        const v = /([\p{L}_][\p{L}\p{N}_]*)\s*$/u.exec(h[2] || ''), t = (h[2] || 'Exception').trim().split(/\s+/)[0];
        if (!/\b(?:FileNotFound|NoSuchFile|IO|DirectoryNotFound)?Exception\b|^Exception$|\|/.test(h[2] || 'Exception') && !/^(?:\w+\.)*(?:FileNotFound|NoSuchFile|IO|DirectoryNotFound)?Exception$/.test(t)) { oth.push(t); continue; }
        if (C === null) { const n = v && /\s/.test((h[2] || '').trim()) ? v[1] : null; C = b; if (n) C = C.replace(RX('(?<![\\p{L}\\p{N}_.])' + n + '\\s*\\.\\s*printStackTrace\\s*\\(\\s*\\)'), prt).replace(RX('(?<![\\p{L}\\p{N}_.])' + n + '(?:\\s*\\.\\s*(?:getMessage\\s*\\(\\s*\\)|getLocalizedMessage\\s*\\(\\s*\\)|toString\\s*\\(\\s*\\)|Message|ToString\\s*\\(\\s*\\)))?(?![\\p{L}\\p{N}_(])'), '"datoteka ne postoji"'); }
      }
      if (oth.length) bad('try s iznimkom ' + oth[0]);
      const op = /(?<![\w])_zf_(?:or|all)\(/.exec(B); let r;
      if (C !== null && op) { const a = op.index + op[0].length - 1, N = B.slice(a + 1, endOf(B, a)); r = 'if (_zf_ex(' + N + ')) {' + B + '} else {' + C + '}'; }
      else { const N = C !== null && !op && openIn(s, B); r = N ? 'if (_zf_ex(' + N + ')) {' + B + '} else {' + C + '}' : B; }
      s = s.slice(0, m.index) + r + F + s.slice(p);
    }
    return s;
  }
  // ispisi u različita mjesta ne smiju se spojiti u jedan
  function barriers(s, re, py, ps) {
    const P = [...s.matchAll(re)].map(m => { const e = py ? (s.indexOf('\n', m.index) < 0 ? s.length : s.indexOf('\n', m.index)) : semi(s, m.index) + 1, t = s.slice(m.index, e), k = RX(M0 + '([^' + M1 + M2 + ']*)[' + M1 + M2 + ']', 'u').exec(t); return { a: m.index, e, d: k ? k[1] : '' }; });
    for (let i = P.length - 1; i > 0; i--) if (P[i].d !== P[i - 1].d && /^[\s}]*$/.test(s.slice(P[i - 1].e, P[i].a).replace(/\uE003\d+\uE004/g, ''))) {
      const ls = s.lastIndexOf('\n', P[i].a) + 1; // pseudokod čita naredbe redak po redak
      if (py || (ps && !s.slice(ls, P[i].a).trim())) s = s.slice(0, ls) + s.slice(ls, P[i].a).replace(/\S/g, '') + '_zf_b()' + (py ? '' : ';') + '\n' + s.slice(ls); else s = s.slice(0, P[i].a) + '_zf_b(); ' + s.slice(P[i].a);
    }
    return s;
  }
  // pisač koji se u programu ne zatvara (C, C++, using): zatvara se na kraju bloka
  function autoClose(s, only) {
    for (const m of [...s.matchAll(RX('\\bint\\s+(' + (only || '_zf[rw]_') + '[\\p{L}\\p{N}_]+)\\s*(?:=[^;]*)?;'))].reverse()) {
      const h = m[1]; if (new RegExp('_zf_close\\(' + h + '\\)', 'u').test(s)) continue;
      let d = 0, k = m.index; for (; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d < 0) break; }
      const r = /\n?[ \t]*\breturn\b[^;{}]*;\s*$/.exec(s.slice(m.index, k)), at = r && !RX(h).test(r[0]) ? m.index + r.index : k;
      s = s.slice(0, at) + '\n_zf_close(' + h + ');' + s.slice(at);
    }
    return s;
  }
  const lit = (A, t) => { A.push(t); return S0 + (A.length - 1) + S1; };
  const tyOf = (types, v) => { const n = (RX('(' + I + ')\\s*(?:\\[[^\\]]*\\]\\s*)*$', 'u').exec(v.trim()) || [])[1], t = String(types[n] || '').replace(/^(?:ref:|ptr:|ptrarr:|arr:|vec:)+/, ''); return /^(?:int|long|short|float|double|string|char|bool)$/.test(t) ? (t === 'float' ? 'double' : /long|short|bool/.test(t) ? 'int' : t) : null; };

  /* ---------- C++ ---------- */
  function fCpp(code, types) {
    const { s: s0, A } = mask(code, 'cpp'); let s = s0.replace(/^[ \t]*#\s*include\s*<fstream>[ \t]*\n?/gm, '').replace(/\bstd\s*::\s*(?=[io]?f?stream\b)/g, '').replace(/\.\s*c_str\s*\(\s*\)/g, '');
    // pomoćne funkcije iz prijevoda
    s = helpers(s, 'cpp', A);
    // korisnikova funkcija koja samo provjerava postoji li datoteka: bool postoji(string n) { ifstream d(n); return d.good(); }
    for (;;) { const m = RX('(?:^|\\n)[ \\t]*bool\\s+(' + I + ')\\s*\\(\\s*(?:const\\s+)?(?:std\\s*::\\s*)?string\\s*&?\\s*(' + I + ')\\s*\\)\\s*\\{\\s*ifstream\\s+(' + I + ')\\s*\\(\\s*\\2\\s*\\)\\s*;\\s*return\\s+\\3\\s*\\.\\s*(?:good|is_open)\\s*\\(\\s*\\)\\s*;\\s*\\}\\n?', 'u').exec(s); if (!m) break; s = s.slice(0, m.index) + '\n' + s.slice(m.index + m[0].length); s = s.replace(RX('(?<![\\p{L}\\p{N}_.])' + m[1] + '\\s*\\('), '_zf_ex('); }
    const names = new Set(), op = [], WM = /\bios(?:_base)?\s*::\s*(\w+)/g, flag = t => [...String(t || '').matchAll(WM)].map(m => m[1]);
    const K = (ty, fl) => { const f = flag(fl), z = f.map(x => ({ app: 'a', binary: 'b', trunc: 't' })[x] || '').join(''); if (f.includes('ate')) bad('ios::ate'); if (z.includes('t') && (z.includes('a') || ty === 'ifstream' || f.includes('in') && !f.includes('out'))) bad(z.includes('a') ? 'ios::app zajedno s ios::trunc (datoteka se ne bi otvorila)' : 'ios::trunc bez pisanja (datoteka se ne bi otvorila)'); if (ty === 'ifstream') return 'r' + z; if (ty === 'ofstream') return self.pfKey('w' + z); const i = f.includes('in'), o = f.includes('out'); if (i === o) return 'p' + z; return i ? 'r' + z : self.pfKey('w' + z); };
    // d.read((char *)&x, sizeof(x)), d.write(…)
    s = s.replace(/\(\s*(?:const\s+)?(?:unsigned\s+)?char\s*\*\s*\)\s*(?=[&\w])/g, '').replace(/\b(?:reinterpret|static)_cast\s*<\s*(?:const\s+)?(?:unsigned\s+)?char\s*\*\s*>\s*\(\s*([^()]*)\s*\)/g, '$1');
    s = s.replace(RX('\\b(ifstream|ofstream|fstream|istream|ostream)\\s*&\\s*(' + I + ')(?=\\s*[,)])'), (m, t, n) => { names.add(n); return 'int ' + n; });
    s = s.replace(RX('\\b(' + I + ')\\s*\\.\\s*rdbuf\\s*\\(\\s*\\)'), '_zf_rest($1)').replace(RX('\\b(' + I + ')\\s*\\.\\s*seek[gp]\\s*\\(\\s*0\\s*(?:,\\s*(?:ios(?:_base)?\\s*::\\s*beg|SEEK_SET)\\s*)?\\)'), '_zf_rew($1)').replace(RX('\\b(' + I + ')\\s*\\.\\s*seek[gp]\\s*\\(\\s*0\\s*,\\s*(?:ios(?:_base)?\\s*::\\s*end|SEEK_END)\\s*\\)'), '_zf_send($1)').replace(RX('\\b(' + I + ')\\s*\\.\\s*tell[gp]\\s*\\(\\s*\\)'), '_zf_tell($1)');
    s = call(s, '\\b(' + I + ')\\s*\\.\\s*seek[gp]\\s*\\(', (a, m) => (a.length === 1 || /::\s*beg$/.test(a[1]) ? '_zf_seek(' + m[1] + ', ' + a[0] + ')' : /::\s*cur$/.test(a[1]) ? '_zf_seek(' + m[1] + ', _zf_tell(' + m[1] + ') + ' + a[0] + ')' : null));
    s = call(s, '\\b(' + I + ')\\s*\\.\\s*(read|write)\\s*\\(', (a, m) => (a.length === 2 ? '_zf_b' + (m[2] === 'read' ? 'rd' : 'wr') + '(' + m[1] + ', ' + bx(a[0], a[1], s0, m[2] === 'read') + ')' : null));
    // ifstream a("x"), b; → zasebne deklaracije
    const dt = {};
    s = s.replace(RX('\\b(ifstream|ofstream|fstream)\\s+(' + I + '[^;]*);'), (m, t, l) => top(l).map(x => {
      const q = RX('^(' + I + ')\\s*(?:[({]([\\s\\S]*)[)}])?$', 'u').exec(x); if (!q) return bad(t + ' ' + x);
      names.add(q[1]); dt[q[1]] = t; if (q[2] === undefined) return 'int ' + q[1] + ';'; const a = top(q[2]); return 'int ' + q[1] + ' = _zf_o' + K(t, a[1]) + '(' + a[0] + ');';
    }).join(' '));
    for (const n of names) s = call(s, '(?<![\\p{L}\\p{N}_.])' + n + '\\s*\\.\\s*open\\s*\\(', a => n + ' = _zf_o' + K(dt[n] || 'ifstream', a[1]) + '(' + a[0] + ')');
    // u ifstream se i piše (ili se iz ofstreama čita): u C++-u je to greška, a prevodi se kao datoteka za čitanje i pisanje
    { const O = [...s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o(' + OKY + ')\\('))].reverse(); for (const m of O) {
      const n = m[1], k = m[2]; if (k[0] === 'p' || dt[n] === 'fstream') continue;
      let e = m.index, d = 0; for (; e < s.length; e++) { if (s[e] === '{') d++; else if (s[e] === '}' && --d < 0) break; }
      const t = s.slice(m.index + m[0].length, e), q = '(?<![\\p{L}\\p{N}_.])' + n + '\\s*'; if (RX(q + '=\\s*_zf_o').test(t)) continue;
      const w = RX(q + '(?:<<|\\.\\s*put\\b)|_zf_bwr\\(' + n + ',').test(t), r = RX(q + '(?:>>|\\.\\s*get\\b)|(?:\\bgetline\\s*\\(\\s*|_zf_brd\\()' + n + '\\s*,').test(t);
      const z = k[0] === 'r' ? (w ? 'p' + k.slice(1) : '') : r ? (k.includes('a') ? 'p' + k : 'pt' + k.replace(/[wt]/g, '')) : '';
      if (z) { const i = m.index + m[0].length - 1 - k.length; s = s.slice(0, i) + z + s.slice(i + k.length); }
    } }
    for (const m of s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o(' + OKY + ')\\('))) op.push({ i: m.index, n: m[1], k: kd(m[2]) });
    s = rename(s, names, op, (n, t) => { const w = RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*(?:<<|\\.\\s*put)|_zf_bwr\\(' + n + ',').test(t), r = RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*>>|(?:getline|_zf_brd)\\s*\\(\\s*' + n + '\\s*,|' + n + '\\s*\\.\\s*(?:eof|get|peek|ignore)').test(t) || !w && RX('\\(\\s*' + n + '\\s*,').test(t); return w ? (r ? 'p' : 'w') : r ? 'r' : null; });
    const R = '_zfr_[\\p{L}\\p{N}_]+', W = '_zfw_[\\p{L}\\p{N}_]+';
    const rd1 = (h, v) => { v = v.trim(); if (/^ws$/.test(v)) return ''; const t = tyOf(types, v); if (!t) bad('tip varijable ' + v); return v + ' = _zf_' + RD[t] + '(' + h + ');'; };
    const reads = (h, l) => top(l, '>>').filter(Boolean).map(v => rd1(h, v)).filter(Boolean).join(' ');
    const gl = a => { const w = /^(.*?)\s*>>\s*(?:std\s*::\s*)?ws$/.exec(a[0]), g = a.length > 2 ? unmask(a[2], A).replace(/^'"'$/, "'\\\\\"'").replace(/^'([\s\S]*)'$/, '"$1"') : '"\\n"'; if (g !== '"\\n"' || w) return a[1] + ' = _zf_rt(' + (w ? w[1] : a[0]) + ', ' + lit(A, g) + ');'; return a[1] + ' = _zf_rl(' + a[0] + ');'; };
    s = s.replace(RX('\\b(' + HN + ')\\s*\\.\\s*close\\s*\\(\\s*\\)'), '_zf_close($1)').replace(RX('\\b(' + HN + ')\\s*\\.\\s*(?:clear|flush|sync)\\s*\\(\\s*\\)\\s*;'), '');
    s = s.replace(RX('\\b(' + R + ')\\s*\\.\\s*ignore\\s*\\([^;]*\\)\\s*;'), '_zf_skip($1);').replace(RX('\\(\\s*(' + R + ')\\s*>>\\s*ws\\s*\\)\\s*\\.\\s*peek\\s*\\(\\s*\\)\\s*!=\\s*EOF'), '_zf_has($1)').replace(RX('\\b(' + R + ')\\s*\\.\\s*peek\\s*\\(\\s*\\)\\s*!=\\s*EOF'), '_zf_hasl($1)');
    s = condRead(s, (c, after) => {
      let m; c = c.trim(); while (/^\(.*\)$/s.test(c) && endOf(c, 0) === c.length - 1) c = c.slice(1, -1).trim();
      if ((m = RX('^_zf_brd\\((' + R + '), [\\s\\S]*\\)$', 'u').exec(c))) return { c: '_zf_hasc(' + m[1] + ')', rd: c + ';' };
      if ((m = RX('^(' + R + ')\\s*>>([\\s\\S]*)$', 'u').exec(c))) return { c: '_zf_has(' + m[1] + ')', rd: reads(m[1], m[2]) };
      if ((m = RX('^(?:std\\s*::\\s*)?getline\\s*\\(\\s*(' + R + ')(\\s*>>\\s*(?:std\\s*::\\s*)?ws)?\\s*,([\\s\\S]*)\\)$', 'u').exec(c))) { const rd = gl([m[1] + (m[2] || ''), ...top(m[3])]); return { c: '_zf_has' + (/_zf_rt/.test(rd) ? '' : 'l') + '(' + m[1] + ')', rd }; }
      if ((m = RX('^(' + R + ')\\s*\\.\\s*get\\s*\\(\\s*([^()]+)\\)$', 'u').exec(c))) return { c: '_zf_hasc(' + m[1] + ')', rd: m[2].trim() + ' = _zf_rh(' + m[1] + ');' };
      if ((m = RX('^(?:!\\s*(' + R + ')\\s*\\.\\s*eof\\s*\\(\\s*\\)|(' + R + ')(?:\\s*\\.\\s*good\\s*\\(\\s*\\))?)$', 'u').exec(c)) && /^\s*\{/.test(after)) {
        const h = m[1] || m[2]; if (m[2] && !/^\s*\{\s*[^;]*(?:>>|getline)/.test(after)) return null;
        const g = after.indexOf('getline'), t = after.search(RX(h + '\\s*>>', 'u')); return m[2] && !after ? null : { c: '_zf_has' + (g >= 0 && (t < 0 || g < t) ? 'l' : '') + '(' + h + ')' };
      }
      return null;
    });
    s = brd(s, types, s0);
    // provjera otvaranja
    s = s.replace(RX('!\\s*(' + HN + ')\\s*\\.\\s*(?:is_open|good)\\s*\\(\\s*\\)|\\b(' + HN + ')\\s*\\.\\s*(?:fail|bad)\\s*\\(\\s*\\)|!\\s*(' + HN + ')(?![\\p{L}\\p{N}_.])'), (m, a, b, c) => '!_zf_ok(' + (a || b || c) + ')').replace(RX('\\b(' + HN + ')\\s*\\.\\s*(?:is_open|good)\\s*\\(\\s*\\)'), '_zf_ok($1)').replace(RX('\\bif\\s*\\(\\s*(' + HN + ')\\s*\\)'), 'if (_zf_ok($1))');
    s = call(s, '(?:\\bstd\\s*::\\s*)?\\bgetline\\s*\\(', a => (RX('^' + R + '(?:\\s*>>\\s*(?:std\\s*::\\s*)?ws)?$', 'u').test(a[0]) ? gl(a).slice(0, -1) : null));
    s = s.replace(RX('\\b(' + R + ')\\s*>>([^;]*);'), (m, h, l) => reads(h, l));
    s = s.replace(RX('\\b(' + R + ')\\s*\\.\\s*get\\s*\\(\\s*\\)'), '_zf_rh($1)').replace(RX('\\b(' + R + ')\\s*\\.\\s*get\\s*\\(\\s*([^(),]+)\\)'), '$2 = _zf_rh($1)');
    // d << "1\n2\n3" → svaki redak posebno
    s = s.replace(RX('\\b(_zf(?:w_|r_(?=zfp_))[\\p{L}\\p{N}_]+)\\s*<<[^;{}]*;'), (m, w) => m.replace(RX(S0 + '(\\d+)' + S1), (q, i) => { const t = A[+i]; return /^"/.test(t) && /[^\\]\\n(?!"$)/.test(t) ? t.slice(1, -1).split(/(?<=(?:^|[^\\])\\n)/).filter(Boolean).map(x => lit(A, '"' + x + '"')).join('; ' + w + ' << ') : q; }));
    s = s.replace(RX('\\b(_zf(?:w_|r_(?=zfp_))([\\p{L}\\p{N}_]+))\\s*<<'), (m, w, n) => 'cout << ' + lit(A, '"' + M0 + n + M1 + '"') + ' <<').replace(RX('\\b_zf(?:w_|r_(?=zfp_))([\\p{L}\\p{N}_]+)\\s*\\.\\s*put\\s*\\(([^;]*)\\)\\s*;'), (m, n, x) => 'cout << ' + lit(A, '"' + M0 + n + M1 + '"') + ' << ' + x + ';');
    s = call(s, '(?<![\\p{L}\\p{N}_.])(remove|rename)\\s*\\(', (a, m) => (m[1] === 'rename' && a.length === 2 ? '_zf_ren(' + a.join(', ') + ')' : m[1] === 'remove' && a.length === 1 ? '_zf_del(' + a[0] + ')' : null));
    s = rew(s); left(s, 'cpp'); s = autoClose(okPass(s), '_zfw_'); s = marks(s, A);
    return { s: barriers(s, /\bcout\s*<</g), A };
  }
  // povratak na početak: zatvori i ponovno otvori
  const rew = s => { if (/^(?:c|cpp|pseudo)$/.test(TO)) return s.replace(RX('_zf_rew\\((' + HN + ')\\)'), '_zf_seek($1, 0)'); for (let g = 0; g < 50; g++) { const m = RX('_zf_rew\\((' + HN + ')\\)', 'u').exec(s); if (!m) break; const o = [...s.slice(0, m.index).matchAll(RX(m[1] + '\\s*=\\s*_zf_or(?:b)?\\('))].pop(); if (/^_zfr_zfp_/.test(m[1])) bad('čitanje i pisanje iste datoteke odjednom (radi u C++-u, C-u i pseudokodu)'); if (!o) bad('povratak na početak datoteke ' + m[1].slice(5)); const a = o.index + o[0].length - 1; s = s.slice(0, m.index) + '_zf_close(' + m[1] + '); ' + m[1] + ' = _zf_or(' + s.slice(a + 1, endOf(s, a)) + ')' + s.slice(m.index + m[0].length); } return s; };
  // binarni zapis cijele varijable: &x, sizeof(x) | p, sizeof(p) | p, n * sizeof(int) | s, s.size() → x
  function bx(p, sz, s, rd) {
    p = p.trim(); sz = sz.replace(/\s+/g, '').replace(/\bsizeof(\w+)/g, 'sizeof($1)').replace(/(?<!sizeof)\(int\)|\bstruct(?=\w)/g, ''); const amp = p[0] === '&', x = p.replace(/^&\s*/, '').trim(), q = x.replace(/\s+/g, ''), n = (/^[\p{L}_][\p{L}\p{N}_]*/u.exec(q) || [])[0]; if (!n) bad('binarni zapis ' + p);
    const no = () => bad('binarni zapis kojemu veličina nije cijela varijabla (' + sz.replace(/[\uE000-\uF8FF]/g, '') + ')'), dcl = t => RX('(?<![\\p{L}\\p{N}_])' + t + '\\s+(?:[^;()]*[,\\s])?' + n + '(?![\\p{L}\\p{N}_])').test(s);
    if (!amp && !rd && (sz === q + '.size()' || sz === q + '.length()' || sz === 'strlen(' + q + ')')) return x;
    if (sz === 'sizeof(' + q + ')') { if (!amp && !RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*\\[\\s*\\w+\\s*\\]').test(s)) no(); } else if (amp) { const t = /^sizeof\((\w+)\)$/.exec(sz); if (!t || q === n && !dcl(t[1])) no(); }
    else { const d = RX('(\\w+)\\s+(?:[^;()]*[,\\s])?' + n + '\\s*\\[\\s*(\\w+)\\s*\\]').exec(s); if (!d || q !== n || !['sizeof(' + d[1] + ')', 'sizeof(' + n + '[0])', 'sizeof(*' + n + ')'].some(t => sz === d[2] + '*' + t || sz === t + '*' + d[2])) no(); }
    { const d = new RegExp('(?:^|[;{}(])\\s*(?:struct\\s+)?([A-Za-z_]\\w*)\\s+(?:[^;()]*[,\\s])?' + n + '\\s*(?:[=;,\\[)])', 'mu').exec(s), z = d && TO === 'pseudo' && (new RegExp('\\bstruct\\s+' + d[1] + '\\s*\\{([^{}]*)\\}').exec(s) || new RegExp('\\{([^{}]*)\\}\\s*' + d[1] + '\\s*;').exec(s)); if (z && q === n && /\bchar\s+[^;]*\[/.test(z[1])) bad('binarni zapis strukture s poljem char u pseudokod'); }
    if (TO === 'pseudo' && RX('\\bchar\\s+(?:[^;()]*[,\\s])?' + n + '\\s*\\[').test(s) && q === n) bad('binarni zapis polja char u pseudokod');
    return x;
  }
  // čitanje jednostavne varijable je pridruživanje (inače bi prijevod izostavio njezinu deklaraciju)
  const brd = (s, T, s0) => s.replace(RX('_zf_brd\\((_zfr_[\\p{L}\\p{N}_]+), ([^;()]*(?:\\([^;()]*\\)[^;()]*)*)\\)(?=\\s*;|\\s*\\n)'), (m, h, x) => { const n = (/^[\p{L}_][\p{L}\p{N}_]*/u.exec(x) || [])[0], t = tyOf(T, x), a = RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*\\[').test(s0) && n === x.trim(); return !t || t === 'string' || a ? m : x + ' = _zf_bv' + { int: 'i', double: 'd', char: 'c' }[t] + '(' + h + ')'; });
  const marks = (s, A) => { A.forEach((x, i) => { if (x.includes(M0)) s = s.split(S0 + i + S1).join(x); }); return s; };
  // što nije pretvoreno, ne prevodi se
  function left(s, lang) {
    const m = RX('(?<![\\p{L}\\p{N}_])(' + HN + ')\\s*(\\.\\s*[\\p{L}_]+|<<|>>)', 'u').exec(s); if (m) bad(m[1].slice(5).replace(/^zfp_/, '') + m[2].replace(/\s/g, ''));
    const T = { cpp: /\b[io]?fstream\b/, c: /\bFILE\b|\bf(?:open|scanf|gets|getc|seek|tell|read|write)\s*\(|\brewind\s*\(/, java: /\b(?:Files|FileReader|FileWriter|File|FileInputStream|FileOutputStream)\b/, cs: /\bFile\s*\.\s*\w+|\b(?:StreamReader|StreamWriter|FileInfo|FileStream)\b/, js: /\bfs\s*\.\s*\w+/, py: /(?<![\w.])open\s*\(|\bos\s*\.\s*\w+/, pseudo: /(?<![\p{L}\p{N}_])(?:datoteka|otvori)(?![\p{L}\p{N}_])/u }[lang], k = T.exec(s.replace(/^\s*(?:import|using|from)\b[^(\n]*$/gm, '')); if (k) bad(k[0].replace(/\s/g, ''));
  }

  /* ---------- C ---------- */
  function fC(code, types) {
    const { s: s0, A } = mask(code, 'c'); let s = helpers(s0, 'c', A);
    s = s.replace(/\bfprintf\s*\(\s*(?:stdout|stderr)\s*,\s*/g, 'printf(').replace(RX('\\brewind\\s*\\(\\s*(' + I + ')\\s*\\)|\\bfseek\\s*\\(\\s*(' + I + ')\\s*,\\s*0L?\\s*,\\s*(?:SEEK_SET|0)\\s*\\)'), (m, a, b) => '_zf_rew(' + (a || b) + ')').replace(/\bclearerr\s*\([^()]*\)\s*;/g, '').replace(/\bftell\s*\(/g, '_zf_tell(');
    s = call(s, '\\bfseek\\s*\\(', a => (/^(?:SEEK_SET|0)$/.test(a[2]) ? '_zf_seek(' + a[0] + ', ' + a[1] + ')' : /^(?:SEEK_CUR|1)$/.test(a[2]) ? '_zf_seek(' + a[0] + ', _zf_tell(' + a[0] + ') + ' + a[1] + ')' : /^0L?$/.test(a[1]) ? '_zf_send(' + a[0] + ')' : null));
    s = call(s, '\\bf(read|write)\\s*\\(', (a, m) => (a.length === 4 ? '_zf_b' + (m[1] === 'read' ? 'rd' : 'wr') + '(' + a[3] + ', ' + bx(a[0].replace(/^\(\s*(?:const\s+)?void\s*\*\s*\)\s*/, ''), a[2] === '1' ? a[1] : a[1] === '1' || a[1] === 'sizeof(char)' ? a[2] : a[2] + '*' + a[1], s0, m[1] === 'read') + ')' : null));
    const names = new Set(), op = [];
    s = s.replace(RX('\\bFILE\\s*\\*\\s*(' + I + ')(?=\\s*[,)])(?![^;(){}]*;)'), (m, n) => { names.add(n); return 'int ' + n; });
    s = s.replace(/\bFILE\s*(\*[^;]*);/g, (m, l) => top(l).map(x => { const q = RX('^\\*\\s*(' + I + ')\\s*(?:=\\s*([\\s\\S]+))?$', 'u').exec(x); if (!q) return bad('FILE ' + x); names.add(q[1]); return 'int ' + q[1] + (q[2] && q[2].trim() !== 'NULL' ? ' = ' + q[2] : '') + ';'; }).join(' '));
    // if ((d = fopen(…)) == NULL)
    s = s.replace(RX('\\bif\\s*\\(\\s*\\(\\s*(' + I + ')\\s*=\\s*(fopen\\s*\\([^;{}]*?\\))\\s*\\)\\s*([!=]=)\\s*NULL\\s*\\)'), (m, n, f, o) => n + ' = ' + f + '; if (' + n + ' ' + o + ' NULL)').replace(RX('\\bif\\s*\\(\\s*!\\s*\\(\\s*(' + I + ')\\s*=\\s*(fopen\\s*\\([^;{}]*?\\))\\s*\\)\\s*\\)'), '$1 = $2; if (!$1)');
    s = call(s, '\\bfopen\\s*\\(', a => { const q = unmask(a[1] || '', A), k = (q.match(/^"([rwa])[bt+]*"$/) || []), pl = q.includes('+'), b = q.includes('b') ? 'b' : ''; if (!k[1]) bad('fopen s načinom ' + q); return '_zf_o' + (pl ? 'p' + ({ a: 'a', w: 't' }[k[1]] || '') : k[1]) + b + '(' + a[0] + ')'; });
    for (const m of s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o(' + OKY + ')\\('))) op.push({ i: m.index, n: m[1], k: kd(m[2]) });
    s = rename(s, names, op, (n, t) => { const w = RX('\\b(?:fprintf|_zf_bwr)\\s*\\(\\s*' + n + '\\b|\\b(?:fputs|fputc|putc)\\s*\\([^;]*,\\s*' + n + '\\s*\\)').test(t), r = RX('\\b(?:fscanf|feof|fgetc|getc|_zf_(?!close|bwr|seek|send|tell)\\w+)\\s*\\(\\s*' + n + '\\b|\\bfgets\\s*\\([^;]*,\\s*' + n + '\\s*\\)').test(t); return w ? (r ? 'p' : 'w') : r ? 'r' : null; });
    const R = '_zfr_[\\p{L}\\p{N}_]+', isR = x => RX('^' + R + '$', 'u').test(x || ''), am = v => v.trim().replace(/^&\s*/, '');
    const scan = a => {
      const h = a[0], f = unmask(a[1] || '', A).slice(1, -1), v = a.slice(2); let k = 0;
      return [...f.matchAll(/(\s*)%(\*)?(\d*)(l*[dfiu]|hd|g|lf|s|c|\[\^[^\]]+\])/g)].map((m, z, all) => {
        const t = m[4], gr = f.slice(m.index + m[0].length, z + 1 < all.length ? all[z + 1].index : f.length).trim(); if (m[2]) return /^\[/.test(t) ? '_zf_skip(' + h + ');' : /^c/.test(t) ? '' : bad('fscanf s %*' + t);
        const x = v[k++]; if (!x) return bad('fscanf'); if (gr.length === 1 && /[diufg]$/.test(t)) return am(x) + ' = ' + (/[fg]$/.test(t) ? 'atof' : 'atoi') + '(_zf_rt(' + h + ', ' + lit(A, '"' + gr + '"') + '));'; if (/^l*[diu]$|^hd$/.test(t)) return am(x) + ' = _zf_ri(' + h + ');'; if (/[fg]$/.test(t)) return am(x) + ' = _zf_rd(' + h + ');';
        if (t === 's') return 'strcpy(' + x + ', _zf_rs(' + h + '));'; if (t === 'c') return am(x) + ' = _zf_r' + (m[1] ? 'c' : 'h') + '(' + h + ');'; if (/^\[\^\\n\]$/.test(t)) return 'strcpy(' + x + ', ' + (m[1] ? '_zf_rt(' + h + ', ' + lit(A, '"\\n"') + ')' : '_zf_rl(' + h + ')') + ');'; if (/^\[\^[^\\]\]$/.test(t) && gr === t[2]) return 'strcpy(' + x + ', _zf_rt(' + h + ', ' + lit(A, '"' + t[2] + '"') + '));'; return bad('fscanf s %' + t);
      }).join(' ');
    };
    // redak bez '\n': strcspn iza fgets nije potreban; bez njega redak sadrži prijelaz
    const cut = new Set(); s = s.replace(RX('\\b(' + I + ')\\s*\\[\\s*strcspn\\s*\\(\\s*\\1\\s*,\\s*(' + STR + ')\\s*\\)\\s*\\]\\s*=\\s*(?:0|' + STR + ')\\s*;'), (m, n) => { cut.add(n); return ''; });
    const gets = a => 'strcpy(' + a[0] + ', _zf_rl(' + a[2] + '));';
    for (const m of s.matchAll(RX('\\bfgets\\s*\\(\\s*(' + I + ')\\s*,[^,;]*,\\s*' + R + '\\s*\\)'))) if (!cut.has(m[1])) s = s.replace(RX('\\b(f?printf\\s*\\((?:\\s*' + HN + '\\s*,)?\\s*)(' + STR + ')(\\s*,\\s*' + m[1] + '\\s*\\))'), (w, a, f, b) => { const t = unmask(f, A); return /%s"$/.test(t) ? a + lit(A, t.slice(0, -1) + '\\n"') + b : w; }).replace(RX('\\bfputs\\s*\\(\\s*' + m[1] + '\\s*,\\s*(' + HN + ')\\s*\\)'), (w, h) => 'fprintf(' + h + ', ' + lit(A, '"%s\\n"') + ', ' + m[1] + ')');
    const ints = new Set();
    s = condRead(s, (c, after) => {
      let m; c = c.trim(); const arg = (re) => { const q = RX('^(?:\\(\\s*)?' + re + '\\s*\\(', 'u').exec(c); if (!q) return null; const o = q[0].length - 1, e = endOf(c, o); return e < 0 ? null : [top(c.slice(o + 1, e)), c.slice(e + 1).trim()]; };
      if ((m = RX('^(?:\\(\\s*)?(_zf_brd\\((' + R + '), [^<>=!]*\\))\\s*(?:==\\s*\\w+|>\\s*0)?$', 'u').exec(c))) return { c: '_zf_hasc(' + m[2] + ')', rd: m[1] + ';' };
      let r = arg('fscanf'); if (r && isR(r[0][0]) && /^(?:==\s*\d+|!=\s*EOF|>\s*0|>=\s*1)$/.test(r[1])) return { c: (/^"\s*%(?:\[|c)/.test(unmask(r[0][1], A)) ? (/%\[/.test(unmask(r[0][1], A)) ? '_zf_hasl(' : /^"\s/.test(unmask(r[0][1], A)) ? '_zf_has(' : '_zf_hasc(') : '_zf_has(') + r[0][0] + ')', rd: scan(r[0]) };
      r = arg('fgets'); if (r && isR(r[0][2]) && /^(?:!=\s*NULL)?$/.test(r[1])) return { c: '_zf_hasl(' + r[0][2] + ')', rd: gets(r[0]) };
      if ((m = RX('^\\(\\s*(' + I + ')\\s*=\\s*(?:fgetc|getc)\\s*\\(\\s*(' + R + ')\\s*\\)\\s*\\)\\s*!=\\s*EOF$', 'u').exec(c))) { ints.add(m[1]); return { c: '_zf_hasc(' + m[2] + ')', rd: m[1] + ' = _zf_rh(' + m[2] + ');' }; }
      if ((m = RX('^!\\s*feof\\s*\\(\\s*(' + R + ')\\s*\\)$', 'u').exec(c))) { const g = after.indexOf('fgets'), t = after.indexOf('fscanf'); return { c: '_zf_has' + (g >= 0 && (t < 0 || g < t) ? 'l' : '') + '(' + m[1] + ')' }; }
      return null;
    });
    if (/(?:[=(,!<>+]|\breturn)\s*_zf_b(?:rd|wr)\(/.test(s)) bad('vrijednost funkcije ' + (/_zf_brd/.test(s) ? 'fread' : 'fwrite'));
    s = brd(s, types, s0);
    for (const n of ints) s = s.replace(RX('\\bint\\s+([^;(){}]*(?<![\\p{L}\\p{N}_])' + n + '(?![\\p{L}\\p{N}_])[^;(){}]*);'), (m, l) => { const P = top(l), a = P.filter(x => RX('^' + n + '\\s*(?:=|$)', 'u').test(x)), b = P.filter(x => !a.includes(x)); return a.length ? 'char ' + n + ';' + (b.length ? ' int ' + b.join(', ') + ';' : '') : m; });
    s = s.replace(RX('!\\s*(' + HN + ')(?![\\p{L}\\p{N}_])|\\b(' + HN + ')\\s*==\\s*NULL|\\bNULL\\s*==\\s*(' + HN + ')'), (m, a, b, c) => '!_zf_ok(' + (a || b || c) + ')').replace(RX('\\b(' + HN + ')\\s*!=\\s*NULL'), '_zf_ok($1)').replace(RX('\\bif\\s*\\(\\s*(' + HN + ')\\s*\\)'), 'if (_zf_ok($1))');
    s = call(s, '\\bfscanf\\s*\\(', a => (isR(a[0]) ? scan(a).replace(/;$/, '') : null));
    s = call(s, '\\bfgets\\s*\\(', a => (isR(a[2]) ? gets(a).slice(0, -1) : null));
    s = s.replace(RX('\\b(?:fgetc|getc)\\s*\\(\\s*(' + R + ')\\s*\\)'), '_zf_rh($1)').replace(RX('\\bfclose\\s*\\(\\s*(' + HN + ')\\s*\\)'), '_zf_close($1)').replace(RX('\\bfflush\\s*\\(\\s*' + HN + '\\s*\\)\\s*;'), '');
    const mk = n => M0 + n.slice(5) + M1;
    s = call(s, '\\bfprintf\\s*\\(', a => { if (!RX(WH, 'u').test(a[0])) return null; const f = unmask(a[1], A); if (f[0] !== '"') return 'printf(' + lit(A, '"' + mk(a[0]) + '%s"') + ', ' + a[1] + ')'; return 'printf(' + [lit(A, '"' + mk(a[0]) + f.slice(1)), ...a.slice(2)].join(', ') + ')'; });
    s = call(s, '\\bfputs\\s*\\(', a => (RX(WH, 'u').test(a[1] || '') ? (/^"/.test(unmask(a[0], A)) ? 'printf(' + lit(A, '"' + mk(a[1]) + unmask(a[0], A).slice(1).replace(/%/g, '%%')) + ')' : 'printf(' + lit(A, '"' + mk(a[1]) + '%s"') + ', ' + a[0] + ')') : null));
    s = call(s, '\\b(?:fputc|putc)\\s*\\(', a => (RX(WH, 'u').test(a[1] || '') ? 'printf(' + lit(A, '"' + mk(a[1]) + '%c"') + ', ' + a[0] + ')' : null));
    s = call(s, '\\bperror\\s*\\(', a => 'printf(' + lit(A, '"%s: datoteka ne postoji\\n"') + ', ' + a[0] + ')');
    s = call(s, '(?<![\\p{L}\\p{N}_.])(remove|rename)\\s*\\(', (a, m) => (m[1] === 'rename' ? '_zf_ren(' + a.join(', ') + ')' : '_zf_del(' + a[0] + ')'));
    s = s.replace(/\bexit\s*\(\s*(?:EXIT_FAILURE|\d+)\s*\)\s*;/g, m => (/\bmain\s*\(/.test(s) ? 'return 1;' : m));
    s = rew(s); left(s, 'c'); s = autoClose(okPass(s), '_zfw_'); s = marks(s, A);
    if (/_zf_(?:has|ex)/.test(s) && !/stdbool/.test(s)) s = '#include <stdbool.h>\n' + s; if (/\bstrcpy\b/.test(s) && !/string\.h/.test(s)) s = '#include <string.h>\n' + s;
    return { s: barriers(s, /\bprintf\s*\(/g), A };
  }

  /* ---------- Java i C# ---------- */
  function wrOut(s, A, P) { // d.println(x) → System.out.println("⟦d⟧" + (x))
    for (const [m, o, nl] of P) s = call(s, '\\b_zfw_([\\p{L}\\p{N}_]+)\\s*\\.\\s*' + m + '\\s*\\(', (a, q) => {
      const k = M0 + q[1] + M1; if (nl === 'f') { const f = unmask(a[0], A); if (!/^"/.test(f)) bad(m + ' bez zapisanog formata'); return o + '(' + [lit(A, '"' + k + f.slice(1)), ...a.slice(1)].join(', ') + ')'; }
      if (a.length > 1 && /^"/.test(unmask(a[0], A))) return o + '(' + [lit(A, '"' + k + unmask(a[0], A).slice(1)), ...a.slice(1)].join(', ') + ')';
      if (!a.length) return o + '(' + lit(A, '"' + k + '"') + ')';
      const x = unmask(a[0], A); if (/^"[^"]*"$/.test(x) && RX('^' + STR + '$', 'u').test(a[0])) return o + '(' + lit(A, '"' + k + x.slice(1)) + ')';
      if (/^\$"/.test(x) && RX('^' + STR + '$', 'u').test(a[0])) return o + '(' + lit(A, '$"' + k + x.slice(2)) + ')';
      return o + '(' + lit(A, '"' + k + '"') + ' + ' + (RX('^(?:' + I + '|' + STR + ')(?:\\.' + I + '|\\[[^\\]]*\\])*$|^' + STR + '\\s*\\+(?![\\s\\S]*[-?:<>=]).*$', 'su').test(a[0]) ? a[0] : '(' + a[0] + ')') + ')';
    });
    return s;
  }
  // while ((red = d.readLine()) != null), for (…), red = …; while (red != null) { …; red = …; }
  function nullLoop(s, RL, STRT) {
    s = s.replace(RX('\\bfor\\s*\\(\\s*(?:' + STRT + '\\s+)(' + I + ')\\s*=\\s*(' + RL + ')\\s*;\\s*\\1\\s*!=\\s*null\\s*;\\s*\\1\\s*=\\s*\\2\\s*\\)'), STRT + ' $1; while (($1 = $2) != null)');
    for (const m of [...s.matchAll(RX('((?:' + STRT + '\\s+)?)(' + I + ')\\s*=\\s*(' + RL + ')\\s*;\\s*while\\s*\\(\\s*\\2\\s*!=\\s*null\\s*\\)\\s*\\{'))].reverse()) {
      const b = m.index + m[0].length - 1, e = endOf(s, b), body = s.slice(b + 1, e), t = RX(m[2] + '\\s*=\\s*' + m[3].replace(/[.()\\]/g, '\\$&') + '\\s*;\\s*$', 'u').exec(body); if (!t) continue;
      s = s.slice(0, m.index) + (m[1] ? STRT + ' ' + m[2] + '; ' : '') + 'while ((' + m[2] + ' = ' + m[3] + ') != null) {' + body.slice(0, t.index) + s.slice(e);
    }
    return s;
  }
  function fJava(code) {
    const { s: s0, A } = mask(code, 'java'); let s = helpers(s0, 'java', A).replace(/\bjava\.(?:io|util|nio\.file|nio\.charset)\.(?=[A-Z]\w*\b(?!\s*;))/g, '').replace(/^[ \t]*import\s+java\.(?:io|nio)\.[^;]*;[ \t]*\n?/gm, '').replace(/\)(\s*)throws\s+[\w.,\s]+?(?=\s*\{)/g, ')');
    const names = new Set(), op = [], RT = 'Scanner|BufferedReader|FileReader', WT = 'PrintWriter|BufferedWriter|FileWriter';
    // naziv iz ugniježđenih konstruktora
    const inner = x => { let app = false; for (;;) { const m = /^new\s+(\w+)\s*\(/.exec(x.trim()); if (!m) { const p = /^(?:Path\s*\.\s*of|Paths\s*\.\s*get)\s*\(([\s\S]*)\)$/.exec(x.trim()); return { n: p ? p[1] : x.trim(), app }; } const o = m[0].length - 1, a = top(x.trim().slice(o + 1, -1)); if (/\btrue\b/.test(a[1] || '') && m[1] === 'FileWriter') app = true; x = a[0] || ''; } };
    s = s.replace(RX('\\bFile\\s+(' + I + ')\\s*=\\s*new\\s+File\\s*\\(([^;]*)\\)\\s*;'), 'String $1 = $2;').replace(RX('\\bFile\\s+(' + I + ')(?=\\s*[,)])'), 'String $1').replace(RX('\\bPath\\s+(' + I + ')\\s*=\\s*(?:Path\\s*\\.\\s*of|Paths\\s*\\.\\s*get)\\s*\\(([^;]*)\\)\\s*;'), 'String $1 = $2;');
    // try s resursima
    for (let g = 0; g < 20; g++) { const m = /\btry\s*\(/.exec(s); if (!m) break; const o = m.index + m[0].length - 1, e = endOf(s, o), b = s.indexOf('{', e), z = endOf(s, b), ds = top(s.slice(o + 1, e), ';').filter(Boolean), nm = ds.map(d => RX('(' + I + ')\\s*=', 'u').exec(d)[1]); s = s.slice(0, m.index) + 'try {' + ds.map(d => d.replace(/^final\s+/, '') + ';').join(' ') + s.slice(b + 1, z) + nm.map(n => n + '.close();').join(' ') + '}' + s.slice(z + 1); if (!/^\s*(?:catch|finally)/.test(s.slice(s.indexOf('}', z)))) { /* ostaje obični blok */ } }
    s = s.replace(RX('\\b(' + RT + '|' + WT + ')\\s+(' + I + ')\\s*=\\s*(new\\s+[^;]*);'), (m, t, n, x) => { const q = inner(x); if (/^System\s*\./.test(q.n) || t === 'Scanner' && !/\bFile|\bPath/.test(x) && !RX('^' + I + '$', 'u').test(q.n)) return m; if (t === 'Scanner' && !/\bFile|\bPath/.test(x) && !RX('\\bString\\s+' + q.n + '\\b', 'u').test(s)) return m; names.add(n); return 'int ' + n + ' = _zf_o' + (RX('^(?:' + RT + ')$', 'u').test(t) ? 'r' : q.app ? 'a' : 'w') + '(' + q.n + ');'; });
    s = s.replace(RX('\\b(' + RT + '|' + WT + ')\\s+(' + I + ')\\s*=\\s*null\\s*;'), (m, t, n) => { names.add(n); return 'int ' + n + ';'; }).replace(RX('\\b(' + RT + '|' + WT + ')\\s+(' + I + ')\\s*(?=[;,)])'), (m, t, n) => { if (t === 'Scanner' && !/new\s+File/.test(s0)) return m; names.add(n); return 'int ' + n; });
    for (const n of names) s = s.replace(RX('(?<![\\p{L}\\p{N}_.]|int )(' + n + ')\\s*=\\s*(new\\s+(\\w+)[^;]*);'), (m, v, x, t) => { const q = inner(x); return n + ' = _zf_o' + (RX('^(?:' + RT + ')$', 'u').test(t) ? 'r' : q.app ? 'a' : 'w') + '(' + q.n + ');'; }).replace(RX('\\bif\\s*\\(\\s*' + n + '\\s*!=\\s*null\\s*\\)\\s*'), '');
    s = s.replace(/\bint\s+(\w+)\s*;(\s*(?:\uE003\d+\uE004\s*)*)\1\s*=\s*_zf_o/g, '$2int $1 = _zf_o');
    // cijela datoteka
    s = filesJ(s, A);
    for (const m of s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o(' + OKY + ')\\('))) op.push({ i: m.index, n: m[1], k: kd(m[2]) }), names.add(m[1]);
    s = rename(s, names, op, (n, t) => (RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*\\.\\s*(?:print|write|append|newLine|format)').test(t) ? 'w' : RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*\\.\\s*(?:next|hasNext|read)').test(t) ? 'r' : null));
    const R = '_zfr_[\\p{L}\\p{N}_]+', r1 = (m, t) => { s = s.replace(RX('\\b(' + R + ')\\s*\\.\\s*' + m + '\\s*\\(\\s*\\)' + (/\\\(/.test(t) ? '' : '')), t); };
    s = s.replace(RX('\\b(' + HN + ')\\s*\\.\\s*close\\s*\\(\\s*\\)'), '_zf_close($1)').replace(RX('\\b' + HN + '\\s*\\.\\s*flush\\s*\\(\\s*\\)\\s*;'), '');
    s = s.replace(RX('\\b(?:Integer\\s*\\.\\s*parseInt|Double\\s*\\.\\s*(parseDouble))\\s*\\(\\s*(' + R + ')\\s*\\.\\s*findWithinHorizon\\s*\\(\\s*(' + STR + ')\\s*,\\s*0\\s*\\)\\s*\\)'), (m, d, h, p) => (/^"\[-\+\.?\\\\d\]\+"$/.test(unmask(p, A)) ? '_zf_n' + (d ? 'd(' : 'i(') + h + ')' : m)).replace(RX('\\b(' + R + ')\\s*\\.\\s*findWithinHorizon\\s*\\(\\s*(' + STR + ')\\s*,\\s*0\\s*\\)\\s*\\.\\s*charAt\\s*\\(\\s*0\\s*\\)'), (m, h, p) => (unmask(p, A) === '"\\\\S"' ? '_zf_rz(' + h + ')' : m));
    s = s.replace(RX('\\bDouble\\s*\\.\\s*parseDouble\\s*\\(\\s*(' + R + ')\\s*\\.\\s*next\\s*\\(\\s*\\)\\s*\\)'), '_zf_rd($1)').replace(RX('\\bInteger\\s*\\.\\s*parseInt\\s*\\(\\s*(' + R + ')\\s*\\.\\s*next\\s*\\(\\s*\\)\\s*\\)'), '_zf_ri($1)').replace(RX('\\b(' + R + ')\\s*\\.\\s*next\\s*\\(\\s*\\)\\s*\\.\\s*charAt\\s*\\(\\s*0\\s*\\)'), '_zf_rc($1)');
    s = s.replace(RX('([;{}]\\s*)(' + R + ')\\s*\\.\\s*(?:nextLine|readLine)\\s*\\(\\s*\\)\\s*;'), '$1_zf_skip($2);');
    s = nullLoop(s, R + '\\s*\\.\\s*readLine\\s*\\(\\s*\\)', 'String'); const ch = new Set();
    s = condRead(s, c => { let m; if ((m = RX('^\\(\\s*(' + I + ')\\s*=\\s*(' + R + ')\\s*\\.\\s*readLine\\s*\\(\\s*\\)\\s*\\)\\s*!=\\s*null$', 'u').exec(c.trim()))) return { c: '_zf_hasl(' + m[2] + ')', rd: m[1] + ' = _zf_rl(' + m[2] + ');' }; if ((m = RX('^\\(\\s*(' + I + ')\\s*=\\s*(' + R + ')\\s*\\.\\s*read\\s*\\(\\s*\\)\\s*\\)\\s*!=\\s*-\\s*1$', 'u').exec(c.trim()))) { ch.add(m[1]); return { c: '_zf_hasc(' + m[2] + ')', rd: m[1] + ' = _zf_rh(' + m[2] + ');' }; } return null; });
    for (const n of ch) s = s.replace(RX('\\bint\\s+' + n + '\\s*;'), 'char ' + n + ';').replace(RX('\\(\\s*char\\s*\\)\\s*' + n + '(?![\\p{L}\\p{N}_])'), n);
    r1('next(?:Int|Long)', '_zf_ri($1)'); r1('nextDouble', '_zf_rd($1)'); r1('next', '_zf_rs($1)'); r1('(?:nextLine|readLine)', '_zf_rl($1)'); r1('hasNextLine', '_zf_hasl($1)'); r1('ready', '_zf_hasl($1)'); r1('hasNext(?:Int|Long|Double)?', '_zf_has($1)');
    s = s.replace(RX('\\(\\s*char\\s*\\)\\s*(' + R + ')\\s*\\.\\s*read\\s*\\(\\s*\\)'), '_zf_rh($1)');
    s = s.replace(RX('\\bnew\\s+File\\s*\\(((?:[^()]|\\([^()]*\\))*)\\)\\s*\\.\\s*(exists|isFile|delete)\\s*\\(\\s*\\)'), (m, a, f) => (f === 'delete' ? '_zf_del(' : '_zf_ex(') + a + ')').replace(RX('(?<![\\p{L}\\p{N}_.])(' + I + ')\\s*\\.\\s*(exists|isFile|delete)\\s*\\(\\s*\\)'), (m, a, f) => (f === 'delete' ? '_zf_del(' : '_zf_ex(') + a + ')').replace(RX('\\bnew\\s+File\\s*\\(((?:[^()]|\\([^()]*\\))*)\\)\\s*\\.\\s*renameTo\\s*\\(\\s*new\\s+File\\s*\\(((?:[^()]|\\([^()]*\\))*)\\)\\s*\\)'), '_zf_ren($1, $2)').replace(RX('(?<![\\p{L}\\p{N}_.])(' + I + ')\\s*\\.\\s*renameTo\\s*\\(\\s*(?:new\\s+File\\s*\\(([^()]*)\\)|([^()]+))\\s*\\)'), (m, a, b, c) => '_zf_ren(' + a + ', ' + (b || c) + ')').replace(/\.\s*getName\s*\(\s*\)/g, '');
    s = wrOut(s, A, [['println', 'System.out.println'], ['print', 'System.out.print'], ['write', 'System.out.print'], ['append', 'System.out.print'], ['newLine', 'System.out.println'], ['(?:printf|format)', 'System.out.printf', 'f']]);
    s = tryPass(s, 'System.out.println("datoteka ne postoji")');
    left(s, 'java'); s = marks(autoClose(s, '_zfr_'), A);
    return { s: barriers(s, /\bSystem\s*\.\s*out\s*\.\s*print/g), A };
  }
  let tmp = 0;
  // čitanje i pisanje cijele datoteke (Java Files, C# File)
  const whole = (s, A, RT) => {
    // for (String r : redci(N)) { … }
    s = s.replace(RX('\\b(?:for|foreach)\\s*\\(\\s*(?:var|' + RT + ')\\s+(' + I + ')\\s*(?::|in\\b)\\s*_zf_lines\\(((?:[^()]|\\([^()]*\\))*)\\)\\s*\\)'), (m, v, n) => { const h = 'dat' + (tmp++ || ''); return RT + ' ' + v + '; int ' + h + ' = _zf_or(' + n + '); /*zc:' + h + '*/ while (_zf_hasl(' + h + '))'; });
    for (;;) { const m = /\/\*zc:(\w+)\*\/ (while \(_zf_hasl\(\w+\)\))/.exec(s); if (!m) break; const b = m.index + m[0].length, z = stmtEnd(s, b), v = RX(RT + ' (' + I + '); int ' + m[1] + ' =', 'u').exec(s)[1], B = s.slice(b, z).trim(); s = s.slice(0, m.index) + m[2] + ' { ' + v + ' = _zf_rl(' + m[1] + '); ' + (B[0] === '{' ? B.slice(1, -1) : B) + '} _zf_close(' + m[1] + ');' + s.slice(z); }
    return s;
  };
  function filesJ(s, A) {
    const P = x => { const m = /^(?:Path\s*\.\s*of|Paths\s*\.\s*get)\s*\(([\s\S]*)\)$/.exec(x.trim()); return m ? m[1] : x.trim(); };
    s = call(s, '\\bFiles\\s*\\.\\s*(readString|readAllLines|lines|exists|delete|deleteIfExists|move)\\s*\\(', (a, m) => ({ readString: '_zf_all', readAllLines: '_zf_lines', lines: '_zf_lines', exists: '_zf_ex', delete: '_zf_del', deleteIfExists: '_zf_del', move: '_zf_ren' }[m[1]] + '(' + (m[1] === 'move' ? a.slice(0, 2).map(P).join(', ') : P(a[0])) + ')'));
    s = whole(s, A, 'String');
    s = s.replace(RX('\\bList\\s*<\\s*String\\s*>\\s*(' + I + ')\\s*=\\s*_zf_lines\\(((?:[^()]|\\([^()]*\\))*)\\)\\s*;'), (m, v, n) => { const h = 'dat' + (tmp++ || ''); return 'ArrayList<String> ' + v + ' = new ArrayList<>(); int ' + h + ' = _zf_or(' + n + '); while (_zf_hasl(' + h + ')) { ' + v + '.add(_zf_rl(' + h + ')); } _zf_close(' + h + ');'; });
    s = call(s, '\\bFiles\\s*\\.\\s*(writeString|write)\\s*\\(', (a, m) => { const h = 'dat' + (tmp++ || ''), app = a.slice(2).some(x => /APPEND/.test(x)), o = 'int ' + h + ' = _zf_o' + (app ? 'a' : 'w') + '(' + P(a[0]) + '); '; const x = a[1].replace(/\.\s*getBytes\s*\(\s*\)$/, ''); return m[1] === 'writeString' || x !== a[1] ? o + h + '.print(' + x + '); ' + h + '.close()' : o + 'for (String zr : ' + x + ') { ' + h + '.println(zr); } ' + h + '.close()'; });
    if (/_zf_lines/.test(s)) { bad('čitanje svih redaka izvan petlje ili deklaracije liste'); } return s;
  }
  function fCs(code) {
    const { s: s0, A } = mask(code, 'cs'); let s = helpers(s0, 'cs', A).replace(/^[ \t]*using\s+System\.(?:IO|Text)\s*;[ \t]*\n?/gm, '').replace(/\bSystem\.IO\.(?=[A-Z])/g, '').replace(/\b(string|StreamReader|StreamWriter)\?(?=\s+\w+\s*[=;,)])/g, '$1');
    if (!/\bclass\s+\w+/.test(s)) { const u = /^(?:[ \t]*using\s+[\w.]+\s*;\s*|\s*\uE003\d+\uE004\s*)*/.exec(s)[0]; s = u + 'class Program\n{\n    static void Main()\n    {\n' + s.slice(u.length) + '\n    }\n}\n'; }
    const names = new Set(), op = [], X = (t, a) => (t === 'StreamReader' ? 'r' : /\btrue\b/.test(a[1] || '') ? 'a' : 'w');
    s = call(s, '\\bFile\\s*\\.\\s*(OpenText|CreateText|AppendText)\\s*\\(', (a, m) => 'new ' + (m[1] === 'OpenText' ? 'StreamReader(' + a[0] : 'StreamWriter(' + a[0] + (m[1] === 'AppendText' ? ', true' : '')) + ')');
    // using
    for (let g = 0; g < 30; g++) { const L = [...s.matchAll(RX('\\busing\\s+(?:var|StreamReader|StreamWriter)\\s+(' + I + ')\\s*(=[^;]*;)'))], m = L[L.length - 1]; if (!m) break; const t = /StreamReader/.test(m[0]) ? 'StreamReader' : 'StreamWriter', i = m.index + m[0].length; let d = 0, k = i; for (; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d < 0) break; } s = s.slice(0, m.index) + t + ' ' + m[1] + ' ' + m[2] + s.slice(i, k) + m[1] + '.Close();\n' + s.slice(k); }
    for (let g = 0; g < 30; g++) { const L = [...s.matchAll(/\busing\s*\(/g)], m = L[L.length - 1]; if (!m) break; const o = m.index + m[0].length - 1, e = endOf(s, o), z = stmtEnd(s, e + 1), d = s.slice(o + 1, e), n = RX('(' + I + ')\\s*=', 'u').exec(d)[1], B = s.slice(e + 1, z).trim(); s = s.slice(0, m.index) + d.replace(/^\s*var\b/, /StreamReader/.test(d) ? 'StreamReader' : 'StreamWriter') + '; ' + (B[0] === '{' ? B.slice(1, -1) : B) + ' ' + n + '.Close();' + s.slice(z); }
    s = s.replace(RX('\\b(?:var|StreamReader|StreamWriter)\\s+(' + I + ')\\s*=\\s*new\\s+(StreamReader|StreamWriter)\\s*\\(((?:[^();]|\\([^()]*\\))*)\\)\\s*;'), (m, n, t, a) => { names.add(n); return 'int ' + n + ' = _zf_o' + X(t, top(a)) + '(' + top(a)[0] + ');'; });
    s = s.replace(RX('\\b(?:StreamReader|StreamWriter|TextReader|TextWriter)\\s+(' + I + ')\\s*=\\s*null\\s*;'), (m, n) => { names.add(n); return 'int ' + n + ';'; }).replace(RX('\\b(?:StreamReader|StreamWriter|TextReader|TextWriter)\\s+(' + I + ')\\s*(?=[;,)])'), (m, n) => { names.add(n); return 'int ' + n; });
    for (const n of names) s = s.replace(RX('(?<![\\p{L}\\p{N}_.])' + n + '\\s*=\\s*new\\s+(StreamReader|StreamWriter)\\s*\\(((?:[^();]|\\([^()]*\\))*)\\)\\s*;'), (m, t, a) => n + ' = _zf_o' + X(t, top(a)) + '(' + top(a)[0] + ');').replace(RX('\\bif\\s*\\(\\s*' + n + '\\s*!=\\s*null\\s*\\)\\s*'), '');
    const F = { ReadAllText: '_zf_all', ReadAllLines: '_zf_lines', ReadLines: '_zf_lines', Exists: '_zf_ex', Delete: '_zf_del', Move: '_zf_ren' };
    s = call(s, '\\bFile\\s*\\.\\s*(ReadAllText|ReadAllLines|ReadLines|Exists|Delete|Move)\\s*\\(', (a, m) => F[m[1]] + '(' + (m[1] === 'Move' ? a.slice(0, 2).join(', ') : a[0]) + ')');
    s = whole(s, A, 'string');
    for (const m of [...s.matchAll(RX('\\b(?:string\\s*\\[\\s*\\]|var|List\\s*<\\s*string\\s*>)\\s*(' + I + ')\\s*=\\s*(?:new\\s+List\\s*<\\s*string\\s*>\\s*\\(\\s*)?_zf_lines\\(((?:[^()]|\\([^()]*\\))*)\\)\\s*(?:\\)|\\.\\s*ToList\\s*\\(\\s*\\))?\\s*;'))].reverse()) { const h = 'dat' + (tmp++ || ''), v = m[1]; s = s.slice(0, m.index) + 'List<string> ' + v + ' = new List<string>(); int ' + h + ' = _zf_or(' + m[2] + '); while (_zf_hasl(' + h + ')) { ' + v + '.Add(_zf_rl(' + h + ')); } _zf_close(' + h + ');' + s.slice(m.index + m[0].length).replace(RX('(?<![\\p{L}\\p{N}_.])' + v + '\\s*\\.\\s*Length\\b'), v + '.Count'); if (!/System\.Collections\.Generic/.test(s)) s = 'using System.Collections.Generic;\n' + s; }
    if (/_zf_lines/.test(s)) bad('čitanje svih redaka izvan petlje ili deklaracije');
    s = call(s, '\\bFile\\s*\\.\\s*(WriteAllText|AppendAllText|WriteAllLines|AppendAllLines)\\s*\\(', (a, m) => { const h = 'dat' + (tmp++ || ''), o = 'int ' + h + ' = _zf_o' + (/^App/.test(m[1]) ? 'a' : 'w') + '(' + a[0] + '); '; return /Text$/.test(m[1]) ? o + h + '.Write(' + a[1] + '); ' + h + '.Close()' : o + 'foreach (string zr in ' + a[1] + ') { ' + h + '.WriteLine(zr); } ' + h + '.Close()'; });
    s = s.replace(/\bEnvironment\s*\.\s*NewLine\b/g, () => lit(A, '"\\n"'));
    for (const m of s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o(' + OKY + ')\\('))) op.push({ i: m.index, n: m[1], k: kd(m[2]) }), names.add(m[1]);
    s = rename(s, names, op, (n, t) => (RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*\\.\\s*(?:Write|Flush|AutoFlush)').test(t) ? 'w' : RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*\\.\\s*(?:Read|Peek|EndOfStream)|_zf_\\w+\\(\\s*' + n + '\\b').test(t) ? 'r' : null));
    const R = '_zfr_[\\p{L}\\p{N}_]+';
    s = s.replace(RX('\\b(' + HN + ')\\s*\\.\\s*(?:Close|Dispose)\\s*\\(\\s*\\)'), '_zf_close($1)').replace(RX('\\b' + HN + '\\s*\\.\\s*(?:Flush\\s*\\(\\s*\\)|AutoFlush\\s*=\\s*\\w+)\\s*;'), '');
    s = s.replace(RX('\\bis\\s+not\\s+null\\b'), '!= null').replace(RX('([;{}]\\s*)(' + R + ')\\s*\\.\\s*ReadLine\\s*\\(\\s*\\)\\s*;'), '$1_zf_skip($2);');
    s = nullLoop(s, R + '\\s*\\.\\s*ReadLine\\s*\\(\\s*\\)', 'string'); const ch = new Set();
    s = condRead(s, c => { let m; if ((m = RX('^\\(\\s*(' + I + ')\\s*=\\s*(' + R + ')\\s*\\.\\s*ReadLine\\s*\\(\\s*\\)\\s*\\)\\s*!=\\s*null$', 'u').exec(c.trim()))) return { c: '_zf_hasl(' + m[2] + ')', rd: m[1] + ' = _zf_rl(' + m[2] + ');' }; if ((m = RX('^\\(\\s*(' + I + ')\\s*=\\s*(' + R + ')\\s*\\.\\s*Read\\s*\\(\\s*\\)\\s*\\)\\s*(?:!=\\s*-\\s*1|>=\\s*0)$', 'u').exec(c.trim()))) { ch.add(m[1]); return { c: '_zf_hasc(' + m[2] + ')', rd: m[1] + ' = _zf_rh(' + m[2] + ');' }; } return null; });
    for (const n of ch) s = s.replace(RX('\\bint\\s+' + n + '\\s*;'), 'char ' + n + ';').replace(RX('\\(\\s*char\\s*\\)\\s*' + n + '(?![\\p{L}\\p{N}_])'), n);
    s = s.replace(RX('\\b(' + R + ')\\s*\\.\\s*Peek\\s*\\(\\s*\\)\\s*(?:!=\\s*-\\s*1|>=\\s*0|>\\s*-\\s*1)'), (m, h) => (RX(h + '\\s*\\.\\s*ReadLine').test(s) ? '_zf_hasl(' : '_zf_hasc(') + h + ')').replace(RX('!\\s*(' + R + ')\\s*\\.\\s*EndOfStream\\b'), '_zf_hasl($1)').replace(RX('\\b(' + R + ')\\s*\\.\\s*EndOfStream\\s*==\\s*false\\b'), '_zf_hasl($1)').replace(RX('\\b(' + R + ')\\s*\\.\\s*EndOfStream\\b'), '!_zf_hasl($1)');
    s = s.replace(RX('\\(\\s*char\\s*\\)\\s*(' + R + ')\\s*\\.\\s*Read\\s*\\(\\s*\\)'), '_zf_rh($1)').replace(RX('\\b(' + R + ')\\s*\\.\\s*ReadLine\\s*\\(\\s*\\)'), '_zf_rl($1)').replace(RX('\\b(' + R + ')\\s*\\.\\s*ReadToEnd\\s*\\(\\s*\\)'), '_zf_rest($1)');
    s = s.replace(RX('\\bint\\s*\\.\\s*Parse\\s*\\(\\s*_zf_rs\\((' + R + ')\\)\\s*\\)'), '_zf_ri($1)').replace(RX('\\bint\\s*\\.\\s*Parse\\s*\\(\\s*_zf_rb\\('), '_zf_ni(\uE0F0').replace(RX('\\bdouble\\s*\\.\\s*Parse\\s*\\(\\s*_zf_rb\\('), '_zf_nd(\uE0F0').replace(RX('\uE0F0(' + R + ')\\)\\s*\\)'), '$1)').replace(RX('\\bdouble\\s*\\.\\s*Parse\\s*\\(\\s*_zf_rs\\((' + R + ')\\)\\s*(?:,[^()]*)?\\)'), '_zf_rd($1)').replace(RX('_zf_rs\\((' + R + ')\\)\\s*\\[\\s*0\\s*\\]'), '_zf_rc($1)');
    s = wrOut(s, A, [['WriteLine', 'Console.WriteLine'], ['Write', 'Console.Write']]);
    s = tryPass(s, 'Console.WriteLine("datoteka ne postoji")');
    left(s, 'cs'); s = marks(autoClose(s, '_zfr_'), A);
    return { s: barriers(rests(s), /\bConsole\s*\.\s*Write/g), A };
  }
  // d = open(N); x = ostatak(d); close(d) → x = cijela datoteka
  const rests = s => { s = s.replace(RX('(?:int\\s+)?(' + HN + ')\\s*=\\s*_zf_or\\(((?:[^()]|\\([^()]*\\))*)\\);?(\\s*)([^;\\n]*)_zf_rest\\(\\1\\)([^;\\n]*;?)(\\s*)_zf_close\\(\\1\\);?'), '$3$4_zf_all($2)$5$6'); return s; };

  /* ---------- JavaScript ---------- */
  function fJs(code) {
    let DS = null, c = code.replace(/^[ \t]*(?:(?:const|let|var)\s+(?:fs|\{[^}]*\})\s*=\s*require\s*\(\s*["'](?:node:)?fs["']\s*\)|import\s+[^;\n]*?from\s+["'](?:node:)?fs["'])\s*;?[ \t]*\n?/gm, m => { const d = /\{([^}]*)\}/.exec(m); if (d) DS = d[1].split(',').map(x => x.trim()); return ''; });
    { const d = /(?:const|let|var|import)\s+\{([^}]*)\}\s*(?:=\s*require\s*\(\s*|from\s+)["'](?:node:)?fs["']/.exec(code); if (d) for (const n of d[1].split(',').map(x => x.trim()).filter(Boolean)) c = c.replace(new RegExp('(?<![\\w.])' + n + '\\s*\\(', 'g'), 'fs.' + n + '('); }
    const { s: s0, A } = mask(c, 'js'); let s = helpers(s0, 'js', A);
    const names = new Set(), op = [];
    s = s.replace(RX('\\b(?:const|let|var)\\s+(' + I + ')\\s*=\\s*fs\\s*\\.\\s*openSync\\s*\\(((?:[^()]|\\([^()]*\\))*)\\)'), (m, n, a) => { a = top(a); const k = unmask(a[1] || '"r"', A)[1]; names.add(n); return 'let ' + n + ' = _zf_o' + k + '(' + a[0] + ')'; });
    const txt = '(?:\\bfs\\s*\\.\\s*readFileSync\\s*\\(((?:[^()]|\\([^()]*\\))*)\\)(?:\\s*\\.\\s*toString\\s*\\(\\s*\\))?)', NL = '\\s*\\.\\s*split\\s*\\(\\s*(?:' + STR + '|/\\\\r\\?\\\\n/)\\s*\\)', isNL = m => { const q = RX('split\\s*\\(\\s*(' + STR + ')', 'u').exec(m); return !q || /^["'`]\\n["'`]$/.test(unmask(q[1], A)); };
    const TK = '(?:\\s*\\.\\s*trim\\s*\\(\\s*\\))?\\s*\\.\\s*split\\s*\\(\\s*/\\\\s\\+/\\s*\\)(?:\\s*\\.\\s*filter\\s*\\([^;]*?\\))?', nm = a => top(a)[0];
    // let t = fs.readFileSync(N, 'utf8'); … t.split('\n') jednom → zajedno
    for (const m of [...s.matchAll(RX('\\b(?:const|let|var)\\s+(' + I + ')\\s*=\\s*(' + txt + ')\\s*;?[ \\t]*\\n?'))].reverse()) { const u = [...s.matchAll(RX('(?<![\\p{L}\\p{N}_.])' + m[1] + '(?![\\p{L}\\p{N}_])'))]; if (u.length === 2 && /^\s*\.\s*(?:trim\s*\(\s*\)\s*\.\s*)?split/.test(s.slice(u[1].index + m[1].length))) s = s.slice(0, m.index) + s.slice(m.index + m[0].length, u[1].index) + m[2] + s.slice(u[1].index + m[1].length); }
    const lp = (v, n, h, has, rd) => 'let ' + v + '; let ' + h + ' = _zf_or(' + n + '); /*zc:' + h + ':' + v + ':' + rd + '*/ while (_zf_' + has + '(' + h + '))';
    s = s.replace(RX('\\bfor\\s*\\(\\s*(?:const|let|var)\\s+(' + I + ')\\s+of\\s+' + txt + '((?:\\s*\\.\\s*trim\\s*\\(\\s*\\))?' + NL + ')\\s*\\)'), (m, v, a, x) => (isNL(m) ? lp(v, nm(a), 'dat' + (tmp++ || ''), 'hasl', 'rl') : m));
    s = s.replace(RX('\\bfor\\s*\\(\\s*(?:const|let|var)\\s+(' + I + ')\\s+of\\s+' + txt + TK + '(\\s*\\.\\s*map\\s*\\(\\s*(?:Number|parseFloat|parseInt|x\\s*=>\\s*parseInt\\(x\\))\\s*\\))?\\s*\\)'), (m, v, a, k) => lp(v, nm(a), 'dat' + (tmp++ || ''), 'has', k ? (/parseInt/.test(k) ? 'ri' : 'rn') : 'rs'));
    for (;;) { const m = RX('/\\*zc:([\\p{L}\\p{N}_]+):([\\p{L}\\p{N}_]+):(\\w+)\\*/ (while \\([^{]*?\\)\\))', 'u').exec(s); if (!m) break; const b = m.index + m[0].length, z = stmtEnd(s, b), B = s.slice(b, z).trim(); s = s.slice(0, m.index) + m[4] + ' { ' + m[2] + ' = _zf_' + m[3] + '(' + m[1] + '); ' + (B[0] === '{' ? B.slice(1, -1) : B) + '} _zf_close(' + m[1] + ');' + s.slice(z); }
    s = s.replace(RX('\\b(?:const|let|var)\\s+(' + I + ')\\s*=\\s*' + txt + '((?:\\s*\\.\\s*trim\\s*\\(\\s*\\))?' + NL + '(?:\\s*\\.\\s*filter\\s*\\([^;]*?\\))?|' + TK + '(?:\\s*\\.\\s*map\\s*\\(\\s*(?:Number|parseFloat|parseInt|x\\s*=>\\s*parseInt\\(x\\))\\s*\\))?)\\s*;?'), (m, v, a, x) => { const tk = /\/\\s\+\//.test(x); if (!tk && !isNL(m)) return m; const h = 'dat' + (tmp++ || ''); return 'let ' + v + ' = []; let ' + h + ' = _zf_or(' + nm(a) + '); while (_zf_has' + (tk ? '' : 'l') + '(' + h + ')) { ' + v + '.push(_zf_' + (tk ? (/map/.test(x) ? (/parseInt/.test(x) ? 'ri' : 'rn') : 'rs') : 'rl') + '(' + h + ')); } _zf_close(' + h + ');'; });
    s = s.replace(RX(txt), (m, a) => (/^0$/.test(nm(a)) ? m : '_zf_all(' + nm(a) + ')'));
    // Number: cijeli broj osim ako se u programu zapisuje decimalno (toFixed, 1.5)
    s = s.replace(/_zf_rn\(/g, /toFixed|parseFloat/.test(s) ? '_zf_rd(' : '_zf_ri(');
    s = call(s, '\\bfs\\s*\\.\\s*(writeFileSync|appendFileSync)\\s*\\(', (a, m) => { const h = 'dat' + (tmp++ || ''), ap = /^app/.test(m[1]) || /flag/.test(a[2] || ''); names.add(h); return 'let ' + h + ' = _zf_o' + (ap ? 'a' : 'w') + '(' + a[0] + '); fs.writeSync(' + h + ', ' + a[1] + '); fs.closeSync(' + h + ')'; });
    s = call(s, '\\bfs\\s*\\.\\s*(existsSync|unlinkSync|rmSync|renameSync)\\s*\\(', (a, m) => ({ existsSync: '_zf_ex(', unlinkSync: '_zf_del(', rmSync: '_zf_del(', renameSync: '_zf_ren(' }[m[1]] + (m[1] === 'renameSync' ? a.join(', ') : a[0]) + ')'));
    s = s.replace(RX('(?<![\\p{L}\\p{N}_])(' + I + ')\\s*=\\s*fs\\s*\\.\\s*openSync\\s*\\(((?:[^()]|\\([^()]*\\))*)\\)'), (m, n, a) => { a = top(a); names.add(n); return n + ' = _zf_o' + unmask(a[1] || '"r"', A)[1] + '(' + a[0] + ')'; });
    for (const m of s.matchAll(RX('\\bfs\\s*\\.\\s*(?:writeSync|closeSync)\\s*\\(\\s*(' + I + ')|_zf_\\w+\\(\\s*(' + I + ')\\s*\\)'))) if (m[1] || !/_zf_(?:ex|del|ren|all|o[rwa])/.test(m[0])) names.add(m[1] || m[2]);
    for (const m of s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o(' + OKY + ')\\('))) op.push({ i: m.index, n: m[1], k: kd(m[2]) }), names.add(m[1]);
    // imena predana funkcijama
    for (let g = 0; g < 3; g++) for (const f of s.matchAll(RX('\\bfunction\\s+(' + I + ')\\s*\\(([^)]*)\\)'))) for (const q of s.matchAll(RX('(?<!function\\s)(?<![\\p{L}\\p{N}_.])' + f[1] + '\\s*\\(([^()]*)\\)'))) top(q[1]).forEach((x, i) => { if (names.has(x) && top(f[2])[i]) names.add(top(f[2])[i]); });
    s = rename(s, names, op, (n, t) => (RX('writeSync\\s*\\(\\s*' + n + '\\b').test(t) ? 'w' : RX('_zf_(?:r\\w|has\\w?|skip)\\(\\s*' + n + '\\s*\\)').test(t) ? 'r' : null));
    s = s.replace(RX('\\bfs\\s*\\.\\s*closeSync\\s*\\(\\s*(' + HN + ')\\s*\\)'), '_zf_close($1)');
    s = s.replace(RX('\\bparse(Int|Float)\\s*\\(\\s*_zf_rb\\((' + HN + ')\\)\\s*\\)'), (m, t, h) => '_zf_n' + (t === 'Int' ? 'i(' : 'd(') + h + ')');
    s = s.replace(RX('\\bparseInt\\s*\\(\\s*_zf_rs\\((' + HN + ')\\)\\s*(?:,\\s*10\\s*)?\\)'), '_zf_ri($1)').replace(RX('\\bparseFloat\\s*\\(\\s*_zf_rs\\((' + HN + ')\\)\\s*\\)'), '_zf_rd($1)').replace(RX('\\bNumber\\s*\\(\\s*_zf_rs\\((' + HN + ')\\)\\s*\\)'), '_zf_ri($1)');
    s = call(s, '\\bfs\\s*\\.\\s*writeSync\\s*\\(', a => { const k = M0 + a[0].slice(5) + M1, x = unmask(a[1], A), one = RX('^' + STR + '$', 'u').test(a[1]); if (one && /\\n["'`]$/.test(x)) return 'console.log(' + lit(A, x[0] + k + x.slice(1, -3) + x[0]) + ')'; return 'process.stdout.write(' + (one ? lit(A, x[0] + k + x.slice(1)) : lit(A, '`' + k + '${' + x + '}`')) + ')'; });
    { const m = /\btry\s*\{/.exec(s); if (m) s = tryPass(s.replace(/\bcatch\s*\(\s*(\w+)\s*\)/g, 'catch (Exception $1)').replace(RX('(?<![\\p{L}\\p{N}_])(\\w+)\\.message\\b'), '$1.Message'), 'console.log("datoteka ne postoji")'); }
    left(s, 'js'); s = marks(autoCloseJs(s), A);
    return { s: barriers(s, /\bconsole\s*\.\s*log\s*\(|\bprocess\s*\.\s*stdout\s*\.\s*write\s*\(/g), A };
  }
  const autoCloseJs = s => s;

  /* ---------- Python ---------- */
  function fPy(code) {
    const { s: s0, A } = mask(code, 'py'); let s = helpers(s0, 'py', A).replace(/^[ \t]*import\s+os(?:\.path)?[ \t]*\n/gm, '');
    const mode = a => { const f = a.map(x => unmask(x, A)), m = f.find((x, i) => i && (/^["'][rwabt+x]+["']$/.test(x) || /^mode\s*=/.test(x))) || '"r"'; const k = /["']([rwa])[bt]*(\+)?/.exec(m); if (!k || k[2]) bad('open s načinom ' + m); return k[1]; };
    s = call(s, '(?<![\\p{L}\\p{N}_.])(?:io\\s*\\.\\s*)?open\\s*\\(', a => '_zf_o' + mode(a) + '(' + a[0] + ')');
    const ind = l => /^[ \t]*/.exec(l)[0], names = new Set(), blk = (L, i) => { const d = ind(L[i]).length; let j = i + 1; while (j < L.length && (!L[j].trim() || ind(L[j]).length > d)) j++; while (j > i + 1 && !L[j - 1].trim()) j--; return j; };
    let L = s.split('\n');
    // with open(N) as d, open(M, "w") as e:
    for (let i = L.length - 1; i >= 0; i--) {
      const m = RX('^([ \\t]*)with\\s+(.*):\\s*((?:\\uE003\\d+\\uE004)?)\\s*$', 'u').exec(L[i]); if (!m || !/_zf_o/.test(m[2])) continue;
      const P = top(m[2]).map(x => RX('^(_zf_o[rwa]\\([\\s\\S]*\\))\\s+as\\s+(' + I + ')$', 'u').exec(x) || bad('with ' + unmask(x, A))), j = blk(L, i), b = L.slice(i + 1, j), n = Math.min(...b.filter(x => x.trim()).map(x => ind(x).length));
      L.splice(i, j - i, ...P.map(p => m[1] + p[2] + ' = ' + p[1]), ...b.map(x => (x.trim() ? m[1] + x.slice(n) : x)), ...P.map(p => m[1] + p[2] + '.close()'));
    }
    // for red in open(N):
    for (let i = L.length - 1; i >= 0; i--) { const m = RX('^([ \\t]*)for\\s+(' + I + ')\\s+in\\s+(_zf_or\\(.*?\\))((?:\\.\\w+\\(\\s*\\))*)\\s*:(.*)$', 'u').exec(L[i]); if (!m) continue; const h = 'dat' + (tmp++ || ''), j = blk(L, i); L.splice(j, 0, m[1] + h + '.close()'); L.splice(i, 1, m[1] + h + ' = ' + m[3], m[1] + 'for ' + m[2] + ' in ' + h + m[4] + ':' + m[5]); }
    s = L.join('\n').replace(RX('_zf_or\\(((?:[^()]|\\([^()]*\\))*)\\)\\s*\\.\\s*read\\s*\\(\\s*\\)'), '_zf_all($1)');
    const op = []; for (const m of s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o([rwa])\\('))) names.add(m[1]);
    // datoteke kao parametri funkcija
    for (let g = 0; g < 3; g++) for (const f of s.matchAll(RX('\\bdef\\s+(' + I + ')\\s*\\(([^)]*)\\)'))) for (const q of s.matchAll(RX('(?<!def\\s)(?<![\\p{L}\\p{N}_.])' + f[1] + '\\s*\\(([^()]*)\\)'))) top(q[1]).forEach((x, i) => { const p = top(f[2])[i]; if (names.has(x) && p) names.add(p.replace(/\s*:.*$/, '')); });
    { // vrsta prema zadnjem otvaranju u istoj funkciji
      const ls = []; { let p = 0; for (const l of s.split('\n')) { ls.push(p); p += l.length + 1; } } const defs = []; L = s.split('\n'); L.forEach((l, i) => { if (/^\s*def\b/.test(l)) defs.push([ls[i], blk(L, i) < L.length ? ls[blk(L, i)] : s.length]); });
      const at = i => defs.find(d => i >= d[0] && i < d[1]) || null, same = (a, b) => at(a) === at(b), O = [...s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o([rwa])\\('))].map(m => ({ i: m.index, n: m[1], k: m[2] === 'r' ? 'r' : 'w' })), ed = [];
      for (const n of names) for (const m of s.matchAll(RX('(?<![\\p{L}\\p{N}_.])' + n + '(?![\\p{L}\\p{N}_])'))) { const o = O.filter(x => x.n === n && same(x.i, m.index)), p = o.filter(x => x.i <= m.index), f = at(m.index), t = f ? s.slice(f[0], f[1]) : s; ed.push([m.index, n, p.length ? p[p.length - 1].k : o.length ? o[0].k : RX('(?<![\\p{L}\\p{N}_])' + n + '\\s*\\.\\s*write|file\\s*=\\s*' + n + '\\b').test(t) ? 'w' : 'r']); }
      ed.sort((a, b) => b[0] - a[0]); for (const [i, n, k] of ed) s = s.slice(0, i) + '_zf' + k + '_' + n + s.slice(i + n.length);
    }
    void op;
    const R = '_zfr_[\\p{L}\\p{N}_]+', CV = t => (t === 'int' ? 'ri' : t === 'float' ? 'rd' : 'rs'), TKS = '(' + R + ')\\s*\\.\\s*read\\s*\\(\\s*\\)\\s*\\.\\s*split\\s*\\(\\s*\\)';
    L = s.split('\n');
    const nlv = new Set();
    // for red in d: for x in red.split(): … → riječ po riječ (redak se inače ne koristi)
    for (let i = L.length - 2; i >= 0; i--) { const m = RX('^([ \\t]*)for\\s+(' + I + ')\\s+in\\s+(' + R + ')\\s*:\\s*$', 'u').exec(L[i]); if (!m) continue; const j = blk(L, i), q = RX('^([ \\t]*for\\s+' + I + '\\s+in\\s+(?:map\\s*\\(\\s*(?:int|float)\\s*,\\s*)?)' + m[2] + '(?=(?:\\s*\\.\\s*r?strip\\s*\\(\\s*\\))?\\s*\\.\\s*split\\s*\\(\\s*\\))(.*)$', 'u').exec(L[i + 1]); if (!q || blk(L, i + 1) < j && L.slice(blk(L, i + 1), j).some(x => x.trim()) || RX('(?<![\\p{L}\\p{N}_])' + m[2] + '(?![\\p{L}\\p{N}_])', 'u').test(L.slice(i + 2, j).join('\n'))) continue; const k = ind(L[i + 1]).length - m[1].length; L.splice(i, j - i, (q[1] + m[3] + '.read()' + q[2].replace(/^\s*\.\s*r?strip\s*\(\s*\)/, '')).slice(k), ...L.slice(i + 2, j).map(x => x.slice(k))); }
    for (let i = L.length - 1; i >= 0; i--) {
      let m; const I0 = ind(L[i]), body = () => { const j = blk(L, i); return j > i + 1 ? ind(L.slice(i + 1, j).find(x => x.trim()) || I0 + '    ') : I0 + '    '; };
      const loop = (h, v, has, rd) => { const b = body(); const rest = L[i].slice(L[i].lastIndexOf(':') + 1); L.splice(i, 1, I0 + 'while _zf_' + has + '(' + h + '):' + rest, b + v + ' = _zf_' + rd + '(' + h + ')'); };
      if ((m = RX('^\\s*for\\s+(' + I + ')\\s+in\\s+(' + R + ')(?:\\s*\\.\\s*readlines\\s*\\(\\s*\\)|\\s*\\.\\s*read\\s*\\(\\s*\\)\\s*\\.\\s*splitlines\\s*\\(\\s*\\))?\\s*:', 'u').exec(L[i]))) { nlv.add(m[1]); loop(m[2], m[1], 'hasl', 'rl'); }
      else if ((m = RX('^\\s*for\\s+(' + I + ')\\s+in\\s+(?:map\\s*\\(\\s*(int|float)\\s*,\\s*)?' + TKS + '\\s*\\)?\\s*:', 'u').exec(L[i]))) loop(m[3], m[1], 'has', CV(m[2]));
      else if ((m = RX('^(\\s*)(' + I + ')\\s*=\\s*(?:list\\s*\\(\\s*)?(?:map\\s*\\(\\s*(int|float)\\s*,\\s*)?' + TKS + '[\\s)]*$', 'u').exec(L[i])) || (m = RX('^(\\s*)(' + I + ')\\s*=\\s*\\[\\s*(?:(int|float)\\s*\\(\\s*' + I + '\\s*\\)|' + I + ')\\s*for\\s+' + I + '\\s+in\\s+' + TKS + '\\s*\\]\\s*$', 'u').exec(L[i]))) L.splice(i, 1, I0 + m[2] + ' = []', I0 + 'while _zf_has(' + m[4] + '):', I0 + '    ' + m[2] + '.append(_zf_' + CV(m[3]) + '(' + m[4] + '))');
      else if ((m = RX('^(\\s*)(' + I + ')\\s*=\\s*(?:(' + R + ')\\s*\\.\\s*readlines\\s*\\(\\s*\\)|(' + R + ')\\s*\\.\\s*read\\s*\\(\\s*\\)\\s*\\.\\s*splitlines\\s*\\(\\s*\\)|\\[\\s*(' + I + ')(?:\\s*\\.\\s*r?strip\\s*\\([^()]*\\))?\\s+for\\s+\\5\\s+in\\s+(' + R + ')\\s*\\])\\s*$', 'u').exec(L[i]))) { const h = m[3] || m[4] || m[6]; L.splice(i, 1, I0 + m[2] + ' = []', I0 + 'while _zf_hasl(' + h + '):', I0 + '    ' + m[2] + '.append(_zf_rl(' + h + '))'); }
      else if ((m = RX('^(\\s*)(' + I + '(?:\\s*,\\s*' + I + ')+)\\s*=\\s*(?:map\\s*\\(\\s*(int|float)\\s*,\\s*)?(' + R + ')\\s*\\.\\s*readline\\s*\\(\\s*\\)\\s*\\.\\s*split\\s*\\(\\s*\\)\\s*\\)?\\s*$', 'u').exec(L[i]))) L.splice(i, 1, ...m[2].split(',').map(v => I0 + v.trim() + ' = _zf_' + CV(m[3]) + '(' + m[4] + ')'), I0 + '_zf_skip(' + m[4] + ')');
      else if ((m = RX('^\\s*while\\s+\\(?\\s*(' + I + ')\\s*:=\\s*(' + R + ')\\s*\\.\\s*readline\\s*\\(\\s*\\)\\s*\\)?\\s*(?:!=\\s*' + STR + '\\s*)?:', 'u').exec(L[i]))) { nlv.add(m[1]); loop(m[2], m[1], 'hasl', 'rl'); }
      else if ((m = RX('^\\s*(' + I + ')\\s*=\\s*(' + R + ')\\s*\\.\\s*readline\\s*\\(\\s*\\)(?:\\s*\\.\\s*r?strip\\s*\\([^()]*\\))?\\s*$', 'u').exec(L[i])) && RX('^\\s*while\\s+' + m[1] + '\\s*(?:!=\\s*' + STR + '\\s*)?:', 'u').test(L[i + 1] || '')) {
        const sp = /strip\s*\(/.test(m[0]), j = blk(L, i + 1); let k = j - 1; while (!L[k].trim()) k--; if (!RX('^\\s*' + m[1] + '\\s*=\\s*' + m[2] + '\\s*\\.\\s*readline\\s*\\(\\s*\\)(?:\\s*\\.\\s*r?strip\\s*\\([^()]*\\))?\\s*$', 'u').test(L[k])) continue; const b = ind(L[i + 2]); L.splice(k, 1); nlv.add(m[1]); L.splice(i, 2, I0 + 'while _zf_hasl(' + m[2] + '):', b + m[1] + ' = _zf_rl(' + m[2] + ')', ...(sp ? [b + 'if ' + m[1] + ' == ' + lit(A, '""') + ':', b + '    break'] : []));
      }
    }
    s = L.join('\n').replace(RX('(' + HN + ')\\s*\\.\\s*seek\\s*\\(\\s*0\\s*\\)'), '_zf_rew($1)');
    for (let g = 0; g < 50; g++) { const m = RX('^([ \\t]*)_zf_rew\\((' + HN + ')\\)', 'mu').exec(s); if (!m) break; const o = [...s.slice(0, m.index).matchAll(RX(m[2] + '\\s*=\\s*_zf_or\\(((?:[^()]|\\([^()]*\\))*)\\)'))].pop(); if (!o) bad('seek'); s = s.slice(0, m.index) + m[1] + '_zf_close(' + m[2] + ')\n' + m[1] + m[2] + ' = _zf_or(' + o[1] + ')' + s.slice(m.index + m[0].length); }
    s = s.replace(RX('([\\n][ \\t]*)(' + R + ')\\s*\\.\\s*readline\\s*\\(\\s*\\)(?=[ \\t]*(?:\\n|$|\\uE003))'), '$1_zf_skip($2)').replace(RX('(' + R + ')\\s*\\.\\s*readline\\s*\\(\\s*\\)(?:\\s*\\.\\s*r?strip\\s*\\([^()]*\\))?'), '_zf_rl($1)').replace(RX('(' + R + ')\\s*\\.\\s*read\\s*\\(\\s*1\\s*\\)'), '_zf_rh($1)').replace(RX('(' + R + ')\\s*\\.\\s*read\\s*\\(\\s*\\)'), '_zf_rest($1)').replace(RX('(' + HN + ')\\s*\\.\\s*close\\s*\\(\\s*\\)'), '_zf_close($1)').replace(RX('[ \\t]*' + HN + '\\s*\\.\\s*flush\\s*\\(\\s*\\)[ \\t]*\\n'), '');
    // redak bez prijelaza: print(red, end="") → print(red); red = red.strip() ostaje
    for (const v of nlv) { s = s.replace(RX('\\bprint\\s*\\(\\s*' + v + '\\s*,\\s*end\\s*=\\s*(' + STR + ')\\s*\\)'), (m, e) => (/^["']["']$/.test(unmask(e, A)) ? 'print(' + v + ')' : m)).replace(RX('\\n[ \\t]*' + v + '\\s*=\\s*' + v + '\\s*\\.\\s*r?strip\\s*\\((?:' + STR + ')?\\)[ \\t]*(?=\\n)'), ''); s = s.replace(RX('(?<![\\p{L}\\p{N}_])' + v + '\\s*\\.\\s*r?strip\\s*\\((?:' + STR + ')?\\)'), v); }
    s = s.replace(RX('\\b(int|float)\\s*\\(\\s*_zf_rb\\((' + R + ')\\)\\s*\\)'), (m, t, h) => '_zf_n' + (t === 'int' ? 'i(' : 'd(') + h + ')');
    s = s.replace(RX('\\bint\\s*\\(\\s*_zf_rs\\((' + R + ')\\)\\s*\\)'), '_zf_ri($1)').replace(RX('\\bfloat\\s*\\(\\s*_zf_rs\\((' + R + ')\\)\\s*\\)'), '_zf_rd($1)').replace(RX('_zf_rs\\((' + R + ')\\)\\s*\\[\\s*0\\s*\\]'), '_zf_rc($1)');
    s = call(s, '\\bos\\s*\\.\\s*(?:path\\s*\\.\\s*)?(exists|isfile|remove|unlink|rename)\\s*\\(', (a, m) => ({ exists: '_zf_ex(', isfile: '_zf_ex(', remove: '_zf_del(', unlink: '_zf_del(', rename: '_zf_ren(' }[m[1]] + a.join(', ') + ')'));
    // pisanje
    s = call(s, '\\b_zfw_([\\p{L}\\p{N}_]+)\\s*\\.\\s*write\\s*\\(', (a, m) => {
      const k = M0 + m[1] + M1, P = top(a[0], '+'); let nl = false; const cut = x => { const t = unmask(x, A), q = /^(f?)(["'])([\s\S]*)\\n\2$/i.exec(t); if (!q) return x; nl = true; return q[3] ? lit(A, q[1] + q[2] + q[3] + q[2]) : ''; };
      P[P.length - 1] = cut(P[P.length - 1]); if (!P[P.length - 1]) P.pop();
      let f = 'f"' + k; const E = lit(A, '""');
      for (const x of P) { const t = unmask(x, A), q = /^(f?)(["'])([\s\S]*)\2$/i.exec(t); if (q && RX('^' + STR + '$', 'u').test(x)) f += (q[1] ? q[3] : q[3].replace(/[{}]/g, '$&$&')).replace(q[2] === "'" ? /"/g : /$^/g, '\\"'); else f += '{' + t.replace(/^str\s*\(([\s\S]*)\)$/, '$1').replace(/"/g, "'") + '}'; }
      return 'print(' + lit(A, f + '"') + (nl ? '' : ', end=' + E) + ')';
    });
    s = call(s, '\\bprint\\s*\\(', a => { const i = a.findIndex(x => RX('^file\\s*=\\s*_zfw_', 'u').test(x)); if (i < 0) return null; const n = a[i].replace(/^file\s*=\s*_zfw_/, ''), r = a.filter((x, k) => k !== i), pos = r.filter(x => !/^(?:end|sep)\s*=(?!=)/.test(x)), sep = r.some(x => /^sep\s*=/.test(x)); if (pos.length && RX('^' + STR + '$', 'u').test(pos[0])) { const t = unmask(pos[0], A), q = /^(f?)(["'])/i.exec(t); r[r.indexOf(pos[0])] = lit(A, t.slice(0, q[0].length) + M0 + n + M1 + t.slice(q[0].length)); return 'print(' + r.join(', ') + ')'; } return 'print(' + [lit(A, '"' + M0 + n + (sep || !pos.length ? M1 : M2) + '"'), ...r].join(', ') + ')'; });
    // try: … except FileNotFoundError:
    L = s.split('\n');
    for (let i = L.length - 1; i >= 0; i--) {
      if (!/^\s*try\s*:/.test(L[i])) continue; const I0 = ind(L[i]); let j = blk(L, i); const B = L.slice(i + 1, j), H = []; let F = [];
      for (;;) { while (j < L.length && !L[j].trim()) j++; const m = j < L.length && ind(L[j]) === I0 && /^\s*(except|finally|else)\b\s*(.*?)\s*(?:as\s+(\w+)\s*)?:/.exec(L[j]); if (!m) break; const k = blk(L, j), b = L.slice(j + 1, k); if (m[1] === 'finally' || m[1] === 'else') F = F.concat(b); else H.push([m[2], m[3], b]); j = k; }
      if (H.some(h => h[0] && !/FileNotFoundError|OSError|IOError|^Exception$/.test(h[0]))) bad('try s iznimkom ' + H.map(h => h[0]).join(', ')); if (!H.length) continue;
      const m = /_zf_(?:or|all)\(/.exec(B.join('\n')), ded = b => { const n = Math.min(...b.filter(x => x.trim()).map(x => ind(x).length)); return b.map(x => I0 + x.slice(n)); }; const C = H[0][1] ? H[0][2].map(x => x.replace(new RegExp('\\b' + H[0][1] + '\\b', 'g'), '"datoteka ne postoji"')) : H[0][2];
      const N = m ? null : openIn(s, B.join('\n'), true); let out; if (N) out = [I0 + 'if _zf_ex(' + N + '):', ...B, I0 + 'else:', ...C, ...(F.length ? ded(F) : [])]; else if (m) { const t = B.join('\n'), a = m.index + m[0].length - 1; out = [I0 + 'if _zf_ex(' + t.slice(a + 1, endOf(t, a)) + '):', ...B, I0 + 'else:', ...C, ...(F.length ? ded(F) : [])]; } else out = ded(B).concat(F.length ? ded(F) : []);
      L.splice(i, j - i, ...out);
    }
    s = L.join('\n');
    s = s.replace(RX('(^|\\n)([ \\t]*)(' + HN + ')\\s*=\\s*_zf_or\\(((?:[^()]|\\([^()]*\\))*)\\)[ \\t]*\\n([^\\n]*)_zf_rest\\(\\3\\)([^\\n]*)\\n[ \\t]*_zf_close\\(\\3\\)'), '$1$5_zf_all($4)$6');
    left(s, 'py'); s = marks(s, A);
    return { s: barriers(s, /\bprint\s*\(/g, true), A };
  }

  /* ---------- pseudokod ---------- */
  function fPs(code) {
    code = self.psFNorm(code);
    const { s: s0, A } = mask(code, 'pseudo'); let s = s0; const W = x => '(?<![\\p{L}\\p{N}_])' + x + '(?![\\p{L}\\p{N}_])', names = new Set(), op = [];
    s = s.replace(RX(W('(?:datoteka|datoteke)') + '\\s+(' + I + ')(?=\\s*(?:=(?!=)|;|,|\\)))', 'giu'), (m, n) => { names.add(n); return 'cijeli ' + n; });
    s = call(s, '(?<![\\p{L}\\p{N}_])[oO]tvori\\s*\\(', a => '_zf_o' + (k => (self.pfBad(k) ? bad('otvori_datoteku: ' + self.pfBad(k)) : k))(self.pfMode(a[1] || 'čitanje') || bad('otvori_datoteku: način ' + unmask(a[1], A))) + '(' + a[0] + ')');
    for (const m of s.matchAll(RX('(' + I + ')\\s*=\\s*_zf_o(' + OKY + ')\\('))) op.push({ i: m.index, n: m[1], k: kd(m[2]) }), names.add(m[1]);
    s = rename(s, names, op, (n, t) => { const w = RX(W('(?:ispis|izlaz)') + '\\s+' + n + '\\s*(?:,|;|\\n)|_zp_isb\\(\\s*' + n + '\\s*,', 'giu').test(t), r = RX(W('ulaz') + '\\s+' + n + '\\s*,|(?<![\\p{L}\\p{N}_])(?:redak|ostatak|ima_\\p{L}+|sljede\\p{L}+_znak|_zp_ulb)\\s*\\(\\s*' + n + '\\s*[,)]', 'giu').test(t); return w ? (r ? 'p' : 'w') : 'r'; });
    const T = self.pseudoTypes ? self.pseudoTypes(code) : pseudoTypes(code);
    s = s.replace(RX(W('ulaz') + '\\s+(_zfr_[\\p{L}\\p{N}_]+)\\s*,([^;\\n]*);?', 'giu'), (m, h, l, i, w) => top(l).map(v => { const t = tyOf(T, v) || 'int'; return v + ' = _zf_' + RD[t] + '(' + h + ');'; }).join('\n' + /[^\n]*$/.exec(w.slice(0, i))[0].replace(/\S/g, ' ')));
    s = s.replace(RX(W('(ispis|izlaz)') + '\\s+_zf(?:w_|r_(?=zfp_))([\\p{L}\\p{N}_]+)\\s*(,\\s*)?', 'giu'), (m, k, n, z) => k + ' ' + lit(A, '"' + M0 + n + (/izlaz/i.test(k) && z ? M2 : M1) + '"') + (z ? ', ' : ''));
    const own = pOwn(pNoStr(code)), F = { _zp_pom: 'seek', _zp_kra: 'send', _zp_pol: 'tell', _zp_ulb: 'brd', _zp_isb: 'bwr', zatvori: 'close', redak: 'rl', 'ima_ulaza': 'has', 'ima_redaka': 'hasl', 'ima_znakova': 'hasc', 'sljedeći_znak': 'rh', 'sljedeci_znak': 'rh', postoji: 'ex', 'obriši_datoteku': 'del', 'obrisi_datoteku': 'del', preimenuj: 'ren', 'sadržaj': 'all', 'sadrzaj': 'all', ostatak: 'rest' };
    s = s.replace(RX('(^|[\\n;{}])([ \\t]*)redak\\s*\\(\\s*(_zfr_[\\p{L}\\p{N}_]+)\\s*\\)'), '$1$2_zf_skip($3)');
    s = call(s, '(?<![\\p{L}\\p{N}_])(' + Object.keys(F).join('|') + ')\\s*\\(', (a, m) => (a.length && !own.has(m[1]) ? '_zf_' + (F[m[1]] === 'rl' && a.length > 1 ? 'rt' : F[m[1]]) + '(' + a.join(', ') + ')' : null));
    s = brd(s, T, s0);
    left(own.has('otvori') ? s.replace(/otvori/g, '') : s, 'pseudo'); s = marks(s, A);
    return { s: barriers(s, RX(W('(?:ispis|izlaz)'), 'giu'), false, true), A };
  }

  /* ---------- pomoćne funkcije koje dodaje prijevod ---------- */
  const HF = {
    cpp: { rt: ['dio_do', ['string dio_do(istream &d, char g)', '{', '    string r;', '    getline(d >> ws, r, g);', '    return r;', '}']], rest: ['ostatak_iz', ['string ostatak_iz(istream &d)', '{', '    string s;', '    char z;', '    while (d.get(z)) s += z;', '    return s;', '}']], rs: ['rijec_iz', ['string rijec_iz(istream &d)', '{', '    string r;', '    d >> r;', '    return r;', '}']], rl: ['redak_iz', ['string redak_iz(istream &d)', '{', '    string r;', '    getline(d, r);', '    return r;', '}']], ex: ['postoji', ['bool postoji(string naziv)', '{', '    ifstream d(naziv);', '    return d.is_open();', '}']], all: ['sadrzaj', ['string sadrzaj(string naziv)', '{', '    ifstream d(naziv);', '    string s;', '    char z;', '    while (d.get(z)) s += z;', '    return s;', '}']] },
    c: { rt: ['dio_do', ['char *dio_do(FILE *d, char g)', '{', '    static char r[1000];', '    int z = fgetc(d), n = 0;', '    while (z == \' \' || z == \'\\n\' || z == \'\\t\') z = fgetc(d);', '    while (z != g && z != EOF && n < 999)', '    {', '        r[n++] = z;', '        z = fgetc(d);', '    }', '    r[n] = 0;', '    return r;', '}']], rest: ['ostatak_iz', ['char *ostatak_iz(FILE *d)', '{', '    static char s[10000];', '    int z = fgetc(d), n = 0;', '    while (z != EOF && n < 9999)', '    {', '        s[n++] = z;', '        z = fgetc(d);', '    }', '    s[n] = 0;', '    return s;', '}']], all: ['sadrzaj', ['char *sadrzaj(char *naziv)', '{', '    static char s[10000];', '    FILE *d = fopen(naziv, "r");', '    int z, n = 0;', '    if (d != NULL)', '    {', '        while ((z = fgetc(d)) != EOF && n < 9999) s[n++] = z;', '        fclose(d);', '    }', '    s[n] = 0;', '    return s;', '}']], rs: ['rijec_iz', ['char *rijec_iz(FILE *d)', '{', '    static char r[100];', '    r[0] = 0;', '    fscanf(d, "%99s", r);', '    return r;', '}']], rl: ['redak_iz', ['char *redak_iz(FILE *d)', '{', '    static char r[1000];', '    r[0] = 0;', '    fgets(r, 1000, d);', '    r[strcspn(r, "\\n")] = 0;', '    return r;', '}']], ex: ['postoji', ['int postoji(char *naziv)', '{', '    FILE *d = fopen(naziv, "r");', '    if (d == NULL) return 0;', '    fclose(d);', '    return 1;', '}']], has: ['ima_rijeci_u', ['int ima_rijeci_u(FILE *d)', '{', '    int z = fgetc(d);', '    while (z == \' \' || z == \'\\n\' || z == \'\\t\') z = fgetc(d);', '    if (z == EOF) return 0;', '    ungetc(z, d);', '    return 1;', '}']], hasl: ['ima_redaka_u', ['int ima_redaka_u(FILE *d)', '{', '    int z = fgetc(d);', '    if (z == EOF) return 0;', '    ungetc(z, d);', '    return 1;', '}']], skip: ['preskoci_redak', ['void preskoci_redak(FILE *d)', '{', '    int z = fgetc(d);', '    while (z != \'\\n\' && z != EOF) z = fgetc(d);', '}']] },
    py: { rb: ['broj_iz', ['def broj_iz(d):', '    r = ""', '    while True:', '        p = d.tell()', '        z = d.read(1)', '        if z == "" or not (z in "+-.0123456789" or z.isspace() and r == ""):', '            d.seek(p)', '            return r', '        r += z.strip()']], rz: ['slovo_iz', ['def slovo_iz(d):', '    z = d.read(1)', '    while z.isspace():', '        z = d.read(1)', '    return z']], rt: ['dio_do', ['def dio_do(d, g):', '    r = ""', '    z = d.read(1)', '    while z.isspace():', '        z = d.read(1)', '    while z != "" and z != g:', '        r += z', '        z = d.read(1)', '    return r']], rs: ['rijec_iz', ['def rijec_iz(d):', '    r = ""', '    while True:', '        p = d.tell()', '        z = d.read(1)', '        if z == "" or r and z.isspace():', '            d.seek(p)', '            return r', '        if not z.isspace():', '            r += z']], has: ['ima_rijeci_u', ['def ima_rijeci_u(d):', '    p = d.tell()', '    ima = d.read().strip() != ""', '    d.seek(p)', '    return ima']], hasl: ['ima_redaka_u', ['def ima_redaka_u(d):', '    p = d.tell()', '    ima = d.read(1) != ""', '    d.seek(p)', '    return ima']] },
    cs: { rb: ['BrojIz', ['static string BrojIz(StreamReader d)', '{', '    string r = "";', '    while (d.Peek() >= 0 && char.IsWhiteSpace((char)d.Peek())) d.Read();', '    while (d.Peek() >= 0 && "+-.0123456789".IndexOf((char)d.Peek()) >= 0) r += (char)d.Read();', '    return r;', '}']], rz: ['SlovoIz', ['static char SlovoIz(StreamReader d)', '{', '    while (d.Peek() >= 0 && char.IsWhiteSpace((char)d.Peek())) d.Read();', '    return (char)d.Read();', '}']], rt: ['DioDo', ['static string DioDo(StreamReader d, char g)', '{', '    string r = "";', '    while (d.Peek() >= 0 && char.IsWhiteSpace((char)d.Peek())) d.Read();', '    while (d.Peek() >= 0 && (char)d.Peek() != g) r += (char)d.Read();', '    d.Read();', '    return r;', '}']], rs: ['RijecIz', ['static string RijecIz(StreamReader d)', '{', '    string r = "";', '    while (d.Peek() >= 0 && char.IsWhiteSpace((char)d.Peek())) d.Read();', '    while (d.Peek() >= 0 && !char.IsWhiteSpace((char)d.Peek())) r += (char)d.Read();', '    return r;', '}']], has: ['ImaRijeciU', ['static bool ImaRijeciU(StreamReader d)', '{', '    while (d.Peek() >= 0 && char.IsWhiteSpace((char)d.Peek())) d.Read();', '    return d.Peek() >= 0;', '}']] },
    js: { rb: ['brojIz', ['function brojIz(d) {', '    while (/\\s/.test(d.t.charAt(d.p))) d.p++;', '    const a = d.p;', '    while (/[-+.\\d]/.test(d.t.charAt(d.p))) d.p++;', '    return d.t.slice(a, d.p);', '}']], rz: ['slovoIz', ['function slovoIz(d) {', '    while (/\\s/.test(d.t.charAt(d.p))) d.p++;', '    return d.t.charAt(d.p++);', '}']], rt: ['dioDo', ['function dioDo(d, g) {', '    while (/\\s/.test(d.t.charAt(d.p))) d.p++;', '    const a = d.p, k = d.t.indexOf(g, a);', '    d.p = k < 0 ? d.t.length : k + 1;', '    return d.t.slice(a, k < 0 ? d.t.length : k);', '}']], rest: ['ostatakIz', ['function ostatakIz(d) {', '    const a = d.p;', '    d.p = d.t.length;', '    return d.t.slice(a);', '}']], or: ['otvori', ['function otvori(naziv) {', '    return { t: fs.readFileSync(naziv, "utf8"), p: 0 };', '}']], rs: ['rijecIz', ['function rijecIz(d) {', '    while (/\\s/.test(d.t.charAt(d.p))) d.p++;', '    const a = d.p;', '    while (d.p < d.t.length && !/\\s/.test(d.t.charAt(d.p))) d.p++;', '    return d.t.slice(a, d.p);', '}']], rl: ['redakIz', ['function redakIz(d) {', '    const a = d.p, k = d.t.indexOf("\\n", a);', '    d.p = k < 0 ? d.t.length : k + 1;', '    return d.t.slice(a, k < 0 ? d.t.length : k);', '}']], has: ['imaRijeciU', ['function imaRijeciU(d) {', '    return d.t.slice(d.p).trim() !== "";', '}']], hasl: ['imaRedakaU', ['function imaRedakaU(d) {', '    return d.p < d.t.length;', '}']], rh: ['znakIz', ['function znakIz(d) {', '    return d.t.charAt(d.p++);', '}']] },
    java: { rt: ['dioDo', ['public static String dioDo(Scanner d, String g) {', '    d.skip("\\\\s*");', '    String r = d.findWithinHorizon("[^" + g + "]*" + g + "?", 0);', '    return r.endsWith(g) ? r.substring(0, r.length() - 1) : r;', '}']], rest: ['ostatakIz', ['public static String ostatakIz(Scanner d) {', '    d.useDelimiter("\\\\A");', '    return d.hasNext() ? d.next() : "";', '}']], }
  };
  // front: pomoćna funkcija iz ranijeg prijevoda → _zf_…
  function helpers(s, lang, A) {
    for (const [k, [n, d]] of Object.entries(HF[lang] || {})) {
      const re = lang === 'py' ? RX('(?:^|\\n)def\\s+' + n + '\\s*\\([^\\n]*(?:\\n(?:[ \\t]+[^\\n]*|[ \\t]*(?=\\n[ \\t])))+\\n*', 'u') : RX('(?:^|\\n)[ \\t]*(?:static\\s+|public\\s+)*[\\w]+[\\s*]+' + n + '\\s*\\([^()]*\\)\\s*\\{', 'u'), m = re.exec(s); if (!m) continue;
      const sq = x => x.replace(/\bzbq\d+_/g, '').replace(/\s+/g, ''), txt = lang === 'py' ? m[0] : s.slice(m.index, endOf(s, m.index + m[0].length - 1) + 1); if (sq(unmask(txt, A)) !== sq(d.join('\n'))) continue;
      if (lang === 'py') s = s.slice(0, m.index) + '\n' + s.slice(m.index + m[0].length); else s = s.slice(0, m.index) + s.slice(endOf(s, m.index + m[0].length - 1) + 1).replace(/^[ \t]*\n/, '');
      s = s.replace(RX('(?<![\\p{L}\\p{N}_.])' + n + '\\s*\\('), '_zf_' + k + '(');
    }
    if (lang === 'js') s = s.replace(/\bnew\s+_zf_/g, '_zf_');
    return s;
  }

  function front(code, lang) {
    tmp = 0;
    const T = lang === 'c' || lang === 'cpp' ? typesC(code) : {};
    const r = { cpp: fCpp, c: fC, java: fJava, cs: fCs, js: fJs, py: fPy, pseudo: fPs }[lang](code, T);
    { // što osnovni prevoditelj ne poznaje: jasna poruka umjesto neispravnog programa
      const c = r.s.replace(/\/\/[^\n]*/g, ''), q = { py: /\.\s*(append|extend|insert)\s*\(/, js: /\.\s*(push|unshift|splice)\s*\(/, java: /\bnew\s+(ArrayList|LinkedList|HashMap)\b/, cs: /\bnew\s+(List|ArrayList|Dictionary)\b/ }[lang], m = q && q.exec(c); if (m && !self.ZLst) bad('lista promjenjive duljine (' + m[1] + ')');
      const t = (lang === 'c' || lang === 'cpp' || lang === 'pseudo') ? null : /\.\s*(split|splitlines|strip|lstrip|rstrip|trim|trimEnd|Trim|TrimEnd|Split|upper|lower|toUpperCase|toLowerCase|ToUpper|ToLower|replace|Replace|join)\s*\(/.exec(c); if (t && !self.ZLst) bad('rad s tekstom ' + t[1] + '()');
    }
    // d >> znak čita točno jedan znak, a broj ispred njega staje na prvom znaku koji nije njegov (15;1.5)
    if (lang === 'c' || lang === 'cpp' || lang === 'pseudo') r.s = r.s.replace(/_zf_rc\(/g, '_zf_rz(').replace(RX('_zf_r([id])(\\(_zfr_[\\p{L}\\p{N}_]+\\);)(?=\\s*[^;=\\n{}]*= _zf_rz\\2)'), '_zf_n$1$2');
    if (lang === 'cpp' || lang === 'pseudo') { // C++ i pseudokod sami zatvaraju datoteku na kraju programa, a Java, C# i JavaScript ne
      const m = lang === 'cpp' ? /\bmain\s*\([^)]*\)\s*\{/.exec(r.s) : RX('^[ \\t]*početak\\b[^\\n]*', 'mu').exec(r.s) || /^[ \t]*početak[^\n]*/m.exec(r.s);
      if (m) {
        const a = m.index + m[0].length; let e = lang === 'cpp' ? endOf(r.s, a - 1) : a + r.s.slice(a).search(/^[ \t]*kraj\b/m), d = 0, body = r.s.slice(a, e);
        const open = [...new Set([...body.matchAll(RX('_zfw_[\\p{L}\\p{N}_]+(?=\\s*=)'))].filter(x => { d = 0; for (const c of body.slice(0, x.index)) d += c === '{' ? 1 : c === '}' ? -1 : 0; return d === 0; }).map(x => x[0]))].filter(h => !r.s.includes('_zf_close(' + h + ')'));
        if (e > a && open.length) { const q = lang === 'cpp' ? /\n[ \t]*return\b[^;]*;\s*$/.exec(body) : null; if (q) e = a + q.index; else e = a + body.replace(/\s+$/, '').length; r.s = r.s.slice(0, e) + open.map(h => '\n    _zf_close(' + h + ');').join('') + r.s.slice(e); }
      }
    }
    let s = unmask(r.s, r.A); const st = stubs(s, lang);
    if (lang === 'java' || lang === 'cs') { // u glavnu klasu
      const m = /\bMain\s*\(|\bmain\s*\(/.exec(s); let i = m ? s.lastIndexOf('class', m.index) : s.indexOf('class'); i = s.indexOf('{', i); s = s.slice(0, i + 1) + '\n' + st + s.slice(i + 1);
    } else if (lang === 'c' || lang === 'cpp') { const m = [...s.matchAll(/^[ \t]*(?:#[^\n]*|using\s+namespace\s+\w+\s*;[^\n]*)$/gm)].pop(), i = m ? m.index + m[0].length : 0; s = s.slice(0, i) + '\n' + st + s.slice(i); }
    else if (lang === 'py') { const m = [...s.matchAll(/^(?:import|from)\s[^\n]*$/gm)].pop(), i = m ? m.index + m[0].length : 0; s = s.slice(0, i) + '\n' + st + '\n' + s.slice(i).replace(/^\n+/, '\n'); }
    else s = st + '\n' + s;
    return s;
  }
  function typesC(code) {
    const T = {}, c = code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ' ').replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
    for (const m of c.matchAll(RX('(?<![\\p{L}\\p{N}_])(?:const\\s+)?(?:std\\s*::\\s*)?(?:(?:vector|array)\\s*<\\s*)*((?:unsigned\\s+)?(?:long\\s+long|long|int|short|float|double|string|char|bool))(?:\\s*(?:,\\s*\\d+\\s*)?>)*\\s+([^;(){}]+?)(?=[;)({]|$)'))) {
      let d = 0; const t = m[1].replace(/unsigned\s+/, ''); void d;
      for (const p of top(m[2].replace(/\{[^}]*$/, ''))) { const q = RX('^[*&\\s]*(' + I + ')\\s*((?:\\[[^\\]]*\\])*)', 'u').exec(p); if (q && !(q[1] in T)) T[q[1]] = t === 'char' ? (q[2] || /^\s*\*/.test(p) ? 'string' : 'char') : /long|short|int|bool/.test(t) ? 'int' : t; }
    }
    return T;
  }

  /* ---------- 3. ciljni jezik ---------- */
  function back(code, to) {
    if (to === 'c' || to === 'cpp' || to === 'pseudo') code = code.replace(/_zf_n([id])\(/g, '_zf_r$1(').replace(/_zf_rz\(/g, '_zf_rc(');
    const PY = to === 'py', PS = to === 'pseudo', J = to === 'java', CS = to === 'cs', JS = to === 'js', C = to === 'c', CPP = to === 'cpp';
    let s = code.replace(/\b_string_(_zf_\w+)/g, '$1').replace(RX('\\b_(?:string|float|struct|template)\\w*?_(_zf[rw]_)'), '$1');
    // prazne definicije
    if (PY) s = s.replace(/(?:^|\n)def _zf_\w+\([^\n]*\n(?:[ \t]+[^\n]*\n?|\n(?=[ \t]))+/g, '\n');
    else for (;;) { const m = /(?:^|\n)[^\n;{}]*\b_zf_\w+\s*\([^()\n]*\)\s*\{/.exec(PS ? s.replace(/^(?!\s*funkcija).*$/gm, x => (/^\s*[{}]/.test(x) ? x : ' '.repeat(x.length))) : s.replace(/^[^\n]*(?:=|\bif\b|\bwhile\b|\bfor\b)[^\n]*$/gm, x => ' '.repeat(x.length))); if (!m) break; const e = endOf(s, m.index + m[0].length - 1); s = s.slice(0, m.index) + s.slice(e + 1).replace(/^[ \t]*\n(?=[ \t]*\n|[ \t]*\S)/, '\n').replace(/^\n+/, '\n'); }
    // novi red kao zasebna naredba iza ispisa u datoteku
    if (PS) s = s.replace(RX('^([ \\t]*)ispis(\\s+"[ ]?' + M0 + '([\\p{L}\\p{N}_]+)[^\\n]*;\\n[ \\t]*)izlaz;', 'gmu'), (m, i, b, d) => i + 'ispis' + b + 'izlaz "' + M0 + d + M1 + '";');
    // ispis d, x; izlaz d; → izlaz d, x; (jedna vrijednost)
    if (PS) s = s.replace(RX('^([ \\t]*)ispis(\\s+"[ ]?' + M0 + '([\\p{L}\\p{N}_]+)' + M1 + '[^"\\n]*")(, [^\\n]*?)?;\\n[ \\t]*izlaz "' + M0 + '\\3' + M1 + '";', 'gmu'), (m, i, b, d, r) => { const P = r ? top(r.replace(/^, /, '')) : [], e = b.trim().endsWith(M1 + '"'); return P.length <= (e ? 1 : 0) ? i + 'izlaz' + b + (r || '') + ';' : m; });
    s = s.replace(/[ \t]*\b_zf_b\(\);?[ \t]*\n?/g, '');
    if (!C && !CPP && !PS) { // čitanje i pisanje odjednom, binarni zapis i položaj: samo ono što jezik podržava
      if (/_zf_b(?:rd|wr)\(/.test(s)) bad('binarni zapis varijabli (radi u C++-u, C-u i pseudokodu)');
      if (/_zf_o\w*[^\W_]\(/.test(s) && /_zfr_zfp_/.test(s)) { const w = s.includes(M0 + 'zfp_'), r = /_zf_(?!o|close|seek|send|tell)\w+\(_zfr_zfp_/.test(s); const td = /_zf_op[ab]*t/.test(s), ta = /_zf_op[ab]*a/.test(s); if (w && (r || !ta && !td || ta && td) || !w && td) bad('čitanje i pisanje iste datoteke odjednom (radi u C++-u, C-u i pseudokodu)'); s = s.replace(/_zfr_zfp_/g, w ? '_zfw_' : '_zfr_').replace(/_zf_op\w*\(/g, w ? (td ? '_zf_ow(' : '_zf_oa(') : '_zf_or(').split(M0 + 'zfp_').join(M0); }
      s = s.replace(RX('_zf_o(' + OKY + ')\\('), (m, k) => '_zf_o' + (k[0] === 'r' ? 'r' : k.replace(/[bt]/g, '')) + '(');
      if (/_zf_(?:seek|send|tell)\(/.test(s)) { if (!PY && !(JS && !/_zf_(?:seek|send|tell)\(_zfw/.test(s))) bad('pomicanje položaja u datoteci (radi u C++-u, C-u, Pythonu i pseudokodu)'); s = s.replace(RX('_zf_tell\\((' + HN + ')\\)'), PY ? '$1.tell()' : '$1.p').replace(RX('_zf_send\\((' + HN + ')\\)'), PY ? '$1.seek(0, 2)' : '$1.p = $1.t.length'); s = call(s, '\\b_zf_seek\\(', a => (PY ? a[0] + '.seek(' + a[1] + ')' : a[0] + '.p = ' + a[1])); }
    }
    // isto ime za čitanje i pisanje
    for (const m of new Set([...s.matchAll(RX('_zfw_([\\p{L}\\p{N}_]+)|' + M0 + '([\\p{L}\\p{N}_]+)'))].map(x => x[1] || x[2]))) if (!m.startsWith('zfp_') && RX('_zfr_' + m + '(?![\\p{L}\\p{N}_])').test(s)) { let n = m + '2'; while (RX('(?<![\\p{L}\\p{N}_])(?:_zf[rw]_)?' + n + '(?![\\p{L}\\p{N}_])').test(s)) n += '_'; if (!PY && !JS || JS) s = s.replace(RX('_zfw_' + m + '(?![\\p{L}\\p{N}_])'), '_zfw_' + n).replace(RX(M0 + m + '(?=[' + M1 + M2 + '])'), M0 + n); }
    const { s: ms, A } = mask(s, PY ? 'py' : JS ? 'js' : PS ? 'pseudo' : to); s = ms;
    const isM = t => RX('^' + STR + '$', 'u').test(t) && unmask(t, A).includes(M0), dest = t => RX(M0 + '([\\p{L}\\p{N}_]+)', 'u').exec(unmask(t, A))[1];
    // tekst bez oznake; null = prazan
    const strip = (t, sp) => { let x = unmask(t, A).replace(RX('[ ]?' + M0 + '[^' + M2 + M1 + ']*' + M2 + ' ?'), '').replace(RX(M0 + '[^' + M1 + ']*' + M1), ''); void sp; return /^[$f]?(["'`])\1$/.test(x) ? null : lit(A, x); };
    const mk = [...A.keys()].filter(i => A[i].includes(M0)).map(i => S0 + i + S1);
    /* ispis */
    if (C) s = call(s, '\\bprintf\\s*\\(', a => { if (!isM(a[0])) return null; const d = dest(a[0]), x = strip(a[0]); return 'fprintf(' + [d, x || lit(A, '""'), ...a.slice(1)].join(', ') + ')'; });
    if (CPP) for (const t of mk) s = s.replace(RX('\\bcout\\s*<<\\s*' + t + '(\\s*<<)?'), (m, z) => { const x = strip(t); return dest(t) + (x ? ' << ' + x + (z ? ' <<' : '') : ' <<'); });
    if (J || CS) for (const t of mk) {
      const d = dest(t), x = strip(t);
      s = call(s, (J ? '\\bSystem\\s*\\.\\s*out' : '\\bConsole') + '\\s*\\.\\s*(\\w+)\\s*\\(', (a, m) => { if (!a.length || !a[0].startsWith(t)) return null; let r = a[0].slice(t.length), h = x || ''; if (!x) { const P = top(r.replace(/^\s*\+\s*/, ''), '+'); h = P.length > 1 && !RX('^' + STR + '$', 'u').test(P[0]) && !RX('^' + STR + '$', 'u').test(P[1]) ? lit(A, '""') : ''; if (!h) r = r.replace(/^\s*\+\s*/, ''); } return d + '.' + m[1] + '(' + [h + r, ...a.slice(1)].filter(Boolean).join(', ').replace(/^\(((?:[^()]|\([^()]*\))*)\)$/, '$1') + ')'; });
    }
    if (PY) s = call(s, '\\bprint\\s*\\(', a => { if (!a.length || !isM(a[0])) return null; const d = dest(a[0]), x = strip(a[0]), r = (x ? [x] : []).concat(a.slice(1)); if (r.length === 1 && /^end\s*=/.test(r[0]) && /^["']["']$/.test(unmask(r[0].replace(/^end\s*=\s*/, ''), A))) return 'pass'; return 'print(' + [...r, 'file=' + d].join(', ') + ')'; });
    if (PS) for (const t of mk) s = s.replace(RX('(?<![\\p{L}\\p{N}_])(ispis|izlaz)\\s+' + t + '(?:\\s*,\\s*([^;\\n]*))?'), (m, k, z) => dest(t) + '.' + k + '(' + [strip(t), z && z.trim()].filter(Boolean).join(', ') + ')');
    if (JS) {
      const tpl = (a, nl) => { const P = a.map(x => { const u = unmask(x, A); if (RX('^' + STR + '$', 'u').test(x)) return u[0] === '`' ? u.slice(1, -1) : u.slice(1, -1).replace(/`/g, '\\`').replace(/\\(["'])/g, '$1').replace(/\$\{/g, '\\${'); return '${' + u + '}'; }).join(' ') + (nl ? '\\n' : ''); if (!nl && a.length === 1 && RX('^' + STR + '$', 'u').test(a[0])) return a[0]; return /\$\{/.test(P) ? '`' + P + '`' : '"' + P.replace(/\\`/g, '`').replace(/"/g, '\\"') + '"'; };
      s = call(s, '\\bconsole\\s*\\.\\s*log\\s*\\(', a => { if (!a.length || !isM(a[0])) return null; const d = dest(a[0]), x = strip(a[0]); return 'fs.writeSync(' + d + ', ' + lit(A, tpl((x ? [x] : []).concat(a.slice(1)), true)) + ')'; });
      s = call(s, '\\bprocess\\s*\\.\\s*stdout\\s*\\.\\s*write\\s*\\(', a => { const m = RX('^(' + STR + ')([\\s\\S]*)$', 'u').exec(a[0] || ''); if (!m || !isM(m[1])) return null; const x = strip(m[1]); return 'fs.writeSync(' + dest(m[1]) + ', ' + (x ? tpl([x]) + m[2] : m[2].replace(/^\s*\+\s*/, '') || lit(A, '""')) + ')'; });
    }
    if (A.some((x, i) => x.includes(M0) && s.includes(S0 + i + S1))) bad('ispis u datoteku na ovom mjestu');

    /* otvaranje */
    const arg = '((?:[^()]|\\([^()]*\\))*)', RN = '_zfr_[\\p{L}\\p{N}_]+', WN = '_zfw_[\\p{L}\\p{N}_]+', D = PS ? 'cijeli ' : JS ? '(?:let|const|var) ' : PY ? '' : 'int ', used = new Set();
    // deklaracije više imena: int a, _zfr_d;
    if (!PY) s = s.replace(RX('^([ \\t]*)(' + D.trim() + ')\\s+([^;=()]*_zf[rw]_[^;=()]*);', 'gmu'), (m, i, d, l) => { const L = top(l), z = L.filter(x => /^_zf[rw]_/.test(x)), o = L.filter(x => !/^_zf[rw]_/.test(x)); return i + (o.length ? d + ' ' + o.join(', ') + ';\n' + i : '') + z.map(x => d + ' ' + x + ';').join('\n' + i); });
    // provjera postojanja i otvaranje (C, C++): d = open(N); if (d == NULL) …
    if (C || CPP) {
      const OPN = '(int )?(' + RN + ') = _zf_o[rp][abt]{0,2}\\(' + arg + '\\);';
      for (let g = 0, at = 0; g < 80; g++) {
        const i = s.indexOf('if (!_zf_ex(', at); if (i < 0) break; const e = endOf(s, i + 3), z = stmtEnd(s, e + 1), n = s.slice(i + 12, endOf(s, i + 11)), m = RX('^(\\s*)' + OPN, 'u').exec(s.slice(z)); at = i + 5;
        if (!m || m[4].trim() !== n.trim() || s.slice(i + 12 + n.length + 1, e).trim()) continue; const I0 = /[ \t]*$/.exec(s.slice(0, i))[0], ok = C ? m[3] + ' == NULL' : '!' + m[3];
        s = s.slice(0, i) + m[0].slice(m[1].length) + '\n' + I0 + 'if (' + ok + ')' + s.slice(e + 1, z) + s.slice(z + m[0].length);
      }
      for (let g = 0, at = 0; g < 80; g++) {
        const i = s.indexOf('if (_zf_ex(', at); if (i < 0) break; const e = endOf(s, i + 3), n = s.slice(i + 11, endOf(s, i + 10)), m = RX('^(\\s*\\{)(\\s*)' + OPN, 'u').exec(s.slice(e + 1)); at = i + 5;
        if (!m || m[5].trim() !== n.trim() || s.slice(i + 11 + n.length + 1, e).trim() || /else\s*$/.test(s.slice(0, i))) continue; const I0 = /[ \t]*$/.exec(s.slice(0, i))[0];
        s = s.slice(0, i) + m[0].slice(m[1].length + m[2].length) + '\n' + I0 + 'if (' + (C ? m[4] + ' != NULL' : m[4]) + ')' + m[1] + s.slice(e + 1 + m[0].length);
      }
    }
    const O = {
      cpp: (d, k, h, n) => { const z = [...k.replace(/^[rwp]/, '')].map(c => ({ a: 'ios::app', t: 'ios::trunc', b: 'ios::binary' })[c]), f = z.length ? ', ' + (k[0] === 'p' ? 'ios::in | ios::out | ' : '') + z.join(' | ') : ''; const F = /^_zfr_zfp_/.test(h), g = F && k[0] !== 'p' ? ', ' + (k[0] === 'r' ? 'ios::in' : 'ios::out') + (z.length ? ' | ' + z.join(' | ') : '') : f; return (d ? (F ? 'fstream ' : k[0] === 'r' ? 'ifstream ' : 'ofstream ') : '') + h + (d ? '(' : '.open(') + n + g + ');'; },
      c: (d, k, h, n) => (d ? 'FILE *' : '') + h + ' = fopen(' + n + ', "' + (k.includes('a') ? 'a' : k[0] === 'p' ? (k.includes('t') ? 'w' : 'r') : k[0]) + (k.includes('b') ? 'b' : '') + (k[0] === 'p' || /^r.*a/.test(k) ? '+' : '') + '");',
      java: (d, k, h, n) => (d ? (k === 'r' ? 'Scanner ' : 'PrintWriter ') : '') + h + ' = ' + (k === 'r' ? 'new Scanner(new File(' + n + '))' : k === 'w' ? 'new PrintWriter(' + n + ')' : 'new PrintWriter(new FileWriter(' + n + ', true))') + ';',
      cs: (d, k, h, n) => (d ? (k === 'r' ? 'StreamReader ' : 'StreamWriter ') : '') + h + ' = new ' + (k === 'r' ? 'StreamReader(' : 'StreamWriter(') + n + (k === 'a' ? ', true' : '') + ');',
      js: (d, k, h, n) => (d ? (new RegExp('(?<!(?:let|const|var) )(?<![\\p{L}\\p{N}_])' + h + ' = ', 'u').test(s) ? 'let ' : 'const ') : '') + h + ' = ' + (k === 'r' ? '_zf_or(' + n + ')' : 'fs.openSync(' + n + ', "' + k + '")') + ';',
      py: (d, k, h, n) => h + ' = open(' + n + (k === 'r' ? '' : ', "' + k + '"') + ')',
      pseudo: (d, k, h, n) => (d ? 'datoteka ' : '') + h + ' = otvori_datoteku(' + n + (k === 'r' ? '' : ', ' + self.pfWord(k)) + ');'
    }[to];
    s = s.replace(RX('(' + D + ')?(' + HN + ') = _zf_o(' + OKY + ')\\(' + arg + '\\)' + (PY ? '' : ';')), (m, d, h, k, n) => O(PY ? 1 : d, k, h, n));
    // deklaracije bez otvaranja i parametri
    const TY = { cpp: ['ifstream ', 'ofstream '], c: ['FILE *', 'FILE *'], java: ['Scanner ', 'PrintWriter '], cs: ['StreamReader ', 'StreamWriter '], pseudo: ['datoteka ', 'datoteka '] }[to];
    if (TY) s = s.replace(RX('(?<![\\p{L}\\p{N}_])(?:int|cijeli) (_zf([rw])_[\\p{L}\\p{N}_]+)(\\s*[,);]|\\s*=\\s*0;)'), (m, h, k, z) => (CPP && /^_zfr_zfp_/.test(h) ? 'fstream ' : TY[k === 'r' ? 0 : 1]) + (CPP && /[,)]/.test(z) ? '&' : '') + h + (/=/.test(z) ? ';' : z));
    if (PY) s = s.replace(RX('^[ \\t]*' + HN + ' = 0[ \\t]*\\n', 'gmu'), '');
    // zatvaranje
    s = s.replace(RX('_zf_close\\((' + HN + ')\\)'), (m, h) => (C ? 'fclose(' + h + ')' : CS ? h + '.Close()' : PS ? 'zatvori_datoteku(' + h + ')' : JS ? (/^_zfr/.test(h) ? '\uE005' : 'fs.closeSync(' + h + ')') : h + '.close()')).replace(/[ \t]*\uE005;?[ \t]*\n?/g, '');

    if (C || CPP || PS) {
      s = s.replace(RX('^([ \\t]*)((?:int|double|float|char|cijeli|decimalni|realni|znak|bool|long|long long) )(' + I + ') = (_zf_bv[idc]\\([^;]*;)', 'gmu'), '$1$2$3;\n$1$3 = $4').replace(RX('([\\p{L}_][^=;\\n(){}]*?) = _zf_bv[idc]\\((' + RN + ')\\);'), '_zf_brd($2, $1);');
      if (/_zf_bv/.test(s)) bad('binarno čitanje na ovom mjestu');
    }
    if (C || CPP) { // položaj i binarni zapis
      const src = s; let k = 0;
      s = s.replace(RX('_zf_tell\\((' + HN + ')\\)'), (m, h) => (C ? 'ftell(' + h + ')' : h + '.tell' + (/^_zfw/.test(h) ? 'p' : 'g') + '()'));
      const pg = (h, aft) => { if (/^_zfw/.test(h)) return 'p'; const w = aft.search(RX(h.slice(5) + '\\s*<<|_zf_bwr\\(' + h, 'u')), r = aft.search(RX('_zf_(?!bwr|close|seek|send)\\w+\\(' + h, 'u')); return h.startsWith('_zfr_zfp_') && w >= 0 && (r < 0 || w < r) ? 'p' : 'g'; };
      s = call(s, '\\b_zf_(seek|send)\\(', (a, m, aft) => { const p = m[1] === 'send' ? null : a[1]; if (C) return p === null ? 'fseek(' + a[0] + ', 0, SEEK_END)' : p === '0' ? 'rewind(' + a[0] + ')' : 'fseek(' + a[0] + ', ' + p + ', SEEK_SET)'; return (/^_zfr/.test(a[0]) ? a[0] + '.clear(); ' : '') + a[0] + '.seek' + pg(a[0], aft) + '(' + (p === null ? '0, ios::end' : p) + ')'; });
      const isA = n => RX('[\\p{L}\\p{N}_>][\\s*]+(?:[^;()]*,\\s*)?' + n + '\\s*\\[[^\\]]*\\]\\s*(?:=|;|,)', 'u').test(src), isS = n => (C ? /^_string_/.test(n) || RX('\\bchar\\s*\\*\\s*' + n + '(?![\\p{L}\\p{N}_])', 'u').test(src) : RX('\\bstring\\s+(?:[^;(){}]*,\\s*)?' + n + '(?![\\p{L}\\p{N}_\\[])', 'u').test(src));
      s = s.replace(RX('^([ \\t]*)_zf_b(rd|wr)\\((' + HN + '), ([^\\n]*)\\);', 'gmu'), (m, i, w, h, x) => { x = x.replace(/^&/, ''); let pre = ''; const id = RX('^' + I + '$', 'u').test(x);
        if (w === 'wr' && (id && isS(x) || RX('^' + STR + '$', 'u').test(x) && /^"/.test(unmask(x, A)))) return i + (C ? 'fwrite(' + x + ', 1, strlen(' + x + '), ' + h + ');' : id ? h + '.write(' + x + '.c_str(), ' + x + '.size());' : h + ' << ' + x + ';');
        if (w === 'rd' && id && isS(x)) bad('binarno čitanje teksta ' + x);
        if (!RX('^' + I + '(?:\\s*\\[[^\\]]*\\]|\\s*(?:\\.|->)\\s*' + I + ')*$', 'u').test(x)) { if (w === 'rd') bad('binarno čitanje u ' + x); const t = /^'|^\uE001/.test(x) && /^'/.test(unmask(x, A)) ? 'char' : /\d\.\d/.test(x) ? 'double' : 'int'; let v; do v = 'x_' + ++k; while (src.includes(v)); pre = i + t + ' ' + v + ' = ' + x + ';\n'; x = v; }
        const a = id && isA(x), p = (a ? '' : '&') + x; return pre + i + (C ? 'f' + (w === 'rd' ? 'read' : 'write') + '(' + p + ', sizeof(' + x + '), 1, ' + h + ');' : h + '.' + (w === 'rd' ? 'read' : 'write') + '((char *)' + p + ', sizeof(' + x + '));'); });
    }
    /* čitanje */
    const LV = '([\\p{L}_][^=;\\n(){}]*?)', TYP = '(?:int|double|float|string|char|String|long)', SP = { ri: '%d', rd: '%lf', rc: ' %c', rh: '%c', rs: '%s' };
    if (CPP || C) {
      const flt = v => { const n = RX('(' + I + ')\\s*(?:\\[[^\\]]*\\]\\s*)*$', 'u').exec(v); return n && RX('\\bfloat\\s+(?:[^;(){}]*,\\s*)?' + n[1] + '\\b').test(s); };
      if (C) s = s.replace(RX('\\bstrcpy\\(' + LV + ', (_zf_r[sl]\\(' + RN + '\\))\\);'), '$1 = $2;');
      s = s.replace(RX('^([ \\t]*)(' + TYP + ') (' + I + ') = (_zf_(?:r[idsclh])\\(' + RN + '\\));', 'gmu'), (m, i, t, v, r) => i + t + ' ' + v + ';\n' + i + v + ' = ' + r + ';').replace(RX('^([ \\t]*)char (' + I + ')(\\[\\d+\\]) = (_zf_r[sl]\\(' + RN + '\\));', 'gmu'), '$1char $2$3;\n$1$2 = $4;');
      const RS = '(?:' + LV + ' = _zf_(r[idsc])\\(HND\\);)', chain = h => RX('^((?:\\s*' + LV + ' = _zf_r[idsc]\\(' + h + '\\);)+)', 'u'), items = t => [...t.matchAll(RX(LV + ' = _zf_(r[idsch])\\((' + RN + ')\\);'))].map(m => [m[1].trim(), m[2], m[3]]); void RS;
      const big = v => { const n = RX('^(' + I + ')', 'u').exec(v)[1], q = RX('\\bchar\\s+' + n + '\\[(\\d+)\\]', 'u').exec(s); return q ? q[1] : '100'; };
      const scan = L => 'fscanf(' + L[0][2] + ', ' + lit(A, '"' + L.map(([v, k]) => (k === 'rd' && flt(v) ? '%f' : SP[k])).join(' ').replace(/ {2}/g, ' ') + '"') + ', ' + L.map(([v, k]) => (k === 'rs' ? '' : '&') + v).join(', ') + ')', cin = L => L[0][2] + L.map(x => ' >> ' + x[0]).join('');
      // while (ima(d)) { čitanje … }
      for (const m of [...s.matchAll(RX('\\b(while|if) \\(_zf_(has|hasl|hasc)\\((' + RN + ')\\)\\)(\\s*\\{)'))].reverse()) {
        const p = m.index + m[0].length, rest = s.slice(p), h = m[3], I1 = (/^\s*?\n([ \t]*)/.exec(rest) || ['', ''])[1]; let c = null, r = rest, q;
        if (m[2] === 'has' && (q = chain(h).exec(rest))) { const L = items(q[1]); c = CPP ? cin(L) : scan(L) + ' == ' + L.length; r = rest.slice(q[0].length); }
        else if (m[2] === 'hasl' && (q = RX('^\\s*' + LV + ' = _zf_rl\\(' + h + '\\);', 'u').exec(rest))) { c = CPP ? 'getline(' + h + ', ' + q[1] + ')' : 'fgets(' + q[1] + ', ' + big(q[1]) + ', ' + h + ') != NULL'; r = (C ? '\n' + I1 + q[1] + '[strcspn(' + q[1] + ', ' + lit(A, '"\\n"') + ')] = 0;' : '') + rest.slice(q[0].length); }
        else if (m[2] === 'hasc' && (q = RX('^\\s*' + LV + ' = _zf_rh\\(' + h + '\\);', 'u').exec(rest))) { c = CPP ? h + '.get(' + q[1] + ')' : 'fscanf(' + h + ', ' + lit(A, '"%c"') + ', &' + q[1] + ') == 1'; r = rest.slice(q[0].length); }
        else if (m[2] === 'hasc' && (q = CPP ? RX('^\\s*(' + h + '\\.read\\([^;]*\\));', 'u').exec(rest) : RX('^\\s*(fread\\([^;]*, ' + h + '\\));', 'u').exec(rest))) { c = q[1] + (C ? ' == 1' : ''); r = rest.slice(q[0].length); }
        if (c) s = s.slice(0, m.index) + m[1] + ' (' + c + ')' + m[4] + r;
      }
      s = s.replace(RX('^([ \\t]*)' + LV + ' = _zf_r[idsc]\\((' + RN + ')\\);(?:\\s*[\\p{L}_][^=;\\n(){}]*? = _zf_r[idsc]\\(\\3\\);)*', 'gmu'), (m, i) => { const L = items(m); return i + (CPP ? cin(L) : scan(L)) + ';'; });
      s = s.replace(RX('^([ \\t]*)' + LV + ' = _zf_rl\\((' + RN + ')\\);', 'gmu'), (m, i, v, h) => i + (CPP ? 'getline(' + h + ', ' + v + ');' : 'fgets(' + v + ', ' + big(v) + ', ' + h + ');\n' + i + v + '[strcspn(' + v + ', ' + lit(A, '"\\n"') + ')] = 0;'));
      s = s.replace(RX('^([ \\t]*)' + LV + ' = _zf_rh\\((' + RN + ')\\);', 'gmu'), (m, i, v, h) => i + (CPP ? h + '.get(' + v + ');' : 'fscanf(' + h + ', ' + lit(A, '"%c"') + ', &' + v + ');'));
      if (CPP) s = s.replace(RX('_zf_has\\((' + RN + ')\\)'), '($1 >> ws).peek() != EOF').replace(RX('_zf_has[lc]\\((' + RN + ')\\)'), '$1.peek() != EOF').replace(RX('_zf_skip\\((' + RN + ')\\)'), (m, h) => h + ".ignore(1000, '\\n')").replace(RX('_zf_ri\\((' + RN + ')\\)'), 'stoi(_zf_rs($1))').replace(RX('_zf_rd\\((' + RN + ')\\)'), 'stod(_zf_rs($1))').replace(RX('_zf_rc\\((' + RN + ')\\)'), '_zf_rs($1)[0]').replace(RX('_zf_rh\\((' + RN + ')\\)'), '(char)$1.get()').replace(/_zf_del\(/g, 'remove(').replace(/_zf_ren\(/g, 'rename(');
      else s = s.replace(/_zf_hasc\(/g, '_zf_hasl(').replace(RX('_zf_ri\\((' + RN + ')\\)'), 'atoi(_zf_rs($1))').replace(RX('_zf_rd\\((' + RN + ')\\)'), 'atof(_zf_rs($1))').replace(RX('_zf_rc\\((' + RN + ')\\)'), '_zf_rs($1)[0]').replace(RX('_zf_rh\\((' + RN + ')\\)'), 'fgetc($1)').replace(/_zf_del\(/g, 'remove(').replace(/_zf_ren\(/g, 'rename(');
      if (CPP) s = s.replace(RX('\\b(remove|rename)\\(([^;]*)\\);'), (m, f, a) => f + '(' + top(a).map(x => (RX('^' + STR + '$', 'u').test(x) ? x : /\+/.test(x) ? '(' + x + ').c_str()' : x + '.c_str()')).join(', ') + ');');
      if (CPP) s = s.replace(RX('^([ \\t]*)' + LV + ' = _zf_rt\\((' + RN + '), (' + STR + ')\\);', 'gmu'), (m, i, v, h, g) => { const x = unmask(g, A).slice(1, -1); const d = /^string\s+([\p{L}_][\p{L}\p{N}_]*)$/u.exec(v); if (d) v = d[1]; return i + (d ? d[0] + ';\n' + i : '') + 'getline(' + h + ' >> ws, ' + v + (x === '\\n' ? '' : ', ' + lit(A, "'" + (x === "'" ? "\\'" : x.replace('\\"', '"')) + "'")) + ');'; });
    }
    if (J) {
      const T = [['ri', '$1.nextInt()'], ['rd', 'Double.parseDouble($1.next())'], ['rs', '$1.next()'], ['rc', '$1.next().charAt(0)'], ['rl', '$1.nextLine()'], ['skip', '$1.nextLine()'], ['has', '$1.hasNext()'], ['hasl', '$1.hasNextLine()']];
      if (/_zf_(?:rh|hasc)/.test(s)) { // znak po znak: BufferedReader
        const H = new Set([...s.matchAll(RX('_zf_(?:rh|hasc)\\((' + RN + ')\\)'))].map(m => m[1]));
        for (const h of H) { if (RX('_zf_(?:r[idscz]|n[id]|has|skip|hasl|rl)\\(' + h + '\\)').test(s)) { s = s.replace(RX('_zf_rh\\(' + h + '\\)'), h + '.findWithinHorizon(' + lit(A, '"(?s)."') + ', 0).charAt(0)').replace(RX('_zf_hasc\\(' + h + '\\)'), h + '.hasNextLine()'); continue; } s = s.replace(RX('Scanner ' + h + '(?![\\p{L}\\p{N}_])'), 'BufferedReader ' + h).replace(RX(h + ' = new Scanner\\(new File\\(' + arg + '\\)\\)'), h + ' = new BufferedReader(new FileReader($1))').replace(RX('_zf_rh\\(' + h + '\\)'), '(char) ' + h + '.read()').replace(RX('_zf_hasc\\(' + h + '\\)'), h + '.ready()'); }
      }
      s = s.replace(RX('_zf_rt\\((' + RN + '), (' + STR + ')\\)'), (m, h, g) => (unmask(g, A) === '"\\n"' ? h + '.skip(' + lit(A, '"\\\\s*"') + ').nextLine()' : m));
      s = s.replace(RX('_zf_ni\\((' + RN + ')\\)'), (m, h) => 'Integer.parseInt(' + h + '.findWithinHorizon(' + lit(A, '"[-+\\\\d]+"') + ', 0))').replace(RX('_zf_nd\\((' + RN + ')\\)'), (m, h) => 'Double.parseDouble(' + h + '.findWithinHorizon(' + lit(A, '"[-+.\\\\d]+"') + ', 0))').replace(RX('_zf_rz\\((' + RN + ')\\)'), (m, h) => h + '.findWithinHorizon(' + lit(A, '"\\\\S"') + ', 0).charAt(0)');
      for (const [k, v] of T) s = s.replace(RX('_zf_' + k + '\\((' + RN + ')\\)'), v);
      s = s.replace(RX('_zf_ex\\(' + arg + '\\)'), 'new File($1).exists()').replace(RX('_zf_del\\(' + arg + '\\)'), 'new File($1).delete()').replace(RX('_zf_all\\(' + arg + '\\)'), 'Files.readString(Path.of($1))'); s = call(s, '_zf_ren\\(', a => 'new File(' + a[0] + ').renameTo(new File(' + a[1] + '))');
      // iznimke: metode koje rade s datotekama i one koje ih pozivaju
      const HD = RX('((?:public |private )?static [\\p{L}\\p{N}_<>\\[\\], ]+? (' + I + ')\\([^()]*\\))( \\{)'), F = [...s.matchAll(HD)].map(m => ({ n: m[2], b: s.slice(m.index, endOf(s, m.index + m[0].length - 1)), t: false }));
      F.forEach(f => { f.t = /new (?:Scanner\(new File|PrintWriter\(|FileReader|BufferedReader)|Files\.read|BufferedReader/.test(f.b); }); for (let g = 0; g < 6; g++) F.forEach(f => { if (!f.t && F.some(x => x.t && x !== f && RX('(?<![\\p{L}\\p{N}_])' + x.n + '\\(').test(f.b))) f.t = true; });
      s = s.replace(HD, (m, a, n, b) => (F.some(f => f.n === n && f.t) ? a + ' throws IOException' + b : m));
    }
    if (CS) s = s.replace(RX('_zf_ni\\((' + RN + ')\\)'), 'int.Parse(_zf_rb($1))').replace(RX('_zf_nd\\((' + RN + ')\\)'), 'double.Parse(_zf_rb($1))');
    if (CS) s = s.replace(RX('_zf_ri\\((' + RN + ')\\)'), 'int.Parse(_zf_rs($1))').replace(RX('_zf_rd\\((' + RN + ')\\)'), 'double.Parse(_zf_rs($1))').replace(RX('_zf_rc\\((' + RN + ')\\)'), '_zf_rs($1)[0]').replace(RX('_zf_(?:rl|skip)\\((' + RN + ')\\)'), '$1.ReadLine()').replace(RX('!_zf_has[lc]\\((' + RN + ')\\)'), '$1.EndOfStream').replace(RX('_zf_has[lc]\\((' + RN + ')\\)'), '!$1.EndOfStream').replace(RX('_zf_rh\\((' + RN + ')\\)'), '(char)$1.Read()').replace(RX('_zf_rest\\((' + RN + ')\\)'), '$1.ReadToEnd()').replace(/_zf_ex\(/g, 'File.Exists(').replace(/_zf_del\(/g, 'File.Delete(').replace(/_zf_ren\(/g, 'File.Move(').replace(/_zf_all\(/g, 'File.ReadAllText(');
    if (JS) s = s.replace(RX('_zf_ni\\((' + RN + ')\\)'), 'parseInt(_zf_rb($1))').replace(RX('_zf_nd\\((' + RN + ')\\)'), 'parseFloat(_zf_rb($1))');
    if (JS) s = s.replace(RX('_zf_ri\\((' + RN + ')\\)'), 'parseInt(_zf_rs($1))').replace(RX('_zf_rd\\((' + RN + ')\\)'), 'parseFloat(_zf_rs($1))').replace(RX('_zf_rc\\((' + RN + ')\\)'), '_zf_rs($1)[0]').replace(/_zf_skip\(/g, '_zf_rl(').replace(/_zf_hasc\(/g, '_zf_hasl(').replace(/_zf_ex\(/g, 'fs.existsSync(').replace(/_zf_del\(/g, 'fs.unlinkSync(').replace(/_zf_ren\(/g, 'fs.renameSync(').replace(RX('_zf_all\\(' + arg + '\\)'), (m, a) => 'fs.readFileSync(' + a + ', ' + lit(A, '"utf8"') + ')');
    if (PS) { const F = { seek: '_zp_pom', send: '_zp_kra', tell: '_zp_pol', brd: '_zp_ulb', bwr: '_zp_isb', rl: 'redak', skip: 'redak', has: 'ima_ulaza', hasl: 'ima_redaka', hasc: 'ima_znakova', rh: 'sljedeći_znak', ex: 'postoji', del: 'obriši_datoteku', ren: 'preimenuj', all: 'sadržaj', rt: 'redak', rest: 'ostatak' };
      s = s.replace(RX('^([ \\t]*)(cijeli|decimalni|znakovi|znak) (' + I + ') = (_zf_r[idsc]\\(' + RN + '\\));', 'gmu'), '$1$2 $3;\n$1$3 = $4;').replace(RX('^([ \\t]*)' + LV + ' = _zf_r[idsc]\\((' + RN + ')\\);(?:\\s*[\\p{L}_][^=;\\n(){}]*? = _zf_r[idsc]\\(\\3\\);)*', 'gmu'), (m, i, v, h) => i + h + '.ulaz(' + [...m.matchAll(RX(LV + ' = _zf_r[idsc]\\('))].map(x => x[1].trim()).join(', ') + ');');
      if (/_zf_r[idsc]\(/.test(s)) { let k = 0; const names = { ri: 'cijeli', rd: 'decimalni', rs: 'znakovi', rc: 'znak' }; s = s.replace(RX('^([ \\t]*)([^\\n]*?)_zf_(r[idsc])\\((' + RN + ')\\)', 'gmu'), (m, i, p, t, h) => { if (/^(?:dok|ako|za)\b/.test(p)) bad('čitanje iz datoteke unutar uvjeta u pseudokod'); const v = 'x_' + ++k; return i + names[t] + ' ' + v + ';\n' + i + h + '.ulaz(' + v + ');\n' + i + p + v; }); }
      // korisnikova funkcija s imenom ugrađene: ime_
      for (const k in F) if (s.includes('_zf_' + k + '(')) s = s.replace(RX('(?<![\\p{L}\\p{N}_.])' + F[k] + '(?=\\s*\\()'), F[k] + '_');
      s = s.replace(/_zf_(\w+)\(/g, (m, k) => (F[k] || m.slice(0, -1)) + '(');
      const MT = { _zp_pom: 'pomakni', _zp_kra: 'pomakni_na_kraj', _zp_pol: 'položaj', _zp_ulb: 'ulaz_binarno', _zp_isb: 'ispis_binarno' }; s = call(s, '(?<![\\p{L}\\p{N}_])(_zp_\\w+)\\(', (a, m) => a[0] + '.' + MT[m[1]] + '(' + a.slice(1).join(', ') + ')'); }
    if (PY) {
      const tok = h => [...s.matchAll(RX('_zf_(?:r[idsc]|has)\\(' + h + '\\)'))].length, any = h => [...s.matchAll(RX('_zf_\\w+\\(' + h + '\\)'))].length;
      s = s.replace(RX('^([ \\t]*)while _zf_has\\((' + RN + ')\\):\\n([ \\t]+)(' + I + ') = _zf_(r[ids])\\(\\2\\)$', 'gmu'), (m, i, h, b, v, k) => (tok(h) === 2 && any(h) === 2 ? i + 'for ' + v + ' in ' + { ri: 'map(int, ' + h + '.read().split())', rd: 'map(float, ' + h + '.read().split())', rs: h + '.read().split()' }[k] + ':' : m));
      s = s.replace(RX('^([ \\t]*)while _zf_has\\((' + RN + ')\\):\\n[ \\t]+(' + I + ')\\.append\\(_zf_(r[ids])\\(\\2\\)\\)$', 'gmu'), (m, i, h, v, k) => (tok(h) === 2 && any(h) === 2 && RX('^' + i + v + ' = \\[\\]\\s*$', 'mu').test(s) ? i + v + ' = ' + (k === 'rs' ? h + '.read().split()' : 'list(map(' + (k === 'ri' ? 'int' : 'float') + ', ' + h + '.read().split()))') : m));
      s = s.replace(RX('^([ \\t]*)while _zf_hasl\\((' + RN + ')\\):\\n([ \\t]+)(' + I + ') = _zf_rl\\(\\2\\)$', 'gmu'), (m, i, h, b, v) => (tok(h) === 0 && any(h) === 2 ? i + 'for ' + v + ' in ' + h + ':\n' + b + v + ' = ' + v + '.rstrip(' + lit(A, '"\\n"') + ')' : m));
      s = s.replace(RX('_zf_ni\\((' + RN + ')\\)'), 'int(_zf_rb($1))').replace(RX('_zf_nd\\((' + RN + ')\\)'), 'float(_zf_rb($1))');
      s = s.replace(RX('_zf_ri\\((' + RN + ')\\)'), 'int(_zf_rs($1))').replace(RX('_zf_rd\\((' + RN + ')\\)'), 'float(_zf_rs($1))').replace(RX('_zf_rc\\((' + RN + ')\\)'), '_zf_rs($1)[0]').replace(RX('_zf_rl\\((' + RN + ')\\)'), (m, h) => h + '.readline().rstrip(' + lit(A, '"\\n"') + ')').replace(RX('_zf_skip\\((' + RN + ')\\)'), '$1.readline()').replace(/_zf_hasc\(/g, '_zf_hasl(').replace(RX('_zf_rh\\((' + RN + ')\\)'), '$1.read(1)').replace(RX('_zf_rest\\((' + RN + ')\\)'), '$1.read()').replace(/_zf_ex\(/g, 'os.path.exists(').replace(/_zf_del\(/g, 'os.remove(').replace(/_zf_ren\(/g, 'os.rename(').replace(RX('_zf_all\\(' + arg + '\\)'), 'open($1).read()');
    }
    if (C || CPP || CS) s = s.replace(RX('(_zf_rt\\(' + RN + ', )(' + STR + ')\\)'), (m, a, g) => { const x = unmask(g, A).slice(1, -1); return a + lit(A, "'" + (x === "'" ? "\\'" : x.replace('\\"', '"')) + "'") + ')'; });
    /* pomoćne funkcije i biblioteke */
    const H = HF[to] || {}, add = []; for (const k in H) if (used.has(k) || new RegExp('_zf_' + k + '\\(').test(s)) { let n = H[k][0]; while (RX('(?<![\\p{L}\\p{N}_.])' + n + '(?![\\p{L}\\p{N}_])').test(s.replace(/_zf_\w+\(/g, ' '))) n += '_'; s = s.replace(new RegExp('_zf_' + k + '\\(', 'g'), n + '('); add.push(H[k][1].map(x => x.replace(H[k][0] + '(', n + '('))); }
    { const m = /_zf_\w+/.exec(s); if (m) bad('poziv ' + m[0].slice(4)); }
    s = unmask(s.replace(RX('_zf[rw]_([\\p{L}\\p{N}_]+)'), '$1').replace(/(?<![\p{L}\p{N}_])zfp_(?=[\p{L}\p{N}_])/gu, ''), A).replace(RX('_zf[rw]_([\\p{L}\\p{N}_]+)'), '$1');
    const put = (ls, ind = '') => ls.map(x => (x ? ind + x : x)).join('\n');
    if (C || CPP) {
      if (CPP && !/<fstream>/.test(s)) s = s.replace(/^(#include[^\n]*\n)/m, '$1#include <fstream>\n'); if (CPP && !/^#include/m.test(s)) s = '#include <fstream>\n' + s;
      if (CPP && /\bstring\b/.test(s) && !/<string>/.test(s)) s = s.replace(/^(#include <fstream>\n)/m, '$1#include <string>\n'); if (CPP && /\b(?:remove|rename)\(/.test(s) && !/<cstdio>/.test(s)) s = s.replace(/^(#include <fstream>\n)/m, '$1#include <cstdio>\n');
      const need = (re, l) => { if (re.test(s + add.flat().join('\n')) && !s.includes('<' + l + '>')) s = s.replace(/^(#include[^\n]*\n)/m, '$1#include <' + l + '>\n'); }; if (C) { need(/\bstr\w+\(/, 'string.h'); need(/\bato[if]\(|\bexit\(/, 'stdlib.h'); if (!/\b(?:bool|true|false)\b/.test(s.replace(/#include[^\n]*/g, ''))) s = s.replace(/^#include <stdbool\.h>\n/m, ''); if (!/\bstr\w+\(|\bmem\w+\(/.test(s + add.flat().join('\n'))) s = s.replace(/^#include <string\.h>\n/m, ''); }
      if (add.length) { const m = [...s.matchAll(/^(?:#[^\n]*|using namespace std;)$/gm)].pop(), i = m.index + m[0].length; s = s.slice(0, i) + '\n\n' + add.map(x => put(x)).join('\n\n') + s.slice(i); }
    } else if (PY) {
      const im = /\bos\.(?:path|remove|rename)/.test(s) && !/^import os\b/m.test(s) ? 'import os\n' : ''; const m = [...s.matchAll(/^(?:import|from)\s[^\n]*$/gm)].pop(), i = m ? m.index + m[0].length + 1 : 0, r = s.slice(i).replace(/^\n+/, ''); s = s.slice(0, i) + im + (i || im ? '\n' : '') + (add.length ? add.map(x => put(x)).join('\n\n') + '\n\n' : '') + r;
      s = s.replace(/^[ \t]*pass\n(?=[ \t]*\S)/gm, (x, o, all) => (/:\s*$/.test(all.slice(0, o).trimEnd()) ? x : ''));
    } else if (JS) s = 'const fs = require("fs");\n\n' + (add.length ? add.map(x => put(x)).join('\n\n') + '\n\n' : '') + s.replace(/^\n+/, '');
    else if (J) { if (add.length) { const m = /\bclass \w+\s*\{/.exec(s), i = m.index + m[0].length; s = s.slice(0, i) + '\n' + add.map(x => put(x, '    ')).join('\n\n') + '\n' + s.slice(i); } const im = (/\bFiles\.|\bPath\./.test(s) ? 'import java.nio.file.*;\n' : ''), sc = /\bScanner\b/.test(s) && !/import java\.util\.(?:\*|Scanner)/.test(s) ? 'import java.util.Scanner;\n' : ''; const m = /^import /m.exec(s); s = m ? s.slice(0, m.index) + 'import java.io.*;\n' + im + sc + s.slice(m.index) : 'import java.io.*;\n' + im + sc + '\n' + s.replace(/^\n+/, ''); }
    else if (CS) { s = s.replace(/^using System;\n/m, 'using System;\nusing System.IO;\n'); if (!/using System\.IO;/.test(s)) s = 'using System;\nusing System.IO;\n' + s; if (add.length) { const m = /\bclass Program\s*\{/.exec(s) || /\bclass \w+\s*\{/.exec(s), i = m.index + m[0].length; s = s.slice(0, i) + '\n' + add.map(x => put(x, '    ')).join('\n\n') + '\n' + s.slice(i); } }
    return s.replace(/\n{3,}/g, '\n\n').replace(/\{\n\n(?=[ \t]*\S)/g, '{\n').replace(/^\n+/, '');
  }

  const ORG = new Map();
  function translate(code, from, to, T) {
    const o = ORG.get(from + '\n' + code.trim()); if (o) { if (o.from === to) return o.code; if (o.from !== from) return translate(o.code, o.from, to, T); }
    TO = to; const r = back(T(front(code, from), from, to), to); ORG.set(to + '\n' + r.trim(), { from, code }); return r;
  }
  self.ZFio = { translate, front, back, ORG };
})();
