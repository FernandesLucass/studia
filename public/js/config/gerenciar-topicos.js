// Lista de tópicos das configurações: criar, renomear e apagar.
import { el, estado } from '../base/util.js';
import { metaDe } from '../base/meta.js';
import {
  emOrdem,
  criarTopico,
  renomearTopico,
  apagarTopico,
  TAMANHO_DO_TOPICO,
} from '../base/topicos.js';
import { vigiar, aoSair, temPendencia } from '../base/saida.js';
import { icone } from '../componentes/icones.js';
import { confirmar } from '../componentes/dialogo.js';

function contarCursos(topico) {
  return [...estado.cursos.keys()].filter(curso => metaDe(curso).topico === topico).length;
}

function textoDaContagem(quantidade) {
  if (!quantidade) {
    return 'Nenhum curso';
  }
  return quantidade === 1 ? '1 curso' : `${quantidade} cursos`;
}

function textoAoApagar(quantidade) {
  if (!quantidade) {
    return 'Nenhum curso usa este tópico.';
  }

  if (quantidade === 1) {
    return '1 curso fica sem tópico, mas continua na biblioteca.';
  }
  return `${quantidade} cursos ficam sem tópico, mas continuam na biblioteca.`;
}

// Formulário com um campo, usado para criar e para renomear.
// aoEnviar(nome) devolve a mensagem de erro, ou null se deu certo
// aoCancelar é opcional: sem ele, não há botão Cancelar
function criarFormulario({ valor, dica, rotulo, aoEnviar, aoCancelar }) {
  const campo = el('input', {
    value: valor,
    placeholder: dica,
    ariaLabel: dica,
    maxLength: TAMANHO_DO_TOPICO,
  });
  const aviso = el('small', { className: 'topico-erro' });
  aviso.setAttribute('role', 'alert');
  const botaoEnviar = el('button', { textContent: rotulo });

  async function enviar(evento) {
    evento.preventDefault();
    if (botaoEnviar.disabled) {
      return;
    }

    botaoEnviar.disabled = true; // evita enviar duas vezes
    aviso.textContent = await aoEnviar(campo.value.trim()) || '';
    botaoEnviar.disabled = false;
  }

  const formulario = el('form', { className: 'ajuste topico-formulario', onsubmit: enviar },
    campo,
    botaoEnviar);

  if (aoCancelar) {
    formulario.append(el('button', {
      type: 'button', // sem isto, o botão enviaria o formulário
      textContent: 'Cancelar',
      onclick: aoCancelar,
    }));
    formulario.onkeydown = evento => {
      if (evento.key === 'Escape') {
        aoCancelar();
      }
    };
  }

  formulario.append(aviso);

  function limpar() {
    campo.value = valor;
  }

  vigiar(formulario, {
    temMudanca: () => campo.value.trim() !== valor,
    descartar: aoCancelar || limpar,
    titulo: 'Sair sem salvar o tópico?',
    texto: 'O nome que você escreveu ainda não foi salvo.',
    botao: 'Sair sem salvar',
  });
  return { formulario, campo };
}

export function gerenciarTopicos() {
  const linhas = el('div');

  function criarLinha(topico) {
    const quantidade = contarCursos(topico);

    // troca a linha pelo formulário, no mesmo lugar
    function editar() {
      const { formulario, campo } = criarFormulario({
        valor: topico,
        dica: 'Nome do tópico',
        rotulo: 'Salvar',
        aoEnviar: salvar,
        aoCancelar: () => formulario.replaceWith(linha),
      });
      linha.replaceWith(formulario);
      campo.select();
    }

    async function salvar(novoNome) {
      const erro = await renomearTopico(topico, novoNome);
      if (!erro) {
        desenhar();
      }
      return erro;
    }

    async function apagar() {
      const erro = await apagarTopico(topico);
      if (erro) {
        alert(erro);
        return;
      }
      desenhar();
    }

    function perguntar() {
      confirmar(`Apagar "${topico}"?`, textoAoApagar(quantidade), 'Apagar', apagar, 'perigo');
    }

    const nome = el('div', { className: 'ajuste-texto' },
      el('strong', { textContent: topico }),
      el('small', { textContent: textoDaContagem(quantidade) }));
    const botoes = el('div', { className: 'opcoes' },
      el('button', {
        title: `Renomear ${topico}`,
        onclick: () => aoSair(editar, linhas), // só um tópico fica em edição por vez
      }, icone('editar')),
      el('button', {
        className: 'lixeira',
        title: `Apagar ${topico}`,
        onclick: () => aoSair(perguntar, linhas),
      }, icone('lixeira')));

    const linha = el('div', { className: 'ajuste topico-linha' },
      nome,
      botoes);
    return linha;
  }

  async function criar(nome) {
    // criar redesenha a lista, e o nome que está sendo editado nela seria perdido
    if (temPendencia(linhas)) {
      return 'Salve ou cancele antes o tópico que você está renomeando.';
    }

    const erro = await criarTopico(nome);
    if (!erro) {
      desenhar();
      formularioNovo.campo.value = '';
      formularioNovo.campo.focus(); // para já poder escrever o próximo
    }
    return erro;
  }

  function desenhar() {
    linhas.replaceChildren(...emOrdem(estado.topicos).map(criarLinha));
  }

  const formularioNovo = criarFormulario({
    valor: '',
    dica: 'Novo tópico',
    rotulo: 'Adicionar',
    aoEnviar: criar,
  });

  desenhar();
  return el('div', { className: 'lista-topicos' },
    formularioNovo.formulario,
    linhas);
}
