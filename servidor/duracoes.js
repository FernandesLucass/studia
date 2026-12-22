// Descobre a duração dos vídeos com o ffprobe e guarda em duracoes.json
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const ARQ = path.join(__dirname, '..', 'duracoes.json');
const cache = fs.existsSync(ARQ) ? JSON.parse(fs.readFileSync(ARQ, 'utf8')) : {};
const medir = arquivo => new Promise(ok => execFile('ffprobe',
  ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', arquivo],
  (erro, saida) => ok(erro ? 0 : parseFloat(saida) || 0)));

async function duracoes(arquivos) {
  const fila = arquivos.filter(a => /\.(mp4|m4v|mov|webm|mkv|ts|avi|wmv|flv|mp3|m4a)$/i.test(a));
  const resultado = {};
  const trabalhar = async () => {
    for (let a; (a = fila.pop());) resultado[a] = cache[a] ||= await medir(a);
  };
  await Promise.all([trabalhar(), trabalhar(), trabalhar(), trabalhar()]);
  fs.writeFileSync(ARQ, JSON.stringify(cache));
  return resultado;
}
module.exports = { duracoes };