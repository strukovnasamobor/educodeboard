// Izrađuje public/sw.js: popis datoteka i oznaka verzije (računa se iz njihova sadržaja).
// Pokreni nakon svake promjene u mapi public:  node tools/sw.js   (GitHub Action to radi sam)
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const root = path.join(__dirname, '..', 'public');
const walk = d => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap(e => (e.name.startsWith('.') ? [] : e.isDirectory() ? walk(d + e.name + '/') : [d + e.name]));
const all = walk('').filter(f => f !== 'sw.js' && !f.startsWith('images/') && !f.endsWith('license.txt')).sort();
const hash = L => { const h = createHash('sha256'); for (const f of L) h.update(f + '\0').update(fs.readFileSync(path.join(root, f))); return h.digest('hex').slice(0, 12); };
const py = all.filter(f => f.startsWith('py/')), app = all.filter(f => !f.startsWith('py/'));
const body = fs.readFileSync(path.join(__dirname, 'sw.tpl.js'), 'utf8');
fs.writeFileSync(path.join(root, 'sw.js'), body.replace("'%APP%'", JSON.stringify('ecb-' + hash([...app]) + '-' + createHash('sha256').update(body).digest('hex').slice(0, 6))).replace("'%PY%'", JSON.stringify('ecb-py-' + hash(py))).replace("'%FILES%'", JSON.stringify(app)));
console.log(app.length + ' datoteka + ' + py.length + ' za Python');
