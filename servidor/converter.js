// Reembala .ts em .mp4 e guarda em cache/
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { DADOS } = require('./pastas');

const CACHE = path.join(DADOS, 'cache');

// destino -> promessa da conversão, para não converter o mesmo vídeo duas vezes ao mesmo tempo
const emAndamento = new Map();

// o nome muda se o vídeo original mudar de tamanho ou de data
function caminhoNoCache(origem) {
  const informacoes = fs.statSync(origem);
  const identificacao = origem + informacoes.size + informacoes.mtimeMs;
  const nome = crypto.createHash('sha1').update(identificacao).digest('hex');
  return path.join(CACHE, nome + '.mp4');
}

function converter(origem, destino) {
  // só recebe o nome definitivo no fim, para o cache nunca ter um vídeo pela metade
  const parcial = destino + '.parcial.mp4';
  const argumentos = [
    '-v', 'error',
    '-y',
    '-i', origem,
    '-map', '0:v:0?',
    '-map', '0:a:0?',
    '-c', 'copy',
    '-movflags', '+faststart',
    parcial,
  ];

  return new Promise((resolver, rejeitar) => {
    execFile('ffmpeg', argumentos, { maxBuffer: 1e7 }, erro => {
      if (erro) {
        rejeitar(erro);
        return;
      }
      fs.renameSync(parcial, destino);
      resolver(destino);
    });
  });
}

// devolve uma promessa com o caminho do .mp4
function paraMp4(origem) {
  const destino = caminhoNoCache(origem);

  if (fs.existsSync(destino)) {
    return Promise.resolve(destino);
  }

  if (!emAndamento.has(destino)) {
    fs.mkdirSync(CACHE, { recursive: true });
    const tarefa = converter(origem, destino).finally(() => emAndamento.delete(destino));
    emAndamento.set(destino, tarefa);
  }
  return emAndamento.get(destino);
}

module.exports = { paraMp4 };
