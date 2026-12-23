// Tema claro, escuro ou automático (segue o sistema).
const html = document.documentElement, sistema = matchMedia('(prefers-color-scheme: light)');
export const temaEscolhido = () => localStorage.tema || 'escuro';
const real = () => temaEscolhido() !== 'auto' ? temaEscolhido() : sistema.matches ? 'claro' : 'escuro';

export function escolherTema(tema) {
  localStorage.tema = tema;
  const trocar = () => { html.dataset.tema = real(); };
  if (html.dataset.tema !== real() && document.startViewTransition)
    document.startViewTransition(trocar).ready.catch(() => {}); // trocou de novo antes de a animação acabar
  else trocar();
  dispatchEvent(new Event('tema')); // a tela de configurações acompanha
}
export const alternarTema = () => escolherTema(real() === 'claro' ? 'escuro' : 'claro');

html.dataset.tema = real();
sistema.addEventListener('change', () => { if (temaEscolhido() === 'auto') escolherTema('auto'); });
