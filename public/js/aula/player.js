// Mostra a aula escolhida: vídeo, PDF ou imagem.
import { el, estado, info, tipo, salvar } from '../base/util.js';
import { cabecalho } from './cabecalho.js';
import { comentarios } from './comentarios.js';
import { acoes } from './acoes.js';
import { somarEstudo } from '../base/estudo.js';
import { ajuste, ajustar } from '../base/ajustes.js';
import { contagem } from './proxima.js';
import { vigiarDemora } from './demora.js';

const INTERVALO_PARA_SALVAR = 5000; // em milissegundos

// ---------- soltar o vídeo ----------

// Um vídeo fora da tela continua ocupando uma das 6 conexões que o navegador permite,
// e aí capas e outras aulas ficam na fila. Por isso ele é solto ao sair da aula.
let aberto = null;

export function soltarVideo() {
  if (!aberto) {
    return;
  }

  const { video, guardar, cancelarContagem, pararDeVigiar } = aberto;
  aberto = null;
  cancelarContagem();
  pararDeVigiar();

  // sem os eventos, esvaziar o vídeo não altera o progresso nem mostra erro
  video.ontimeupdate = null;
  video.onpause = null;
  video.onended = null;
  video.onratechange = null;
  video.onerror = null;
  video.onloadedmetadata = null;
  video.onplay = null;
  video.onvolumechange = null;

  video.pause();
  video.removeAttribute('src');
  video.load();
  guardar(); // guarda onde parou
}

// ---------- partes do vídeo ----------

// aplica o "pular" escolhido às setas do teclado e ao clique duplo do player
async function definirPulo(pele) {
  await customElements.whenDefined('video-neutral-skin');
  await pele.updateComplete;

  const raiz = pele.shadowRoot || pele;
  for (const controle of raiz.querySelectorAll('[action=seekStep]')) {
    const ladoEsquerdo = controle.getAttribute('region') === 'left';
    const teclaDeVoltar = /^(ArrowLeft|j)$/.test(controle.getAttribute('keys'));
    const volta = ladoEsquerdo || teclaDeVoltar;

    controle.setAttribute('value', volta ? -ajuste('pulo') : ajuste('pulo'));
  }
}

// tempo realmente assistido: só conta com o vídeo tocando
function criarCronometro(video) {
  let segundos = 0;
  let ultimaContagem = null;

  function contar() {
    const agora = Date.now();
    if (ultimaContagem && !video.paused) {
      segundos += Math.min(agora - ultimaContagem, 2000) / 1000;
    }
    ultimaContagem = video.paused ? null : agora;
  }

  function pausar() {
    ultimaContagem = null;
  }

  function enviarTempo(chave) {
    if (segundos >= 1) {
      somarEstudo(chave, segundos);
      segundos = 0;
    }
  }

  return { contar, pausar, enviarTempo };
}

// posição, velocidade e volume; só dá para definir depois que o vídeo informa a duração
function iniciarVideo(video, aula, momento, tocar) {
  aula.dur = video.duration;

  // != também descarta undefined
  if (momento != null) {
    video.currentTime = Math.min(momento, video.duration);
  } else if (ajuste('retomar') && aula.pos < video.duration - 5) {
    video.currentTime = aula.pos;
  }

  video.playbackRate = ajuste('vel');
  video.volume = ajuste('volume');

  video.onratechange = () => ajustar('vel', video.playbackRate);
  video.onvolumechange = () => {
    if (!video.muted) {
      ajustar('volume', video.volume);
    }
  };

  if (tocar) {
    video.play()
      .catch(erro => console.warn('O navegador não deixou começar sozinho', erro));
  }
}

function proximaAula(chave) {
  const lista = [...estado.cursos.values()].find(aulas => aulas.includes(chave));
  // sem lista: o arquivo saiu da pasta enquanto a aula estava aberta
  return lista?.[lista.indexOf(chave) + 1];
}

// liga os eventos do vídeo: salvar o progresso, contar o estudo e chamar a próxima lição
function ligarVideo({ video, chave, aula, momento, tocar, quadro, rodape, mudou, marcarMenu }) {
  const cronometro = criarCronometro(video);
  let ultimoSalvamento = Date.now();
  let pararContagem = null; // contagem para a próxima lição

  function guardar() {
    salvar(chave);
    cronometro.enviarTempo(chave);
  }

  function cancelarContagem() {
    if (pararContagem) {
      pararContagem();
    }
    pararContagem = null;
  }

  const pararDeVigiar = vigiarDemora(video, chave, quadro);
  aberto = { video, guardar, cancelarContagem, pararDeVigiar };

  video.playsInline = true;
  video.disableRemotePlayback = true;

  video.onloadedmetadata = () => iniciarVideo(video, aula, momento, tocar);

  video.ontimeupdate = () => {
    cronometro.contar();
    aula.pos = video.currentTime;
    marcarMenu();

    if (Date.now() - ultimoSalvamento > INTERVALO_PARA_SALVAR) {
      ultimoSalvamento = Date.now();
      guardar();
    }
  };

  video.onpause = () => {
    cronometro.pausar();
    guardar();
  };

  video.onplay = cancelarContagem; // assistir de novo cancela a contagem

  video.onended = () => {
    aula.visto = true;
    mudou();

    const proxima = proximaAula(chave);
    if (ajuste('auto') && proxima) {
      pararContagem = contagem(quadro, proxima);
    }
  };

  video.onerror = () => {
    const leituraFalhou = video.error.code === MediaError.MEDIA_ERR_NETWORK;
    const texto = leituraFalhou
      ? 'A leitura do vídeo parou no meio. Confira se o disco do curso está bem conectado.'
      : 'Não consegui abrir este vídeo. O formato pode não ser aceito, ou o arquivo não foi lido.';
    rodape.after(el('p', { textContent: texto }));
  };
}

// ---------- tela da aula ----------

// devolve a função que atualiza os textos e botões quando a lista de aulas do curso muda
export function player(palco, chave, marcarMenu) {
  soltarVideo();

  const aula = info(chave);
  const tag = tipo(chave)[1];
  const ehVideo = tag === 'video';
  const midia = el(tag, { src: '/arquivo?p=' + encodeURIComponent(chave) });

  const momento = estado.momento; // veio de uma anotação com tempo marcado
  estado.momento = null;
  const tocar = estado.tocar; // veio da lição anterior, que terminou
  estado.tocar = false;

  function mudou() {
    salvar(chave);
    botoes.atualizar();
    marcarMenu();
  }

  const botoes = acoes(chave, mudou);

  let pele = null; // os controles em volta do vídeo
  let caixa = midia;
  if (ehVideo) {
    pele = el('video-neutral-skin', {}, midia);
    caixa = el('media-i18n', {}, el('video-player', {}, pele));
    caixa.setAttribute('lang', 'pt-BR');
  }

  let informacoes = cabecalho(chave, midia);
  const rodape = el('div', { className: 'rodape-aula' },
    informacoes,
    botoes.bloco);
  const quadro = el('div', { className: 'quadro' }, caixa);
  palco.replaceChildren(quadro, rodape);

  aula.em = Date.now();
  mudou();
  estado.aoMudar = botoes.atualizar;
  comentarios(palco, chave, midia);

  if (ehVideo) {
    definirPulo(pele);
    ligarVideo({
      video: midia,
      chave,
      aula,
      momento,
      tocar,
      quadro,
      rodape,
      mudou,
      marcarMenu,
    });
  }

  return () => {
    const novas = cabecalho(chave, midia);
    informacoes.replaceWith(novas);
    informacoes = novas;
    botoes.atualizar();
  };
}
