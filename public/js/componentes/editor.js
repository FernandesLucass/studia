// Campo de texto formatado, usado para criar e editar comentários.
import { el } from '../base/util.js';
import { vigiar } from '../base/saida.js';

// ---------- tempo do vídeo ----------

// 155 vira "2:35"; com uma hora ou mais, "1:02:35"
export function tempo(totalDeSegundos) {
  const total = Math.floor(totalDeSegundos);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor(total / 60) % 60;
  const segundosTexto = String(total % 60).padStart(2, '0');

  if (horas) {
    const minutosTexto = String(minutos).padStart(2, '0');
    return `${horas}:${minutosTexto}:${segundosTexto}`;
  }
  return `${minutos}:${segundosTexto}`;
}

// encontra marcas como "@2:35" e "@1:02:35"
export const MOMENTO = /(@(?:\d+:)?\d{1,2}:\d{2})/;

// o contrário de "tempo": "@2:35" vira 155
export function segundos(marca) {
  const partes = marca.slice(1).split(':');
  return partes.reduce((total, parte) => total * 60 + Number(parte), 0);
}

// ---------- limpeza do HTML ----------

// únicas formatações aceitas, e a tag usada para guardar cada uma
const TAGS = {
  B: 'b',
  STRONG: 'b',
  I: 'i',
  EM: 'i',
  U: 'u',
  S: 's',
  STRIKE: 's',
};

// Cria uma cópia segura: o texto e as tags permitidas são refeitos do zero, sem atributos.
// Das outras tags, fica só o conteúdo.
function copiarNo(no) {
  if (no.nodeType === Node.TEXT_NODE) {
    return document.createTextNode(no.textContent);
  }
  if (no.nodeName === 'BR') {
    return el('br');
  }

  const tag = TAGS[no.nodeName];
  const copia = tag ? el(tag) : document.createDocumentFragment();

  // o navegador cria uma DIV para cada linha nova
  if (no.nodeName === 'DIV') {
    copia.append(el('br'));
  }
  copia.append(...copiarFilhos(no));
  return copia;
}

function copiarFilhos(no) {
  return [...no.childNodes].map(copiarNo);
}

// proteção contra HTML malicioso: só o que copiarNo permite chega à tela
export function limpar(html) {
  const corpo = new DOMParser().parseFromString(html, 'text/html').body;
  return el('div', {}, ...copiarFilhos(corpo)).innerHTML;
}

// ---------- editor ----------

function inserirTexto(texto) {
  document.execCommand('insertText', false, texto);
}

function colarSemFormatacao(evento) {
  evento.preventDefault();
  inserirTexto(evento.clipboardData.getData('text/plain'));
}

