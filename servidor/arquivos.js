// Tudo que lê o disco.
const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream');
const { comBarras } = require('./caminhos');

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};
const TIPO_DESCONHECIDO = 'application/octet-stream';

// os que o Studia sabe abrir
const MIDIA = /\.(mp4|m4v|mov|webm|mkv|ts|avi|wmv|flv|mp3|m4a|pdf|png|jpe?g|gif|webp)$/i;

// o Windows cria estes sozinho dentro das pastas
const ARQUIVOS_DO_SISTEMA = /^(thumbs\.db|desktop\.ini)$/i;

// cursos de programação têm milhares de arquivos nesta pasta, e nenhum é aula
const PASTA_IGNORADA = 'node_modules';

// ---------- pastas ----------

// itens de uma pasta, sem os ocultos e sem a node_modules
function listar(pasta) {
  try {
    const itens = fs.readdirSync(pasta, { withFileTypes: true });
    return itens.filter(item => !item.name.startsWith('.') && item.name !== PASTA_IGNORADA);
  } catch (erro) {
    console.warn('Não consegui ler', pasta, erro.code);
    return [];
  }
}

// caminhos de todos os arquivos da pasta e das subpastas
function escanear(pasta) {
  return listar(pasta).flatMap(item => {
    const caminho = comBarras(path.join(pasta, item.name));

    if (item.isDirectory()) {
      return escanear(caminho);
    }
    if (ARQUIVOS_DO_SISTEMA.test(item.name)) {
      return [];
    }
    return [caminho];
  });
}

// O conteúdo de um curso:
//   arquivos: os que abrem no Studia, em todas as pastas
//   outros: os que não abrem, como .zip
//   pastas: só as que estão na raiz do curso, mesmo as vazias
function lerCurso(pasta) {
  const todos = escanear(pasta);

  return {
    arquivos: todos.filter(arquivo => MIDIA.test(arquivo)),
    outros: todos.filter(arquivo => !MIDIA.test(arquivo)),
    pastas: subpastas(pasta),
  };
}

function subpastas(pasta) {
  const nomes = listar(pasta)
    .filter(item => item.isDirectory())
    .map(item => item.name);

  // numeric: faz "Aula 2" vir antes de "Aula 10"
  return nomes.sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }));
}

// ---------- envio de arquivos ----------

// Lê o cabeçalho Range (ex.: "bytes=100-200"), que pede só um pedaço do arquivo.
// Devolve null quando o navegador quer o arquivo inteiro.
function lerIntervalo(cabecalho, tamanho) {
  const partes = /bytes=(\d*)-(\d*)/.exec(cabecalho || '');
  if (!partes) {
    return null;
  }

  const [, primeiro, segundo] = partes;
  const ultimoByte = tamanho - 1;

  if (primeiro && segundo) {
    return { inicio: Number(primeiro), fim: Math.min(Number(segundo), ultimoByte) };
  }
  if (primeiro) {
    return { inicio: Number(primeiro), fim: ultimoByte };
  }
  if (segundo) {
    // "bytes=-500" pede os últimos 500 bytes
    return { inicio: Math.max(0, tamanho - Number(segundo)), fim: ultimoByte };
  }
  return null;
}

function enviarConteudo(req, res, arquivo, tamanho) {
  const extensao = path.extname(arquivo).toLowerCase();
  const cabecalhos = {
    'Content-Type': TIPOS[extensao] || TIPO_DESCONHECIDO,
    'Accept-Ranges': 'bytes',
  };
  let status = 200;
  let inicio = 0;
  let fim = tamanho - 1;

  // pedaço do arquivo: permite pular no vídeo
  const intervalo = lerIntervalo(req.headers.range, tamanho);
  if (intervalo) {
    inicio = intervalo.inicio;
    fim = intervalo.fim;

    if (inicio > fim) {
      res.writeHead(416).end();
      return;
    }
    status = 206;
    cabecalhos['Content-Range'] = `bytes ${inicio}-${fim}/${tamanho}`;
  }

  cabecalhos['Content-Length'] = Math.max(0, fim - inicio + 1);
  res.writeHead(status, cabecalhos);

  if (tamanho === 0) {
    res.end();
    return;
  }

  // a função vazia ignora o erro que acontece quando o navegador desiste no meio do envio
  pipeline(fs.createReadStream(arquivo, { start: inicio, end: fim }), res, () => {});
}

function enviar(req, res, arquivo) {
  fs.stat(arquivo, (erro, informacoes) => {
    if (erro || !informacoes.isFile()) {
      res.writeHead(404).end('Não encontrado');
      return;
    }
    enviarConteudo(req, res, arquivo, informacoes.size);
  });
}

module.exports = { lerCurso, subpastas, enviar };
