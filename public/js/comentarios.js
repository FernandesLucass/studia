// Lista de comentários em blocos, com editar e apagar.
import { el, tipo, enviar } from './util.js';
import { icone } from './icones.js';
import { criarEditor, limpar, tempo, segundos, MOMENTO } from './editor.js';

// troca cada "@2:35" do texto por um botão clicável
function ligar(raiz, m) {
  const busca = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), textos = [];
  while (busca.nextNode()) textos.push(busca.currentNode);
  for (const no of textos) {
    const partes = no.textContent.split(MOMENTO);
    if (partes.length < 2) continue;
    no.replaceWith(...partes.map((p, i) => i % 2
      ? el('button', { className: 'momento', textContent: p, onclick: () => m.currentTime = segundos(p) })
      : p));
  }
}

// o HTML de uma nota, inclusive das antigas (texto puro e tempo separado)
function conteudo(n, temTempo) {
  let html = n.html != null ? limpar(n.html) : el('div', { textContent: n.txt }).innerHTML;
  if (temTempo && n.t != null && !MOMENTO.test(html)) html = '@' + tempo(n.t) + ' ' + html;
  return html;
}

export async function comentarios(palco, k, m) {
  const temTempo = tipo(k)[1] === 'video';
  const lista = el('div', { className: 'notas' });
  const carregar = async () => {
    const notas = await (await fetch('/api/notas?p=' + encodeURIComponent(k))).json();
    lista.replaceChildren(...notas.map(bloco));
  };
  const mandar = async dados => { await enviar('/api/notas', { chave: k, ...dados }); await carregar(); };

  function bloco(n) {
    const html = conteudo(n, temTempo);
    const texto = el('div', { className: 'texto', innerHTML: html });
    if (temTempo) ligar(texto, m);

    const lapis = el('button', { title: 'Editar', onclick: () => {
      const edicao = criarEditor({ m, temTempo, inicial: html,
        aoSalvar: nota => mandar({ nota: { ...nota, id: n.id } }),
        aoCancelar: () => item.replaceWith(bloco(n)) });
      item.replaceChildren(edicao.caixa);
      item.className = 'editando';
      edicao.focar();
    } }, icone('editar'));

    const lixeira = el('button', { className: 'lixeira', title: 'Apagar', onclick: () => {
      const confirmar = el('button', { className: 'apagar', textContent: 'Apagar?',
        onclick: () => mandar({ apagar: n.id }),
        onblur: () => confirmar.replaceWith(lixeira) });
      lixeira.replaceWith(confirmar);
      confirmar.focus();
    } }, icone('lixeira'));

    const item = el('div', { className: 'nota' }, texto, el('div', { className: 'opcoes' }, lapis, lixeira));
    return item;
  }

  const novo = criarEditor({ m, temTempo, aoSalvar: nota => mandar({ nota }) });
  palco.append(el('div', {}, novo.caixa, lista));
  await carregar();
}