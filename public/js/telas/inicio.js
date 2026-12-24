// Tela inicial: continuar, biblioteca e importação.
import { el, estado, nomeDe, feitos, enviar, carregar, iniciada } from '../base/util.js';
import { icone } from '../componentes/icones.js';
import { ir } from '../base/navegacao.js';
import { capa, titulo, metaDe, duracoes, horas } from '../base/meta.js';
import { personalizar, desfazerImportacao } from '../curso/personalizar.js';
import { confirmar } from '../componentes/dialogo.js';
import { ordenar, menuOrdem } from './ordenar.js';
import { cartao, porcento, linha } from '../componentes/cartao.js';
import { criarFiltros } from '../componentes/filtros.js';
import { vazio } from '../componentes/vazio.js';

const FILTROS = ['Todos', 'Em andamento', 'Não iniciado', 'Concluído'];

// o que aparece quando um filtro não encontra nenhum curso
const SEM_CURSOS = {
  'Em andamento': {
    simbolo: 'video',
    titulo: 'Nada em andamento',
    texto: 'Comece uma aula e o curso aparece aqui.',
  },
  'Não iniciado': {
    simbolo: 'pasta',
    titulo: 'Nenhum curso esperando',
    texto: 'Você já começou todos os cursos da sua biblioteca.',
  },
  'Concluído': {
    simbolo: 'grafico',
    titulo: 'Nenhum curso concluído ainda',
    texto: 'Quando você terminar todas as aulas de um curso, ele aparece aqui.',
  },
};

// fica fora da função para o filtro continuar escolhido ao voltar para a tela
let filtro = 'Todos';

// ---------- continuar de onde parou ----------

// momento em que a aula foi vista pela última vez (0 = nunca)
function vistoEm(chave) {
  return estado.progresso[chave]?.em || 0;
}

// todas as aulas da biblioteca, cada uma com o seu curso
function listarAulas() {
  return [...estado.cursos].flatMap(([curso, lista]) => {
    return lista.map(chave => ({ curso, lista, chave }));
  });
}

// "Aula 3 de 20 · Módulo 1 — Introdução"
function posicaoDaAula({ curso, lista, chave }) {
  const caminhoNoCurso = chave.slice(curso.length + 1);
  const pastas = caminhoNoCurso.split('/').slice(0, -1).join(' — ');
  const posicao = `Aula ${lista.indexOf(chave) + 1} de ${lista.length}`;

  if (pastas) {
    return posicao + ' · ' + pastas;
  }
  return posicao;
}

// soma, em segundos, das aulas que ainda não foram vistas
function tempoRestante(lista, tempos) {
  return lista
    .filter(chave => !estado.progresso[chave]?.visto)
    .reduce((soma, chave) => soma + (tempos[chave] || 0), 0);
}

function criarContinuar() {
  const aulas = listarAulas();
  if (!aulas.length) {
    return '';
  }

  const vistas = aulas
    .filter(aula => iniciada(aula.chave))
    .sort((aulaA, aulaB) => vistoEm(aulaB.chave) - vistoEm(aulaA.chave));
  const jaComecou = vistas.length > 0;
  const aula = vistas[0] || aulas[0];
  const { curso, lista, chave } = aula;

  // as durações demoram para chegar, então estes textos são preenchidos depois
  const duracao = el('small');
  const restante = el('span');
  duracoes(curso).then(tempos => {
    if (tempos[chave]) {
      duracao.textContent = 'Duração: ' + horas(tempos[chave]);
    }
    restante.textContent = ` · ${horas(tempoRestante(lista, tempos))} restantes`;
  });

  const chamada = el('small', {
    textContent: jaComecou ? 'Continuar de onde parou' : 'Comece por aqui',
  });
  const nomeDaAula = el('h2', { textContent: nomeDe(chave).replace(/\.[^.]+$/, '') });
  const posicao = el('span', { textContent: posicaoDaAula(aula) });
  const andamento = el('small', {}, `${titulo(curso)} · ${porcento(lista)}%`, restante);
  const botao = el('span', {
    className: 'principal',
    textContent: jaComecou ? '▶ Continuar' : '▶ Iniciar curso',
  });

  const detalhes = el('div', { className: 'detalhes' },
    chamada,
    nomeDaAula,
    posicao,
    duracao,
    andamento,
    linha(lista),
    botao);

  return el('button', { className: 'continuar', onclick: () => ir(curso, chave) },
    capa(curso),
    detalhes);
}

// ---------- biblioteca ----------

function situacao(lista) {
  if (lista.length && feitos(lista) === lista.length) {
    return 'Concluído';
  }
  if (lista.some(iniciada)) {
    return 'Em andamento';
  }
  return 'Não iniciado';
}

function passaNoFiltro(lista) {
  return filtro === 'Todos' || situacao(lista) === filtro;
}

function desenharCursos(grade) {
  const cartoes = ordenar(estado.cursos)
    .filter(([, lista]) => passaNoFiltro(lista))
    .map(([curso, lista]) => cartao(curso, lista, { topico: metaDe(curso).topico || '' }));

  if (cartoes.length) {
    grade.replaceChildren(...cartoes);
    return;
  }
  grade.replaceChildren(vazio({ ...SEM_CURSOS[filtro], menor: true }));
}

// ---------- tela ----------

function saudacao() {
  const hora = new Date().getHours();
  if (hora < 5 || hora >= 18) {
    return 'Boa noite';
  }
  if (hora < 12) {
    return 'Bom dia';
  }
  return 'Boa tarde';
}

