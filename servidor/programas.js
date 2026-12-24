// Roda o ffprobe e o ffmpeg, e encerra os que ainda estiverem rodando quando o Studia fecha.
const { execFile } = require('child_process');

const SAIDA_MAXIMA = 10 * 1024 * 1024; // 10 MB

const rodando = new Set();

// chama aoTerminar(erro, saida) no fim
function rodar(programa, argumentos, aoTerminar) {
  const opcoes = { maxBuffer: SAIDA_MAXIMA };

  const processo = execFile(programa, argumentos, opcoes, (erro, saida) => {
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
