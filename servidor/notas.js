// Comentários em arquivo próprio, com cópia de segurança.
const fs = require('fs'), path = require('path');
const { dados } = require('./dados');
const ARQ = path.join(__dirname, '..', 'notas.json');
const BACKUP = path.join(__dirname, '..', 'notas.backup.json');

const gravar = () => {
  if (fs.existsSync(ARQ)) fs.copyFileSync(ARQ, BACKUP);
  fs.writeFileSync(ARQ + '.tmp', JSON.stringify(notas, null, 2));
  fs.renameSync(ARQ + '.tmp', ARQ);
};

let notas = {};
if (fs.existsSync(ARQ)) notas = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
else { // primeira vez: copia os comentários antigos
  for (const [k, v] of Object.entries(dados.progresso))
    if (v.notas?.length) notas[k] = v.notas;
  gravar();
}

const novoId = () => require('crypto').randomUUID();
let faltava = false;
for (const n of Object.values(notas).flat())
  if (!n.id) { n.id = novoId(); faltava = true; }
if (faltava) gravar();

const ler = k => notas[k] || [];
function salvar(k, { id, t, html }) {
  const lista = (notas[k] ||= []), antiga = lista.find(n => n.id === id);
  if (antiga) { Object.assign(antiga, { t, html, editadaEm: new Date().toISOString() }); delete antiga.txt; }
  else lista.push({ id: novoId(), t, html, criadaEm: new Date().toISOString() });
  lista.sort((a, b) => (a.t ?? -1) - (b.t ?? -1));
  gravar();
}
function apagar(k, id) {
  notas[k] = ler(k).filter(n => n.id !== id);
  gravar();
}
module.exports = { ler, salvar, apagar };
module.exports = { ler, salvar, apagar, todas: () => notas };