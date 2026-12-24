// Tema claro, escuro ou automático (segue o sistema).
const html = document.documentElement;
const sistemaClaro = matchMedia('(prefers-color-scheme: light)');

// o que o usuário escolheu: 'claro', 'escuro' ou 'auto'
export function temaEscolhido() {
  return localStorage.tema || 'escuro';
}

// o que aparece na tela: 'claro' ou 'escuro'
function temaReal() {
  const escolhido = temaEscolhido();
  if (escolhido !== 'auto') {
    return escolhido;
  }
  return sistemaClaro.matches ? 'claro' : 'escuro';
}

function aplicarTema() {
  html.dataset.tema = temaReal();
}

export function escolherTema(tema) {
  localStorage.tema = tema;

  const vaiMudar = html.dataset.tema !== temaReal();
  if (vaiMudar && document.startViewTransition) {
    const transicao = document.startViewTransition(aplicarTema);
    transicao.ready.catch(() => {}); // trocou de novo antes de a animação acabar
  } else {
    aplicarTema();
  }

  dispatchEvent(new Event('tema')); // a tela de configurações acompanha
}

export function alternarTema() {
  escolherTema(temaReal() === 'claro' ? 'escuro' : 'claro');
}

aplicarTema();

sistemaClaro.addEventListener('change', () => {
  if (temaEscolhido() === 'auto') {
    escolherTema('auto');
  }
});
