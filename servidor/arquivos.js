// Tudo que lê o disco.
const fs = require('fs'), path = require('path'), { pipeline } = require('stream');
const TIPOS = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.mp4':'video/mp4', '.m4v':'video/mp4', '.mov':'video/mp4', '.webm':'video/webm', '.mkv':'video/webm',
  '.mp3':'audio/mpeg', '.m4a':'audio/mp4', '.pdf':'application/pdf',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.gif':'image/gif', '.webp':'image/webp' };
const MIDIA = /\.(mp4|m4v|mov|webm|mkv|ts|avi|wmv|flv|mp3|m4a|pdf|png|jpe?g|gif|webp)$/i;

function listar(pasta) {
  try { return fs.readdirSync(pasta, { withFileTypes: true }).filter(i => !i.name.startsWith('.')); }
  catch (e) { console.warn('Não consegui ler', pasta, e.code); return []; }
}
const escanear = pasta => listar(pasta).flatMap(i => {
  const p = path.join(pasta, i.name);
  return i.isDirectory() ? escanear(p) : MIDIA.test(i.name) ? [p] : [];
});
const subpastas = pasta => listar(pasta).filter(i => i.isDirectory()).map(i => i.name)
  .sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }));

function enviar(req, res, arquivo) {
  fs.stat(arquivo, (erro, st) => {
    if (erro || !st.isFile()) return res.writeHead(404).end('Não encontrado');
    let ini = 0, fim = st.size - 1, status = 200;
    const h = { 'Content-Type': TIPOS[path.extname(arquivo).toLowerCase()] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
    const r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (r && (r[1] || r[2])) { // pedaço do arquivo: permite pular no vídeo
      if (r[1]) { ini = +r[1]; if (r[2]) fim = Math.min(+r[2], fim); }
      else ini = Math.max(0, st.size - +r[2]);
      if (ini > fim) return res.writeHead(416).end();
      status = 206; h['Content-Range'] = `bytes ${ini}-${fim}/${st.size}`;
    }
    h['Content-Length'] = Math.max(0, fim - ini + 1);
    res.writeHead(status, h);
    if (!st.size) return res.end();
    pipeline(fs.createReadStream(arquivo, { start: ini, end: fim }), res, () => {});
  });
}
module.exports = { escanear, subpastas, enviar };
