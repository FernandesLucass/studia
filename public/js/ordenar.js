// Menu de ordenação da biblioteca.
import { el, estado, feitos, iniciada } from './util.js';
import { titulo } from './meta.js';
import { icone } from './icones.js';

const recente = l => Math.max(0, ...l.filter(iniciada).map(k => estado.progresso[k].em || 0));
const progresso = l => l.length ? feitos(l) / l.length : 0;
const porTitulo = ([a], [b]) => titulo(a).localeCompare(titulo(b), 'pt', { numeric: true });

const OPCOES = {
  'Assistido recentemente': (a, b) => recente(b[1]) - recente(a[1]) || porTitulo(a, b),
  'Maior progresso': (a, b) => progresso(b[1]) - progresso(a[1]) || porTitulo(a, b),
  'Título': porTitulo
};
let escolhida = 'Assistido recentemente';
export const ordenar = cursos => [...cursos].sort(OPCOES[escolhida]);

export function menuOrdem(aoMudar) {
  const rotulo = el('span', { textContent: escolhida });
  const painel = el('div', { className: 'painel-topicos painel-ordem', hidden: true });
  const desenhar = () => {
    const n = estado.cursos.size;
    painel.replaceChildren(...Object.keys(OPCOES).map(nome => el('button', {
      textContent: nome + (nome === escolhida ? '  ✓' : ''),
      onclick: () => { escolhida = rotulo.textContent = nome; painel.hidden = true; desenhar(); aoMudar(); }
    })), el('small', { textContent: `${n} ${n === 1 ? 'curso' : 'cursos'} na sua biblioteca` }));
  };
  desenhar();
  const botao = el('button', { className: 'botao-ordem', onclick: () => painel.hidden = !painel.hidden }, rotulo, icone('ordem'));
  return el('div', { className: 'ordem', onfocusout: e => { if (!e.currentTarget.contains(e.relatedTarget)) painel.hidden = true; } },
    botao, painel);
}