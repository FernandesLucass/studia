// Barra de navegação da esquerda.
import { el, estado, nomeDe, feitos, iniciada } from '../base/util.js';
import { icone } from './icones.js';
import { ir } from '../base/navegacao.js';
import { historico } from '../base/estudo.js';

const MAXIMO_DE_RECENTES = 3;
const DURACAO_DA_ANIMACAO = 1500; // em milissegundos
const ESPERA_DO_FOGUINHO = 300;

const html = document.documentElement;

// ---------- abrir e recolher ----------

function abrirMenu(aberto) {
  html.classList.toggle('menu-aberto', aberto);
}

// clique no botão do topo: inverte e guarda a escolha
function alternarMenu() {
  const ficouAberto = html.classList.toggle('menu-aberto');
  localStorage.menu = ficouAberto ? 'aberto' : '';
}

// volta ao estado escolhido: maximizada continua, recolhida recolhe
function voltarAoEscolhido() {
  const naSala = html.classList.contains('na-sala');
  abrirMenu(!naSala && localStorage.menu === 'aberto');
}

// ---------- partes do menu ----------

function criarRotulo(texto) {
  return el('span', { className: 'rotulo', textContent: texto });
}

function criarLink(tela, nomeDoIcone, texto) {
  const endereco = tela ? '#tela:' + tela : '#';
  const link = el('a', { href: endereco, title: texto },
    icone(nomeDoIcone),
    criarRotulo(texto));

  link.dataset.tela = tela;
  return link;
}

function criarBotaoMenu() {
  const logo = el('span', { className: 'rotulo logo' },
    el('img', { src: 'img/logo.png', alt: '' }),
    'Studia');

  return el('button', { title: 'Abrir ou recolher', onclick: alternarMenu },
    icone('menu'),
    logo);
}

function criarChama() {
  const chama = icone('fogo');

  // segunda chama, preenchida, que sobe por cima do contorno
  const cheia = chama.firstChild.cloneNode(true);
  cheia.classList.add('cheia');
  chama.append(cheia);
  return chama;
}

// ---------- busca ----------

function buscar() {
  estado.termo = busca.value;

  if (location.hash === '#tela:busca') {
    // o endereço não muda, então avisa à mão para refazer a busca
    dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = 'tela:busca';
  }
}

function abrirBusca() {
  abrirMenu(true);
  setTimeout(() => busca.focus());
}

// ---------- montagem do menu ----------

const busca = el('input', {
  type: 'search',
  placeholder: 'Buscar',
  className: 'rotulo',
  oninput: buscar,
});
const campoBusca = el('label', { className: 'campo', title: 'Buscar', onclick: abrirBusca },
  icone('busca'),
  busca);

const recentes = el('div', { className: 'recentes' });

const textoSequencia = criarRotulo('');
const sequencia = el('a', { className: 'sequencia', href: '#tela:progresso' },
  criarChama(),
  textoSequencia);

const menu = el('aside', { id: 'menu' },
  criarBotaoMenu(),
  campoBusca,
  criarLink('', 'casa', 'Painel'),
  criarLink('favoritos', 'coracao', 'Favoritos'),
  criarLink('anotacoes', 'anotacao', 'Anotações'),
  criarLink('progresso', 'grafico', 'Progresso'),
  recentes,
  criarLink('config', 'config', 'Configurações'),
  sequencia);

document.body.append(menu);

addEventListener('click', evento => {
  if (!menu.contains(evento.target)) {
    voltarAoEscolhido();
  }
});

// ---------- foguinho (dias seguidos de estudo) ----------

let estavaAceso; // fica undefined até a primeira consulta

function descreverSequencia(dias) {
  if (!dias) {
    return 'Comece sua sequência';
  }
  return dias === 1 ? '1 dia seguido' : `${dias} dias seguidos`;
}

function animarFoguinho() {
  sequencia.classList.add('acendendo');
  setTimeout(() => sequencia.classList.remove('acendendo'), DURACAO_DA_ANIMACAO);
}

async function consultarSequencia() {
  const { atual, hoje } = await historico();
  const descricao = descreverSequencia(atual);

  textoSequencia.textContent = descricao;
  sequencia.title = descricao;

  // anima só no momento em que acende, não ao abrir o app já aceso
  if (hoje && estavaAceso === false) {
    animarFoguinho();
  }
  estavaAceso = hoje;
  sequencia.classList.toggle('acesa', hoje); // preenchido só se já estudou hoje
}

function atualizarSequencia() {
  consultarSequencia().catch(erro => console.warn('Sem sequência', erro));
}

// o foguinho acende na hora, sem precisar sair da aula
let espera;
addEventListener('estudou', () => {
  clearTimeout(espera);
  espera = setTimeout(atualizarSequencia, ESPERA_DO_FOGUINHO);
});

// ---------- cursos recentes ----------

// quando a aula foi aberta pela última vez (0 = nunca)
function abertaEm(chave) {
  return estado.progresso[chave]?.em || 0;
}

// a aula iniciada que foi aberta por último; undefined se nenhuma foi iniciada
function ultimaAula(lista) {
  const iniciadas = lista.filter(iniciada);
  return iniciadas.reduce(
    (ultima, chave) => abertaEm(chave) > abertaEm(ultima) ? chave : ultima,
    iniciadas[0],
  );
}

function cursosRecentes() {
  return [...estado.cursos]
    .map(([curso, lista]) => ({ curso, lista, ultima: ultimaAula(lista) }))
    .filter(recente => recente.ultima)
    .sort((recenteA, recenteB) => abertaEm(recenteB.ultima) - abertaEm(recenteA.ultima))
    .slice(0, MAXIMO_DE_RECENTES);
}

function criarRecente({ curso, lista, ultima }) {
  const nome = nomeDe(curso);
  const anel = el('span', { className: 'anel' });
  anel.style.setProperty('--p', feitos(lista) / lista.length * 100);

  return el('button', { title: nome, onclick: () => ir(curso, ultima) },
    anel,
    criarRotulo(nome));
}

// ---------- atualização ao trocar de tela ----------

export function atualizarLateral(tela) {
  atualizarSequencia();

  if (document.activeElement === busca) {
    abrirMenu(true); // digitando na busca: não recolhe
  } else {
    voltarAoEscolhido();
  }

  for (const link of menu.querySelectorAll('a')) {
    link.classList.toggle('ativo', link.dataset.tela === tela);
  }

  recentes.replaceChildren(
    el('small', { className: 'rotulo', textContent: 'Recente' }),
    ...cursosRecentes().map(criarRecente));
}
