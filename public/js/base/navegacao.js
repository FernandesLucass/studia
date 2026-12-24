// Abre um curso ou uma aula a partir de qualquer tela.
import { estado } from './util.js';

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
