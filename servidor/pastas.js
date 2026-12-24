// Onde ficam os dados do app: banco, capas e vídeos convertidos.
const fs = require('fs');
const os = require('os');
const path = require('path');

const PASTA_DO_CODIGO = path.join(__dirname, '..');

// a pasta em que cada sistema guarda os dados dos programas
function pastaDoSistema() {
  const inicio = os.homedir();

  if (process.platform === 'win32') {
    const base = process.env.APPDATA || path.join(inicio, 'AppData', 'Roaming');
    return path.join(base, 'Studia');
  }
  if (process.platform === 'darwin') {
    return path.join(inicio, 'Library', 'Application Support', 'Studia');
  }

  const base = process.env.XDG_DATA_HOME || path.join(inicio, '.local', 'share');
  return path.join(base, 'studia');
}

// antes, os dados ficavam junto com o código; quem já usa assim continua com os dados no lugar
function temDadosNoCodigo() {
  return ['studia.db', 'dados.json']
    .some(nome => fs.existsSync(path.join(PASTA_DO_CODIGO, nome)));
}

function escolherPastaDosDados() {
  // para testar sem mexer nos dados de verdade: STUDIA_DADOS=/tmp/teste node server.js
  if (process.env.STUDIA_DADOS) {
    return path.resolve(process.env.STUDIA_DADOS);
  }
  if (temDadosNoCodigo()) {
    return PASTA_DO_CODIGO;
  }
  // fora da pasta do código, uma atualização do app não apaga os dados
  return pastaDoSistema();
}

const DADOS = escolherPastaDosDados();
fs.mkdirSync(DADOS, { recursive: true });

module.exports = { DADOS };
