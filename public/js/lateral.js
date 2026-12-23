// Barra de navegação da esquerda.
import { el, estado, nomeDe, feitos, iniciada } from './util.js';
import { icone } from './icones.js';
import { ir } from './telas.js';
import { historico } from './estudo.js';

const menu = el('aside', { id: 'menu' }), recentes = el('div', { className: 'recentes' }), html = document.documentElement;
const rotulo = texto => el('span', { className: 'rotulo', textContent: texto });
const abrir = sim => html.classList.toggle('menu-aberto', sim);
const link = (tela, nome, texto) => {
  const a = el('a', { href: tela ? '#tela:' + tela : '#', title: texto }, icone(nome), rotulo(texto));
  a.dataset.tela = tela;
  return a;
};
const dias = rotulo(''), chama = icone('fogo');
const sequencia = el('a', { className: 'sequencia', href: '#tela:progresso' }, chama, dias);
chama.append(chama.firstChild.cloneNode(true)); // segunda chama, preenchida, que sobe por cima do contorno
chama.lastChild.classList.add('cheia');
const busca = el('input', { type: 'search', placeholder: 'Buscar', className: 'rotulo', oninput: () => {
  estado.termo = busca.value;
  if (location.hash === '#tela:busca') dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = 'tela:busca';
} });

menu.append(
  el('button', { title: 'Abrir ou recolher', onclick: () => localStorage.menu = abrir() ? 'aberto' : '' }, icone('menu'),
    el('span', { className: 'rotulo logo' }, el('img', { src: 'img/logo.png', alt: '' }), 'Studia')),
  el('label', { className: 'campo', title: 'Buscar', onclick: () => { abrir(true); setTimeout(() => busca.focus()); } }, icone('busca'), busca),
  link('', 'casa', 'Painel'), link('favoritos', 'coracao', 'Favoritos'),
  link('anotacoes', 'anotacao', 'Anotações'), link('progresso', 'grafico', 'Progresso'),
  recentes, link('config', 'config', 'Configurações'),
  sequencia);
document.body.append(menu);

// volta ao estado escolhido: maximizada continua, recolhida recolhe
const padrao = () => abrir(!html.classList.contains('na-sala') && localStorage.menu === 'aberto');

addEventListener('click', e => {
  if (!menu.contains(e.target)) padrao();
});

let aceso;
async function atualizarSequencia() {
  const { atual, hoje } = await historico();
  sequencia.title = dias.textContent = atual ? `${atual} ${atual === 1 ? 'dia seguido' : 'dias seguidos'}` : 'Comece sua sequência';
  // anima só no momento em que acende, não ao abrir o app já aceso
  if (hoje && aceso === false) {
    sequencia.classList.add('acendendo');
    setTimeout(() => sequencia.classList.remove('acendendo'), 1500);
  }
  aceso = hoje;
  sequencia.classList.toggle('acesa', hoje); // preenchido só se já estudou hoje
}
// o foguinho acende na hora, sem precisar sair da aula
let espera;
addEventListener('estudou', () => {
  clearTimeout(espera);
  espera = setTimeout(() => atualizarSequencia().catch(e => console.warn('Sem sequência', e)), 300);
});

export function atualizarLateral(tela) {
  atualizarSequencia().catch(e => console.warn('Sem sequência', e));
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
