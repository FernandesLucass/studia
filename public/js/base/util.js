// Funções e estado usados por todas as telas.
const DIA_EM_MS = 24 * 60 * 60 * 1000;

// cursos: Map de pasta do curso → lista de arquivos · progresso: dados salvos de cada caminho
// topicos: nomes dos tópicos que podem ser escolhidos
export const estado = { cursos: new Map(), progresso: {}, topicos: [] };

// ---------- montagem das telas ----------

// Cria um elemento HTML. Exemplo:
//
//   el('button', { className: 'principal', onclick: salvar }, 'Salvar', icone('certo'))
//
// 1º a tag, 2º as propriedades do elemento e, depois, quantos filhos quiser (textos ou elementos).
// O resultado é <button class="principal">Salvar<span class="icone certo">…</span></button>
export function el(tag, propriedades = {}, ...filhos) {
  const elemento = document.createElement(tag);
  Object.assign(elemento, propriedades);
  elemento.append(...filhos);
  return elemento;
}

// ---------- arquivos e progresso ----------

// última parte do caminho: "/cursos/js/aula.mp4" vira "aula.mp4"
export function nomeDe(caminho) {
  return caminho.split('/').pop();
}

// progresso de um arquivo; se ainda não existe, cria um vazio
export function info(chave) {
  estado.progresso[chave] ??= { visto: false, pos: 0, em: 0, notas: [] };
  return estado.progresso[chave];
}

// quantos arquivos da lista já foram marcados como vistos
export function feitos(lista) {
  return lista.filter(chave => estado.progresso[chave]?.visto).length;
}

// devolve [símbolo, tag usada para mostrar o arquivo]
export function tipo(arquivo) {
  if (/\.pdf$/i.test(arquivo)) {
    return ['📄', 'iframe'];
  }
  if (/\.(png|jpe?g|gif|webp)$/i.test(arquivo)) {
    return ['🖼️', 'img'];
  }
  if (/\.(mp3|m4a)$/i.test(arquivo)) {
    return ['🎵', 'video'];
  }
  return ['🎬', 'video'];
}

// todos os arquivos contam para concluir a pasta
export function principais(lista) {
  return lista;
}

// iniciada = marcada como vista, ou vídeo com mais de 1 segundo reproduzido
export function iniciada(chave) {
  const aula = estado.progresso[chave];
  if (!aula) {
    return false;
  }
  return aula.visto || aula.pos > 1;
}

// ---------- conversa com o servidor ----------

export function enviar(url, dados) {
  const opcoes = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  };

  return fetch(url, opcoes)
    .then(resposta => {
      if (!resposta.ok) {
        throw new Error(resposta.status);
      }
    })
    .catch(erro => {
      alert('Não consegui salvar. Veja o terminal.');
      throw erro; // quem chamou também precisa saber que falhou
    });
}

export function salvar(chave) {
  return enviar('/api/progresso', { chave, valor: info(chave) })
    .then(() => dispatchEvent(new Event('estudou'))); // atualiza o foguinho
}

// "aula 2" vem antes de "aula 10"
function compararNomes(nomeA, nomeB) {
  return nomeA.localeCompare(nomeB, 'pt', { numeric: true });
}

// busca os cursos e o progresso e guarda em "estado"
export async function carregar() {
  const resposta = await fetch('/api/biblioteca');
  const { cursos, progresso, topicos } = await resposta.json();

  estado.progresso = progresso;
  estado.topicos = topicos;
  estado.cursos = new Map(
    cursos.map(curso => [curso.pasta, curso.arquivos.sort(compararNomes)]),
  );
}

// ---------- datas ----------

function inicioDoDia(data) {
  return new Date(data).setHours(0, 0, 0, 0);
}

// quantos dias se passaram desde uma data (0 = hoje, 1 = ontem)
export function diasAtras(data) {
  const diferenca = inicioDoDia(Date.now()) - inicioDoDia(data);
  return Math.round(diferenca / DIA_EM_MS);
}
