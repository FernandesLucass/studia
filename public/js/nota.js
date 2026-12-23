// Partes de uma anotação usadas na aula e na tela de anotações.
import { el } from './util.js';
import { icone } from './icones.js';
import { limpar, tempo, segundos, MOMENTO } from './editor.js';

// o HTML de uma nota, inclusive das antigas (texto puro e tempo separado)
export function conteudo(n, temTempo) {
  let html = n.html != null ? limpar(n.html) : el('div', { textContent: n.txt }).innerHTML;
  if (temTempo && n.t != null && !MOMENTO.test(html)) html = '@' + tempo(n.t) + ' ' + html;
  return html;
}

// troca cada "@2:35" do texto por um botão; irPara recebe o tempo em segundos
export function ligar(raiz, irPara) {
  const busca = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), textos = [];
  while (busca.nextNode()) textos.push(busca.currentNode);
  for (const no of textos) {
    const partes = no.textContent.split(MOMENTO);
    if (partes.length < 2) continue;
    no.replaceWith(...partes.map((p, i) => i % 2
      ? el('button', { className: 'momento', textContent: p, onclick: () => irPara(segundos(p)) })
      : p));
  }
}

// lápis e lixeira; a lixeira vira "Apagar?" antes de apagar
export function opcoes(editar, apagar) {
  const lapis = el('button', { title: 'Editar', onclick: editar }, icone('editar'));
  const lixeira = el('button', { className: 'lixeira', title: 'Apagar', onclick: () => {
    const confirmar = el('button', { className: 'apagar', textContent: 'Apagar?', onclick: apagar,
      onblur: () => confirmar.replaceWith(lixeira) });
    lixeira.replaceWith(confirmar);
    confirmar.focus();
  } }, icone('lixeira'));
  return el('div', { className: 'opcoes' }, lapis, lixeira);
}
