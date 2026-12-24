// Janela de confirmação usada no app todo.
import { el } from '../base/util.js';

// rotulo: texto do botão que confirma · acao: o que fazer ao confirmar · classe: estilo do botão
// rotuloCancelar: texto do botão que só fecha a janela
export function confirmar(
  titulo,
  texto,
  rotulo,
  acao,
  classe = '',
  rotuloCancelar = 'Cancelar',
) {
  const botaoCancelar = el('button', {
    textContent: rotuloCancelar,
    onclick: () => janela.close(),
  });
  const botaoConfirmar = el('button', {
    className: 'principal ' + classe,
    textContent: rotulo,
    onclick: () => {
      janela.close();
      acao();
    },
  });

  const janela = el('dialog', { className: 'dialogo' },
    el('h2', { textContent: titulo }),
    el('p', { textContent: texto }),
    el('div', { className: 'barra' }, botaoCancelar, botaoConfirmar));

  janela.onclose = () => janela.remove();
  document.body.append(janela);
  janela.showModal();
}
