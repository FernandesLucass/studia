// Barra que se arrasta para alargar a lista lateral.
import { el } from '../base/util.js';

const MINIMO = 360;

// vai até onde o vídeo não precisa encolher (ou 460px em telas menores)
function larguraMaxima() {
  const alturaDoVideo = innerHeight * 0.74;
  const larguraDoVideo = Math.min(1200, alturaDoVideo * 16 / 9);
  return Math.max(460, innerWidth - larguraDoVideo - 70);
}

// aplica a largura dentro dos limites e devolve o valor usado
function aplicarLargura(largura) {
  const larguraFinal = Math.min(larguraMaxima(), Math.max(MINIMO, largura));
  document.documentElement.style.setProperty('--lateral', larguraFinal + 'px');
  return larguraFinal;
}

export function divisor() {
  const barra = el('div', { className: 'divisor', title: 'Arraste para ajustar' });

  aplicarLargura(Number(localStorage.lateral) || MINIMO);

  barra.onpointerdown = evento => {
    evento.preventDefault();
    barra.setPointerCapture(evento.pointerId);
  };

  barra.onpointermove = evento => {
    if (barra.hasPointerCapture(evento.pointerId)) {
      localStorage.lateral = aplicarLargura(innerWidth - evento.clientX);
    }
  };

  // clique duplo volta à largura inicial
  barra.ondblclick = () => {
    localStorage.lateral = aplicarLargura(MINIMO);
  };

  return barra;
}
