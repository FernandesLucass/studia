// Tela inicial: continuar, biblioteca e importação.
import { el, estado, nomeDe, feitos, enviar, carregar, iniciada } from './util.js';
import { icone } from './icones.js';
import { ir } from './telas.js';
import { capa, titulo, metaDe, duracoes, horas } from './meta.js';
import { personalizar } from './personalizar.js';
import { confirmar } from './dialogo.js';
import { ordenar, menuOrdem } from './ordenar.js';
import { cartao, porcento, linha } from './cartao.js';
import { criarFiltros } from './filtros.js';
import { vazio } from './vazio.js';

// o que aparece quando um filtro não encontra nenhum curso
const SEM_CURSOS = {
  'Em andamento': ['video', 'Nada em andamento', 'Comece uma aula e o curso aparece aqui.'],
  'Não iniciado': ['pasta', 'Nenhum curso esperando', 'Você já começou todos os cursos da sua biblioteca.'],
  'Concluído': ['grafico', 'Nenhum curso concluído ainda', 'Quando você terminar todas as aulas de um curso, ele aparece aqui.']
};

let filtro = 'Todos';
const vistoEm = k => estado.progresso[k]?.em || 0;
const situacao = l => l.length && feitos(l) === l.length ? 'Concluído'
    : l.some(iniciada) ? 'Em andamento' : 'Não iniciado';

function continuar() {
  const todas = [...estado.cursos].flatMap(([curso, lista]) => lista.map(k => ({ curso, lista, k })));
  if (!todas.length) return '';
  const vistas = todas.filter(x => iniciada(x.k)).sort((a, b) => vistoEm(b.k) - vistoEm(a.k));
  const { curso, lista, k } = vistas[0] || todas[0];
  const pasta = k.slice(curso.length + 1).split('/').slice(0, -1).join(' — ');
  const tempo = el('small'), resto = el('span');
  duracoes(curso).then(t => {
    if (t[k]) tempo.textContent = 'Duração: ' + horas(t[k]);
    const falta = lista.filter(a => !estado.progresso[a]?.visto).reduce((s, a) => s + (t[a] || 0), 0);
    resto.textContent = ` · ${horas(falta)} restantes`;
  });
  return el('button', { className: 'continuar', onclick: () => ir(curso, k) }, capa(curso),
    el('div', { className: 'detalhes' },
      el('small', { textContent: vistas.length ? 'Continuar de onde parou' : 'Comece por aqui' }),
      el('h2', { textContent: nomeDe(k).replace(/\.[^.]+$/, '') }),
      el('span', { textContent: `Aula ${lista.indexOf(k) + 1} de ${lista.length}` + (pasta ? ' · ' + pasta : '') }),
      tempo,
      el('small', {}, `${titulo(curso)} · ${porcento(lista)}%`, resto), linha(lista),
      el('span', { className: 'principal', textContent: vistas.length ? '▶ Continuar' : '▶ Iniciar curso' })));
}

export function inicio(app) {
  const h = new Date().getHours();
  const grade = el('div', { className: 'grade' });
  const listar = () => {
    const cartoes = ordenar(estado.cursos).filter(([, l]) => filtro === 'Todos' || situacao(l) === filtro)
      .map(([c, l]) => cartao(c, l, { topico: metaDe(c).topico || '' }));
    if (cartoes.length) return grade.replaceChildren(...cartoes);
    const [simbolo, titulo, texto] = SEM_CURSOS[filtro];
    grade.replaceChildren(vazio({ simbolo, titulo, texto, menor: true }));
  };
  const filtros = criarFiltros(['Todos', 'Em andamento', 'Não iniciado', 'Concluído'], filtro, grade,
    nome => { filtro = nome; listar(); });
  const temCursos = estado.cursos.size > 0;
  if (temCursos) listar();
  app.replaceChildren(el('div', { className: 'inicio home' },
    el('div', { className: 'topo' },
      el('div', {},
        el('small', { textContent: new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) }),
        el('h1', { textContent: h < 5 || h >= 18 ? 'Boa noite' : h < 12 ? 'Bom dia' : 'Boa tarde' }),
        el('small', { textContent: estado.cursos.size ? 'O que você vai aprender hoje?' : 'Adicione o seu primeiro curso.' })),
      el('button', { className: 'principal', textContent: '+ Adicionar curso', onclick: () => escolher(app) })),
    continuar(),
    ...(temCursos
      ? [el('div', { className: 'topo' }, el('h2', { textContent: 'Biblioteca' }), filtros.bloco, menuOrdem(listar)), grade]
      : [vazio({ simbolo: 'pasta', titulo: 'Sua biblioteca está vazia',
        texto: 'Escolha a pasta de um curso no seu computador para começar a estudar.',
        botao: 'Adicionar curso', acao: () => escolher(app) })])));
  if (temCursos) filtros.entrar();
}

async function importar(app, pasta) {
  if (estado.cursos.has(pasta)) {
    inicio(app);
    return confirmar('Curso já adicionado', `A pasta "${pasta}" já está na sua biblioteca.`, 'Abrir curso', () => ir(pasta, null));
  }
  await enviar('/api/cursos', { pasta }); await carregar();
  personalizar(app, pasta, true, () => inicio(app));
}

async function escolher(app) {
  const tela = el('div', { className: 'inicio importacao' },
    el('h1', { textContent: 'Aguardando a pasta do curso…' }),
    el('small', { textContent: 'Selecione a pasta na janela do sistema. Se aparecer só uma notificação, clique nela.' }),
    el('div', { className: 'colunas' }, el('div', { className: 'bloco espera' }), el('div', { className: 'bloco espera' })),
    el('div', { className: 'barra' }, el('button', { textContent: 'Voltar', onclick: () => inicio(app) })));
  app.replaceChildren(tela);

  const r = await (await fetch('/api/escolher-pasta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).json();
  if (!tela.isConnected) return; // o usuário saiu desta tela
  if (r.indisponivel) return navegar(app);
  if (!r.pasta) return inicio(app); // cancelou a janela
  tela.querySelector('h1').textContent = 'Lendo a pasta…';
  await importar(app, r.pasta);
}

async function navegar(app, pasta = '') {
  const r = await (await fetch('/api/pastas?p=' + encodeURIComponent(pasta))).json();
  const item = (conteudo, onclick) => el('p', {}, el('button', { onclick }, ...[conteudo].flat()));
  app.replaceChildren(el('div', { className: 'inicio' },
    el('h2', { textContent: 'Escolha a pasta do curso' }), el('small', { textContent: r.atual }),
    el('div', { className: 'barra' }, el('button', { textContent: 'Importar esta pasta', onclick: () => importar(app, r.atual) }),
      el('button', { textContent: 'Cancelar', onclick: () => inicio(app) })),
    item('⬆ Voltar um nível', () => navegar(app, r.acima)),
    ...r.pastas.map(n => item([icone('pasta'), ' ' + n], () => navegar(app, r.atual + '/' + n)))));
}