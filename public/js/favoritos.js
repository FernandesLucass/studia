// Tela de favoritos: cursos em cards e lições agrupadas por curso.
import { el, estado, info, nomeDe, salvar, iniciada } from './util.js';
import { icone, pular } from './icones.js';
import { ir } from './telas.js';
import { capa, titulo, duracoes, horas } from './meta.js';
import { cartao } from './cartao.js';
import { criarFiltros } from './filtros.js';
import { vazio } from './vazio.js';

let aba = 'Cursos';
const ehFavorito = k => !!estado.progresso[k]?.fav;
const cursosFavoritos = () => [...estado.cursos].filter(([c]) => ehFavorito(c));
const licoesFavoritas = () => [...estado.cursos].map(([c, l]) => [c, l.filter(ehFavorito)]).filter(([, l]) => l.length);
const irParaBiblioteca = () => location.hash = '';

// "Hoje", "Ontem", "Há 3 dias" ou a data da última aula assistida
function quando(lista) {
  const em = Math.max(0, ...lista.filter(iniciada).map(k => estado.progresso[k].em || 0));
  if (!em) return '';
  const dia = d => new Date(d).setHours(0, 0, 0, 0);
  const dias = Math.round((dia(Date.now()) - dia(em)) / 864e5);
  if (dias <= 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  return dias < 7 ? `Há ${dias} dias` : new Date(em).toLocaleDateString('pt-BR');
}

// botão de favoritar de um curso ou lição
// desmarcar não some com o item na hora, assim dá para voltar atrás
function marcador(k, classe, simbolo, contar) {
  const b = el('button', { className: classe + ' ativo', title: 'Remover dos favoritos', onclick: () => {
    const d = info(k);
    d.fav = !d.fav; salvar(k); contar();
    b.classList.toggle('ativo', d.fav);
    b.title = d.fav ? 'Remover dos favoritos' : 'Favoritar';
    if (d.fav) pular(b.firstChild);
  } }, icone(simbolo));
  return b;
}

const cartaoFavorito = (curso, lista, contar) => el('div', { className: 'cartao-favorito' },
  cartao(curso, lista, { data: quando(lista) }), marcador(curso, 'marca', 'favorito', contar));

function licao(curso, k, contar) {
  const tempo = el('small'); // fica vazio em PDFs e imagens
  duracoes(curso).then(t => { if (t[k]) tempo.textContent = horas(Math.max(60, t[k])); });
  const abrir = el('button', { className: 'licao-abrir', onclick: () => ir(curso, k) }, capa(curso),
    el('span', { className: 'nome' }, nomeDe(k).replace(/\.[^.]+$/, ''), el('small', { textContent: titulo(curso) })), tempo);
  return el('div', { className: 'licao' }, abrir, marcador(k, 'marca-licao', 'coracao', contar));
}

export function favoritos(app) {
  const area = el('div');
  const desenhar = () => {
    if (aba === 'Cursos') {
      const cards = cursosFavoritos().map(([c, l]) => cartaoFavorito(c, l, contar));
      area.replaceChildren(cards.length ? el('div', { className: 'grade' }, ...cards)
        : vazio({ simbolo: 'favorito', titulo: 'Nenhum curso favorito ainda',
          texto: 'Abra um curso e clique na bandeirinha no topo. Ele vai esperar por você aqui.',
          botao: 'Ir para a biblioteca', acao: irParaBiblioteca }));
    } else {
      const grupos = licoesFavoritas().map(([c, l]) => el('section', { className: 'grupo-licoes' },
        el('h2', { textContent: titulo(c) }), el('div', { className: 'licoes' }, ...l.map(k => licao(c, k, contar)))));
      area.replaceChildren(...(grupos.length ? grupos
        : [vazio({ simbolo: 'coracao', titulo: 'Nenhuma lição favorita ainda',
          texto: 'Abra uma aula e clique no coração. Ela vai esperar por você aqui.',
          botao: 'Ir para a biblioteca', acao: irParaBiblioteca })]));
    }
  };
  const { bloco, botoes, mover, entrar } = criarFiltros(['Cursos', 'Lições'], aba, area, nome => { aba = nome; desenhar(); });
  const numeros = botoes.map(b => { const n = el('small'); b.append(n); return n; });
  function contar() {
    numeros[0].textContent = cursosFavoritos().length;
    numeros[1].textContent = licoesFavoritas().reduce((s, [, l]) => s + l.length, 0);
    if (bloco.isConnected) mover();
  }

  contar(); desenhar();
  app.replaceChildren(el('div', { className: 'inicio home favoritos' },
    el('div', { className: 'topo' },
      el('div', {}, el('h1', { textContent: 'Favoritos' }),
        el('small', { textContent: 'Os cursos e as lições que você quer rever.' })), bloco), area));
  entrar();
}
