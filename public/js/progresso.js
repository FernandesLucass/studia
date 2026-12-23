// Tela de progresso: nível, sequência, atividade, cursos e tópicos.
import { el, estado, feitos, iniciada } from './util.js';
import { icone } from './icones.js';
import { ir } from './telas.js';
import { capa, titulo, metaDe, duracoes, horas } from './meta.js';
import { porcento, linha } from './cartao.js';
import { vazio } from './vazio.js';
import { historico, hoje, textoDia } from './estudo.js';

const NIVEIS = [['Iniciante', 0, 'broto'], ['Explorador', 25, 'bussola'], ['Conquistador', 150, 'montanha'], ['Mestre', 500, 'coroa']];
const SEMANA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const PASSO = 16; // largura de um quadradinho com o espaço ao lado
const num = n => n.toLocaleString('pt-BR');
const plural = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
const diaDaSemana = n => (n + 3) % 7; // 0 = segunda-feira
const data = (n, opcoes) => new Date(n * 864e5).toLocaleDateString('pt-BR', { timeZone: 'UTC', ...opcoes });

// ---------- nível e números ----------
function nivel(feitas) {
  const i = NIVEIS.findLastIndex(([, minimo]) => feitas >= minimo);
  const [nome, minimo] = NIVEIS[i], proximo = NIVEIS[i + 1];
  const parte = proximo ? (feitas - minimo) / (proximo[1] - minimo) : 1;

  const anel = el('div', { className: 'anel-nivel', innerHTML: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/>
    ${parte ? `<circle class="cheio" cx="50" cy="50" r="44" pathLength="100" stroke-dasharray="${parte * 100} 100"/>` : ''}</svg>` });
  anel.append(el('small', { textContent: 'Nível' }), el('strong', { textContent: i + 1 }));

  const trilha = el('ol', { className: 'trilha' }, ...NIVEIS.map(([n, m, simbolo], j) => el('li', { className: j === i ? 'atual' : j < i ? 'passou' : '' },
    icone(simbolo), el('span', { textContent: n }), el('small', { textContent: m ? `${m} lições` : 'Início' }))));
  trilha.style.setProperty('--p', Math.min(1, (i + (proximo ? parte : 0)) / (NIVEIS.length - 1)));

  return el('div', { className: 'nivel' }, anel,
    el('div', { className: 'nivel-nome' }, el('h2', { textContent: nome }), el('small', {}, ...(proximo
      ? [el('b', { textContent: num(proximo[1] - feitas) }), ` ${proximo[1] - feitas === 1 ? 'lição' : 'lições'} para ${proximo[0]}`]
      : ['Você chegou ao nível máximo!']))), trilha);
}

function semana(h) {
  const inicio = hoje() - diaDaSemana(hoje());
  return el('div', { className: 'semana' }, ...SEMANA.map((nome, i) => {
    const n = inicio + i, estudou = h.marcados.has(n);
    return el('span', { className: (estudou ? 'estudou' : '') + (n === hoje() ? ' hoje' : ''),
      title: `${nome}: ${estudou ? 'estudou' : n > hoje() ? 'ainda não chegou' : 'sem estudo'}` }, el('i'), nome[0]);
  }));
}

function numeros(h, feitas, total) {
  const min = Math.round(h.segundos / 60);
  const bloco = (simbolo, rotulo, valor, unidade, extra) => el('div', { className: 'numero' },
    el('span', { className: 'numero-rotulo' }, icone(simbolo), rotulo),
    el('div', {}, el('strong', { textContent: valor }), ' ', el('small', { textContent: unidade })), extra);
  const texto = t => el('small', { textContent: t });
  const pct = total ? Math.floor(feitas / total * 100) || (feitas ? '<1' : 0) : 0;
  return el('div', { className: 'numeros' + (h.hoje ? ' estudou-hoje' : '') },
    bloco('fogo', 'Sequência atual', h.atual, h.atual === 1 ? 'dia' : 'dias', semana(h)),
    bloco('trofeu', 'Maior sequência', h.maior, h.maior === 1 ? 'dia' : 'dias', texto(h.maior ? 'Seu recorde' : 'Estude hoje para começar')),
    min < 60 ? bloco('relogio', 'Tempo de estudo', min, min === 1 ? 'minuto' : 'minutos', texto(media(h)))
      : bloco('relogio', 'Tempo de estudo', num(Math.floor(min / 60)), `h ${min % 60} min`, texto(media(h))),
    bloco('certo', 'Lições concluídas', num(feitas), `de ${num(total)}`,
      el('div', { className: 'com-porcento' }, el('progress', { value: feitas, max: total || 1 }), el('b', { textContent: pct + '%' }))));
}
const media = h => h.dias.length && h.segundos >= 60
  ? `Cerca de ${horas(Math.max(60, h.segundos / h.dias.length))} por dia de estudo` : 'Conta enquanto o vídeo toca';

// ---------- atividade ----------
function atividade(h) {
  const n = hoje(), mes = textoDia(n).slice(0, 7), ultimo = h.dias.at(-1);
  const quando = ultimo == null ? 'Nenhum' : n === ultimo ? 'Hoje' : n - ultimo === 1 ? 'Ontem' : data(ultimo, { day: 'numeric', month: 'short' });
  const dado = (valor, texto) => el('span', {}, el('strong', { textContent: valor }), ' ', el('small', { textContent: texto }));
  const mapa = el('div', { className: 'mapa' });

  const quadrado = d => {
    const r = h.porDia.get(d), partes = [];
    if (r?.segundos >= 60) partes.push(horas(r.segundos));
    if (r?.vistas) partes.push(plural(r.vistas, 'lição concluída', 'lições concluídas'));
    return el('i', { className: h.marcados.has(d) ? 'estudou' : '',
      title: `${data(d, { day: 'numeric', month: 'long', year: 'numeric' })}: ${partes.join(', ') || 'sem estudo'}` });
  };
  // cada coluna é uma semana; mostra quantas couberem na largura
  const desenhar = semanas => {
    const segunda = n - diaDaSemana(n) - (semanas - 1) * 7;
    let anterior = '', ultimoRotulo = -9;
    mapa.replaceChildren(...Array.from({ length: semanas }, (_, s) => {
      const inicio = segunda + s * 7, nomeMes = data(inicio, { month: 'short' });
      const mostrar = nomeMes !== anterior && s - ultimoRotulo > 2 && s < semanas - 1;
      anterior = nomeMes;
      if (mostrar) ultimoRotulo = s;
      return el('div', {}, el('small', { textContent: mostrar ? nomeMes : '' }),
        ...Array.from({ length: 7 }, (_, d) => inicio + d).filter(d => d <= n).map(quadrado));
    }));
  };
  let colunas = 0;
  new ResizeObserver(([e]) => {
    const cabem = Math.max(4, Math.floor((e.contentRect.width + 3) / PASSO));
    if (cabem !== colunas) desenhar(colunas = cabem);
  }).observe(mapa);

  return el('div', { className: 'bloco atividade' },
    el('div', { className: 'atividade-topo' },
      dado(num(h.dias.length), h.dias.length === 1 ? 'dia de estudo' : 'dias de estudo'),
      dado(h.dias.filter(d => textoDia(d).startsWith(mes)).length, 'neste mês'), dado(quando, 'último estudo'),
      el('span', { className: 'legenda' }, el('i'), 'Sem estudo', el('i', { className: 'estudou' }), 'Estudou')),
    el('div', { className: 'mapa-linha' },
      el('div', { className: 'mapa-dias' }, ...['Seg', '', 'Qua', '', 'Sex', '', ''].map(d => el('small', { textContent: d }))), mapa));
}

// ---------- cursos e tópicos ----------
const barra = (nome, texto, lista) => el('div', { className: 'progresso-dados' },
  el('div', {}, el('span', { textContent: nome }), el('b', { textContent: porcento(lista) + '%' })), texto, linha(lista));

function cursos() {
  const parte = l => l.length ? feitos(l) / l.length : 0;
  const todos = [...estado.cursos].sort((a, b) => b[1].some(iniciada) - a[1].some(iniciada) || parte(b[1]) - parte(a[1])
    || titulo(a[0]).localeCompare(titulo(b[0]), 'pt', { numeric: true }));
  const concluidos = todos.filter(([, l]) => l.length && feitos(l) === l.length).length;
  const andamento = todos.filter(([, l]) => l.some(iniciada)).length - concluidos;
  return el('section', {},
    el('div', { className: 'titulo-secao' }, el('h2', { textContent: 'Cursos' }),
      el('small', { textContent: `${andamento} em andamento · ${plural(concluidos, 'concluído', 'concluídos')}` })),
    ...todos.map(([c, l]) => {
      const base = `${num(feitos(l))} de ${num(l.length)} lições`, texto = el('small', { textContent: base });
      duracoes(c).then(t => {
        const falta = l.filter(k => !estado.progresso[k]?.visto).reduce((s, k) => s + (t[k] || 0), 0);
        if (falta >= 60) texto.textContent = `${base} · ${horas(falta)} restantes`;
      });
      return el('button', { className: 'progresso-linha', onclick: () => ir(c, null) }, capa(c), barra(titulo(c), texto, l));
    }));
}

function topicos() {
  const grupos = new Map();
  for (const [c, l] of estado.cursos) {
    const nome = metaDe(c).topico || 'Sem tópico', g = grupos.get(nome) || { cursos: 0, lista: [] };
    g.cursos++; g.lista = g.lista.concat(l);
    grupos.set(nome, g);
  }
  // "Sem tópico" fica por último
  const ordem = [...grupos].sort(([a, x], [b, y]) => (a === 'Sem tópico') - (b === 'Sem tópico')
    || feitos(y.lista) - feitos(x.lista) || a.localeCompare(b, 'pt'));
  return el('section', {}, el('div', { className: 'titulo-secao' }, el('h2', { textContent: 'Tópicos' })),
    ...ordem.map(([nome, g]) => el('div', { className: 'progresso-linha' }, barra(nome,
      el('small', { textContent: `${plural(g.cursos, 'curso', 'cursos')} · ${num(feitos(g.lista))} de ${num(g.lista.length)} lições` }), g.lista))));
}

export async function progresso(app) {
  const resumo = el('small', { textContent: 'Carregando…' }), corpo = el('div');
  app.replaceChildren(el('div', { className: 'inicio home tela-progresso' },
    el('div', { className: 'topo' }, el('div', {}, el('h1', { textContent: 'Progresso' }), resumo)), corpo));

  const h = await historico(), todas = [...estado.cursos.values()].flat(), feitas = feitos(todas);
  if (!estado.cursos.size && !h.dias.length) {
    resumo.textContent = 'Sua evolução nos estudos aparece aqui.';
    return corpo.replaceChildren(vazio({ simbolo: 'grafico', titulo: 'Nenhum progresso ainda',
      texto: 'Adicione um curso e assista à primeira aula para começar.',
      botao: 'Ir para a biblioteca', acao: () => location.hash = '' }));
  }
  resumo.textContent = `${plural(feitas, 'lição concluída', 'lições concluídas')}`
    + (h.segundos >= 60 ? ` e ${horas(h.segundos)} de estudo até agora.` : ' até agora.');
  corpo.replaceChildren(el('div', { className: 'bloco cartao-nivel' }, nivel(feitas), numeros(h, feitas, todas.length)),
    el('h2', { textContent: 'Atividade' }), atividade(h),
    el('div', { className: 'cursos-topicos' }, cursos(), topicos()));
}
