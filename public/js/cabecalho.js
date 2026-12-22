// Informações abaixo do vídeo/documento: pasta, nome e próximo conteúdo.
import { el, estado, nomeDe } from './util.js';

const semExtensao = caminho => nomeDe(caminho).replace(/\.[^.]+$/, '');
const pastaDe = caminho => caminho.slice(0, caminho.lastIndexOf('/'));

export function cabecalho(k, midia) {
  const [curso, lista] = [...estado.cursos].find(([, l]) => l.includes(k));
  const daPasta = lista.filter(a => pastaDe(a) === pastaDe(k));
  const pasta = pastaDe(k).slice(curso.length + 1).split('/').join(' — ') || nomeDe(curso);
  const proximo = lista[lista.indexOf(k) + 1];

  const acima = el('small');
  const escrever = segundos => {
    const partes = [pasta, `Lição ${daPasta.indexOf(k) + 1} de ${daPasta.length}`];
    if (segundos) partes.push(`${Math.max(1, Math.round(segundos / 60))}min`);
    acima.textContent = partes.join(' · ');
  };
  escrever(estado.progresso[k]?.dur);
  midia.addEventListener('loadedmetadata', () => escrever(midia.duration));

  const bloco = el('div', { className: 'cabecalho' }, acima, el('h2', { textContent: semExtensao(k) }));
  if (proximo) bloco.append(el('small', {}, 'Próximo conteúdo: ',
    el('span', { className: 'proximo', textContent: semExtensao(proximo) })));
  return bloco;
}