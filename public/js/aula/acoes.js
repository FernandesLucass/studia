// Botões ao lado do nome: favoritar, marcar como visto e próxima lição.
import { el, estado, info } from '../base/util.js';
import { icone, pular } from '../componentes/icones.js';

// abre uma aula como se o usuário clicasse nela na lista lateral
export function irPara(chave) {
  const botoes = [...document.querySelectorAll('nav button[data-k]')];
  const botao = botoes.find(candidato => candidato.dataset.k === chave);

  // abre todas as pastas em volta da aula
  let pai = botao.parentElement;
  while (pai) {
    if (pai.tagName === 'DETAILS') {
      pai.open = true;
    }
    pai = pai.parentElement;
  }

  botao.click();
  botao.scrollIntoView({ block: 'nearest' });
}

export function acoes(chave, mudou) {
  const aula = info(chave);

  // procura na hora, porque a lista muda quando as pastas do curso são atualizadas
  function proximaAula() {
    const lista = [...estado.cursos.values()].find(aulas => aulas.includes(chave));
    return lista?.[lista.indexOf(chave) + 1];
  }

  function favoritar() {
    aula.fav = !aula.fav;
    mudou();
    if (aula.fav) {
      pular(coracao.firstChild);
    }
  }

  function marcarVisto() {
    aula.visto = !aula.visto;
    mudou();
    anel.classList.toggle('animar', aula.visto);
  }

  const coracao = el('button', { title: 'Favoritar', onclick: favoritar }, icone('coracao'));

  const anel = el('span', { className: 'anel' });
  const textoVisto = el('span');
  const visto = el('button', { className: 'visto', onclick: marcarVisto },
    anel,
    textoVisto);

  const seguir = el('button', {
    className: 'seguir',
    textContent: 'Próxima lição ›',
    onclick: () => irPara(proximaAula()),
  });

  function atualizar() {
    coracao.className = aula.fav ? 'coracao-botao fav' : 'coracao-botao';
    anel.classList.toggle('ok', Boolean(aula.visto));
    anel.style.setProperty('--p', aula.visto ? 100 : 0);
    textoVisto.textContent = aula.visto ? 'Visto' : 'Marcar como visto';
    seguir.disabled = !proximaAula();
  }

  atualizar();

  const bloco = el('div', { className: 'acoes' },
    coracao,
    visto,
    seguir);
  return { bloco, atualizar };
}
