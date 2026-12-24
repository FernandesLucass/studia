// Tela de progresso: nível, sequência, atividade, cursos e tópicos.
import { el, estado, feitos, iniciada } from '../base/util.js';
import { icone } from '../componentes/icones.js';
import { ir } from '../base/navegacao.js';
import { capa, titulo, metaDe, duracoes, horas } from '../base/meta.js';
import { porcento, linha } from '../componentes/cartao.js';
import { vazio, semResposta } from '../componentes/vazio.js';
import { historico, hoje, textoDia } from '../base/estudo.js';

const DIA_EM_MS = 24 * 60 * 60 * 1000;

// minimo: quantas lições concluídas são necessárias para chegar ao nível
const NIVEIS = [
  { nome: 'Iniciante', minimo: 0, simbolo: 'broto' },
  { nome: 'Explorador', minimo: 25, simbolo: 'bussola' },
  { nome: 'Conquistador', minimo: 150, simbolo: 'montanha' },
  { nome: 'Mestre', minimo: 500, simbolo: 'coroa' },
];

const SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const ROTULOS_DO_MAPA = ['Seg', '', 'Qua', '', 'Sex', '', ''];

const LARGURA_DA_COLUNA = 16; // um quadradinho com o espaço ao lado
const ESPACO_ENTRE_COLUNAS = 3;
const MINIMO_DE_COLUNAS = 4;

const SEM_TOPICO = 'Sem tópico';

// ---------- textos e datas ----------

// 1234 vira "1.234"
function textoDoNumero(numero) {
  return numero.toLocaleString('pt-BR');
}

function plural(quantidade, um, varios) {
  const palavra = quantidade === 1 ? um : varios;
  return `${textoDoNumero(quantidade)} ${palavra}`;
}

// Nesta tela, cada dia é representado por um número (veja "numero" em estudo.js).

// 0 = segunda-feira, 6 = domingo
function diaDaSemana(dia) {
  return (dia + 3) % 7;
}

function textoDaData(dia, formato) {
  const data = new Date(dia * DIA_EM_MS);
  return data.toLocaleDateString('pt-BR', { timeZone: 'UTC', ...formato });
}

// ---------- nível ----------

