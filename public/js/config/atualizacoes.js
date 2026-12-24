// Botão "Procurar atualizações" da tela de configurações.
import { el } from '../base/util.js';

const MENSAGENS = {
  'em dia': 'Você já tem a versão mais nova.',
  nenhuma: 'Nenhuma versão foi publicada ainda.',
};

async function buscarResposta() {
  const resposta = await fetch('/api/atualizacao');
  if (!resposta.ok) {
    throw new Error(resposta.status);
  }
  return resposta.json();
}

// mensagem: elemento em que o resultado é escrito
export function botaoAtualizar(mensagem) {
  mensagem.setAttribute('role', 'status');

  function mostrarResposta({ situacao, versao, pagina }) {
    if (situacao !== 'nova') {
      mensagem.textContent = MENSAGENS[situacao];
      return;
    }

    mensagem.textContent = `A versão ${versao} está disponível. `
      + 'Baixe e instale por cima: seus dados continuam no lugar.';
    botao.replaceWith(el('a', {
      className: 'botao',
      href: pagina,
      target: '_blank',
      rel: 'noopener',
      textContent: 'Abrir página',
    }));
  }

  async function procurar() {
    botao.disabled = true;
    mensagem.textContent = 'Procurando…';

    try {
      mostrarResposta(await buscarResposta());
    } catch (erro) {
      console.warn('Sem resposta sobre atualizações', erro);
      mensagem.textContent = 'Não consegui procurar. Confira a internet e tente de novo.';
    }
    botao.disabled = false;
  }

  const botao = el('button', { textContent: 'Procurar atualizações', onclick: procurar });
  return botao;
}
