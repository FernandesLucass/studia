// Tela de busca e as que ainda virão.
import { el, estado, nomeDe } from './util.js';
import { vazio } from './vazio.js';

// abre o curso na aula k; momento (em segundos) é opcional
export function ir(curso, k, momento = null) {
  estado.abrir = k;
  estado.momento = momento;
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

export function tela(nome, app) {
  const titulos = { busca: 'Buscar', progresso: 'Progresso', config: 'Configurações' };
  const corpo = el('div');
  app.replaceChildren(el('div', { className: 'inicio' }, el('h1', { textContent: titulos[nome] || 'Studia' }), corpo));
  if (nome === 'busca') corpo.append(...filtrar(c => simples(nomeDe(c)).includes(simples(estado.termo || ''))));
  else corpo.textContent = 'Em breve.';
}
