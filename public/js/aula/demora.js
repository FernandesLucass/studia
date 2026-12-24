// Avisa quando o vídeo fica muito tempo carregando, em vez de deixar a pessoa sem resposta.
import { el } from '../base/util.js';

const ESPERA = 15 * 1000; // em milissegundos

const EVENTOS_DE_ESPERA = ['loadstart', 'waiting', 'seeking'];
const EVENTOS_DE_CHEGADA = ['loadeddata', 'canplay', 'playing', 'seeked', 'error'];

function textoDoAviso(video, chave) {
  // a conversão só acontece antes de o vídeo abrir pela primeira vez
  const convertendo = /\.ts$/i.test(chave) && video.readyState === 0;
  if (convertendo) {
    return 'O vídeo está sendo preparado. Na primeira vez, isso pode demorar. '
      + 'Se não abrir, confira se o disco do curso está bem conectado.';
  }
  return 'O vídeo está demorando para carregar. '
    + 'Confira se o disco onde o curso está continua bem conectado.';
}

// O aviso aparece embaixo do quadro. Devolve a função que para de vigiar.
export function vigiarDemora(video, chave, quadro) {
  const aviso = el('p', { className: 'aviso-demora', hidden: true });
  aviso.setAttribute('role', 'status');
  quadro.after(aviso);

  let espera = null;

  function mostrar() {
    aviso.textContent = textoDoAviso(video, chave);
    aviso.hidden = false;
  }

  function chegou() {
    clearTimeout(espera);
    espera = null;
    aviso.hidden = true;
  }

  function esperar() {
    // se já está contando, não recomeça: arrastar a barra adiaria o aviso para sempre
    if (!espera) {
      espera = setTimeout(mostrar, ESPERA);
    }
  }

  for (const evento of EVENTOS_DE_ESPERA) {
    video.addEventListener(evento, esperar);
  }
  for (const evento of EVENTOS_DE_CHEGADA) {
    video.addEventListener(evento, chegou);
  }

  function parar() {
    for (const evento of EVENTOS_DE_ESPERA) {
      video.removeEventListener(evento, esperar);
    }
    for (const evento of EVENTOS_DE_CHEGADA) {
      video.removeEventListener(evento, chegou);
    }
    chegou();
  }

  esperar();
  return parar;
}
