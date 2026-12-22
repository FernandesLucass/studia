// Lista suspensa de tópicos, com opção de criar um novo.
import { el } from './util.js';

export function seletorTopico(opcoes, atual, aoEscolher) {
  const botao = el('button', { className: 'selecao' }), painel = el('div', { className: 'painel-topicos', hidden: true });
  const escolher = t => { botao.textContent = (t || 'Sem tópico') + ' ▾'; painel.hidden = true; aoEscolher(t); desenhar(t); };
  const novo = el('input', { placeholder: '+ Novo tópico (Enter)', onkeydown: e => {
    const t = novo.value.trim();
    if (e.key !== 'Enter' || !t) return;
    opcoes.add(t); novo.value = ''; escolher(t);
  } });
  const desenhar = marcado => painel.replaceChildren(...['', ...opcoes].map(t =>
    el('button', { textContent: (t || 'Sem tópico') + (t === marcado ? '  ✓' : ''), onclick: () => escolher(t) })), novo);
  botao.onclick = () => painel.hidden = !painel.hidden;
  botao.textContent = (atual || 'Sem tópico') + ' ▾';
  desenhar(atual);
  return el('div', { className: 'grupo', onfocusout: e => { if (!e.currentTarget.contains(e.relatedTarget)) painel.hidden = true; } },
    'Tópico', botao, painel);
}