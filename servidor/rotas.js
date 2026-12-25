// Os endereços que o navegador pode chamar.
const fs = require('fs');
const os = require('os');
const path = require('path');
const banco = require('./banco');
const manutencao = require('./manutencao');
const { lerCurso, subpastas, enviar } = require('./arquivos');
const { paraMp4 } = require('./converter');
const { duracoes } = require('./duracoes');
const { procurarAtualizacao } = require('./atualizacoes');
const { escolherPasta } = require('./seletor');
const { comBarras } = require('./caminhos');

const PUBLICO = path.join(__dirname, '..', 'public');
const FRASE_PARA_APAGAR = 'apagar tudo';

// ---------- ajudantes ----------

function responderJson(res, dados) {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(dados));
}

function negar(res) {
  res.writeHead(403).end();
}

// lê o JSON enviado pelo navegador
async function lerCorpo(req) {
  if (req.headers['content-type'] !== 'application/json') {
    throw new Error('tipo inválido');
  }

  req.setEncoding('utf8');
  let texto = '';
  for await (const parte of req) {
    texto += parte;
  }
  return JSON.parse(texto);
}

function estaDentro(pasta, arquivo) {
  // com a barra no fim, "/cursos/js" não vale como começo de "/cursos/json"
  const pastaComBarra = path.join(pasta, path.sep);
  return arquivo.startsWith(pastaComBarra);
}

// ---------- cursos ----------

function buscarBiblioteca(req, res) {
  const progresso = banco.progresso();
  const cursos = banco.cursos().map(pasta => ({ pasta, ...lerCurso(pasta) }));
  responderJson(res, { progresso, cursos, topicos: banco.topicos() });
}

// relê a pasta de um curso só, sem mexer no progresso
function buscarArquivos(req, res, url) {
  const pasta = url.searchParams.get('p');
  if (!banco.cursos().includes(pasta)) {
    negar(res);
    return;
  }

  // dá erro se o disco foi desconectado; sem isto, o curso pareceria vazio
  fs.readdirSync(pasta);
  responderJson(res, lerCurso(pasta));
}

function listarPastas(req, res, url) {
  const atual = path.resolve(url.searchParams.get('p') || os.homedir());
  responderJson(res, {
    atual: comBarras(atual),
    acima: comBarras(path.dirname(atual)),
    pastas: subpastas(atual),
  });
}

async function abrirSeletorDePasta(req, res) {
  await lerCorpo(req); // o conteúdo não importa: serve para checar o content-type
  responderJson(res, await escolherPasta());
}

async function adicionarOuRemoverCurso(req, res) {
  const { pasta, remover } = await lerCorpo(req);

  if (remover) {
    banco.remover(pasta);
  } else if (fs.statSync(pasta).isDirectory()) {
    banco.adicionar(comBarras(path.resolve(pasta)));
  }
  responderJson(res, {});
}

async function reiniciarCurso(req, res) {
  const { pasta } = await lerCorpo(req);
  if (!banco.cursos().includes(pasta)) {
    negar(res);
    return;
  }

  banco.reiniciar(pasta);
  responderJson(res, {});
}

async function buscarDuracoes(req, res, url) {
  const pasta = url.searchParams.get('p');
  if (!banco.cursos().includes(pasta)) {
    negar(res);
    return;
  }

  responderJson(res, await duracoes(lerCurso(pasta).arquivos));
}

// ---------- progresso e histórico de estudo ----------

async function salvarProgresso(req, res) {
  const { chave, valor } = await lerCorpo(req);

  // nesta ordem: registrarVista compara com o que ainda está salvo
  banco.registrarVista(chave, Boolean(valor.visto));
  banco.salvarProgresso(chave, valor);
  responderJson(res, {});
}

function buscarEstudo(req, res) {
  responderJson(res, banco.estudo());
}

async function somarEstudo(req, res) {
  const { chave, segundos } = await lerCorpo(req);
  banco.somarEstudo(chave, segundos);
  responderJson(res, {});
}

// ---------- notas ----------

// com ?p=, só as notas daquela aula; sem, todas
function buscarNotas(req, res, url) {
  const aula = url.searchParams.get('p');
  const notas = aula ? banco.ler(aula) : banco.todas();
  responderJson(res, notas);
}

async function salvarOuApagarNota(req, res) {
  const { chave, nota, apagar } = await lerCorpo(req);

  if (apagar) {
    banco.apagarNota(apagar);
  } else {
    banco.salvarNota(chave, nota);
  }
  responderJson(res, {});
}

// ---------- tópicos ----------

// só com "nome", cria; com "novoNome", renomeia; com "apagar", apaga
async function mudarTopicos(req, res) {
  const { nome, novoNome, apagar } = await lerCorpo(req);
  let erro = null;

  if (apagar) {
    banco.apagarTopico(nome);
  } else if (novoNome !== undefined) {
    erro = banco.renomearTopico(nome, novoNome.trim());
  } else {
    erro = banco.criarTopico(nome.trim());
  }
  responderJson(res, { erro, topicos: banco.topicos() });
}

