// Lista de comentários em blocos, com editar e apagar.
import { el, tipo, enviar } from '../base/util.js';
import { criarEditor } from '../componentes/editor.js';
import { conteudo, ligar, opcoes } from '../componentes/nota.js';
import { aoSair } from '../base/saida.js';

export async function comentarios(palco, chave, midia) {
  const temTempo = tipo(chave)[1] === 'video';
  const lista = el('div', { className: 'notas' });

  async function carregarNotas() {
    const resposta = await fetch('/api/notas?p=' + encodeURIComponent(chave));
    const notas = await resposta.json();
    lista.replaceChildren(...notas.map(criarBloco));
  }

  // dados: { nota } para criar ou editar, { apagar: id } para apagar
  async function enviarNota(dados) {
    await enviar('/api/notas', { chave, ...dados });
    await carregarNotas();
  }

  function irParaMomento(segundos) {
    midia.currentTime = segundos;
  }

  function criarBloco(nota) {
    const html = conteudo(nota, temTempo);
    const texto = el('div', { className: 'texto', innerHTML: html });
    if (temTempo) {
      ligar(texto, irParaMomento);
    }

    // troca o texto pelo editor, no mesmo lugar
    function editar() {
      const edicao = criarEditor({
        m: midia,
        temTempo,
        inicial: html,
        aoSalvar: notaEditada => enviarNota({ nota: { ...notaEditada, id: nota.id } }),
        aoCancelar: () => bloco.replaceWith(criarBloco(nota)),
      });

      bloco.replaceChildren(edicao.caixa);
      bloco.className = 'editando';
      edicao.focar();
    }

    function apagar() {
      enviarNota({ apagar: nota.id });
    }

    const bloco = el('div', { className: 'nota' },
      texto,
      // as duas ações redesenham a lista, onde outra nota pode estar em edição
      opcoes(() => aoSair(editar, lista), () => aoSair(apagar, lista)));
    return bloco;
  }

  const editorNovo = criarEditor({
    m: midia,
    temTempo,
    aoSalvar: nota => enviarNota({ nota }),
  });

  palco.append(el('div', {}, editorNovo.caixa, lista));
  await carregarNotas();
}
