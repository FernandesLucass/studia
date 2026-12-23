// Usado pela tela de configurações: informações, cópia de segurança e apagar tudo.
const fs = require('fs'), os = require('os'), path = require('path');
const { execFile } = require('child_process');
const { pathToFileURL } = require('url');
const banco = require('./banco');
const { version } = require('../package.json');
const RAIZ = path.join(__dirname, '..');

const sobre = () => ({ versao: version, banco: banco.ARQUIVO });

// abre o gerenciador de arquivos do sistema com o banco selecionado
function mostrarBanco() {
  const abrir = (comando, args, reserva) => execFile(comando, args, erro => {
    if (erro && reserva) reserva(); else if (erro && process.platform !== 'win32') console.warn('Não consegui abrir a pasta', erro.message);
  });
  if (process.platform === 'win32') return abrir('explorer', ['/select,' + banco.ARQUIVO]);
  if (process.platform === 'darwin') return abrir('open', ['-R', banco.ARQUIVO]);
  abrir('gdbus', ['call', '--session', '--dest', 'org.freedesktop.FileManager1', '--object-path', '/org/freedesktop/FileManager1',
    '--method', 'org.freedesktop.FileManager1.ShowItems', JSON.stringify([pathToFileURL(banco.ARQUIVO).href]), ''],
  () => abrir('xdg-open', [RAIZ]));
}

// usa um arquivo temporário e apaga no fim
function comTemporario(usar) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'studia-'));
  try { return usar(path.join(pasta, 'copia.db')); }
  finally { fs.rmSync(pasta, { recursive: true, force: true }); }
}

function copia(res) {
  comTemporario(arquivo => {
    banco.copiar(arquivo);
    const dados = fs.readFileSync(arquivo), dia = new Date().toLocaleDateString('sv-SE');
    res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': dados.length,
      'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="studia-${dia}.db"` }).end(dados);
  });
}

const LIMITE = 300 * 1024 * 1024;
// recebe o arquivo da cópia; devolve { erro } quando ele não serve
async function restaurar(req) {
  // este tipo impede que outro site envie um arquivo para cá
  if (req.headers['content-type'] !== 'application/octet-stream') throw new Error('tipo inválido');
  const partes = []; let tamanho = 0;
  for await (const p of req) {
    if ((tamanho += p.length) <= LIMITE) partes.push(p);
  }
  if (tamanho > LIMITE) return { erro: 'Este arquivo é grande demais para ser uma cópia do Studia.' };
  return comTemporario(arquivo => {
    fs.writeFileSync(arquivo, Buffer.concat(partes));
    const erro = banco.problemaNaCopia(arquivo);
    if (!erro) banco.restaurar(arquivo);
    return { erro };
  });
}

// só mexe no que o app criou: banco, capas e vídeos convertidos
function apagarTudo() {
  banco.apagarTudo();
  for (const [pasta, nosso] of [['capas', /^[\da-f]+\.jpg$/], ['cache', /^[\da-f]{40}\.mp4(\.parcial\.mp4)?$/]]) {
    const local = path.join(RAIZ, pasta);
    if (fs.existsSync(local)) for (const nome of fs.readdirSync(local).filter(n => nosso.test(n))) fs.rmSync(path.join(local, nome), { force: true });
  }
}
module.exports = { sobre, mostrarBanco, copia, restaurar, apagarTudo };
