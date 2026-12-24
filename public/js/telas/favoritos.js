// Tela de favoritos: cursos em cards e lições agrupadas por curso.
import { el, estado, info, nomeDe, salvar, iniciada, diasAtras } from '../base/util.js';
import { icone, pular } from '../componentes/icones.js';
import { ir } from '../base/navegacao.js';
import { capa, titulo, duracoes, horas } from '../base/meta.js';
import { cartao } from '../componentes/cartao.js';
import { criarFiltros } from '../componentes/filtros.js';
import { vazio } from '../componentes/vazio.js';

// fica fora da função para a aba continuar escolhida ao voltar para a tela
let aba = 'Cursos';

// ---------- o que é favorito ----------

function ehFavorito(chave) {
  return Boolean(estado.progresso[chave]?.fav);
}

// lista de [curso, arquivos], só com os cursos favoritos
function cursosFavoritos() {
  return [...estado.cursos].filter(([curso]) => ehFavorito(curso));
}

// lista de [curso, lições favoritas], sem os cursos que não têm nenhuma
function licoesFavoritas() {
  return [...estado.cursos]
    .map(([curso, lista]) => [curso, lista.filter(ehFavorito)])
    .filter(([, licoes]) => licoes.length);
}

// ---------- cards ----------

// "Hoje", "Ontem", "Há 3 dias" ou a data da última aula assistida
function quando(lista) {
  const momentos = lista
    .filter(iniciada)
    .map(chave => estado.progresso[chave].em || 0);
  const ultimaVez = Math.max(0, ...momentos);
  if (!ultimaVez) {
    return '';
  }

  const dias = diasAtras(ultimaVez);
  if (dias <= 0) {
    return 'Hoje';
  }
  if (dias === 1) {
    return 'Ontem';
  }
  if (dias < 7) {
    return `Há ${dias} dias`;
  }
  return new Date(ultimaVez).toLocaleDateString('pt-BR');
}

// botão de favoritar de um curso ou lição
// desmarcar não some com o item na hora, assim dá para voltar atrás
function criarMarcador(chave, classe, simbolo, contar) {
  function alternar() {
    const dados = info(chave);
    dados.fav = !dados.fav;
    salvar(chave);
    contar();

    botao.classList.toggle('ativo', dados.fav);
    botao.title = dados.fav ? 'Remover dos favoritos' : 'Favoritar';
    if (dados.fav) {
      pular(botao.firstChild);
    }
  }

  const botao = el('button', {
    className: classe + ' ativo',
    title: 'Remover dos favoritos',
    onclick: alternar,
  }, icone(simbolo));
  return botao;
}

function criarCurso(curso, lista, contar) {
  return el('div', { className: 'cartao-favorito' },
    cartao(curso, lista, { data: quando(lista) }),
    criarMarcador(curso, 'marca', 'favorito', contar));
}

function criarLicao(curso, chave, contar) {
  const tempo = el('small'); // fica vazio em PDFs e imagens
  duracoes(curso).then(tempos => {
    if (tempos[chave]) {
      tempo.textContent = horas(Math.max(60, tempos[chave])); // no mínimo 1min
    }
  });

  const nome = el('span', { className: 'nome' },
    nomeDe(chave).replace(/\.[^.]+$/, ''),
    el('small', { textContent: titulo(curso) }));
  const botaoAbrir = el('button', { className: 'licao-abrir', onclick: () => ir(curso, chave) },
    capa(curso),
    nome,
    tempo);

  return el('div', { className: 'licao' },
    botaoAbrir,
    criarMarcador(chave, 'marca-licao', 'coracao', contar));
}

// ---------- abas ----------

function irParaBiblioteca() {
  location.hash = '';
}

function criarAbaCursos(contar) {
  const cards = cursosFavoritos().map(([curso, lista]) => criarCurso(curso, lista, contar));
  if (cards.length) {
    return [el('div', { className: 'grade' }, ...cards)];
  }

  const aviso = vazio({
    simbolo: 'favorito',
    titulo: 'Nenhum curso favorito ainda',
    texto: 'Abra um curso e clique na bandeirinha no topo. Ele vai esperar por você aqui.',
    botao: 'Ir para a biblioteca',
    acao: irParaBiblioteca,
  });
  return [aviso];
}

function criarAbaLicoes(contar) {
  const grupos = licoesFavoritas().map(([curso, licoes]) => {
    const linhas = licoes.map(chave => criarLicao(curso, chave, contar));
    return el('section', { className: 'grupo-licoes' },
      el('h2', { textContent: titulo(curso) }),
      el('div', { className: 'licoes' }, ...linhas));
  });
  if (grupos.length) {
    return grupos;
  }

  const aviso = vazio({
    simbolo: 'coracao',
    titulo: 'Nenhuma lição favorita ainda',
    texto: 'Abra uma aula e clique no coração. Ela vai esperar por você aqui.',
    botao: 'Ir para a biblioteca',
    acao: irParaBiblioteca,
  });
  return [aviso];
}

// ---------- tela ----------

export function favoritos(app) {
  const area = el('div');

  function desenhar() {
    const elementos = aba === 'Cursos' ? criarAbaCursos(contar) : criarAbaLicoes(contar);
    area.replaceChildren(...elementos);
  }

  function trocarAba(nome) {
    aba = nome;
    desenhar();
  }

  const filtros = criarFiltros(['Cursos', 'Lições'], aba, area, trocarAba);
  const totalDeCursos = el('small');
  const totalDeLicoes = el('small');
  filtros.botoes[0].append(totalDeCursos);
  filtros.botoes[1].append(totalDeLicoes);

  // atualiza os números ao lado do nome de cada aba
  function contar() {
    const quantidades = licoesFavoritas().map(([, licoes]) => licoes.length);
    totalDeCursos.textContent = cursosFavoritos().length;
    totalDeLicoes.textContent = quantidades.reduce((soma, quantidade) => soma + quantidade, 0);

    // a largura dos botões pode ter mudado, então o destaque se ajusta
    if (filtros.bloco.isConnected) {
      filtros.mover();
    }
  }

  contar();
  desenhar();

  const textos = el('div', {},
    el('h1', { textContent: 'Favoritos' }),
    el('small', { textContent: 'Os cursos e as lições que você quer rever.' }));
  const topo = el('div', { className: 'topo' },
    textos,
    filtros.bloco);

  app.replaceChildren(el('div', { className: 'inicio home com-abas' },
    topo,
    area));
  filtros.entrar(); // só funciona com os botões já na tela
}
