// Tela de anotações: cards separados por data ou por curso.
import { el, estado, nomeDe, tipo, enviar, diasAtras } from '../base/util.js';
import { ir } from '../base/navegacao.js';
import { capa, titulo } from '../base/meta.js';
import { criarEditor, tempo } from '../componentes/editor.js';
import { conteudo, ligar, opcoes } from '../componentes/nota.js';
import { criarFiltros } from '../componentes/filtros.js';
import { vazio, semResposta } from '../componentes/vazio.js';
import { aoSair } from '../base/saida.js';

// fica fora da função para a aba continuar escolhida ao voltar para a tela
let aba = 'Recentes';

// ---------- textos ----------

function plural(quantidade, um, varios) {
  const palavra = quantidade === 1 ? um : varios;
  return `${quantidade} ${palavra}`;
}

// "14:05"
function textoDaHora(data) {
  const formato = { hour: '2-digit', minute: '2-digit' };
  return new Date(data).toLocaleTimeString('pt-BR', formato);
}

// "Hoje", "Ontem", "3 de maio" ou "3 de maio de 2024"
function textoDoDia(data) {
  if (!data) {
    return 'Sem data';
  }

  const dias = diasAtras(data);
  if (dias <= 0) {
    return 'Hoje';
  }
  if (dias === 1) {
    return 'Ontem';
  }

  const dia = new Date(data);
  const formato = { day: 'numeric', month: 'long' };
  if (dia.getFullYear() !== new Date().getFullYear()) {
    formato.year = 'numeric';
  }
  return dia.toLocaleDateString('pt-BR', formato);
}

// na aba Recentes, o dia já aparece no título do grupo
function textoDaCriacao(nota) {
  if (!nota.criadaEm) {
    return '';
  }
  if (aba === 'Recentes') {
    return textoDaHora(nota.criadaEm);
  }
  return `${textoDoDia(nota.criadaEm)}, ${textoDaHora(nota.criadaEm)}`;
}

// ---------- card ----------

// abrir(momento): abre a aula; o momento, em segundos, é opcional
function criarFoto(curso, nota, temTempo, abrir) {
  const foto = capa(curso);

  if (temTempo && nota.t != null) {
    foto.append(el('button', {
      className: 'selo-tempo',
      title: 'Ir para este momento',
      textContent: '▶ ' + tempo(nota.t),
      onclick: () => abrir(nota.t),
    }));
  }
  return foto;
}

// anotacao: { curso, chave, nota } · mandar(chave, dados): envia a mudança e redesenha a tela
function criarCartao({ curso, chave, nota }, mandar) {
  const temTempo = tipo(chave)[1] === 'video';
  const html = conteudo(nota, temTempo);

  function abrir(momento) {
    ir(curso, chave, momento);
  }

  // o card inteiro abre a aula, menos os botões e o campo de edição
  function abrirPeloCard(evento) {
    if (!evento.target.closest('button,.caixa-nota')) {
      abrir();
    }
  }

  // troca o texto e o rodapé pelo campo de edição
  function editar() {
    const edicao = criarEditor({
      temTempo,
      inicial: html,
      aoSalvar: notaNova => mandar(chave, { nota: { ...notaNova, id: nota.id } }),
      aoCancelar: () => edicao.caixa.replaceWith(texto, rodape),
    });

    rodape.remove();
    texto.replaceWith(edicao.caixa);
    edicao.focar();
  }

  function apagar() {
    mandar(chave, { apagar: nota.id });
  }

  const foto = criarFoto(curso, nota, temTempo, abrir);
  const nome = el('button', {
    className: 'titulo-nota',
    textContent: nomeDe(chave).replace(/\.[^.]+$/, ''),
    onclick: () => abrir(),
  });

  // na aba Por curso, o nome do curso já aparece no título do grupo
  const nomeDoCurso = aba === 'Recentes' ? el('small', { textContent: titulo(curso) }) : '';

  const texto = el('div', { className: 'texto', innerHTML: html });
  if (temTempo) {
    ligar(texto, abrir);
  }

  const rodape = el('div', { className: 'rodape-nota' },
    el('small', { textContent: textoDaCriacao(nota) }),
    // as duas ações redesenham a tela, onde outra nota pode estar em edição
    opcoes(() => aoSair(editar), () => aoSair(apagar)));

  return el('article', { className: 'cartao-nota', onclick: abrirPeloCard },
    foto,
    nome,
    nomeDoCurso,
    texto,
    rodape);
}

