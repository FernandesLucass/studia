// Tela de boas-vindas e escolha de pasta.
import { el, estado, info, nomeDe, feitos, enviar, carregar, principais } from './util.js';
import { icone } from './icones.js';

export function inicio(app) {
  const h = new Date().getHours();
  const tela = el('div', { className: 'inicio' },
    el('small', { textContent: new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) }),
    el('h1', { textContent: h < 5 || h >= 18 ? 'Boa noite' : h < 12 ? 'Bom dia' : 'Boa tarde' }),
    el('p', { textContent: estado.cursos.size ? 'O que você vai aprender hoje?' : 'Sua biblioteca está vazia. Adicione o primeiro curso.' }),
    el('button', { textContent: '+ Adicionar curso', onclick: () => escolher(app) }));
  const ultima = [...estado.cursos].flatMap(([id, l]) => l.map(k => ({ id, k }))).filter(x => estado.progresso[x.k]?.em)
    .sort((a, b) => info(b.k).em - info(a.k).em)[0];
  if (ultima) tela.append(el('a', { className: 'destaque', href: '#' + encodeURIComponent(ultima.id), onclick: () => estado.abrir = ultima.k },
    el('small', { textContent: 'Continuar em ' + nomeDe(ultima.id) }), el('h2', { textContent: nomeDe(ultima.k) })));
    tela.append(el('div', { className: 'grade' }, ...[...estado.cursos].map(([id, todos]) => {
    const l = principais(todos), ok = l.length > 0 && feitos(l) === l.length;
    return el('a', { className: ok ? 'curso feito' : 'curso', href: '#' + encodeURIComponent(id) },
      el('h3', { textContent: (ok ? '✓ ' : '') + nomeDe(id) }),
      el('progress', { value: feitos(l), max: l.length || 1 }), el('small', { textContent: `${feitos(l)} de ${l.length} aulas` }));
  })));
  app.replaceChildren(tela);
}

async function escolher(app, pasta = '') {
  const r = await (await fetch('/api/pastas?p=' + encodeURIComponent(pasta))).json();
    const item = (conteudo, onclick) => el('p', {}, el('button', { onclick }, ...[conteudo].flat()));
  app.replaceChildren(el('div', { className: 'inicio' },
    el('h2', { textContent: 'Escolha a pasta do curso' }), el('small', { textContent: r.atual }),
    el('div', { className: 'barra' },
      el('button', { textContent: 'Importar esta pasta', onclick: async () => { await enviar('/api/cursos', { pasta: r.atual }); await carregar(); inicio(app); } }),
      el('button', { textContent: 'Cancelar', onclick: () => inicio(app) })),
    item('⬆ Voltar um nível', () => escolher(app, r.acima)),
    ...r.pastas.map(n => item('📁 ' + n, () => escolher(app, r.atual + '/' + n)))));
}
