// Ponto de partida: liga o servidor.
// "node server.js" usa o Studia no navegador; electron/principal.js usa em uma janela própria.
const http = require('http');
const atender = require('./servidor/rotas');

const PORTA = 3000;

function tratarErro(erro, res) {
  console.error(erro);
  if (!res.headersSent) {
    res.writeHead(400);
  }
  res.end();
}

// só atende quem chamou por localhost, para outros sites não conseguirem usar o servidor
function veioDoComputador(req) {
  const porta = req.socket.localPort;
  return [`localhost:${porta}`, `127.0.0.1:${porta}`].includes(req.headers.host);
}

function receberPedido(req, res) {
  if (!veioDoComputador(req)) {
    res.writeHead(403).end();
    return;
  }

  atender(req, res).catch(erro => tratarErro(erro, res));
}

// Promessa com a porta usada. Com a porta 0, o sistema escolhe uma que esteja livre.
function ligar(porta) {
  const servidor = http.createServer(receberPedido);

  return new Promise((resolver, rejeitar) => {
    servidor.once('error', rejeitar);
    servidor.listen(porta, '127.0.0.1', () => resolver(servidor.address().port));
  });
}

async function ligarNoTerminal() {
  try {
    const porta = await ligar(PORTA);
    console.log(`Abra http://localhost:${porta}`);
  } catch (erro) {
    if (erro.code !== 'EADDRINUSE') {
      throw erro;
    }
    console.error(`A porta ${PORTA} já está em uso. O Studia já está ligado em outro terminal?`);
    process.exitCode = 1;
  }
}

// falso quando este arquivo é carregado pelo Electron
if (require.main === module) {
  ligarNoTerminal();
}

module.exports = { ligar };
