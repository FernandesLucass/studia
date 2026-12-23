// Tela padrão para quando não há nada para mostrar.
import { el } from './util.js';
import { icone } from './icones.js';

// simbolo: ícone do selo · botao e acao são opcionais · menor: versão compacta, para caber abaixo de outros conteúdos
export function vazio({ simbolo, titulo, texto, botao, acao, menor }) {
  const folha = () => el('span', { className: 'folha' }, el('i'), el('i'), el('i'), el('i'));
  const desenho = el('div', { className: 'folhas' }, folha(), folha(), folha(),
    el('span', { className: 'selo' }, icone(simbolo)));
  desenho.setAttribute('aria-hidden', 'true');
  return el('div', { className: 'vazio' + (menor ? ' menor' : '') }, desenho,
    el('h2', { textContent: titulo }), el('p', { textContent: texto }),
    botao ? el('button', { textContent: botao, onclick: acao }) : '');
}
