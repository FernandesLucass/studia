// Reembala .ts em .mp4 e guarda em cache/
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFile } = require('child_process');
const CACHE = path.join(__dirname, '..', 'cache');
const emAndamento = new Map();

function paraMp4(origem) {
  const st = fs.statSync(origem);
  const nome = crypto.createHash('sha1').update(origem + st.size + st.mtimeMs).digest('hex');
  const destino = path.join(CACHE, nome + '.mp4');
  if (fs.existsSync(destino)) return Promise.resolve(destino);
  if (!emAndamento.has(destino)) {
    fs.mkdirSync(CACHE, { recursive: true });
    const parcial = destino + '.parcial.mp4';
    const args = ['-v', 'error', '-y', '-i', origem, '-map', '0:v:0?', '-map', '0:a:0?',
      '-c', 'copy', '-movflags', '+faststart', parcial];
    const tarefa = new Promise((ok, falha) => execFile('ffmpeg', args, { maxBuffer: 1e7 }, erro => {
      if (erro) return falha(erro);
      fs.renameSync(parcial, destino);
      ok(destino);
    })).finally(() => emAndamento.delete(destino));
    emAndamento.set(destino, tarefa);
  }
  return emAndamento.get(destino);
}
module.exports = { paraMp4 };