// ---------- configurações ----------

function buscarSobre(req, res) {
  responderJson(res, manutencao.sobre());
}

async function buscarAtualizacao(req, res) {
  responderJson(res, await procurarAtualizacao());
}

function baixarCopia(req, res) {
  manutencao.copia(res);
}

async function restaurarCopia(req, res) {
  responderJson(res, await manutencao.restaurar(req));
}

async function mostrarBanco(req, res) {
  await lerCorpo(req); // o conteúdo não importa: serve para checar o content-type
  manutencao.mostrarBanco();
  responderJson(res, {});
}

async function apagarTudo(req, res) {
  const { frase } = await lerCorpo(req);
  if (frase !== FRASE_PARA_APAGAR) {
    negar(res);
    return;
  }

  manutencao.apagarTudo();
  responderJson(res, {});
}

// ---------- capas ----------

function enviarCapa(req, res, url, arquivo) {
  // o endereço muda (v=...) quando a capa é trocada, então o navegador pode guardar a imagem
  if (url.searchParams.get('v') && fs.existsSync(arquivo)) {
    res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
  }
  enviar(req, res, arquivo);
}

async function salvarCapa(req, res, arquivo) {
  const { imagem } = await lerCorpo(req);

  // a imagem chega como "data:image/jpeg;base64,AAAA...": só interessa o que vem depois da vírgula
  const base64 = imagem.split(',')[1];
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, Buffer.from(base64, 'base64'));
  responderJson(res, {});
}

async function atenderCapa(req, res, url) {
  const pasta = url.searchParams.get('p') || '';
  if (!banco.curso(pasta)) {
    res.writeHead(404).end();
    return;
  }

  const arquivo = banco.arquivoCapa(pasta);
  if (req.method === 'POST') {
    await salvarCapa(req, res, arquivo);
  } else {
    enviarCapa(req, res, url, arquivo);
  }
}

// ---------- arquivos ----------

// vídeos, áudios, PDFs e imagens: só os que estão dentro da pasta de um curso
async function enviarArquivoDoCurso(req, res, url) {
  const arquivo = path.resolve(url.searchParams.get('p') || '');
  const permitido = banco.cursos().some(pasta => estaDentro(pasta, arquivo));
  if (!permitido) {
    negar(res);
    return;
  }

  if (/\.ts$/i.test(arquivo)) {
    // o navegador não toca .ts, então envia uma versão em .mp4
    enviar(req, res, await paraMp4(arquivo));
  } else {
    enviar(req, res, arquivo);
  }
}

// as telas do app, que ficam em public/
function enviarArquivoPublico(req, res, url) {
  const nome = url.pathname === '/' ? 'index.html' : url.pathname;
  const arquivo = path.join(PUBLICO, nome);
  if (!estaDentro(PUBLICO, arquivo)) {
    negar(res);
    return;
  }

  enviar(req, res, arquivo);
}

// ---------- tabela de rotas ----------

const ROTAS = {
  'GET /api/biblioteca': buscarBiblioteca,
  'GET /api/arquivos': buscarArquivos,
  'GET /api/pastas': listarPastas,
  'POST /api/escolher-pasta': abrirSeletorDePasta,
  'POST /api/cursos': adicionarOuRemoverCurso,
  'POST /api/reiniciar': reiniciarCurso,
  'GET /api/duracoes': buscarDuracoes,

  'POST /api/progresso': salvarProgresso,
  'GET /api/estudo': buscarEstudo,
  'POST /api/estudo': somarEstudo,

  'GET /api/notas': buscarNotas,
  'POST /api/notas': salvarOuApagarNota,

  'POST /api/topicos': mudarTopicos,

  'GET /api/sobre': buscarSobre,
  'GET /api/atualizacao': buscarAtualizacao,
  'GET /api/copia': baixarCopia,
  'POST /api/restaurar': restaurarCopia,
  'POST /api/mostrar-banco': mostrarBanco,
  'POST /api/apagar-tudo': apagarTudo,
};

// estas atendem qualquer método (GET, HEAD, POST...)
const ROTAS_DE_QUALQUER_METODO = {
  '/api/capa': atenderCapa,
  '/arquivo': enviarArquivoDoCurso,
};

function encontrarRota(metodo, endereco) {
  return ROTAS[`${metodo} ${endereco}`]
    || ROTAS_DE_QUALQUER_METODO[endereco]
    || enviarArquivoPublico;
}

// async: assim qualquer erro de uma rota chega ao .catch do server.js
async function atender(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const rota = encontrarRota(req.method, url.pathname);
  await rota(req, res, url);
}

module.exports = atender;
