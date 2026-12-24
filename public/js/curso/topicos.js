// Tópicos em blocos: clicar em um escolhe, e o último bloco cria um novo.
import { el } from '../base/util.js';
import { emOrdem, acharTopico, TAMANHO_DO_TOPICO } from '../base/topicos.js';

const SEM_TOPICO = 'Sem tópico';

// O tópico novo só vai para o banco quando o curso é salvo.
export function seletorTopico(topicos, atual, aoEscolher) {
  const blocos = el('div', { className: 'topicos' });
  const opcoes = [...topicos];
  let escolhido = atual;

  function escolher(topico) {
    escolhido = topico;
    desenhar();
    aoEscolher(topico);
  }

  function criarBloco(topico) {
    const bloco = el('button', {
      className: 'topico',
      textContent: topico || SEM_TOPICO,
      onclick: () => escolher(topico),
    });
    bloco.setAttribute('aria-pressed', topico === escolhido);
    return bloco;
  }

  function adicionar(nome) {
    if (nome.toLowerCase() === SEM_TOPICO.toLowerCase()) {
      escolher('');
      return;
    }

    const existente = acharTopico(opcoes, nome);
    if (!existente) {
      opcoes.push(nome);
    }
    escolher(existente || nome);
  }

  // troca o bloco "+ Novo tópico" por um campo de texto
  function abrirCampo(evento) {
    let terminou = false; // tirar o campo da tela também dispara o "onblur"

    function terminar(nome) {
      if (terminou) {
        return;
      }
      terminou = true;

      if (nome) {
        adicionar(nome);
      } else {
        desenhar();
      }
    }

    function usarTecla(tecla) {
      if (tecla.key === 'Enter' && !tecla.isComposing) {
        tecla.preventDefault();
        terminar(campo.value.trim());
      }
      if (tecla.key === 'Escape') {
        terminar('');
      }
    }

    const campo = el('input', {
      className: 'topico-novo',
      placeholder: 'Nome do tópico',
      ariaLabel: 'Nome do tópico novo',
      maxLength: TAMANHO_DO_TOPICO,
      onkeydown: usarTecla,
      onblur: () => terminar(campo.value.trim()),
    });
    evento.currentTarget.replaceWith(campo);
    campo.focus();
  }

  function desenhar() {
    // o texto vazio é a opção "Sem tópico"
    const nomes = ['', ...emOrdem(opcoes)];
    const blocoNovo = el('button', {
      className: 'topico criar',
      textContent: '+ Novo tópico',
      onclick: abrirCampo,
    });
    blocos.replaceChildren(...nomes.map(criarBloco), blocoNovo);
  }

  desenhar();
  return el('div', { className: 'grupo' },
    'Tópico',
    blocos);
}
