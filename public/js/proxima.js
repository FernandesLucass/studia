// Contagem que aparece no fim do vídeo e abre a próxima lição.
import { el, estado, nomeDe } from './util.js';
import { ajuste } from './ajustes.js';
import { irPara } from './acoes.js';

// devolve a função que cancela a contagem
export function contagem(quadro, proximo) {
  let segundosRestantes = ajuste('pausa');
  let relogio;

  function parar() {
    clearInterval(relogio);
    aviso.remove();
  }

  function seguir() {
    parar();
    estado.tocar = true;
    irPara(proximo);
  }

  function escreverTempo() {
    tempo.textContent = `Próxima lição em ${segundosRestantes}s`;
  }

  function passarSegundo() {
    segundosRestantes--;
    if (segundosRestantes > 0) {
      escreverTempo();
    } else {
      seguir();
    }
  }

  const tempo = el('strong');
  const nomeSemExtensao = nomeDe(proximo).replace(/\.[^.]+$/, '');
  const botoes = el('div', {},
    el('button', { textContent: 'Cancelar', onclick: parar }),
    el('button', { className: 'principal', textContent: 'Assistir agora', onclick: seguir }));
  const aviso = el('div', { className: 'proxima' },
    tempo,
    el('span', { textContent: nomeSemExtensao }),
    botoes);

  // pausa de 0 segundos: abre a próxima direto, sem mostrar o aviso
  if (!segundosRestantes) {
    seguir();
    return parar;
  }

  escreverTempo();
  quadro.append(aviso);
  relogio = setInterval(passarSegundo, 1000);
  return parar;
}
