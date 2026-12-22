// Dados do curso (título, professor, tópico, capa) e durações.
import { el, estado, nomeDe } from './util.js';

export const metaDe = c => estado.progresso[c]?.meta || {};
export const titulo = c => metaDe(c).titulo || nomeDe(c);

export function capa(curso, meta = metaDe(curso)) {
  const d = el('div', { className: 'capa' }, el('strong', { textContent: meta.titulo || nomeDe(curso) }),
    el('span', { textContent: meta.professor || '' }));
  d.style.setProperty('--h', meta.cor ?? 200);
  if (meta.capa) {
    d.classList.add('foto');
    d.style.backgroundImage = `linear-gradient(#0003,#000b),url("/api/capa?p=${encodeURIComponent(curso)}&v=${meta.capa}")`;
  }
  return d;
}

const guardadas = new Map();
export function duracoes(curso) {
  if (!guardadas.has(curso)) guardadas.set(curso, fetch('/api/duracoes?p=' + encodeURIComponent(curso))
    .then(r => r.json()).catch(() => ({})));
  return guardadas.get(curso);
}
export const horas = s => {
  const min = Math.round(s / 60);
  return min < 60 ? `${min}min` : `${Math.floor(min / 60)}h ${min % 60}min`;
};