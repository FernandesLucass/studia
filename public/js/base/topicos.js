// Tópicos: lê a lista e envia as mudanças para o servidor.
import { estado } from './util.js';

export const TAMANHO_DO_TOPICO = 40;

function compararNomes(nomeA, nomeB) {
  return nomeA.localeCompare(nomeB, 'pt', { numeric: true });
}

export function emOrdem(topicos) {
  return [...topicos].sort(compararNomes);
}

// acha o tópico mesmo com letras maiúsculas diferentes; undefined se não existir
export function acharTopico(topicos, nome) {
  return topicos.find(topico => topico.toLowerCase() === nome.toLowerCase());
}

// troca o tópico dos cursos que já estão carregados na página
function trocarNosCursos(nome, novoNome) {
  for (const curso of estado.cursos.keys()) {
    const meta = estado.progresso[curso]?.meta;
    if (meta && meta.topico === nome) {
      meta.topico = novoNome;
    }
  }
}

// devolve a mensagem de erro para mostrar, ou null se deu tudo certo
async function enviarMudanca(dados) {
  try {
    const resposta = await fetch('/api/topicos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });
    if (!resposta.ok) {
      throw new Error(resposta.status);
    }

    const { erro, topicos } = await resposta.json();
    estado.topicos = topicos;
    return erro;
  } catch (erro) {
    console.error(erro);
    return 'Não consegui salvar. Veja o terminal.';
  }
}

export function criarTopico(nome) {
  return enviarMudanca({ nome });
}

export async function renomearTopico(nome, novoNome) {
  const erro = await enviarMudanca({ nome, novoNome });
  if (!erro) {
    trocarNosCursos(nome, novoNome);
  }
  return erro;
}

export async function apagarTopico(nome) {
  const erro = await enviarMudanca({ nome, apagar: true });
  if (!erro) {
    trocarNosCursos(nome, '');
  }
  return erro;
}
