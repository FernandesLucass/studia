// Partes de uma anotação usadas na aula e na tela de anotações.
import { el } from '../base/util.js';
import { icone } from './icones.js';
import { limpar, tempo, segundos, MOMENTO } from './editor.js';

// nas notas antigas, o texto era puro e ficava em "txt"
function htmlDaNota(nota) {
  if (nota.html != null) {
    return limpar(nota.html);
  }
  // textContent transforma < e > em texto comum, então o resultado é seguro
  return el('div', { textContent: nota.txt }).innerHTML;
}

// o HTML de uma nota, inclusive das antigas (texto puro e tempo separado)
export function conteudo(nota, temTempo) {
  const html = htmlDaNota(nota);
  const faltaMostrarTempo = temTempo && nota.t != null && !MOMENTO.test(html);

  if (faltaMostrarTempo) {
    return '@' + tempo(nota.t) + ' ' + html;
  }
  return html;
}

function textosDentroDe(raiz) {
  const busca = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  const textos = [];
  while (busca.nextNode()) {
    textos.push(busca.currentNode);
  }
  return textos;
}

// troca cada "@2:35" do texto por um botão; irPara recebe o tempo em segundos
export function ligar(raiz, irPara) {
  function criarBotao(marca) {
    return el('button', {
      className: 'momento',
      textContent: marca,
      onclick: () => irPara(segundos(marca)),
    });
  }

  // a lista fica pronta antes das trocas, porque elas mudam o que está sendo percorrido
  for (const texto of textosDentroDe(raiz)) {
    // "veja @2:35 de novo" vira ['veja ', '@2:35', ' de novo']:
    // as marcas ficam sempre nas posições ímpares
    const partes = texto.textContent.split(MOMENTO);
    if (partes.length > 1) {
      const novos = partes.map((parte, posicao) => {
        const ehMarca = posicao % 2 === 1;
        return ehMarca ? criarBotao(parte) : parte;
      });
      texto.replaceWith(...novos);
    }
  }
}

// lápis e lixeira; a lixeira vira "Apagar?" antes de apagar
export function opcoes(editar, apagar) {
  function pedirConfirmacao() {
    const confirmar = el('button', {
      className: 'apagar',
      textContent: 'Apagar?',
      onclick: apagar,
      onblur: () => confirmar.replaceWith(lixeira), // desistiu: a lixeira volta
    });

    lixeira.replaceWith(confirmar);
    confirmar.focus();
  }

  const lapis = el('button', { title: 'Editar', onclick: editar }, icone('editar'));
  const lixeira = el('button', {
    className: 'lixeira',
    title: 'Apagar',
    onclick: pedirConfirmacao,
  }, icone('lixeira'));

  return el('div', { className: 'opcoes' },
    lapis,
    lixeira);
}