// ---------- grupos ----------

function compararPorData(anotacaoA, anotacaoB) {
  const dataA = anotacaoA.nota.criadaEm || '';
  const dataB = anotacaoB.nota.criadaEm || '';
  return dataB.localeCompare(dataA); // a mais nova vem antes
}

// Map de dia ou curso (depende da aba) → anotações
function agrupar(itens) {
  const recentes = aba === 'Recentes';
  const emOrdem = recentes ? [...itens].sort(compararPorData) : itens;
  const grupos = new Map();

  for (const anotacao of emOrdem) {
    const nome = recentes ? textoDoDia(anotacao.nota.criadaEm) : anotacao.curso;
    const doGrupo = grupos.get(nome) || [];
    grupos.set(nome, [...doGrupo, anotacao]);
  }
  return grupos;
}

// nome: o dia, na aba Recentes, ou a pasta do curso, na aba Por curso
function criarGrupo(nome, itens, mandar) {
  const recentes = aba === 'Recentes';
  const cabecalho = el('h2', {},
    recentes ? '' : capa(nome),
    recentes ? nome : titulo(nome),
    el('small', { textContent: itens.length }));

  const cartoes = itens.map(anotacao => criarCartao(anotacao, mandar));
  return el('section', { className: 'grupo-notas' },
    cabecalho,
    el('div', { className: 'grade' }, ...cartoes));
}

// ---------- tela ----------

function criarAvisoVazio() {
  return vazio({
    simbolo: 'anotacao',
    titulo: 'Nenhuma anotação ainda',
    texto: 'Escreva um comentário abaixo de uma aula e ele aparece aqui.',
    botao: 'Ir para a biblioteca',
    acao: () => {
      location.hash = '';
    },
  });
}

function textoDoResumo(itens) {
  if (!itens.length) {
    return 'O que você anotar nas aulas fica guardado aqui.';
  }

  const cursos = new Set(itens.map(anotacao => anotacao.curso));
  const totalDeNotas = plural(itens.length, 'anotação', 'anotações');
  const totalDeCursos = plural(cursos.size, 'curso', 'cursos');
  return `${totalDeNotas} em ${totalDeCursos}.`;
}

// busca as notas e junta cada uma com o seu curso e a sua aula, na ordem da biblioteca
async function buscarAnotacoes() {
  const resposta = await fetch('/api/notas');
  if (!resposta.ok) {
    throw new Error(resposta.status);
  }
  const notasPorAula = await resposta.json();
  const itens = [];

  for (const [curso, lista] of estado.cursos) {
    for (const chave of lista) {
      const notas = notasPorAula[chave] || [];
      for (const nota of notas) {
        itens.push({ curso, chave, nota });
      }
    }
  }
  return itens;
}

export async function anotacoes(app) {
  let todas = null; // null = ainda carregando
  const area = el('div');
  const resumo = el('small', { textContent: 'Carregando…' });

  function desenhar() {
    if (!todas) {
      return;
    }

    resumo.textContent = textoDoResumo(todas);
    if (!todas.length) {
      area.replaceChildren(criarAvisoVazio());
      return;
    }

    const grupos = [...agrupar(todas)];
    const secoes = grupos.map(([nome, doGrupo]) => criarGrupo(nome, doGrupo, mandar));
    area.replaceChildren(...secoes);
  }

  async function atualizar() {
    try {
      todas = await buscarAnotacoes();
    } catch (erro) {
      console.warn('Anotações não carregadas', erro);
      resumo.textContent = 'O que você anotar nas aulas fica guardado aqui.';
      area.replaceChildren(semResposta(() => anotacoes(app)));
      return;
    }
    desenhar();
  }

  async function mandar(chave, dados) {
    await enviar('/api/notas', { chave, ...dados });
    await atualizar();
  }

  function trocarAba(nome) {
    aba = nome;
    desenhar();
  }

  const filtros = criarFiltros(['Recentes', 'Por curso'], aba, area, trocarAba);
  const textos = el('div', {},
    el('h1', { textContent: 'Anotações' }),
    resumo);
  const topo = el('div', { className: 'topo' },
    textos,
    filtros.bloco);

  app.replaceChildren(el('div', { className: 'inicio home com-abas' },
    topo,
    area));
  filtros.entrar(); // só funciona com os botões já na tela
  await atualizar();
}
