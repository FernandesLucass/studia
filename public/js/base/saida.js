// Pergunta antes de sair quando há algo que ainda não foi salvo.
import { confirmar } from '../componentes/dialogo.js';

// elemento da tela → pendência dele (o WeakMap esquece sozinho os elementos que saíram da tela)
const pendencias = new WeakMap();

// Avisa que este elemento pode ter algo não salvo. A pendência tem:
//   temMudanca(): diz se há algo para perder agora
//   descartar(): desfaz o que não foi salvo; pode ser async
//   titulo, texto e botao: o que aparece na pergunta
export function vigiar(elemento, pendencia) {
  elemento.dataset.pendencia = ''; // marca o elemento, para ser achado na página
  pendencias.set(elemento, pendencia);
}

function listar(area) {
  const elementos = [...area.querySelectorAll('[data-pendencia]')];
  return elementos.map(elemento => pendencias.get(elemento));
}

export function temPendencia(area = document) {
  return listar(area).some(pendencia => pendencia.temMudanca());
}

// para usar depois de salvar ou apagar, quando não há mais o que perder
export function esquecerPendencias(area = document) {
  for (const elemento of area.querySelectorAll('[data-pendencia]')) {
    delete elemento.dataset.pendencia;
  }
}

async function descartarTudo(area) {
  for (const pendencia of listar(area)) {
    await pendencia.descartar();
  }
}

// Chama "continuar" na hora se não houver nada para perder; senão, pergunta antes.
// area: parte da página que vai mudar
export function aoSair(continuar, area = document) {
  const pendente = listar(area).find(pendencia => pendencia.temMudanca());

  if (!pendente) {
    descartarTudo(area); // fecha os campos de edição abertos que não mudaram
    continuar();
    return;
  }

  async function sair() {
    await descartarTudo(area);
    esquecerPendencias(area); // senão, perguntaria de novo ao trocar de tela
    continuar();
  }

  const { titulo, texto, botao } = pendente;
  confirmar(titulo, texto, botao, sair, 'perigo', 'Continuar aqui');
}
