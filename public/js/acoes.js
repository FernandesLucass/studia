// Botões ao lado do nome: favoritar, marcar como visto e próxima lição.
import { el, estado, info } from './util.js';
import { icone, pular } from './icones.js';

export function irPara(k) {
  const b = [...document.querySelectorAll('nav button[data-k]')].find(b => b.dataset.k === k);
  for (let p = b.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
  b.click();
  b.scrollIntoView({ block: 'nearest' });
}

export function acoes(k, mudou) {
  const d = info(k);
  const lista = [...estado.cursos.values()].find(l => l.includes(k));
  const proximo = lista[lista.indexOf(k) + 1];
  const coracao = el('button', { title: 'Favoritar', onclick: e => {
    d.fav = !d.fav; mudou();
    if (d.fav) pular(e.currentTarget.firstChild);
  } }, icone('coracao'));
  const anel = el('span', { className: 'anel' }), texto = el('span');
  const visto = el('button', { className: 'visto', onclick: e => {
    d.visto = !d.visto; mudou();
    anel.classList.toggle('animar', d.visto);
  } }, anel, texto);
  const seguir = el('button', { className: 'seguir', textContent: 'Próxima lição ›', disabled: !proximo, onclick: () => irPara(proximo) });

  const atualizar = () => {
    coracao.className = d.fav ? 'coracao-botao fav' : 'coracao-botao';
    anel.classList.toggle('ok', !!d.visto);
    anel.style.setProperty('--p', d.visto ? 100 : 0);
    texto.textContent = d.visto ? 'Visto' : 'Marcar como visto';
  };
  atualizar();
  return { bloco: el('div', { className: 'acoes' }, coracao, visto, seguir), atualizar };
}
