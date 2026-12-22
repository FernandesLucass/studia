// Mostra a aula escolhida: vídeo, PDF ou imagem.
import { el, estado, info, tipo, salvar } from './util.js';
import { cabecalho } from './cabecalho.js';
import { comentarios } from './comentarios.js';
import { acoes } from './acoes.js';

export function player(palco, k, marcarMenu) {
  const d = info(k), ehVideo = tipo(k)[1] === 'video';
  const m = el(tipo(k)[1], { src: '/arquivo?p=' + encodeURIComponent(k) });
  const mudou = () => { salvar(k); botoes.atualizar(); marcarMenu(); };
  const botoes = acoes(k, mudou);

  const caixa = ehVideo ? el('media-i18n', {}, el('video-player', {}, el('video-neutral-skin', {}, m))) : m;
  if (ehVideo) caixa.setAttribute('lang', 'pt-BR');
  const rodape = el('div', { className: 'rodape-aula' }, cabecalho(k, m), botoes.bloco);
  palco.replaceChildren(el('div', {}, caixa), rodape);

  d.em = Date.now(); mudou();
  estado.aoMudar = botoes.atualizar;
  comentarios(palco, k, m);
  if (!ehVideo) return;

  m.playsInline = true;
  m.disableRemotePlayback = true;
  m.onloadedmetadata = () => {
    d.dur = m.duration;
    if (d.pos < m.duration - 5) m.currentTime = d.pos;
    m.playbackRate = +(localStorage.vel || 1);
    m.onratechange = () => localStorage.vel = m.playbackRate;
  };
  let ultimo = Date.now();
  m.ontimeupdate = () => { d.pos = m.currentTime; marcarMenu(); if (Date.now() - ultimo > 5000) { ultimo = Date.now(); salvar(k); } };
  m.onpause = () => salvar(k);
  m.onended = () => { d.visto = true; mudou(); };
  m.onerror = () => rodape.after(el('p', { textContent: 'O navegador não abriu este formato.' }));
}