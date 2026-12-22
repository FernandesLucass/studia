// Comentários gerais ou presos a um momento do vídeo (começando com @).
import { el, info, tipo, salvar } from './util.js';
const tempo = s => [s / 3600, s / 60 % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, '0')).join(':');

export function comentarios(palco, k, m) {
  const d = info(k), temTempo = tipo(k)[1] === 'video';
  const lista = el('div');
  const texto = el('input', { placeholder: temTempo
    ? 'Escreva um comentário. Comece com @ para marcar o tempo do vídeo (Enter salva)'
    : 'Escreva um comentário (Enter salva)' });
  let marcado = null;

  const desenhar = () => lista.replaceChildren(...d.notas.map(n => {
    const p = el('p');
    if (temTempo && n.t != null)
      p.append(el('button', { className: 'momento', textContent: '@ ' + tempo(n.t), onclick: () => m.currentTime = n.t }));
    p.append(n.txt);
    return p;
  }));

  // guarda o tempo no instante em que o @ é digitado
  texto.oninput = () => {
    if (!temTempo || !texto.value.startsWith('@')) marcado = null;
    else marcado ??= m.currentTime;
  };
  texto.onkeydown = e => {
    if (e.key !== 'Enter') return;
    const txt = (marcado === null ? texto.value : texto.value.slice(1)).trim();
    if (!txt) return;
    d.notas.push({ t: marcado, txt });
    d.notas.sort((a, b) => (a.t ?? -1) - (b.t ?? -1));
    texto.value = ''; marcado = null; salvar(k); desenhar();
  };

  palco.append(el('div', {}, el('div', { className: 'barra' }, texto), lista));
  desenhar();
}