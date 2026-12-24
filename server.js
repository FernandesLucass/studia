// Ponto de partida: liga o servidor.
const http = require('http');
const atender = require('./servidor/rotas');

const PORTA = 3000;
const HOSTS_PERMITIDOS = [`localhost:${PORTA}`, `127.0.0.1:${PORTA}`];

function tratarErro(erro, res) {
  console.error(erro);
  if (!res.headersSent) {
    res.writeHead(400);
  }
  res.end();
}

function receberPedido(req, res) {
  if (!HOSTS_PERMITIDOS.includes(req.headers.host)) {
    res.writeHead(403).end();
    return;
  }

  atender(req, res).catch(erro => tratarErro(erro, res));
}

const servidor = http.createServer(receberPedido);

servidor.listen(PORTA, '127.0.0.1', () => {
  console.log(`Abra http://localhost:${PORTA}`);
});
