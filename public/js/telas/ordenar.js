// Menu de ordenação da biblioteca.
import { el, estado, feitos, iniciada } from '../base/util.js';
import { titulo } from '../base/meta.js';
import { icone } from '../componentes/icones.js';

// ---------- formas de ordenar ----------

// momento em que o curso foi assistido pela última vez (0 = nunca)
function ultimaVez(lista) {
  const momentos = lista
    .filter(iniciada)
    .map(chave => estado.progresso[chave].em || 0);
  return Math.max(0, ...momentos);
}

// de 0 (nada visto) a 1 (tudo visto)
function progresso(lista) {
  if (!lista.length) {
    return 0;
  }
  return feitos(lista) / lista.length;
}

// As funções abaixo comparam dois cursos, cada um no formato [pasta, lista de arquivos].
// Resultado negativo: o A vem antes. Positivo: o B vem antes. Zero: empate.

function porTitulo([pastaA], [pastaB]) {
  return titulo(pastaA).localeCompare(titulo(pastaB), 'pt', { numeric: true });
}

function porUltimaVez(cursoA, cursoB) {
  const diferenca = ultimaVez(cursoB[1]) - ultimaVez(cursoA[1]);
  return diferenca || porTitulo(cursoA, cursoB); // no empate, decide pelo título
}

function porProgresso(cursoA, cursoB) {
  const diferenca = progresso(cursoB[1]) - progresso(cursoA[1]);
  return diferenca || porTitulo(cursoA, cursoB);
}

const OPCOES = {
  'Assistido recentemente': porUltimaVez,
  'Maior progresso': porProgresso,
  'Título': porTitulo,
};

let escolhida = 'Assistido recentemente';

export function ordenar(cursos) {
  return [...cursos].sort(OPCOES[escolhida]);
}

// ---------- menu ----------

export function menuOrdem(aoMudar) {
  const rotulo = el('span', { textContent: escolhida });
  const painel = el('div', { className: 'painel-topicos painel-ordem', hidden: true });

  function escolher(nome) {
    escolhida = nome;
    rotulo.textContent = nome;
    painel.hidden = true;
    desenhar();
    aoMudar();
  }

  function criarOpcao(nome) {
    const marca = nome === escolhida ? '  ✓' : '';
    return el('button', {
      textContent: nome + marca,
      onclick: () => escolher(nome),
    });
  }

  function desenhar() {
    const total = estado.cursos.size;
    const palavra = total === 1 ? 'curso' : 'cursos';
    const rodape = el('small', { textContent: `${total} ${palavra} na sua biblioteca` });

    painel.replaceChildren(...Object.keys(OPCOES).map(criarOpcao), rodape);
  }

  function abrirOuFechar() {
    painel.hidden = !painel.hidden;
  }

  // fecha quando o foco vai para fora do menu
  function fecharAoSair(evento) {
    if (!evento.currentTarget.contains(evento.relatedTarget)) {
      painel.hidden = true;
    }
  }

  desenhar();
  const botao = el('button', { className: 'botao-ordem', onclick: abrirOuFechar },
    rotulo,
    icone('ordem'));

  return el('div', { className: 'ordem', onfocusout: fecharAoSair },
    botao,
    painel);
}
