// Tela de busca.
import { el, estado, nomeDe } from './util.js';
import { vazio } from './vazio.js';

const MAXIMO_DE_RESULTADOS = 100;

// abre o curso na aula indicada; momento (em segundos) é opcional
export function ir(curso, chave, momento = null) {
  estado.abrir = chave;
  estado.momento = momento;

  const destino = '#' + encodeURIComponent(curso);
  if (location.hash === destino) {
    // o endereço não muda, então avisa à mão para abrir a aula
    dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = destino;
  }
}

// sem acentos e em minúsculas, para "Programação" ser achada com "programacao"
function simplificar(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function semExtensao(caminho) {
  return nomeDe(caminho).replace(/\.[^.]+$/, '');
}

function criarResultado(nome, detalhe, aoClicar) {
  return el('button', { className: 'resultado', onclick: aoClicar },
    nome,
    el('small', { textContent: detalhe }));
}

// cursos e aulas que têm o termo no nome
function buscar(termo) {
  const procurado = simplificar(termo);
  const achados = [];

  function combina(caminho) {
    return simplificar(nomeDe(caminho)).includes(procurado);
  }

  for (const [curso, lista] of estado.cursos) {
    const nomeDoCurso = nomeDe(curso);

    if (combina(curso)) {
      achados.push(criarResultado(nomeDoCurso, 'Curso', () => ir(curso)));
    }
    for (const chave of lista.filter(combina)) {
      achados.push(criarResultado(semExtensao(chave), nomeDoCurso, () => ir(curso, chave)));
    }
  }
  return achados.slice(0, MAXIMO_DE_RESULTADOS);
}

function criarAvisoVazio() {
  return vazio({
    simbolo: 'busca',
    titulo: 'Nada encontrado',
    texto: 'Nenhum curso ou aula tem esse nome. Tente outra palavra.',
  });
}

export function tela(nome, app) {
  const ehBusca = nome === 'busca';
  const titulo = el('h1', { textContent: ehBusca ? 'Buscar' : 'Studia' });
  const corpo = el('div');

  app.replaceChildren(
    el('div', { className: 'inicio' },
      titulo,
      corpo));

  if (!ehBusca) {
    corpo.textContent = 'Esta tela não existe.';
    return;
  }

  const resultados = buscar(estado.termo || '');
  if (resultados.length) {
    corpo.append(...resultados);
  } else {
    corpo.append(criarAvisoVazio());
  }
}
