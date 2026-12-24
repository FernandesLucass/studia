// Botões "Reiniciar" e "Remover" da tela de edição.
import { el, enviar, carregar } from '../base/util.js';
import { icone } from '../componentes/icones.js';
import { confirmar } from '../componentes/dialogo.js';
import { titulo } from '../base/meta.js';
import { esquecerPendencias } from '../base/saida.js';

const AVISO_REINICIAR = 'Apaga o que foi assistido: aulas concluídas e onde você parou. '
  + 'O curso volta para "Não iniciado". Anotações e favoritos continuam.';

const AVISO_REMOVER = 'O curso sai da biblioteca. '
  + 'Os arquivos no computador não são apagados. '
  + 'Progresso e anotações ficam guardados e voltam se você adicionar a mesma pasta.';

function criarBotaoReiniciar(curso) {
  const rotulo = el('span', { textContent: 'Reiniciar curso' });

  async function reiniciar() {
    await enviar('/api/reiniciar', { pasta: curso });
    await carregar();
    rotulo.textContent = 'Curso reiniciado ✓';
  }

  function perguntar() {
    confirmar(`Reiniciar "${titulo(curso)}"?`, AVISO_REINICIAR, 'Reiniciar', reiniciar);
  }

  return el('button', { className: 'acao vassoura-acao', onclick: perguntar },
    icone('vassoura'),
    rotulo);
}

function criarBotaoRemover(curso) {
  async function remover() {
    await enviar('/api/cursos', { pasta: curso, remover: true });
    await carregar();
    esquecerPendencias();
    location.hash = '';
  }

  function perguntar() {
    confirmar(`Remover "${titulo(curso)}"?`, AVISO_REMOVER, 'Remover', remover, 'perigo');
  }

  return el('button', { className: 'acao lixo-acao', onclick: perguntar },
    icone('lixeira'),
    el('span', { textContent: 'Remover curso' }));
}

export function acoesCurso(curso) {
  return el('div', { className: 'barra' },
    criarBotaoReiniciar(curso),
    criarBotaoRemover(curso));
}
