// Descobre a duração dos vídeos com o ffprobe e guarda no banco.
const { execFile } = require('child_process');
const banco = require('./banco');

const VIDEO_OU_AUDIO = /\.(mp4|m4v|mov|webm|mkv|ts|avi|wmv|flv|mp3|m4a)$/i;

// devolve os segundos, ou 0 se não conseguir medir
function medir(arquivo) {
  const argumentos = [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'csv=p=0',
    arquivo,
  ];

  return new Promise(resolver => {
    execFile('ffprobe', argumentos, (erro, saida) => {
      if (erro) {
        resolver(0);
        return;
      }
      resolver(parseFloat(saida) || 0);
    });
  });
}

async function duracoes(arquivos) {
  const fila = arquivos.filter(arquivo => VIDEO_OU_AUDIO.test(arquivo));
  const resultado = {};

  async function trabalhar() {
    while (fila.length > 0) {
      const arquivo = fila.pop();
      const segundos = banco.lerDuracao(arquivo) || await medir(arquivo);

      resultado[arquivo] = segundos;
      if (segundos) {
        banco.gravarDuracao(arquivo, segundos);
      }
    }
  }

  // quatro trabalhadores dividem a mesma fila, para medir vários arquivos ao mesmo tempo
  await Promise.all([trabalhar(), trabalhar(), trabalhar(), trabalhar()]);
  return resultado;
}

module.exports = { duracoes };
