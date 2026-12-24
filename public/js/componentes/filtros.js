// Botões de filtro com o destaque que desliza e o conteúdo que entra de lado.
import { el } from '../base/util.js';
import { aoSair } from '../base/saida.js';

// opcoes: nomes dos filtros · aoTrocar(nome): desenha o conteúdo novo dentro de "area"
export function criarFiltros(opcoes, atual, area, aoTrocar) {
  const pilula = el('span', { className: 'pilula' });
  const botoes = opcoes.map(nome => el('button', {
    textContent: nome,
    onclick: () => pedirTroca(nome),
  }));
  const bloco = el('div', { className: 'filtros' }, pilula, ...botoes);

  function botaoAtual() {
    return botoes[opcoes.indexOf(atual)];
  }

  // leva o destaque até o filtro escolhido
  function mover() {
    const escolhido = botaoAtual();
    pilula.style.width = escolhido.offsetWidth + 'px';
    pilula.style.height = escolhido.offsetHeight + 'px';
    pilula.style.transform = `translate(${escolhido.offsetLeft}px, ${escolhido.offsetTop}px)`;

    for (const botao of botoes) {
      botao.classList.toggle('ativo', botao === escolhido);
    }
  }

  // ao abrir a tela, o destaque nasce invisível na ponta esquerda e percorre até o filtro atual
  function entrar() {
    mover();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const topo = botaoAtual().offsetTop;
    const quadros = [
      { opacity: 0, width: 0, transform: `translate(0, ${topo}px)` },
      { opacity: 1, offset: 0.35 },
      {}, // vazio: termina na posição definida em "mover"
    ];
    pilula.animate(quadros, { duration: 900, easing: 'cubic-bezier(.45,0,.15,1)' });
  }

  // o conteúdo é redesenhado, então pergunta antes se houver algo não salvo nele
  function pedirTroca(nome) {
    if (nome !== atual) {
      aoSair(() => trocar(nome), area);
    }
  }

  function trocar(nome) {
    // o conteúdo entra pelo lado em que está o filtro clicado: 1 = direita, -1 = esquerda
    const lado = opcoes.indexOf(nome) > opcoes.indexOf(atual) ? 1 : -1;
    atual = nome;
    pilula.classList.add('anima');
    aoTrocar(nome);
    mover();

    const quadros = [
      { opacity: 0, transform: `translateX(${lado * 60}px)` },
      { opacity: 1, transform: 'none' },
    ];
    area.animate(quadros, { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
  }

  // "entrar" precisa ser chamado depois que os botões já estão na tela
  return { bloco, botoes, mover, entrar };
}
