// Card de curso, usado na tela inicial e nos favoritos.
import { el, feitos } from './util.js';
import { ir } from './telas.js';
import { capa } from './meta.js';

export const porcento = l => l.length ? Math.floor(feitos(l) / l.length * 100) : 0;
export const linha = l => el('progress', { value: feitos(l), max: l.length || 1 });

export const cartao = (curso, lista, { topico = '', data = '' }) => el('button', { className: 'cartao', onclick: () => ir(curso, null) },
  capa(curso), linha(lista),
  el('div', { className: 'cartao-info' },
    el('small', { textContent: `${porcento(lista)}% · ${feitos(lista)} de ${lista.length}` + (topico && ' · ' + topico) }),
    el('small', { textContent: data })));
