// Janela de confirmação usada no app todo.
import { el } from './util.js';

export function confirmar(titulo, texto, rotulo, acao, classe = '') {
  const janela = el('dialog', { className: 'dialogo' }, el('h2', { textContent: titulo }), el('p', { textContent: texto }));
  janela.append(el('div', { className: 'barra' },
    el('button', { textContent: 'Cancelar', onclick: () => janela.close() }),
    el('button', { className: 'principal ' + classe, textContent: rotulo, onclick: () => { janela.close(); acao(); } })));
  janela.onclose = () => janela.remove();
  document.body.append(janela);
  janela.showModal();
}