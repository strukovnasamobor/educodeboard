/* EduCodeBoard: dovršavanje koda (izbornik prijedloga, predlošci s mjestima ?, uređivanje retka na Enter) */
(function () {
  'use strict';
  const LET = /[\p{L}\p{N}_]/u;
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ALLMAN = { c: 1, cpp: 1, cs: 1, ps: 1 };
  const TR = t => (window.ZJezik ? ZJezik.t(t) : t);
  const CLIKE = { c: 1, cpp: 1, cs: 1, java: 1, js: 1 };

  /* ---------- predlošci ---------- */
  // blok: zaglavlje + tijelo u stilu jezika (Allman za C/C++/C#/pseudokod, inače { u istom retku)
  const blk = (lang, head, body = '?') => ALLMAN[lang] ? head + '\n{\n    ' + body + '\n}' : head + ' {\n    ' + body + '\n}';
  const ifElse = (lang, n) => {
    const head = lang === 'ps' ? c => 'ako je ' + c + ' onda' : c => 'if (' + c + ')';
    const elif = lang === 'ps' ? 'inače ako je ? onda' : 'else if (?)', els = lang === 'ps' ? 'inače' : 'else';
    if (ALLMAN[lang]) {
      let s = blk(lang, head('?'));
      for (let i = 0; i < n; i++) s += '\n' + blk(lang, elif);
      return s + '\n' + blk(lang, els);
    }
    let s = head('?') + ' {\n    ?\n}';
    for (let i = 0; i < n; i++) s += ' ' + elif + ' {\n    ?\n}';
    return s + ' ' + els + ' {\n    ?\n}';
  };
  const sw = lang => blk(lang, 'switch (?)', '?').replace('    ?', '    case ?:\n        ?\n        break;\n    default:\n        ?');
  const doWhile = lang => ALLMAN[lang] ? 'do\n{\n    ?\n} while (?);' : 'do {\n    ?\n} while (?);';
  const forI = { c: 'for (int i = 0; i < n; i++)', cpp: 'for (int i = 0; i < n; i++)', cs: 'for (int i = 0; i < n; i++)', java: 'for (int i = 0; i < n; i++)', js: 'for (let i = 0; i < n; i++)' };
  const forEach = { cpp: 'for (auto ? : ?)', cs: 'foreach (var ? in ?)', java: 'for (int ? : ?)', js: 'for (const ? of ?)' };

  const K = 'ključna riječ', OP = 'operator', CMT = 'komentar', PRE = 'pretprocesorska direktiva', LIB = 'biblioteka';
  const v = t => 'varijabla: ' + t, f = a => 'funkcija: (' + a + ')', cl = 'klasa';

  function snippets(lang) {
    const S = [];
    const add = (label, text, kind = K) => S.push({ label, text, kind, snip: true });
    if (CLIKE[lang]) {
      add('while', blk(lang, 'while (?)'));
      add('do-while', doWhile(lang));
      add('for', blk(lang, 'for (?; ?; ?)'));
      add('for i', blk(lang, forI[lang]));
      if (forEach[lang]) add(lang === 'cs' ? 'foreach' : 'for each', blk(lang, forEach[lang]));
      add('if', blk(lang, 'if (?)'));
      add('if-else', ifElse(lang, 0));
      add('if-else if-else', ifElse(lang, 1));
      add('else', ALLMAN[lang] ? blk(lang, 'else') : 'else {\n    ?\n}');
      add('else if', blk(lang, 'else if (?)'));
      add('switch-case', sw(lang));
    }
    if (lang === 'cpp') {
      add('cout', 'cout << ?', v('ostream'));
      add('cout endl', 'cout << ? << endl;', v('ostream'));
      add('cin', 'cin >> ?', v('istream'));
      add('getline', 'getline(cin, ?)', f('istream, string'));
      add('template', 'template <typename T>\nT ?(T ?)\n{\n    ?\n}', 'predložak: predložak funkcije');
      add('struct', 'struct ?\n{\n    ?;\n};', 'predložak: struktura');
      add('enum', 'enum ? { ? };', 'predložak: nabrajanje');
      add('class', 'class ?\n{\n    private:\n        ?;\n\n    public:\n        ?\n};', 'predložak: klasa');
      add('template class', 'template <typename T>\nclass ?\n{\n    private:\n        T ?;\n\n    public:\n        ?\n};', 'predložak: predložak klase');
      add('class : public', 'class ? : public ?\n{\n    private:\n        ?;\n\n    public:\n        ?\n};', 'predložak: izvedena klasa');
    }
    if (lang === 'c') {
      add('struct', 'struct ?\n{\n    ?;\n};', 'predložak: struktura');
      add('enum', 'enum ? { ? };', 'predložak: nabrajanje');
      add('typedef struct', 'typedef struct\n{\n    ?;\n} ?;', 'predložak: struktura');
    }
    if (lang === 'c') {
      add('printf', 'printf("?\\n", ?);', f('format, ...'));
      add('scanf', 'scanf("%d", &?);', f('format, ...'));
    }
    if (lang === 'java') {
      add('System.out.println', 'System.out.println(?);', f('Object'));
      add('System.out.print', 'System.out.print(?);', f('Object'));
      add('Scanner', 'Scanner sc = new Scanner(System.in);', cl);
    }
    if (lang === 'cs') {
      add('Console.WriteLine', 'Console.WriteLine(?);', f('object'));
      add('Console.Write', 'Console.Write(?);', f('object'));
      add('Console.ReadLine', 'Console.ReadLine()', f(''));
      add('int.Parse(Console.ReadLine())', 'int.Parse(Console.ReadLine())', f('string'));
    }
    if (lang === 'js') {
      add('console.log', 'console.log(?);', f('...'));
      add('function', 'function ?(?) {\n    ?\n}', 'predložak: funkcija');
    }
    if (lang === 'py') {
      add('while', 'while ?:\n    ?');
      add('for', 'for ? in ?:\n    ?');
      add('for i', 'for i in range(?):\n    ?');
      add('if', 'if ?:\n    ?');
      add('if-else', 'if ?:\n    ?\nelse:\n    ?');
      add('if-elif-else', 'if ?:\n    ?\nelif ?:\n    ?\nelse:\n    ?');
      add('elif', 'elif ?:\n    ?');
      add('else', 'else:\n    ?');
      add('def', 'def ?(?):\n    ?\n    return ?', 'predložak: funkcija');
      add('print', 'print(?)', f('...'));
      add('input', 'input(?)', f('str'));
      add('int(input())', 'int(input())', f('str'));
    }
    if (lang === 'ps') {
      add('dok je', blk(lang, 'dok je ? činiti'));
      add('činiti-dok je', 'činiti\n{\n    ?\n} dok je ?;');
      add('za', blk(lang, 'za ? ← ? do ? činiti'));
      add('za i', blk(lang, 'za i ← 1 do n činiti'));
      add('za svaki', blk(lang, 'za svaki ? u ? činiti'));
      add('ako', blk(lang, 'ako je ? onda'));
      add('ako-inače', ifElse(lang, 0));
      add('ako-inače ako-inače', ifElse(lang, 1));
      add('inače', blk(lang, 'inače'));
      add('funkcija', 'funkcija ? ?(?)\n{\n    ?\n    vrati ?;\n}', 'predložak: funkcija');
      add('klasa', 'klasa ?\n{\n    privatni ?;\n\n    javni konstruktor(?)\n    {\n        ?\n    }\n}', 'predložak: klasa');
      add('predložak klasa', 'predložak <T>\nklasa ?\n{\n    privatni T ?;\n\n    javni konstruktor(?)\n    {\n        ?\n    }\n}', 'predložak: predložak klase');
      add('klasa nasljeđuje', 'klasa ? nasljeđuje ?\n{\n    privatni ?;\n\n    javni konstruktor(?) : ?(?)\n    {\n        ?\n    }\n}', 'predložak: izvedena klasa');
      add('apstraktna metoda', 'javna apstraktna funkcija ? ?();');
      add('čitanje datoteke', 'datoteka d = otvori_datoteku("?", čitanje);\ndok je ima_ulaza(d) činiti\n{\n    d.ulaz(?);\n}\nzatvori_datoteku(d);');
      add('pisanje u datoteku', 'datoteka r = otvori_datoteku("?", pisanje);\nr.izlaz(?);\nzatvori_datoteku(r);');
      add('ulaz', 'ulaz ?');
      add('ulaz cijelog retka', '? = redak();');
      add('izlaz', 'izlaz ?');
    }
    // iznimke
    { const T = 'predložak: iznimka', b = (h, x) => blk(lang, h, x || '?'), j = (...p) => p.join(ALLMAN[lang] || lang === 'ps' ? '\n' : ' ');
      if (lang === 'cpp') { add('try-catch', j(b('try'), b('catch (const exception &e)', 'cout << e.what() << endl;')), T); add('catch (...)', b('catch (...)'), T); add('throw', 'throw runtime_error("?");', T); }
      if (lang === 'java') { add('try-catch', j(b('try'), b('catch (Exception e)', 'System.out.println(e.getMessage());')), T); add('finally', b('finally'), T); add('throw', 'throw new RuntimeException("?");', T); }
      if (lang === 'cs') { add('try-catch', j(b('try'), b('catch (Exception e)', 'Console.WriteLine(e.Message);')), T); add('finally', b('finally'), T); add('throw', 'throw new Exception("?");', T); }
      if (lang === 'js') { add('try-catch', j(b('try'), b('catch (e)', 'console.log(e.message);')), T); add('finally', b('finally'), T); add('throw', 'throw new Error("?");', T); }
      if (lang === 'py') { add('try-except', 'try:\n    ?\nexcept Exception as e:\n    print(e)', T); add('finally', 'finally:\n    ?', T); add('raise', 'raise Exception("?")', T); }
      if (lang === 'ps') { add('pokušaj-uhvati', j(b('pokušaj'), b('uhvati (greška e)', 'izlaz e.poruka();')), T); add('konačno', b('konačno'), T); add('baci', 'baci greška("?");', T); }
    }
    // funkcije i main
    const FK = 'predložak: funkcija', MK = 'predložak: main';
    const fn = (label, text) => add(label, text, FK);
    if (lang === 'c' || lang === 'cpp') {
      for (const t of ['int', 'double', 'bool'].concat(lang === 'cpp' ? ['string'] : [])) fn(t === 'int' ? 'funkcija' : t + ' funkcija', blk(lang, t + ' ?(?)', '?\n    return ?;'));
      fn('int funkcija', blk(lang, 'int ?(?)', '?\n    return ?;'));
      fn('void funkcija', blk(lang, 'void ?(?)'));
      add('main', blk(lang, 'int main()', '?\n    return 0;'), MK);
    }
    if (lang === 'java') {
      fn('funkcija', 'public static int ?(?) {\n    ?\n    return ?;\n}');
      fn('int funkcija', 'public static int ?(?) {\n    ?\n    return ?;\n}');
      fn('double funkcija', 'public static double ?(?) {\n    ?\n    return ?;\n}');
      fn('boolean funkcija', 'public static boolean ?(?) {\n    ?\n    return ?;\n}');
      fn('String funkcija', 'public static String ?(?) {\n    ?\n    return ?;\n}');
      fn('void funkcija', 'public static void ?(?) {\n    ?\n}');
      add('main', 'public static void main(String[] args) {\n    ?\n}', MK);
      add('main s klasom', 'public class Main {\n    public static void main(String[] args) {\n        ?\n    }\n}', MK);
    }
    if (lang === 'cs') {
      for (const t of ['int', 'double', 'bool', 'string']) fn(t === 'int' ? 'funkcija' : t + ' funkcija', blk(lang, 'static ' + t + ' ?(?)', '?\n    return ?;'));
      fn('int funkcija', blk(lang, 'static int ?(?)', '?\n    return ?;'));
      fn('void funkcija', blk(lang, 'static void ?(?)'));
      add('Main', blk(lang, 'static void Main()'), MK);
      add('Main s klasom', 'using System;\n\nclass Program\n{\n    static void Main()\n    {\n        ?\n    }\n}', MK);
    }
    if (lang === 'js') {
      fn('funkcija', 'function ?(?) {\n    ?\n    return ?;\n}');
      fn('funkcija bez return', 'function ?(?) {\n    ?\n}');
      fn('arrow funkcija', 'const ? = (?) => ?;');
      add('main', 'function main() {\n    ?\n}\n\nmain();', MK);
    }
    if (lang === 'py') {
      fn('funkcija', 'def ?(?):\n    ?\n    return ?');
      fn('funkcija bez return', 'def ?(?):\n    ?');
      add('main', 'def main():\n    ?\n\n\nif __name__ == "__main__":\n    main()', MK);
    }
    if (lang === 'ps') {
      fn('funkcija cijeli', 'funkcija cijeli ?(?)\n{\n    ?\n    vrati ?;\n}');
      fn('funkcija decimalni', 'funkcija decimalni ?(?)\n{\n    ?\n    vrati ?;\n}');
      fn('funkcija logički', 'funkcija logički ?(?)\n{\n    ?\n    vrati ?;\n}');
      fn('funkcija bez povratne vrijednosti', 'funkcija ?(?)\n{\n    ?\n}');
      add('main (početak … kraj)', 'početak\n    ?\nkraj', MK);
    }
    // svaki predložak je označen kao predložak (ključne riječi dolaze posebno, iz KW)
    const KIND = [
      [/^(while|do-while|for|for i|for each|foreach|dok je|činiti-dok je|za|za i|za svaki)$/, 'predložak: petlja'],
      [/^(if|if-else|if-else if-else|if-elif-else|else|else if|elif|switch-case|ako|ako-inače|ako-inače ako-inače|inače)$/, 'predložak: grananje'],
      [/^(cout|cout endl|printf|System\.out\.println|System\.out\.print|Console\.WriteLine|Console\.Write|console\.log|print|izlaz)$/, 'predložak: ispis'],
      [/^(cin|getline|scanf|Scanner|Console\.ReadLine|int\.Parse\(Console\.ReadLine\(\)\)|input|int\(input\(\)\)|ulaz)$/, 'predložak: unos']
    ];
    for (const it of S) { const k = KIND.find(([re]) => re.test(it.label)); if (k) it.kind = k[1]; else if (!/^predložak/.test(it.kind)) it.kind = 'predložak'; }
    return S;
  }

  /* ---------- ključne riječi, operatori, ugrađeni identifikatori, biblioteke ---------- */
  const W = s => s.split(' ');
  const KW = {
    c: W('if else while for do switch int char float double void long short unsigned signed const return break continue case default struct sizeof typedef static enum goto'),
    cpp: W('if else while for do switch int char float double void bool long short unsigned signed const auto return break continue case default struct class public private protected true false nullptr namespace using template typename this static enum new delete virtual override friend operator try catch throw'),
    java: W('if else while for do switch int double float long short byte char boolean void public private protected static final class new return break continue case default true false null this import extends implements interface try catch finally throw throws'),
    cs: W('if else while for foreach do switch struct int double float long short byte char bool string void public private protected static class new return break continue case default true false null this using namespace var try catch finally throw in'),
    js: W('if else while for do switch let const var function return break continue case default true false null undefined new class this of in try catch finally throw'),
    py: W('if elif else while for def return break continue pass True False None import from class lambda try except finally with as global nonlocal in'),
    ps: W('pokušaj uhvati konačno baci nabrajanje dinamički_kao klasa predložak nasljeđuje virtualna virtualni apstraktna nadjačana prijateljska operator konstruktor destruktor statička javni javna privatni privatna zaštićeni zaštićena konstantna ovaj konstanta statički ako inače dok za svaki u funkcija struktura ulaz izlaz ispis početak kraj vrati do korakom činiti onda je cijeli mali_cijeli veliki_cijeli pozitivni_cijeli pozitivni_mali_cijeli pozitivni_veliki_cijeli decimalni realni znak znakovi logički par ntorka datoteka istina laž novi obriši NULL').map(x => (x === 'dinamički_kao' ? x : x.replace(/_/g, ' ')))
  };
  const OPW = { c: W('sizeof'), cpp: W('sizeof new delete'), java: W('instanceof new'), cs: W('is as new typeof sizeof'), js: W('typeof instanceof new delete in'), py: W('and or not in is'), ps: W('div mod ili ne I') };
  const BI = {
    c: [['printf', f('format, ...')], ['malloc', f('size')], ['calloc', f('n, size')], ['realloc', f('ptr, size')], ['free', f('ptr')], ['scanf', f('format, ...')], ['sqrt', f('double')], ['pow', f('double, double')], ['abs', f('int')], ['fabs', f('double')], ['strlen', f('char*')], ['strcpy', f('char*, char*')], ['strcmp', f('char*, char*')], ['rand', f('')], ['srand', f('unsigned')], ['qsort', f('polje, n, veličina, usporedba')]],
    cpp: [['cout', v('ostream')], ['cin', v('istream')], ['endl', v('manipulator')], ['string', cl], ['vector', cl], ['list', cl], ['forward_list', cl], ['map', cl], ['set', cl], ['unordered_map', cl], ['unordered_set', cl], ['queue', cl], ['stack', cl], ['priority_queue', cl], ['deque', cl], ['multiset', cl], ['multimap', cl], ['pair', cl], ['tuple', cl], ['unique_ptr', cl], ['make_unique', f('argumenti konstruktora')], ['move', f('pokazivač')], ...['exception', 'runtime_error', 'logic_error', 'invalid_argument', 'out_of_range'].map(n => [n, cl]), ['getline', f('istream, string')], ['sqrt', f('double')], ['pow', f('double, double')], ['abs', f('int')], ['max', f('T, T')], ['min', f('T, T')], ['swap', f('T, T')], ['sort', f('početak, kraj, usporedba')], ['reverse', f('početak, kraj')], ['find', f('početak, kraj, x')], ['find_if', f('početak, kraj, uvjet')], ['count', f('početak, kraj, x')], ['count_if', f('početak, kraj, uvjet')], ['accumulate', f('početak, kraj, 0')], ['max_element', f('početak, kraj')], ['min_element', f('početak, kraj')], ['binary_search', f('početak, kraj, x')], ['lower_bound', f('početak, kraj, x')], ['upper_bound', f('početak, kraj, x')], ['unique', f('početak, kraj')], ['remove', f('početak, kraj, x')], ['fill', f('početak, kraj, x')], ['copy', f('početak, kraj, odredište')], ['iota', f('početak, kraj, prvi')], ['for_each', f('početak, kraj, funkcija')], ['transform', f('početak, kraj, odredište, funkcija')], ['next_permutation', f('početak, kraj')], ['setprecision', f('int')], ['fixed', v('manipulator')], ['make_pair', f('T1, T2')], ['to_string', f('int')], ['stoi', f('string')], ['rand', f('')], ['srand', f('unsigned')]],
    java: [['Math.sqrt', f('double')], ['Math.pow', f('double, double')], ['Math.abs', f('int')], ['Math.max', f('int, int')], ['Math.min', f('int, int')], ['Integer.parseInt', f('String')], ['String', cl], ['Arrays.sort', f('polje')], ['Arrays.toString', f('polje')], ...['ArrayList', 'HashMap', 'TreeMap', 'HashSet', 'TreeSet', 'Scanner', 'File', 'FileReader', 'FileWriter', 'BufferedReader', 'BufferedWriter', 'PrintWriter', 'Files', 'Paths', 'StringBuilder', 'Exception', 'IOException', 'FileNotFoundException', 'NumberFormatException', 'ArithmeticException', 'RuntimeException', 'IllegalArgumentException', 'IndexOutOfBoundsException'].map(n => [n, cl])],
    cs: [['Math.Sqrt', f('double')], ['Math.Pow', f('double, double')], ['Math.Abs', f('int')], ['Math.Max', f('int, int')], ['Math.Min', f('int, int')], ['int.Parse', f('string')], ['double.Parse', f('string')], ['Array.Sort', f('polje')], ...['List', 'Dictionary', 'SortedDictionary', 'HashSet', 'SortedSet', 'File', 'StreamReader', 'StreamWriter', 'StringBuilder', 'Exception', 'IOException', 'FileNotFoundException', 'FormatException', 'DivideByZeroException', 'ArgumentException', 'InvalidOperationException', 'IndexOutOfRangeException'].map(n => [n, cl])],
    js: [['Math.sqrt', f('number')], ['Math.floor', f('number')], ['Math.max', f('...')], ['Math.min', f('...')], ['Math.abs', f('number')], ['parseInt', f('string')], ['parseFloat', f('string')], ['fs', cl], ['require', f('modul')], ['Error', cl], ['TypeError', cl], ['RangeError', cl]],
    py: [['int', f('x')], ['float', f('x')], ['str', f('x')], ['len', f('x')], ['range', f('n')], ['abs', f('x')], ['max', f('...')], ['min', f('...')], ['sum', f('lista')], ['sorted', f('lista')], ['list', f('x')], ['round', f('x, n')], ['Exception', cl], ['ValueError', cl], ['RuntimeError', cl], ['IndexError', cl], ['ZeroDivisionError', cl]],
    ps: [['sqrt', f('decimalni')], ['abs', f('decimalni')], ['min', f('...')], ['max', f('...')], ['pow', f('decimalni, decimalni')], ['duljina', f('polje')], ['kod_znaka', f('znak')], ['poravnaj', f('vrijednost, širina')], ['oblik', f('"%08x", vrijednost')], ['učitaj', f('"%d"')], ...['greška', 'greška_izvođenja', 'neispravan_argument', 'izvan_raspona'].map(n => [n, f('poruka')]), ['decimale', f('broj, broj decimala')], ['sortiraj', f('polje, n, funkcija')], ['vektor', cl], ['mapa', cl], ['skup', cl], ['obrni', f('vektor')], ['ima_ulaza', f('datoteka')], ['otvori_datoteku', f('naziv, način')], ['zatvori_datoteku', f('datoteka')], ['redak', f('datoteka')], ['ostatak', f('datoteka')], ['ima_redaka', f('datoteka')], ['ima_znakova', f('datoteka')], ['sljedeći_znak', f('datoteka')], ['postoji', f('naziv')], ['sadržaj', f('naziv')], ['obriši_datoteku', f('naziv')], ['preimenuj', f('naziv, novi naziv')], ...['čitanje', 'pisanje', 'čitanje_pisanje'].flatMap(x => ['', '_nakraj', '_odbaci', '_binarna', '_nakraj_binarna', '_odbaci_binarna'].filter(z => x !== 'čitanje' || !/odbaci/.test(z)).map(z => [x + z, 'način otvaranja'])), ['veličinaod', f('x')], ['promijeni', f('pokazivač, n')], ['ponovi', f('znak, n')]]
  };
  // potpisi funkcija iz biblioteka (uz one iz popisa BI)
  let BIS = null;
  const LK = {};
  for (const [a, ns] of Object.entries({
    'double': 'sqrt cbrt exp exp2 log log2 log10 fabs floor ceil round trunc rint sin cos tan asin acos atan sinh cosh tanh isnan isinf lround tgamma', 'double, double': 'pow fmod hypot atan2 fmax fmin fdim remainder copysign',
    'znak': 'isalpha isdigit isalnum isspace isblank isupper islower ispunct isxdigit toupper tolower putchar',
    'char*': 'strlen atoi atof atol atoll puts', 'char*, char*': 'strcpy strcat strcmp strstr strcspn strspn strpbrk strtok', 'char*, char*, n': 'strncpy strncat strncmp', 'char*, znak': 'strchr strrchr', 'odredište, bajt, veličina': 'memset', 'odredište, izvor, veličina': 'memcpy memmove', 'a, b, veličina': 'memcmp',
    'x': 'abs labs llabs to_string', 'char*, char**, baza': 'strtol strtoll', 'char*, char**': 'strtod', '': 'rand clock getchar', 'unsigned': 'srand', 'polje, n, veličina, usporedba': 'qsort', 'kod': 'exit', 'naredba': 'system', '0': 'time',
    'char*, format, ...': 'sprintf sscanf', 'char*, n, format, ...': 'snprintf', 'naziv, način': 'fopen', 'datoteka': 'fclose fgetc feof ferror rewind ftell', 'datoteka, format, ...': 'fprintf fscanf', 'char*, n, datoteka': 'fgets', 'tekst, datoteka': 'fputs', 'znak, datoteka': 'fputc', 'datoteka, pomak, odakle': 'fseek', '&x, veličina, koliko, datoteka': 'fread fwrite', 'staro, novo': 'rename', 'uvjet': 'assert',
    'n': 'setprecision setw', 'baza': 'setbase', 'string': 'stoi stol stoll stoul stof stod', 'istream, string': 'getline', 'T1, T2': 'make_pair', '...': 'make_tuple tie', 'T, T': 'max min swap', 'x, od, do': 'clamp',
    'početak, kraj': 'reverse max_element min_element minmax_element unique is_sorted adjacent_find next_permutation prev_permutation random_shuffle', 'početak, kraj, usporedba': 'sort stable_sort', 'početak, sredina, kraj': 'partial_sort nth_element rotate',
    'početak, kraj, x': 'count find remove fill binary_search lower_bound upper_bound', 'početak, kraj, uvjet': 'count_if find_if find_if_not all_of any_of none_of remove_if partition', 'početak, kraj, funkcija': 'for_each generate', 'početak, kraj, odredište': 'copy partial_sum adjacent_difference', 'početak, n, odredište': 'copy_n', 'početak, n, x': 'fill_n', 'početak, kraj, odredište, uvjet': 'copy_if', 'početak, kraj, odredište, funkcija': 'transform', 'početak, kraj, staro, novo': 'replace', 'početak, kraj, uvjet, novo': 'replace_if', 'početak, kraj, početak2': 'equal swap_ranges', 'a, b': 'iter_swap gcd lcm', 'početak, kraj, 0': 'accumulate', 'početak, kraj, prvi': 'iota', 'početak, kraj, početak2, 0': 'inner_product', 'početak, kraj, početak2, kraj2, odredište': 'merge'
  })) for (const n of ns.split(' ')) LK[n] = f(a);
  LK.setfill = f('znak'); for (const n of ['cout', 'cerr', 'clog']) LK[n] = v('ostream'); LK.cin = v('istream'); for (const n of ['stdin', 'stdout', 'stderr']) LK[n] = v('FILE*');
  for (const n of ['FILE', 'ifstream', 'ofstream', 'fstream', 'string', 'vector', 'list', 'forward_list', 'map', 'set', 'unordered_map', 'unordered_set', 'queue', 'stack', 'priority_queue', 'deque', 'multiset', 'multimap', 'array', 'pair', 'tuple', 'function', 'greater', 'less', 'time_t', 'clock_t', 'numeric_limits']) LK[n] = cl;
  const LIBS = {
    c: W('stdio.h stdlib.h math.h string.h stdbool.h time.h ctype.h limits.h float.h assert.h'),
    cpp: W('iostream cmath string vector list forward_list queue stack deque set map unordered_set unordered_map algorithm iomanip fstream cstdlib ctime cstring cctype stdexcept climits numeric utility memory tuple functional array limits cstdio cfloat cassert bits/stdc++.h'),
    java: W('java.util.Scanner java.util.* java.util.Arrays java.util.ArrayList java.io.* java.io.File java.io.IOException java.nio.file.* java.util.function.*'),
    cs: W('System System.Collections.Generic System.Linq System.IO System.Text'),
    py: W('math random functools sys')
  };

  /* ---------- identifikatori iz koda ---------- */
  const stripCode = (s, py) => s
    .replace(py ? /#.*$/gm : /\/\/.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g, '""');
  const splitTop = s => { const r = []; let d = 0, cur = ''; for (const ch of s) { if ('(<[{'.includes(ch)) d++; else if (')>]}'.includes(ch)) d--; if (ch === ',' && d === 0) { r.push(cur); cur = ''; } else cur += ch; } if (cur.trim()) r.push(cur); return r; };
  const NOTTYPE = new Set(W('return else case delete new throw goto using namespace typedef cout cin printf if while for switch do include define class struct sizeof print echo yield await import from package and or not in is'));
  const ID = '[A-Za-z_$][\\w$]*';
  const TYPE = '(?:(?:const|static|unsigned|signed|long|short|final|public|private|protected|struct)\\s+)*[A-Za-z_][\\w:.]*(?:\\s*<[^;{}()]*>)?(?:\\s*\\[\\s*\\])*';

  // konstante nabrajanja; kod enum class s nazivom: Boja::PLAVA
  const enumK = (code, out) => { for (const m of code.matchAll(/(?<![\p{L}\p{N}_])(?:enum|nabrajanje)\s*((?:class|struct|klasa)\s+)?([\p{L}_][\p{L}\p{N}_]*)?[^{};()]*\{([^{}]*)\}/giu)) for (const k of m[3].split(',')) { const n = k.split('=')[0].trim(); if (/^[\p{L}_][\p{L}\p{N}_]*$/u.test(n)) out.push({ label: (m[1] && m[2] ? m[2] + '::' : '') + n, kind: 'konstanta' + (m[2] ? ': ' + m[2] : '') }); } };
  function cDecls(src) {
    const out = [], code = stripCode(src);
    // makroi: #define N 5 → N, #define KVADRAT(x) …
    for (const m of src.matchAll(/^[ \t]*#[ \t]*define[ \t]+([A-Za-z_]\w*)(\([^()]*\))?[ \t]*([^\n]*)/gm)) out.push(m[2] ? { label: m[1], kind: 'makro: ' + m[2], fn: true } : { label: m[1], kind: 'konstanta' + (m[3].trim() ? ': ' + m[3].replace(/\s*\/[\/*].*$/, '').trim().slice(0, 30) : '') });
    // klase i strukture
    for (const m of code.matchAll(new RegExp('\\b(?:class|struct|enum)\\s+(?!(?:class|struct)\\b)(' + ID + ')', 'g'))) out.push({ label: m[1], kind: cl });
    enumK(code, out);
    // funkcije: tip ime(parametri) {
    for (const m of code.matchAll(new RegExp('(?:^|[;{}\\n])\\s*(' + TYPE + ')\\s+[*&]?\\s*(' + ID + ')\\s*\\(([^()]*)\\)\\s*(?:const\\s*)?(?=\\{|\\n\\s*\\{|$)', 'gm'))) {
      const ty = m[1].trim().split(/\s+/).pop();
      if (NOTTYPE.has(ty) || NOTTYPE.has(m[2])) continue;
      const ps = m[3].trim() ? splitTop(m[3]).map(p => p.replace(/=.*$/, '').trim()) : [];
      if (ps.some(p => !/\s|[*&]/.test(p) && p !== 'void')) continue;
      out.push({ label: m[2], kind: f(ps.filter(p => p !== 'void').map(p => p.replace(new RegExp('\\s*[*&]?\\s*' + ID + '\\s*(\\[\\s*\\])*$'), x => (/[*&]/.test(x) ? x.match(/[*&]/)[0] : '') + (/\[/.test(x) ? '[]' : '')).trim()).join(', ')), fn: true });
      for (const p of ps) { const pm = p.match(new RegExp('^(.*?)\\s*([*&]?)\\s*(' + ID + ')\\s*((?:\\[\\s*\\])*)$')); if (pm && pm[1]) out.push({ label: pm[3], kind: v(pm[1].replace(/^const\s+/, '') + pm[2] + (pm[4] ? '[]' : '')) }); }
    }
    // deklaracije varijabli (naredbe odvojene s ; { } i zaglavlje for petlje)
    for (let st of code.split(/[;{}]/)) {
      st = st.replace(/^\s*(?:for|foreach)\s*\(/, '').replace(/^\s*\(/, '').trim();
      const m = st.match(new RegExp('^(' + TYPE + ')\\s+(.+)$', 's'));
      if (!m) continue;
      const base = m[1].replace(/^(?:(?:const|static|final|public|private|protected|struct)\s+)+/, '').trim(), first = base.split(/[\s<]/)[0];
      if (NOTTYPE.has(first) || /^\d/.test(first)) continue;
      let rest = m[2];
      if (/\)\s*$/.test(rest) && new RegExp('^[*&]?\\s*' + ID + '\\s*\\(').test(rest)) {
        // vector<int> v(n) je varijabla; int f(int a) je funkcija (obrađena gore)
        const inner = rest.replace(/^[^(]*\(/, '').replace(/\)\s*$/, '');
        if (!inner.trim() || splitTop(inner).every(p => /\s/.test(p.trim().replace(/=.*/, '')))) continue;
      }
      rest = rest.replace(/\s*(?::|\bin\b)\s.*$/, ''); // for (auto x : a), foreach (var x in a)
      for (const d of splitTop(rest)) {
        const dm = d.trim().match(new RegExp('^([*&]*)\\s*(' + ID + ')\\s*((?:\\[[^\\]]*\\])*)\\s*(?:=[\\s\\S]*|\\([\\s\\S]*\\)|\\{[\\s\\S]*\\})?$'));
        if (dm && !NOTTYPE.has(dm[2])) out.push({ label: dm[2], kind: v(base + dm[1] + (dm[3] ? '[]'.repeat((dm[3].match(/\[/g) || []).length) : '')) });
      }
    }
    return out;
  }
  function pyType(e) {
    e = e.trim();
    if (/^int\s*\(/.test(e) || /^-?\d+$/.test(e) || /^len\s*\(/.test(e)) return 'int';
    if (/^float\s*\(/.test(e) || /^-?\d*\.\d+$/.test(e)) return 'float';
    if (/^(input|str)\s*\(/.test(e) || /^["']/.test(e)) return 'str';
    if (/^(True|False)\b/.test(e)) return 'bool';
    if (/^\[/.test(e) || /^(list|sorted)\s*\(/.test(e)) return 'list';
    if (/^\{/.test(e)) return 'dict';
    if (/^\(/.test(e)) return 'tuple';
    return '';
  }
  function pyDecls(src) {
    const out = [], code = stripCode(src, true);
    for (const m of code.matchAll(/^\s*def\s+(\w+)\s*\(([^)]*)\)/gm)) {
      const ps = m[2].split(',').map(p => p.trim()).filter(Boolean);
      out.push({ label: m[1], kind: f(ps.map(p => p.replace(/=.*/, '').trim()).join(', ')), fn: true });
      for (const p of ps) { const n = p.replace(/[:=].*/, '').replace(/^\*+/, '').trim(); if (n) out.push({ label: n, kind: v('parametar') }); }
    }
    for (const m of code.matchAll(/^\s*class\s+(\w+)/gm)) out.push({ label: m[1], kind: cl });
    for (const m of code.matchAll(/^\s*([\w\s,]+?)\s*=(?!=)\s*(.*)$/gm)) {
      const ns = m[1].split(',').map(x => x.trim()), t = ns.length === 1 ? pyType(m[2]) : '';
      for (const n of ns) if (/^[A-Za-z_]\w*$/.test(n)) out.push({ label: n, kind: v(t || 'varijabla').replace('varijabla: varijabla', 'varijabla') });
    }
    for (const m of code.matchAll(/\bfor\s+([\w\s,]+?)\s+in\b/g)) for (const n of m[1].split(',')) if (n.trim()) out.push({ label: n.trim(), kind: 'varijabla' });
    return out;
  }
  function jsDecls(src) {
    const out = [], code = stripCode(src);
    for (const m of code.matchAll(/\bfunction\s+([\w$]+)\s*\(([^)]*)\)/g)) {
      out.push({ label: m[1], kind: f(m[2].split(',').map(x => x.trim()).filter(Boolean).join(', ')), fn: true });
      for (const p of m[2].split(',')) if (p.trim()) out.push({ label: p.replace(/=.*/, '').trim(), kind: v('parametar') });
    }
    for (const m of code.matchAll(/\b(let|const|var)\s+([^;=]+?)\s*(?:=\s*([^;\n]*))?(?:;|\n|$)/g)) {
      const ar = (m[3] || '').match(/^(?:\(([^)]*)\)|([\w$]+))\s*=>/);
      for (const n of m[2].split(',')) { const nn = n.trim(); if (/^[\w$]+$/.test(nn)) out.push(ar ? { label: nn, kind: f(ar[1] !== undefined ? ar[1] : ar[2]), fn: true } : { label: nn, kind: v(pyType(m[3] || '').replace('str', 'string').replace('float', 'number').replace('int', 'number') || m[1]) }); }
    }
    for (const m of code.matchAll(/\bclass\s+([\w$]+)/g)) out.push({ label: m[1], kind: cl });
    return out;
  }
  function psDecls(src) {
    if (window.ZKonst) src = ZStat.blank(ZKonst.blank(src));
    src = src.replace(/(?<![\p{L}\p{N}_])(?:javn[iao]|privatn[iao]|za[šs]ti[ćc]en[iao]|konstantn[iao])(?=\s+[\p{L}])/giu, w => ' '.repeat(w.length));
    if (window.psStrip) src = psStrip(src);
    const out = [], code = src.replace(/\/\/.*$/gm, '').replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
    const T = '(cijeli|decimalni|realni|znak|znakovi|logički|logicki|par|ntorka|datoteka)';
    for (const m of code.matchAll(new RegExp('\\b(?:funkcija|potprogram)\\s+(?:' + T + '\\s+)?([\\p{L}_][\\p{L}\\p{N}_]*)\\s*\\(([^)]*)\\)', 'giu'))) {
      const ps = m[3].split(',').map(p => p.trim()).filter(Boolean);
      out.push({ label: m[2], kind: f(ps.map(p => p.split(/\s+/)[0]).join(', ')), fn: true });
      for (const p of ps) { const pm = p.match(/^(\S+)\s+(\S+)$/u); if (pm) out.push({ label: pm[2].replace(/\[.*$/, ''), kind: v(pm[1]) }); }
    }
    for (const m of code.matchAll(new RegExp('^\\s*' + T + '\\s+([^;(\\n]+)', 'gimu')))
      for (const d of splitTop(m[2])) { const dm = d.trim().match(/^([\p{L}_][\p{L}\p{N}_]*)\s*(\[[^\]]*\])?/u); if (dm) out.push({ label: dm[1], kind: v(m[1] + (dm[2] ? '[]' : '')) }); }
    for (const m of code.matchAll(/(?<![\p{L}\p{N}_])(?:klasa|struktura|nabrajanje)\s+(?!klasa\s)([\p{L}_][\p{L}\p{N}_]*)/giu)) out.push({ label: m[1], kind: cl });
    enumK(code, out);
    for (const m of code.matchAll(/\bza\s+(?:svaki\s+)?([\p{L}_][\p{L}\p{N}_]*)/giu)) out.push({ label: m[1], kind: v('cijeli') });
    return out;
  }
  const declsOf = (lang, src) => lang === 'py' ? pyDecls(src) : lang === 'js' ? jsDecls(src) : lang === 'ps' ? psDecls(src) : cDecls(src);

  /* ---------- boja prijedloga: kao u kodu ---------- */
  const styleCache = new Map();
  function styleOf(text, mode) {
    const key = mode + '\u0000' + text;
    if (styleCache.has(key)) return styleCache.get(key);
    let st = null;
    try { CodeMirror.runMode(text, mode, (t, s) => { if (st === null && t.trim()) st = s || ''; }); } catch (e) { st = ''; }
    st = (st || '').split(' ').filter(Boolean).map(x => 'cm-' + x).join(' ');
    styleCache.set(key, st);
    return st;
  }

  /* ---------- izbornik ---------- */
  let box = null, state = null;
  function ensureBox() {
    if (box) return box;
    box = document.createElement('div');
    box.id = 'zac'; box.className = 'cm-s-zb'; box.hidden = true;
    box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Prijedlozi koda');
    box.innerHTML = '<div class="zl"></div><div class="zf"><kbd>Tab</kbd> <kbd>Enter</kbd> odabir · <kbd>↑</kbd> <kbd>↓</kbd> · <kbd>Esc</kbd></div>';
    box.addEventListener('mousedown', e => e.preventDefault());
    // dodir ili klik na prijedlog prihvaća ga (na mobitelu nema tipke Tab)
    box.addEventListener('click', e => {
      const it = e.target.closest('.zi'); if (!it || !state) return;
      const i = [...box.querySelectorAll('.zi')].indexOf(it); if (i < 0) return;
      const cm = state.cm; state.sel = i; accept(cm); cm.focus();
    });
    if (matchMedia('(pointer: coarse)').matches) box.querySelector('.zf').textContent = 'dodirni prijedlog za odabir';
    document.body.appendChild(box);
    addEventListener('scroll', () => { if (state) place(); }, true);
    // mobitel: tipkovnica mijenja visinu prozora, izbornik ostaje uz kursor
    addEventListener('resize', () => { if (state) place(); });
    if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (state) place(); });
    return box;
  }
  // podudaranje naziva l s upisanim q: [skupina 0–3, broj slova, mjesta slova] ili null
  // 2: najduži niz zaredom (više od pola upisanog), 3: što više upisanih slova bilo gdje (barem dvije trećine)
  function match(l, q) {
    const n = q.length, k = l.indexOf(q), R = (a, m) => Array.from({ length: m }, (_, i) => a + i); if (!k) return [0, n, R(0, n)]; if (k > 0) return [1, n, R(k, n)];
    if (n < 2) return null;
    let b = 0, at = 0; for (let i = 0; i < n; i++) for (let m = b + 1; i + m <= n; m++) { const p = l.indexOf(q.slice(i, i + m)); if (p < 0) break; b = m; at = p; }
    if (b > n / 2 && b > 1) return [2, b, R(at, b)];
    const U = []; for (const c of q) { let p = l.indexOf(c); while (p >= 0 && U.includes(p)) p = l.indexOf(c, p + 1); if (p >= 0) U.push(p); }
    return U.length >= Math.max(2, Math.ceil(n * 2 / 3)) ? [3, U.length, U] : null;
  }
  // upisana je cijela riječ (npr. ime varijable), a označen je predložak drugog naziva koji nije biran strelicama: Enter je novi redak
  function whole() {
    const it = state.items[state.sel]; if (!state.nav && state.weak[state.sel]) return true; // samo nalikuje upisanom
    if (state.nav || !it || !/^predložak/.test(it.kind) || it.label === state.prefix) return false;
    return state.items.some(x => !x.snip && x.text === state.prefix && !after(x, state.lang).trim());
  }
  function hide() { if (box) box.hidden = true; state = null; }
  // položaj izbornika uz redak (a = vrh, b = dno retka, g = razmak): ispod ako stane, inače na stranu s više mjesta,
  // a popis se skrati na raspoloživu visinu i pomiče; zaglavlje, tipkovnica i traka sa znakovima se ne prekrivaju
  function popTop(box, list, a, b, g, el) {
    list.style.maxHeight = '';
    const V = window.visualViewport, kb = document.getElementById('kbar'), bd = el.closest('#board'), y0 = Math.max(0, V ? V.offsetTop : 0, bd && !bd.querySelector('.full') ? bd.getBoundingClientRect().top : 0), y1 = kb && !kb.hidden ? kb.getBoundingClientRect().top : Math.min(innerHeight, V ? V.offsetTop + V.height : innerHeight);
    const dn = y1 - b - g - 4, up = a - y0 - g - 4, below = box.offsetHeight <= dn || dn >= up, room = below ? dn : up;
    if (box.offsetHeight > room) list.style.maxHeight = Math.max(44, room - (box.offsetHeight - list.offsetHeight)) + 'px';
    return below ? b + g : a - box.offsetHeight - g;
  }
  function place() {
    if (!state) return;
    const c = state.cm.cursorCoords(state.from, 'window');
    const r = state.cm.getWrapperElement().getBoundingClientRect();
    if (c.bottom < r.top || c.top > r.bottom) { box.hidden = true; return; }
    box.hidden = false;
    box.style.left = Math.max(4, Math.min(c.left - 8, innerWidth - box.offsetWidth - 8)) + 'px';
    box.style.top = popTop(box, box.querySelector('.zl'), c.top, c.bottom, 4, state.cm.getWrapperElement()) + 'px';
  }
  function render() {
    const { items, sel, prefix, mode } = state;
    const np = norm(prefix);
    box.querySelector('.zl').innerHTML = items.map((it, i) => {
      const lab = it.label;
      const mt = np && match(norm(lab), np), on = new Set(mt ? mt[2] : []), hl = [...lab].length === lab.length ? lab.replace(/[\s\S]/g, (c, k) => (on.has(k) ? '\u0001' + c + '\u0002' : c)).replace(/\u0002\u0001/g, '').split(/([\u0001\u0002])/).map(x => (x === '\u0001' ? '<b>' : x === '\u0002' ? '</b>' : esc(x))).join('') : esc(lab);
      const st = it.cls || styleOf(it.snip ? it.text.split('\n')[0].replace(/\?/g, 'x') : lab, mode);
      return '<div class="zi' + (i === sel ? ' on' : '') + (it.ctor ? ' zc' : '') + '" role="option"' + (i === sel ? ' aria-selected="true"' : '') + '><span class="zn ' + st + '">' + hl + '</span><span class="zk">' + esc(TR(kindT(it.kind, state.lang))) + '</span></div>';
    }).join('');
    const on = box.querySelector('.zi.on');
    place();
    if (on) on.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- pseudokod na engleskom ----------
     pravila rade nad hrvatskim zapisom (hv), a prijedlozi se prevode (enIt) */
  const EN = lang => lang === 'ps' && !!window.ZDvoj && ZDvoj.on, hv = (cm, lang, full) => (EN(lang) && !cm.real ? ZDvoj.view(cm, full) : cm);
  const ELAB = { 'dok je': 'while', 'činiti-dok je': 'do-while', 'za': 'for', 'za i': 'for i', 'za svaki': 'for each', 'ako': 'if', 'ako-inače': 'if-else', 'ako-inače ako-inače': 'if-else if-else', 'inače': 'else', 'predložak klasa': 'template class', 'klasa nasljeđuje': 'class inherits', 'apstraktna metoda': 'abstract method', 'čitanje datoteke': 'read file', 'pisanje u datoteku': 'write file', 'ulaz cijelog retka': 'input line', 'pokušaj-uhvati': 'try-catch', 'funkcija bez povratne vrijednosti': 'function without return', 'main (početak … kraj)': 'main (begin … end)', 'početak … kraj': 'begin … end', 'dinamički kao': 'dynamic_as', 'I': 'AND', 'do': 'to', 'u': 'in', 'korakom': 'step', 'silazno': 'descending', 'redom': 'ordered' };
  const eword = w => { const D = ZDvoj.D.hr; return ELAB[w] || ZDvoj.modE(w) || ['HARD', 'STMT', 'TYPE', 'ERR', 'FN', 'HDR', 'FM'].map(k => D[k].get(w)).find(Boolean) || ZDvoj.type(w); };
  function enIt(it, own) {
    const r = { ...it, hl: it.label }, D = ZDvoj.D.hr;
    if (it.ctor) { r.label = ZDvoj.frag(it.label); r.text = r.label; r.ctor = it.ctor.map(x => (/^["']/.test(x) ? x : ZDvoj.frag(x))); return r; }
    if (it.mem) { const t = x => String(x).replace(/^[\p{L}_][\p{L}\p{N}_]*/u, w => (own.has(w) ? ZDvoj.nm(w) : D.MEM.get(w) || ZDvoj.nm(w))); r.label = t(it.label); r.text = t(it.text); return r; }
    if (it.snip) { r.text = ZDvoj.frag(it.text); r.label = ELAB[it.label] || (/^\p{L}+ \p{L}/u.test(it.label) || /^konstruktor/.test(it.label) ? ZDvoj.frag(it.label) : eword(it.label)); return r; }
    if (it.kw || it.opw) { r.label = r.text = eword(it.label); return r; }
    if (it.bi) { r.label = r.text = eword(it.label); return r; }
    r.label = r.text = ZDvoj.nm(it.label); return r;
  }
  // tipovi u opisu prijedloga: varijabla: cijeli → integer
  const kindT = (k, lang) => (EN(lang) ? String(k || '').replace(/^((?:varijabla|funkcija|parametar|konstanta|atribut|metoda)[^:]*: )([\s\S]*)$/, (m, a, b) => a + ZDvoj.type(b)) : k);

  // riječ ispred kursora i njezino značenje (obično, #direktiva, biblioteka, komentar)
  function context(cm, lang) {
    const cur = cm.getCursor(), line = cm.getLine(cur.line), before = line.slice(0, cur.ch);
    if (/[\p{L}\p{N}_]/u.test(line[cur.ch] || '')) return null; // usred riječi
    let m;
    if ((lang === 'c' || lang === 'cpp') && (m = before.match(/^\s*#\s*include\s*[<"]([\w.\/+]*)$/))) return { kind: 'lib', word: m[1], ch: cur.ch - m[1].length };
    if (lang === 'java' && (m = before.match(/^\s*import\s+([\w.*]*)$/))) return { kind: 'lib', word: m[1], ch: cur.ch - m[1].length };
    if (lang === 'cs' && (m = before.match(/^\s*using\s+([\w.]*)$/))) return { kind: 'lib', word: m[1], ch: cur.ch - m[1].length };
    if (lang === 'py' && (m = before.match(/^\s*(?:import|from)\s+([\w.]*)$/))) return { kind: 'lib', word: m[1], ch: cur.ch - m[1].length };
    if ((lang === 'c' || lang === 'cpp') && (m = before.match(/^\s*(#\s*\w*)$/))) return { kind: 'pre', word: m[1], ch: cur.ch - m[1].length };
    const cs = lang === 'py' ? /(?:^|[;{}:]\s*|\s)(#)$/ : /(?:^\s*|[;{})]\s*)(\/[\/*]?)$/;
    if ((m = before.match(cs)) && (lang === 'py' ? /^\s*#$/.test(before) || /\s#$/.test(before) : true)) return { kind: 'cmt', word: m[1], ch: cur.ch - m[1].length };
    const tok = cm.getTokenAt(cur);
    if (tok && /string|comment|meta/.test(tok.type || '')) return null;
    // iza točke ili -> : članovi strukture, vectora, stringa …
    if (window.ZMembers && /(\.|->|::)[\p{L}\p{N}_$]*$/u.test(before)) {
      let M = null; try { M = ZMembers.at(lang, cm.getValue(), cm.indexFromPos(cur)); } catch (e) { M = null; }
      if (M) return { kind: 'mem', word: M.word, ch: M.ch, items: M.items };
    }
    if (lang === 'cpp' && (m = before.match(/^(.*\bios(?:_base)?\s*::\s*)(\w*)$/)) && hasFs(cm.getValue())) return { kind: 'mem', word: m[2], ch: cur.ch - m[2].length, items: iosItems(cm, m[1]) };
    const dots = lang === 'java' || lang === 'cs' || lang === 'js' || lang === 'py';
    m = before.match(dots ? /[\p{L}_$][\p{L}\p{N}_$.]*$/u : /[\p{L}_][\p{L}\p{N}_]*$/u);
    if (!m) { const ex0 = before.match(/[\p{L}_]+(?:[ -][\p{L}_]*)+$/u); return ex0 ? { kind: 'word', word: '', ch: cur.ch, ext: ex0[0] } : null; }
    const word = m[0], ch = cur.ch - word.length;
    const ex = before.match(/[\p{L}_]+(?:[ -][\p{L}_]*)+$/u);
    if (ch > 0 && /[\p{N}.]/u.test(before[ch - 1]) && !dots) return null;
    if (ch > 0 && before[ch - 1] === '.') return null; // član objekta (a.b): bez prijedloga
    return { kind: 'word', word, ch, ext: ex ? ex[0] : null };
  }

  // je li mjesto (tekst prije kursora) unutar tijela funkcije
  function insideFn(lang, before, line) {
    if (lang === 'py') {
      const ls = before.split('\n'); ls.pop();
      let ind = (line.match(/^\s*/) || [''])[0].length;
      if (!ind) return false;
      for (let i = ls.length - 1; i >= 0; i--) {
        const l = ls[i]; if (!l.trim() || /^\s*#/.test(l)) continue;
        const li = l.match(/^\s*/)[0].length;
        if (li < ind) { if (/^\s*(async\s+)?def\b/.test(l)) return true; if (/^\s*class\b/.test(l)) return false; ind = li; if (!ind) return false; }
      }
      return false;
    }
    // bez nizova i komentara
    const m = before.replace(/\/\*[\s\S]*?(\*\/|$)/g, ' ').replace(/\/\/[^\n]*/g, ' ').replace(/"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`(?:[^`\\]|\\.)*`?/g, '""');
    if (lang === 'ps') {
      const pk = [...m.matchAll(/^\s*(početak|pocetak|kraj)\b/gimu)].pop();
      if (pk && /^p/i.test(pk[1].trim())) return true;
    }
    // otvorene vitičaste zagrade: što otvara svaka (klasa, struktura, funkcija …)
    const st = [];
    for (let i = 0; i < m.length; i++) {
      if (m[i] === '{') { const h = m.slice(Math.max(0, i - 300), i).split(/[;{}]/).pop(); st.push(/\b(class|struct|struktura|klasa|namespace|interface|enum|record)\b/.test(h) && !/\(/.test(h.replace(/<[^<>]*>/g, '')) ? 'c' : /=\s*$|\[\s*\]\s*$|,\s*$/.test(h) ? 'v' : 'f'); }
      else if (m[i] === '}') st.pop();
    }
    return st.includes('f');
  }

  // klasa u čijem je tijelu (ne u metodi) početak zadanog retka: naziv, uvlaka klase i njezinih modifikatora pristupa
  function classAt(cm, ln, lang) {
    const blank = w => w.replace(/[^\n]/g, ' ');
    const m = cm.getRange({ line: 0, ch: 0 }, { line: ln, ch: 0 }).replace(/\/\*[\s\S]*?(\*\/|$)|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?/g, blank), st = [];
    for (let i = 0; i < m.length; i++) { if (m[i] === '{') st.push(i); else if (m[i] === '}') st.pop(); }
    if (!st.length) return null;
    const o = st[st.length - 1], a = Math.max(m.lastIndexOf(';', o), m.lastIndexOf('{', o - 1), m.lastIndexOf('}', o)) + 1, h = m.slice(a, o);
    const q = (lang === 'ps' ? /(?<![\p{L}\p{N}_])klasa\s+([\p{L}_][\p{L}\p{N}_]*)/iu : /\b(?:class|struct)\s+([\p{L}_][\p{L}\p{N}_]*)/u).exec(h.replace(/<[^<>]*>/g, w => ' '.repeat(w.length)));
    if (!q || /\(/.test(h)) return null;
    const ind = m.slice(m.lastIndexOf('\n', a + q.index) + 1).match(/^[ \t]*/)[0], body = m.slice(o + 1), sp = [...body.matchAll(/^([ \t]*)(?:public|private|protected)\s*:/gm)].pop();
    return { name: q[1], ind, spec: sp ? sp[1] : null, body, struct: /\bstruct\b/.test(h) };
  }
  // prijedlozi konstruktora u tijelu klase: prazan i s parametrima za sve atribute
  function ctorItems(cm, ln, lang) {
    const k = lang === 'c' || lang === 'py' ? null : classAt(cm, ln, lang), out = [];
    if (lang === 'py') {
      const L = cm.getLine(ln).match(/^\s*/)[0].length; if (!L) return out;
      for (let i = ln - 1; i >= 0; i--) { const l = cm.getLine(i); if (!l.trim() || l.match(/^\s*/)[0].length >= L) continue; if (/^\s*class\b/.test(l)) out.push({ label: 'konstruktor', text: 'def __init__(self, ?):\n    self.? = ?' }, { label: '__init__', text: 'def __init__(self, ?):\n    self.? = ?' }); break; }
      return out.map(x => ({ ...x, kind: 'predložak: konstruktor', snip: true }));
    }
    if (!k) return out;
    const n = k.name, add = (P, il, body, tag) => {
      const t = lang === 'ps' ? 'javni konstruktor(' + P + ')\n{\n    ' + body + '\n}' : lang === 'js' ? 'constructor(' + P + ') {\n    ' + body + '\n}' : lang === 'java' ? 'public ' + n + '(' + P + ') {\n    ' + body + '\n}' : (lang === 'cs' ? 'public ' : '') + n + '(' + P + ')' + il + '\n{\n    ' + body + '\n}';
      const N = lang === 'js' ? 'constructor' : lang === 'ps' ? null : n; if (N) out.push({ label: N + (tag ? '(' + P + ')' : '()'), text: t }); out.push({ label: 'konstruktor' + (tag ? '(' + P + ')' : ''), text: t });
    };
    add('?', '', '?', false);
    if (/^(?:cpp|cs|java)$/.test(lang)) {
      // atributi: naredbe na razini tijela klase (bez metoda i statičkih)
      let d = 0, t = ''; const F = [], S0 = cm.getValue(), at = cm.indexFromPos({ line: ln, ch: 0 }), full = k.body + S0.slice(at);
      for (const c of full) { if (c === '{') { d++; t += '{'; } else if (c === '}') { if (!d) break; d--; if (!d) t = ''; } else if (!d) { if (c !== ';') { t += c; continue; } const s = t.replace(/\/\/[^\n]*/g, '').replace(/\b(?:public|private|protected)\s*:/g, '').replace(/^\s*(?:(?:public|private|protected|internal|final|readonly)\s+)+/, '').trim(); t = '';
        const q = /^((?:(?:unsigned|long|short)\s+)*[\p{L}_][\p{L}\p{N}_]*(?:\s*<[^;(){}]*>)?(?:\s*\[\s*\])*)\s+([\p{L}_][\p{L}\p{N}_]*(?:\s*=[^,;]*)?(?:\s*,\s*[\p{L}_][\p{L}\p{N}_]*(?:\s*=[^,;]*)?)*)$/u.exec(s);
        if (q && !/^(?:static|const|friend|using|typedef|return|virtual|enum)\b/.test(s)) for (const x of q[2].split(',')) F.push([q[1].replace(/\s+/g, ' '), x.replace(/=.*/s, '').trim()]); } }
      if (F.length) { const P = F.map(f => f.join(' ')).join(', '); if (lang === 'cpp') add(P, ' : ' + F.map(f => f[1] + '(' + f[1] + ')').join(', '), '?', true); else add(P, '', F.map(f => 'this.' + f[1] + ' = ' + f[1] + ';').join('\n    '), true); }
    }
    return out.map(x => ({ ...x, kind: 'predložak: konstruktor', snip: true }));
  }

  /* ---------- konstruktori iza otvorene zagrade: Tocka t(, new Tocka(, : Tocka( … ---------- */
  // isti razmaci, bez sadržaja nizova i komentara
  const maskSrc = (s, py) => s.replace(py ? /#[^\n]*|("""|''')[\s\S]*?(?:\1|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?/g : /\/\*[\s\S]*?(?:\*\/|$)|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`(?:[^`\\]|\\.)*`?/g, w => /^["'`]/.test(w) && !/^("""|''')/.test(w) ? w[0] + '_'.repeat(Math.max(0, w.length - 2)) + (w.length > 1 ? w[w.length - 1] : '') : w.replace(/[^\n]/g, ' '));
  const NM = '[\\p{L}_$][\\p{L}\\p{N}_$]*';
  // { name, tp: parametri predloška, base, abs, st: struktura, body, a, b } za svaku klasu u kodu
  function classList(m, lang) {
    const out = [];
    if (lang === 'py') {
      const L = m.split('\n'); let off = 0; const O = L.map(l => { const o = off; off += l.length + 1; return o; });
      L.forEach((l, i) => { const q = /^([ \t]*)class\s+(\w+)\s*(?:\(\s*(\w+)?[^)]*\))?\s*:/.exec(l); if (!q) return; let j = i + 1; while (j < L.length && (!L[j].trim() || L[j].match(/^[ \t]*/)[0].length > q[1].length)) j++; out.push({ name: q[2], tp: [], base: q[3], body: L.slice(i + 1, j).join('\n'), a: O[i] + l.length, b: j < L.length ? O[j] : m.length }); });
      return out;
    }
    const kw = lang === 'ps' ? 'klasa|struktura' : lang === 'js' ? 'class' : 'class|struct';
    for (const q of m.matchAll(new RegExp('(?<![\\p{L}\\p{N}_$])(' + kw + ')\\s+(' + NM + ')([^;{}()]*)\\{', 'giu'))) {
      const pre = m.slice(Math.max(0, q.index - 120), q.index); if (/\b(?:enum|nabrajanje)\s+$/i.test(pre)) continue;
      const t = lang === 'java' || lang === 'cs' ? /^\s*<([^<>]*)>/.exec(q[3]) : /(?:template|predložak)\s*<([^<>]*)>\s*$/iu.exec(pre);
      const bs = (lang === 'java' || lang === 'js' ? /\bextends\s+([\p{L}_$][\p{L}\p{N}_$]*)/u : lang === 'ps' ? /nasljeđuje\s+(?:(?:javno|privatno|zaštićeno)\s+)?([\p{L}_][\p{L}\p{N}_]*)/iu : /:\s*(?:(?:public|private|protected|virtual)\s+)*([\p{L}_][\p{L}\p{N}_]*)/u).exec(q[3]);
      const a = q.index + q[0].length; let d = 1, i = a; for (; i < m.length && d; i++) if (m[i] === '{') d++; else if (m[i] === '}') d--;
      out.push({ name: q[2], tp: t ? t[1].split(',').map(x => x.replace(/=.*/, '').trim().split(/\s+/).pop()) : [], base: bs && bs[1], abs: /(?:abstract|apstraktna)\s+(?:\p{L}+\s+)*$/iu.test(pre), st: /^str/i.test(q[1]), body: m.slice(a, d ? i : i - 1), a, b: d ? i : i - 1 });
    }
    return out;
  }
  // popisi parametara konstruktora klase; lvl: 0 izvan klase (samo javni), 1 iz izvedene (i zaštićeni), 2 iz iste klase (svi)
  function ctorsOf(k, L, lang, src, lvl, seen) {
    const out = []; let any = false;
    const params = p => { let d = 0, i = p; for (; i < src.length; i++) if ('([{'.includes(src[i])) d++; else if (')]}'.includes(src[i]) && !--d) break; return src.slice(p + 1, i).replace(/\s+/g, ' ').trim(); };
    if (lang === 'py') { const q = /\bdef\s+__init__\s*(?=\()/.exec(k.body); if (q) { any = true; const p = splitTop(params(k.a + 1 + q.index + q[0].length)).map(x => x.trim()).filter(Boolean); out.push(p.slice(1)); } }
    else {
      // samo razina tijela klase
      let f = '', d = 0; for (const c of k.body) { if (c === '}') d--; f += d > 0 && c !== '\n' ? ' ' : c; if (c === '{') d++; }
      const N = lang === 'js' ? 'constructor' : lang === 'ps' ? 'konstruktor' : k.name; let lab = k.st ? 'public' : 'private';
      for (const q of f.matchAll(new RegExp((lang === 'cpp' ? '\\b(public|private|protected)\\s*:(?!:)|' : '()') + '(?:^|(?<=[;{}:\\n]))([^;{}:()=]*?)(?<![~\\p{L}\\p{N}_$.])' + N + '\\s*(?=\\()', 'giu'))) {
        if (q[1]) { lab = q[1]; continue; }
        if (/\b(?:new|return|vrati)\b/.test(q[2]) || lang !== 'ps' && !q[0].trimEnd().endsWith(N)) continue;
        const at = q.index + q[0].length; let e = at, x = 0; for (; e < f.length; e++) if (f[e] === '(') x++; else if (f[e] === ')' && !--x) break;
        if (/^\)\s*=\s*delete/.test(f.slice(e, e + 40))) { any = true; continue; }
        any = true; const ac = lang === 'cpp' ? lab : /private|privatni/i.test(q[2]) || lang === 'cs' && !/public|internal|protected/.test(q[2]) ? 'private' : /protected|zaštićeni/i.test(q[2]) ? 'protected' : 'public';
        if (ac === 'private' && lvl < 2 || ac === 'protected' && lvl < 1) continue;
        out.push(splitTop(params(k.a + at)).map(s => s.trim()).filter(s => s && s !== 'void'));
      }
    }
    if (!any) { const b = (lang === 'js' || lang === 'py') && k.base && !seen.includes(k.base) && L.find(x => x.name === k.base); return b ? ctorsOf(b, L, lang, src, lvl, seen.concat(k.base)) : [[]]; }
    // zadane vrijednosti: i kraći pozivi
    const all = []; for (const p of out) { all.push(p); for (let i = p.length; i > 0 && /=/.test(p[i - 1]); i--) all.push(p.slice(0, i - 1)); }
    return all;
  }
  // konstruktori ugrađenih tipova: popisi parametara (T, K, V su tipovi iz <…>); || odvaja konstruktore
  const BCT = {
    cpp: {
      string: 'const char *tekst||int n, char znak||const string &s||const string &s, int početak, int n||iterator početak, iterator kraj',
      deque: 'int n||int n, T x||const deque<T> &d||iterator početak, iterator kraj', priority_queue: 'iterator početak, iterator kraj||const priority_queue<T> &p', queue: 'const queue<T> &q', stack: 'const stack<T> &s', multiset: 'iterator početak, iterator kraj||const multiset<T> &s', multimap: 'const multimap<K, V> &m',
      vector: 'int n||int n, T x||const vector<T> &v||iterator početak, iterator kraj', list: 'int n||int n, T x||const list<T> &l||iterator početak, iterator kraj', forward_list: 'int n||int n, T x||const forward_list<T> &l||iterator početak, iterator kraj',
      pair: 'T first, U second', tuple: '*',
      ifstream: 'const char *naziv||const char *naziv, ios::binary', ofstream: 'const char *naziv||const char *naziv, ios::app||const char *naziv, ios::binary', fstream: 'const char *naziv, ios::in | ios::out||const char *naziv, ios::in | ios::out | ios::binary'
    },
    java: {
      Scanner: 'System.in||new File("naziv")||String tekst', ArrayList: '||int kapacitet||Collection<T> c', LinkedList: '||Collection<T> c', HashMap: '||Map<K, V> m', TreeMap: '||Map<K, V> m||Comparator<K> usporedba', HashSet: '||Collection<T> c', TreeSet: '||Collection<T> c||Comparator<T> usporedba', Random: '||long seed', String: 'String s||char[] znakovi', StringBuilder: '||String s',
      File: 'String naziv', FileReader: 'String naziv', FileWriter: 'String naziv||String naziv, true', PrintWriter: 'String naziv||new FileWriter("naziv", true)', BufferedReader: 'new FileReader("naziv")||new InputStreamReader(System.in)', BufferedWriter: 'new FileWriter("naziv")', FileInputStream: 'String naziv', FileOutputStream: 'String naziv',
      Exception: '||String poruka', RuntimeException: '||String poruka', IllegalArgumentException: '||String poruka', ArithmeticException: '||String poruka', IOException: '||String poruka'
    },
    cs: {
      List: '||int kapacitet||IEnumerable<T> c', Dictionary: '||IDictionary<K, V> m', SortedDictionary: '||IDictionary<K, V> m||IComparer<K> usporedba', HashSet: '||IEnumerable<T> c', SortedSet: '||IEnumerable<T> c||IComparer<T> usporedba', Random: '||int seed', string: 'char znak, int n||char[] znakovi', String: 'char znak, int n||char[] znakovi', StringBuilder: '||string s', StreamReader: 'string naziv', StreamWriter: 'string naziv||string naziv, true', Tuple: '*',
      Exception: '||string poruka', ArgumentException: '||string poruka', InvalidOperationException: '||string poruka'
    },
    js: { Array: '||n||x, y, z', Map: '||[[ključ, vrijednost]]', Set: '||[x, y]', Date: '||godina, mjesec, dan', Error: 'poruka' },
    ps: { vektor: 'cijeli n||cijeli n, T x||vektor<T> v' }
  };
  // [popis popisa parametara] za ugrađeni tip ili null; ta: tekst iz <…>
  function builtinCtors(lang, n, ta) {
    const B = BCT[lang], s = B && Object.prototype.hasOwnProperty.call(B, n) ? B[n] : null; if (s === null) return null;
    const A = ta && ta.trim() ? splitTop(ta).map(x => x.trim()) : [];
    if (s === '*') return A.length ? [A.map((t, i) => t + ' x' + (i + 1))] : null;
    const sub = x => A.length ? x.replace(/(?<![\p{L}\p{N}_])[TU](?![\p{L}\p{N}_])/gu, w => A[w === 'T' ? 0 : 1] || w) : x;
    return s.split('||').map(p => splitTop(sub(p)).map(x => x.trim()).filter(Boolean));
  }
  // kursor je tik iza ( ili { koja otvara poziv konstruktora: prijedlozi, inače null
  function ctorCall(cm, lang) {
    if (lang === 'c') return null;
    const cur = cm.getCursor(), line = cm.getLine(cur.line), op = line[cur.ch - 1], rest = line.slice(cur.ch);
    if (!(op === '(' || op === '{' && lang === 'cpp') || !/^\s*(?:[)}\];,]|$)/.test(rest)) return null;
    const ty = cm.getTokenAt(cur).type || ''; if (/string|comment/.test(ty)) return null;
    const src = cm.getValue(), idx = cm.indexFromPos(cur), m = maskSrc(src, lang === 'py'), L = classList(m, lang);
    const up = m.slice(0, idx - 1), B = up.slice(-400), own = L.filter(k => k.a <= idx && idx <= k.b).pop(), by = n => L.find(k => k.name === n) || (BCT[lang] && Object.prototype.hasOwnProperty.call(BCT[lang], n) ? { name: n, tp: [], bi: true } : null), cl0 = lang === 'cpp' || lang === 'ps';
    const NW = lang === 'ps' ? '(?:nov\\p{L}*|dinamički)' : 'new', TA = '(?:\\s*<([^;(){}]*)>)?', NS = lang === 'cpp' ? '(?:std\\s*::\\s*)?' : '', R = s => new RegExp(s, 'iu').exec(B);
    let k = null, ta = null, q, lvl = 0, decl = false, supr = false;
    const inF = lang === 'py' || insideFn(lang, up, line);
    if (lang !== 'py' && (q = R('(?<![\\p{L}\\p{N}_$])' + NW + '\\s+(' + NM + ')' + TA + '\\s*$'))) { k = by(q[1]); ta = q[2]; }
    else if (lang === 'cs' && (q = /([\p{L}_][\p{L}\p{N}_]*)(?:\s*<([^;(){}]*)>)?\s+[\p{L}_][\p{L}\p{N}_]*\s*=\s*new\s*$/u.exec(B))) { k = by(q[1]); ta = q[2]; }
    else if (own && own.base && (lang === 'java' || lang === 'js' ? /(?<![\w$.])super\s*$/ : lang === 'cs' ? /\)\s*:\s*base\s*$/ : lang === 'py' ? /\bsuper\s*\(\s*\)\s*\.\s*__init__\s*$/ : /$^/).test(B)) { k = by(own.base); lvl = 1; supr = true; }
    else if (own && (lang === 'java' ? /(?<![\w$.])this\s*$/ : lang === 'cs' ? /\)\s*:\s*this\s*$/ : /$^/).test(B)) { k = own; lvl = 2; supr = true; }
    else if (cl0 || lang === 'py') {
      // lista inicijalizacije: ) : Baza(…), clan(
      const st = up.slice(Math.max(up.lastIndexOf(';'), up.lastIndexOf('}') , 0)), il = cl0 && !inF && /\)\s*:(?!:)[^;]*$/.test(st) && (q = R('[:,]\\s*(' + NM + ')' + TA + '\\s*$'));
      if (il) {
        const o = own || by((new RegExp('(' + NM + ')(?:\\s*<[^<>]*>)?\\s*::\\s*' + NM + '\\s*\\([^;{}]*$', 'u').exec(st) || [])[1]); if (!o) return null;
        k = by(q[1]); ta = q[2]; lvl = k === o ? 2 : 1; supr = true;
        if (!k) { for (const c of L) if (new RegExp('(?<![\\p{L}\\p{N}_])' + c.name + '(?:\\s*<([^;(){}]*)>)?\\s+(?:[^;(){}]*,\\s*)?' + q[1] + '\\s*[;,]', 'u').test(o.body)) { k = c; lvl = 0; } }
      } else if (inF && (q = R('(?<![\\p{L}\\p{N}_$.>:~])(' + NM + ')' + TA + '\\s*$')) && by(q[1]) && !(by(q[1]).bi && (lang === 'py' || !q[2] && !/^string$/.test(q[1])))) { k = by(q[1]); ta = q[2]; if (own === k) lvl = 2; }
      else if (inF && cl0) {
        const s0 = B.slice(Math.max(B.lastIndexOf(';'), B.lastIndexOf('{'), B.lastIndexOf('}')) + 1);
        q = new RegExp('^\\s*(?:(?:const|static|konstanta|statički|statička)\\s+)*' + NS + '(' + NM + ')' + TA + '\\s+(?:([^;]*),\\s*)?' + NM + '\\s*$', 'u').exec(s0);
        if (q && depth0(q[3] || '')) { k = by(q[1]); ta = q[2]; decl = true; if (own === k) lvl = 2; }
      }
    }
    if (!k || k.abs && !supr || k.bi && op === '{' && !/^(?:pair|tuple|[io]?fstream)$/.test(k.name)) return null; // vector<int> v{1, 2} su elementi
    const A = ta ? splitTop(ta).map(x => x.trim()) : [], sub = s => k.tp.reduce((r, t, i) => A[i] ? r.replace(new RegExp('(?<![\\p{L}\\p{N}_])' + t + '(?![\\p{L}\\p{N}_])', 'gu'), () => A[i]) : r, s);
    if (k.bi && lang === 'java' && !(ta || '').trim()) { const g = /<([^;(){}=]*)>\s*[\p{L}_][\p{L}\p{N}_]*\s*=\s*new\s+[^;=]*$/u.exec(B); if (g) ta = g[1]; }
    const seen = new Set(), out = [], CT = k.bi ? builtinCtors(lang, k.name, ta) : ctorsOf(k, L, lang, src, lvl, [k.name]); if (!CT) return null;
    for (const p of CT) {
      const P = p.map(sub), lb = k.name + '(' + P.join(', ') + ')'; if (seen.has(lb)) continue; seen.add(lb);
      // u pozivu mjesto drži tip (Python i JavaScript: ime parametra)
      const args = P.map(x => { x = x.replace(/=.*$/s, '').trim(); if (k.bi && !/^(?:const\s+)?[\p{L}_][^("|]*\s[*&]?[\p{L}_][\p{L}\p{N}_]*$/u.test(x) || k.bi && lang === 'js') return x; if (lang === 'py' || lang === 'js') return x.replace(/:.*$/s, '').trim(); if (k.bi && /^iterator /.test(x)) return x.slice(9); if (k.bi && /\*tekst|\*naziv|^[Ss]tring (?:naziv|tekst|poruka)$/.test(x)) return '"' + /[\p{L}]+$/u.exec(x)[0] + '"'; return x.replace(/^(?:const|final|konstantni|konstanta)\s+/, '').replace(new RegExp('\\s*([*&]?)\\s*' + NM + '\\s*((?:\\[[^\\]]*\\])*)$', 'u'), (w, a, b, i) => i ? a + (b ? '[]' : '') : w).trim() || x; });
      out.push({ label: lb, kind: '', text: lb, snip: true, cls: 'cm-type', ctor: args, bare: decl && op === '(' && !P.length, grp: 0 });
    }
    return out.length ? out : null;
  }
  function showCtors(cm, lang) {
    if (cm.somethingSelected() || cm.listSelections().length > 1) return false;
    let L = null; try { L = ctorCall(hv(cm, lang), lang); if (L && EN(lang)) L = L.map(x => enIt(x)); } catch (e) { L = null; } if (!L) return false;
    ensureBox(); const c = cm.getCursor(); state = { nav: false, cm, lang, items: L, sel: 0, prefix: '', from: { line: c.line, ch: c.ch }, kind: 'mem', mode: cm.getOption('mode') }; render(); return true;
  }

  // ios::app, ios::binary … (uz #include <fstream>); before = redak do riječi iza ios::
  const IOSM = [['in', 'čitanje'], ['out', 'pisanje'], ['app', 'dopisivanje na kraj'], ['trunc', 'odbaci sadržaj'], ['binary', 'binarna datoteka'], ['ate', 'otvori i stani na kraj']], IOSP = [['beg', 'od početka datoteke'], ['cur', 'od trenutačnog položaja'], ['end', 'od kraja datoteke']];
  const hasFs = src => /^[ \t]*#[ \t]*include[ \t]*[<"](?:fstream|bits\/stdc\+\+\.h)[>"]/m.test(src);
  function iosItems(cm, before) {
    const it = (L, k) => L.map(([n, d], i) => ({ label: n, kind: d, text: n, cls: 'cm-builtin', grp: k + i }));
    const st = before.slice(before.lastIndexOf(';') + 1);
    if (/\bseek[gp]\s*\([^)]*$/.test(st)) return it(IOSP, 0);
    // već upisani načini i oni koji s njima ne mogu; ifstream ne može odbaciti sadržaj
    const used = new Set([...st.matchAll(/\bios(?:_base)?\s*::\s*(\w+)/g)].map(m => m[1])), h = /([\p{L}_][\p{L}\p{N}_]*)\s*\.\s*open\s*\([^)]*$/u.exec(st);
    const rd = /\bifstream\b/.test(st) || !!h && new RegExp('\\bifstream\\b[^;()]*(?<![\\p{L}\\p{N}_])' + h[1] + '(?![\\p{L}\\p{N}_])', 'u').test(cm.getValue());
    const L = IOSM.filter(([n]) => !used.has(n) && !(n === 'trunc' && (rd || used.has('app'))) && !(n === 'app' && used.has('trunc')));
    return /\bopen\s*\([^)]*$|\b[io]?fstream\b/.test(st) ? it(L, 0) : it(L, 0).concat(it(IOSP, 10));
  }

  function candidates(cm, lang, ctx) {
    if (ctx.kind === 'mem') return ctx.items;
    if (ctx.kind === 'lib') return (LIBS[lang] || []).map(l => ({ label: l, kind: LIB, text: l, lib: true, cls: lang === 'c' || lang === 'cpp' ? 'cm-meta' : '' }));
    if (ctx.kind === 'pre') return [{ label: '#include', kind: PRE, text: '#include <?>', snip: true, cls: 'cm-meta', grp: 0 }, { label: '#define', kind: PRE, text: '#define ? ?', snip: true, cls: 'cm-meta', grp: 1 }];
    if (ctx.kind === 'cmt') return lang === 'py' ? [{ label: '# komentar', kind: CMT, text: '# ', cls: 'cm-comment' }]
      : [{ label: '// komentar', kind: CMT, text: '// ', cls: 'cm-comment' }, { label: '/* komentar */', kind: CMT, text: '/* ? */', snip: true, cls: 'cm-comment' }];
    const cur = cm.getCursor(), doc = cm.getValue();
    const idx = cm.indexFromPos({ line: cur.line, ch: ctx.ch });
    const src = doc.slice(0, idx) + doc.slice(idx + ctx.word.length);
    const seen = new Set(), list = [];
    const push = (it, grp) => { if (seen.has(it.label + '\u0000' + it.kind) || !it.label) return; seen.add(it.label + '\u0000' + it.kind); it.grp = grp; list.push(it); };
    let ds = [];
    try { ds = declsOf(lang, src); } catch (e) { ds = []; }
    const byName = new Map(); for (const d of ds) if (!byName.has(d.label) || d.fn) byName.set(d.label, d);
    for (const d of byName.values()) push({ label: d.label, kind: d.kind, text: d.label }, 0);
    // unutar funkcije nema predložaka funkcija, maina ni struktura
    const inFn = insideFn(lang, doc.slice(0, idx), cm.getLine(cur.line));
    if (lang === 'cpp' && hasFs(src)) push({ label: 'ios::', kind: 'način otvaranja · <fstream>', text: 'ios::', cls: 'cm-type', more: true }, /\([^()]*$/.test(cm.getLine(cur.line).slice(0, ctx.ch)) ? 0.5 : 1.6);
    if (!inFn && !cm.getLine(cur.line).slice(0, ctx.ch).trim()) for (const s of ctorItems(cm, cur.line, lang)) push(s, -0.5);
    for (const s of snippets(lang)) if (!(inFn && /^predložak: (funkcija|main|predložak funkcije|struktura|klasa)$/.test(s.kind))) push(s, 1);
    for (const k of KW[lang] || []) if (!(OPW[lang] || []).includes(k)) push({ label: k, kind: K, text: k, kw: true }, 1);
    // funkcije, konstante i tipovi iz uključenih biblioteka (#include <cmath> …), pa makroi programa (#define N 5)
    if ((lang === 'c' || lang === 'cpp') && window.ZLib) {
      const I = ZLib.inc(src), C = lang === 'c', hn = h => (C ? ZLib.CN[h] || h : h), bi = new Map(BI[lang]);
      const li = (h, n, g) => { if (n && !byName.has(n)) push({ label: n, kind: (LK[n] || (bi.get(n)) || (/^[A-Z][A-Z_\d]+$/.test(n) ? 'konstanta' : h === 'iostream' ? v('manipulator') : f('…'))) + ' · <' + hn(h) + '>', text: n, li: true }, g); };
      for (const h of I) for (const n of (ZLib.H[h] || '').split(' ')) li(h, n, 1.5);
      const done = new Set(list.filter(x => x.li).map(x => x.label)); BIS = done;
      // imena iz biblioteka koje nisu uključene (#include se dodaje pri odabiru)
      if (ctx.word.length > 1) { const w = norm(ctx.word); for (const n in ZLib.of) if (norm(n).startsWith(w) && !done.has(n) && !bi.has(n) && (!C || ZLib.CN[ZLib.of[n]])) li(ZLib.of[n], n, 2.5); }
    } else BIS = null;
    for (const [n, k] of BI[lang] || []) if (!BIS || !BIS.has(n)) if (!byName.has(n)) push({ label: n, kind: k, text: n, bi: true }, k === cl && !/^(?:exception|invalid_argument|out_of_range|bad_\w+)$|(?:_error|Error|Exception)$/.test(n) ? 0.5 : 2);
    if (lang === 'py' && ctx.kind === 'word' && ctx.word.length > 1) for (const mod in FR.py) for (const n of W(FR.py[mod])) if (!byName.has(n) && mod !== 'dataclasses') push({ label: n, kind: /^(?:pi|tau|inf)$/.test(n) ? 'konstanta · ' + mod : f(FRA[n] || (n === 'random' ? '' : '…')) + ' · ' + mod, text: n === 'random' ? 'random()' : n, bi: true }, 2.5);
    if (lang === 'py') for (const n of ['math', 'random']) if (!byName.has(n)) push({ label: n, kind: LIB, text: n, bi: true, mod: true }, 2);
    for (const o of OPW[lang] || []) push({ label: o, kind: OP, text: o, opw: true, cls: lang === 'ps' ? 'cm-operator-word' : '' }, 3);
    if (lang === 'ps' && !inFn) push({ label: 'početak … kraj', kind: 'predložak: main', text: 'početak\n    ?\nkraj', snip: true }, 1);
    return list;
  }

  function update(cm, lang, force) {
    ensureBox();
    const real = cm; cm = hv(cm, lang); const eng = cm !== real, ctx = context(cm, lang);
    if (!ctx || (!ctx.word && !ctx.ext && ctx.kind !== 'lib' && ctx.kind !== 'mem')) return hide();
    let all = candidates(cm, lang, ctx);
    if (eng) {
      const own = ctx.kind === 'mem' ? new Set([...cm.getValue().matchAll(/(?<![\p{L}\p{N}_])(?:funkcija|potprogram)\s[^\n(]*?([\p{L}_][\p{L}\p{N}_]*)\s*\(/giu)].map(m => m[1])) : null, seen = new Set();
      all = all.map(it => { const r = enIt(ctx.kind === 'mem' ? { ...it, mem: true } : it, own); r.grp = it.grp; if (it.arrow !== undefined) { const t = cm.getValue().slice(0, it.arrow), l = t.split('\n').length - 1; r.arrow = real.indexFromPos({ line: l, ch: cm.m.at(l, it.arrow - t.lastIndexOf('\n') - 1) }); } return r; }).filter(r => { const k = r.label + '\u0000' + r.kind; return !seen.has(k) && seen.add(k); });
      if (ctx.kind === 'word') { const b = real.getLine(real.getCursor().line).slice(0, real.getCursor().ch), x = b.match(/[\p{L}_]+(?:[ -][\p{L}_]*)+$/u); ctx.ext = x ? x[0] : null; }
    }
    // više riječi: "for i", "cout endl", "if-else", "dok je"
    let multi = false;
    if (ctx.ext) { const ne = norm(ctx.ext); if (all.some(it => it.label.includes(' ') || it.label.includes('-') ? norm(it.label).startsWith(ne) : false)) { if (!eng) ctx.ch = cm.getCursor().ch - ctx.ext.length; ctx.word = ctx.ext; multi = true; } }
    if (!ctx.word && ctx.kind === 'word') return hide();
    // ovdje se piše novo ime (varijabla, funkcija, parametar): bez prijedloga
    if (ctx.kind === 'word' && !multi && newName(cm.getLine(cm.getCursor().line).slice(0, ctx.ch), lang)) return hide();
    const np = norm(ctx.word), stmt0 = /(?:^|[;{})])\s*$/.test(cm.getLine(cm.getCursor().line).slice(0, ctx.ch));
    // redoslijed: počinju upisanim slovima, sadrže ih zaredom, imaju što duži niz zaredom, imaju što više tih slova;
    // u svakoj skupini najprije predlošci, zatim ostalo. x = [skupina, podudaranje, točnost, prijedlog]
    const scored = [];
    for (const it of all) {
      const nl = norm(it.label), m = match(nl, np), tpl = /^predložak/.test(it.kind); if (!m) continue;
      let s = nl === np ? -1 : 0;
      // cout << … << endl prvi je prijedlog na početku naredbe
      if (it.label === 'cout endl' && ctx.kind === 'word' && m[0] < 2) { if (np === 'cout') s = -1.5; else if (stmt0) it.grp = 0.3; }
      // točno upisan naziv klase na početku retka u klasi: konstruktor
      if (it.kind === 'predložak: konstruktor' && m[0] === 0 && nl.replace(/\(.*/s, '') === np) s = -1.5;
      scored.push([m[0] * 2 + (tpl ? 0 : 1), -m[1], s, it]);
    }
    scored.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || (a[3].grp || 0) - (b[3].grp || 0) || a[3].label.length - b[3].label.length || a[3].label.localeCompare(b[3].label));
    // riječ je već cijela upisana: bez prijedloga koji joj samo nalikuju
    const lim = np.length < 2 ? 2 : 4, full = scored.some(x => x[2] < 0 && !x[3].snip), list = (full ? scored.filter(x => x[0] < lim) : scored).slice(0, 40), items = list.map(x => x[3]);
    if (!items.length || (items.length === 1 && items[0].label === ctx.word && !items[0].snip && (lang === 'ps' || items[0].lib || !libsFor(real, lang, items[0], real.getLine(real.getCursor().line).slice(0, ctx.ch)).length))) return hide(); // cijela riječ ostaje ponuđena ako joj treba biblioteka
    if (eng) { cm = real; ctx.ch = cm.getCursor().ch - ctx.word.length; }
    const keep = state && state.nav && state.cm === cm && state.items[state.sel] ? state.items[state.sel].label : null;
    let sel = keep ? items.findIndex(x => x.label === keep) : 0;
    if (sel < 0 || force) sel = 0;
    const nav = !!(state && state.cm === cm && state.nav && !force);
    state = { nav, cm, lang, items, sel, weak: list.map(x => x[0] >= lim), prefix: ctx.word, from: { line: cm.getCursor().line, ch: ctx.ch }, kind: ctx.kind, mode: cm.getOption('mode') };
    render();
  }

  /* ---------- mjesto za novo ime ----------
     iza tipa (int x, string s, vector<int> v, int *p, List<Integer> l), iza let/const/var, function, def, class,
     u zaglavlju for u Pythonu, u parametrima funkcije u Pythonu i JS-u, iza tipa u pseudokodu */
  const NOTDECL = new Set(W('return else case goto throw new delete sizeof typeof instanceof in of is as do await yield using namespace import package extends implements throws default operator template typename struct class enum union interface record cout cin printf print echo public private protected static final const unsigned signed long short virtual inline abstract override readonly async extern volatile sealed partial internal and or not if while for switch catch try finally'));
  function newName(before, lang) {
    let m;
    if (lang === 'py') {
      if (/\b(def|class|lambda|as|global|nonlocal)\s+$/.test(before)) return true;
      if (/\blambda\s+[\w\s,]*,\s*$/.test(before)) return true;
      if (/\bfor\s+(?:[\w]+\s*,\s*)*$/.test(before)) return true;
      if ((m = before.match(/\bdef\s+\w+\s*\(([^()]*)$/)) && !/[=:]/.test(m[1].split(',').pop())) return true;
      return false;
    }
    if (lang === 'ps') {
      const T = '(?:(?:(?:pozitivni|mali|veliki)\\s+)*cijeli|decimalni|realni|znak|znakovi|logički|logicki|par|ntorka|datoteka)';
      before = before.replace(/(?<![\p{L}\p{N}_])(?:stati[čc]k[iao]|konstanta)\s+(?=\p{L}+\s)/gu, '');
      if (new RegExp('(?:^\\s*|[(,;{]\\s*|\\b(?:funkcija|potprogram)\\s+)' + T + '(?:\\s*\\[\\s*\\])?\\s+$', 'iu').test(before)) return true;
      if (new RegExp('^\\s*' + T + '\\s+[^;=(]*?(?:=[^,;]*)?,\\s*$', 'iu').test(before) && depth0(before)) return true;
      if (/\bza\s+(?:svaki\s+)?$/iu.test(before)) return true;
      return false;
    }
    if (lang === 'js') {
      if (/\b(let|const|var|function|class)\s+$/.test(before)) return true;
      if (/\bfunction\s*[\w$]*\s*\(([^()]*,\s*)?$/.test(before)) return true;
      if (/\bcatch\s*\(\s*$/.test(before)) return true;
      const st = before.slice(Math.max(before.lastIndexOf(';'), before.lastIndexOf('{'), before.lastIndexOf('}')) + 1);
      if (/^\s*(let|const|var)\s/.test(st) && /,\s*$/.test(st) && depth0(st)) return true;
      return false;
    }
    if ((lang === 'c' || lang === 'cpp') && /^\s*#\s*define\s+$/.test(before)) return true;
    // dio iza zadnje granice ; { } ( , : jedna riječ tipa (s modifikatorima, <…>, [], *, &) i razmak
    let cut = -1;
    for (let i = before.length - 1, ang = 0; i >= 0; i--) { const ch = before[i]; if (ch === '>') ang++; else if (ch === '<') ang--; else if (ang <= 0 && ';{}(,'.includes(ch)) { cut = i; break; } }
    const seg = before.slice(cut + 1);
    m = seg.match(/^\s*((?:[A-Za-z_]\w*\s+)*?)([A-Za-z_][\w:.]*(?:\s*<[^;(){}]*>)?(?:\s*\[\s*\])*)\s*([*&]+\s*|\s+)$/);
    if (m) {
      const mods = m[1].trim().split(/\s+/).filter(Boolean), ty = m[2].split(/[\s<\[]/)[0];
      if (!NOTDECL.has(ty) && mods.every(x => NOTDECL.has(x) && !/^(return|else|case|new|delete|throw|goto|using|namespace|in|of|is|as|do|cout|cin|print|printf)$/.test(x))) {
        // u zagradama poziva funkcije nema deklaracija; parametri i for ( imaju
        const open = before.lastIndexOf('('), close = before.lastIndexOf(')');
        if (open > close && !(/\b(for|foreach|catch|using)\s*\($/.test(before.slice(0, open + 1)) || /[\w>\]]\s*\($/.test(before.slice(0, open + 1)))) return false;
        return true;
      }
    }
    // nastavak deklaracije: int a = 5, b, |
    const st = before.slice(Math.max(before.lastIndexOf(';'), before.lastIndexOf('{'), before.lastIndexOf('}')) + 1);
    m = st.match(/^\s*((?:[A-Za-z_]\w*\s+)*?)([A-Za-z_][\w:.]*(?:\s*<[^;(){}]*>)?(?:\s*\[\s*\])*)(?:\s+|\s*[*&]+\s*)[A-Za-z_]\w*[^;]*,\s*$/);
    if (m && depth0(st) && !NOTDECL.has(m[2].split(/[\s<\[]/)[0]) && !/^\s*(return|else|case|cout|cin|printf|print)\b/.test(st)) return true;
    return false;
  }
  const depth0 = s => { let d = 0; for (const ch of s) { if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--; } return d === 0; };

  /* ---------- predlošci: umetanje i mjesta ? ---------- */
  function insertSnippet(cm, from, to, text) {
    const line = cm.getLine(from.line), ind = (line.match(/^\s*/) || [''])[0];
    // mjesta: ? ili \u0001tekst\u0002 (npr. tip argumenta: kvadrat(int))
    const raw = text.split('\n').map((l, i) => i ? ind + l : l).join('\n');
    let body = ''; const ph = [];
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === '?') { ph.push([body.length, '?']); body += '?'; }
      else if (raw[i] === '\u0001') { const j = raw.indexOf('\u0002', i); const t = raw.slice(i + 1, j); ph.push([body.length, t]); body += t; i = j; }
      else body += raw[i];
    }
    cm.operation(() => {
      cm.replaceRange(body, from, to, '+zbsnip');
      const start = cm.indexFromPos(from), marks = [];
      for (const [at, t] of ph) {
        const a = cm.posFromIndex(start + at), b = cm.posFromIndex(start + at + t.length);
        const mk = cm.markText(a, b, { className: 'zph', clearWhenEmpty: true, inclusiveLeft: false, inclusiveRight: false });
        mk.zph = t; marks.push(mk);
      }
      cm._zph = (cm._zph || []).filter(m => m.find()).concat(marks);
      cm._zends = (cm._zends || []).filter(b => b.find());
      if (marks.length) cm._zends.push(cm.setBookmark(cm.posFromIndex(start + body.length)));
      if (marks.length) { const r = marks[0].find(); cm.setSelection(r.from, r.to); }
      else cm.setCursor(cm.posFromIndex(start + body.length));
    });
  }
  // Tab: sljedeće mjesto ?, zatim kraj predloška; redak koji se napušta dobiva razmake oko operatora
  function jump(cm, lang) {
    const ms = (cm._zph || []).map(m => [m, m.find()]).filter(x => x[1] && cm.getRange(x[1].from, x[1].to) === (x[0].zph || '?'));
    cm._zph = ms.map(x => x[0]);
    const cur = cm.getCursor('to'), c = cm.indexFromPos(cur);
    ms.sort((a, b) => cm.indexFromPos(a[1].from) - cm.indexFromPos(b[1].from));
    let target = null;
    const nx = ms.find(x => cm.indexFromPos(x[1].from) >= c);
    const ends = (cm._zends || []).filter(b => b.find() && cm.indexFromPos(b.find()) > c).sort((a, b) => cm.indexFromPos(a.find()) - cm.indexFromPos(b.find()));
    if (nx && (!ends.length || cm.indexFromPos(nx[1].from) <= cm.indexFromPos(ends[0].find()))) target = nx[0];
    else if (ends.length) target = ends[0];
    else if (ms.length) target = ms[0][0];
    cm._zends = (cm._zends || []).filter(b => b.find() && cm.indexFromPos(b.find()) > c);
    if (!target) return false;
    const r0 = target.find(), tl = (r0.from || r0).line;
    if (tl !== cur.line && lang) formatOnly(cm, cur.line, lang);
    const r = target.find();
    if (cm._zends.includes(target)) { cm.setCursor(r); target.clear(); cm._zends = cm._zends.filter(b => b !== target); }
    else cm.setSelection(r.from, r.to);
    return true;
  }
  // Enter u predlošku od jednog retka (cout << a| << endl;): kad više nema mjesta ?, kursor ide na kraj retka
  function tplEnd(cm) {
    if (cm.somethingSelected()) return;
    const c = cm.getCursor(), end = cm.getLine(c.line).length;
    const e = (cm._zends || []).find(b => { const r = b.find(); return r && r.line === c.line && r.ch === end && r.ch > c.ch; });
    if (!e || (cm._zph || []).some(m => { const r = m.find(); return r && r.from.line === c.line && r.from.ch >= c.ch && cm.getRange(r.from, r.to) === (m.zph || '?'); })) return;
    e.clear(); cm._zends = cm._zends.filter(b => b !== e); cm.setCursor({ line: c.line, ch: end });
  }
  // označeno je upravo jedno mjesto predloška (? ili tip argumenta)
  function isPh(cm) {
    if (cm.getSelection() === '?') return true;
    const a = cm.indexFromPos(cm.getCursor('from')), b = cm.indexFromPos(cm.getCursor('to'));
    return (cm._zph || []).some(m => { const r = m.find(); return r && m.zph && cm.indexFromPos(r.from) === a && cm.indexFromPos(r.to) === b && cm.getRange(r.from, r.to) === m.zph; });
  }
  function inTemplate(cm) {
    const c = cm.indexFromPos(cm.getCursor());
    return (cm._zph || []).some(m => { const r = m.find(); return r && cm.getRange(r.from, r.to) === (m.zph || '?'); }) ||
      (cm._zends || []).some(b => b.find() && cm.indexFromPos(b.find()) >= c);
  }
  function formatOnly(cm, ln, lang) { finishLine(cm, ln, lang); }

  /* ---------- biblioteka za odabrani prijedlog ----------
     #include, using, import ili require dodaje se na početak programa ako ga još nema */
  const LX = { cpp: { exception: 'exception', runtime_error: 'stdexcept', logic_error: 'stdexcept', invalid_argument: 'stdexcept', out_of_range: 'stdexcept', domain_error: 'stdexcept', length_error: 'stdexcept', overflow_error: 'stdexcept', underflow_error: 'stdexcept', range_error: 'stdexcept', unique_ptr: 'memory', shared_ptr: 'memory', make_unique: 'memory', make_shared: 'memory', move: 'utility', list: 'list', forward_list: 'forward_list', remove: 'algorithm' }, c: { bool: 'stdbool.h' } };
  const PK = {}; // ime → paket ili prostor imena
  for (const [l, p, ns] of [
    ['java', 'java.util', 'ArrayList LinkedList HashMap TreeMap HashSet TreeSet LinkedHashMap LinkedHashSet List Map Set Scanner Random Arrays Collections Stack Queue Deque ArrayDeque PriorityQueue Iterator'], ['java', 'java.io', 'File FileReader FileWriter BufferedReader BufferedWriter PrintWriter IOException FileNotFoundException InputStreamReader FileInputStream FileOutputStream'], ['java', 'java.nio.file', 'Files Paths Path'],
    ['cs', 'System', 'Console Math Array Convert Random Exception FormatException DivideByZeroException ArgumentException InvalidOperationException IndexOutOfRangeException String DateTime'], ['cs', 'System.Collections.Generic', 'List Dictionary SortedDictionary HashSet SortedSet Queue Stack LinkedList PriorityQueue'], ['cs', 'System.IO', 'File StreamReader StreamWriter IOException FileNotFoundException BinaryReader BinaryWriter FileStream'], ['cs', 'System.Text', 'StringBuilder'],
    ['py', 'math', 'math'], ['py', 'random', 'random'], ['js', 'fs', 'fs']]) for (const n of W(ns)) (PK[l] = PK[l] || {})[n] = p;
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  // retci koji nedostaju programu src da bi imena ids bila poznata
  function needLibs(lang, ids, src) {
    const m = src.replace(lang === 'py' ? /#.*/g : /\/\/.*|\/\*[\s\S]*?\*\//g, x => x.replace(/[^\n]/g, ' ')), R = new Set(); let std = false;
    if (lang === 'c' || lang === 'cpp') {
      if (!window.ZLib) return []; const I = ZLib.inc(m), all = /#\s*include\s*<bits\//.test(m);
      for (const n of ids) {
        const h = own(LX[lang], n) ? LX[lang][n] : own(ZLib.of, n) ? ZLib.of[n] : ''; if (!h || lang === 'c' && !ZLib.CN[h] && !/\.h$/.test(h)) continue;
        if (!/^(?:c(?!pp)|math|std)/.test(h) || lang === 'cpp' && !own(ZLib.CN, h)) std = true;
        if (all || I.has(h) || !own(LX[lang], n) && [...I].some(x => (' ' + (ZLib.H[x] || '') + ' ').includes(' ' + n + ' ')) || n === 'abs' && I.has('cmath') || h === 'exception' && I.has('stdexcept')) continue;
        R.add('#include <' + (lang === 'c' ? ZLib.CN[h] || h : h) + '>');
      }
      if (lang === 'cpp' && std && !/\busing\s+namespace\s+std\b|\bstd\s*::/.test(m)) R.add('using namespace std;');
      return [...R];
    }
    for (const n of ids) {
      const p = own(PK[lang], n) ? PK[lang][n] : ''; if (!p) continue;
      if (lang === 'java' && !new RegExp('\\bimport\\s+' + p.replace(/\./g, '\\.') + '\\.(?:\\*|' + n + ')\\s*;').test(m)) R.add('import ' + p + '.' + n + ';');
      if (lang === 'cs' && !new RegExp('\\busing\\s+' + p.replace(/\./g, '\\.') + '\\s*;').test(m)) R.add('using ' + p + ';');
      if (lang === 'py' && !new RegExp('^[ \\t]*(?:import\\s[^\\n]*\\b' + p + '\\b|from\\s+' + p + '\\s)', 'm').test(m)) R.add('import ' + p);
      if (lang === 'js' && !new RegExp('\\b' + p + '\\s*=\\s*require\\b|\\bimport\\s[^\\n]*\\b' + p + '\\b').test(m)) R.add("const " + p + " = require('" + p + "');");
    }
    return [...R];
  }
  /* ---------- funkcije bez naziva modula: sqrt(x) → from math import sqrt ---------- */
  const FR = {
    py: { math: 'sqrt floor ceil fabs sin cos tan asin acos atan atan2 log log2 log10 exp gcd lcm factorial hypot degrees radians trunc isqrt comb perm prod pi tau inf', random: 'randint random choice choices shuffle uniform randrange sample seed', time: 'sleep perf_counter', collections: 'Counter defaultdict deque namedtuple OrderedDict', itertools: 'permutations combinations product accumulate', functools: 'reduce cmp_to_key', copy: 'deepcopy', statistics: 'mean median', dataclasses: 'dataclass' },
    java: { 'java.lang.Math': 'sqrt pow abs max min floor ceil round random sin cos tan asin acos atan atan2 log log10 exp hypot cbrt toRadians toDegrees PI' },
    js: { fs: 'readFileSync writeFileSync appendFileSync existsSync unlinkSync renameSync copyFileSync openSync writeSync closeSync statSync' }
  };
  const FRA = { sqrt: 'x', floor: 'x', ceil: 'x', fabs: 'x', sin: 'x', cos: 'x', tan: 'x', log: 'x', log10: 'x', log2: 'x', exp: 'x', factorial: 'n', gcd: 'a, b', lcm: 'a, b', hypot: 'a, b', randint: 'a, b', choice: 'lista', shuffle: 'lista', uniform: 'a, b', randrange: 'n', sample: 'lista, n', sleep: 's', radians: 'x', degrees: 'x', deepcopy: 'x', permutations: 'lista', combinations: 'lista, n', isqrt: 'n' };
  // kod bez komentara i nizova; u f-nizovima Pythona ostaju izrazi u { }
  const bareSrc = (code, lang) => lang === 'py' ? code.replace(/#.*|([A-Za-z]*)("{3}[\s\S]*?(?:"{3}|$)|'{3}[\s\S]*?(?:'{3}|$)|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?)/g, (m, p) => (p !== undefined && /f/i.test(p) ? m.replace(/\{\{|\}\}/g, '  ').replace(/(^|\})[^{]*(?=\{|$)/g, x => x.replace(/[^\n]/g, ' ')) : m.replace(/[^\n]/g, ' '))) : maskSrc(code, false).replace(/"[^"\n]*"|'[^'\n]*'/g, x => ' '.repeat(x.length));
  // korištene, a neuvezene funkcije: [[modul, [imena]], …]
  function froms(lang, code) {
    if (!FR[lang]) return [];
    const m = bareSrc(code, lang), IM = lang === 'js' ? /^.*(?:\brequire\b|\bimport\b).*$/gm : /^[ \t]*(?:import|from)\b.*(?:\([^)]*\))?/gm, im = (m.match(IM) || []).join('\n'), b = m.replace(IM, ''), ds = new Set(), R = [];
    try { for (const d of declsOf(lang, code)) ds.add(d.label); } catch (e) { }
    for (const mod in FR[lang]) {
      const M = mod.replace(/\./g, '\\.'); if (lang !== 'js' && new RegExp(lang === 'py' ? 'from\\s+' + M + '\\s+import\\s*\\*' : 'static\\s+' + M + '\\.\\*').test(im)) continue;
      const N = W(FR[lang][mod]).filter(n => {
        const con = /^(?:pi|tau|inf|PI)$/.test(n); if (ds.has(n) && !(n === 'random' && !con && !new RegExp('\\brandom\\s*=(?!=)|\\bdef\\s+random\\b').test(b))) return false;
        if (lang === 'py' ? new RegExp('\\bimport\\b[^\\n]*\\b' + n + '\\b').test(im.split('\n').filter(l => /^\s*from\b/.test(l) || / as /.test(l)).join('\n')) : new RegExp('\\b' + n + '\\b').test(im)) return false;
        if (lang === 'java' && new RegExp('\\b(?!return\\b|new\\b|else\\b)[\\w>\\]]+\\s+' + n + '\\s*\\([^()]*\\)\\s*(?:throws[^{;]*)?[{;]').test(b)) return false;
        return new RegExp((n === 'dataclass' ? '@\\s*' : '(?<![\\w$.@]|\\.\\s|\\b(?:def|class|function)\\s)') + n + (n === 'dataclass' ? '\\b' : con ? '(?![\\w$]|\\s*(?:=(?!=)|\\())' : '\\s*\\(')).test(b);
      });
      if (N.length) R.push([mod, N]);
    }
    return R;
  }
  const fromLines = (lang, [mod, N]) => lang === 'py' ? ['from ' + mod + ' import ' + N.join(', ')] : lang === 'js' ? ['const { ' + N.join(', ') + " } = require('" + mod + "');"] : N.map(n => 'import static ' + mod + '.' + n + ';');
  // kod s dodanim uvozom: u postojeći redak istog modula ili u novi redak
  function withFroms(lang, code) {
    const R = froms(lang, code); if (!R.length) return code;
    const ls = code.split('\n'), nw = [];
    for (const r of R) {
      const re = lang === 'py' ? new RegExp('^(from\\s+' + r[0] + '\\s+import\\s+\\w[\\w, ]*?)(\\s*(?:#.*)?)$') : lang === 'js' ? new RegExp('^(\\s*(?:const|let|var)\\s*\\{[^}]*?)(\\s*\\}\\s*=\\s*require\\s*\\(\\s*["\']' + r[0] + '["\'].*)$') : null, i = re ? ls.findIndex(l => re.test(l)) : -1;
      if (i >= 0) ls[i] = ls[i].replace(re, (m, a, b) => a + ', ' + r[1].join(', ') + b); else nw.push(...fromLines(lang, r));
    }
    if (nw.length) { const { at, any } = libAt(lang, ls); ls.splice(at, 0, ...libTx(nw, any, ls[at])); }
    return ls.join('\n');
  }
  function addFroms(cm, lang) {
    const w = cm.getWrapperElement(), cb = w.closest('.cb'); if (!FR[lang] || w.closest('.il') || cb && cb._tr || cm.getOption('readOnly')) return;
    const a = cm.getValue(), b = withFroms(lang, a); if (a === b) return;
    let p = 0, q = 0; while (a[p] === b[p]) p++; while (q < a.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
    const top = cm.getScrollInfo().top, n = cm.lineCount();
    cm.replaceRange(b.slice(p, b.length - q), cm.posFromIndex(p), cm.posFromIndex(a.length - q), '+zbsnip');
    cm.scrollTo(null, top + (cm.lineCount() - n) * cm.defaultTextHeight()); if (cm.hasFocus()) cm.scrollIntoView(null);
  }
  // retci biblioteka koji nedostaju cijelom programu (inline kod: pri pokretanju skriveno, pri pretvorbi u blok vidljivo)
  function missing(lang, code, fr) {
    if (!/^(?:c|cpp|java|cs|js|py)$/.test(lang)) return [];
    const m = bareSrc(code, lang).replace(/^[ \t]*(?:#(?!\s*define)|import\b|from\b|using\b).*$/gm, ''), ds = new Set();
    try { for (const d of declsOf(lang, code)) ds.add(d.label); } catch (e) { }
    const L = needLibs(lang, [...new Set([...m.matchAll(lang === 'py' ? /(?<![\w.])[A-Za-z_]\w*(?=\s*\.)/g : /(?<![\w$.]|->\s*)[A-Za-z_]\w*/g)].map(x => x[0]))].filter(n => !ds.has(n)), code);
    return fr ? [...L, ...froms(lang, code).flatMap(r => fromLines(lang, r))] : L;
  }
  // mjesto za nove retke: iza zadnjeg istovrsnog retka, inače na početak
  function libAt(lang, ls) {
    const re = lang === 'c' || lang === 'cpp' ? /^\s*#\s*include\b/ : lang === 'cs' ? /^\s*using\s+[\w.]+\s*;/ : lang === 'js' ? /^\s*(?:const|let|var)\s.*\brequire\s*\(|^\s*import\s/ : /^(?:import|from)\s/;
    let at = 0, any = false; ls.forEach((l, i) => { if (re.test(l)) { at = i + 1; any = true; } });
    if (!any && lang === 'java' && /^\s*package\s/.test(ls[0] || '')) at = 1;
    return { at, any };
  }
  const libTx = (L, any, nx) => { const u = L.filter(x => /^using namespace/.test(x)), T = [...L.filter(x => !u.includes(x)), ...u]; if ((!any || u.length) && (nx || '').trim()) T.push(''); return T; };
  function withLibs(lang, code) { return withFroms(lang, withLibs0(lang, code)); }
  function withLibs0(lang, code) { const L = missing(lang, code); if (!L.length) return code; const ls = code.split('\n'), { at, any } = libAt(lang, ls); ls.splice(at, 0, ...libTx(L, any, ls[at])); return ls.join('\n'); }
  function libsFor(cm, lang, it, before) {
    const w = cm.getWrapperElement(), cb = w.closest('.cb'); if (w.closest('.il') || cb && cb._tr || !(it.snip || it.bi || it.li || state0mem(it, before))) return [];
    const src = cm.getValue(), ds = new Set(); try { for (const d of declsOf(lang, src)) ds.add(d.label); } catch (e) { }
    const rv = /([A-Za-z_]\w*)\s*\.\s*$/.exec(before); if (lang === 'py' && !rv && !it.mod) return [];
    const t = it.text.replace(/"(?:[^"\\]|\\.)*"/g, '""');
    const ids = [...new Set([...(rv ? [rv[1]] : []), ...(rv ? [] : [...t.matchAll(/(?<![\w.])[A-Za-z_]\w*/g)].map(x => x[0]))])].filter(n => !ds.has(n)); return needLibs(lang, ids, src);
  }
  function addLibs(cm, lang, it, before) {
    const L = libsFor(cm, lang, it, before); if (!L.length) return;
    const { at, any } = libAt(lang, cm.getValue().split('\n')), T = libTx(L, any, cm.getLine(at));
    const top = cm.getScrollInfo().top; cm.replaceRange(T.join('\n') + '\n', { line: at, ch: 0 }, { line: at, ch: 0 }, '+zbsnip');
    cm.scrollTo(null, top + T.length * cm.defaultTextHeight()); cm.scrollIntoView(null);
    if (state && state.cm === cm) { state.from.line += T.length; place(); }
  }
  // član modula ili klase: math.sqrt, File.ReadAllText
  const state0mem = (it, before) => /[A-Za-z_]\w*\s*\.\s*$/.test(before);
  function accept(cm) {
    const it = { ...state.items[state.sel] }, lang = state.lang, before = cm.getLine(state.from.line).slice(0, state.from.ch);
    accept0(cm); if (lang !== 'ps' && !it.lib && !it.ctor && it.arrow === undefined) { addLibs(cm, lang, it, before); addFroms(cm, lang); }
  }
  function accept0(cm) {
    const it = state.items[state.sel], from = state.from, to = cm.getCursor(), state0lang = state.lang;
    hide();
    if (it.ctor) {
      // Tocka t() bila bi deklaracija funkcije: bez argumenata piše se Tocka t
      if (it.bare) { const nx = cm.getLine(to.line)[to.ch] === ')' ? 1 : 0; cm.replaceRange('', { line: from.line, ch: from.ch - 1 }, { line: to.line, ch: to.ch + nx }, '+zbsnip'); return; }
      const cl = cm.getLine(from.line)[from.ch - 1] === '{' ? '}' : ')', has = cm.getLine(to.line)[to.ch] === cl, a = it.ctor.map(x => '\u0001' + x + '\u0002').join(', ');
      if (!a) { if (!has) cm.replaceRange(cl, from, from, '+zbsnip'); cm.setCursor({ line: from.line, ch: from.ch + 1 }); return; }
      insertSnippet(cm, from, has ? { line: to.line, ch: to.ch + 1 } : to, a + cl); return;
    }
    // pokazivač na strukturu: p.ime → p->ime
    if (it.arrow !== undefined) { const a = cm.posFromIndex(it.arrow); cm.replaceRange('->', a, { line: a.line, ch: a.ch + 1 }, '+zbsnip'); from.ch++; to.ch++; }
    if (it.lib) {
      const after = cm.getLine(to.line).slice(to.ch);
      const close = /^\s*#\s*include\s*</.test(cm.getLine(to.line)) && !after.startsWith('>') ? '>' : /^\s*#\s*include\s*"/.test(cm.getLine(to.line)) && !after.startsWith('"') ? '"' : '';
      cm.replaceRange(it.text + close, from, to, '+zbsnip');
      const nl = cm.getLine(to.line), at = from.ch + it.text.length;
      if ('>"'.includes(nl[at] || 'x')) cm.setCursor({ line: to.line, ch: at + 1 });

      return;
    }
    // ios:: → odmah popis načina
    if (it.more) { const next = cm.getLine(to.line).slice(to.ch); cm.replaceRange(it.text, from, next.startsWith('::') ? { line: to.line, ch: to.ch + 2 } : to, '+zbsnip'); update(cm, state0lang, true); return; }
    if (it.snip || it.text.includes('?')) return insertSnippet(cm, from, to, it.text);
    const lang = state0lang, t = after(it, lang), next = cm.getLine(to.line).slice(to.ch);
    // new Tocka → new Tocka( ) i popis konstruktora
    if (!next.startsWith('(') && !next.startsWith('<') && (lang === 'py' ? /[=(,\[]\s*$|\breturn\s+$/ : lang === 'ps' ? /(?<![\p{L}\p{N}_])(?:nov\p{L}*|dinamički|new|dynamic)\s+$/iu : /\bnew\s+$/).test(cm.getLine(from.line).slice(0, from.ch))) {
      const k = classList(maskSrc(hv(cm, lang).getValue(), lang === 'py'), lang).find(x => x.name === it.text), bi = !k && lang !== 'py' && lang !== 'ps' && BCT[lang] && BCT[lang][it.text] !== undefined && !/^(?:List|Dictionary|SortedDictionary|HashSet|SortedSet|Tuple|vector|list|forward_list|pair|tuple)$/.test(it.text);
      if (bi && lang === 'java' && /^(?:ArrayList|LinkedList|HashMap|TreeMap|HashSet|TreeSet)$/.test(it.text)) it.text += '<>';
      if (k && !k.tp.length || bi) { cm.replaceRange(it.text + '()', from, to, '+zbsnip'); cm.setCursor({ line: from.line, ch: from.ch + it.text.length + 1 }); showCtors(cm, lang); return; }
    }
    // poziv funkcije: ime(?) s mjestom za argumente, ili ime() bez argumenata
    if (t === '()' || t === '(?)') {
      if (next.startsWith('(')) { cm.replaceRange(it.text, from, to, '+zbsnip'); cm.setCursor({ line: from.line, ch: from.ch + it.text.length + 1 }); return; }
      if (t === '()') { cm.replaceRange(it.text + '()', from, to, '+zbsnip'); return; }
      const m = (it.kind || '').match(/^funkcija: \((.*)\)$/), args = m ? splitTop(EN(lang) ? ZDvoj.type(m[1]) : TR(m[1])).map(x => x.trim()).filter(Boolean) : [];
      if (!args.length) return insertSnippet(cm, from, to, it.text + '(?)');
      return insertSnippet(cm, from, to, it.text + '(' + args.map(a => '\u0001' + a + '\u0002').join(', ') + ')');
    }
    if (t && next.startsWith(t)) { cm.replaceRange(it.text, from, to, '+zbsnip'); cm.setCursor({ line: from.line, ch: from.ch + it.text.length + t.length }); return; }
    cm.replaceRange(it.text + t, from, to, '+zbsnip');
    if (t === ':') specIndent(cm, lang);
  }

  // što se dodaje iza prihvaćene riječi: razmak (ključne riječi, tipovi), : (public: u C++) ili zagrade (pozivi funkcija)
  const NOSPACE = new Set(W('break continue default true false null nullptr undefined this pass True False None try finally sizeof istina laž početak kraj činiti onda endl fixed'));
  function after(it, lang) {
    if (it.kw) {
      if (lang === 'cpp' && /^(public|private|protected)$/.test(it.label)) return ':';
      if (lang === 'cs' && it.label === 'typeof') return '(?)';
      return NOSPACE.has(it.hl || it.label) ? '' : ' ';
    }
    if (it.opw) return it.label === 'sizeof' || (lang === 'cs' && it.label === 'typeof') ? '(?)' : ' ';
    const k = it.kind || '';
    if (k.startsWith('funkcija: (')) return /\(\)$/.test(k) ? '()' : '(?)';
    if (k === cl) return TPL.has(it.label) || /^(List|Dictionary|SortedDictionary|SortedSet|ArrayList|HashMap|TreeMap|TreeSet|Map|Set|HashSet|mapa|skup)$/.test(it.label) ? '' : ' ';
    if (/^varijabla: (ostream|istream)$/.test(k)) return ' ';
    return '';
  }

  /* ---------- Enter: ; na kraju naredbe i razmaci oko binarnih operatora ---------- */
  const OPS = ['>>>=', '<<=', '>>=', '>>>', '===', '!==', '**=', '//=', '<=>', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '=>', '->', '::', '++', '--', '**', '??', ':=', '//',
    '=', '<', '>', '+', '-', '*', '/', '%', '&', '|', '^', '!', '~', '?', ':', '.', ',', '←'];
  const ALWAYS = new Set(['=', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '===', '!==', '=>', '←', '**=', '//=', '??', ':=', '<=>', '<', '>', '<<', '>>', '>>>']);
  const MAYBE = new Set(['+', '-', '*', '/', '%', '&', '|', '^', '**', '//']);
  const TYPEKW = new Set(W('int char float double void bool long short unsigned signed const auto string String var struct size_t Node'));
  const NOTOPND = new Set(W('return case throw yield else do in of typeof new delete and or not is ako je izlaz ispis vrati ulaz div mod ili ne print operator await'));
  const TPL = new Set(W('unique_ptr make_unique vector pair map set tuple list forward_list queue stack deque array priority_queue unordered_map unordered_set multiset multimap greater less function static_cast dynamic_cast reinterpret_cast const_cast numeric_limits unique_ptr shared_ptr initializer_list optional variant bitset template'));

  const NOTE = new Set(W('if while input output write then to step from div mod return throw catch try begin'));
  function tokenize(s, lang) {
    const T = [], py = lang === 'py';
    let i = 0, ws = '';
    const push = (t, k) => { T.push({ t, k, ws }); ws = ''; };
    while (i < s.length) {
      const c = s[i], r = s.slice(i);
      let m;
      if (/\s/.test(c)) { ws += c; i++; continue; }
      if ((py && c === '#') || (!py && r.startsWith('//'))) { push(r, 'cmt'); break; }
      if (!py && r.startsWith('/*')) { const e = r.indexOf('*/', 2); const t = e < 0 ? r : r.slice(0, e + 2); push(t, 'cmt'); i += t.length; continue; }
      const sm = r.match(/^([rbfuRBFU]{1,2})?(["'`])/);
      if (sm && (!sm[1] || py) && (sm[2] !== '`' || !py)) {
        const q = sm[2]; let j = sm[0].length;
        while (j < r.length && r[j] !== q) j += r[j] === '\\' ? 2 : 1;
        const t = r.slice(0, Math.min(j + 1, r.length)); push(t, 'str'); i += t.length; continue;
      }
      if ((m = r.match(/^(?:0[xX][\da-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)[fFlLuUmMdD]*/))) { push(m[0], 'num'); i += m[0].length; continue; }
      if ((m = r.match(/^[\p{L}_$][\p{L}\p{N}_$]*/u))) { push(m[0], 'id'); i += m[0].length; continue; }
      // regularni izraz u JS-u: /.../ iza ( , = ili na početku
      if (lang === 'js' && c === '/') { const p = T[T.length - 1]; if (!p || (p.k === 'op' && !/^[)\]]$/.test(p.t)) || p.t === '(' || p.t === ',') { const mm = r.match(/^\/(?:[^\/\\\n]|\\.)+\/[gimsuy]*/); if (mm) { push(mm[0], 'str'); i += mm[0].length; continue; } } }
      const op = OPS.find(o => r.startsWith(o) && (o !== '//' || py) && (o !== ':=' || lang === 'ps' || py));
      if (op) { push(op, 'op'); i += op.length; continue; }
      push(c, 'p'); i++;
    }
    return { T, tail: ws };
  }
  function formatCode(s, lang) {
    const lead = (s.match(/^\s*/) || [''])[0];
    if (/^\s*#/.test(s) && lang !== 'py') return s;
    const { T } = tokenize(s.slice(lead.length), lang);
    const keep = new Set();
    // predlošci (vector<int>, map<string, int>, List<Integer>) ostaju bez razmaka
    for (let i = 0; i < T.length; i++) {
      if (!(T[i].t === '<' && i > 0 && T[i - 1].k === 'id')) continue;
      const nm = T[i - 1].t;
      if (!(TPL.has(nm) || /^[A-Z]/.test(nm) || (i > 1 && T[i - 2].t === 'template'))) continue;
      let d = 0, j = i, ok = false;
      for (; j < T.length; j++) {
        const t = T[j];
        if (t.t === '<') d++;
        else if (t.t === '>') d--;
        else if (t.t === '>>') d -= 2;
        else if (!(t.k === 'id' || t.k === 'num' || [',', '::', '*', '&', '[', ']', '.', '?'].includes(t.t))) break;
        if (d <= 0) { ok = d === 0; break; }
      }
      if (ok) { for (let k = i; k <= j; k++) keep.add(k); i = j; }
    }
    let depth = 0;
    const operand = t => t && ((t.k === 'id' && !NOTOPND.has(t.t) && !(lang === 'ps' && ZDvoj.on && NOTE.has(t.t))) || t.k === 'num' || t.k === 'str' || t.t === ')' || t.t === ']');
    const bin = new Set();
    for (let i = 0; i < T.length; i++) {
      const t = T[i], p = T[i - 1], n = T[i + 1];
      if (t.t === '(' || t.t === '[') depth++;
      if (t.t === ')' || t.t === ']') depth--;
      if (t.k !== 'op' || keep.has(i) || !n || n.k === 'cmt') { if (t.k === 'op' && !keep.has(i) && ALWAYS.has(t.t) && operand(p) && (!n || n.k === 'cmt')) bin.add(i); continue; }
      if (p && p.t === 'operator') continue;
      if (p && p.t === '[' && (t.t === '=' || t.t === '&')) continue; // [=], [&]
      if (lang === 'py' && t.t === '=' && depth > 0) continue; // imenovani argumenti
      if (ALWAYS.has(t.t)) { if (operand(p) || (p && (p.t === ')' || p.t === ']' || p.t === '++' || p.t === '--'))) bin.add(i); continue; }
      if (!MAYBE.has(t.t)) continue;
      if (!(operand(p) || (p && (p.t === '++' || p.t === '--') && operand(T[i - 2])))) continue;
      if ((t.t === '*' || t.t === '&') && lang !== 'py' && lang !== 'ps') {
        // deklaracija pokazivača/reference (int *p, string& s) ostaje kakva jest
        const pp = T[i - 2];
        if (p.k === 'id' && (TYPEKW.has(p.t) || !pp || ['(', ',', '{', ';', 'const', '<'].includes(pp.t) || pp.k === 'id') && n.k === 'id') continue;
        if (p.t === '>' || n.t === ')' || n.t === ',' || n.t === '>') continue;
      }
      bin.add(i);
    }
    let out = '';
    T.forEach((t, i) => {
      let w = t.ws;
      if (bin.has(i) || bin.has(i - 1)) w = i === 0 ? '' : ' ';
      if (t.k === 'cmt' && i > 0 && !w) w = ' ';
      // zarez: razmak iza (int a, b), bez razmaka ispred; predlošci (map<string,int>) ostaju kakvi jesu
      if (t.t === ',' && !keep.has(i)) w = '';
      if (i > 0 && T[i - 1].t === ',' && !keep.has(i - 1) && !w && t.k !== 'cmt') w = ' ';
      // točka-zarez: razmak iza (for (int i = 0; i < n; i++), a = 1; b = 2;), osim prije ; ili ) (for (;;))
      if (i > 0 && T[i - 1].t === ';' && !w && t.t !== ';' && t.t !== ')') w = ' ';
      // if, for, while, switch, catch: razmak prije zagrade (for (…))
      if (t.t === '(' && i > 0 && !w && /^(if|for|while|switch|catch)$/.test(T[i - 1].t)) w = ' ';
      if (t.t === ';' && i > 0 && !bin.has(i - 1) && !/^[;(]$/.test(T[i - 1].t)) w = ''; // return ; → return;
      out += w + t.t;
    });
    return lead + out;
  }

  // treba li redak završiti s ;
  function needsSemi(cm, lineNo, text, lang) {
    if (!CLIKE[lang] && lang !== 'ps') return false;
    if (EN(lang) && !cm.real) { cm = hv(cm, lang, true); text = cm.getLine(lineNo); }
    const { T } = tokenize(text.trim(), lang);
    const code = T.filter(t => t.k !== 'cmt');
    if (!code.length) return false;
    const t = code.map((x, i) => (i ? x.ws : '') + x.t).join('').trim();
    const last = code[code.length - 1].t;
    if (lang === 'ps') {
      if (/^(početak|pocetak|kraj)$/i.test(t) || /(činiti|ciniti|čini|cini|onda)$/i.test(t) || /^\}?\s*(inače|inace|pokušaj|pokusaj|konačno|konacno|uhvati\s*\(.*\))$/iu.test(t) || /^((javn|privatn|zaštićen|statičk|virtualn|konstantn|nadjačan)\p{L}\s+)*(funkcija|potprogram)(?![\p{L}\p{N}_])/iu.test(t) || ctorHead(cm, lineNo, t, lang)) return false;
      return !/[;{}(,\[+\-*\/=<>←]$/.test(t) || /(\+\+|--)$/.test(t);
    }
    if (/^[#@]/.test(t) || /^\*/.test(t)) return false;
    if (/(\+\+|--)$/.test(t)) {/* i++ */} else if (/[;{},(\[:?+\-*\/%=&|^<>!.~]$/.test(t)) return false;
    if (/^(else|do|try|finally)$/.test(t) || /^}\s*(else|finally)$/.test(t)) return false;
    if (/^((public|private|protected|static|final|abstract|sealed|partial)\s+)*(class|struct|interface|enum|namespace|record)\b/.test(t) && !/;$/.test(t)) return false;
    if (/^template\s*</.test(t)) return false;
    // zagrade u retku nisu zatvorene: naredba se nastavlja
    let bal = 0; for (const x of code) { if ('([{'.includes(x.t)) bal++; else if (')]}'.includes(x.t)) bal--; }
    if (bal > 0) return false;
    if (last === ')') {
      const bare = t.replace(/^}\s*/, '');
      if (/^}\s*while\s*\(/.test(t)) return true;
      if (/^(if|for|foreach|while|switch|catch|else\s+if|using|lock|fixed)\b/.test(bare)) return false;
      if (/^(async\s+)?function\b/.test(bare)) return false;
      const sig = bare.replace(/^((public|private|protected|internal|static|final|abstract|async|inline|virtual|override|const|unsigned|signed|long|short|extern)\s+)+/, '');
      const sm = sig.match(/^([\w$:<>\[\],\s*&]+?)\s+[*&]?\s*([\w$:~]+)\s*\((.*)\)\s*(const)?$/);
      if (sm && !/^(return|else|new|delete|throw|await|case|cout|yield)\b/.test(sig)) {
        const ps = sm[3].trim();
        if (!ps || ps === 'void' || splitTop(ps).every(p => /\S\s+[*&]?\s*[\w$]+(\s*\[\s*\])?(\s*=.*)?$/.test(p.trim()) || /[*&]\s*[\w$]+$/.test(p.trim()))) return false;
      }
      if (/^[\w$]+\s*\([^()]*\)$/.test(bare) && lang === 'cpp' && /^[A-Z~]/.test(bare)) return false; // konstruktor
      if (ctorHead(cm, lineNo, bare, lang)) return false;
    }
    // unutar ( [ ili inicijalizacijske liste { … } nema ;
    const src = stripCode(cm.getRange({ line: 0, ch: 0 }, { line: lineNo, ch: 0 }), false);
    const st = [];
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if ('([{'.includes(c)) st.push(i); else if (')]}'.includes(c)) st.pop();
    }
    if (st.length) {
      const i = st[st.length - 1], c = src[i];
      if (c !== '{') return false;
      const pre = src.slice(0, i).trimEnd();
      if (/[=,(\[{]$/.test(pre) || /\breturn$/.test(pre) || /\]$/.test(pre) || /\benum\b[^;{}]*$/.test(pre)) return false;
    }
    return true;
  }

  // zaglavlje konstruktora ili destruktora u tijelu klase (i s popisom : a(x), b(y))
  function ctorHead(cm, ln, t, lang) {
    if (lang === 'js') return /^constructor\s*\(.*\)$/.test(t);
    if (!/^(?:cpp|cs|java|ps)$/.test(lang) || !/\)$/.test(t)) return false;
    if (lang === 'ps') return /^(?:(?:javni|privatni|zaštićeni|virtualni)\s+)*(?:konstruktor|destruktor)\s*\(/iu.test(t);
    const k = classAt(cm, ln, lang), m = /^(?:(?:public|private|protected|internal|explicit|virtual)\s+)*(~?)([\p{L}_][\p{L}\p{N}_]*)\s*\(/u.exec(t);
    return !!k && !!m && m[2] === k.name;
  }
  // redak: razmaci oko binarnih operatora i, ako treba, ; na kraju
  function finishLine(cm, ln, lang) {
    const line = cm.getLine(ln);
    const toks = cm.getLineTokens(ln);
    const firstTok = toks.find(t => t.string.trim());
    if (!firstTok || /comment/.test(firstTok.type || '')) return false;
    if (/string/.test((toks[toks.length - 1] || {}).type || '') && /^`/.test(firstTok.string)) return false;
    const body = line.replace(/\s+$/, '');
    let s = body;
    try { s = formatCode(s, lang); } catch (e) { return false; }
    if (needsSemi(cm, ln, s, lang)) {
      const { T } = tokenize(s, lang), ci = T.findIndex(t => t.k === 'cmt');
      if (ci < 0) s += ';';
      else { const lead = (s.match(/^\s*/) || [''])[0]; s = lead + T.slice(0, ci).map((t, i) => (i ? t.ws : '') + t.t).join('') + '; ' + T[ci].t; }
    }
    if (s !== line && !(cm.getCursor().line === ln && cm.getCursor().ch < body.length && s === body)) cm.replaceRange(s, { line: ln, ch: 0 }, { line: ln, ch: line.length }, '+zbfmt');
    return true;
  }
  // upisan ; na kraju naredbe (ne u zagradama for petlje, tekstu ni komentaru): razmaci kao kod Entera
  function semiFormat(cm, lang) {
    if (cm.somethingSelected() || cm.listSelections().length > 1) return;
    const cur = cm.getCursor(), line = cm.getLine(cur.line), before = line.slice(0, cur.ch);
    if (before.slice(-1) !== ';' || /^\s*;$/.test(before)) return;
    let d = 0, at = 0;
    for (const t of cm.getLineTokens(cur.line)) {
      const ty = t.type || ''; if (t.start >= cur.ch) break;
      if (/string|comment/.test(ty)) { if (t.end >= cur.ch) return; continue; }
      for (const c of t.string) if ('(['.includes(c)) d++; else if (')]'.includes(c)) d--;
    }
    if (d > 0) return;
    // nastavak zaglavlja for petlje iz prethodnih redaka
    for (let l = cur.line - 1, n = 0; l >= 0 && n < 8; l--, n++) { const p = cm.getLine(l).replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\/\/.*$/g, ''); if (/[;{}]\s*$/.test(p) && !/\bfor\s*\(/.test(p)) break; if (/\bfor\s*\([^)]*$/.test(p)) return; }
    let s; try { s = formatCode(line, lang); } catch (e) { return; }
    if (s === line || s.replace(/\s+/g, '') !== line.replace(/\s+/g, '')) return;
    // mijenjaju se samo razmaci, pa oznake predloška i kursor ostaju na mjestu
    const ed = []; let i = 0, j = 0, k = -1; const nb = before.replace(/\s+/g, '').length;
    for (let n = 0; i < line.length || j < s.length; n++) {
      const a = i, b = j; while (i < line.length && /\s/.test(line[i])) i++; while (j < s.length && /\s/.test(s[j])) j++;
      if (n && line.slice(a, i) !== s.slice(b, j) && i < line.length) ed.push([a, i, s.slice(b, j)]);
      if (i < line.length) { i++; j++; } if (n + 1 === nb) k = j; if (i >= line.length) break;
    }
    if (!ed.length) return;
    cm.operation(() => {
      for (const [a, b, t] of ed.reverse()) cm.replaceRange(t, { line: cur.line, ch: a }, { line: cur.line, ch: b }, '+zbfmt');
      const lead = line.match(/^\s*/)[0].length - s.match(/^\s*/)[0].length; cm.setCursor({ line: cur.line, ch: k + lead });
    });
  }
  function fixLine(cm, lang) {
    const cur = cm.getCursor(), line = cm.getLine(cur.line);
    if (line.slice(cur.ch).trim()) return false;
    const r = finishLine(cm, cur.line, lang);
    cm.setCursor({ line: cur.line, ch: cm.getLine(cur.line).length });
    return r;
  }


  // upisan public:, private: ili protected: u C++ klasi: uvlaka kao kod prethodnog modifikatora, inače klasa + 4
  function specIndent(cm, lang) {
    if (lang !== 'cpp') return;
    const ln = cm.getCursor().line, l = cm.getLine(ln), m = /^([ \t]*)(?:public|private|protected)\s*:\s*$/.exec(l); if (!m) return;
    const k = classAt(cm, ln, lang); if (!k) return;
    const w = k.spec !== null ? k.spec : k.ind + ' '.repeat(cm.getOption('indentUnit'));
    if (w !== m[1]) cm.replaceRange(w, { line: ln, ch: 0 }, { line: ln, ch: m[1].length }, '+zbfmt');
  }

  /* ---------- povezivanje s editorom ---------- */
  function attach(cm, getLang) {
    ensureBox();
    // navodnik ili zagrada preko označenog ? : prvo se briše ?, zatim se umeće običan par ("" ili ()), bez omatanja oznake
    const pairKey = c => {
      if (c.getSelections().length === 1 && isPh(c)) c.replaceSelection('', 'end', '+zbph');
      return CodeMirror.Pass;
    };
    cm.addKeyMap({
      "'\"'": pairKey, "'\''": pairKey, "'`'": pairKey, "'('": pairKey, "'['": pairKey, "'{'": pairKey,
      Tab: c => {
        if (state && state.cm === c && !box.hidden) {
          const it = state.items[state.sel];
          // točno upisana riječ: Tab ide na sljedeće mjesto ?
          if (it && !it.snip && it.text === state.prefix && !after(it, state.lang)) { hide(); return jump(c, getLang()) ? undefined : CodeMirror.Pass; }
          // u predlošku: jedno upisano slovo je novo ime (npr. parametar b), Tab ide dalje osim ako je prijedlog odabran strelicama
          if (!state.nav && state.kind !== 'mem' && state.prefix.length < 2 && inTemplate(c)) { hide(); if (jump(c, getLang())) return; return CodeMirror.Pass; }
          if (inTemplate(c) && whole()) { hide(); if (jump(c, getLang())) return; return CodeMirror.Pass; }
          accept(c); return;
        }
        if (!c.somethingSelected() || isPh(c)) { if (jump(c, getLang())) return; }
        return CodeMirror.Pass;
      },
      Up: c => { if (!state || state.cm !== c || box.hidden) return CodeMirror.Pass; state.nav = true; state.sel = (state.sel - 1 + state.items.length) % state.items.length; render(); },
      Down: c => { if (!state || state.cm !== c || box.hidden) return CodeMirror.Pass; state.nav = true; state.sel = (state.sel + 1) % state.items.length; render(); },
      Esc: c => { if (!state || state.cm !== c || box.hidden) return CodeMirror.Pass; hide(); },
      // Enter prihvaća prijedlog kao i Tab; kad je riječ već cijela upisana, prelazi u novi redak
      Enter: c => {
        if (!state || state.cm !== c || box.hidden) { tplEnd(c); setTimeout(() => addFroms(c, getLang()), 0); return CodeMirror.Pass; }
        const it = state.items[state.sel];
        if (!it || whole() || (!it.snip && it.text.trim() === state.prefix && !after(it, state.lang).trim()) || (it.kind === CMT && it.text.trim() === state.prefix)) { hide(); tplEnd(c); setTimeout(() => addFroms(c, getLang()), 0); return CodeMirror.Pass; }
        accept(c);
      }
    });
    // upis tik ispred mjesta predloška (?) ili tik iza njega: mjesto se zamjenjuje upisanim
    cm.on('beforeChange', (c, ch) => {
      if (ch.canceled || !ch.update || !/^(\+input|\*compose|paste)$/.test(ch.origin || '') || CodeMirror.cmpPos(ch.from, ch.to) || !(c._zph || []).length) return;
      const t = ch.text.join('\n'), before = /^[\p{L}\p{N}_"'(\[{!&*~<.#+-]/u.test(t), aft = /^[\p{L}\p{N}_"'(]/u.test(t); if (!before) return;
      for (const m of c._zph) {
        const r = m.find(); if (!r || r.from.line !== ch.from.line || c.getRange(r.from, r.to) !== (m.zph || '?')) continue;
        if (r.from.ch === ch.from.ch || (aft && (m.zph || '?') === '?' && r.to.ch === ch.from.ch)) { ch.update(r.from, r.to, ch.text); return; }
      }
    });
    cm.on('inputRead', (c, ch) => {
      const t = ch.text.join('\n');
      if (/;$/.test(t) && !t.includes('\n') && (ch.origin === '+input' || ch.origin === '*compose')) { hide(); if (ch.origin === '+input') semiFormat(c, getLang()); else setTimeout(() => semiFormat(c, getLang()), 0); return; }
      // mobitel: tipkovnica šalje cijelu riječ odjednom (kompozicija), ne slovo po slovo
      if ((ch.origin === '+input' || ch.origin === '*compose') && t.length > 1 && !t.includes('\n') && (LET.test(t.slice(-1)) || /(\.|->|::)$/.test(t))) { update(c, getLang(), true); return; }
      if (t === ':' && ch.origin === '+input') specIndent(c, getLang());
      if (ch.origin !== '+input' || t.length !== 1) { if (state && state.cm === c) update(c, getLang()); return; }
      const lang = getLang();
      if (((t === ' ' || t === '-') && state && state.cm === c)) { update(c, lang); return; }
      if (LET.test(t) || t === '#' || (t === '/' && lang !== 'py') || t === '.' || (t === ':' && /^(?:cpp|ps)$/.test(lang) && /[\p{L}\p{N}_>]\s*::$/u.test(c.getLine(c.getCursor().line).slice(0, c.getCursor().ch))) || (t === '>' && /->$/.test(c.getLine(c.getCursor().line).slice(0, c.getCursor().ch))) || ((t === '<' || t === '"') && /#\s*include\s*[<"]$/.test(c.getLine(c.getCursor().line).slice(0, c.getCursor().ch)))) update(c, lang, true);
      else hide();
    });
    cm.on('change', (c, ch) => {
      // otvorena zagrada (i kad je zatvorena dodana sama): konstruktori klase
      if (/^[({][)}]?$/.test(ch.text.join('\n')) && !/^(setValue|undo|redo|paste|\+zb)/.test(ch.origin || '') && c.hasFocus()) setTimeout(() => { if (c.hasFocus()) showCtors(c, getLang()); }, 0);
      if (state && state.cm === c && ch.origin === '+delete') update(c, getLang());
      // kompozicija na mobitelu: riječ se mijenja u mjestu (i brisanjem slova)
      else if (ch.origin === '*compose' && c.hasFocus()) { const t = ch.text.join('\n'); if (!t.includes('\n') && (LET.test(t.slice(-1)) || /(\.|->|::)$/.test(t) || (state && state.cm === c))) update(c, getLang(), true); }
    });
    cm.on('cursorActivity', c => {
      if (!state || state.cm !== c) return;
      const cur = c.getCursor();
      if (cur.line !== state.from.line || cur.ch < state.from.ch || c.somethingSelected() || c.getRange(state.from, cur) !== state.prefix) hide();
    });
    cm.on('blur', c => { if (state && state.cm === c) hide(); });
  }

  window.ZComplete = { popTop, missing, withLibs, addFroms, insideFn, newName, attach, fixLine, finishLine, formatCode, needsSemi, classAt, ctorHead, snippets, declsOf, hide, isOpen: () => !!state && box && !box.hidden };
})();
