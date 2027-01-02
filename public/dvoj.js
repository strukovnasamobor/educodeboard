/* ---------- pseudokod na dva jezika ----------
   Hrvatski zapis je osnovni: izvodi se, prevodi i provjerava. Engleski je njegov ravnopravan prikaz.
   ZDvoj.en(kod)  hrvatski → engleski
   ZDvoj.hr(kod)  engleski → hrvatski (retci ostaju isti)
   ZDvoj.map(kod) { s: hrvatski kod, at(redak, stupac) → engleski stupac, to(redak, stupac) → hrvatski stupac }
   ZDvoj.lang(kod) 'hr' | 'en' | '' (ne može se odrediti)
   Imena korisnika, tekst i komentari se ne prevode. Ime jednako ključnoj riječi drugog jezika dobiva _ na kraju, a pri povratku ga gubi. */
self.ZDvoj = {};
(() => {
  const P = s => s.trim().split(/\s+/).map(x => x.split('='));
  // uvijek ključne riječi (hrvatski=engleski; prva hrvatska je ona koja se piše pri povratku)
  const HARD = P(`ako=if onda=then inače=else inace=else dok=while za=for vrati=return funkcija=function potprogram=procedure struktura=struct klasa=class nasljeđuje=inherits nasljeduje=inherits
    predložak=template predlozak=template konstruktor=constructor destruktor=destructor nabrajanje=enum istina=true laž=false laz=false novi=new nova=new novo=new obriši=delete obrisi=delete ovaj=this
    cijeli=integer decimalni=decimal logički=boolean logicki=boolean znakovi=string veličinaod=sizeof velicinaod=sizeof dinamički_kao=dynamic_as dinamicki_kao=dynamic_as
    konstanta=constant ili=or ne=not činiti=do ciniti=do čini=do cini=do`);
  const MODS = { privat: 'private', javn: 'public', 'zaštićen': 'protected', zasticen: 'protected', 'statičk': 'static', statick: 'static', virtualn: 'virtual', apstraktn: 'abstract', 'nadjačan': 'override', nadjacan: 'override', prijateljsk: 'friend', konstantn: 'constant' };
  const MODH = { private: 'privatn', public: 'javn', protected: 'zaštićen', static: 'statičk', virtual: 'virtualn', abstract: 'apstraktn', override: 'nadjačan', friend: 'prijateljsk', constant: 'konstantn' };
  const modE = w => { const m = /^(privatn|javn|za[šs]ti[ćc]en|stati[čc]k|virtualn|apstraktn|nadja[čc]an|prijateljsk|konstantn)(?:i|a|o)$/.exec(w); return m ? MODS[m[1]] || MODS[m[1].replace(/n$/, '')] : ''; };
  const STMT = P('početak=begin pocetak=begin kraj=end ulaz=input ispis=write izlaz=output pokušaj=try pokusaj=try konačno=finally konacno=finally uhvati=catch baci=throw');
  const TYPE = P('znak=character realni=real par=pair ntorka=tuple datoteka=file vektor=vector mapa=map skup=set');
  const ERR = P('greška=error greška_izvođenja=runtime_error logička_greška=logic_error neispravan_argument=invalid_argument izvan_raspona=out_of_range preljev=overflow_error');
  const FN = P(`duljina=length kod_znaka=char_code poravnaj=align oblik=format učitaj=read_format ucitaj=read_format učitano=read_count ucitano=read_count sortiraj=sort obrni=reverse decimale=decimals promijeni=set_at ponovi=repeat korijen=root apsolutno=absolute zaokruži=round_off otvori=open zatvori=close
    otvori_datoteku=open_file zatvori_datoteku=close_file redak=line ostatak=rest ima_redaka=has_lines ima_znakova=has_characters ima_ulaza=has_input sljedeći_znak=next_character sljedeci_znak=next_character
    postoji=exists sadržaj=contents sadrzaj=contents obriši_datoteku=delete_file obrisi_datoteku=delete_file preimenuj=rename slučajni=random_number podniz=substring`);
  const MEM = P(`poruka=message dodaj=add makniZadnji=removeLast umetni=insert umetniSve=insertAll izbaci=remove izbaciOdDo=removeRange isprazni=clear promijeniDuljinu=resize prvi=first drugi=second treći=third četvrti=fourth peti=fifth
    zadnji=last ključ=key vrijednost=value sadrži=contains ulaz=input ispis=write izlaz=output ulaz_binarno=input_binary ispis_binarno=write_binary pomakni=seek pomakni_na_kraj=seek_end položaj=position`);
  const FM = P('čitanje=reading citanje=reading pisanje=writing nakraj=atend kraj=end odbaci=discard binarna=binary dodavanje=appending');
  const INT = P('mali=short veliki=long pozitivni=unsigned cijeli=integer znak=character');
  const HDR = P('do=to korakom=step svaki=each svaku=each svako=each u=in od=from silazno=descending');
  const mk = (L, en) => { const m = new Map(); for (const [h, e] of L) { const k = en ? e : h; if (!m.has(k)) m.set(k, en ? h : e); } return m; };
  const D = { hr: {}, en: {} };
  for (const [n, L] of Object.entries({ HARD, STMT, TYPE, ERR, FN, MEM, FM, INT, HDR })) { D.hr[n] = mk(L, false); D.en[n] = mk(L, true); }
  const RES = { en: new Set([...D.en.HARD.keys(), ...Object.keys(MODH), 'and']), hr: new Set([...D.hr.HARD.keys()].filter(x => !/^(?:nova|novo|obrisi|ne|laz|cini|ciniti)$/.test(x))) }; // riječi koje kao ime dobivaju _
  const KWC = { hr: /^(?:onda|činiti|ciniti|čini|cini|inače|inace|početak|pocetak|kraj)$/i, en: /^(?:then|do|else|begin|end)$/i };

  function lex(s, L) {
    const T = [], N = s.length; let i = 0, ln = 0, hd = false;
    const add = (e, k) => { T.push({ s: s.slice(i, e), i, k, ln }); i = e; };
    while (i < N) {
      const c = s[i];
      if (c === '\n') { add(i + 1, 'nl'); ln++; hd = false; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '"' || c === "'") { let j = i + 1; while (j < N && s[j] !== c && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1; add(Math.min(N, s[j] === c ? j + 1 : j), 'str'); continue; }
      if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2), z = e < 0 ? N : e + 2, n = s.slice(i, z).split('\n').length - 1; add(z, 'cmt'); ln += n; continue; }
      if (c === '/' && s[i + 1] === '/') {
        const p = T[T.length - 1], e = s.indexOf('\n', i), z = e < 0 ? N : e;
        // engleski: iza zaglavlja petlje (bez do) komentar je sve što ne izgleda kao dijeljenje
        const cm = !p || p.k === 'nl' || /^[;{}]$/.test(p.s) || p.k === 'cmt' || p.k === 'id' && KWC[L].test(p.s) || L === 'en' && hd && (/ {2}$/.test(s.slice(Math.max(0, i - 2), i)) || !/^\/\/\s*[\p{L}\p{N}_.()\[\]]+\s*(?:$|\{|do\b|step\b|to\b|and\b|or\b|MOD\b|DIV\b|[-+*\/%)<>=!\]])/iu.test(s.slice(i, z).trimEnd()));
        if (cm) { add(z, 'cmt'); continue; } add(i + 2, 'op'); continue;
      }
      let m = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(s.slice(i, i + 200)); if (m) { if (L === 'en' && /^(?:for|while)$/i.test(m[0])) hd = true; add(i + m[0].length, 'id'); continue; }
      m = /^(?:\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|->|::|\+\+|--|<-|[-+*\/%=!<>:]=|<<|&&|\|\|)/.exec(s.slice(i, i + 60)); add(i + (m ? m[0].length : 1), m && /\d/.test(m[0]) ? 'num' : 'op');
    }
    return T;
  }

  // keep: položaj kursora; riječ koja se upravo piše ostaje kakva jest
  function conv(code, L, keep) {
    const E = L === 'hr' ? 'en' : 'hr', H = L === 'hr', S = D[L], T = lex(code, L), n = T.length, W = L === 'hr' ? HARD : HARD;
    const w = j => T[j] ? T[j].s : '', id = j => !!T[j] && T[j].k === 'id', low = j => id(j) ? T[j].s.toLowerCase() : w(j);
    const out = new Array(n).fill(null); // novi tekst za riječ
    const is = (j, h, e) => id(j) && (H ? h : e).test(T[j].s);
    // prvi znak koji nije komentar ni novi redak
    const nxt = (j, nl) => { j++; while (T[j] && (T[j].k === 'cmt' || !nl && T[j].k === 'nl')) j++; return j; }, prv = (j, nl) => { j--; while (T[j] && (T[j].k === 'cmt' || !nl && T[j].k === 'nl')) j--; return j; };
    const start = j => { const p = prv(j, true); return p < 0 || !T[p] || T[p].k === 'nl' || /^[;{}]$/.test(w(p)) || is(p, /^(?:onda|činiti|ciniti|čini|cini|inače|inace|početak|pocetak)$/i, /^(?:then|do|else|begin)$/i); };
    const up = (a, b) => a.length > 1 && a === a.toUpperCase() && a !== a.toLowerCase() ? b.toUpperCase() : b;
    // imena funkcija koje je napisao korisnik
    const FDEF = new Set(Z.own || []), FTOP = new Set(); for (let j = 1; j < n; j++) if (id(j) && w(j + 1) === '(') { let k = j - 1, g = 0; while (k >= 0 && j - k < 24 && T[k].k !== 'nl' && !/^[;{}(=]$/.test(w(k))) { if (is(k, /^(?:funkcija|potprogram)$/i, /^(?:function|procedure)$/i)) { g = 1; break; } k--; } if (g) { FDEF.add(w(j)); if (k < 1 || T[k - 1].k === 'nl' && !/[ \t]/.test(code[T[k].i - 1])) FTOP.add(w(j)); } }
    // imena koja se pojavljuju i sama (bez točke): vlastiti atributi i metode
    const BARE = new Set([...FDEF].filter(x => S.MEM.has(x))); { for (let j = 0; j < n; j++) if (id(j) && !/^(?:\.|->)$/.test(w(j - 1)) && S.MEM.has(w(j)) && !(S.STMT.has(w(j)) && start(j))) BARE.add(w(j)); }
    const TV = new Map(); // vrsta spremnika po imenu varijable
    const cont = H ? /^(?:vektor|mapa|skup|par|ntorka|datoteka)$/ : /^(?:vector|map|set|pair|tuple|file)$/, errs = S.ERR;
    if (BARE.size) for (let j = 0; j < n; j++) if (id(j) && (cont.test(w(j)) || errs.has(w(j)))) { let k = j + 1; if (w(k) === '<') { let d = 0; for (; k < n && k < j + 60; k++) { if (w(k) === '<') d++; else if (w(k) === '<<') d += 2; else if (w(k) === '>') d--; if (d <= 0) { k++; break; } } } while (/^[*&]$/.test(w(k))) k++; while (id(k) && w(k + 1) !== '(') { TV.set(w(k), 1); if (w(k + 1) === ',') k += 2; else break; } }
    const recv = j => { let k = j - 2; while (w(k) === ']') { let d = 0; for (; k >= 0; k--) { if (w(k) === ']') d++; else if (w(k) === '[' && !--d) break; } k--; } return id(k) && TV.has(w(k)); };
    // uglate zagrade tipova
    const ANG = new Array(n).fill(false); { const st = []; for (let j = 0; j < n; j++) { const s = w(j); if (T[j].k === 'nl' || /^[;{}]$/.test(s)) st.length = 0; else if (s === '<' && id(j - 1) && (cont.test(w(j - 1)) || is(j - 1, /^predložak$/i, /^template$/i) || /^[A-ZČĆŽŠĐ]/.test(w(j - 1)))) st.push(j); else if (s === '>' && st.length) st.pop(); ANG[j] = st.length > 0; } }
    const typeAt = j => {
      const s = w(j), a = w(j + 1), p = w(j - 1);
      if (a === '<') return cont.test(s);
      if (ANG[j] && (p === '<' || p === ',') && /^(?:>|,|\*|&|\[)$/.test(a)) return true;
      if (p === '(' && a === ')' && is(j - 2, /^veli[cč]inaod$/i, /^sizeof$/i)) return true;
      if (id(j + 1)) return !is(j + 1, /^(?:I|ILI|MOD|DIV|ili|mod|div|onda|činiti|do|korakom|i|u|silazno)$/, /^(?:AND|OR|MOD|DIV|and|or|mod|div|then|do|to|step|in|descending)$/);
      if (is(j - 1, /^(?:funkcija|novi|nova|novo)$/i, /^(?:function|new)$/i)) return true;
      if (/^[*&]$/.test(a)) return (start(j) || /^[(,]$/.test(p) || id(j - 1)) && (id(j + 2) || /^[*&,)]$/.test(w(j + 2)));
      if (a === '[') return w(j + 2) === ']' || w(j + 2) === ',';
      return a === '(' && /^(?:znak|realni|character|real)$/.test(s) && !FDEF.has(s) && !/^(?:\.|->)$/.test(p);
    };
    const reserved = RES, ident = s => {
      if (SESC.has(s)) return s + '_'; if (!H && s !== s.replace(/_$/, '') && /^(?:begin|end|input|write|output)$/.test(s.slice(0, -1))) return s.slice(0, -1);
      const b = s.replace(/_+$/, ''); if (!b) return s; const inE = reserved.en.has(b), inH = reserved.hr.has(b); if (inE === inH) return s;
      const add = H ? inE : inH; if (add) return s + '_'; if (s !== b) { const r = s.slice(0, -1); return ALL.has(r) ? s : r; } return s;
    };
    const ALL = new Set(); for (const t of T) if (t.k === 'id' && !S.HARD.has(t.s)) ALL.add(t.s);
    // vlastita funkcija (izvan klase) koja se u drugom jeziku zove kao naredba: ispis(3);
    const SESC = new Set(); { const X = D[E].STMT; for (let j = 0; j < n; j++) if (id(j) && X.has(w(j)) && !S.STMT.has(w(j)) && w(j + 1) === '(' && start(j) && FTOP.has(w(j))) SESC.add(w(j)); }

    // zaglavlja petlji i do-while
    let hdr = null, depth = 0, bd = 0; const dos = [];
    const ins = new Map(); // iza riječi j umetnuti tekst (činiti)
    const drop = new Set(); const brk = new Set();
    const endHdr = j => { hdr = null; if (H) return; let k = j - 1; while (T[k] && T[k].k === 'cmt') k--; ins.set(k, ' činiti'); };
    for (let j = 0; j < n; j++) {
      const t = T[j], s = t.s; let o = null;
      if (t.k === 'nl') { if (hdr && !depth) endHdr(j); depth = Math.max(0, depth); if (hdr && depth) { /* zaglavlje u više redaka */ } continue; }
      if (t.k === 'op') {
        if (s === '(' || s === '[') depth++; else if (s === ')' || s === ']') depth = Math.max(0, depth - 1);
        else if (s === '{') { if (hdr && !depth) endHdr(j); bd++; } else if (s === '}') { bd--; depth = 0; const q = dos[dos.length - 1]; if (q && q.d === bd) q.ok = true; while (dos.length && dos[dos.length - 1].d > bd) dos.pop(); }
        else if (s === ';') { if (hdr && !depth) { const cl = hdr.closer; hdr = null; if (!cl && !H) ins.set(j - 1, ' činiti'); } depth = 0; const q = dos[dos.length - 1]; if (q && q.d === bd) q.ok = true; }
        continue;
      }
      if (t.k !== 'id') continue;
      const p = w(j - 1), a = w(j + 1), lo = s.toLowerCase(), hard = S.HARD.get(s) || (s.length > 1 && s === s.toUpperCase() && S.HARD.has(lo) ? up(s, S.HARD.get(lo)) : null) || (/^[A-ZČĆŽŠĐ]\p{Ll}/u.test(s) && S.HARD.has(lo) && start(j) && /^(?:ako|dok|za|inače|vrati|činiti|if|while|for|else|return|do)$/.test(lo) ? S.HARD.get(lo) : null);
      const dot = /^(?:\.|->|::)$/.test(p);
      // iza točke: metode i atributi ugrađenih tipova
      if (dot) {
        if (p === '::' && is(j, /^(?:konstruktor|destruktor)$/, /^(?:constructor|destructor)$/)) { out[j] = S.HARD.get(s); continue; }
        const isF = a === '(', fld = /^(?:prvi|drugi|treći|četvrti|peti|ključ|vrijednost|položaj|first|second|third|fourth|fifth|key|value|position)$/.test(s);
        if (p !== '::' && S.MEM.has(s) && (isF || fld) && (!BARE.has(s) && !(FDEF.has(s)) || recv(j))) o = S.MEM.get(s); else o = ident(s);
        out[j] = o; continue;
      }
      // novi / new samo ispred tipa
      if (is(j, /^nov[iao]$/i, /^new$/i) && !id(j + 1)) { out[j] = ident(s); continue; }
      // vlastita funkcija istog imena
      if (FDEF.has(s) && a === '(') { out[j] = ident(s); continue; }
      // zaglavlje petlje
      if (hdr && !depth) {
        if (hdr.k === 'for') {
          if (!hdr.each && !hdr.v && is(j, /^svak[iuo]$/i, /^each$/i)) { hdr.each = true; out[j] = H ? up(s, 'each') : up(s, 'svaki'); continue; }
          if (!hdr.v) { hdr.v = true; out[j] = ident(s); continue; }
          if (hdr.each) { if (!hdr.in && is(j, /^u$/i, /^in$/i)) { hdr.in = true; out[j] = H ? 'in' : 'u'; continue; } }
          else {
            if (!hdr.to && is(j, /^od$/i, /^from$/i) && T[j - 1] && id(j - 1)) { out[j] = H ? 'from' : 'od'; continue; }
            if (!hdr.to && is(j, /^do$/i, /^to$/i)) { hdr.to = true; out[j] = H ? up(s, 'to') : up(s, 'do'); continue; }
            if (hdr.to && is(j, /^korakom$/i, /^step$/i)) { out[j] = H ? up(s, 'step') : up(s, 'korakom'); continue; }
          }
        }
        if (is(j, /^silazno$/, /^descending$/) && hdr.k === 'for') { const k = nxt(j, true); if (!T[k] || T[k].k === 'nl' || w(k) === '{' || is(k, /^(?:činiti|ciniti|čini|cini)$/i, /^do$/i)) { out[j] = H ? 'descending' : 'silazno'; continue; } }
        if (H ? /^(?:činiti|ciniti|čini|cini)$/i.test(s) : /^do$/i.test(s)) {
          if (H) { drop.add(j); const k = j + 1; if (T[k] && T[k].k !== 'nl' && T[k].k !== 'cmt' && w(k) !== '{') brk.add(j); } else out[j] = up(s, 'činiti');
          hdr = null; continue;
        }
      }
      if (is(j, /^silazno$/, /^descending$/) && ANG[j] && p === ',' && a === '>') { out[j] = H ? 'descending' : 'silazno'; continue; }
      if (is(j, /^redom$/, /^ordered$/) && ANG[j] && p === ',' && a === '>') { out[j] = H ? 'ordered' : 'redom'; continue; }
      // mali / veliki / pozitivni cijeli
      if (s.includes('_') && s.split('_').every(x => S.INT.has(x))) { out[j] = s.split('_').map(x => S.INT.get(x)).join('_'); continue; }
      if (is(j, /^(?:mali|veliki|pozitivni)$/, /^(?:short|long|unsigned)$/)) { let k = j + 1; while (is(k, /^(?:mali|veliki|pozitivni)$/, /^(?:short|long|unsigned)$/)) k++; if (is(k, /^(?:cijeli|znak)$/, /^(?:integer|character)$/)) { out[j] = S.INT.get(s); continue; } }
      // modifikatori
      const md = H ? modE(lo) : MODH[lo];
      if (md && (id(j + 1) || T[j + 1] && H && a === '{')) {
        if (H) { out[j] = md; continue; }
        // rod prema riječi koju modifikator opisuje; iza inherits je prilog (javno)
        if (/^inherits$/i.test(p) || p === ',' && /^[A-Z]/.test(a) && T.slice(Math.max(0, j - 12), j).some(x => x.s === 'inherits')) { out[j] = md + 'o'; continue; }
        let k = j + 1; while (id(k) && MODH[low(k)]) k++; const hd = low(k), fun = /^(?:function|procedure)$/.test(hd);
        if (lo === 'constant' && !fun) { out[j] = 'konstanta'; continue; }
        let cst = false; for (let q = j + 1; q < k; q++) if (low(q) === 'constant' && !fun) cst = true;
        if (hd === 'enum') { out[j] = md + 'o'; continue; }
        out[j] = md + (fun || cst || /^(?:class|struct)$/.test(hd) ? 'a' : 'i'); continue;
      }
      if (hard) {
        // je iza ako i dok
        if (/^(?:ako|dok)$/i.test(lo) && H && /^je$/i.test(a) && T[j + 1].k === 'id') drop.add(j + 1);
        const L0 = H ? { za: 'for', dok: 'while' }[lo] : { for: 'for', while: 'while' }[lo];
        if (L0 === 'for') hdr = { k: 'for' };
        if (L0 === 'while') { const q = dos[dos.length - 1]; if (q && q.d === bd && q.ok) { dos.pop(); hdr = H ? null : { k: 'while', closer: true }; if (hdr) hdr = null; } else hdr = { k: 'while' }; }
        if (H ? /^(?:činiti|ciniti|čini|cini)$/i.test(s) : lo === 'do') dos.push({ d: bd, ok: false });
        out[j] = !H && /^(?:if|while)$/.test(lo) ? hard + up(s, ' je') : hard; continue;
      }
      if (drop.has(j)) continue;
      // I, i, AND, and
      if (H ? s === 'I' : s === 'AND') { out[j] = H ? 'AND' : 'I'; continue; }
      if (H ? s === 'i' : s === 'and') { const op = k => T[k] && (T[k].k === 'num' || T[k].k === 'str' || id(k) && !S.HARD.has(w(k)) && !S.TYPE.has(w(k)) && !/^(?:je|ako|dok|onda|ili|ne|mod|div|vrati|izlaz|ispis|ulaz|od|do|korakom|u|za|svaki)$/i.test(w(k)) || /^[)\]]$/.test(w(k))), q = nxt(j), oq = T[q] && (T[q].k === 'num' || T[q].k === 'str' || id(q) || /^[(!-]$/.test(w(q))); if (!H) { out[j] = 'i'; continue; } if (op(prv(j)) && out[prv(j)] !== 'and' && oq && !(id(q) && /^(?:u|onda|činiti|do|mod|div|ili|korakom)$/i.test(w(q)))) { out[j] = 'and'; continue; } }
      // naredbe
      const st0 = S.STMT.get(s) || (s.length > 1 && s === s.toUpperCase() ? S.STMT.get(lo) && up(s, S.STMT.get(lo)) : null) || (/^[A-ZČĆŽŠĐ]\p{Ll}+$/u.test(s) && S.STMT.has(lo) && start(j) ? S.STMT.get(lo) : null);
      if (st0 && start(j)) {
        const e = T[j + 1], kd = H ? lo : D.en.STMT.get(lo); let ok;
        if (/^(?:početak|pocetak|kraj)$/.test(kd)) ok = !e || e.k === 'nl' || e.k === 'cmt' || a === ';' || a === '.';
        else if (/^(?:poku|kona)/.test(kd)) ok = !e || e.k === 'nl' || e.k === 'cmt' || a === '{';
        else if (kd === 'uhvati') ok = a === '(';
        else ok = !e || !/^(?:=|:=|<-|←|\[|\.|\+\+|--|[-+*\/%]=|->|,|\))$/.test(a) || e.k === 'str';
        if (ok) { out[j] = st0; continue; }
      }
      if (S.ERR.has(s) && (a === '(' && !FDEF.has(s) || id(j + 1) || a === '&' || is(j - 1, /^(?:nasljeđuje|nasljeduje|javno)$/i, /^(?:inherits|public)$/i))) { out[j] = S.ERR.get(s); continue; }
      if (S.TYPE.has(s) && typeAt(j)) { out[j] = S.TYPE.get(s); continue; }
      if (S.FN.has(s) && a === '(' && !FDEF.has(s)) { out[j] = S.FN.get(s); continue; }
      if (a === ')' && p === ',' && s.split('_').every(x => S.FM.has(x)) && !/^(?:kraj|binarna|end|binary)/.test(s)) { out[j] = s.split('_').map(x => S.FM.get(x)).join('_'); continue; }
      out[j] = ident(s);
    }
    if (hdr && !H && n) endHdr(n);
    if (keep !== undefined) for (let j = 0; j < n; j++) if (id(j) && T[j].i < keep && T[j].i + T[j].s.length >= keep) { out[j] = null; ins.delete(j); drop.delete(j); break; }
    // slaganje teksta i položaji
    let r = '', at = 0; const M = [];
    for (let j = 0; j < n; j++) {
      const t = T[j]; let g = code.slice(at, t.i); at = t.i + t.s.length;
      if (drop.has(j)) { if (brk.has(j)) { const ls = code.lastIndexOf('\n', t.i - 1) + 1; r += '\n' + code.slice(ls).match(/^[ \t]*/)[0] + '    '; T[j].cut = true; } continue; }
      if (j && T[j - 1].cut) g = '';
      r += g; const o = out[j] === null ? t.s : out[j]; M.push([t.i, t.s.length, r.length, o.length]); r += o;
      if (ins.has(j)) r += ins.get(j);
    }
    r += code.slice(at);
    return { s: r, M };
  }
  // stupci u retku: iz jednog zapisa u drugi
  function mapper(a, b, M, x, y) {
    const LA = [0], LB = [0]; for (let i = 0; i < a.length; i++) if (a[i] === '\n') LA.push(i + 1); for (let i = 0; i < b.length; i++) if (b[i] === '\n') LB.push(i + 1);
    const go = (l, c, F, G, f, fl, g, gl) => { if (F[l] === undefined) return c; const p = F[l] + c; let lo = 0, hi = M.length - 1, k = -1; while (lo <= hi) { const m = lo + hi >> 1; if (M[m][f] <= p) { k = m; lo = m + 1; } else hi = m - 1; } if (k < 0) return c; const q = M[k], d = p - q[f]; const r = d === 0 ? q[g] : d >= q[fl] ? q[g] + q[gl] + (d - q[fl]) : q[g] + Math.min(d, q[gl]); return Math.max(0, r - G[l]); };
    return { to: (l, c) => go(l, c, LA, LB, 0, 1, 2, 3), at: (l, c) => go(l, c, LB, LA, 2, 3, 0, 1), idx: i => { let l = 0; while (l + 1 < LA.length && LA[l + 1] <= i) l++; return (LB[l] || 0) + go(l, i - LA[l], LA, LB, 0, 1, 2, 3); } };
  }
  // zadnje pretvorbe: povratak daje točno isti tekst
  const BACK = new Map(), keep = (e, h) => { if (BACK.size > 400) BACK.delete(BACK.keys().next().value); BACK.set(e, h); };
  const nl = s => s.split('\n').length;
  function en(code) { code = String(code); const r = conv(code, 'hr').s; if (r !== code) keep(r, code); return r; }
  function map(code, keep) {
    code = String(code); const r = conv(code, 'en', keep), m = mapper(code, r.s, r.M); return { s: r.s, ...m };
  }
  function hr(code) { code = String(code); const k = BACK.get(code); return k !== undefined && nl(k) === nl(code) ? k : conv(code, 'en').s; }
  // jezik zalijepljenog pseudokoda prema ključnim riječima
  function lang(code) {
    const T = lex(String(code), 'hr'); let h = 0, e = 0;
    const only = (A, B) => new Set([...A].filter(x => !B.has(x))), all = X => new Set(['HARD', 'STMT', 'TYPE', 'FN'].flatMap(k => [...X[k].keys()])), a = all(D.hr), b = all(D.en), HO = only(a, b), EO = only(b, a);
    T.forEach((t, j) => { if (t.k !== 'id') return; const w = t.s.toLowerCase(), strong = /^(?:\.|->)$/.test(T[j - 1] ? T[j - 1].s : '') ? 0 : /^(?:počet|pocet|kraj|begin|end|cijeli|integer|vrati|return|onda|then|činiti|funkcija|function|izlaz|output|ispis|write|ulaz|input)/.test(w) ? 2 : 1; if (HO.has(w) || modE(w)) h += strong; if (EO.has(w) || MODH[w]) e += strong; });
    return h > e * 1.5 && h > 1 ? 'hr' : e > h * 1.5 && e > 1 ? 'en' : '';
  }
  // uređivač s engleskim pseudokodom viđen kao hrvatski: za dovršavanje i pravila uređivanja
  let vk = null;
  function view(cm, full) {
    const t = cm.getValue(), c = cm.getCursor(), i = full ? undefined : cm.indexFromPos(c), k = i + '\u0000' + t; if (vk && vk.k === k && vk.v.real === cm) return vk.v;
    const m = map(t, i), L = m.s.split('\n'), O = [0]; for (const l of L) O.push(O[O.length - 1] + l.length + 1);
    const at = p => O[Math.min(p.line, L.length - 1)] + Math.min(p.ch, L[Math.min(p.line, L.length - 1)].length);
    const v = { real: cm, m, getValue: () => m.s, getLine: n => L[n] === undefined ? cm.getLine(n) : L[n], getCursor: () => ({ line: c.line, ch: m.to(c.line, c.ch) }), indexFromPos: at, getRange: (a, b) => m.s.slice(at(a), at(b)), getTokenAt: () => cm.getTokenAt(c), lastLine: () => L.length - 1, lineCount: () => L.length, getOption: o => cm.getOption(o) };
    vk = { k, v }; return v;
  }
  // samo tip (tablica varijabli, popisi): cijeli → integer, vektor<znakovi> → vector<string>
  const type = s => String(s).replace(/[\p{L}_][\p{L}\p{N}_]*/gu, w => (w.includes('_') && w.split('_').every(x => D.hr.INT.has(x)) ? w.split('_').map(x => D.hr.INT.get(x)).join('_') : modE(w) || D.hr.HARD.get(w) || D.hr.TYPE.get(w) || D.hr.ERR.get(w) || D.hr.INT.get(w) || (w === 'silazno' ? 'descending' : w === 'redom' ? 'ordered' : w)));
  // ime iz hrvatskog koda u prikazu: end → end_ se ne mijenja, ključne riječi drugog jezika dobivaju _
  const nm = s => String(s).replace(/[\p{L}_][\p{L}\p{N}_]*/gu, w => { const b = w.replace(/_+$/, ''); return !b || RES.en.has(b) === RES.hr.has(b) ? w : RES.en.has(b) ? w + '_' : w !== b ? w.slice(0, -1) : w; }).replace(/::konstruktor$/, '::constructor').replace(/::destruktor$/, '::destructor');
  // isječak s mjestima ? i oznakama \u0001…\u0002 (predlošci, prijedlozi)
  const frag = s => en(String(s).replace(/\?/g, '_q_')).replace(/_q_/g, '?');
  const Z = self.ZDvoj; Object.assign(Z, { on: false, S: c => (Z.on ? hr(c) : c), U: c => (Z.on ? en(c) : c), nm, frag, view, en, hr, map, lang, type, D, conv, RES, MODH, modE });
})();
