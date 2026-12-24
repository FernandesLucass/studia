// Roda o ffprobe e o ffmpeg, e encerra os que ainda estiverem rodando quando o Studia fecha.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

const SAIDA_MAXIMA = 10 * 1024 * 1024; // 10 MB

const rodando = new Set();

// O instalador do Windows leva o ffmpeg junto, em resources/ffmpeg.
// Nos outros casos, usa o que está instalado no sistema.
function encontrarPrograma(programa) {
  if (process.platform === 'win32' && process.resourcesPath) {
    const embutido = path.join(process.resourcesPath, 'ffmpeg', programa + '.exe');
    if (fs.existsSync(embutido)) {
      return embutido;
    }
  }
  return programa;
}

// chama aoTerminar(erro, saida) no fim
function rodar(programa, argumentos, aoTerminar) {
  const opcoes = {
    maxBuffer: SAIDA_MAXIMA,
    windowsHide: true, // sem isto, uma janela preta piscaria no Windows
  };

  const processo = execFile(encontrarPrograma(programa), argumentos, opcoes, (erro, saida) => {
    rodando.delete(processo);
    aoTerminar(erro, saida);
  });

  rodando.add(processo);
  return processo;
}

// sem isto, eles continuariam lendo o disco depois de o Studia fechar
function encerrarTodos() {
  for (const processo of rodando) {
    processo.kill('SIGKILL');
  }
}

process.on('exit', encerrarTodos);

module.exports = { rodar };
