// Usado pela tela de configurações: informações, cópia de segurança e apagar tudo.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { pathToFileURL } = require('url');
const banco = require('./banco');
const { DADOS } = require('./pastas');
const { version } = require('../package.json');

const TAMANHO_MAXIMO = 300 * 1024 * 1024; // 300 MB

function sobre() {
  return { versao: version, banco: banco.ARQUIVO };
}

// ---------- mostrar o banco no gerenciador de arquivos ----------

function abrirPrograma(programa, argumentos, aoFalhar) {
  execFile(programa, argumentos, erro => {
    if (erro) {
      aoFalhar(erro);
    }
  });
}

function avisarFalha(erro) {
  console.warn('Não consegui abrir a pasta', erro.message);
}

function mostrarNoLinux() {
  const argumentos = [
    'call',
    '--session',
    '--dest', 'org.freedesktop.FileManager1',
    '--object-path', '/org/freedesktop/FileManager1',
    '--method', 'org.freedesktop.FileManager1.ShowItems',
    JSON.stringify([pathToFileURL(banco.ARQUIVO).href]),
    '',
  ];

  // se não der para selecionar o arquivo, abre só a pasta
  abrirPrograma('gdbus', argumentos, () => {
    abrirPrograma('xdg-open', [DADOS], avisarFalha);
  });
}

// abre o gerenciador de arquivos do sistema com o banco selecionado
function mostrarBanco() {
  if (process.platform === 'win32') {
    // no Windows os erros são ignorados de propósito
    abrirPrograma('explorer', ['/select,' + banco.ARQUIVO], () => {});
  } else if (process.platform === 'darwin') {
    abrirPrograma('open', ['-R', banco.ARQUIVO], avisarFalha);
  } else {
    mostrarNoLinux();
  }
}

// ---------- cópia de segurança ----------

// chama a função com o caminho de um arquivo temporário e apaga esse arquivo no fim
function comTemporario(usar) {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'studia-'));
  try {
    return usar(path.join(pasta, 'copia.db'));
  } finally {
    fs.rmSync(pasta, { recursive: true, force: true });
  }
}

// envia a cópia para o navegador baixar
function copia(res) {
  comTemporario(arquivo => {
    banco.copiar(arquivo);

    const dados = fs.readFileSync(arquivo);
    const dia = new Date().toLocaleDateString('sv-SE'); // AAAA-MM-DD

    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': dados.length,
      'Cache-Control': 'no-store',
      'Content-Disposition': `attachment; filename="studia-${dia}.db"`,
    });
    res.end(dados);
  });
}

// devolve o conteúdo enviado, ou null se passar do tamanho máximo
async function receberArquivo(req) {
  const partes = [];
  let tamanho = 0;

  // lê até o fim mesmo quando passa do limite, mas para de guardar na memória
  for await (const parte of req) {
    tamanho += parte.length;
    if (tamanho <= TAMANHO_MAXIMO) {
      partes.push(parte);
    }
  }

  if (tamanho > TAMANHO_MAXIMO) {
    return null;
  }
  return Buffer.concat(partes);
}

// recebe o arquivo da cópia; devolve { erro } com o motivo, ou null se deu tudo certo
async function restaurar(req) {
  // este tipo impede que outro site envie um arquivo para cá
  if (req.headers['content-type'] !== 'application/octet-stream') {
    throw new Error('tipo inválido');
  }

  const dados = await receberArquivo(req);
  if (!dados) {
    return { erro: 'Este arquivo é grande demais para ser uma cópia do Studia.' };
  }

  return comTemporario(arquivo => {
    fs.writeFileSync(arquivo, dados);

    const erro = banco.problemaNaCopia(arquivo);
    if (!erro) {
      banco.restaurar(arquivo);
    }
    return { erro };
  });
}

// ---------- apagar tudo ----------

// apaga da pasta só os arquivos com nome no formato que o app cria
function limparPasta(nomeDaPasta, formatoDoNome) {
  const pasta = path.join(DADOS, nomeDaPasta);
  if (!fs.existsSync(pasta)) {
    return;
  }

  const nomes = fs.readdirSync(pasta).filter(nome => formatoDoNome.test(nome));
  for (const nome of nomes) {
    fs.rmSync(path.join(pasta, nome), { force: true });
  }
}

// só mexe no que o app criou: banco, capas e vídeos convertidos
function apagarTudo() {
  banco.apagarTudo();
  limparPasta('capas', /^[\da-f]+\.jpg$/);
  limparPasta('cache', /^[\da-f]{40}\.mp4(\.parcial\.mp4)?$/);
}

module.exports = { sobre, mostrarBanco, copia, restaurar, apagarTudo };
