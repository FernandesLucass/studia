// Mostra a aula escolhida: vídeo, PDF ou imagem.
import { el, estado, info, tipo, salvar } from './util.js';
import { cabecalho } from './cabecalho.js';
import { comentarios } from './comentarios.js';
import { acoes } from './acoes.js';
import { somarEstudo } from './estudo.js';
import { ajuste, ajustar } from './ajustes.js';
import { contagem } from './proxima.js';

// aplica o "pular" escolhido às setas do teclado e ao clique duplo do player
async function definirPulo(pele) {
  await customElements.whenDefined('video-neutral-skin');
  await pele.updateComplete;
  for (const e of (pele.shadowRoot || pele).querySelectorAll('[action=seekStep]')) {
    const volta = e.getAttribute('region') === 'left' || /^(ArrowLeft|j)$/.test(e.getAttribute('keys'));
    e.setAttribute('value', volta ? -ajuste('pulo') : ajuste('pulo'));
  }
}

// Um vídeo fora da tela continua ocupando uma das 6 conexões que o navegador permite,
// e aí capas e outras aulas ficam na fila. Por isso ele é solto ao sair da aula.
let aberto = null;
export function soltarVideo() {
  if (!aberto) return;
  const { m, guardar, cancelar } = aberto;
  aberto = null;
  cancelar();
  m.ontimeupdate = m.onpause = m.onended = m.onratechange = m.onerror = m.onloadedmetadata = m.onplay = m.onvolumechange = null;
  m.pause();
  m.removeAttribute('src');
  m.load();
  guardar(); // guarda onde parou
}

export function player(palco, k, marcarMenu) {
  soltarVideo();
  const d = info(k), ehVideo = tipo(k)[1] === 'video';
  const m = el(tipo(k)[1], { src: '/arquivo?p=' + encodeURIComponent(k) });
  const momento = estado.momento; // veio de uma anotação com tempo marcado
  estado.momento = null;
  const tocar = estado.tocar; // veio da lição anterior, que terminou
  estado.tocar = false;
  const mudou = () => { salvar(k); botoes.atualizar(); marcarMenu(); };
  const botoes = acoes(k, mudou);

  const pele = ehVideo && el('video-neutral-skin', {}, m);
  const caixa = ehVideo ? el('media-i18n', {}, el('video-player', {}, pele)) : m;
  if (ehVideo) caixa.setAttribute('lang', 'pt-BR');
  const rodape = el('div', { className: 'rodape-aula' }, cabecalho(k, m), botoes.bloco);
  const quadro = el('div', { className: 'quadro' }, caixa);
  palco.replaceChildren(quadro, rodape);

  d.em = Date.now(); mudou();
  estado.aoMudar = botoes.atualizar;
  comentarios(palco, k, m);
  if (!ehVideo) return;

  // tempo realmente assistido: só conta com o vídeo tocando
  let estudado = 0, antes = null;
  const contar = () => {
    const agora = Date.now();
    if (antes && !m.paused) estudado += Math.min(agora - antes, 2000) / 1000;
    antes = m.paused ? null : agora;
  };
  const guardar = () => {
    salvar(k);
    if (estudado >= 1) { somarEstudo(k, estudado); estudado = 0; }
  };
  let parar = null; // contagem para a próxima lição
  const cancelar = () => { parar?.(); parar = null; };
  aberto = { m, guardar, cancelar };
  definirPulo(pele);

  m.playsInline = true;
  m.disableRemotePlayback = true;
  m.onloadedmetadata = () => {
    d.dur = m.duration;
    if (momento != null) m.currentTime = Math.min(momento, m.duration);
    else if (ajuste('retomar') && d.pos < m.duration - 5) m.currentTime = d.pos;
    m.playbackRate = ajuste('vel');
    m.volume = ajuste('volume');
    m.onratechange = () => ajustar('vel', m.playbackRate);
    m.onvolumechange = () => { if (!m.muted) ajustar('volume', m.volume); };
    if (tocar) m.play().catch(e => console.warn('O navegador não deixou começar sozinho', e));
  };
  let ultimo = Date.now();
  m.ontimeupdate = () => { contar(); d.pos = m.currentTime; marcarMenu(); if (Date.now() - ultimo > 5000) { ultimo = Date.now(); guardar(); } };
  m.onpause = () => { antes = null; guardar(); };
  m.onplay = cancelar; // assistir de novo cancela a contagem
  m.onended = () => {
    d.visto = true; mudou();
    const lista = [...estado.cursos.values()].find(l => l.includes(k)), proximo = lista[lista.indexOf(k) + 1];
    if (ajuste('auto') && proximo) parar = contagem(quadro, proximo);
  };
  m.onerror = () => rodape.after(el('p', { textContent: 'O navegador não abriu este formato.' }));
}
