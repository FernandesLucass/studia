// Card de curso, usado na tela inicial e nos favoritos.
import { el, feitos } from '../base/util.js';
import { ir } from '../base/navegacao.js';
import { capa } from '../base/meta.js';

// porcentagem de arquivos vistos, de 0 a 100
export function porcento(lista) {
  if (!lista.length) {
    return 0;
  }
  return Math.floor(feitos(lista) / lista.length * 100);
}

// barra de progresso
export function linha(lista) {
  return el('progress', { value: feitos(lista), max: lista.length || 1 });
}

export function cartao(curso, lista, { topico = '', data = '' }) {
  let resumo = `${porcento(lista)}% · ${feitos(lista)} de ${lista.length}`;
  if (topico) {
    resumo += ` · ${topico}`;
  }

  const informacoes = el('div', { className: 'cartao-info' },
    el('small', { textContent: resumo }),
    el('small', { textContent: data }));

  return el('button', { className: 'cartao', onclick: () => ir(curso, null) },
    capa(curso),
    linha(lista),
    informacoes);
}
