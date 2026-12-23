// Janela que só apaga tudo depois de digitar a frase.
import { el, enviar } from './util.js';
const FRASE = 'apagar tudo';

export function apagarTudo() {
  const certo = () => campo.value.trim().toLowerCase() === FRASE;
  const campo = el('input', { placeholder: FRASE, autocomplete: 'off', spellcheck: false, ariaLabel: 'Digite apagar tudo',
    oninput: () => { botao.disabled = !certo(); } });
  const botao = el('button', { className: 'principal perigo', textContent: 'Apagar tudo', disabled: true });
  const janela = el('dialog', { className: 'dialogo' }, el('h2', { textContent: 'Apagar todos os dados?' }),
    el('p', { textContent: 'Todos os cursos, o progresso, o histórico de estudo, as anotações, as capas e as configurações serão apagados. Não dá para desfazer.' }),
    el('p', { textContent: 'Seus vídeos e arquivos continuam no computador. Se quiser guardar algo, baixe uma cópia de segurança antes.' }),
    el('form', { onsubmit: async e => {
      e.preventDefault();
      if (!certo() || botao.disabled) return;
      botao.disabled = true;
      try { await enviar('/api/apagar-tudo', { frase: FRASE }); }
      catch { botao.disabled = false; return; }
      localStorage.clear();
      location.replace('/');
    } }, el('label', {}, el('span', {}, 'Para confirmar, digite ', el('b', { textContent: FRASE })), campo),
      el('div', { className: 'barra' }, el('button', { type: 'button', textContent: 'Cancelar', onclick: () => janela.close() }), botao)));
  janela.onclose = () => janela.remove();
  document.body.append(janela);
  janela.showModal();
  campo.focus();
}
