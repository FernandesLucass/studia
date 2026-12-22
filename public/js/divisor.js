// Barra que se arrasta para alargar a lista lateral.
import { el } from './util.js';
const MINIMO = 360;

// vai até onde o vídeo não precisa encolher (ou 460px em telas menores)
const maximo = () => Math.max(460, innerWidth - Math.min(1200, innerHeight * 0.74 * 16 / 9) - 70);

export function divisor() {
  const barra = el('div', { className: 'divisor', title: 'Arraste para ajustar' });
  const aplicar = largura => {
    const final = Math.min(maximo(), Math.max(MINIMO, largura));
    document.documentElement.style.setProperty('--lateral', final + 'px');
    return final;
  };
  aplicar(+localStorage.lateral || MINIMO);
  barra.onpointerdown = e => { e.preventDefault(); barra.setPointerCapture(e.pointerId); };
  barra.onpointermove = e => {
    if (barra.hasPointerCapture(e.pointerId)) localStorage.lateral = aplicar(innerWidth - e.clientX);
  };
  barra.ondblclick = () => localStorage.lateral = aplicar(MINIMO);
  return barra;
}