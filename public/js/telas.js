// Telas de busca, anotações e as que ainda virão.
import { el, estado, nomeDe } from './util.js';
import { limpar } from './editor.js';
import { vazio } from './vazio.js';

export function ir(curso, k) {
  estado.abrir = k;
  const destino = '#' + encodeURIComponent(curso);
  if (location.hash === destino) dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = destino;
}

const simples = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const semExtensao = k => nomeDe(k).replace(/\.[^.]+$/, '');
const item = (curso, k) => el('button', { className: 'resultado', onclick: () => ir(curso, k) },
  k ? semExtensao(k) : nomeDe(curso), el('small', { textContent: k ? nomeDe(curso) : 'Curso' }));

function filtrar(serve) {
  const achados = [];
  for (const [curso, lista] of estado.cursos) {
    if (serve(curso)) achados.push(item(curso));
    achados.push(...lista.filter(serve).map(k => item(curso, k)));
  }
  return achados.length ? achados.slice(0, 100) : [vazio({ simbolo: 'busca', titulo: 'Nada encontrado',
    texto: 'Nenhum curso ou aula tem esse nome. Tente outra palavra.' })];
}

async function anotacoes(corpo, recentes) {
  const notas = await (await fetch('/api/notas')).json();
  const todas = [...estado.cursos].flatMap(([curso, lista]) =>
    lista.flatMap(k => (notas[k] || []).map(n => ({ curso, k, n }))));
  const data = x => x.n.editadaEm || x.n.criadaEm || '';
  if (recentes) todas.sort((a, b) => data(b).localeCompare(data(a)));
  let grupo;
  corpo.replaceChildren(...todas.flatMap(({ curso, k, n }) => {
    const texto = el('div', { className: 'texto' });
    if (n.html != null) texto.innerHTML = limpar(n.html); else texto.textContent = n.txt;
    const bloco = el('div', { className: 'nota' }, el('div', { className: 'texto' }, item(curso, k), texto));
    if (recentes || grupo === curso) return [bloco];
    grupo = curso;
    return [el('h3', { textContent: nomeDe(curso) }), bloco];
  }));
  if (!todas.length) corpo.replaceChildren(vazio({ simbolo: 'anotacao', titulo: 'Nenhuma anotação ainda',
    texto: 'Escreva um comentário abaixo de uma aula e ele aparece aqui.',
    botao: 'Ir para a biblioteca', acao: () => location.hash = '' }));
}

export function tela(nome, app) {
  const titulos = { busca: 'Buscar', anotacoes: 'Anotações', progresso: 'Progresso', config: 'Configurações' };
  const corpo = el('div');
  app.replaceChildren(el('div', { className: 'inicio' }, el('h1', { textContent: titulos[nome] || 'Studia' }), corpo));
  if (nome === 'busca') corpo.append(...filtrar(c => simples(nomeDe(c)).includes(simples(estado.termo || ''))));
  else if (nome === 'anotacoes') {
    const lista = el('div');
    corpo.append(el('div', { className: 'barra' },
      el('button', { textContent: 'Por curso', onclick: () => anotacoes(lista, false) }),
      el('button', { textContent: 'Recentes', onclick: () => anotacoes(lista, true) })), lista);
    anotacoes(lista, false);
  } else corpo.textContent = 'Em breve.';
}