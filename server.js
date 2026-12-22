// Ponto de partida: liga o servidor.
const http = require('http');
const rotas = require('./servidor/rotas');
const PORTA = 3000;
http.createServer((req, res) => {
  if (![`localhost:${PORTA}`, `127.0.0.1:${PORTA}`].includes(req.headers.host)) return res.writeHead(403).end();
  rotas(req, res).catch(e => { console.error(e); if (!res.headersSent) res.writeHead(400); res.end(); });
}).listen(PORTA, '127.0.0.1', () => console.log(`Abra http://localhost:${PORTA}`));
