// Tela de anotações: cards separados por data ou por curso.
import { el, estado, nomeDe, tipo, enviar, diasAtras } from './util.js';
import { ir } from './telas.js';
import { capa, titulo } from './meta.js';
import { criarEditor, tempo } from './editor.js';
import { conteudo, ligar, opcoes } from './nota.js';
import { criarFiltros } from './filtros.js';
import { vazio } from './vazio.js';

let aba = 'Recentes';
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const hora = d => new Date(d).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function dia(data) {
  if (!data) return 'Sem data';
  const dias = diasAtras(data), d = new Date(data);
  if (dias <= 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long',
    year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}

function cartao({ curso, k, n }, mandar) {
  const temTempo = tipo(k)[1] === 'video', html = conteudo(n, temTempo), recentes = aba === 'Recentes';
  const abrir = momento => ir(curso, k, momento);

  const foto = capa(curso);
  if (temTempo && n.t != null) foto.append(el('button', { className: 'selo-tempo', title: 'Ir para este momento',
    textContent: '▶ ' + tempo(n.t), onclick: () => abrir(n.t) }));
  const texto = el('div', { className: 'texto', innerHTML: html });
  if (temTempo) ligar(texto, abrir);

  const quando = !n.criadaEm ? '' : recentes ? hora(n.criadaEm) : `${dia(n.criadaEm)}, ${hora(n.criadaEm)}`;
  const editar = () => {
    const edicao = criarEditor({ temTempo, inicial: html,
      aoSalvar: nota => mandar(k, { nota: { ...nota, id: n.id } }),
      aoCancelar: () => edicao.caixa.replaceWith(texto, rodape) });
    rodape.remove();
    texto.replaceWith(edicao.caixa);
    edicao.focar();
  };
  const rodape = el('div', { className: 'rodape-nota' }, el('small', { textContent: quando }),
    opcoes(editar, () => mandar(k, { apagar: n.id })));

  // o card inteiro abre a aula, menos os botões e o campo de edição
  return el('article', { className: 'cartao-nota', onclick: e => { if (!e.target.closest('button,.caixa-nota')) abrir(); } },
    foto, el('button', { className: 'titulo-nota', textContent: nomeDe(k).replace(/\.[^.]+$/, ''), onclick: () => abrir() }),
    recentes ? el('small', { textContent: titulo(curso) }) : '', texto, rodape);
}

export async function anotacoes(app) {
  let todas = null;
  const area = el('div'), resumo = el('small', { textContent: 'Carregando…' });

  const desenhar = () => {
    if (!todas) return;
    const cursos = new Set(todas.map(x => x.curso)).size;
    resumo.textContent = todas.length
      ? `${plural(todas.length, 'anotação', 'anotações')} em ${plural(cursos, 'curso', 'cursos')}.`
      : 'O que você anotar nas aulas fica guardado aqui.';
    if (!todas.length) return area.replaceChildren(vazio({ simbolo: 'anotacao', titulo: 'Nenhuma anotação ainda',
      texto: 'Escreva um comentário abaixo de uma aula e ele aparece aqui.',
      botao: 'Ir para a biblioteca', acao: () => location.hash = '' }));

    const recentes = aba === 'Recentes', grupos = new Map();
    const ordem = recentes ? [...todas].sort((a, b) => (b.n.criadaEm || '').localeCompare(a.n.criadaEm || '')) : todas;
    for (const x of ordem) {
      const nome = recentes ? dia(x.n.criadaEm) : x.curso;
      grupos.set(nome, [...(grupos.get(nome) || []), x]);
    }
    area.replaceChildren(...[...grupos].map(([nome, notas]) => el('section', { className: 'grupo-notas' },
      el('h2', {}, recentes ? '' : capa(nome), recentes ? nome : titulo(nome), el('small', { textContent: notas.length })),
      el('div', { className: 'grade' }, ...notas.map(x => cartao(x, mandar))))));
  };
  const carregar = async () => {
    const notas = await (await fetch('/api/notas')).json();
    todas = [...estado.cursos].flatMap(([curso, lista]) => lista.flatMap(k => (notas[k] || []).map(n => ({ curso, k, n }))));
    desenhar();
  };
  const mandar = async (chave, dados) => { await enviar('/api/notas', { chave, ...dados }); await carregar(); };

  const { bloco, entrar } = criarFiltros(['Recentes', 'Por curso'], aba, area, nome => { aba = nome; desenhar(); });
  app.replaceChildren(el('div', { className: 'inicio home com-abas' },
    el('div', { className: 'topo' }, el('div', {}, el('h1', { textContent: 'Anotações' }), resumo), bloco), area));
  entrar();
  await carregar();
}
