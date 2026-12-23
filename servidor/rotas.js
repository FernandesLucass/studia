// Os endereços que o navegador pode chamar.
const path = require('path'), os = require('os'), fs = require('fs');
const banco = require('./banco');
const { escanear, subpastas, enviar } = require('./arquivos');
const { paraMp4 } = require('./converter');
const { duracoes } = require('./duracoes');
const { escolherPasta } = require('./seletor');
const manutencao = require('./manutencao');
const PUBLICO = path.join(__dirname, '..', 'public');
const dentro = (raiz, alvo) => alvo.startsWith(path.join(raiz, path.sep));
const json = (res, obj) => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(obj));
const negar = res => res.writeHead(403).end();

async function corpo(req) {
  if (req.headers['content-type'] !== 'application/json') throw new Error('tipo inválido');
  req.setEncoding('utf8');
  let t = ''; for await (const c of req) t += c;
  return JSON.parse(t);
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://localhost'), p = url.searchParams.get('p'), rota = req.method + ' ' + url.pathname;

  if (rota === 'GET /api/biblioteca')
    return json(res, { progresso: banco.progresso(), cursos: banco.cursos().map(pasta => ({ pasta, arquivos: escanear(pasta) })) });
  if (rota === 'GET /api/pastas') {
    const atual = path.resolve(p || os.homedir());
    return json(res, { atual, acima: path.dirname(atual), pastas: subpastas(atual) });
  }
  if (rota === 'POST /api/escolher-pasta') { await corpo(req); return json(res, await escolherPasta()); }
  if (rota === 'POST /api/cursos') {
    const { pasta, remover } = await corpo(req);
    if (remover) banco.remover(pasta);
    else if (fs.statSync(pasta).isDirectory()) banco.adicionar(path.resolve(pasta));
    return json(res, {});
  }
  if (rota === 'POST /api/progresso') {
    const { chave, valor } = await corpo(req);
    banco.registrarVista(chave, !!valor.visto);
    banco.salvarProgresso(chave, valor); return json(res, {});
  }
  if (rota === 'GET /api/estudo') return json(res, banco.estudo());
  if (rota === 'POST /api/estudo') {
    const { chave, segundos } = await corpo(req);
    banco.somarEstudo(chave, segundos); return json(res, {});
  }
  if (rota === 'GET /api/sobre') return json(res, manutencao.sobre());
  if (rota === 'GET /api/copia') return manutencao.copia(res);
  if (rota === 'POST /api/restaurar') return json(res, await manutencao.restaurar(req));
  if (rota === 'POST /api/mostrar-banco') { await corpo(req); manutencao.mostrarBanco(); return json(res, {}); }
  if (rota === 'POST /api/apagar-tudo') {
    if ((await corpo(req)).frase !== 'apagar tudo') return negar(res);
    manutencao.apagarTudo(); return json(res, {});
  }
  if (rota === 'POST /api/reiniciar') {
    const { pasta } = await corpo(req);
    if (!banco.cursos().includes(pasta)) return negar(res);
    banco.reiniciar(pasta); return json(res, {});
  }
  if (rota === 'GET /api/duracoes')
    return banco.cursos().includes(p) ? json(res, await duracoes(escanear(p))) : negar(res);
  if (rota === 'GET /api/notas') return json(res, p ? banco.ler(p) : banco.todas());
  if (rota === 'POST /api/notas') {
    const { chave, nota, apagar } = await corpo(req);
    if (apagar) banco.apagarNota(apagar); else banco.salvarNota(chave, nota);
    return json(res, {});
  }
  if (url.pathname === '/api/capa') {
    if (!banco.curso(p || '')) return res.writeHead(404).end();
    const arq = banco.arquivoCapa(p);
    if (req.method !== 'POST') {
      // o endereço muda (v=...) quando a capa é trocada, então o navegador pode guardar a imagem
      if (url.searchParams.get('v') && fs.existsSync(arq)) res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      return enviar(req, res, arq);
    }
    const { imagem } = await corpo(req);
    fs.mkdirSync(path.dirname(arq), { recursive: true });
    fs.writeFileSync(arq, Buffer.from(imagem.split(',')[1], 'base64'));
    return json(res, {});
  }
  if (url.pathname === '/arquivo') {
    const alvo = path.resolve(p || '');
    if (!banco.cursos().some(c => dentro(c, alvo))) return negar(res);
    return enviar(req, res, /\.ts$/i.test(alvo) ? await paraMp4(alvo) : alvo);
  }
  const alvo = path.join(PUBLICO, url.pathname === '/' ? 'index.html' : url.pathname);
  dentro(PUBLICO, alvo) ? enviar(req, res, alvo) : negar(res);
};
