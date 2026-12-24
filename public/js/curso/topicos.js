// Lista suspensa de tópicos, com opção de criar um novo.
import { el } from '../base/util.js';

function nomeDoTopico(topico) {
  return topico || 'Sem tópico';
}

// opcoes: Set com os tópicos; os novos são incluídos nele
export function seletorTopico(opcoes, atual, aoEscolher) {
  const botao = el('button', { className: 'selecao', onclick: abrirOuFechar });
  const painel = el('div', { className: 'painel-topicos', hidden: true });
  const campoNovo = el('input', {
    placeholder: '+ Novo tópico (Enter)',
    onkeydown: criarComEnter,
  });

  function abrirOuFechar() {
    painel.hidden = !painel.hidden;
  }

  function escreverNoBotao(topico) {
    botao.textContent = nomeDoTopico(topico) + ' ▾';
  }

  function escolher(topico) {
    escreverNoBotao(topico);
    painel.hidden = true;
    aoEscolher(topico);
    desenhar(topico);
  }

  function criarComEnter(evento) {
    const topico = campoNovo.value.trim();
    if (evento.key !== 'Enter' || !topico) {
      return;
    }

    opcoes.add(topico);
    campoNovo.value = '';
    escolher(topico);
  }

  function criarOpcao(topico, marcado) {
    const marca = topico === marcado ? '  ✓' : '';
    return el('button', {
      textContent: nomeDoTopico(topico) + marca,
      onclick: () => escolher(topico),
    });
  }

  function desenhar(marcado) {
    // o texto vazio é a opção "Sem tópico"
    const topicos = ['', ...opcoes];
    const botoes = topicos.map(topico => criarOpcao(topico, marcado));
    painel.replaceChildren(...botoes, campoNovo);
  }

  // fecha quando o foco vai para fora da lista
  function fecharAoSair(evento) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) {
      painel.hidden = true;
    }
  }

  escreverNoBotao(atual);
  desenhar(atual);

  return el('div', { className: 'grupo', onfocusout: fecharAoSair },
    'Tópico',
    botao,
    painel);
}