// o @ só vira tempo no começo do texto ou depois de espaço ou "(", para não estragar e-mails
function podeMarcarTempo() {
  const { anchorNode, anchorOffset } = getSelection();
  if (anchorNode.nodeType !== Node.TEXT_NODE) {
    return true;
  }

  const letraAnterior = anchorNode.textContent[anchorOffset - 1];
  return !letraAnterior || /[\s(]/.test(letraAnterior);
}

// botões de negrito, itálico, sublinhado e tachado
function criarFormatacao(editor) {
  const formatos = []; // pares de [botão, comando]

  // destaca os botões das formatações usadas onde está o cursor
  function marcarAtivos() {
    for (const [botao, comando] of formatos) {
      botao.classList.toggle('ativo', document.queryCommandState(comando));
    }
  }

  function criarBotao(rotulo, comando, dica) {
    function formatar() {
      editor.focus();
      document.execCommand(comando);
      marcarAtivos();
    }

    const botao = el('button', { title: dica, innerHTML: rotulo, onclick: formatar });
    formatos.push([botao, comando]);
    return botao;
  }

  const botoes = [
    criarBotao('<b>N</b>', 'bold', 'Negrito (Ctrl+B)'),
    criarBotao('<i>I</i>', 'italic', 'Itálico (Ctrl+I)'),
    criarBotao('<u>S</u>', 'underline', 'Sublinhado (Ctrl+U)'),
    criarBotao('<s>T</s>', 'strikeThrough', 'Tachado (Ctrl+Shift+X)'),
  ];
  return { botoes, marcarAtivos };
}

// m é o vídeo da aula; sem ele, o tempo ainda pode ser digitado à mão (@2:35)
export function criarEditor({ m: video, temTempo, inicial = '', aoSalvar, aoCancelar }) {
  const editor = el('div', {
    className: 'editor',
    contentEditable: 'true',
    innerHTML: limpar(inicial),
  });
  const dicaDoTempo = temTempo && video ? 'Digite @ para marcar o tempo do vídeo. ' : '';
  editor.dataset.dica = dicaDoTempo + 'Enter salva, Shift+Enter pula linha';

  const { botoes, marcarAtivos } = criarFormatacao(editor);
  const original = limpar(editor.innerHTML);
  let salvando = false;

  function cancelar() {
    editor.innerHTML = limpar(inicial);
    editor.blur();
    if (aoCancelar) {
      aoCancelar();
    }
  }

  function temMudanca() {
    if (salvando) {
      return false;
    }
    if (!editor.textContent.trim()) {
      return Boolean(inicial); // apagou tudo o que a nota tinha
    }
    return limpar(editor.innerHTML) !== original;
  }

  // o primeiro tempo escrito no texto, em segundos; null se não houver
  function momentoEscrito() {
    const marca = temTempo && editor.textContent.match(MOMENTO);
    return marca ? segundos(marca[1]) : null;
  }

  async function salvarNota() {
    if (salvando || !editor.textContent.trim()) {
      return;
    }

    salvando = true;
    const momento = momentoEscrito();
    try {
      await aoSalvar({ t: momento, html: limpar(editor.innerHTML) });
      editor.innerHTML = '';
    } finally {
      salvando = false; // se falhar, o texto continua no campo para tentar de novo
    }
  }

  // troca o @ digitado pelo tempo atual do vídeo
  function completarTempo(evento) {
    if (!temTempo || !video || evento.data !== '@') {
      return;
    }
    if (!podeMarcarTempo()) {
      return;
    }

    evento.preventDefault();
    inserirTexto('@' + tempo(video.currentTime) + ' ');
  }

  async function usarAtalho(evento) {
    if (evento.key === 'Escape') {
      evento.preventDefault();
      cancelar();
      return;
    }

    if (evento.ctrlKey && evento.shiftKey && evento.key.toLowerCase() === 'x') {
      evento.preventDefault();
      document.execCommand('strikeThrough');
      return;
    }

    // isComposing: o Enter está só confirmando um acento ou sugestão do teclado
    if (evento.key === 'Enter' && !evento.shiftKey && !evento.isComposing) {
      evento.preventDefault();
      await salvarNota();
    }
  }

  const botaoCancelar = el('button', {
    className: 'cancelar',
    textContent: 'Cancelar',
    title: 'Cancelar (Esc)',
    onclick: cancelar,
  });

  // sem o preventDefault, clicar nos botões tiraria o cursor do texto
  const rodape = el('div', {
    className: 'rodape-editor',
    onmousedown: evento => evento.preventDefault(),
  }, ...botoes, botaoCancelar);

  const caixa = el('div', { className: 'caixa-nota' },
    editor,
    rodape);

  editor.onfocus = () => caixa.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  editor.onbeforeinput = completarTempo;
  editor.onpaste = colarSemFormatacao;
  editor.onkeydown = usarAtalho;

  // atualiza ao digitar, clicar, selecionar ou usar atalhos
  editor.onkeyup = marcarAtivos;
  editor.onmouseup = marcarAtivos;
  editor.oninput = marcarAtivos;
  editor.addEventListener('focus', () => setTimeout(marcarAtivos));

  vigiar(caixa, {
    temMudanca,
    descartar: cancelar,
    titulo: 'Sair sem salvar a anotação?',
    texto: 'O que você escreveu ainda não foi salvo e será perdido.',
    botao: 'Sair sem salvar',
  });

  return { caixa, focar: () => editor.focus() };
}
