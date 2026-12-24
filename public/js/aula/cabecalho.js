// Informações abaixo do vídeo/documento: pasta, nome e próximo conteúdo.
import { el, estado, nomeDe } from '../base/util.js';

function semExtensao(caminho) {
  return nomeDe(caminho).replace(/\.[^.]+$/, '');
}

function pastaDe(caminho) {
  return caminho.slice(0, caminho.lastIndexOf('/'));
}

// "curso/módulo 1/parte 2/aula.mp4" vira "módulo 1 — parte 2"
function descreverPasta(curso, chave) {
  const dentroDoCurso = pastaDe(chave).slice(curso.length + 1);
  return dentroDoCurso.split('/').join(' — ') || nomeDe(curso);
}

export function cabecalho(chave, midia) {
  const cursos = [...estado.cursos];
  const [curso, lista] = cursos.find(([, aulas]) => aulas.includes(chave));
  const aulasDaPasta = lista.filter(aula => pastaDe(aula) === pastaDe(chave));
  const proximo = lista[lista.indexOf(chave) + 1];

  const pasta = descreverPasta(curso, chave);
  const licao = `Lição ${aulasDaPasta.indexOf(chave) + 1} de ${aulasDaPasta.length}`;
  const resumo = el('small');

  function escreverResumo(segundos) {
    const partes = [pasta, licao];
    if (segundos) {
      const minutos = Math.max(1, Math.round(segundos / 60));
      partes.push(`${minutos}min`);
    }
    resumo.textContent = partes.join(' · ');
  }

  // usa a duração já salva até a mídia informar a verdadeira
  escreverResumo(estado.progresso[chave]?.dur);
  midia.addEventListener('loadedmetadata', () => escreverResumo(midia.duration));

  const bloco = el('div', { className: 'cabecalho' },
    resumo,
    el('h2', { textContent: semExtensao(chave) }));

  if (proximo) {
    const nomeDoProximo = el('span', {
      className: 'proximo',
      textContent: semExtensao(proximo),
    });
    bloco.append(el('small', {}, 'Próximo conteúdo: ', nomeDoProximo));
  }
  return bloco;
}