// parte: quanto do nível atual já foi feito, de 0 a 1
function criarAnel(numeroDoNivel, parte) {
  let arco = '';
  if (parte) {
    arco = '<circle class="cheio" cx="50" cy="50" r="44" pathLength="100"'
      + ` stroke-dasharray="${parte * 100} 100"/>`;
  }

  const anel = el('div', {
    className: 'anel-nivel',
    innerHTML: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/>
    ${arco}</svg>`,
  });
  anel.append(
    el('small', { textContent: 'Nível' }),
    el('strong', { textContent: numeroDoNivel }),
  );
  return anel;
}

function classeDaEtapa(posicao, posicaoAtual) {
  if (posicao === posicaoAtual) {
    return 'atual';
  }
  if (posicao < posicaoAtual) {
    return 'passou';
  }
  return '';
}

// caminho com todos os níveis; a linha é preenchida até onde o usuário chegou
function criarTrilha(posicaoAtual, parte) {
  const etapas = NIVEIS.map(({ nome, minimo, simbolo }, posicao) => {
    return el('li', { className: classeDaEtapa(posicao, posicaoAtual) },
      icone(simbolo),
      el('span', { textContent: nome }),
      el('small', { textContent: minimo ? `${minimo} lições` : 'Início' }));
  });
  const trilha = el('ol', { className: 'trilha' }, ...etapas);

  const ultimaPosicao = NIVEIS.length - 1;
  const preenchido = Math.min(1, (posicaoAtual + parte) / ultimaPosicao);
  trilha.style.setProperty('--p', preenchido);
  return trilha;
}

function criarMeta(proximo, feitas) {
  if (!proximo) {
    return el('small', {}, 'Você chegou ao nível máximo!');
  }

  const faltam = proximo.minimo - feitas;
  const palavra = faltam === 1 ? 'lição' : 'lições';
  return el('small', {},
    el('b', { textContent: textoDoNumero(faltam) }),
    ` ${palavra} para ${proximo.nome}`);
}

function criarNivel(feitas) {
  const posicao = NIVEIS.findLastIndex(nivel => feitas >= nivel.minimo);
  const atual = NIVEIS[posicao];
  const proximo = NIVEIS[posicao + 1]; // não existe no último nível

  let parte = 1;
  if (proximo) {
    parte = (feitas - atual.minimo) / (proximo.minimo - atual.minimo);
  }

  const nome = el('div', { className: 'nivel-nome' },
    el('h2', { textContent: atual.nome }),
    criarMeta(proximo, feitas));

  return el('div', { className: 'nivel' },
    criarAnel(posicao + 1, parte),
    nome,
    criarTrilha(posicao, parte));
}

// ---------- números ----------

function situacaoDoDia(dia, estudou) {
  if (estudou) {
    return 'estudou';
  }
  if (dia > hoje()) {
    return 'ainda não chegou';
  }
  return 'sem estudo';
}

// os sete dias da semana atual
function criarSemana(dados) {
  const segunda = hoje() - diaDaSemana(hoje());

  const dias = SEMANA.map((nome, posicao) => {
    const dia = segunda + posicao;
    const estudou = dados.marcados.has(dia);

    let classe = estudou ? 'estudou' : '';
    if (dia === hoje()) {
      classe += ' hoje';
    }

    return el('span', {
      className: classe,
      title: `${nome}: ${situacaoDoDia(dia, estudou)}`,
    }, el('i'), nome[0]);
  });
  return el('div', { className: 'semana' }, ...dias);
}

// extra: elemento que aparece abaixo do número
function criarNumero(simbolo, rotulo, valor, unidade, extra) {
  const cabecalho = el('span', { className: 'numero-rotulo' },
    icone(simbolo),
    rotulo);
  const conteudo = el('div', {},
    el('strong', { textContent: valor }),
    ' ',
    el('small', { textContent: unidade }));

  return el('div', { className: 'numero' },
    cabecalho,
    conteudo,
    extra);
}

function textoDaMedia(dados) {
  if (!dados.dias.length || dados.segundos < 60) {
    return 'Conta enquanto o vídeo toca';
  }

  const media = Math.max(60, dados.segundos / dados.dias.length); // no mínimo 1min
  return `Cerca de ${horas(media)} por dia de estudo`;
}

function criarTempoDeEstudo(dados) {
  const minutos = Math.round(dados.segundos / 60);
  const media = el('small', { textContent: textoDaMedia(dados) });

  if (minutos < 60) {
    const unidade = minutos === 1 ? 'minuto' : 'minutos';
    return criarNumero('relogio', 'Tempo de estudo', minutos, unidade, media);
  }

  const horasInteiras = textoDoNumero(Math.floor(minutos / 60));
  const unidade = `h ${minutos % 60} min`;
  return criarNumero('relogio', 'Tempo de estudo', horasInteiras, unidade, media);
}

function porcentagem(feitas, total) {
  if (!total) {
    return 0;
  }

  const inteira = Math.floor(feitas / total * 100);
  if (inteira === 0 && feitas) {
    return '<1'; // já começou, então não mostra 0
  }
  return inteira;
}

function criarLicoesConcluidas(feitas, total) {
  const barra = el('div', { className: 'com-porcento' },
    el('progress', { value: feitas, max: total || 1 }),
    el('b', { textContent: porcentagem(feitas, total) + '%' }));

  return criarNumero(
    'certo',
    'Lições concluídas',
    textoDoNumero(feitas),
    `de ${textoDoNumero(total)}`,
    barra,
  );
}

function criarNumeros(dados, feitas, total) {
  const unidadeAtual = dados.atual === 1 ? 'dia' : 'dias';
  const unidadeMaior = dados.maior === 1 ? 'dia' : 'dias';
  const recorde = el('small', {
    textContent: dados.maior ? 'Seu recorde' : 'Estude hoje para começar',
  });

  return el('div', { className: dados.hoje ? 'numeros estudou-hoje' : 'numeros' },
    criarNumero('fogo', 'Sequência atual', dados.atual, unidadeAtual, criarSemana(dados)),
    criarNumero('trofeu', 'Maior sequência', dados.maior, unidadeMaior, recorde),
    criarTempoDeEstudo(dados),
    criarLicoesConcluidas(feitas, total));
}

// ---------- atividade ----------

function textoDoUltimoEstudo(dados) {
  const ultimo = dados.dias.at(-1);
  if (ultimo == null) {
    return 'Nenhum';
  }

  const diasDesdeOUltimo = hoje() - ultimo;
  if (diasDesdeOUltimo === 0) {
    return 'Hoje';
  }
  if (diasDesdeOUltimo === 1) {
    return 'Ontem';
  }
  return textoDaData(ultimo, { day: 'numeric', month: 'short' });
}

// "12 dias de estudo"
function criarDado(valor, texto) {
  return el('span', {},
    el('strong', { textContent: valor }),
    ' ',
    el('small', { textContent: texto }));
}

function criarTopoDaAtividade(dados) {
  const mesAtual = textoDia(hoje()).slice(0, 7); // "2025-01"
  const diasNesteMes = dados.dias.filter(dia => textoDia(dia).startsWith(mesAtual));
  const palavra = dados.dias.length === 1 ? 'dia de estudo' : 'dias de estudo';

  const legenda = el('span', { className: 'legenda' },
    el('i'),
    'Sem estudo',
    el('i', { className: 'estudou' }),
    'Estudou');

  return el('div', { className: 'atividade-topo' },
    criarDado(textoDoNumero(dados.dias.length), palavra),
    criarDado(diasNesteMes.length, 'neste mês'),
    criarDado(textoDoUltimoEstudo(dados), 'último estudo'),
    legenda);
}

// quadradinho de um dia
function criarQuadrado(dia, dados) {
  const registro = dados.porDia.get(dia);
  const partes = [];

  if (registro?.segundos >= 60) {
    partes.push(horas(registro.segundos));
  }
  if (registro?.vistas) {
    partes.push(plural(registro.vistas, 'lição concluída', 'lições concluídas'));
  }

  const data = textoDaData(dia, { day: 'numeric', month: 'long', year: 'numeric' });
  const resumo = partes.join(', ') || 'sem estudo';
  return el('i', {
    className: dados.marcados.has(dia) ? 'estudou' : '',
    title: `${data}: ${resumo}`,
  });
}

// uma semana do mapa, de segunda a domingo, sem os dias que ainda não chegaram
function criarColuna(segunda, rotulo, diaDeHoje, dados) {
  const quadrados = [];
  for (let dia = segunda; dia < segunda + 7; dia++) {
    if (dia <= diaDeHoje) {
      quadrados.push(criarQuadrado(dia, dados));
    }
  }

  return el('div', {},
    el('small', { textContent: rotulo }),
    ...quadrados);
}

// cada coluna é uma semana, e a última é a semana atual
function criarColunas(quantidade, diaDeHoje, dados) {
  const segundaAtual = diaDeHoje - diaDaSemana(diaDeHoje);
  const primeiraSegunda = segundaAtual - (quantidade - 1) * 7;
  const colunas = [];
  let mesAnterior = '';
  let ultimoRotulo = -9; // longe o bastante para o primeiro mês poder aparecer

  for (let posicao = 0; posicao < quantidade; posicao++) {
    const segunda = primeiraSegunda + posicao * 7;
    const mes = textoDaData(segunda, { month: 'short' });

    // o nome do mês é mais largo que a coluna: precisa de espaço para não cobrir outro
    const mudouDeMes = mes !== mesAnterior;
    const temEspaco = posicao - ultimoRotulo > 2 && posicao < quantidade - 1;
    const mostrarMes = mudouDeMes && temEspaco;

    mesAnterior = mes;
    if (mostrarMes) {
      ultimoRotulo = posicao;
    }
    colunas.push(criarColuna(segunda, mostrarMes ? mes : '', diaDeHoje, dados));
  }
  return colunas;
}

// mostra quantas semanas couberem na largura
function criarMapa(dados) {
  const diaDeHoje = hoje();
  const mapa = el('div', { className: 'mapa' });
  let colunas = 0;

  function ajustarColunas([medida]) {
    const largura = medida.contentRect.width + ESPACO_ENTRE_COLUNAS;
    const cabem = Math.max(MINIMO_DE_COLUNAS, Math.floor(largura / LARGURA_DA_COLUNA));

    if (cabem !== colunas) {
      colunas = cabem;
      mapa.replaceChildren(...criarColunas(colunas, diaDeHoje, dados));
    }
  }

  new ResizeObserver(ajustarColunas).observe(mapa);
  return mapa;
}

function criarAtividade(dados) {
  const rotulos = ROTULOS_DO_MAPA.map(texto => el('small', { textContent: texto }));
  const linhaDoMapa = el('div', { className: 'mapa-linha' },
    el('div', { className: 'mapa-dias' }, ...rotulos),
    criarMapa(dados));

  return el('div', { className: 'bloco atividade' },
    criarTopoDaAtividade(dados),
    linhaDoMapa);
}

// ---------- cursos ----------

// nome, porcentagem e barra de um curso ou tópico; texto é o elemento do meio
function criarBarra(nome, texto, lista) {
  const cabecalho = el('div', {},
    el('span', { textContent: nome }),
    el('b', { textContent: porcento(lista) + '%' }));

  return el('div', { className: 'progresso-dados' },
    cabecalho,
    texto,
    linha(lista));
}

// de 0 (nada visto) a 1 (tudo visto)
function parteFeita(lista) {
  if (!lista.length) {
    return 0;
  }
  return feitos(lista) / lista.length;
}

// primeiro os cursos iniciados, depois os de maior progresso e, no empate, pelo título
function compararCursos([cursoA, listaA], [cursoB, listaB]) {
  const iniciadoA = listaA.some(iniciada);
  const iniciadoB = listaB.some(iniciada);
  if (iniciadoA !== iniciadoB) {
    return iniciadoA ? -1 : 1;
  }

  const diferenca = parteFeita(listaB) - parteFeita(listaA);
  return diferenca || titulo(cursoA).localeCompare(titulo(cursoB), 'pt', { numeric: true });
}

function criarLinhaDoCurso(curso, lista) {
  const contagem = `${textoDoNumero(feitos(lista))} de ${textoDoNumero(lista.length)} lições`;
  const texto = el('small', { textContent: contagem });

  // as durações demoram para chegar, então o tempo restante aparece depois
  duracoes(curso).then(tempos => {
    const restante = lista
      .filter(chave => !estado.progresso[chave]?.visto)
      .reduce((soma, chave) => soma + (tempos[chave] || 0), 0);
    if (restante >= 60) {
      texto.textContent = `${contagem} · ${horas(restante)} restantes`;
    }
  });

  return el('button', { className: 'progresso-linha', onclick: () => ir(curso, null) },
    capa(curso),
    criarBarra(titulo(curso), texto, lista));
}

function criarCursos() {
  const cursos = [...estado.cursos].sort(compararCursos);

  const iniciados = cursos.filter(([, lista]) => lista.some(iniciada)).length;
  const concluidos = cursos
    .filter(([, lista]) => lista.length && feitos(lista) === lista.length)
    .length;
  const emAndamento = iniciados - concluidos;
  const textoConcluidos = plural(concluidos, 'concluído', 'concluídos');
  const resumo = `${emAndamento} em andamento · ${textoConcluidos}`;

  const cabecalho = el('div', { className: 'titulo-secao' },
    el('h2', { textContent: 'Cursos' }),
    el('small', { textContent: resumo }));
  const linhas = cursos.map(([curso, lista]) => criarLinhaDoCurso(curso, lista));

  return el('section', {},
    cabecalho,
    ...linhas);
}

// ---------- tópicos ----------

// Map de tópico → quantidade de cursos e lista com as lições de todos eles
function agruparPorTopico() {
  const grupos = new Map();

  for (const [curso, lista] of estado.cursos) {
    const topico = metaDe(curso).topico || SEM_TOPICO;
    const grupo = grupos.get(topico) || { cursos: 0, lista: [] };
    grupo.cursos++;
    grupo.lista = grupo.lista.concat(lista);
    grupos.set(topico, grupo);
  }
  return grupos;
}

// "Sem tópico" fica por último; os outros, por lições concluídas e depois pelo nome
function compararTopicos([topicoA, grupoA], [topicoB, grupoB]) {
  if (topicoA === SEM_TOPICO) {
    return 1;
  }
  if (topicoB === SEM_TOPICO) {
    return -1;
  }

  const diferenca = feitos(grupoB.lista) - feitos(grupoA.lista);
  return diferenca || topicoA.localeCompare(topicoB, 'pt');
}

function criarLinhaDoTopico(topico, { cursos, lista }) {
  const feitas = textoDoNumero(feitos(lista));
  const total = textoDoNumero(lista.length);
  const texto = el('small', {
    textContent: `${plural(cursos, 'curso', 'cursos')} · ${feitas} de ${total} lições`,
  });

  return el('div', { className: 'progresso-linha' },
    criarBarra(topico, texto, lista));
}

function criarTopicos() {
  const grupos = [...agruparPorTopico()].sort(compararTopicos);
  const linhas = grupos.map(([topico, grupo]) => criarLinhaDoTopico(topico, grupo));
  const cabecalho = el('div', { className: 'titulo-secao' },
    el('h2', { textContent: 'Tópicos' }));

  return el('section', {},
    cabecalho,
    ...linhas);
}

// ---------- tela ----------

function criarAvisoVazio() {
  return vazio({
    simbolo: 'grafico',
    titulo: 'Nenhum progresso ainda',
    texto: 'Adicione um curso e assista à primeira aula para começar.',
    botao: 'Ir para a biblioteca',
    acao: () => {
      location.hash = '';
    },
  });
}

function textoDoResumo(feitas, segundos) {
  const licoes = plural(feitas, 'lição concluída', 'lições concluídas');
  if (segundos >= 60) {
    return `${licoes} e ${horas(segundos)} de estudo até agora.`;
  }
  return `${licoes} até agora.`;
}

export async function progresso(app) {
  const resumo = el('small', { textContent: 'Carregando…' });
  const corpo = el('div');
  const textos = el('div', {},
    el('h1', { textContent: 'Progresso' }),
    resumo);

  app.replaceChildren(el('div', { className: 'inicio home tela-progresso' },
    el('div', { className: 'topo' }, textos),
    corpo));

  let dados;
  try {
    dados = await historico();
  } catch (erro) {
    console.warn('Progresso não carregado', erro);
    resumo.textContent = 'Sua evolução nos estudos aparece aqui.';
    corpo.replaceChildren(semResposta(() => progresso(app)));
    return;
  }

  const licoes = [...estado.cursos.values()].flat();
  const feitas = feitos(licoes);

  if (!estado.cursos.size && !dados.dias.length) {
    resumo.textContent = 'Sua evolução nos estudos aparece aqui.';
    corpo.replaceChildren(criarAvisoVazio());
    return;
  }

  resumo.textContent = textoDoResumo(feitas, dados.segundos);
  const cartaoDoNivel = el('div', { className: 'bloco cartao-nivel' },
    criarNivel(feitas),
    criarNumeros(dados, feitas, licoes.length));
  const cursosETopicos = el('div', { className: 'cursos-topicos' },
    criarCursos(),
    criarTopicos());

  corpo.replaceChildren(
    cartaoDoNivel,
    el('h2', { textContent: 'Atividade' }),
    criarAtividade(dados),
    cursosETopicos,
  );
}
