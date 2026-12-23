// Contagem que aparece no fim do vídeo e abre a próxima lição.
import { el, estado, nomeDe } from './util.js';
import { ajuste } from './ajustes.js';
import { irPara } from './acoes.js';

// devolve a função que cancela a contagem
export function contagem(quadro, proximo) {
  let resta = ajuste('pausa'), relogio;
  const parar = () => { clearInterval(relogio); aviso.remove(); };
  const seguir = () => { parar(); estado.tocar = true; irPara(proximo); };
  const tempo = el('strong');
  const escrever = () => { tempo.textContent = `Próxima lição em ${resta}s`; };
  const aviso = el('div', { className: 'proxima' }, tempo,
    el('span', { textContent: nomeDe(proximo).replace(/\.[^.]+$/, '') }),
    el('div', {}, el('button', { textContent: 'Cancelar', onclick: parar }),
      el('button', { className: 'principal', textContent: 'Assistir agora', onclick: seguir })));
  if (!resta) { seguir(); return parar; }
  escrever();
  quadro.append(aviso);
  relogio = setInterval(() => { resta--; resta > 0 ? escrever() : seguir(); }, 1000);
  return parar;
}
