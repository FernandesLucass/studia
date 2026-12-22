// Os endereços que o navegador pode chamar.
const path = require('path'), os = require('os'), fs = require('fs');
const { dados, gravar } = require('./dados');
const { escanear, subpastas, enviar } = require('./arquivos');
const PUBLICO = path.join(__dirname, '..', 'public');
const dentro = (raiz, alvo) => alvo.startsWith(path.join(raiz, path.sep));
const json = (res, obj) => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(obj));
const { paraMp4 } = require('./converter');
const { duracoes } = require('./duracoes');
const notas = require('./notas');
const { escolherPasta } = require('./seletor');

async function corpo(req) {
  if (req.headers['content-type'] !== 'application/json') throw new Error('tipo inválido');
  req.setEncoding('utf8');
  let t = ''; for await (const c of req) t += c;
  return JSON.parse(t);
}

module.exports = async (req, res) => {
  const url = new URL(req.url, 'http://localhost'), p = url.searchParams.get('p'), rota = req.method + ' ' + url.pathname;
  if (rota === 'GET /api/biblioteca')
    return json(res, { progresso: dados.progresso, cursos: dados.cursos.map(pasta => ({ pasta, arquivos: escanear(pasta) })) });
  if (rota === 'GET /api/pastas') {
    const atual = path.resolve(p || os.homedir());
    return json(res, { atual, acima: path.dirname(atual), pastas: subpastas(atual) });
  }
  if (rota === 'POST /api/cursos') {
    const { pasta, remover } = await corpo(req);
    if (remover) dados.cursos = dados.cursos.filter(c => c !== pasta);
    else if (fs.statSync(pasta).isDirectory() && !dados.cursos.includes(pasta)) dados.cursos.push(path.resolve(pasta));
    gravar(); return json(res, {});
  }
  if (rota === 'POST /api/progresso') {
    const { chave, valor } = await corpo(req);
    dados.progresso[chave] = valor; gravar(); return json(res, {});
  }
    if (rota === 'GET /api/duracoes')
    return dados.cursos.includes(p) ? json(res, await duracoes(escanear(p))) : res.writeHead(403).end();
    if (rota === 'GET /api/notas') return json(res, p ? notas.ler(p) : notas.todas());
    if (rota === 'POST /api/notas') {
    const { chave, nota, apagar } = await corpo(req);
    if (apagar) notas.apagar(chave, apagar); else notas.salvar(chave, nota);
    return json(res, {});
  }
    if (url.pathname === '/api/capa') {
    const pastaCapas = path.join(__dirname, '..', 'capas');
    const arq = path.join(pastaCapas, require('crypto').createHash('sha1').update(p || '').digest('hex') + '.jpg');
    if (req.method !== 'POST') return enviar(req, res, arq);
    const { imagem } = await corpo(req);
    fs.mkdirSync(pastaCapas, { recursive: true });
    fs.writeFileSync(arq, Buffer.from(imagem.split(',')[1], 'base64'));
    return json(res, {});
  }
    if (rota === 'POST /api/escolher-pasta') { await corpo(req); return json(res, await escolherPasta()); }
    if (rota === 'POST /api/reiniciar') {
      const { pasta } = await corpo(req);
      if (!dados.cursos.includes(pasta)) return res.writeHead(403).end();
      for (const [k, v] of Object.entries(dados.progresso))
        if (k.startsWith(pasta + path.sep)) Object.assign(v, { visto: false, pos: 0, em: 0 });
      gravar(); return json(res, {});
    }
    if (url.pathname === '/arquivo') {
    const alvo = path.resolve(p || '');
    if (!dados.cursos.some(c => dentro(c, alvo))) return res.writeHead(403).end();
    return enviar(req, res, /\.ts$/i.test(alvo) ? await paraMp4(alvo) : alvo);
  }
  const alvo = path.join(PUBLICO, url.pathname === '/' ? 'index.html' : url.pathname);
  dentro(PUBLICO, alvo) ? enviar(req, res, alvo) : res.writeHead(403).end();
};
