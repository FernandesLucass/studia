// Janela que só apaga tudo depois de digitar a frase.
import { el, enviar } from '../base/util.js';

const FRASE = 'apagar tudo';

const AVISO = 'Todos os cursos, o progresso, o histórico de estudo, as anotações, as capas '
  + 'e as configurações serão apagados. Não dá para desfazer.';

const SUGESTAO = 'Seus vídeos e arquivos continuam no computador. '
  + 'Se quiser guardar algo, baixe uma cópia de segurança antes.';

export function apagarTudo() {
  function fraseEstaCerta() {
    return campo.value.trim().toLowerCase() === FRASE;
  }

  async function apagar(evento) {
    evento.preventDefault();
    if (!fraseEstaCerta() || botaoApagar.disabled) {
      return;
    }

    botaoApagar.disabled = true; // evita enviar duas vezes
    try {
      await enviar('/api/apagar-tudo', { frase: FRASE });
    } catch {
      botaoApagar.disabled = false; // "enviar" já avisou do erro
      return;
    }

    localStorage.clear();
    location.replace('/');
  }

  const campo = el('input', {
    placeholder: FRASE,
    autocomplete: 'off',
    spellcheck: false,
    ariaLabel: 'Digite apagar tudo',
    oninput: () => {
      botaoApagar.disabled = !fraseEstaCerta();
    },
  });
  const botaoApagar = el('button', {
    className: 'principal perigo',
    textContent: 'Apagar tudo',
    disabled: true,
  });
  const botaoCancelar = el('button', {
    type: 'button', // sem isto, o botão enviaria o formulário
    textContent: 'Cancelar',
    onclick: () => janela.close(),
  });

  const pedido = el('span', {},
    'Para confirmar, digite ',
    el('b', { textContent: FRASE }));
  const formulario = el('form', { onsubmit: apagar },
    el('label', {}, pedido, campo),
    el('div', { className: 'barra' }, botaoCancelar, botaoApagar));

  const janela = el('dialog', { className: 'dialogo' },
    el('h2', { textContent: 'Apagar todos os dados?' }),
    el('p', { textContent: AVISO }),
    el('p', { textContent: SUGESTAO }),
    formulario);

  janela.onclose = () => janela.remove();
  document.body.append(janela);
  janela.showModal();
  campo.focus();
}
