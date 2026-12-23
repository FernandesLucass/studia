// Descobre a duração dos vídeos com o ffprobe e guarda no banco.
const { execFile } = require('child_process');
const banco = require('./banco');
const medir = arquivo => new Promise(ok => execFile('ffprobe',
  ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arquivo],
  (erro, saida) => ok(erro ? 0 : parseFloat(saida) || 0)));

async function duracoes(arquivos) {
  const fila = arquivos.filter(a => /\.(mp4|m4v|mov|webm|mkv|ts|avi|wmv|flv|mp3|m4a)$/i.test(a));
  const resultado = {};
  const trabalhar = async () => {
    for (let a; (a = fila.pop());) {
      resultado[a] = banco.lerDuracao(a) || await medir(a);
      if (resultado[a]) banco.gravarDuracao(a, resultado[a]);
    }
  };
  await Promise.all([trabalhar(), trabalhar(), trabalhar(), trabalhar()]);
  return resultado;
}
module.exports = { duracoes };
