// Botões de filtro com o destaque que desliza e o conteúdo que entra de lado.
import { el } from './util.js';

// opcoes: nomes dos filtros · aoTrocar(nome): desenha o conteúdo novo dentro de "area"
export function criarFiltros(opcoes, atual, area, aoTrocar) {
  const pilula = el('span', { className: 'pilula' });
  const botoes = opcoes.map(nome => el('button', { textContent: nome, onclick: () => trocar(nome) }));

  // leva o destaque até o filtro escolhido
  const mover = () => {
    const b = botoes[opcoes.indexOf(atual)];
    pilula.style.width = b.offsetWidth + 'px';
    pilula.style.height = b.offsetHeight + 'px';
    pilula.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
    botoes.forEach(x => x.classList.toggle('ativo', x === b));
  };
  // ao abrir a tela, o destaque nasce invisível na ponta esquerda e percorre até o filtro atual
  const entrar = () => {
    mover();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const topo = botoes[opcoes.indexOf(atual)].offsetTop;
    pilula.animate([{ opacity: 0, width: 0, transform: `translate(0, ${topo}px)` }, { opacity: 1, offset: .35 }, {}],
      { duration: 900, easing: 'cubic-bezier(.45,0,.15,1)' });
  };
  const trocar = nome => {
    if (nome === atual) return;
    const lado = opcoes.indexOf(nome) > opcoes.indexOf(atual) ? 1 : -1;
    atual = nome;
    pilula.classList.add('anima');
    aoTrocar(nome); mover();
    area.animate([{ opacity: 0, transform: `translateX(${lado * 60}px)` }, { opacity: 1, transform: 'none' }],
      { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
  };
  // "entrar" precisa ser chamado depois que os botões já estão na tela
  return { bloco: el('div', { className: 'filtros' }, pilula, ...botoes), botoes, mover, entrar };
}
