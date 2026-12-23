// Campo de texto formatado, usado para criar e editar comentários.
import { el } from './util.js';

export const tempo = s => {
  s = Math.floor(s);
  const h = Math.floor(s / 3600), min = Math.floor(s / 60) % 60, seg = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(min).padStart(2, '0')}:${seg}` : `${min}:${seg}`;
};
export const MOMENTO = /(@(?:\d+:)?\d{1,2}:\d{2})/;
export const segundos = marca => marca.slice(1).split(':').reduce((total, n) => total * 60 + +n, 0);

const TAGS = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's' };
export function limpar(html) {
  const copiar = no => {
    if (no.nodeType === 3) return document.createTextNode(no.textContent);
    if (no.nodeName === 'BR') return el('br');
    const caixa = TAGS[no.nodeName] ? el(TAGS[no.nodeName]) : document.createDocumentFragment();
    if (no.nodeName === 'DIV') caixa.append(el('br'));
    caixa.append(...[...no.childNodes].map(copiar));
    return caixa;
  };
  const corpo = new DOMParser().parseFromString(html, 'text/html').body;
  return el('div', {}, ...[...corpo.childNodes].map(copiar)).innerHTML;
}

// m é o vídeo da aula; sem ele, o tempo ainda pode ser digitado à mão (@2:35)
export function criarEditor({ m, temTempo, inicial = '', aoSalvar, aoCancelar }) {
  const editor = el('div', { className: 'editor', contentEditable: 'true', innerHTML: limpar(inicial) });
  editor.dataset.dica = (temTempo && m ? 'Digite @ para marcar o tempo do vídeo. ' : '') + 'Enter salva, Shift+Enter pula linha';

  const formatos = [];
  const marcarAtivos = () => formatos.forEach(([b, comando]) =>
    b.classList.toggle('ativo', document.queryCommandState(comando)));
  const botao = (rotulo, comando, titulo) => {
    const b = el('button', { title: titulo, innerHTML: rotulo,
      onclick: () => { editor.focus(); document.execCommand(comando); marcarAtivos(); } });
    formatos.push([b, comando]);
    return b;
  };
  const cancelar = () => { editor.innerHTML = limpar(inicial); editor.blur(); aoCancelar?.(); };
  const rodape = el('div', { className: 'rodape-editor', onmousedown: e => e.preventDefault() },
    botao('<b>N</b>', 'bold', 'Negrito (Ctrl+B)'), botao('<i>I</i>', 'italic', 'Itálico (Ctrl+I)'),
    botao('<u>S</u>', 'underline', 'Sublinhado (Ctrl+U)'), botao('<s>T</s>', 'strikeThrough', 'Tachado (Ctrl+Shift+X)'),
    el('button', { className: 'cancelar', textContent: 'Cancelar', title: 'Cancelar (Esc)', onclick: cancelar }));
  const caixa = el('div', { className: 'caixa-nota' }, editor, rodape);
  editor.onfocus = () => caixa.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

  editor.onbeforeinput = e => {
    if (!temTempo || !m || e.data !== '@') return;
    const { anchorNode, anchorOffset } = getSelection();
    const antes = anchorNode.nodeType === 3 ? anchorNode.textContent[anchorOffset - 1] : '';
    if (antes && !/[\s(]/.test(antes)) return;
    e.preventDefault();
    document.execCommand('insertText', false, '@' + tempo(m.currentTime) + ' ');
  };
  editor.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
    // atualiza ao digitar, clicar, selecionar ou usar atalhos
  editor.onkeyup = editor.onmouseup = editor.oninput = marcarAtivos;
  editor.addEventListener('focus', () => setTimeout(marcarAtivos));
  
  let salvando = false;
  editor.onkeydown = async e => {
    if (e.key === 'Escape') { e.preventDefault(); return cancelar(); }
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'x') {
      e.preventDefault(); return document.execCommand('strikeThrough');
    }
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    e.preventDefault();
    if (salvando || !editor.textContent.trim()) return;
    salvando = true;
    const marca = temTempo && editor.textContent.match(MOMENTO);
    try {
      await aoSalvar({ t: marca ? segundos(marca[1]) : null, html: limpar(editor.innerHTML) });
      editor.innerHTML = '';
    } finally { salvando = false; }
  };
  return { caixa, focar: () => editor.focus() };
}
