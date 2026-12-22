// Botões "Reiniciar" e "Remover" da tela de edição.
import { el, enviar, carregar } from './util.js';
import { icone } from './icones.js';
import { confirmar } from './dialogo.js';
import { titulo } from './meta.js';

export function acoesCurso(curso) {
  const rotulo = el('span', { textContent: 'Reiniciar curso' });
  const reiniciar = el('button', { className: 'acao vassoura-acao', onclick: () => confirmar(
    `Reiniciar "${titulo(curso)}"?`,
    'Apaga o que foi assistido: aulas concluídas e onde você parou. O curso volta para "Não iniciado". Anotações e favoritos continuam.',
    'Reiniciar', async () => {
      await enviar('/api/reiniciar', { pasta: curso }); await carregar();
      rotulo.textContent = 'Curso reiniciado ✓';
    }) }, icone('vassoura'), rotulo);

  const remover = el('button', { className: 'acao lixo-acao', onclick: () => confirmar(
    `Remover "${titulo(curso)}"?`,
    'O curso sai da biblioteca. Os arquivos no computador não são apagados. Progresso e anotações ficam guardados e voltam se você adicionar a mesma pasta.',
    'Remover', async () => {
      await enviar('/api/cursos', { pasta: curso, remover: true }); await carregar();
      location.hash = '';
    }, 'perigo') }, icone('lixeira'), el('span', { textContent: 'Remover curso' }));

  return el('div', { className: 'barra' }, reiniciar, remover);
}