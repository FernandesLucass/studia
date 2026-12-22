// Guarda a lista de cursos e o progresso em dados.json.
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..');
const ARQ = path.join(raiz, 'dados.json'), ANTIGO = path.join(raiz, 'progresso.json');
let dados = { cursos: [], progresso: {} };
if (fs.existsSync(ARQ)) dados = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
else if (fs.existsSync(ANTIGO)) // aproveita o progresso da primeira versão
  for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(ANTIGO, 'utf8'))))
    dados.progresso[path.join('/mnt/Cursos', k)] = v;
const gravar = () => { fs.writeFileSync(ARQ + '.tmp', JSON.stringify(dados, null, 2)); fs.renameSync(ARQ + '.tmp', ARQ); };
module.exports = { dados, gravar };
