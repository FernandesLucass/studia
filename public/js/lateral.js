// Barra de navegação da esquerda.
import { el, estado, nomeDe, feitos, iniciada } from './util.js';
import { icone } from './icones.js';
import { ir } from './telas.js';

const menu = el('aside', { id: 'menu' }), recentes = el('div'), html = document.documentElement;
const rotulo = texto => el('span', { className: 'rotulo', textContent: texto });
const abrir = sim => html.classList.toggle('menu-aberto', sim);
const link = (tela, nome, texto) => {
  const a = el('a', { href: tela ? '#tela:' + tela : '#', title: texto }, icone(nome), rotulo(texto));
  a.dataset.tela = tela;
  return a;
};
const busca = el('input', { type: 'search', placeholder: 'Buscar', className: 'rotulo', oninput: () => {
  estado.termo = busca.value;
  if (location.hash === '#tela:busca') dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = 'tela:busca';
} });

menu.append(
  el('button', { title: 'Abrir ou recolher', onclick: () => localStorage.menu = abrir() ? 'aberto' : '' }, icone('menu'), rotulo('Studia')),
  el('label', { className: 'campo', title: 'Buscar', onclick: () => { abrir(true); setTimeout(() => busca.focus()); } }, icone('busca'), busca),
  link('', 'casa', 'Painel'), link('favoritos', 'coracao', 'Favoritos'),
  link('anotacoes', 'anotacao', 'Anotações'), link('progresso', 'grafico', 'Progresso'),
  recentes, link('config', 'config', 'Configurações'),
  el('div', { className: 'sequencia', title: 'Dado de exemplo' }, icone('fogo'), rotulo('3 dias seguidos')));
document.body.append(menu);

// volta ao estado escolhido: maximizada continua, recolhida recolhe
const padrao = () => abrir(!html.classList.contains('na-sala') && localStorage.menu === 'aberto');

addEventListener('click', e => {
  if (!menu.contains(e.target)) padrao();
});

export function atualizarLateral(tela) {
    if (document.activeElement === busca) abrir(true); // digitando na busca: não recolhe
    else padrao();
  menu.querySelectorAll('a').forEach(a => a.classList.toggle('ativo', a.dataset.tela === tela));
    const em = k => estado.progresso[k]?.em || 0;
    const vistos = [...estado.cursos].map(([curso, lista]) => {
      const feitas = lista.filter(iniciada);
      const ultima = feitas.reduce((a, b) => em(b) > em(a) ? b : a, feitas[0]);
      return { curso, lista, ultima };
    }).filter(x => x.ultima).sort((a, b) => em(b.ultima) - em(a.ultima)).slice(0, 3);
  recentes.replaceChildren(el('small', { className: 'rotulo', textContent: 'Recente' }),
    ...vistos.map(({ curso, lista, ultima }) => {
      const anel = el('span', { className: 'anel' });
      anel.style.setProperty('--p', feitos(lista) / lista.length * 100);
      return el('button', { title: nomeDe(curso), onclick: () => ir(curso, ultima) }, anel, rotulo(nomeDe(curso)));
    }));
}