function criarTopo(app) {
  const formatoDaData = { weekday: 'long', day: 'numeric', month: 'long' };
  const dataDeHoje = new Date().toLocaleDateString('pt-BR', formatoDaData);
  const convite = estado.cursos.size
    ? 'O que você vai aprender hoje?'
    : 'Adicione o seu primeiro curso.';

  const textos = el('div', {},
    el('small', { textContent: dataDeHoje }),
    el('h1', { textContent: saudacao() }),
    el('small', { textContent: convite }));
  const botaoAdicionar = el('button', {
    className: 'principal',
    textContent: '+ Adicionar curso',
    onclick: () => escolher(app),
  });

  return el('div', { className: 'topo' },
    textos,
    botaoAdicionar);
}

function criarBibliotecaVazia(app) {
  return vazio({
    simbolo: 'pasta',
    titulo: 'Sua biblioteca está vazia',
    texto: 'Escolha a pasta de um curso no seu computador para começar a estudar.',
    botao: 'Adicionar curso',
    acao: () => escolher(app),
  });
}

export function inicio(app) {
  if (!estado.cursos.size) {
    app.replaceChildren(el('div', { className: 'inicio home' },
      criarTopo(app),
      criarContinuar(),
      criarBibliotecaVazia(app)));
    return;
  }

  const grade = el('div', { className: 'grade' });

  function listar() {
    desenharCursos(grade);
  }

  function trocarFiltro(nome) {
    filtro = nome;
    listar();
  }

  const filtros = criarFiltros(FILTROS, filtro, grade, trocarFiltro);
  listar();

  const topo = criarTopo(app);
  const continuar = criarContinuar();
  const topoDaBiblioteca = el('div', { className: 'topo' },
    el('h2', { textContent: 'Biblioteca' }),
    filtros.bloco,
    menuOrdem(listar));

  app.replaceChildren(el('div', { className: 'inicio home' },
    topo,
    continuar,
    topoDaBiblioteca,
    grade));
  filtros.entrar(); // só funciona com os botões já na tela
}

// ---------- adicionar curso ----------

// "/" no Linux e no Mac, "C:/" no Windows
function ehDiscoInteiro(pasta) {
  return /^([a-z]:)?\/$/i.test(pasta);
}

async function importar(app, pasta) {
  const telaDeOrigem = app.firstChild;

  if (ehDiscoInteiro(pasta)) {
    alert('Este é o disco inteiro. Escolha uma pasta que esteja dentro dele.');
    inicio(app);
    return;
  }

  if (estado.cursos.has(pasta)) {
    inicio(app);
    confirmar(
      'Curso já adicionado',
      `A pasta "${pasta}" já está na sua biblioteca.`,
      'Abrir curso',
      () => ir(pasta, null),
    );
    return;
  }

  await enviar('/api/cursos', { pasta });
  await carregar();

  if (!telaDeOrigem.isConnected) {
    await desfazerImportacao(pasta); // clicou em Voltar durante a leitura
    return;
  }
  personalizar(app, pasta, true, () => inicio(app));
}

function criarTelaDeEspera(app) {
  const aviso = 'Selecione a pasta na janela do sistema. '
    + 'Se aparecer só uma notificação, clique nela.';

  const colunas = el('div', { className: 'colunas' },
    el('div', { className: 'bloco espera' }),
    el('div', { className: 'bloco espera' }));
  const botaoVoltar = el('button', { textContent: 'Voltar', onclick: () => inicio(app) });

  return el('div', { className: 'inicio importacao' },
    el('h1', { textContent: 'Aguardando a pasta do curso…' }),
    el('small', { textContent: aviso }),
    colunas,
    el('div', { className: 'barra' }, botaoVoltar));
}

// abre a janela do sistema para escolher a pasta
async function escolher(app) {
  const tela = criarTelaDeEspera(app);
  app.replaceChildren(tela);

  const resposta = await fetch('/api/escolher-pasta', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  const escolha = await resposta.json();

  if (!tela.isConnected) {
    return; // o usuário saiu desta tela
  }
  if (escolha.indisponivel) {
    await navegar(app);
    return;
  }
  if (!escolha.pasta) {
    inicio(app); // cancelou a janela
    return;
  }

  tela.querySelector('h1').textContent = 'Lendo a pasta…';
  await importar(app, escolha.pasta);
}

// escolha da pasta dentro do app, para quando a janela do sistema não está disponível
async function navegar(app, pasta = '') {
  const resposta = await fetch('/api/pastas?p=' + encodeURIComponent(pasta));
  const { atual, acima, pastas } = await resposta.json();

  const botaoImportar = el('button', {
    textContent: 'Importar esta pasta',
    onclick: () => importar(app, atual),
  });
  const botaoCancelar = el('button', { textContent: 'Cancelar', onclick: () => inicio(app) });
  const barra = el('div', { className: 'barra' },
    botaoImportar,
    botaoCancelar);

  const botaoAcima = el('button', { onclick: () => navegar(app, acima) }, '⬆ Voltar um nível');
  const linhas = pastas.map(nome => {
    const botao = el('button', { onclick: () => navegar(app, atual + '/' + nome) },
      icone('pasta'),
      ' ' + nome);
    return el('p', {}, botao);
  });

  app.replaceChildren(el('div', { className: 'inicio' },
    el('h2', { textContent: 'Escolha a pasta do curso' }),
    el('small', { textContent: atual }),
    barra,
    el('p', {}, botaoAcima),
    ...linhas));
}
