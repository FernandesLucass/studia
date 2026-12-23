// Lista de comentários em blocos, com editar e apagar.
import { el, tipo, enviar } from './util.js';
import { criarEditor } from './editor.js';
import { conteudo, ligar, opcoes } from './nota.js';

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
    if (temTempo) ligar(texto, s => m.currentTime = s);

    const editar = () => {
      const edicao = criarEditor({ m, temTempo, inicial: html,
        aoSalvar: nota => mandar({ nota: { ...nota, id: n.id } }),
        aoCancelar: () => item.replaceWith(bloco(n)) });
      item.replaceChildren(edicao.caixa);
      item.className = 'editando';
      edicao.focar();
    };
    const item = el('div', { className: 'nota' }, texto, opcoes(editar, () => mandar({ apagar: n.id })));
    return item;
  }

  const novo = criarEditor({ m, temTempo, aoSalvar: nota => mandar({ nota }) });
  palco.append(el('div', {}, novo.caixa, lista));
  await carregar();
}
